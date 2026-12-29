import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  History,
  Layers,
  Link2,
  Palette,
  Redo2,
  Save,
  SlidersHorizontal,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type {
  BrandKit,
  CustomColorPalette,
  DesignCanvasBackground,
  DesignCollection,
  DesignElement,
  DesignFontFamily,
  DesignProject,
  DesignSnapshot,
  DesignTemplate,
  MediaAsset,
  PageId,
  PlannerCampaign,
  PlannerItem,
  Project,
  StudioScript,
  VideoProductionProject,
} from '../types/creatorflow';
import {
  alignDesignElements,
  type AlignMode,
  cloneDesignElements,
  createDesignFromTemplate,
  createDesignId,
  createSnapshotFromDesign,
  distributeDesignElements,
  duplicateDesignProject,
  groupSelectedElements,
  moveLayerOrder,
  ungroupSelectedElements,
} from '../utils/designStudioUtils';
import { useFlushPendingSave } from '../lib/androidBackHandler';
import { renderDesignThumbnailDataUrl } from '../utils/designCanvasRenderer';
import { ModalDialog } from '../components/ui/ModalDialog';
import { useToast } from '../components/ui/ToastProvider';
import { useI18n } from '../i18n';
import { DesignHomeWorkspace } from '../components/design-studio/DesignHomeWorkspace';
import { DesignCanvasViewport } from '../components/design-studio/DesignCanvasViewport';
import {
  DesignLeftSidebar,
  type LeftRailTab,
} from '../components/design-studio/DesignLeftSidebar';
import { DesignRightInspector } from '../components/design-studio/DesignRightInspector';
import {
  DesignAiAssistantModal,
  DesignBrandKitModal,
  DesignExportCenterModal,
  DesignHistoryAndLinksModal,
} from '../components/design-studio/DesignModals';

interface DesignStudioPageProps {
  project: Project;
  projects: Project[];
  designs: DesignProject[];
  designTemplates: DesignTemplate[];
  designCollections: DesignCollection[];
  brandKits: BrandKit[];
  colorPalettes: CustomColorPalette[];
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  plannerItems: PlannerItem[];
  campaigns: PlannerCampaign[];
  mediaAssets: MediaAsset[];
  onSaveDesign: (design: DesignProject) => void;
  onCreateDesign: (design: DesignProject) => void;
  onDeleteDesign: (designId: string) => void;
  onSaveDesignTemplate: (template: DesignTemplate) => void;
  onDeleteDesignTemplate: (templateId: string) => void;
  onCreateDesignCollection: (collection: DesignCollection) => void;
  onUpdateDesignCollection: (collectionId: string, name: string, description: string) => void;
  onDeleteDesignCollection: (collectionId: string) => void;
  onSaveBrandKit: (kit: BrandKit) => void;
  onDeleteBrandKit: (kitId: string) => void;
  onCreateColorPalette: (palette: CustomColorPalette) => void;
  onDeleteColorPalette: (paletteId: string) => void;
  onSaveRenderedDesignToMedia: (
    design: DesignProject,
    blob: Blob,
    filename: string
  ) => Promise<void>;
  onSelectProject: (projectId: string) => void;
  onNavigate: (page: PageId) => void;
}

interface HistorySnapshot {
  width: number;
  height: number;
  background: DesignCanvasBackground;
  elements: DesignElement[];
}

const MAX_UNDO_HISTORY = 40;

