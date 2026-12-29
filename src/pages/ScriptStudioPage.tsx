import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  BookTemplate,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileEdit,
  Film,
  Flame,
  History,
  MonitorPlay,
  Send,
  Sparkles,
  Video,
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
  SavedHook,
  ScriptAnalysisReport,
  ScriptCollection,
  ScriptFormatType,
  ScriptSection,
  ScriptTemplate,
  ScriptVersionSnapshot,
  StudioScript,
  VideoScene,
  ViewStateMode,
} from '../types/creatorflow';
import type { AiModelId, AiProjectContextPayload } from '../types/ai';
import { useToast } from '../components/ui/ToastProvider';
import { useI18n } from '../i18n';
import { LoadingSkeleton, ErrorState } from '../components/ui/StateViews';
import { ModalDialog } from '../components/ui/ModalDialog';
import {
  SmartWorkflowAssistant,
  type WizardStepDefinition,
} from '../components/ui';
import { CREATIVE_ACCENT_TOKENS, STUDIO_TOKENS } from '../styles/designTokens';
import { useFlushPendingSave } from '../lib/androidBackHandler';
import {
  buildBlankStudioScript,
  buildScriptFromTemplate,
  buildTemplateFromScript,
  createScriptVersionSnapshot,
  duplicateStudioScript,
  restoreScriptFromVersionSnapshot,
  SCRIPT_FORMAT_TYPES,
  SCRIPT_STATUS_META,
} from '../utils/scriptStudioUtils';
import { ScriptLibraryView } from '../components/script-studio/ScriptLibraryView';
import { ScriptEditorWorkspace } from '../components/script-studio/ScriptEditorWorkspace';
import { SceneBuilderPanel } from '../components/script-studio/SceneBuilderPanel';
import { AiScriptGeneratorModal } from '../components/script-studio/AiScriptGeneratorModal';
import { HookLabPanel } from '../components/script-studio/HookLabPanel';
import { AiScriptRefinementDrawer } from '../components/script-studio/AiScriptRefinementDrawer';
import { ScriptAnalyzerPanel } from '../components/script-studio/ScriptAnalyzerPanel';
import { ScriptVersionsPanel } from '../components/script-studio/ScriptVersionsPanel';
import { TeleprompterModal } from '../components/script-studio/TeleprompterModal';
import { ScriptExportModal } from '../components/script-studio/ScriptExportModal';

interface ScriptWizardState extends Record<string, unknown> {
  title: string;
  scriptType: ScriptFormatType;
  platform: ContentPlatform;
  language: ContentLanguage;
  targetAudience: string;
  tone: string;
  objective: string;
  openingHook: string;
  mainPointsText: string;
  podcastGuest: string;
  estimatedDurationSec: number;
  cta: string;
}

type StudioWorkspaceTab =
  | 'editor'
  | 'scenes'
  | 'hook-lab'
  | 'ai-refine'
  | 'analyzer'
  | 'versions';

interface ScriptStudioPageProps {
  project: Project;
  projects: Project[];
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  scripts: StudioScript[];
  scriptCollections: ScriptCollection[];
  scriptTemplates: ScriptTemplate[];
  savedHooks: SavedHook[];
  preferredModel: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  viewState: ViewStateMode;
  onCreateScript: (script: StudioScript) => void;
  onUpdateScript: (script: StudioScript, options?: { syncScenes?: boolean; markWorkflowStage?: Project['workflowStage'] }) => void;
  onDeleteScript: (scriptId: string) => void;
  onCreateCollection: (col: ScriptCollection) => void;
  onDeleteCollection: (colId: string) => void;
  onCreateTemplate: (tpl: ScriptTemplate) => void;
  onUpdateTemplate: (tpl: ScriptTemplate) => void;
  onDeleteTemplate: (tplId: string) => void;
  onSaveFavoriteHook: (hook: SavedHook) => void;
  onDeleteFavoriteHook: (hookId: string) => void;
  onNavigate: (page: PageId, projectId?: string) => void;
  onResetViewState: () => void;
}

