import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Film,
  Flame,
  ListChecks,
  Plus,
  Redo2,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import type {
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  ScriptCollection,
  ScriptFormatType,
  ScriptSection,
  ScriptSectionType,
  ScriptStatus,
  StudioScript,
} from '../../types/creatorflow';
import {
  computeScriptMetrics,
  countWords,
  estimateSpeakingDurationSec,
  formatDurationLabel,
  getScriptSpokenText,
  SCRIPT_FORMAT_TYPES,
  SCRIPT_SECTION_TYPES,
  SCRIPT_STATUS_META,
} from '../../utils/scriptStudioUtils';

interface ScriptEditorWorkspaceProps {
  script: StudioScript;
  projects: Project[];
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  collections: ScriptCollection[];
  canUndo: boolean;
  canRedo: boolean;
  saveStatus: 'saved' | 'dirty' | 'autosaved';
  lastSavedTime: string;
  onChangeScript: (next: StudioScript, recordUndo?: boolean) => void;
  onManualSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenRefineSection: (section: ScriptSection) => void;
  onOpenHookLabForSection: (section: ScriptSection) => void;
  onOpenLinkedPage: (page: PageId, projectId?: string) => void;
  onNotify: (title: string, message: string, tone?: 'info' | 'success' | 'warning') => void;
}

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

