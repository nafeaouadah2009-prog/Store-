import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  Clapperboard,
  Film,
  FolderKanban,
  FolderOpen,
  Plus,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  AspectRatioOption,
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  ProductionChecklistCategory,
  Project,
  StudioScript,
  VideoFormatType,
  VideoProductionProject,
  VideoProductionTemplate,
  VideoProjectStatus,
  VideoScene,
  ViewStateMode,
  WorkflowStage,
} from '../types/creatorflow';
import type {
  AiModelId,
  AiProjectContextPayload,
  AiUsageRecord,
} from '../types/ai';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import type { ExtendedMediaAsset } from '../services/appwriteDatabaseService';
import { WorkflowProgressBar } from '../components/ui/WorkflowProgressBar';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../components/ui/StateViews';
import { ModalDialog } from '../components/ui/ModalDialog';
import {
  SmartWorkflowAssistant,
  type WizardStepDefinition,
} from '../components/ui';
import { CREATIVE_ACCENT_TOKENS, STUDIO_TOKENS } from '../styles/designTokens';
import { useToast } from '../components/ui/ToastProvider';
import { useI18n } from '../i18n';
import { VideoLibraryView } from '../components/video-studio/VideoLibraryView';
import { VideoProjectSetupPanel } from '../components/video-studio/VideoProjectSetupPanel';
import { ScriptToVideoModal } from '../components/video-studio/ScriptToVideoModal';
import { AiVideoPlannerModal } from '../components/video-studio/AiVideoPlannerModal';
import { StoryboardWorkspace } from '../components/video-studio/StoryboardWorkspace';
import { ShotListPanel } from '../components/video-studio/ShotListPanel';
import { VisualPromptStudioPanel } from '../components/video-studio/VisualPromptStudioPanel';
import { VideoTimelineWorkspace } from '../components/video-studio/VideoTimelineWorkspace';
import { VideoMediaIntegrationPanel } from '../components/video-studio/VideoMediaIntegrationPanel';
import { VoiceoverAudioPanel } from '../components/video-studio/VoiceoverAudioPanel';
import { ProductionChecklistPanel } from '../components/video-studio/ProductionChecklistPanel';
import { VideoQualityReviewPanel } from '../components/video-studio/VideoQualityReviewPanel';
import { VideoExportAndRenderPanel } from '../components/video-studio/VideoExportAndRenderPanel';
import {
  buildBlankVideoProject,
  buildTemplateFromVideoProject,
  buildVideoProjectFromTemplate,
  CHECKLIST_CATEGORIES,
  computeVideoProductionProgress,
  convertScriptToVideoScenes,
  createVideoEntityId,
  duplicateVideoProject,
  formatVideoDuration,
  generateShotsFromScenes,
  generateVoiceoverSegmentsFromScenes,
  getTotalScenesDuration,
  VIDEO_PROJECT_STATUSES,
} from '../utils/videoStudioUtils';

interface VideoWizardState extends Record<string, unknown> {
  title: string;
  sourceMode: 'convert-script' | 'fresh-storyboard';
  scriptId: string;
  platform: ContentPlatform;
  aspectRatio: AspectRatioOption;
  videoType: VideoFormatType;
  language: ContentLanguage;
  sceneCount: number;
  visualStyle: string;
  voiceoverTone: string;
  editingNotes: string;
}