export const ScriptStudioPage: React.FC<ScriptStudioPageProps> = ({
  project,
  projects,
  ideas,
  plannerItems,
  mediaAssets,
  scripts,
  scriptCollections,
  scriptTemplates,
  savedHooks,
  preferredModel,
  projectContext,
  viewState,
  onCreateScript,
  onUpdateScript,
  onDeleteScript,
  onCreateCollection,
  onDeleteCollection,
  onCreateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
  onSaveFavoriteHook,
  onDeleteFavoriteHook,
  onNavigate,
  onResetViewState,
}) => {
  const toast = useToast();
  const { isRtl, formatNumber } = useI18n();

  // Default to the script linked to the active project if present, else library view
  const defaultLinkedScript = useMemo(
    () => scripts.find((s) => s.projectId === project.id) || scripts[0] || null,
    [scripts, project.id]
  );

  const [mode, setMode] = useState<'library' | 'studio'>(
    defaultLinkedScript ? 'studio' : 'library'
  );
  const [activeScriptId, setActiveScriptId] = useState<string | null>(
    defaultLinkedScript?.id ?? null
  );
  const [studioTab, setStudioTab] = useState<StudioWorkspaceTab>('editor');
  const [refineTargetSectionId, setRefineTargetSectionId] = useState<string | null>(null);

  const [isAiGenOpen, setIsAiGenOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isTeleprompterOpen, setIsTeleprompterOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isSaveTemplateOpen, setIsSaveTemplateOpen] = useState(false);
  const [templateNameInput, setTemplateNameInput] = useState('');
  const [templateDescInput, setTemplateDescInput] = useState('');

  const scriptWizardInitialState = useMemo<ScriptWizardState>(
    () => ({
      title: '',
      scriptType: project.aspectRatio === '9:16' ? 'Short-form Video' : 'YouTube Video',
      platform: project.primaryPlatform,
      language: project.language,
      targetAudience: project.targetAudience || '',
      tone: project.tone || 'Clear, engaging, practical',
      objective: project.objective || '',
      openingHook: '',
      mainPointsText: '',
      podcastGuest: '',
      estimatedDurationSec: project.aspectRatio === '9:16' ? 45 : 180,
      cta: '',
    }),
    [project]
  );

  const scriptWizardSteps = useMemo<WizardStepDefinition<ScriptWizardState>[]>(
    () => [
      {
        id: 'script-brief',
        title: isRtl ? 'موجز النص والمنصة' : 'Script Brief & Format',
        purpose: isRtl
          ? 'حدد عنوان النص والصيغة والمنصة مع الاستفادة من بيانات المشروع النشط.'
          : 'Name your script and select its format and channel pre-seeded from your active project.',
        validate: (s) => {
          if (!String(s.title || '').trim()) {
            return isRtl ? 'يرجى إدخال عنوان النص.' : 'Please enter a script title.';
          }
          return null;
        },
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'عنوان النص' : 'Script Title'}
              </label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={isRtl ? 'مثال: دليل المونتاج السريع في 60 ثانية' : 'e.g. How to Cut Editing Time in Half'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'نوع النص' : 'Script Format'}
                </label>
                <select
                  value={state.scriptType}
                  onChange={(e) => updateField('scriptType', e.target.value as ScriptFormatType)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  {SCRIPT_FORMAT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'المنصة المستهدفة' : 'Platform'}
                </label>
                <select
                  value={state.platform}
                  onChange={(e) => updateField('platform', e.target.value as ContentPlatform)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  {(
                    [
                      'YouTube',
                      'TikTok',
                      'Instagram',
                      'LinkedIn',
                      'X / Twitter',
                      'Newsletter',
                      'Podcast',
                    ] as ContentPlatform[]
                  ).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'hook-beats',
        title: isRtl ? 'الافتتاحية ومحاور النص' : 'Opening Hook & Key Beats',
        purpose: isRtl
          ? 'اكتب الخطاف الافتتاحي والنقاط الأساسية التي سيبنى عليها محرر المشاهد.'
          : 'Outline the opening hook, duration target, and core talking points.',
        shouldShow: (s) => s.scriptType !== 'Podcast' && s.scriptType !== 'Interview',
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الجملة الافتتاحية (Hook)' : 'Opening Hook'}
              </label>
              <textarea
                rows={2}
                value={state.openingHook}
                onChange={(e) => updateField('openingHook', e.target.value)}
                placeholder={isRtl ? 'هل لاحظت أن معظم المقاطع تفقد المشاهد هنا؟' : 'Start with a bold question or visual contrast...'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'النقاط الرئيسية (نقطة في كل سطر)' : 'Key Talking Points (one per line)'}
                </label>
                <textarea
                  rows={3}
                  value={state.mainPointsText}
                  onChange={(e) => updateField('mainPointsText', e.target.value)}
                  placeholder={'Setup the core problem\nWalk through the 3-step workflow\nShow concrete before/after result'}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'المدة التقديرية (ثانية)' : 'Est. Duration (sec)'}
                </label>
                <input
                  type="number"
                  min={15}
                  max={3600}
                  value={state.estimatedDurationSec}
                  onChange={(e) =>
                    updateField('estimatedDurationSec', Math.max(15, Number(e.target.value) || 60))
                  }
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'interview-setup',
        title: isRtl ? 'محاور الحوار والضيف' : 'Guest & Discussion Prompts',
        purpose: isRtl
          ? 'جهز زاوية الضيف وأسئلة الحلقة الخاصة بالبودكاست أو المقابلة.'
          : 'Capture guest context and core interview prompts for your episode rundown.',
        shouldShow: (s) => s.scriptType === 'Podcast' || s.scriptType === 'Interview',
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الضيف أو محور الحلقة' : 'Guest / Episode Focus'}
              </label>
              <input
                type="text"
                value={state.podcastGuest}
                onChange={(e) => updateField('podcastGuest', e.target.value)}
                placeholder={isRtl ? 'الاسم والمجال الرئيسي للحلقة' : 'Guest name or episode central theme'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الأسئلة والمحاور' : 'Core Discussion Prompts'}
              </label>
              <textarea
                rows={3}
                value={state.mainPointsText}
                onChange={(e) => updateField('mainPointsText', e.target.value)}
                placeholder={'Opening story\nTurning point lesson\nPractical advice for listeners'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
      {
        id: 'tone-cta',
        title: isRtl ? 'النبرة والدعوة لاتخاذ إجراء' : 'Tone, Audience & CTA',
        purpose: isRtl
          ? 'خصص نبرة النص والجمهور والخاتمة، أو تخطَّ هذه الخطوة لفتح المحرر مباشرة.'
          : 'Fine-tune voice tone, audience, and closing CTA — or skip right into the editor.',
        optional: true,
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'نبرة الأسلوب' : 'Voice & Tone'}
                </label>
                <input
                  type="text"
                  value={state.tone}
                  onChange={(e) => updateField('tone', e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'الجمهور المستهدف' : 'Target Audience'}
                </label>
                <input
                  type="text"
                  value={state.targetAudience}
                  onChange={(e) => updateField('targetAudience', e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الدعوة لاتخاذ إجراء (CTA)' : 'Closing Call to Action'}
              </label>
              <input
                type="text"
                value={state.cta}
                onChange={(e) => updateField('cta', e.target.value)}
                placeholder={isRtl ? 'اشترك وحمّل القالب من الوصف' : 'Subscribe and grab the workflow template below'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
    ],
    [isRtl]
  );

  const handleCompleteScriptWizard = (s: ScriptWizardState) => {
    const base = buildBlankStudioScript({
      title: String(s.title).trim(),
      platform: s.platform,
      language: s.language,
      scriptType: s.scriptType,
      projectId: project.id,
    });
    const nowStamp = Date.now();
    const bodyText =
      String(s.mainPointsText || '').trim() ||
      (s.podcastGuest ? `Guest / Focus: ${s.podcastGuest}` : '');

    const sections: ScriptSection[] = [
      {
        id: `sec-wiz-${nowStamp}-1`,
        type: 'hook',
        title: s.scriptType === 'Podcast' || s.scriptType === 'Interview' ? 'Cold Open' : 'Opening Hook (0–5s)',
        order: 1,
        content: String(s.openingHook || s.podcastGuest || '').trim(),
        estimatedSec: 6,
      },
      {
        id: `sec-wiz-${nowStamp}-2`,
        type: 'main-content',
        title: s.scriptType === 'Podcast' || s.scriptType === 'Interview' ? 'Discussion Rundown' : 'Main Script Body',
        order: 2,
        content: bodyText,
        estimatedSec: Math.max(20, Number(s.estimatedDurationSec || 90) - 16),
      },
      {
        id: `sec-wiz-${nowStamp}-3`,
        type: 'cta',
        title: 'Conclusion & CTA',
        order: 3,
        content: String(s.cta || '').trim(),
        estimatedSec: 10,
      },
    ];

    const created: StudioScript = {
      ...base,
      targetAudience: String(s.targetAudience || '').trim() || project.targetAudience,
      tone: String(s.tone || '').trim() || base.tone,
      objective: String(s.objective || '').trim() || project.objective,
      estimatedDurationSec: Number(s.estimatedDurationSec) || base.estimatedDurationSec,
      cta: String(s.cta || '').trim(),
      sections,
    };

    onCreateScript(created);
    setActiveScriptId(created.id);
    lastSyncedScriptIdRef.current = created.id;
    setDraft(created);
    setUndoStack([]);
    setRedoStack([]);
    setSaveStatus('saved');
    setMode('studio');
    setStudioTab('editor');
    toast.notify({
      title: isRtl ? 'تم إنشاء النص' : 'Script Created',
      message: isRtl
        ? `تم إعداد "${created.title}" عبر معالج العمل الذكي.`
        : `Prepared "${created.title}" via Guided Script Wizard.`,
      tone: 'success',
    });
  };

  // Draft editing state + Undo/Redo + Auto-save
  const persistedActiveScript = useMemo(
    () => scripts.find((s) => s.id === activeScriptId) || null,
    [scripts, activeScriptId]
  );

  const [draft, setDraft] = useState<StudioScript | null>(persistedActiveScript);
  const [undoStack, setUndoStack] = useState<StudioScript[]>([]);
  const [redoStack, setRedoStack] = useState<StudioScript[]>([]);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'dirty' | 'autosaved'>('saved');
  const [lastSavedTime, setLastSavedTime] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  const autoSaveTimerRef = useRef<number | null>(null);
  const lastSyncedScriptIdRef = useRef<string | null>(persistedActiveScript?.id ?? null);

  // Sync draft when switching to a different script or when external updates arrive
  useEffect(() => {
    if (!persistedActiveScript) {
      if (mode === 'studio' && scripts.length > 0) {
        setActiveScriptId(scripts[0].id);
      } else {
        setDraft(null);
      }
      return;
    }

    if (lastSyncedScriptIdRef.current !== persistedActiveScript.id) {
      lastSyncedScriptIdRef.current = persistedActiveScript.id;
      setDraft(persistedActiveScript);
      setUndoStack([]);
      setRedoStack([]);
      setSaveStatus('saved');
    } else if (!draft) {
      setDraft(persistedActiveScript);
    }
  }, [persistedActiveScript, mode, scripts, draft]);

  // Debounced auto-save
  useEffect(() => {
    if (!draft || saveStatus !== 'dirty') return;
    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);

    autoSaveTimerRef.current = window.setTimeout(() => {
      const stamp = new Date().toISOString().slice(0, 10);
      const savedDraft: StudioScript = {
        ...draft,
        updatedAt: stamp,
        lastOpenedAt: new Date().toISOString(),
      };
      onUpdateScript(savedDraft, { syncScenes: true });
      setSaveStatus('autosaved');
      setLastSavedTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }, 650);

    return () => {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    };
  }, [draft, saveStatus, onUpdateScript]);

  useFlushPendingSave(saveStatus === 'dirty' && Boolean(draft), () => {
    if (!draft) return;
    if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
    const stamp = new Date().toISOString().slice(0, 10);
    onUpdateScript(
      {
        ...draft,
        updatedAt: stamp,
        lastOpenedAt: new Date().toISOString(),
      },
      { syncScenes: true }
    );
    setSaveStatus('autosaved');
  });

  if (viewState === 'loading') return <LoadingSkeleton />;
  if (viewState === 'error') {
    return (
      <ErrorState
        title="Script Studio state interrupted"
        message="Unable to load Script Studio workspace. Reset to recover."
        onRetry={onResetViewState}
      />
    );
  }

  const commitDraftChange = (
    next: StudioScript,
    recordUndo = true,
    immediateSave = false,
    syncOptions?: { syncScenes?: boolean; markWorkflowStage?: Project['workflowStage'] }
  ) => {
    if (recordUndo && draft) {
      setUndoStack((prev) => [...prev.slice(-24), draft]);
      setRedoStack([]);
    }
    const stamped: StudioScript = {
      ...next,
      updatedAt: new Date().toISOString().slice(0, 10),
      lastOpenedAt: new Date().toISOString(),
    };
    setDraft(stamped);
    if (immediateSave) {
      if (autoSaveTimerRef.current) window.clearTimeout(autoSaveTimerRef.current);
      onUpdateScript(stamped, syncOptions ?? { syncScenes: true });
      setSaveStatus('saved');
      setLastSavedTime(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    } else {
      setSaveStatus('dirty');
    }
  };

  const handleManualSave = () => {
    if (!draft) return;
    commitDraftChange(draft, false, true, { syncScenes: true });
    toast.notify({
      title: 'Script Saved',
      message: `"${draft.title}" saved to your workspace.`,
      tone: 'success',
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0 || !draft) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [draft, ...prev.slice(0, 24)]);
    setDraft(previous);
    setSaveStatus('dirty');
  };

  const handleRedo = () => {
    if (redoStack.length === 0 || !draft) return;
    const next = redoStack[0];
    setRedoStack((prev) => prev.slice(1));
    setUndoStack((prev) => [...prev.slice(-24), draft]);
    setDraft(next);
    setSaveStatus('dirty');
  };

  const handleOpenScript = (scriptId: string) => {
    const found = scripts.find((s) => s.id === scriptId);
    if (!found) return;
    setActiveScriptId(scriptId);
    lastSyncedScriptIdRef.current = scriptId;
    setDraft(found);
    setUndoStack([]);
    setRedoStack([]);
    setSaveStatus('saved');
    setMode('studio');
    setStudioTab('editor');
    onUpdateScript({ ...found, lastOpenedAt: new Date().toISOString() }, { syncScenes: false });
  };

  const handleCreateBlankScript = (opts?: { collectionId?: string | null }) => {
    const fresh = buildBlankStudioScript({
      platform: project.primaryPlatform,
      language: project.language,
      collectionId: opts?.collectionId ?? null,
    });
    onCreateScript(fresh);
    setActiveScriptId(fresh.id);
    lastSyncedScriptIdRef.current = fresh.id;
    setDraft(fresh);
    setUndoStack([]);
    setRedoStack([]);
    setSaveStatus('saved');
    setMode('studio');
    setStudioTab('editor');
    toast.notify({
      title: 'New Script Created',
      message: 'Start writing directly in Script Studio — no AI required.',
      tone: 'success',
    });
  };

  const handleDuplicateScript = (target: StudioScript) => {
    const copy = duplicateStudioScript(target);
    onCreateScript(copy);
    toast.notify({
      title: 'Script Duplicated',
      message: `Created "${copy.title}".`,
      tone: 'success',
    });
  };

  const handleToggleArchive = (target: StudioScript) => {
    const nextStatus = target.status === 'archived' ? 'draft' : 'archived';
    onUpdateScript({ ...target, status: nextStatus }, { syncScenes: false });
    if (draft?.id === target.id) {
      setDraft({ ...draft, status: nextStatus });
    }
    toast.notify({
      title: nextStatus === 'archived' ? 'Script Archived' : 'Script Restored',
      message: `"${target.title}" moved to ${nextStatus === 'archived' ? 'Archived' : 'Drafts'}.`,
      tone: 'info',
    });
  };

  const handleDeleteScript = (scriptId: string) => {
    const target = scripts.find((s) => s.id === scriptId);
    onDeleteScript(scriptId);
    if (activeScriptId === scriptId) {
      setActiveScriptId(null);
      setDraft(null);
      setMode('library');
    }
    toast.notify({
      title: 'Script Deleted',
      message: target ? `Removed "${target.title}".` : 'Script removed.',
      tone: 'warning',
    });
  };

  const handleUseTemplate = (template: ScriptTemplate) => {
    const fresh = buildScriptFromTemplate(template);
    onCreateScript(fresh);
    setActiveScriptId(fresh.id);
    lastSyncedScriptIdRef.current = fresh.id;
    setDraft(fresh);
    setUndoStack([]);
    setRedoStack([]);
    setSaveStatus('saved');
    setMode('studio');
    setStudioTab('editor');
    toast.notify({
      title: 'Script Created from Template',
      message: `Loaded "${template.name}" into Script Studio.`,
      tone: 'success',
    });
  };

  const handleDuplicateTemplate = (template: ScriptTemplate) => {
    const today = new Date().toISOString().slice(0, 10);
    const copy: ScriptTemplate = {
      ...template,
      id: `stpl-custom-${Date.now()}`,
      name: `${template.name} (Custom Copy)`,
      isBuiltIn: false,
      createdAt: today,
      updatedAt: today,
    };
    onCreateTemplate(copy);
    toast.notify({
      title: 'Template Duplicated',
      message: `Saved editable copy "${copy.name}".`,
      tone: 'success',
    });
  };

  const handleSaveCurrentAsTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const tpl = buildTemplateFromScript(draft, templateNameInput, templateDescInput);
    onCreateTemplate(tpl);
    setIsSaveTemplateOpen(false);
    setTemplateNameInput('');
    setTemplateDescInput('');
    toast.notify({
      title: 'Custom Template Saved',
      message: `"${tpl.name}" is now available in your Script Templates library.`,
      tone: 'success',
    });
  };

  // Pre-AI Backup helper so AI edits NEVER overwrite user content silently
  const withPreAiBackup = (base: StudioScript, reasonLabel: string): StudioScript => {
    const backup = createScriptVersionSnapshot(base, {
      label: `Pre-AI Backup (${reasonLabel})`,
      description: `Automatic backup created before applying ${reasonLabel}.`,
      isAutoBackup: true,
    });
    return {
      ...base,
      versions: [backup, ...base.versions],
    };
  };

  const handleInsertHookFromLab = (hookText: string) => {
    if (!draft) return;
    const backedUp = withPreAiBackup(draft, 'Hook Lab Insert');
    const ordered = [...backedUp.sections].sort((a, b) => a.order - b.order);
    const hookIdx = ordered.findIndex(
      (s) => s.type === 'hook' || s.type === 'opening'
    );
    let nextSections: ScriptSection[];
    if (hookIdx >= 0) {
      nextSections = ordered.map((s, idx) =>
        idx === hookIdx ? { ...s, content: hookText } : s
      );
    } else {
      const inserted: ScriptSection = {
        id: `sec-hook-${Date.now()}`,
        type: 'hook',
        title: 'Opening Hook',
        order: 1,
        content: hookText,
        estimatedSec: 5,
      };
      nextSections = [inserted, ...ordered].map((s, i) => ({ ...s, order: i + 1 }));
    }
    commitDraftChange({ ...backedUp, sections: nextSections }, true, true);
    toast.notify({
      title: 'Hook Inserted',
      message: 'Updated script hook and saved a Pre-AI Backup snapshot.',
      tone: 'success',
    });
  };

  const handleApplyRefinedText = (payload: {
    scope: 'section' | 'full';
    sectionId?: string;
    refinedText: string;
    actionLabel: string;
    suggestedCta?: string;
  }) => {
    if (!draft) return;
    const backedUp = withPreAiBackup(draft, payload.actionLabel);
    const ordered = [...backedUp.sections].sort((a, b) => a.order - b.order);

    let nextSections = ordered;
    if (payload.scope === 'section' && payload.sectionId) {
      nextSections = ordered.map((s) =>
        s.id === payload.sectionId ? { ...s, content: payload.refinedText } : s
      );
    } else if (ordered.length > 0) {
      const bodyIdx = ordered.findIndex((s) => s.type === 'main-content');
      const targetIdx = bodyIdx >= 0 ? bodyIdx : 0;
      nextSections = ordered.map((s, idx) =>
        idx === targetIdx ? { ...s, content: payload.refinedText } : s
      );
    }

    commitDraftChange(
      {
        ...backedUp,
        sections: nextSections,
        ...(payload.suggestedCta ? { cta: payload.suggestedCta } : {}),
      },
      true,
      true
    );
    toast.notify({
      title: 'Refinement Applied',
      message: `Applied "${payload.actionLabel}" with an automatic Pre-AI Backup.`,
      tone: 'success',
    });
  };

  const handleApplyAnalyzerRewrite = (
    sectionTitle: string,
    suggestedRewrite: string
  ) => {
    if (!draft) return;
    const backedUp = withPreAiBackup(draft, `Analyzer Rewrite: ${sectionTitle}`);
    const ordered = [...backedUp.sections].sort((a, b) => a.order - b.order);
    const matchIdx = ordered.findIndex(
      (s) => s.title.toLowerCase() === sectionTitle.toLowerCase()
    );
    const fallbackIdx =
      matchIdx >= 0
        ? matchIdx
        : ordered.findIndex((s) =>
            s.title.toLowerCase().includes(sectionTitle.toLowerCase().slice(0, 12))
          );

    if (fallbackIdx < 0) {
      const appended: ScriptSection = {
        id: `sec-an-${Date.now()}`,
        type: 'custom',
        title: `${sectionTitle} (Suggested Rewrite)`,
        order: ordered.length + 1,
        content: suggestedRewrite,
      };
      commitDraftChange(
        { ...backedUp, sections: [...ordered, appended] },
        true,
        true
      );
    } else {
      const nextSections = ordered.map((s, idx) =>
        idx === fallbackIdx ? { ...s, content: suggestedRewrite } : s
      );
      commitDraftChange({ ...backedUp, sections: nextSections }, true, true);
    }
    toast.notify({
      title: 'Suggestion Applied',
      message: `Updated "${sectionTitle}" and saved an automatic Pre-AI Backup.`,
      tone: 'success',
    });
  };

  const handleSendToVideoStudio = () => {
    if (!draft) return;
    const targetProjectId = draft.projectId || project.id;
    const linkedDraft: StudioScript = {
      ...draft,
      projectId: targetProjectId,
      status: draft.status === 'draft' ? 'in-progress' : draft.status,
    };
    commitDraftChange(linkedDraft, false, true, {
      syncScenes: true,
      markWorkflowStage: 'Production',
    });
    toast.notify({
      title: 'Synced to Video Studio',
      message: `Script and ${linkedDraft.scenes.length} scene(s) synced cleanly to your project.`,
      tone: 'success',
    });
    onNavigate('video-studio', targetProjectId);
  };

  const handleSendToReview = () => {
    if (!draft) return;
    const updated: StudioScript = {
      ...draft,
      status: 'review',
    };
    commitDraftChange(updated, true, true, {
      syncScenes: true,
      markWorkflowStage: 'Review',
    });
    toast.notify({
      title: 'Sent to Review',
      message: `"${draft.title}" marked In Review.`,
      tone: 'success',
    });
  };

  const STUDIO_GROUPS: Array<{
    id: 'write' | 'ai' | 'history';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    tabs: Array<{
      id: StudioWorkspaceTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: string | number;
    }>;
  }> = [
    {
      id: 'write',
      label: isRtl ? 'الكتابة والمشاهد' : 'Write & Structure',
      icon: FileEdit,
      tabs: [
        { id: 'editor', label: isRtl ? 'محرر النص' : 'Script Editor', icon: FileEdit, badge: draft?.sections.length },
        { id: 'scenes', label: isRtl ? 'تقسيم المشاهد' : 'Scene Builder', icon: Film, badge: draft?.scenes.length },
      ],
    },
    {
      id: 'ai',
      label: isRtl ? 'الذكاء والتحليل' : 'AI & Analysis',
      icon: Wand2,
      tabs: [
        { id: 'hook-lab', label: isRtl ? 'مختبر الافتتاحيات' : 'Hook Lab', icon: Flame },
        { id: 'ai-refine', label: isRtl ? 'تحسين بالذكاء' : 'AI Refine (21)', icon: Wand2 },
        { id: 'analyzer', label: isRtl ? 'تحليل النص' : 'Analyzer', icon: ClipboardCheck },
      ],
    },
    {
      id: 'history',
      label: isRtl ? 'الملقن والإصدارات' : 'Teleprompter & Versions',
      icon: History,
      tabs: [
        { id: 'versions', label: isRtl ? 'سجل الإصدارات' : 'Versions', icon: History, badge: draft?.versions.length },
      ],
    },
  ];

  const activeGroup =
    STUDIO_GROUPS.find((g) => g.tabs.some((t) => t.id === studioTab)) || STUDIO_GROUPS[0];

  const linkedProject = useMemo(
    () => (draft?.projectId ? projects.find((p) => p.id === draft.projectId) || null : null),
    [draft?.projectId, projects]
  );

  return (
    <div data-cf-ui="true" className="space-y-4 min-w-0">
      {mode === 'library' || !draft ? (
        <ScriptLibraryView
          scripts={scripts}
          collections={scriptCollections}
          templates={scriptTemplates}
          projects={projects}
          ideas={ideas}
          activeScriptId={activeScriptId}
          onOpenScript={handleOpenScript}
          onCreateBlankScript={handleCreateBlankScript}
          onOpenAiGenerator={() => setIsAiGenOpen(true)}
          onOpenWizard={() => setIsWizardOpen(true)}
          onDuplicateScript={handleDuplicateScript}
          onToggleArchiveScript={handleToggleArchive}
          onDeleteScript={handleDeleteScript}
          onCreateCollection={onCreateCollection}
          onDeleteCollection={onDeleteCollection}
          onUseTemplate={handleUseTemplate}
          onDuplicateTemplate={handleDuplicateTemplate}
          onUpdateTemplate={onUpdateTemplate}
          onDeleteTemplate={onDeleteTemplate}
        />
      ) : (
        /* Active Script Studio Environment */
        <div className="space-y-4 min-w-0">
          {/* Studio Top Navigation & Workflow Actions */}
          <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 sm:p-4 shadow-sm space-y-3">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setMode('library')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  {isRtl ? 'كل النصوص' : 'All Scripts'}
                </button>

                <select
                  aria-label={isRtl ? 'تبديل النص النشط' : 'Switch active script'}
                  value={draft.id}
                  onChange={(e) => handleOpenScript(e.target.value)}
                  className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 min-h-[38px] text-xs font-semibold text-[var(--cf-text-primary)] max-w-[260px] truncate focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  {scripts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({SCRIPT_STATUS_META[s.status].label})
                    </option>
                  ))}
                </select>

                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${SCRIPT_STATUS_META[draft.status].badgeClass}`}
                >
                  {SCRIPT_STATUS_META[draft.status].label}
                </span>

                {linkedProject && (
                  <button
                    type="button"
                    onClick={() => onNavigate('projects', linkedProject.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 min-h-[34px] rounded-md bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)] hover:opacity-85 transition max-w-[210px] truncate cursor-pointer"
                    title={isRtl ? `فتح المشروع: ${linkedProject.title}` : `Open project: ${linkedProject.title}`}
                  >
                    <BookOpen className="w-3 h-3 shrink-0" />
                    <span className="truncate">{linkedProject.title}</span>
                  </button>
                )}

                <span
                  className={`text-[11px] px-2 py-0.5 rounded-md border font-medium tabular-nums ${
                    saveStatus === 'dirty'
                      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
                      : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                  }`}
                >
                  {saveStatus === 'dirty'
                    ? (isRtl ? 'تعديلات غير محفوظة…' : 'Unsaved edits…')
                    : saveStatus === 'autosaved'
                      ? (isRtl ? `حفظ تلقائي · ${lastSavedTime}` : `Auto-saved · ${lastSavedTime}`)
                      : (isRtl ? `محفوظ · ${lastSavedTime}` : `Saved · ${lastSavedTime}`)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsWizardOpen(true)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl border text-xs font-semibold transition cursor-pointer ${CREATIVE_ACCENT_TOKENS.purple.softSurface}`}
                >
                  <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {isRtl ? 'معالج النص' : 'Guided Wizard'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAiGenOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-[var(--cf-primary-foreground)] shadow-sm transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isRtl ? 'توليد بالذكاء' : 'AI Generate'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsTeleprompterOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-primary)] transition cursor-pointer"
                >
                  <MonitorPlay className="w-3.5 h-3.5 text-[var(--cf-primary-text)]" />
                  {isRtl ? 'الملقن' : 'Teleprompter'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsExportOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  {isRtl ? 'تصدير' : 'Export'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTemplateNameInput(`${draft.title} Template`);
                    setTemplateDescInput(draft.description || '');
                    setIsSaveTemplateOpen(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition cursor-pointer"
                >
                  <BookTemplate className="w-3.5 h-3.5" />
                  {isRtl ? 'حفظ كقالب' : 'Save Template'}
                </button>
                <button
                  type="button"
                  onClick={handleSendToReview}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-medium text-amber-700 dark:text-amber-200 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isRtl ? 'للمراجعة' : 'Send to Review'}
                </button>
                <button
                  type="button"
                  onClick={handleSendToVideoStudio}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-200 transition cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  {isRtl ? 'إلى استوديو الفيديو' : 'Video Studio'}
                </button>
              </div>
            </div>

            {/* Simplified 3 Primary Studio Mode Tabs + Contextual Sub-View */}
            <div className="pt-2.5 border-t border-[var(--cf-border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {STUDIO_GROUPS.map((group) => {
                  const Icon = group.icon;
                  const active = activeGroup.id === group.id;
                  return (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => setStudioTab(group.tabs[0].id)}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                          : 'bg-transparent border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{group.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeGroup.tabs.length > 1 && (
                <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-[var(--cf-bg-inset)] p-1 border border-[var(--cf-border-subtle)]">
                  {activeGroup.tabs.map((t) => {
                    const SubIcon = t.icon;
                    const active = studioTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setStudioTab(t.id)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                            : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        <SubIcon className="w-3 h-3" />
                        <span>{t.label}</span>
                        {t.badge !== undefined && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold tabular-nums ${
                              active
                                ? 'bg-white/20 text-[var(--cf-primary-foreground)]'
                                : 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-muted)]'
                            }`}
                          >
                            {typeof t.badge === 'number' ? formatNumber(t.badge) : t.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Active Tab Content */}
          {studioTab === 'editor' && (
            <ScriptEditorWorkspace
              script={draft}
              projects={projects}
              ideas={ideas}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              collections={scriptCollections}
              canUndo={undoStack.length > 0}
              canRedo={redoStack.length > 0}
              saveStatus={saveStatus}
              lastSavedTime={lastSavedTime}
              onChangeScript={(next, rec) => commitDraftChange(next, rec)}
              onManualSave={handleManualSave}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onOpenRefineSection={(section) => {
                setRefineTargetSectionId(section.id);
                setStudioTab('ai-refine');
              }}
              onOpenHookLabForSection={() => setStudioTab('hook-lab')}
              onOpenLinkedPage={(page, projId) => onNavigate(page, projId)}
              onNotify={(title, message, tone) =>
                toast.notify({ title, message, tone: tone || 'info' })
              }
            />
          )}

          {studioTab === 'scenes' && (
            <SceneBuilderPanel
              script={draft}
              mediaAssets={mediaAssets}
              onChangeScenes={(nextScenes: VideoScene[]) =>
                commitDraftChange({ ...draft, scenes: nextScenes }, true, false)
              }
              onSyncToVideoStudio={handleSendToVideoStudio}
            />
          )}

          {studioTab === 'hook-lab' && (
            <HookLabPanel
              script={draft}
              savedHooks={savedHooks}
              preferredModel={preferredModel}
              projectContext={projectContext}
              onInsertHookIntoScript={handleInsertHookFromLab}
              onSaveFavoriteHook={onSaveFavoriteHook}
              onDeleteFavoriteHook={onDeleteFavoriteHook}
              onNotify={(title, message, tone) =>
                toast.notify({ title, message, tone: tone || 'info' })
              }
            />
          )}

          {studioTab === 'ai-refine' && (
            <AiScriptRefinementDrawer
              script={draft}
              initialSectionId={refineTargetSectionId}
              preferredModel={preferredModel}
              projectContext={projectContext}
              onApplyRefinedText={handleApplyRefinedText}
              onApplyGeneratedSections={(sections, actionLabel) => {
                const backedUp = withPreAiBackup(draft, actionLabel);
                commitDraftChange({ ...backedUp, sections }, true, true);
                setStudioTab('editor');
                toast.notify({
                  title: 'Script Sections Updated',
                  message: `Replaced with ${sections.length} structured sections (Pre-AI Backup saved).`,
                  tone: 'success',
                });
              }}
              onApplyGeneratedScenes={(scenes, actionLabel) => {
                const backedUp = withPreAiBackup(draft, actionLabel);
                commitDraftChange({ ...backedUp, scenes }, true, true);
                setStudioTab('scenes');
                toast.notify({
                  title: 'Scenes Loaded',
                  message: `Added ${scenes.length} scene(s) into Scene Builder (Pre-AI Backup saved).`,
                  tone: 'success',
                });
              }}
            />
          )}

          {studioTab === 'analyzer' && (
            <ScriptAnalyzerPanel
              script={draft}
              preferredModel={preferredModel}
              projectContext={projectContext}
              onSaveAnalysisReport={(report: ScriptAnalysisReport) => {
                commitDraftChange({ ...draft, lastAnalysis: report }, false, true);
                toast.notify({
                  title: 'Analysis Saved',
                  message: `Overall editorial score: ${report.overallScore.toFixed(1)} / 5.0.`,
                  tone: 'success',
                });
              }}
              onApplySectionSuggestion={handleApplyAnalyzerRewrite}
            />
          )}

          {studioTab === 'versions' && (
            <ScriptVersionsPanel
              script={draft}
              onSaveSnapshot={(label, description) => {
                const snap = createScriptVersionSnapshot(draft, {
                  label,
                  description,
                });
                commitDraftChange(
                  { ...draft, versions: [snap, ...draft.versions] },
                  false,
                  true
                );
                toast.notify({
                  title: 'Snapshot Saved',
                  message: `Saved version "${snap.label}".`,
                  tone: 'success',
                });
              }}
              onRestoreSnapshot={(snapshot: ScriptVersionSnapshot) => {
                const restored = restoreScriptFromVersionSnapshot(draft, snapshot);
                commitDraftChange(restored, true, true);
                toast.notify({
                  title: 'Version Restored',
                  message: `Restored "${snapshot.label}" (a safety backup of your previous draft was saved automatically).`,
                  tone: 'success',
                });
              }}
            />
          )}
        </div>
      )}

      {/* AI Script Generator Modal */}
      <AiScriptGeneratorModal
        isOpen={isAiGenOpen}
        onClose={() => setIsAiGenOpen(false)}
        projects={projects}
        ideas={ideas}
        activeScript={draft}
        preferredModel={preferredModel}
        projectContext={projectContext}
        onSaveGeneratedAsNew={(generatedScript) => {
          onCreateScript(generatedScript);
          setActiveScriptId(generatedScript.id);
          lastSyncedScriptIdRef.current = generatedScript.id;
          setDraft(generatedScript);
          setUndoStack([]);
          setRedoStack([]);
          setSaveStatus('saved');
          setMode('studio');
          setStudioTab('editor');
          toast.notify({
            title: 'AI Script Saved',
            message: `Created "${generatedScript.title}" with ${generatedScript.sections.length} sections and ${generatedScript.scenes.length} scenes.`,
            tone: 'success',
          });
        }}
        onApplyGeneratedToCurrent={
          draft
            ? (sections, scenes, meta) => {
                const backedUp = withPreAiBackup(draft, 'AI Script Generator');
                commitDraftChange(
                  {
                    ...backedUp,
                    title: meta.title || backedUp.title,
                    description: meta.description ?? backedUp.description,
                    cta: meta.cta ?? backedUp.cta,
                    productionNotes: meta.productionNotes ?? backedUp.productionNotes,
                    tags: meta.tags && meta.tags.length > 0 ? meta.tags : backedUp.tags,
                    sections,
                    scenes: scenes.length > 0 ? scenes : backedUp.scenes,
                  },
                  true,
                  true
                );
                setStudioTab('editor');
                toast.notify({
                  title: 'Applied Generated Script',
                  message: 'Updated current script and saved a Pre-AI Backup snapshot.',
                  tone: 'success',
                });
              }
            : undefined
        }
      />

      {/* Teleprompter Modal */}
      {draft && (
        <TeleprompterModal
          isOpen={isTeleprompterOpen}
          script={draft}
          onClose={() => setIsTeleprompterOpen(false)}
        />
      )}

      {/* Export Modal */}
      {draft && (
        <ScriptExportModal
          isOpen={isExportOpen}
          script={draft}
          onClose={() => setIsExportOpen(false)}
          onNotify={(title, message, tone) =>
            toast.notify({ title, message, tone: tone || 'info' })
          }
        />
      )}

      {/* Save Current Script as Template Modal */}
      <ModalDialog
        isOpen={isSaveTemplateOpen}
        onClose={() => setIsSaveTemplateOpen(false)}
        title="Save Script as Reusable Template"
        subtitle="Creates a reusable template copy of your current sections and scenes. Future edits or deleting this template will never affect your scripts."
      >
        <form onSubmit={handleSaveCurrentAsTemplate} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">Template Name</label>
            <input
              type="text"
              value={templateNameInput}
              onChange={(e) => setTemplateNameInput(e.target.value)}
              required
              className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">Description</label>
            <textarea
              rows={2}
              value={templateDescInput}
              onChange={(e) => setTemplateDescInput(e.target.value)}
              className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsSaveTemplateOpen(false)}
              className="px-3 py-1.5 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Save Custom Template
            </button>
          </div>
        </form>
      </ModalDialog>

      <SmartWorkflowAssistant
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        wizardId="script-studio"
        accent="purple"
        title={isRtl ? 'معالج كتابة النص الإبداعي' : 'Guided Script Setup Wizard'}
        subtitle={
          isRtl
            ? 'ابنِ هيكل النص خطوة بخطوة مع تكييف الأسئلة حسب صيغة الفيديو أو البودكاست.'
            : 'Structure your opening hook, talking points, and CTA step by step.'
        }
        activeProject={project}
        initialState={scriptWizardInitialState}
        steps={scriptWizardSteps}
        completeLabel={isRtl ? 'إنشاء وفتح المحرر' : 'Create & Open Script'}
        onComplete={handleCompleteScriptWizard}
      />
    </div>
  );
};