export const ScriptEditorWorkspace: React.FC<ScriptEditorWorkspaceProps> = ({
  script,
  projects,
  ideas,
  plannerItems,
  mediaAssets,
  collections,
  canUndo,
  canRedo,
  saveStatus,
  lastSavedTime,
  onChangeScript,
  onManualSave,
  onUndo,
  onRedo,
  onOpenRefineSection,
  onOpenHookLabForSection,
  onOpenLinkedPage,
  onNotify,
}) => {
  const [showMetaDrawer, setShowMetaDrawer] = useState(true);
  const [newSectionType, setNewSectionType] = useState<ScriptSectionType>('main-content');
  const [tagInput, setTagInput] = useState('');
  const [expandedProductionFields, setExpandedProductionFields] = useState<Record<string, boolean>>({});

  const dir = script.language === 'Arabic' ? 'rtl' : 'ltr';
  const metrics = useMemo(() => computeScriptMetrics(script), [script]);

  const orderedSections = useMemo(
    () => [...script.sections].sort((a, b) => a.order - b.order),
    [script.sections]
  );

  const updateMeta = (patch: Partial<StudioScript>) => {
    onChangeScript({ ...script, ...patch }, true);
  };

  const updateSection = (sectionId: string, patch: Partial<ScriptSection>) => {
    const nextSections = orderedSections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      const merged = { ...sec, ...patch };
      if (patch.content !== undefined || patch.dialogue !== undefined) {
        const words = countWords([merged.content, merged.dialogue].filter(Boolean).join(' '));
        merged.estimatedSec = estimateSpeakingDurationSec(words, script.language) || sec.estimatedSec;
      }
      return merged;
    });
    onChangeScript({ ...script, sections: nextSections }, true);
  };

  const addSection = (type: ScriptSectionType) => {
    const meta = SCRIPT_SECTION_TYPES.find((t) => t.type === type) || SCRIPT_SECTION_TYPES[4];
    const nextSec: ScriptSection = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      type,
      title: meta.defaultTitle,
      order: orderedSections.length + 1,
      content: '',
      estimatedSec: 15,
    };
    onChangeScript({ ...script, sections: [...orderedSections, nextSec] }, true);
  };

  const duplicateSection = (section: ScriptSection) => {
    const idx = orderedSections.findIndex((s) => s.id === section.id);
    const copy: ScriptSection = {
      ...section,
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${section.title} (Copy)`,
    };
    const next = [...orderedSections];
    next.splice(idx + 1, 0, copy);
    onChangeScript(
      { ...script, sections: next.map((s, i) => ({ ...s, order: i + 1 })) },
      true
    );
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= orderedSections.length) return;
    const next = [...orderedSections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeScript(
      { ...script, sections: next.map((s, i) => ({ ...s, order: i + 1 })) },
      true
    );
  };

  const deleteSection = (sectionId: string) => {
    if (orderedSections.length <= 1) {
      onNotify('Keep At Least One Section', 'A script must keep at least one section.', 'warning');
      return;
    }
    const next = orderedSections
      .filter((s) => s.id !== sectionId)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onChangeScript({ ...script, sections: next }, true);
  };

  const toggleAllCollapsed = (collapsed: boolean) => {
    onChangeScript(
      {
        ...script,
        sections: orderedSections.map((s) => ({ ...s, isCollapsed: collapsed })),
      },
      false
    );
  };

  const handleCopyFullScript = async () => {
    try {
      await navigator.clipboard.writeText(getScriptSpokenText(script));
      onNotify('Copied Script', 'Full spoken script copied to clipboard.', 'success');
    } catch {
      onNotify('Copy Unavailable', 'Clipboard access was blocked by the browser.', 'warning');
    }
  };

  const handleFormatSectionWhitespace = (section: ScriptSection) => {
    const cleaned = section.content
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    updateSection(section.id, { content: cleaned });
    onNotify('Formatted Section', `Normalized spacing in "${section.title}".`, 'info');
  };

  const handleConvertSectionToBullets = (section: ScriptSection) => {
    const lines = section.content
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => (l.startsWith('• ') || l.startsWith('- ') ? l : `• ${l}`));
    updateSection(section.id, { content: lines.join('\n') });
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const cleaned = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (!cleaned || script.tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    updateMeta({ tags: [...script.tags, cleaned] });
    setTagInput('');
  };

  const toggleMediaLink = (assetId: string) => {
    const exists = script.mediaAssetIds.includes(assetId);
    const next = exists
      ? script.mediaAssetIds.filter((id) => id !== assetId)
      : [...script.mediaAssetIds, assetId];
    updateMeta({ mediaAssetIds: next });
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Live Editor Toolbar */}
      <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-primary)] font-medium">
            <FileText className="w-3.5 h-3.5 text-[var(--cf-primary)]" />
            {metrics.wordCount} words · {metrics.charCount} chars
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-primary)] font-medium">
            <Clock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
            ~{formatDurationLabel(metrics.estimatedSpeakingSec)} spoken
            {metrics.totalSceneDurationSec > 0 && (
              <span className="text-[var(--cf-text-muted)]">
                / {formatDurationLabel(metrics.totalSceneDurationSec)} scenes
              </span>
            )}
          </span>
          <span
            className={`text-[11px] px-2 py-1 rounded-lg border font-medium ${
              saveStatus === 'dirty'
                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
            }`}
          >
            {saveStatus === 'dirty'
              ? 'Unsaved edits…'
              : saveStatus === 'autosaved'
                ? `Auto-saved ${lastSavedTime}`
                : `Saved ${lastSavedTime}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo"
            aria-label="Undo"
            className="p-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo"
            aria-label="Redo"
            className="p-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyFullScript}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy All
          </button>
          <button
            type="button"
            onClick={() => setShowMetaDrawer((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
              showMetaDrawer
                ? 'border-[var(--cf-primary)]/40 bg-[var(--cf-primary-soft)] text-[var(--cf-primary)]'
                : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Brief & Links
          </button>
          <button
            type="button"
            onClick={onManualSave}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white transition cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>
        </div>
      </div>

      {/* Script Metadata & Associations Drawer */}
      {showMetaDrawer && (
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Script Title
              </label>
              <input
                type="text"
                dir={dir}
                value={script.title}
                onChange={(e) => updateMeta({ title: e.target.value })}
                placeholder="Enter script title..."
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-sm font-semibold text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Script Format
              </label>
              <select
                value={script.scriptType}
                onChange={(e) =>
                  updateMeta({ scriptType: e.target.value as ScriptFormatType })
                }
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
              >
                {SCRIPT_FORMAT_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Status
              </label>
              <select
                value={script.status}
                onChange={(e) => updateMeta({ status: e.target.value as ScriptStatus })}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
              >
                {(Object.keys(SCRIPT_STATUS_META) as ScriptStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {SCRIPT_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Target Platform
              </label>
              <select
                value={script.platform}
                onChange={(e) =>
                  updateMeta({ platform: e.target.value as ContentPlatform })
                }
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Language & Direction
              </label>
              <select
                value={script.language}
                onChange={(e) =>
                  updateMeta({ language: e.target.value as ContentLanguage })
                }
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="English">English (LTR)</option>
                <option value="Arabic">Arabic (RTL · العربية)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Tone & Voice
              </label>
              <input
                type="text"
                dir={dir}
                value={script.tone}
                onChange={(e) => updateMeta({ tone: e.target.value })}
                placeholder="e.g., Clear, confident, warm"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Target Audience
              </label>
              <input
                type="text"
                dir={dir}
                value={script.targetAudience}
                onChange={(e) => updateMeta({ targetAudience: e.target.value })}
                placeholder="e.g., Solo YouTube creators"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Description / Premise
              </label>
              <textarea
                rows={2}
                dir={dir}
                value={script.description}
                onChange={(e) => updateMeta({ description: e.target.value })}
                placeholder="Summarize the core premise and viewer payoff..."
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Content Objective & Primary CTA
              </label>
              <div className="space-y-2">
                <input
                  type="text"
                  dir={dir}
                  value={script.objective}
                  onChange={(e) => updateMeta({ objective: e.target.value })}
                  placeholder="Objective (e.g., Educate on lighting fundamentals)"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
                <input
                  type="text"
                  dir={dir}
                  value={script.cta}
                  onChange={(e) => updateMeta({ cta: e.target.value })}
                  placeholder="Primary CTA (e.g., Download the free checklist in the description)"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
            </div>
          </div>

          {/* Workflow Links: Project, Idea, Planner, Collection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2.5 border-t border-[var(--cf-border-subtle)]">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-[var(--cf-text-muted)]">Linked Project</label>
                {script.projectId && (
                  <button
                    type="button"
                    onClick={() => onOpenLinkedPage('projects', script.projectId || undefined)}
                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--cf-primary)] hover:underline cursor-pointer"
                  >
                    Open <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <select
                value={script.projectId || ''}
                onChange={(e) => updateMeta({ projectId: e.target.value || null })}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="">Standalone (Unlinked)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-[var(--cf-text-muted)]">Linked Idea</label>
                {script.ideaId && (
                  <button
                    type="button"
                    onClick={() => onOpenLinkedPage('idea-lab')}
                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--cf-primary)] hover:underline cursor-pointer"
                  >
                    Idea Lab <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <select
                value={script.ideaId || ''}
                onChange={(e) => updateMeta({ ideaId: e.target.value || null })}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="">None</option>
                {ideas.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-medium text-[var(--cf-text-muted)]">Linked Planner Item</label>
                {script.plannerItemId && (
                  <button
                    type="button"
                    onClick={() => onOpenLinkedPage('planner')}
                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--cf-primary)] hover:underline cursor-pointer"
                  >
                    Planner <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <select
                value={script.plannerItemId || ''}
                onChange={(e) => updateMeta({ plannerItemId: e.target.value || null })}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="">None</option>
                {plannerItems.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.plannedDate} · {pl.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Script Collection
              </label>
              <select
                value={script.collectionId || ''}
                onChange={(e) => updateMeta({ collectionId: e.target.value || null })}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="">Uncategorized</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tags, Production Notes, & Linked Media */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2.5 border-t border-[var(--cf-border-subtle)]">
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)]">
                Tags (press Enter to add)
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {script.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-secondary)]"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() =>
                        updateMeta({ tags: script.tags.filter((t) => t !== tag) })
                      }
                      className="text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                      aria-label={`Remove tag ${tag}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                  placeholder="Add tag..."
                  className="rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] w-32"
                />
              </div>
              {mediaAssets.length > 0 && (
                <div className="pt-1">
                  <div className="text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                    Reference Media Assets ({script.mediaAssetIds.length} linked)
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                    {mediaAssets.slice(0, 12).map((asset) => {
                      const active = script.mediaAssetIds.includes(asset.id);
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => toggleMediaLink(asset.id)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] border transition cursor-pointer ${
                            active
                              ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary)]/40 text-[var(--cf-primary)] font-medium'
                              : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                          }`}
                        >
                          <Film className="w-3 h-3" />
                          <span className="truncate max-w-[140px]">{asset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Overall Production Notes
              </label>
              <textarea
                rows={3}
                dir={dir}
                value={script.productionNotes}
                onChange={(e) => updateMeta({ productionNotes: e.target.value })}
                placeholder="Lighting, wardrobe, B-roll checklist, audio setup, props, or sponsor cues..."
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Flexible Script Structure Builder Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--cf-text-primary)]">
            Script Structure ({orderedSections.length} Section{orderedSections.length === 1 ? '' : 's'})
          </h2>
          <p className="text-[11px] text-[var(--cf-text-muted)]">
            Build, reorder, collapse, and annotate each beat with dialogue, visuals, camera, and audio cues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleAllCollapsed(false)}
            className="text-[11px] font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => toggleAllCollapsed(true)}
            className="text-[11px] font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] cursor-pointer"
          >
            Collapse All
          </button>
          <select
            aria-label="New section type"
            value={newSectionType}
            onChange={(e) => setNewSectionType(e.target.value as ScriptSectionType)}
            className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
          >
            {SCRIPT_SECTION_TYPES.map((st) => (
              <option key={st.type} value={st.type}>
                {st.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => addSection(newSectionType)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Section
          </button>
        </div>
      </div>

      {/* Section Outline Quick-Jump Strip */}
      {orderedSections.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)] shrink-0 me-1">
            Outline:
          </span>
          {orderedSections.map((sec, idx) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => {
                if (sec.isCollapsed) updateSection(sec.id, { isCollapsed: false });
                document
                  .getElementById(`script-sec-${sec.id}`)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }}
              className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-[11px] font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition cursor-pointer"
            >
              <span className="font-mono text-[10px] text-[var(--cf-text-muted)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <span className="max-w-[140px] truncate">{sec.title}</span>
            </button>
          ))}
        </div>
      )}

      {/* Sections List */}
      <div className="space-y-3">
        {orderedSections.map((section, idx) => {
          const typeMeta =
            SCRIPT_SECTION_TYPES.find((t) => t.type === section.type) ||
            SCRIPT_SECTION_TYPES[11];
          const secWords = countWords(
            [section.content, section.dialogue].filter(Boolean).join(' ')
          );
          const secDur =
            section.estimatedSec ||
            estimateSpeakingDurationSec(secWords, script.language);
          const showProd = Boolean(expandedProductionFields[section.id]);

          return (
            <div
              key={section.id}
              id={`script-sec-${section.id}`}
              className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] overflow-hidden shadow-sm"
            >
              {/* Section Header Bar */}
              <div className="px-3.5 py-2.5 bg-[var(--cf-bg-surface)] border-b border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateSection(section.id, { isCollapsed: !section.isCollapsed })
                    }
                    className="p-1 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                    aria-label={section.isCollapsed ? 'Expand section' : 'Collapse section'}
                  >
                    {section.isCollapsed ? (
                      <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  <span className="text-[11px] font-mono text-[var(--cf-text-muted)] shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <select
                    aria-label="Section type"
                    value={section.type}
                    onChange={(e) =>
                      updateSection(section.id, {
                        type: e.target.value as ScriptSectionType,
                      })
                    }
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${typeMeta.accentClass}`}
                  >
                    {SCRIPT_SECTION_TYPES.map((st) => (
                      <option
                        key={st.type}
                        value={st.type}
                        className="bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)]"
                      >
                        {st.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    dir={dir}
                    value={section.title}
                    onChange={(e) =>
                      updateSection(section.id, { title: e.target.value })
                    }
                    className="flex-1 min-w-[120px] bg-transparent text-sm font-semibold text-[var(--cf-text-primary)] focus:outline-none focus:bg-[var(--cf-bg-inset)] rounded-lg px-2 py-0.5"
                    placeholder="Section title..."
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1 shrink-0">
                  <span className="text-[11px] text-[var(--cf-text-muted)] me-1">
                    {secWords}w · ~{formatDurationLabel(secDur)}
                  </span>
                  {(section.type === 'hook' || section.type === 'opening') && (
                    <button
                      type="button"
                      onClick={() => onOpenHookLabForSection(section)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[11px] font-medium text-amber-700 dark:text-amber-200 cursor-pointer"
                    >
                      <Flame className="w-3 h-3" />
                      Hook Lab
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenRefineSection(section)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/30 text-[11px] font-medium text-violet-700 dark:text-violet-200 cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    AI Refine
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    title="Move section up"
                    className="p-1 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === orderedSections.length - 1}
                    title="Move section down"
                    className="p-1 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateSection(section)}
                    title="Duplicate section"
                    className="p-1 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSection(section.id)}
                    title="Delete section"
                    className="p-1 rounded-md text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Section Body */}
              {!section.isCollapsed && (
                <div className="p-3.5 sm:p-4 space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-medium text-[var(--cf-text-muted)]">
                        Spoken Narration / Script Content
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConvertSectionToBullets(section)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--cf-text-muted)] hover:text-[var(--cf-primary)] px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] cursor-pointer"
                          title="Format lines as bullet points"
                        >
                          <ListChecks className="w-3 h-3" />
                          Bullets
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFormatSectionWhitespace(section)}
                          className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--cf-text-muted)] hover:text-[var(--cf-primary)] px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] cursor-pointer"
                          title="Clean extra spacing"
                        >
                          <Sparkles className="w-3 h-3" />
                          Clean Spacing
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={Math.max(4, Math.min(12, section.content.split('\n').length + 2))}
                      dir={dir}
                      value={section.content}
                      onChange={(e) =>
                        updateSection(section.id, { content: e.target.value })
                      }
                      placeholder={
                        script.language === 'Arabic'
                          ? 'اكتب النص المنطوق لهذا القسم هنا...'
                          : 'Write the spoken narration or script lines for this section...'
                      }
                      className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3.5 py-2.5 text-sm sm:text-[15px] text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] leading-relaxed focus:outline-none focus:border-[var(--cf-primary)] resize-y"
                    />
                  </div>

                  {/* Quick Visual & On-Screen Row */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                        On-Screen Text / Lower-Third
                      </label>
                      <input
                        type="text"
                        dir={dir}
                        value={section.onScreenText || ''}
                        onChange={(e) =>
                          updateSection(section.id, { onScreenText: e.target.value })
                        }
                        placeholder="Bold caption or title card overlay..."
                        className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                        Visual Directions / B-Roll Cue
                      </label>
                      <input
                        type="text"
                        dir={dir}
                        value={section.visualDirections || ''}
                        onChange={(e) =>
                          updateSection(section.id, { visualDirections: e.target.value })
                        }
                        placeholder="What viewers see while this section plays..."
                        className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                      />
                    </div>
                  </div>

                  {/* Toggle Advanced Production Notes for Section */}
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProductionFields((prev) => ({
                          ...prev,
                          [section.id]: !prev[section.id],
                        }))
                      }
                      className="text-[11px] font-semibold text-[var(--cf-primary)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {showProd ? (
                        <ChevronDown className="w-3 h-3" />
                      ) : (
                        <ChevronRight className="w-3 h-3 rtl:rotate-180" />
                      )}
                      {showProd
                        ? 'Hide Dialogue, Camera, Audio & Transition Fields'
                        : 'Show Dialogue, Camera, Audio, Transition & Production Notes'}
                    </button>

                    {showProd && (
                      <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2.5 p-3 rounded-xl bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)]">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">
                            Dialogue (Optional / Multi-Speaker)
                          </label>
                          <textarea
                            rows={2}
                            dir={dir}
                            value={section.dialogue || ''}
                            onChange={(e) =>
                              updateSection(section.id, { dialogue: e.target.value })
                            }
                            placeholder="HOST: ... / GUEST: ..."
                            className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">
                            Camera Notes
                          </label>
                          <input
                            type="text"
                            value={section.cameraNotes || ''}
                            onChange={(e) =>
                              updateSection(section.id, { cameraNotes: e.target.value })
                            }
                            placeholder="e.g., Slow push-in, 35mm eye level"
                            className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">
                            Sound & Music Notes
                          </label>
                          <input
                            type="text"
                            value={section.audioNotes || ''}
                            onChange={(e) =>
                              updateSection(section.id, { audioNotes: e.target.value })
                            }
                            placeholder="e.g., Lo-fi beat -18dB, crisp pop SFX"
                            className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">
                            Transition Into Next Beat
                          </label>
                          <input
                            type="text"
                            value={section.transition || ''}
                            onChange={(e) =>
                              updateSection(section.id, { transition: e.target.value })
                            }
                            placeholder="e.g., J-Cut, Whip Pan, Match Cut"
                            className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">
                            Target Section Duration (sec)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={1800}
                            value={section.estimatedSec ?? secDur}
                            onChange={(e) =>
                              updateSection(section.id, {
                                estimatedSec: Math.max(1, Number(e.target.value) || 5),
                              })
                            }
                            className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">
                            Section Production Notes
                          </label>
                          <input
                            type="text"
                            dir={dir}
                            value={section.productionNotes || ''}
                            onChange={(e) =>
                              updateSection(section.id, {
                                productionNotes: e.target.value,
                              })
                            }
                            placeholder="Props, screen prep, or retakes reminder..."
                            className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