export interface VideoStudioPageProps {
  projects: Project[];
  activeProject: Project;
  ideas: IdeaItem[];
  scripts: StudioScript[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  videoProjects: VideoProductionProject[];
  videoTemplates: VideoProductionTemplate[];
  onCreateVideoProject: (project: VideoProductionProject) => void;
  onUpdateVideoProject: (updated: VideoProductionProject) => void;
  onDeleteVideoProject: (projectId: string) => void;
  onCreateVideoTemplate: (template: VideoProductionTemplate) => void;
  onDeleteVideoTemplate: (templateId: string) => void;
  onUpdateProject: (updated: Project) => void;
  onAddLocalMediaAsset: (asset: Omit<MediaAsset, 'id'>) => MediaAsset;
  onAssignAssetToScene: (assetId: string, projectId: string, sceneId: string) => void;
  onSelectProject: (projectId: string) => void;
  onChangeStage: (stage: WorkflowStage) => void;
  onNavigate: (page: PageId) => void;
  authUser?: AppwriteAuthUser | null;
  onUploadCloudAsset?: (
    file: File,
    assignedProjectId?: string
  ) => Promise<ExtendedMediaAsset | null>;
  onTriggerCloudRenderSpec?: (params: {
    resolution: string;
    durationSec: number;
    spec: Record<string, unknown>;
  }) => Promise<string | null>;
  aiModel?: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onRecordAiUsage?: (record: AiUsageRecord) => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  viewState?: ViewStateMode;
  onResetViewState?: () => void;
}

type VideoWorkspaceTab =
  | 'setup'
  | 'storyboard'
  | 'shots'
  | 'prompts'
  | 'timeline'
  | 'media'
  | 'voiceover'
  | 'checklist'
  | 'quality'
  | 'render-export';

const WORKSPACE_TABS: Array<{ id: VideoWorkspaceTab; label: string }> = [
  { id: 'setup', label: 'Setup' },
  { id: 'storyboard', label: 'Storyboard' },
  { id: 'shots', label: 'Shot List' },
  { id: 'prompts', label: 'Visual Prompts' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'media', label: 'Media' },
  { id: 'voiceover', label: 'Voiceover & Audio' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'quality', label: 'Quality Check' },
  { id: 'render-export', label: 'Render & Export' },
];

const VALID_CHECKLIST_CATS = new Set<string>(CHECKLIST_CATEGORIES.map((c) => c.id));

function mapCategorySafe(raw: string): ProductionChecklistCategory {
  const slug = (raw || '').toLowerCase().trim().replace(/\s+/g, '-');
  if (VALID_CHECKLIST_CATS.has(slug)) return slug as ProductionChecklistCategory;
  return 'pre-production';
}

export const VideoStudioPage: React.FC<VideoStudioPageProps> = ({
  projects,
  activeProject,
  ideas,
  scripts,
  plannerItems,
  mediaAssets,
  videoProjects,
  videoTemplates,
  onCreateVideoProject,
  onUpdateVideoProject,
  onDeleteVideoProject,
  onCreateVideoTemplate,
  onDeleteVideoTemplate,
  onAddLocalMediaAsset,
  onSelectProject,
  onChangeStage,
  onNavigate,
  authUser,
  onUploadCloudAsset,
  onTriggerCloudRenderSpec,
  aiModel,
  projectContext,
  onRecordAiUsage,
  viewState = 'populated',
  onResetViewState,
}) => {
  const toast = useToast();
  const { isRtl, formatNumber } = useI18n();

  // Default to Library mode so creators see My Video Projects, Recent, Statuses & Templates first,
  // with instant 1-click entry into the active studio workspace.
  const [viewMode, setViewMode] = useState<'library' | 'studio'>('library');
  const [activeVideoProjectId, setActiveVideoProjectId] = useState<string>(() => {
    const linked = videoProjects.find((vp) => vp.projectId === activeProject.id);
    return linked?.id || videoProjects[0]?.id || '';
  });
  const [activeTab, setActiveTab] = useState<VideoWorkspaceTab>('storyboard');
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [lastSavedLabel, setLastSavedLabel] = useState<string>('Saved locally');

  // Modals
  const [isAiPlannerOpen, setIsAiPlannerOpen] = useState(false);
  const [isScriptModalOpen, setIsScriptModalOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [saveTemplateOpen, setSaveTemplateOpen] = useState(false);
  const [customTemplateName, setCustomTemplateName] = useState('');
  const [deleteProjectTarget, setDeleteProjectTarget] =
    useState<VideoProductionProject | null>(null);
  const [deleteTemplateTarget, setDeleteTemplateTarget] =
    useState<VideoProductionTemplate | null>(null);

  const videoWizardInitialState = useMemo<VideoWizardState>(() => {
    const defaultScript =
      scripts.find((s) => s.projectId === activeProject.id) || scripts[0] || null;
    return {
      title: '',
      sourceMode: defaultScript ? 'convert-script' : 'fresh-storyboard',
      scriptId: defaultScript?.id || '',
      platform: activeProject.primaryPlatform,
      aspectRatio: activeProject.aspectRatio,
      videoType:
        activeProject.aspectRatio === '9:16' ? 'Short-form Vertical' : 'Long-form YouTube',
      language: activeProject.language,
      sceneCount: 4,
      visualStyle: 'Clean studio framing + kinetic captions',
      voiceoverTone: activeProject.tone || 'Clear & Practical',
      editingNotes: '',
    };
  }, [activeProject, scripts]);

  const videoWizardSteps = useMemo<WizardStepDefinition<VideoWizardState>[]>(
    () => [
      {
        id: 'video-foundation',
        title: isRtl ? 'الأساس والأبعاد' : 'Production Setup',
        purpose: isRtl
          ? 'سمِّ مشروع الفيديو واختر الأبعاد وطريقة البدء من نص جاهز أو مشاهد جديدة.'
          : 'Name your video production, pick aspect ratio, and choose whether to import an existing script.',
        validate: (s) => {
          if (!String(s.title || '').trim()) {
            return isRtl ? 'يرجى إدخال عنوان الإنتاج.' : 'Please enter a video production title.';
          }
          return null;
        },
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'عنوان الإنتاج' : 'Production Title'}
              </label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={isRtl ? 'مثال: فيديو الإطلاق الرسمي' : 'e.g. Studio Workflow Deep Dive'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'نسبة الأبعاد' : 'Aspect Ratio'}
                </label>
                <select
                  value={state.aspectRatio}
                  onChange={(e) => {
                    const ratio = e.target.value as AspectRatioOption;
                    updateField('aspectRatio', ratio);
                    updateField(
                      'videoType',
                      ratio === '9:16' ? 'Short-form Vertical' : 'Long-form YouTube'
                    );
                  }}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="16:9">16:9 Landscape</option>
                  <option value="9:16">9:16 Vertical (Shorts/Reels)</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="4:5">4:5 Portrait</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'المنصة' : 'Target Platform'}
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
            {scripts.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                {(
                  [
                    {
                      id: 'convert-script' as const,
                      label: isRtl ? 'استيراد من نص مكتوب' : 'Import from Script',
                      desc: isRtl ? 'تحويل أقسام النص لمشاهد' : 'Convert script sections into scenes',
                    },
                    {
                      id: 'fresh-storyboard' as const,
                      label: isRtl ? 'قصة مصورة جديدة' : 'Fresh Storyboard',
                      desc: isRtl ? 'توليد مشاهد فارغة مهيكلة' : 'Create clean structured scenes',
                    },
                  ]
                ).map((modeOpt) => (
                  <button
                    key={modeOpt.id}
                    type="button"
                    onClick={() => updateField('sourceMode', modeOpt.id)}
                    className={`text-start rounded-[var(--cf-radius-md)] border p-3 cursor-pointer transition-colors ${
                      state.sourceMode === modeOpt.id
                        ? CREATIVE_ACCENT_TOKENS.coral.softSurface
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{modeOpt.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{modeOpt.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ),
      },
      {
        id: 'script-source',
        title: isRtl ? 'اختيار النص للتحويل' : 'Select Script Source',
        purpose: isRtl
          ? 'اختر النص الذي سيتم تحويله تلقائياً إلى لوحة القصة وقائمة اللقطات.'
          : 'Pick the script to automatically split into scenes, shots, and voiceover beats.',
        shouldShow: (s) => s.sourceMode === 'convert-script' && scripts.length > 0,
        render: ({ state, updateField }) => (
          <div>
            <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
              {isRtl ? 'النص المصدر' : 'Source Script'}
            </label>
            <select
              value={state.scriptId}
              onChange={(e) => updateField('scriptId', e.target.value)}
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              {scripts.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.title} ({sc.sections.length} sections)
                </option>
              ))}
            </select>
          </div>
        ),
      },
      {
        id: 'storyboard-blueprint',
        title: isRtl ? 'بنية المشاهد والأسلوب البصري' : 'Storyboard & Visual Direction',
        purpose: isRtl
          ? 'حدد عدد المشاهد الأولي والهوية البصرية لهذا الإنتاج.'
          : 'Choose your starting scene count and overarching visual style.',
        shouldShow: (s) => s.sourceMode === 'fresh-storyboard' || scripts.length === 0,
        render: ({ state, updateField }) => (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'عدد المشاهد (3–8)' : 'Starter Scene Count (3–8)'}
              </label>
              <input
                type="number"
                min={3}
                max={8}
                value={state.sceneCount}
                onChange={(e) =>
                  updateField('sceneCount', Math.max(3, Math.min(8, Number(e.target.value) || 4)))
                }
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الأسلوب البصري' : 'Visual Style'}
              </label>
              <input
                type="text"
                value={state.visualStyle}
                onChange={(e) => updateField('visualStyle', e.target.value)}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
      {
        id: 'audio-editing',
        title: isRtl ? 'التعليق الصوتي وملاحظات المونتاج' : 'Voiceover & Post-Production',
        purpose: isRtl
          ? 'أضف نبرة التعليق وملاحظات المونتاج، أو تخطَّ للفتح في استوديو القصة مباشرة.'
          : 'Add optional voiceover tone and editing reminders, or skip directly into the studio.',
        optional: true,
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'نبرة التعليق الصوتي' : 'Voiceover Tone'}
              </label>
              <input
                type="text"
                value={state.voiceoverTone}
                onChange={(e) => updateField('voiceoverTone', e.target.value)}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'ملاحظات المونتاج' : 'Editing Notes'}
              </label>
              <textarea
                rows={2}
                value={state.editingNotes}
                onChange={(e) => updateField('editingNotes', e.target.value)}
                placeholder={isRtl ? 'إيقاع القطع أو الموسيقى المفضلة...' : 'Pacing notes, music cues, or caption color preference...'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
    ],
    [isRtl, scripts]
  );

  const handleCompleteVideoWizard = (s: VideoWizardState) => {
    const selectedScript =
      s.sourceMode === 'convert-script'
        ? scripts.find((sc) => sc.id === s.scriptId) || scripts[0] || null
        : null;

    let scenes: VideoScene[];
    if (selectedScript) {
      scenes = convertScriptToVideoScenes(selectedScript, [], 'replace');
    } else {
      const count = Math.max(3, Math.min(8, Number(s.sceneCount) || 4));
      const labels = [
        'Opening Hook',
        'Context & Setup',
        'Core Demonstration',
        'Deep Insight',
        'Proof & Example',
        'Summary Beat',
        'Bonus Tip',
        'Closing CTA',
      ];
      scenes = Array.from({ length: count }, (_, idx) => ({
        id: createVideoEntityId('scene'),
        order: idx + 1,
        title: labels[idx] || `Scene ${idx + 1}`,
        description: `Planned scene ${idx + 1} for "${String(s.title).trim()}"`,
        narration: '',
        visualDescription: String(s.visualStyle || 'Clean studio shot'),
        durationSec: idx === 0 ? 6 : 12,
        notes: '',
        captionText: labels[idx] || `Scene ${idx + 1}`,
        shotType: idx === 0 ? 'Medium' : 'B-Roll',
        transition: 'Cut',
        productionStatus: 'draft',
      }));
    }

    const created = buildBlankVideoProject({
      title: String(s.title).trim(),
      projectId: activeProject.id,
      scriptId: selectedScript?.id ?? null,
      platform: s.platform,
      aspectRatio: s.aspectRatio,
      videoType: s.videoType,
      language: s.language,
      tone: String(s.voiceoverTone || '').trim() || activeProject.tone,
      visualStyle: String(s.visualStyle || '').trim() || 'Clean studio + crisp graphic overlays',
      editingNotes: String(s.editingNotes || '').trim(),
      scenes,
      shots: generateShotsFromScenes(scenes),
      voiceoverSegments: generateVoiceoverSegmentsFromScenes(scenes, s.language),
      estimatedDurationSec: getTotalScenesDuration(scenes),
    });

    onCreateVideoProject(created);
    setActiveVideoProjectId(created.id);
    setSelectedSceneId(created.scenes[0]?.id || null);
    setActiveTab('storyboard');
    setViewMode('studio');
    notify(
      isRtl
        ? `تم إنشاء "${created.title}" عبر المعالج الذكي.`
        : `Created "${created.title}" via Guided Video Wizard.`
    );
  };

  const activeVideoProject = useMemo(() => {
    return (
      videoProjects.find((vp) => vp.id === activeVideoProjectId) ||
      videoProjects.find((vp) => vp.projectId === activeProject.id) ||
      videoProjects[0] ||
      null
    );
  }, [videoProjects, activeVideoProjectId, activeProject.id]);

  // Keep selectedSceneId valid whenever active project or scenes change
  useEffect(() => {
    if (!activeVideoProject) {
      setSelectedSceneId(null);
      return;
    }
    if (
      !selectedSceneId ||
      !activeVideoProject.scenes.some((s) => s.id === selectedSceneId)
    ) {
      setSelectedSceneId(activeVideoProject.scenes[0]?.id || null);
    }
  }, [activeVideoProject, selectedSceneId]);

  const linkedScript = useMemo(() => {
    if (!activeVideoProject?.scriptId) return null;
    return scripts.find((s) => s.id === activeVideoProject.scriptId) || null;
  }, [activeVideoProject?.scriptId, scripts]);

  const linkedProject = useMemo(() => {
    if (!activeVideoProject?.projectId) return null;
    return projects.find((p) => p.id === activeVideoProject.projectId) || null;
  }, [activeVideoProject?.projectId, projects]);

  const progress = useMemo(
    () => (activeVideoProject ? computeVideoProductionProgress(activeVideoProject) : null),
    [activeVideoProject]
  );

  const notify = (message: string) => {
    toast.notify({ title: 'Video Studio', message, tone: 'success' });
  };

  const commitVideoProjectUpdate = (patch: Partial<VideoProductionProject>) => {
    if (!activeVideoProject) return;
    const now = new Date().toISOString();
    const updated: VideoProductionProject = {
      ...activeVideoProject,
      ...patch,
      updatedAt: now,
      lastOpenedAt: now,
    };
    onUpdateVideoProject(updated);
    setLastSavedLabel(authUser ? 'Saved locally · Cloud sync queued' : 'Saved locally');
  };

  const handleOpenVideoProject = (id: string) => {
    const target = videoProjects.find((vp) => vp.id === id);
    if (!target) return;
    setActiveVideoProjectId(id);
    setSelectedSceneId(target.scenes[0]?.id || null);
    setViewMode('studio');
    onUpdateVideoProject({
      ...target,
      lastOpenedAt: new Date().toISOString(),
    });
  };

  const handleCreateBlankProject = () => {
    const created = buildBlankVideoProject({
      title: `Untitled Video Production ${videoProjects.length + 1}`,
      projectId: activeProject.id,
      platform: activeProject.primaryPlatform,
      aspectRatio: activeProject.aspectRatio,
      language: activeProject.language,
    });
    onCreateVideoProject(created);
    setActiveVideoProjectId(created.id);
    setSelectedSceneId(created.scenes[0]?.id || null);
    setActiveTab('setup');
    setViewMode('studio');
    notify(`Created "${created.title}".`);
  };

  const handleCreateFromTemplate = (template: VideoProductionTemplate) => {
    const created = buildVideoProjectFromTemplate(template, {
      projectId: activeProject.id,
    });
    onCreateVideoProject(created);
    setActiveVideoProjectId(created.id);
    setSelectedSceneId(created.scenes[0]?.id || null);
    setActiveTab('storyboard');
    setViewMode('studio');
    notify(`Created video project from template "${template.name}".`);
  };

  const handleDuplicateProject = (id: string) => {
    const source = videoProjects.find((vp) => vp.id === id);
    if (!source) return;
    const copy = duplicateVideoProject(source);
    onCreateVideoProject(copy);
    notify(`Duplicated "${source.title}".`);
  };

  const handleToggleArchiveProject = (id: string) => {
    const target = videoProjects.find((vp) => vp.id === id);
    if (!target) return;
    const nextStatus: VideoProjectStatus =
      target.status === 'archived' ? 'draft' : 'archived';
    onUpdateVideoProject({
      ...target,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
    notify(
      nextStatus === 'archived'
        ? `Archived "${target.title}".`
        : `Restored "${target.title}" to Draft.`
    );
  };

  const handleConfirmDeleteProject = () => {
    if (!deleteProjectTarget) return;
    const targetId = deleteProjectTarget.id;
    const targetTitle = deleteProjectTarget.title;
    onDeleteVideoProject(targetId);
    setDeleteProjectTarget(null);
    if (activeVideoProjectId === targetId) {
      const next = videoProjects.find((vp) => vp.id !== targetId);
      setActiveVideoProjectId(next?.id || '');
      if (!next) setViewMode('library');
    }
    notify(`Deleted video project "${targetTitle}".`);
  };

  const handleDuplicateTemplate = (template: VideoProductionTemplate) => {
    const now = new Date().toISOString();
    const copy: VideoProductionTemplate = {
      ...template,
      id: createVideoEntityId('vtmpl'),
      name: `${template.name} (Custom Copy)`,
      isBuiltIn: false,
      createdAt: now,
      updatedAt: now,
    };
    onCreateVideoTemplate(copy);
    notify(`Duplicated template "${template.name}" into your custom templates.`);
  };

  const handleSaveAsCustomTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVideoProject) return;
    const tpl = buildTemplateFromVideoProject(
      activeVideoProject,
      customTemplateName.trim() || `${activeVideoProject.title} Template`
    );
    onCreateVideoTemplate(tpl);
    setSaveTemplateOpen(false);
    setCustomTemplateName('');
    notify(`Saved reusable custom template "${tpl.name}".`);
  };

  const handleConfirmDeleteTemplate = () => {
    if (!deleteTemplateTarget) return;
    const name = deleteTemplateTarget.name;
    onDeleteVideoTemplate(deleteTemplateTarget.id);
    setDeleteTemplateTarget(null);
    notify(`Deleted custom template "${name}". Existing video projects were preserved.`);
  };

  const handleUploadMediaAsset = async (
    file: File,
    projectId?: string
  ): Promise<MediaAsset | null> => {
    if (authUser && onUploadCloudAsset) {
      const uploaded = await onUploadCloudAsset(file, projectId || activeProject.id);
      if (uploaded) {
        notify(`Uploaded "${file.name}" to Appwrite Cloud Storage.`);
        return uploaded;
      }
    }
    const category: 'image' | 'video' | 'audio' = file.type.startsWith('video')
      ? 'video'
      : file.type.startsWith('audio')
      ? 'audio'
      : 'image';
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    const created = onAddLocalMediaAsset({
      name: file.name,
      category,
      formatLabel: `${file.type || 'Local File'} (Local Session)`,
      sizeLabel: `${sizeMb} MB`,
      durationOrDimensions: 'Local file metadata',
      createdAt: new Date().toISOString().slice(0, 10),
      assignedProjectId: projectId || activeProject.id,
      previewTint:
        category === 'video'
          ? 'from-cyan-600/40 to-violet-950/70'
          : category === 'audio'
          ? 'from-violet-600/40 to-indigo-950/70'
          : 'from-emerald-600/40 to-slate-950/70',
      isSampleData: false,
    });
    notify(`Added local media file "${file.name}" to Media Library.`);
    return created;
  };

  // Handle applying Script-to-Video scenes (previewed & confirmed by user)
  const handleApplyScriptScenes = ({
    scriptId,
    scenes,
    mode,
  }: {
    scriptId: string;
    scenes: VideoScene[];
    mode: 'merge' | 'replace';
  }) => {
    if (!activeVideoProject) return;
    const nextVoiceover =
      activeVideoProject.voiceoverSegments.length === 0 || mode === 'replace'
        ? generateVoiceoverSegmentsFromScenes(scenes, activeVideoProject.language)
        : activeVideoProject.voiceoverSegments;
    const nextShots =
      activeVideoProject.shots.length === 0 || mode === 'replace'
        ? generateShotsFromScenes(scenes)
        : activeVideoProject.shots;

    commitVideoProjectUpdate({
      scriptId,
      scenes,
      voiceoverSegments: nextVoiceover,
      shots: nextShots,
      estimatedDurationSec: getTotalScenesDuration(scenes) || activeVideoProject.estimatedDurationSec,
    });
    setSelectedSceneId(scenes[0]?.id || null);
    setActiveTab('storyboard');
    notify(`Applied ${scenes.length} storyboard scene(s) from script.`);
  };

  // Handle applying AI Video Plan (explicitly selective approval)
  const handleApplyAiVideoPlan: React.ComponentProps<typeof AiVideoPlannerModal>['onApplyPlan'] = ({
    targetMode,
    plan,
    selectedSceneIndices,
    acceptOverview,
    acceptChecklist,
    acceptAssets,
    config,
  }) => {
    const acceptedScenes: VideoScene[] = plan.scenes
      .filter((_, idx) => selectedSceneIndices.includes(idx))
      .map((sc, idx) => ({
        id: createVideoEntityId('scene'),
        order: idx + 1,
        title: sc.title || `Scene ${idx + 1}`,
        description: sc.description || '',
        narration: sc.narration || '',
        dialogue: sc.dialogue || undefined,
        visualDescription: sc.visualDescription || '',
        shotType: (sc.shotType as VideoScene['shotType']) || undefined,
        cameraAngle: sc.cameraAngle || undefined,
        cameraMovement: sc.cameraMovement || undefined,
        lightingNotes: sc.lightingNotes || undefined,
        captionText: sc.onScreenText || sc.title || '',
        audioNotes: sc.audioNotes || undefined,
        soundEffects: sc.soundEffects || undefined,
        musicCues: sc.musicCues || undefined,
        transition: sc.transition || 'Cut',
        durationSec: Math.max(2, Number(sc.durationSec) || 8),
        notes: sc.editingNotes || '',
        productionStatus: 'draft',
      }));

    const acceptedTasks = acceptChecklist
      ? plan.productionChecklist.map((t) => ({
          id: createVideoEntityId('task'),
          title: t.title,
          category: mapCategorySafe(t.category),
          priority: t.priority || 'medium',
          completed: false,
        }))
      : [];

    const acceptedRequiredAssets = acceptAssets
      ? plan.requiredAssets.map((a) => ({
          id: createVideoEntityId('reqm'),
          label: a.label,
          category: a.category,
          notes: a.notes || undefined,
        }))
      : [];

    if (targetMode === 'update-active' && activeVideoProject) {
      const mergedScenes =
        acceptedScenes.length > 0
          ? [...activeVideoProject.scenes, ...acceptedScenes].map((s, i) => ({
              ...s,
              order: i + 1,
            }))
          : activeVideoProject.scenes;
      commitVideoProjectUpdate({
        ...(acceptOverview
          ? {
              description: plan.conceptSummary || activeVideoProject.description,
              objective: plan.productionOverview || activeVideoProject.objective,
              visualStyle: plan.suggestedVisualApproach || config.visualStyle || activeVideoProject.visualStyle,
              editingStyle: config.editingStyle || activeVideoProject.editingStyle,
              editingNotes: plan.editingNotes || activeVideoProject.editingNotes,
              potentialChallenges:
                plan.potentialChallenges.length > 0
                  ? plan.potentialChallenges
                  : activeVideoProject.potentialChallenges,
            }
          : {}),
        scenes: mergedScenes,
        checklistTasks:
          acceptedTasks.length > 0
            ? [...activeVideoProject.checklistTasks, ...acceptedTasks]
            : activeVideoProject.checklistTasks,
        requiredMediaItems:
          acceptedRequiredAssets.length > 0
            ? [...activeVideoProject.requiredMediaItems, ...acceptedRequiredAssets]
            : activeVideoProject.requiredMediaItems,
        estimatedDurationSec:
          plan.estimatedTotalDurationSec ||
          getTotalScenesDuration(mergedScenes) ||
          activeVideoProject.estimatedDurationSec,
      });
      setViewMode('studio');
      setActiveTab('storyboard');
      notify('Applied selected AI Video Plan sections to your active production.');
      return;
    }

    const newProject = buildBlankVideoProject({
      title: plan.conceptSummary?.slice(0, 72) || `AI Planned ${config.videoFormat}`,
      description: acceptOverview ? plan.conceptSummary : '',
      objective: acceptOverview ? plan.productionOverview : '',
      videoType: config.videoFormat,
      platform: config.platform,
      aspectRatio:
        config.videoFormat === 'Short-form Vertical' ||
        config.videoFormat === 'YouTube Shorts' ||
        config.videoFormat === 'Reels' ||
        config.videoFormat === 'TikTok'
          ? '9:16'
          : '16:9',
      language: config.language,
      tone: config.tone,
      targetAudience: config.targetAudience,
      visualStyle: acceptOverview
        ? plan.suggestedVisualApproach || config.visualStyle
        : config.visualStyle,
      editingStyle: config.editingStyle,
      editingNotes: acceptOverview ? plan.editingNotes : '',
      potentialChallenges: acceptOverview ? plan.potentialChallenges : [],
      estimatedDurationSec:
        plan.estimatedTotalDurationSec ||
        getTotalScenesDuration(acceptedScenes) ||
        config.targetDurationSec,
      projectId: activeProject.id,
      scenes: acceptedScenes.length > 0 ? acceptedScenes : undefined,
      shots: acceptedScenes.length > 0 ? generateShotsFromScenes(acceptedScenes) : [],
      voiceoverSegments:
        acceptedScenes.length > 0
          ? generateVoiceoverSegmentsFromScenes(acceptedScenes, config.language)
          : [],
      checklistTasks: acceptedTasks.length > 0 ? acceptedTasks : undefined,
      requiredMediaItems: acceptedRequiredAssets,
    });
    onCreateVideoProject(newProject);
    setActiveVideoProjectId(newProject.id);
    setSelectedSceneId(newProject.scenes[0]?.id || null);
    setViewMode('studio');
    setActiveTab('storyboard');
    notify(`Created new AI-planned video project "${newProject.title}".`);
  };

  if (viewState === 'loading') {
    return (
      <div className="space-y-6">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (viewState === 'error') {
    return (
      <ErrorState
        title="Video Studio state error"
        message="Unable to load video production workspace data."
        onRetry={onResetViewState}
      />
    );
  }

  if (viewState === 'empty') {
    return (
      <EmptyState
        title="No video production projects yet"
        description="Start a blank video project, choose from 12 built-in templates, or run the AI Video Planner."
        actionLabel="Create Blank Video Project"
        onAction={() => {
          onResetViewState?.();
          handleCreateBlankProject();
        }}
      />
    );
  }

  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      <WorkflowProgressBar
        projects={projects}
        activeProject={activeProject}
        onSelectProject={onSelectProject}
        onChangeStage={onChangeStage}
        onNavigateStagePage={onNavigate}
      />

      {/* Top Studio Header */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--cf-border-subtle)] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[var(--cf-text-primary)] flex items-center gap-2.5">
              <Clapperboard className="h-6 w-6 text-[var(--cf-primary-text)] shrink-0" aria-hidden="true" />
              <span>{isRtl ? 'استوديو الفيديو' : 'Video Studio'}</span>
            </h1>
            <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              <span>{isRtl && lastSavedLabel === 'Saved locally' ? 'محفوظ محلياً' : lastSavedLabel}</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--cf-text-muted)]">
            {isRtl
              ? 'مساحة إنتاج الفيديو من تقسيم المشاهد والقصة المصورة والملف الصوتي إلى المعاينة الزمنية والتصدير.'
              : 'End-to-end video production workspace — from script breakdown, storyboard, shot list, visual prompts, and timeline timing to FFmpeg MP4 storyboard animatic renders and production exports.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 min-h-[38px] text-xs font-semibold transition-colors cursor-pointer ${CREATIVE_ACCENT_TOKENS.coral.softSurface}`}
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isRtl ? 'معالج الفيديو' : 'Guided Wizard'}</span>
          </button>

          {/* Library vs Studio Switcher */}
          <div className="inline-flex items-center rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-1">
            <button
              type="button"
              onClick={() => setViewMode('library')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[38px] text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'library'
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isRtl
                  ? `المكتبة والقوالب (${formatNumber(videoProjects.length)})`
                  : `Library & Templates (${videoProjects.length})`}
              </span>
            </button>
            {activeVideoProject && (
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[38px] text-xs font-semibold transition-colors max-w-[200px] cursor-pointer ${
                  viewMode === 'studio'
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <Film className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{isRtl ? 'الاستوديو النشط' : 'Active Studio'}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* VIEW 1: LIBRARY & TEMPLATES */}
      {viewMode === 'library' && (
        <div className="space-y-4">
          {activeVideoProject && (
            <div className="rounded-2xl border border-[var(--cf-primary-border)] bg-[var(--cf-bg-elevated)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--cf-primary-text)] font-semibold">
                  {isRtl ? 'متابعة الإنتاج النشط' : 'Continue Active Production'}
                </div>
                <div className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                  {activeVideoProject.title}
                </div>
                <div className="text-xs text-[var(--cf-text-muted)] tabular-nums">
                  {activeVideoProject.platform} · {activeVideoProject.aspectRatio} ·{' '}
                  {formatNumber(activeVideoProject.scenes.length)} {isRtl ? 'مشاهد' : 'scene(s)'} ·{' '}
                  {formatVideoDuration(getTotalScenesDuration(activeVideoProject.scenes))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--cf-primary)] hover:opacity-95 px-4 py-2 min-h-[42px] text-xs font-semibold text-[var(--cf-primary-foreground)] shrink-0 transition shadow-sm cursor-pointer"
              >
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isRtl ? 'فتح استوديو الإنتاج' : 'Open Production Studio'}</span>
              </button>
            </div>
          )}

          <VideoLibraryView
            videoProjects={videoProjects}
            videoTemplates={videoTemplates}
            onOpenProject={handleOpenVideoProject}
            onCreateBlank={handleCreateBlankProject}
            onCreateFromTemplate={handleCreateFromTemplate}
            onOpenAiPlanner={() => setIsAiPlannerOpen(true)}
            onDuplicateProject={handleDuplicateProject}
            onToggleArchiveProject={handleToggleArchiveProject}
            onRequestDeleteProject={(proj) => setDeleteProjectTarget(proj)}
            onDuplicateTemplate={handleDuplicateTemplate}
            onDeleteCustomTemplate={(tpl) => setDeleteTemplateTarget(tpl)}
          />
        </div>
      )}

      {/* VIEW 2: ACTIVE PRODUCTION STUDIO */}
      {viewMode === 'studio' && activeVideoProject && (
        <div className="space-y-5">
          {/* Active Project Context Bar */}
          <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setViewMode('library')}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3 py-1.5 min-h-[38px] text-xs font-medium text-[var(--cf-text-secondary)] transition cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  <span>{isRtl ? 'المكتبة' : 'Library'}</span>
                </button>

                <select
                  aria-label={isRtl ? 'تبديل مشروع الفيديو النشط' : 'Switch active video project'}
                  value={activeVideoProject.id}
                  onChange={(e) => handleOpenVideoProject(e.target.value)}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 min-h-[38px] text-xs font-semibold text-[var(--cf-text-primary)] max-w-[260px]"
                >
                  {videoProjects.map((vp) => (
                    <option key={vp.id} value={vp.id}>
                      {vp.title}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={isRtl ? 'حالة إنتاج الفيديو' : 'Video production status'}
                  value={activeVideoProject.status}
                  onChange={(e) =>
                    commitVideoProjectUpdate({
                      status: e.target.value as VideoProjectStatus,
                    })
                  }
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 min-h-[38px] text-xs font-medium text-[var(--cf-primary-text)]"
                >
                  {VIDEO_PROJECT_STATUSES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>

                {linkedProject && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProject(linkedProject.id);
                      onNavigate('projects');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-hover)] px-2.5 py-1.5 min-h-[34px] text-[11px] font-medium text-[var(--cf-text-secondary)] transition max-w-[200px] cursor-pointer"
                    title={isRtl ? 'فتح المشروع المرتبط' : 'Open linked project'}
                  >
                    <FolderKanban className="h-3 w-3 text-[var(--cf-primary-text)] shrink-0" aria-hidden="true" />
                    <span className="truncate">{linkedProject.title}</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsScriptModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] hover:opacity-90 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-[var(--cf-primary-text)] transition cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'استيراد نص' : 'Import Script'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAiPlannerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] hover:opacity-95 px-3 py-1.5 min-h-[38px] text-xs font-semibold text-[var(--cf-primary-foreground)] transition shadow-xs cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'مخطط الفيديو الذكي' : 'AI Video Planner'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomTemplateName(`${activeVideoProject.title} Template`);
                    setSaveTemplateOpen(true);
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3 py-1.5 min-h-[38px] text-xs font-medium text-[var(--cf-text-secondary)] transition cursor-pointer"
                >
                  <BookmarkPlus className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300" aria-hidden="true" />
                  <span>{isRtl ? 'حفظ كقالب' : 'Save Template'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateBlankProject}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3 py-1.5 min-h-[38px] text-xs font-medium text-[var(--cf-text-secondary)] transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'جديد' : 'New'}</span>
                </button>
              </div>
            </div>

            {progress && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[var(--cf-text-muted)] border-t border-[var(--cf-border-subtle)] pt-2.5 tabular-nums">
                <span className="text-[var(--cf-primary-text)] font-semibold">{activeVideoProject.aspectRatio}</span>
                <span>{activeVideoProject.videoType}</span>
                <span>{activeVideoProject.language}</span>
                <span>{activeVideoProject.resolutionPreference}</span>
                <span>{activeVideoProject.frameRatePreference}</span>
                <span>
                  {formatNumber(progress.totalScenes)} {isRtl ? 'مشاهد' : 'scenes'} ({formatVideoDuration(progress.totalDurationSec)})
                </span>
                <span>
                  {formatNumber(progress.totalShots)} {isRtl ? 'لقطات' : 'shots'}
                </span>
                <span>
                  {isRtl ? 'القائمة' : 'Checklist'} {formatNumber(progress.tasksCompleted)}/{formatNumber(progress.totalTasks)}
                </span>
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                  {isRtl ? 'الجاهزية' : 'Readiness'} {formatNumber(progress.overallPercent)}%
                </span>
              </div>
            )}
          </div>

          {/* Simplified 4-Stage Video Studio Navigation + Sub-Panel Strip */}
          {(() => {
            const stageGroups: Array<{
              id: string;
              label: string;
              tabIds: VideoWorkspaceTab[];
            }> = [
              {
                id: 'scenes-group',
                label: isRtl ? '١. المشاهد والقصة المصورة' : '1. Scenes & Storyboard',
                tabIds: ['storyboard', 'setup', 'shots', 'prompts'],
              },
              {
                id: 'audio-group',
                label: isRtl ? '٢. التعليق والوسائط' : '2. Voice & Captions',
                tabIds: ['voiceover', 'media'],
              },
              {
                id: 'timeline-group',
                label: isRtl ? '٣. الخط الزمني والمعاينة' : '3. Timeline & Preview',
                tabIds: ['timeline'],
              },
              {
                id: 'render-group',
                label: isRtl ? '٤. التصدير والمراجعة' : '4. Render & Export',
                tabIds: ['render-export', 'quality', 'checklist'],
              },
            ];
            const activeStageGroup =
              stageGroups.find((g) => g.tabIds.includes(activeTab)) || stageGroups[0];

            const localizedTabLabel = (id: VideoWorkspaceTab, fallback: string) => {
              if (!isRtl) return fallback;
              const map: Record<VideoWorkspaceTab, string> = {
                setup: 'الإعداد',
                storyboard: 'لوحة القصة',
                shots: 'قائمة اللقطات',
                prompts: 'موجهات بصرية',
                timeline: 'الخط الزمني',
                media: 'الوسائط',
                voiceover: 'التعليق والصوت',
                checklist: 'قائمة التحقق',
                quality: 'فحص الجودة',
                'render-export': 'التصيير والتصدير',
              };
              return map[id] || fallback;
            };

            return (
              <div className="space-y-2">
                <nav
                  aria-label={isRtl ? 'مراحل استوديو الفيديو' : 'Video Studio stage groups'}
                  className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-1.5"
                >
                  {stageGroups.map((group) => {
                    const isActive = activeStageGroup.id === group.id;
                    return (
                      <button
                        key={group.id}
                        type="button"
                        onClick={() => setActiveTab(group.tabIds[0])}
                        className={`px-3 py-2.5 rounded-xl text-xs font-semibold transition-all min-h-[42px] text-center cursor-pointer ${
                          isActive
                            ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                            : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
                        }`}
                      >
                        {group.label}
                      </button>
                    );
                  })}
                </nav>

                {activeStageGroup.tabIds.length > 1 && (
                  <div
                    role="tablist"
                    aria-label={isRtl ? 'تبويبات استوديو الفيديو' : 'Video Studio workspace tabs'}
                    className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-1"
                  >
                    {activeStageGroup.tabIds.map((tabId) => {
                      const tab = WORKSPACE_TABS.find((t) => t.id === tabId);
                      if (!tab) return null;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer ${
                            isActive
                              ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)]'
                              : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
                          }`}
                        >
                          {localizedTabLabel(tab.id, tab.label)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Active Sub-Tab Panels */}
          {activeTab === 'setup' && (
            <VideoProjectSetupPanel
              project={activeVideoProject}
              studioProjects={projects}
              ideas={ideas}
              scripts={scripts}
              plannerItems={plannerItems}
              onChange={commitVideoProjectUpdate}
              onSaveAsTemplate={() => {
                setCustomTemplateName(`${activeVideoProject.title} Template`);
                setSaveTemplateOpen(true);
              }}
              onOpenScriptModal={() => setIsScriptModalOpen(true)}
            />
          )}

          {activeTab === 'storyboard' && (
            <StoryboardWorkspace
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              selectedSceneId={selectedSceneId}
              onSelectScene={setSelectedSceneId}
              onUpdateScenes={(scenes) =>
                commitVideoProjectUpdate({
                  scenes,
                  estimatedDurationSec:
                    getTotalScenesDuration(scenes) || activeVideoProject.estimatedDurationSec,
                })
              }
              onOpenScriptModal={() => setIsScriptModalOpen(true)}
              aiModel={aiModel}
              projectContext={projectContext}
            />
          )}

          {activeTab === 'shots' && (
            <ShotListPanel
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              onUpdateShots={(shots) => commitVideoProjectUpdate({ shots })}
              aiModel={aiModel}
              projectContext={projectContext}
            />
          )}

          {activeTab === 'prompts' && (
            <VisualPromptStudioPanel
              project={activeVideoProject}
              onUpdatePrompts={(visualPrompts) => commitVideoProjectUpdate({ visualPrompts })}
              aiModel={aiModel}
              projectContext={projectContext}
            />
          )}

          {activeTab === 'timeline' && (
            <VideoTimelineWorkspace
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              onUpdateScenes={(scenes) =>
                commitVideoProjectUpdate({
                  scenes,
                  estimatedDurationSec:
                    getTotalScenesDuration(scenes) || activeVideoProject.estimatedDurationSec,
                })
              }
              onJumpToRender={() => setActiveTab('render-export')}
            />
          )}

          {activeTab === 'media' && (
            <VideoMediaIntegrationPanel
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              onChangeProject={commitVideoProjectUpdate}
              onUpdateScenes={(scenes) => commitVideoProjectUpdate({ scenes })}
              onUploadMediaAsset={handleUploadMediaAsset}
            />
          )}

          {activeTab === 'voiceover' && (
            <VoiceoverAudioPanel
              project={activeVideoProject}
              onChangeProject={commitVideoProjectUpdate}
              aiModel={aiModel}
              onRecordAiUsage={onRecordAiUsage}
              onToast={notify}
            />
          )}

          {activeTab === 'checklist' && (
            <ProductionChecklistPanel
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              onChangeProject={commitVideoProjectUpdate}
              aiModel={aiModel}
              onRecordAiUsage={onRecordAiUsage}
              onToast={notify}
            />
          )}

          {activeTab === 'quality' && (
            <VideoQualityReviewPanel
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              onChangeProject={commitVideoProjectUpdate}
              onJumpToScene={(sceneId) => {
                setSelectedSceneId(sceneId);
                setActiveTab('storyboard');
              }}
              aiModel={aiModel}
              onRecordAiUsage={onRecordAiUsage}
              onToast={notify}
            />
          )}

          {activeTab === 'render-export' && (
            <VideoExportAndRenderPanel
              project={activeVideoProject}
              mediaAssets={mediaAssets}
              linkedScript={linkedScript}
              authUser={authUser}
              onTriggerCloudRenderSpec={onTriggerCloudRenderSpec}
              onToast={notify}
            />
          )}
        </div>
      )}

      {/* Modals */}
      <AiVideoPlannerModal
        isOpen={isAiPlannerOpen}
        onClose={() => setIsAiPlannerOpen(false)}
        activeProject={activeVideoProject}
        availableMedia={mediaAssets}
        aiModel={aiModel}
        projectContext={projectContext}
        onApplyPlan={handleApplyAiVideoPlan}
      />

      {activeVideoProject && (
        <ScriptToVideoModal
          isOpen={isScriptModalOpen}
          onClose={() => setIsScriptModalOpen(false)}
          scripts={scripts}
          videoProject={activeVideoProject}
          aiModel={aiModel}
          projectContext={projectContext}
          onApplyScenes={handleApplyScriptScenes}
        />
      )}

      {/* Save Custom Template Modal */}
      <ModalDialog
        isOpen={saveTemplateOpen}
        onClose={() => setSaveTemplateOpen(false)}
        title="Save as Reusable Video Template"
        subtitle="Save your current video setup, scenes, shot list, and checklist as a reusable custom template."
      >
        <form onSubmit={handleSaveAsCustomTemplate} className="space-y-4">
          <div>
            <label htmlFor="custom-vtpl-name" className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5">
              Template Name
            </label>
            <input
              id="custom-vtpl-name"
              type="text"
              required
              value={customTemplateName}
              onChange={(e) => setCustomTemplateName(e.target.value)}
              className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSaveTemplateOpen(false)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3.5 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--cf-primary)] hover:opacity-95 px-4 py-2 text-xs font-semibold text-white transition shadow-sm"
            >
              Save Template
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Delete Video Project Confirmation */}
      <ModalDialog
        isOpen={Boolean(deleteProjectTarget)}
        onClose={() => setDeleteProjectTarget(null)}
        title="Delete Video Production Project?"
        subtitle="This removes this video production project from Video Studio. Linked Media Library assets and Studio scripts are not deleted."
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--cf-text-secondary)]">
            Are you sure you want to permanently delete{' '}
            <strong className="text-[var(--cf-text-primary)]">{deleteProjectTarget?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteProjectTarget(null)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3.5 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteProject}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Delete Project
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Delete Custom Template Confirmation */}
      <ModalDialog
        isOpen={Boolean(deleteTemplateTarget)}
        onClose={() => setDeleteTemplateTarget(null)}
        title="Delete Custom Video Template?"
        subtitle="Deleting a template NEVER deletes any video projects previously created from it."
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--cf-text-secondary)]">
            Remove custom template{' '}
            <strong className="text-[var(--cf-text-primary)]">{deleteTemplateTarget?.name}</strong> from your template library?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTemplateTarget(null)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3.5 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDeleteTemplate}
              className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Delete Template
            </button>
          </div>
        </div>
      </ModalDialog>

      <SmartWorkflowAssistant
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        wizardId="video-studio"
        accent="coral"
        title={isRtl ? 'معالج إنتاج الفيديو الذكي' : 'Guided Video Production Wizard'}
        subtitle={
          isRtl
            ? 'جهّز القصة المصورة واللقطات خطوة بخطوة انطلاقاً من نص مكتوب أو من الصفر.'
            : 'Launch a storyboard, shot list, and voiceover plan step by step from a script or fresh brief.'
        }
        activeProject={activeProject}
        initialState={videoWizardInitialState}
        steps={videoWizardSteps}
        completeLabel={isRtl ? 'إنشاء وفتح الاستوديو' : 'Create & Open Studio'}
        onComplete={handleCompleteVideoWizard}
      />
    </div>
  );
};