export const DesignStudioPage: React.FC<DesignStudioPageProps> = ({
  projects,
  designs,
  designTemplates,
  designCollections,
  brandKits,
  colorPalettes,
  scripts,
  videoProjects,
  plannerItems,
  campaigns,
  mediaAssets,
  onSaveDesign,
  onCreateDesign,
  onDeleteDesign,
  onSaveDesignTemplate,
  onDeleteDesignTemplate,
  onCreateDesignCollection,
  onUpdateDesignCollection,
  onDeleteDesignCollection,
  onSaveBrandKit,
  onDeleteBrandKit,
  onCreateColorPalette,
  onDeleteColorPalette,
  onSaveRenderedDesignToMedia,
  onSelectProject,
  onNavigate,
}) => {
  const toast = useToast();
  const { isRtl } = useI18n();

  // Mode: Home Workspace vs Active Visual Editor
  const [activeDesignId, setActiveDesignId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DesignProject | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [leftTab, setLeftTab] = useState<LeftRailTab>('elements');
  const [mobilePanel, setMobilePanel] = useState<'canvas' | 'add' | 'layers' | 'inspector'>('canvas');

  // Undo / Redo history
  const [past, setPast] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  // Save state
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);

  // Recent colors & Before/After image toggle state
  const [recentColors, setRecentColors] = useState<string[]>([
    '#090E1B',
    '#1E1B4B',
    '#7C3AED',
    '#22D3EE',
    '#F8FAFC',
    '#F59E0B',
  ]);
  const [compareOriginalImageIds, setCompareOriginalImageIds] = useState<Record<string, boolean>>({});

  // Modals
  const [showBrandKitModal, setShowBrandKitModal] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [historyLinksModal, setHistoryLinksModal] = useState<{
    open: boolean;
    tab: 'history' | 'links';
  }>({ open: false, tab: 'history' });
  const [pendingTemplateToApply, setPendingTemplateToApply] = useState<DesignTemplate | null>(null);

  const notify = useCallback(
    (title: string, message: string, tone: 'success' | 'info' | 'warning' | 'error' = 'info') => {
      toast.notify({ title, message, tone });
    },
    [toast]
  );

  const captureHistory = (d: DesignProject): HistorySnapshot => ({
    width: d.width,
    height: d.height,
    background: { ...d.background },
    elements: d.elements.map((el) => ({
      ...el,
      filters: el.filters ? { ...el.filters } : undefined,
    })),
  });

  const openDesignInEditor = useCallback(
    (designId: string) => {
      const target = designs.find((d) => d.id === designId);
      if (!target) return;
      const now = new Date().toISOString();
      const opened: DesignProject = { ...target, lastOpenedAt: now };
      setActiveDesignId(designId);
      setDraft(opened);
      setSelectedIds([]);
      setPast([]);
      setFuture([]);
      setSaveStatus('saved');
      setLastSavedAt(target.updatedAt);
      setMobilePanel('canvas');
      onSaveDesign(opened);
    },
    [designs, onSaveDesign]
  );

  const handleCreateAndOpen = useCallback(
    (created: DesignProject) => {
      onCreateDesign(created);
      setActiveDesignId(created.id);
      setDraft(created);
      setSelectedIds([]);
      setPast([]);
      setFuture([]);
      setSaveStatus('saved');
      setLastSavedAt(created.updatedAt);
      setMobilePanel('canvas');
      notify('Design created', `"${created.title}" is ready to edit.`, 'success');
    },
    [notify, onCreateDesign]
  );

  const persistDraftNow = useCallback(
    async (targetDraft: DesignProject, generateThumb = false) => {
      setSaveStatus('saving');
      let updated: DesignProject = {
        ...targetDraft,
        updatedAt: new Date().toISOString(),
      };
      if (generateThumb) {
        try {
          const thumb = await renderDesignThumbnailDataUrl(updated, 320);
          updated = { ...updated, thumbnailDataUrl: thumb };
          setDraft((curr) =>
            curr && curr.id === updated.id ? { ...curr, thumbnailDataUrl: thumb } : curr
          );
        } catch {
          // Non-fatal in headless environments without full canvas image support
        }
      }
      onSaveDesign(updated);
      setSaveStatus('saved');
      setLastSavedAt(updated.updatedAt);
    },
    [onSaveDesign]
  );

  // Debounced autosave whenever draft changes
  const scheduleAutosave = useCallback(
    (nextDraft: DesignProject) => {
      setSaveStatus('unsaved');
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
      autosaveTimerRef.current = window.setTimeout(() => {
        void persistDraftNow(nextDraft, false);
      }, 650);
    },
    [persistDraftNow]
  );

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  useFlushPendingSave(saveStatus === 'unsaved' && Boolean(draft), () => {
    if (!draft) return;
    if (autosaveTimerRef.current) {
      window.clearTimeout(autosaveTimerRef.current);
    }
    void persistDraftNow(draft, false);
  });

  const mutateDraft = useCallback(
    (
      updater: (prev: DesignProject) => DesignProject,
      recordHistory = true
    ) => {
      setDraft((prev) => {
        if (!prev) return prev;
        if (recordHistory) {
          const snap = captureHistory(prev);
          setPast((p) => [...p.slice(-(MAX_UNDO_HISTORY - 1)), snap]);
          setFuture([]);
        }
        const next = updater(prev);
        scheduleAutosave(next);
        return next;
      });
    },
    [scheduleAutosave]
  );

  const handleUndo = useCallback(() => {
    if (!draft || past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [captureHistory(draft), ...f.slice(0, MAX_UNDO_HISTORY - 1)]);
    const restored: DesignProject = {
      ...draft,
      width: previous.width,
      height: previous.height,
      background: { ...previous.background },
      elements: previous.elements.map((e) => ({ ...e })),
    };
    setDraft(restored);
    scheduleAutosave(restored);
  }, [draft, past, scheduleAutosave]);

  const handleRedo = useCallback(() => {
    if (!draft || future.length === 0) return;
    const nextSnap = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-(MAX_UNDO_HISTORY - 1)), captureHistory(draft)]);
    const restored: DesignProject = {
      ...draft,
      width: nextSnap.width,
      height: nextSnap.height,
      background: { ...nextSnap.background },
      elements: nextSnap.elements.map((e) => ({ ...e })),
    };
    setDraft(restored);
    scheduleAutosave(restored);
  }, [draft, future, scheduleAutosave]);

  const handleBackToHome = async () => {
    if (draft) {
      if (autosaveTimerRef.current) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      await persistDraftNow(draft, true);
    }
    setActiveDesignId(null);
    setDraft(null);
    setSelectedIds([]);
  };

  // Element & Layer Handlers
  const handleAddElement = (el: DesignElement) => {
    mutateDraft((prev) => ({
      ...prev,
      elements: [...prev.elements, el],
    }));
    setSelectedIds([el.id]);
    if (mobilePanel === 'add') setMobilePanel('canvas');
  };

  const handleUpdateElement = (
    elementId: string,
    patch: Partial<DesignElement>,
    recordHistory = true
  ) => {
    mutateDraft(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((e) => (e.id === elementId ? { ...e, ...patch } : e)),
      }),
      recordHistory
    );
  };

  const handleChangeElements = (elements: DesignElement[], recordHistory = true) => {
    mutateDraft((prev) => ({ ...prev, elements }), recordHistory);
  };

  const handleDuplicateSelected = () => {
    if (!draft || selectedIds.length === 0) return;
    const clones: DesignElement[] = [];
    draft.elements.forEach((el) => {
      if (selectedIds.includes(el.id)) {
        clones.push({
          ...el,
          id: createDesignId('el'),
          name: `${el.name} Copy`,
          x: el.x + 28,
          y: el.y + 28,
          groupId: null,
          filters: el.filters ? { ...el.filters } : undefined,
        });
      }
    });
    if (clones.length === 0) return;
    mutateDraft((prev) => ({
      ...prev,
      elements: [...prev.elements, ...clones],
    }));
    setSelectedIds(clones.map((c) => c.id));
  };

  const handleDuplicateSingle = (id: string) => {
    if (!draft) return;
    const target = draft.elements.find((e) => e.id === id);
    if (!target) return;
    const clone: DesignElement = {
      ...target,
      id: createDesignId('el'),
      name: `${target.name} Copy`,
      x: target.x + 28,
      y: target.y + 28,
      groupId: null,
      filters: target.filters ? { ...target.filters } : undefined,
    };
    mutateDraft((prev) => ({ ...prev, elements: [...prev.elements, clone] }));
    setSelectedIds([clone.id]);
  };

  const handleDeleteSelected = () => {
    if (!draft || selectedIds.length === 0) return;
    mutateDraft((prev) => ({
      ...prev,
      elements: prev.elements.filter((e) => !selectedIds.includes(e.id)),
    }));
    setSelectedIds([]);
  };

  const handleDeleteSingle = (id: string) => {
    mutateDraft((prev) => ({
      ...prev,
      elements: prev.elements.filter((e) => e.id !== id),
    }));
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down' | 'front' | 'back') => {
    mutateDraft((prev) => ({
      ...prev,
      elements: moveLayerOrder(prev.elements, id, dir),
    }));
  };

  const handleGroupSelected = () => {
    if (!draft || selectedIds.length < 2) return;
    mutateDraft((prev) => {
      const { elements } = groupSelectedElements(prev.elements, selectedIds);
      return { ...prev, elements };
    });
    notify('Layers grouped', `Grouped ${selectedIds.length} selected layers.`, 'success');
  };

  const handleUngroupSelected = () => {
    if (!draft || selectedIds.length === 0) return;
    mutateDraft((prev) => ({
      ...prev,
      elements: ungroupSelectedElements(prev.elements, selectedIds),
    }));
    notify('Layers ungrouped', 'Selected group dissolved into independent layers.', 'info');
  };

  const handleGroupToggle = () => {
    if (!draft) return;
    const anyGrouped = draft.elements.some((e) => selectedIds.includes(e.id) && e.groupId);
    if (anyGrouped) handleUngroupSelected();
    else if (selectedIds.length >= 2) handleGroupSelected();
  };

  const handleAlignSelected = (mode: AlignMode) => {
    if (!draft || selectedIds.length === 0) return;
    mutateDraft((prev) => ({
      ...prev,
      elements: alignDesignElements(prev.elements, selectedIds, mode, prev.width, prev.height),
    }));
  };

  const handleDistributeSelected = (axis: 'horizontal' | 'vertical') => {
    if (!draft || selectedIds.length < 3) return;
    mutateDraft((prev) => ({
      ...prev,
      elements: distributeDesignElements(prev.elements, selectedIds, axis),
    }));
  };

  const handleApplyBrandKitToDraft = (kit: BrandKit) => {
    if (!draft) return;
    const bgHex = kit.colors[0]?.hex || '#090E1B';
    const surfaceHex = kit.colors[1]?.hex || '#1E293B';
    const accentHex = kit.colors[2]?.hex || '#22D3EE';
    const textHex = kit.colors[kit.colors.length - 1]?.hex || '#F8FAFC';

    mutateDraft((prev) => ({
      ...prev,
      brandKitId: kit.id,
      background:
        prev.background.kind === 'solid'
          ? { ...prev.background, color: bgHex }
          : prev.background.kind === 'gradient'
            ? {
                ...prev.background,
                gradientFrom: bgHex,
                gradientVia: surfaceHex,
                gradientTo: bgHex,
              }
            : prev.background,
      elements: prev.elements.map((el) => {
        if (el.type === 'text') {
          const isHeadline = (el.fontSize || 0) >= 44;
          return {
            ...el,
            fontFamily: isHeadline ? kit.primaryFont : kit.secondaryFont,
            color: isHeadline ? textHex : el.color,
          };
        }
        if (el.type === 'sticker') {
          return { ...el, fillColor: accentHex, fontFamily: kit.primaryFont };
        }
        if (el.type === 'frame' || el.type === 'icon') {
          return { ...el, accentColor: accentHex, fillColor: accentHex };
        }
        return el;
      }),
    }));
    notify('Brand kit applied', `Applied "${kit.name}" palette and typography.`, 'success');
  };

  const handleSaveAsCustomTemplate = (name: string, description: string) => {
    if (!draft) return;
    const now = new Date().toISOString().slice(0, 10);
    const tpl: DesignTemplate = {
      id: createDesignId('dtpl-custom'),
      name,
      description: description || `Custom template saved from "${draft.title}".`,
      category: draft.category,
      presetId: draft.presetId,
      platform: draft.platform,
      language: draft.language,
      width: draft.width,
      height: draft.height,
      background: { ...draft.background },
      elements: draft.elements.map(({ id: _unused, ...rest }) => ({
        ...rest,
        filters: rest.filters ? { ...rest.filters } : undefined,
      })),
      tags: [...draft.tags],
      isBuiltIn: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveDesignTemplate(tpl);
    notify('Template saved', `"${tpl.name}" added to Design Templates.`, 'success');
  };

  const handleConfirmReplaceWithTemplate = () => {
    if (!draft || !pendingTemplateToApply) return;
    const tpl = pendingTemplateToApply;
    mutateDraft((prev) => ({
      ...prev,
      width: tpl.width,
      height: tpl.height,
      presetId: tpl.presetId,
      category: tpl.category,
      platform: tpl.platform,
      language: tpl.language,
      background: { ...tpl.background },
      elements: cloneDesignElements(tpl.elements),
      templateId: tpl.id,
    }));
    setSelectedIds([]);
    setPendingTemplateToApply(null);
    notify('Template applied', `Replaced current canvas with "${tpl.name}". Undo is available.`, 'success');
  };

  const handleCreateNewFromPendingTemplate = () => {
    if (!pendingTemplateToApply) return;
    const created = createDesignFromTemplate(pendingTemplateToApply);
    setPendingTemplateToApply(null);
    handleCreateAndOpen(created);
  };

  // Snapshots
  const handleCreateSnapshot = (label?: string) => {
    if (!draft) return;
    const snap = createSnapshotFromDesign(draft, label);
    mutateDraft(
      (prev) => ({
        ...prev,
        snapshots: [snap, ...prev.snapshots].slice(0, 20),
      }),
      false
    );
    notify('Snapshot saved', `Saved version checkpoint "${snap.label}".`, 'success');
  };

  const handleRestoreSnapshot = (snapshot: DesignSnapshot) => {
    mutateDraft((prev) => ({
      ...prev,
      width: snapshot.width,
      height: snapshot.height,
      background: { ...snapshot.background },
      elements: snapshot.elements.map((e) => ({
        ...e,
        filters: e.filters ? { ...e.filters } : undefined,
      })),
    }));
    setSelectedIds([]);
    setHistoryLinksModal({ open: false, tab: 'history' });
    notify('Snapshot restored', `Restored canvas to "${snapshot.label}".`, 'success');
  };

  const handleDeleteSnapshot = (snapshotId: string) => {
    mutateDraft(
      (prev) => ({
        ...prev,
        snapshots: prev.snapshots.filter((s) => s.id !== snapshotId),
      }),
      false
    );
  };

  // AI Apply helpers (strictly user-initiated)
  const handleApplyAiPalette = (bgHex: string, accentHex: string, textHex: string) => {
    mutateDraft((prev) => ({
      ...prev,
      background:
        prev.background.kind === 'solid'
          ? { ...prev.background, color: bgHex }
          : {
              ...prev.background,
              kind: 'gradient',
              gradientFrom: bgHex,
              gradientVia: bgHex,
              gradientTo: accentHex,
              gradientAngle: 135,
            },
      elements: prev.elements.map((el) => {
        if (el.type === 'text' && (el.fontSize || 0) >= 40) return { ...el, color: textHex };
        if (el.type === 'sticker') return { ...el, fillColor: accentHex };
        if (el.type === 'frame' || el.type === 'icon') {
          return { ...el, accentColor: accentHex, fillColor: accentHex };
        }
        return el;
      }),
    }));
  };

  const handleApplyAiTypography = (
    headlineFont: DesignFontFamily,
    bodyFont: DesignFontFamily
  ) => {
    mutateDraft((prev) => ({
      ...prev,
      elements: prev.elements.map((el) => {
        if (el.type !== 'text') return el;
        return {
          ...el,
          fontFamily: (el.fontSize || 0) >= 40 ? headlineFont : bodyFont,
        };
      }),
    }));
  };

  const handleApplyAiHeadlineCopy = (headline: string, subheadline?: string, cta?: string) => {
    mutateDraft((prev) => {
      const textEls = prev.elements
        .filter((e) => e.type === 'text')
        .sort((a, b) => (b.fontSize || 0) - (a.fontSize || 0));
      const headlineId = textEls[0]?.id;
      const subId = textEls[1]?.id;
      const stickerId = prev.elements.find((e) => e.type === 'sticker')?.id;

      return {
        ...prev,
        elements: prev.elements.map((el) => {
          if (el.id === headlineId) return { ...el, text: headline };
          if (subheadline && el.id === subId) return { ...el, text: subheadline };
          if (cta && el.id === stickerId) return { ...el, stickerText: cta };
          return el;
        }),
      };
    });
  };

  const trackRecentColor = (hex: string) => {
    setRecentColors((prev) => [hex, ...prev.filter((c) => c !== hex)].slice(0, 12));
  };

  const linkedProject = useMemo(
    () => (draft?.projectId ? projects.find((p) => p.id === draft.projectId) || null : null),
    [draft?.projectId, projects]
  );

  // ---------------- HOME WORKSPACE VIEW ----------------
  if (!activeDesignId || !draft) {
    return (
      <div data-cf-ui="true">
        <DesignHomeWorkspace
          designs={designs}
          templates={designTemplates}
          collections={designCollections}
          brandKits={brandKits}
          projects={projects}
          scripts={scripts}
          videoProjects={videoProjects}
          onOpenDesign={openDesignInEditor}
          onCreateDesign={handleCreateAndOpen}
          onDuplicateDesign={(id) => {
            const target = designs.find((d) => d.id === id);
            if (!target) return;
            const copy = duplicateDesignProject(target);
            onCreateDesign(copy);
            notify('Design duplicated', `Created "${copy.title}".`, 'success');
          }}
          onRenameDesign={(id, newTitle) => {
            const target = designs.find((d) => d.id === id);
            if (!target) return;
            onSaveDesign({ ...target, title: newTitle, updatedAt: new Date().toISOString() });
            notify('Design renamed', `Updated title to "${newTitle}".`, 'success');
          }}
          onToggleFavorite={(id) => {
            const target = designs.find((d) => d.id === id);
            if (!target) return;
            onSaveDesign({ ...target, isFavorite: !target.isFavorite });
          }}
          onToggleArchive={(id) => {
            const target = designs.find((d) => d.id === id);
            if (!target) return;
            const nextStatus = target.status === 'archived' ? 'draft' : 'archived';
            onSaveDesign({ ...target, status: nextStatus, updatedAt: new Date().toISOString() });
            notify(
              nextStatus === 'archived' ? 'Design archived' : 'Design restored',
              `"${target.title}" moved to ${nextStatus}.`,
              'info'
            );
          }}
          onDeleteDesign={(id) => {
            const target = designs.find((d) => d.id === id);
            onDeleteDesign(id);
            if (target) {
              notify('Design deleted', `Removed "${target.title}".`, 'info');
            }
          }}
          onDuplicateTemplate={(templateId) => {
            const target = designTemplates.find((t) => t.id === templateId);
            if (!target) return;
            const now = new Date().toISOString().slice(0, 10);
            onSaveDesignTemplate({
              ...target,
              id: createDesignId('dtpl-custom'),
              name: `${target.name} (Copy)`,
              isBuiltIn: false,
              createdAt: now,
              updatedAt: now,
            });
            notify('Template duplicated', `Created custom copy of "${target.name}".`, 'success');
          }}
          onRenameTemplate={(templateId, name, description) => {
            const target = designTemplates.find((t) => t.id === templateId);
            if (!target || target.isBuiltIn) return;
            onSaveDesignTemplate({
              ...target,
              name,
              description,
              updatedAt: new Date().toISOString().slice(0, 10),
            });
            notify('Template updated', `Updated "${name}".`, 'success');
          }}
          onDeleteTemplate={(templateId) => {
            onDeleteDesignTemplate(templateId);
            notify(
              'Custom template deleted',
              'Removed template. Existing designs created from it were preserved.',
              'info'
            );
          }}
          onCreateCollection={(col) => {
            onCreateDesignCollection(col);
            notify('Collection created', `Created "${col.name}".`, 'success');
          }}
          onRenameCollection={(id, name, desc) => {
            onUpdateDesignCollection(id, name, desc);
            notify('Collection updated', `Updated "${name}".`, 'success');
          }}
          onDeleteCollection={(id) => {
            onDeleteDesignCollection(id);
            notify('Collection removed', 'Designs inside were preserved uncategorized.', 'info');
          }}
          onOpenBrandKits={() => setShowBrandKitModal(true)}
          onNotify={notify}
        />

        <DesignBrandKitModal
          isOpen={showBrandKitModal}
          onClose={() => setShowBrandKitModal(false)}
          brandKits={brandKits}
          onSaveBrandKit={(kit) => {
            onSaveBrandKit(kit);
            notify('Brand kit saved', `Saved "${kit.name}".`, 'success');
          }}
          onDeleteBrandKit={(kitId) => {
            onDeleteBrandKit(kitId);
            notify('Brand kit deleted', 'Removed brand kit safely.', 'info');
          }}
        />
      </div>
    );
  }

  // ---------------- FULL VISUAL CANVAS EDITOR VIEW ----------------
  return (
    <div
      data-cf-ui="true"
      className="flex flex-col h-[calc(100vh-5.5rem)] min-h-[600px] -mx-4 sm:-mx-6 lg:-mx-8 -mt-2 border-t border-[var(--cf-border-subtle)] bg-[var(--cf-bg-canvas)] overflow-hidden"
    >
      {/* Top Studio Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={handleBackToHome}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-xs font-medium text-[var(--cf-text-primary)] shrink-0 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span className="hidden sm:inline">{isRtl ? 'التصاميم' : 'Designs'}</span>
          </button>

          <input
            type="text"
            value={draft.title}
            onChange={(e) =>
              mutateDraft((prev) => ({ ...prev, title: e.target.value }), false)
            }
            aria-label={isRtl ? 'عنوان التصميم' : 'Design title'}
            className="min-w-[120px] max-w-xs flex-1 px-2.5 py-1.5 rounded-lg bg-transparent hover:bg-[var(--cf-bg-hover)] focus:bg-[var(--cf-bg-inset)] border border-transparent focus:border-[var(--cf-primary)] text-sm font-semibold text-[var(--cf-text-primary)] focus:outline-none truncate"
          />

          <span className="hidden xl:inline-flex items-center px-2 py-0.5 rounded-md border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[11px] font-mono text-[var(--cf-text-secondary)] shrink-0 tabular-nums">
            {draft.width}×{draft.height}px
          </span>

          {linkedProject && (
            <button
              type="button"
              onClick={() => {
                onSelectProject(linkedProject.id);
                onNavigate('projects');
              }}
              title={isRtl ? `فتح المشروع المرتبط: ${linkedProject.title}` : `Open linked project: ${linkedProject.title}`}
              className="hidden 2xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-cyan-500/35 bg-cyan-500/10 text-[11px] font-medium text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 max-w-[160px] truncate shrink-0 cursor-pointer transition-colors"
            >
              <Link2 className="w-3 h-3 shrink-0" />
              <span className="truncate">{linkedProject.title}</span>
            </button>
          )}

          <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono text-[var(--cf-text-muted)] shrink-0">
            <CheckCircle2
              className={`w-3.5 h-3.5 ${
                saveStatus === 'saved'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : saveStatus === 'saving'
                    ? 'text-cyan-600 dark:text-cyan-400'
                    : 'text-amber-600 dark:text-amber-400'
              }`}
            />
            {saveStatus === 'saved'
              ? (isRtl ? 'محفوظ محلياً' : 'Saved locally')
              : saveStatus === 'saving'
                ? (isRtl ? 'جارٍ الحفظ...' : 'Saving...')
                : (isRtl ? 'غير محفوظ' : 'Unsaved')}
          </span>
        </div>

        {/* Center/Right Actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={handleUndo}
            disabled={past.length === 0}
            title={isRtl ? 'تراجع' : 'Undo (Ctrl+Z)'}
            aria-label={isRtl ? 'تراجع' : 'Undo'}
            className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            title={isRtl ? 'إعادة' : 'Redo (Ctrl+Shift+Z)'}
            aria-label={isRtl ? 'إعادة' : 'Redo'}
            className="p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setHistoryLinksModal({ open: true, tab: 'history' })}
            title={isRtl ? 'النسخ وسجل التعديلات' : 'Snapshots & Version History'}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-primary)] cursor-pointer transition-colors"
          >
            <History className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
            <span className="hidden xl:inline">{isRtl ? 'السجل' : 'History'}</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryLinksModal({ open: true, tab: 'links' })}
            title={isRtl ? 'ربط بمشروع أو فيديو أو نص' : 'Link to Project, Video, Script, or Planner'}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 min-h-[38px] rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-primary)] cursor-pointer transition-colors"
          >
            <Link2 className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
            <span className="hidden xl:inline">{isRtl ? 'الروابط' : 'Links'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAiModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-700 dark:text-cyan-300 cursor-pointer transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isRtl ? 'مساعد الذكاء' : 'AI Assist'}</span>
          </button>

          <button
            type="button"
            onClick={() => void persistDraftNow(draft, true)}
            title={lastSavedAt ? `Last saved ${new Date(lastSavedAt).toLocaleTimeString()}` : 'Save design'}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden md:inline">{isRtl ? 'حفظ' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-[var(--cf-primary-foreground)] cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isRtl ? 'تصدير' : 'Export'}</span>
          </button>
        </div>
      </div>

      {/* Mobile Compact Panel Switcher (visible below lg) */}
      <div className="lg:hidden grid grid-cols-4 border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-1 gap-1 shrink-0">
        {(
          [
            { id: 'canvas', label: isRtl ? 'اللوحة' : 'Canvas', icon: Palette },
            { id: 'add', label: isRtl ? 'إضافة' : 'Add', icon: Sparkles },
            { id: 'layers', label: isRtl ? 'الطبقات' : 'Layers', icon: Layers },
            { id: 'inspector', label: isRtl ? 'التنسيق' : 'Style', icon: SlidersHorizontal },
          ] as const
        ).map((m) => {
          const Icon = m.icon;
          const active = mobilePanel === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMobilePanel(m.id);
                if (m.id === 'add') setLeftTab('elements');
                if (m.id === 'layers') setLeftTab('layers');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 min-h-[42px] rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                active
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)]'
                  : 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Main 3-Pane Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar (Desktop always visible; Mobile visible when 'add' or 'layers') */}
        <div
          className={`${
            mobilePanel === 'add' || mobilePanel === 'layers' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-auto min-h-0`}
        >
          <DesignLeftSidebar
            activeTab={leftTab}
            onChangeTab={setLeftTab}
            design={draft}
            selectedIds={selectedIds}
            onSelectIds={setSelectedIds}
            onAddElement={handleAddElement}
            onUpdateElement={handleUpdateElement}
            onMoveLayer={handleMoveLayer}
            onDuplicateElement={handleDuplicateSingle}
            onDeleteElement={handleDeleteSingle}
            onGroupSelected={handleGroupSelected}
            onUngroupSelected={handleUngroupSelected}
            templates={designTemplates}
            onRequestApplyTemplate={(tpl) => setPendingTemplateToApply(tpl)}
            onSaveAsCustomTemplate={handleSaveAsCustomTemplate}
            brandKits={brandKits}
            onApplyBrandKit={handleApplyBrandKitToDraft}
            onOpenBrandKitManager={() => setShowBrandKitModal(true)}
            mediaAssets={mediaAssets}
            onNotify={notify}
          />
        </div>

        {/* Center Visual Canvas Viewport */}
        <div
          className={`${
            mobilePanel === 'canvas' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 min-h-0`}
        >
          <DesignCanvasViewport
            design={draft}
            selectedIds={selectedIds}
            onSelectIds={setSelectedIds}
            onChangeElements={handleChangeElements}
            onUpdateElement={handleUpdateElement}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onDuplicateSelected={handleDuplicateSelected}
            onDeleteSelected={handleDeleteSelected}
            onGroupToggle={handleGroupToggle}
            compareOriginalImageIds={compareOriginalImageIds}
          />
        </div>

        {/* Right Context-Sensitive Properties Inspector */}
        <div
          className={`${
            mobilePanel === 'inspector' ? 'flex w-full' : 'hidden'
          } lg:flex lg:w-auto min-h-0`}
        >
          <DesignRightInspector
            design={draft}
            selectedIds={selectedIds}
            onUpdateDesign={(patch, record = true) =>
              mutateDraft((prev) => ({ ...prev, ...patch }), record)
            }
            onUpdateBackground={(patch, record = true) =>
              mutateDraft(
                (prev) => ({ ...prev, background: { ...prev.background, ...patch } }),
                record
              )
            }
            onUpdateElement={handleUpdateElement}
            onAlignSelected={handleAlignSelected}
            onDistributeSelected={handleDistributeSelected}
            onDuplicateSelected={handleDuplicateSelected}
            onDeleteSelected={handleDeleteSelected}
            onGroupSelected={handleGroupSelected}
            onUngroupSelected={handleUngroupSelected}
            recentColors={recentColors}
            onTrackColor={trackRecentColor}
            brandKits={brandKits}
            colorPalettes={colorPalettes}
            onCreateColorPalette={onCreateColorPalette}
            onDeleteColorPalette={onDeleteColorPalette}
            collections={designCollections}
            mediaAssets={mediaAssets}
            compareOriginalImageIds={compareOriginalImageIds}
            onToggleCompareOriginalImage={(elId) =>
              setCompareOriginalImageIds((prev) => ({ ...prev, [elId]: !prev[elId] }))
            }
            onNotify={notify}
          />
        </div>
      </div>

      {/* Modals */}
      <DesignBrandKitModal
        isOpen={showBrandKitModal}
        onClose={() => setShowBrandKitModal(false)}
        brandKits={brandKits}
        onSaveBrandKit={(kit) => {
          onSaveBrandKit(kit);
          notify('Brand kit saved', `Saved "${kit.name}".`, 'success');
        }}
        onDeleteBrandKit={(kitId) => {
          onDeleteBrandKit(kitId);
          notify('Brand kit deleted', 'Removed brand kit safely.', 'info');
        }}
        onApplyBrandKit={handleApplyBrandKitToDraft}
      />

      <DesignAiAssistantModal
        isOpen={showAiModal}
        onClose={() => setShowAiModal(false)}
        design={draft}
        onApplyPalette={handleApplyAiPalette}
        onApplyTypography={handleApplyAiTypography}
        onApplyHeadlineCopy={handleApplyAiHeadlineCopy}
        onNotify={notify}
      />

      <DesignExportCenterModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        design={draft}
        onSaveExportToMediaLibrary={(blob, filename) =>
          onSaveRenderedDesignToMedia(draft, blob, filename)
        }
        onNotify={notify}
      />

      <DesignHistoryAndLinksModal
        isOpen={historyLinksModal.open}
        onClose={() => setHistoryLinksModal((prev) => ({ ...prev, open: false }))}
        initialTab={historyLinksModal.tab}
        design={draft}
        projects={projects}
        videoProjects={videoProjects}
        scripts={scripts}
        plannerItems={plannerItems}
        campaigns={campaigns}
        onCreateSnapshot={handleCreateSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
        onUpdateLinks={(patch) => mutateDraft((prev) => ({ ...prev, ...patch }), false)}
        onOpenLinkedProject={(projId) => {
          onSelectProject(projId);
          onNavigate('projects');
        }}
        onOpenLinkedVideo={() => {
          onNavigate('video-studio');
        }}
      />

      {/* Overwrite Protection Confirmation Modal when applying a template */}
      <ModalDialog
        isOpen={Boolean(pendingTemplateToApply)}
        title="Apply Design Template?"
        subtitle="Protect your existing artwork: choose whether to replace the current canvas or open the template as a brand-new design."
        onClose={() => setPendingTemplateToApply(null)}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
            Template: <strong className="text-[var(--cf-text-primary)]">{pendingTemplateToApply?.name}</strong> (
            {pendingTemplateToApply?.width}×{pendingTemplateToApply?.height}px)
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleCreateNewFromPendingTemplate}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              Create as New Design (Keep Current Safe)
            </button>
            <button
              type="button"
              onClick={handleConfirmReplaceWithTemplate}
              className="w-full px-4 py-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer transition-colors"
            >
              Replace Current Canvas (Undo Supported)
            </button>
            <button
              type="button"
              onClick={() => setPendingTemplateToApply(null)}
              className="w-full px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
};
