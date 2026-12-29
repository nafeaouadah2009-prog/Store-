import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  FileEdit,
  Film,
  FolderKanban,
  FolderOpen,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pin,
  PinOff,
  PlayCircle,
  Plus,
  Search,
  Tag,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  AspectRatioOption,
  ContentFormat,
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  ProjectStatus,
  ProjectType,
  ViewStateMode,
  WorkflowStage,
} from '../types/creatorflow';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../components/ui/StateViews';
import { useI18n } from '../i18n';
import { ModalDialog } from '../components/ui/ModalDialog';
import { DropdownMenu } from '../components/ui/DropdownMenu';
import {
  Alert,
  KpiTile,
  MetadataRow,
  PageHeader,
  ProgressBar,
  SegmentedControl,
  SmartWorkflowAssistant,
  StatusBadge,
  type WizardStepDefinition,
} from '../components/ui';
import { useToast } from '../components/ui/ToastProvider';
import {
  CREATIVE_ACCENT_TOKENS,
  STUDIO_TOKENS,
  type SemanticTone,
} from '../styles/designTokens';
import {
  COVER_GRADIENT_PRESETS,
  ProjectFormModal,
  type ProjectFormValues,
} from '../components/projects/ProjectFormModal';
import { ProjectDetailView } from '../components/projects/ProjectDetailView';
import {
  computeProjectCompletion,
  getProjectAssociations,
  normalizeTags,
} from '../utils/projectMetrics';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import type { AiToolId } from '../types/ai';

interface ProjectsPageProps {
  projects: Project[];
  activeProjectId: string;
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  authUser?: AppwriteAuthUser | null;
  defaultPlatform?: ContentPlatform;
  defaultAspectRatio?: Project['aspectRatio'];
  defaultLanguage?: Project['language'];
  onCreateProject: (values: ProjectFormValues) => void;
  onEditProject: (projectId: string, values: ProjectFormValues) => void;
  onOpenProject: (projectId: string) => void;
  onSelectProjectContext: (projectId: string) => void;
  onOpenProjectStage: (projectId: string, stage: WorkflowStage) => void;
  onNavigateToolForProject: (projectId: string, page: PageId) => void;
  onDuplicateProject: (projectId: string) => void;
  onUpdateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  onTogglePinProject: (projectId: string) => void;
  onToggleArchiveProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => Promise<void> | void;
  onResetSampleData: () => void;
  initialOpenCreateModal?: boolean;
  onClearInitialCreateModal?: () => void;
  initialInspectProjectId?: string | null;
  onClearInitialInspectProject?: () => void;
  onOpenAiTool?: (toolId: AiToolId, projectId?: string | null) => void;
}

const PROJECT_TYPES: ProjectType[] = [
  'Shorts / Reels',
  'Explainer',
  'Faceless',
  'Long-form',
  'Promotional',
  'Social Post',
];

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

const STATUSES: ProjectStatus[] = [
  'Draft',
  'In Progress',
  'Ready to Publish',
  'Published',
];

type SortOption =
  | 'updatedAt'
  | 'lastAccessedAt'
  | 'targetDate'
  | 'progress'
  | 'createdAt'
  | 'title';

interface ProjectWizardState extends Record<string, unknown> {
  title: string;
  objective: string;
  targetAudience: string;
  projectType: ProjectType;
  primaryPlatform: ContentPlatform;
  contentFormat: ContentFormat;
  aspectRatio: AspectRatioOption;
  language: ContentLanguage;
  status: ProjectStatus;
  targetDate: string;
  tagsText: string;
}

function getProjectStatusTone(status: ProjectStatus): SemanticTone {
  switch (status) {
    case 'Published':
      return 'success';
    case 'Ready to Publish':
      return 'info';
    case 'In Progress':
      return 'primary';
    case 'Draft':
    default:
      return 'neutral';
  }
}

export function getProjectAttentionReason(
  project: Project,
  todayIso: string
): 'overdue' | 'stale' | null {
  if (project.isArchived || project.status === 'Published') return null;
  if (project.targetDate && project.targetDate < todayIso) {
    return 'overdue';
  }
  if (project.updatedAt) {
    const updatedMs = Date.parse(project.updatedAt);
    const todayMs = Date.parse(todayIso);
    if (
      !Number.isNaN(updatedMs) &&
      !Number.isNaN(todayMs) &&
      todayMs - updatedMs > 7 * 24 * 60 * 60 * 1000
    ) {
      return 'stale';
    }
  }
  return null;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  projects,
  activeProjectId,
  ideas,
  plannerItems,
  mediaAssets,
  authUser,
  defaultPlatform = 'YouTube',
  defaultAspectRatio = '16:9',
  defaultLanguage = 'English',
  onCreateProject,
  onEditProject,
  onOpenProject,
  onSelectProjectContext,
  onOpenProjectStage,
  onNavigateToolForProject,
  onDuplicateProject,
  onUpdateProjectStatus,
  onTogglePinProject,
  onToggleArchiveProject,
  onDeleteProject,
  onResetSampleData,
  initialOpenCreateModal = false,
  onClearInitialCreateModal,
  initialInspectProjectId = null,
  onClearInitialInspectProject,
  onOpenAiTool,
}) => {
  const { isRtl, getStageLabel, getStatusLabel, formatNumber } = useI18n();
  const toast = useToast();
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [archiveTab, setArchiveTab] = useState<'active' | 'archived'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | ProjectType>('All');
  const [platformFilter, setPlatformFilter] = useState<'All' | ContentPlatform>(
    'All'
  );
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('updatedAt');
  const [brokenCoverIds, setBrokenCoverIds] = useState<Record<string, boolean>>({});

  // Modals & Detail Inspector State
  const [inspectedProjectId, setInspectedProjectId] = useState<string | null>(
    initialInspectProjectId
  );
  const [formModalMode, setFormModalMode] = useState<'create' | 'edit' | null>(
    initialOpenCreateModal ? 'create' : null
  );
  const [editTarget, setEditTarget] = useState<Project | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const currentActiveProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || null,
    [projects, activeProjectId]
  );

  const projectWizardInitialState = useMemo<ProjectWizardState>(
    () => ({
      title: '',
      objective: '',
      targetAudience: currentActiveProject?.targetAudience || '',
      projectType: defaultAspectRatio === '9:16' ? 'Shorts / Reels' : 'Explainer',
      primaryPlatform: defaultPlatform,
      contentFormat: defaultAspectRatio === '9:16' ? 'Short-form Vertical' : 'Long-form Video',
      aspectRatio: defaultAspectRatio,
      language: defaultLanguage,
      status: 'Draft',
      targetDate: '',
      tagsText: '',
    }),
    [currentActiveProject?.targetAudience, defaultAspectRatio, defaultLanguage, defaultPlatform]
  );

  const projectWizardSteps = useMemo<WizardStepDefinition<ProjectWizardState>[]>(
    () => [
      {
        id: 'project-identity',
        title: isRtl ? 'هوية المشروع والهدف' : 'Project Identity',
        purpose: isRtl
          ? 'حدد اسم المشروع والهدف الأساسي والجمهور قبل إعداد التفاصيل التقنية.'
          : 'Define the project title, objective, and intended audience in one focused step.',
        validate: (s) => {
          if (!String(s.title || '').trim()) {
            return isRtl ? 'يرجى إدخال عنوان المشروع.' : 'Please enter a project title.';
          }
          if (!String(s.objective || '').trim()) {
            return isRtl ? 'يرجى توضيح هدف المشروع.' : 'Please enter the core project objective.';
          }
          return null;
        },
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'اسم المشروع' : 'Project Title'}
              </label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={isRtl ? 'مثال: سلسلة إتقان التصميم البصري' : 'e.g. Creator Studio Workflow Documentary'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الهدف الأساسي' : 'Primary Objective'}
              </label>
              <input
                type="text"
                value={state.objective}
                onChange={(e) => updateField('objective', e.target.value)}
                placeholder={isRtl ? 'ما الأثر أو التحويل المطلوب؟' : 'Educate subscribers and drive template downloads'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'نوع المشروع' : 'Project Type'}
                </label>
                <select
                  value={state.projectType}
                  onChange={(e) => updateField('projectType', e.target.value as ProjectType)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  {PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'الجمهور المستهدف' : 'Target Audience'}
                </label>
                <input
                  type="text"
                  value={state.targetAudience}
                  onChange={(e) => updateField('targetAudience', e.target.value)}
                  placeholder={isRtl ? 'صناع المحتوى المستقلون...' : 'Designers, video editors, creators'}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'video-specs',
        title: isRtl ? 'مواصفات الإنتاج والمنصة' : 'Video Specs & Channel',
        purpose: isRtl
          ? 'اضبط أبعاد الفيديو والمنصة المستهدفة مع تفعيل إعدادات مساحة العمل.'
          : 'Configure aspect ratio, platform, and language using your workspace defaults.',
        shouldShow: (s) => s.projectType !== 'Social Post',
        render: ({ state, updateField }) => (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'المنصة الأساسية' : 'Primary Platform'}
              </label>
              <select
                value={state.primaryPlatform}
                onChange={(e) => updateField('primaryPlatform', e.target.value as ContentPlatform)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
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
                    'contentFormat',
                    ratio === '9:16' ? 'Short-form Vertical' : 'Long-form Video'
                  );
                }}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="16:9">16:9 Landscape</option>
                <option value="9:16">9:16 Vertical</option>
                <option value="1:1">1:1 Square</option>
                <option value="4:5">4:5 Portrait</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'اللغة' : 'Language'}
              </label>
              <select
                value={state.language}
                onChange={(e) => updateField('language', e.target.value as ContentLanguage)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="English">English</option>
                <option value="Arabic">Arabic</option>
              </select>
            </div>
          </div>
        ),
      },
      {
        id: 'social-specs',
        title: isRtl ? 'مواصفات المنشور الاجتماعي' : 'Social Format & Channel',
        purpose: isRtl
          ? 'اختر المنصة والشكل التحريري المناسب للمحتوى الاجتماعي.'
          : 'Pick the publishing channel and post format for your social campaign.',
        shouldShow: (s) => s.projectType === 'Social Post',
        render: ({ state, updateField }) => (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'المنصة' : 'Primary Platform'}
              </label>
              <select
                value={state.primaryPlatform}
                onChange={(e) => updateField('primaryPlatform', e.target.value as ContentPlatform)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'صيغة المحتوى' : 'Post Format'}
              </label>
              <select
                value={state.contentFormat}
                onChange={(e) => updateField('contentFormat', e.target.value as ContentFormat)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="Social Visual">Social Visual</option>
                <option value="Carousel / Thread">Carousel / Thread</option>
                <option value="Editorial Article">Editorial Article</option>
              </select>
            </div>
          </div>
        ),
      },
      {
        id: 'schedule-tags',
        title: isRtl ? 'الموعد المستهدف والوسوم' : 'Target Date & Tags',
        purpose: isRtl
          ? 'حدد تاريخ النشر والحالة والوسوم، أو تخطَّ هذه الخطوة للإنشاء السريع.'
          : 'Optionally set a target launch date, initial status, and tags — or skip to create.',
        optional: true,
        render: ({ state, updateField }) => (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'التاريخ المستهدف' : 'Target Date'}
              </label>
              <input
                type="date"
                value={state.targetDate}
                onChange={(e) => updateField('targetDate', e.target.value)}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الحالة الأولية' : 'Initial Status'}
              </label>
              <select
                value={state.status}
                onChange={(e) => updateField('status', e.target.value as ProjectStatus)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الوسوم' : 'Tags'}
              </label>
              <input
                type="text"
                value={state.tagsText}
                onChange={(e) => updateField('tagsText', e.target.value)}
                placeholder="series, launch"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
    ],
    [isRtl]
  );

  const handleCompleteProjectWizard = (s: ProjectWizardState) => {
    const tags = normalizeTags(
      String(s.tagsText || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    );
    const values: ProjectFormValues = {
      title: String(s.title).trim(),
      description: String(s.objective).trim(),
      projectType: s.projectType,
      targetAudience: String(s.targetAudience || '').trim() || 'Digital creators',
      objective: String(s.objective).trim(),
      primaryPlatform: s.primaryPlatform,
      contentFormat: s.contentFormat,
      language: s.language,
      aspectRatio: s.aspectRatio,
      status: s.status,
      targetDate: String(s.targetDate || ''),
      tags,
      thumbnailGradient: COVER_GRADIENT_PRESETS[0].value,
    };
    onCreateProject(values);
    toast.notify({
      title: isRtl ? 'تم إنشاء المشروع' : 'Project Created',
      message: isRtl
        ? `تمت إضافة "${values.title}" بنجاح عبر المعالج الذكي.`
        : `Created "${values.title}" via Guided Project Wizard.`,
      tone: 'success',
    });
  };

  useEffect(() => {
    if (initialOpenCreateModal) {
      setEditTarget(null);
      setFormModalMode('create');
      onClearInitialCreateModal?.();
    }
  }, [initialOpenCreateModal, onClearInitialCreateModal]);

  useEffect(() => {
    if (initialInspectProjectId) {
      setInspectedProjectId(initialInspectProjectId);
      onClearInitialInspectProject?.();
    }
  }, [initialInspectProjectId, onClearInitialInspectProject]);

  const evalCtx = useMemo(
    () => ({ ideas, plannerItems, mediaAssets }),
    [ideas, plannerItems, mediaAssets]
  );

  const imageAssets = useMemo(
    () => mediaAssets.filter((a) => a.category === 'image'),
    [mediaAssets]
  );

  const overviewStats = useMemo(() => {
    let activeCount = 0;
    let archivedCount = 0;
    let activeInFlightCount = 0;
    let publishedCount = 0;
    let readyToPublishCount = 0;
    let draftCount = 0;
    let pinnedActiveCount = 0;
    let attentionCount = 0;
    let overdueCount = 0;

    for (const p of projects) {
      if (p.isArchived) {
        archivedCount += 1;
      } else {
        activeCount += 1;
        if (p.isPinned) pinnedActiveCount += 1;
        if (p.status !== 'Published') activeInFlightCount += 1;
        if (p.status === 'Draft') draftCount += 1;
        if (p.status === 'Ready to Publish') readyToPublishCount += 1;
        const reason = getProjectAttentionReason(p, todayIso);
        if (reason) {
          attentionCount += 1;
          if (reason === 'overdue') overdueCount += 1;
        }
      }
      if (p.status === 'Published') {
        publishedCount += 1;
      }
    }

    return {
      total: projects.length,
      activeCount,
      archivedCount,
      activeInFlightCount,
      publishedCount,
      readyToPublishCount,
      draftCount,
      pinnedActiveCount,
      attentionCount,
      overdueCount,
    };
  }, [projects, todayIso]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    projects.forEach((p) => {
      normalizeTags(p.tags).forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const inspectedProject = useMemo(
    () =>
      inspectedProjectId
        ? projects.find((p) => p.id === inspectedProjectId) || null
        : null,
    [projects, inspectedProjectId]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    typeFilter !== 'All' ||
    platformFilter !== 'All' ||
    statusFilter !== 'All' ||
    tagFilter !== 'All' ||
    pinnedOnly ||
    attentionOnly;

  const filteredAndSortedProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return projects
      .filter((proj) => {
        const matchesArchive =
          archiveTab === 'archived'
            ? Boolean(proj.isArchived)
            : !proj.isArchived;
        if (!matchesArchive) return false;
        if (pinnedOnly && !proj.isPinned) return false;
        if (attentionOnly && !getProjectAttentionReason(proj, todayIso)) {
          return false;
        }

        const projTags = normalizeTags(proj.tags);
        const matchesSearch =
          !q ||
          proj.title.toLowerCase().includes(q) ||
          proj.description.toLowerCase().includes(q) ||
          proj.targetAudience.toLowerCase().includes(q) ||
          proj.primaryPlatform.toLowerCase().includes(q) ||
          projTags.some((t) => t.toLowerCase().includes(q));

        const matchesType =
          typeFilter === 'All' || proj.projectType === typeFilter;
        const matchesPlatform =
          platformFilter === 'All' || proj.primaryPlatform === platformFilter;
        const matchesStatus =
          statusFilter === 'All' || proj.status === statusFilter;
        const matchesTag =
          tagFilter === 'All' ||
          projTags.some((t) => t.toLowerCase() === tagFilter.toLowerCase());

        return (
          matchesSearch &&
          matchesType &&
          matchesPlatform &&
          matchesStatus &&
          matchesTag
        );
      })
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        switch (sortBy) {
          case 'lastAccessedAt':
            return (b.lastAccessedAt || b.updatedAt).localeCompare(
              a.lastAccessedAt || a.updatedAt
            );
          case 'targetDate': {
            if (!a.targetDate && !b.targetDate) return 0;
            if (!a.targetDate) return 1;
            if (!b.targetDate) return -1;
            return a.targetDate.localeCompare(b.targetDate);
          }
          case 'progress':
            return (
              computeProjectCompletion(b, evalCtx) -
              computeProjectCompletion(a, evalCtx)
            );
          case 'createdAt':
            return b.createdAt.localeCompare(a.createdAt);
          case 'title':
            return a.title.localeCompare(b.title);
          case 'updatedAt':
          default:
            return b.updatedAt.localeCompare(a.updatedAt);
        }
      });
  }, [
    projects,
    archiveTab,
    pinnedOnly,
    attentionOnly,
    todayIso,
    searchQuery,
    typeFilter,
    platformFilter,
    statusFilter,
    tagFilter,
    sortBy,
    evalCtx,
  ]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setTypeFilter('All');
    setPlatformFilter('All');
    setStatusFilter('All');
    setTagFilter('All');
    setPinnedOnly(false);
    setAttentionOnly(false);
  };

  const handleFormSubmit = (values: ProjectFormValues) => {
    if (formModalMode === 'edit' && editTarget) {
      onEditProject(editTarget.id, values);
      toast.notify({
        title: 'Project Updated',
        message: `Saved details for "${values.title}".`,
        tone: 'success',
      });
    } else {
      onCreateProject(values);
      setArchiveTab('active');
      toast.notify({
        title: 'Project Created',
        message: `"${values.title}" is now your active project.`,
        tone: 'success',
      });
    }
    setFormModalMode(null);
    setEditTarget(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const deletedTitle = deleteTarget.title;
    const deletedId = deleteTarget.id;
    setIsDeleting(true);
    try {
      await onDeleteProject(deletedId);
      if (inspectedProjectId === deletedId) {
        setInspectedProjectId(null);
      }
      setDeleteTarget(null);
      toast.notify({
        title: 'Project Deleted',
        message: authUser
          ? `Removed "${deletedTitle}" locally and unlinked planner & media records safely.`
          : `Removed "${deletedTitle}" from your local workspace. Linked media & planner items were kept intact.`,
        tone: 'info',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const openEditModal = (project: Project) => {
    setEditTarget(project);
    setFormModalMode('edit');
  };

  const openCreateModal = () => {
    setEditTarget(null);
    setFormModalMode('create');
  };

  const handleInspectProject = (project: Project) => {
    onSelectProjectContext(project.id);
    setInspectedProjectId(project.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderDeleteModal = () => (
    <ModalDialog
      isOpen={Boolean(deleteTarget)}
      title="Confirm Safe Project Deletion"
      subtitle="Review what will be removed before deleting this project."
      onClose={() => !isDeleting && setDeleteTarget(null)}
    >
      <div className="space-y-4">
        <Alert
          tone="danger"
          title="This action removes the project record"
          description={
            <div className="space-y-2 leading-relaxed">
              <p>
                You are about to delete{' '}
                <strong className="font-semibold text-[var(--cf-text-primary)]">
                  {deleteTarget?.title}
                </strong>{' '}
                along with its associated script and storyboard scenes.
              </p>
              <p>
                Your <strong>Media Library assets</strong> and{' '}
                <strong>Content Planner entries</strong> will NOT be deleted—they
                will remain safe and only be unlinked from this project.
              </p>
            </div>
          }
        />
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--cf-border-subtle)]">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => setDeleteTarget(null)}
            className={STUDIO_TOKENS.btnSecondary}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => void handleConfirmDelete()}
            className={STUDIO_TOKENS.btnDanger}
          >
            {isDeleting ? 'Deleting...' : 'Delete Project'}
          </button>
        </div>
      </div>
    </ModalDialog>
  );

  // Render Comprehensive Project Detail View when inspecting a project
  if (inspectedProject) {
    return (
      <>
        <ProjectDetailView
          project={inspectedProject}
          isActiveProject={inspectedProject.id === activeProjectId}
          ideas={ideas}
          plannerItems={plannerItems}
          mediaAssets={mediaAssets}
          onBack={() => setInspectedProjectId(null)}
          onEdit={() => openEditModal(inspectedProject)}
          onTogglePin={() => {
            onTogglePinProject(inspectedProject.id);
            toast.notify({
              title: inspectedProject.isPinned
                ? 'Project Unpinned'
                : 'Project Pinned',
              message: inspectedProject.title,
              tone: 'info',
              durationMs: 2800,
            });
          }}
          onToggleArchive={() => {
            onToggleArchiveProject(inspectedProject.id);
            toast.notify({
              title: inspectedProject.isArchived
                ? 'Project Restored'
                : 'Project Archived',
              message: inspectedProject.title,
              tone: 'info',
            });
          }}
          onDuplicate={() => {
            onDuplicateProject(inspectedProject.id);
            toast.notify({
              title: 'Project Duplicated',
              message: `Created a copy of "${inspectedProject.title}".`,
              tone: 'success',
            });
          }}
          onDelete={() => setDeleteTarget(inspectedProject)}
          onUpdateStatus={(status) =>
            onUpdateProjectStatus(inspectedProject.id, status)
          }
          onOpenStageTool={(stage) =>
            onOpenProjectStage(inspectedProject.id, stage)
          }
          onNavigateTool={(page) =>
            onNavigateToolForProject(inspectedProject.id, page)
          }
          onOpenAiTool={onOpenAiTool}
        />

        <ProjectFormModal
          isOpen={formModalMode !== null}
          mode={formModalMode || 'edit'}
          initialProject={editTarget}
          imageAssets={imageAssets}
          defaultPlatform={defaultPlatform}
          defaultAspectRatio={defaultAspectRatio}
          defaultLanguage={defaultLanguage}
          onClose={() => {
            setFormModalMode(null);
            setEditTarget(null);
          }}
          onSubmit={handleFormSubmit}
        />

        {renderDeleteModal()}
      </>
    );
  }

  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      {/* Page Header */}
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span>{isRtl ? 'مكتبة المشاريع' : 'Project Library'}</span>
            <StatusBadge
              tone="neutral"
              showDefaultIcon={false}
              label={`${formatNumber(overviewStats.total)} ${isRtl ? 'مشروع' : overviewStats.total === 1 ? 'project' : 'projects'}`}
            />
          </span>
        }
        title={isRtl ? 'مشاريعي' : 'My Projects'}
        subtitle={
          isRtl
            ? 'أنشئ ونظّم وتابع تقدم كل مشروع إبداعي عبر مراحل CreatorFlow الثماني.'
            : 'Create, organize, inspect, pin, archive, and track every multi-stage content project across all CreatorFlow studios.'
        }
        actions={
          <>
            <SegmentedControl
              ariaLabel={isRtl ? 'تصفية المشاريع النشطة أو المؤرشفة' : 'Filter active or archived projects'}
              value={archiveTab}
              onChange={(val) => {
                setArchiveTab(val);
                if (val === 'archived') setAttentionOnly(false);
              }}
              options={[
                {
                  value: 'active',
                  label: isRtl
                    ? `نشطة (${formatNumber(overviewStats.activeCount)})`
                    : `Active (${overviewStats.activeCount})`,
                },
                {
                  value: 'archived',
                  label: isRtl
                    ? `مؤرشفة (${formatNumber(overviewStats.archivedCount)})`
                    : `Archived (${overviewStats.archivedCount})`,
                },
              ]}
            />

            <div
              className="flex items-center gap-0.5 rounded-[10px] bg-[var(--cf-bg-inset)] p-1 border border-[var(--cf-border-subtle)]"
              role="group"
              aria-label="Project layout view"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                aria-label="Grid view"
                aria-pressed={layoutMode === 'grid'}
                className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-2 rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                aria-label="List view"
                aria-pressed={layoutMode === 'list'}
                className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-2 rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'list'
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsWizardOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border px-3.5 py-2 text-xs font-semibold min-h-[40px] cursor-pointer transition-colors ${CREATIVE_ACCENT_TOKENS.mint.softSurface}`}
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRtl ? 'معالج المشروع' : 'Guided Wizard'}</span>
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'مشروع جديد' : 'Create Project'}</span>
            </button>
          </>
        }
      />

      {/* Project Overview KPI Strip (Real Project Data Only) */}
      <section aria-label={isRtl ? 'ملخص المشاريع' : 'Project overview'}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setArchiveTab('active');
              clearAllFilters();
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'إجمالي المشاريع' : 'Total Projects'}
              value={formatNumber(overviewStats.total)}
              caption={
                isRtl
                  ? `${formatNumber(overviewStats.activeCount)} نشط · ${formatNumber(overviewStats.archivedCount)} مؤرشف`
                  : `${overviewStats.activeCount} active · ${overviewStats.archivedCount} archived`
              }
              icon={<FolderKanban className="h-4 w-4" />}
              tone="muted"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setArchiveTab('active');
              setStatusFilter('In Progress');
              setAttentionOnly(false);
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'قيد العمل' : 'Active Projects'}
              value={formatNumber(overviewStats.activeInFlightCount)}
              caption={
                overviewStats.pinnedActiveCount > 0
                  ? isRtl
                    ? `${formatNumber(overviewStats.pinnedActiveCount)} مثبت بالأعلى`
                    : `${overviewStats.pinnedActiveCount} pinned to top`
                  : isRtl
                  ? 'مشاريع قيد الإنتاج'
                  : 'In-flight workspace items'
              }
              icon={<PlayCircle className="h-4 w-4" />}
              tone="active"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setArchiveTab('active');
              setStatusFilter('Published');
              setAttentionOnly(false);
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'منشورة' : 'Published'}
              value={formatNumber(overviewStats.publishedCount)}
              caption={
                overviewStats.readyToPublishCount > 0
                  ? isRtl
                    ? `${formatNumber(overviewStats.readyToPublishCount)} جاهز للنشر`
                    : `${overviewStats.readyToPublishCount} ready to publish`
                  : isRtl
                  ? 'تم تسليمها ونشرها'
                  : 'Completed deliveries'
              }
              icon={<CheckCircle2 className="h-4 w-4" />}
              tone="nominal"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setArchiveTab('active');
              setStatusFilter('Draft');
              setAttentionOnly(false);
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'مسودات' : 'Draft Projects'}
              value={formatNumber(overviewStats.draftCount)}
              caption={isRtl ? 'مشاريع في مرحلة البداية' : 'Early-stage blueprints'}
              icon={<FileEdit className="h-4 w-4" />}
              tone="progress"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
          {overviewStats.attentionCount > 0 ? (
            <button
              type="button"
              onClick={() => {
                setArchiveTab('active');
                setAttentionOnly((prev) => !prev);
              }}
              className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
            >
              <KpiTile
                label={isRtl ? 'تحتاج متابعة' : 'Needs Attention'}
                value={formatNumber(overviewStats.attentionCount)}
                caption={
                  overviewStats.overdueCount > 0
                    ? isRtl
                      ? `${formatNumber(overviewStats.overdueCount)} متجاوز للموعد`
                      : `${overviewStats.overdueCount} past target date`
                    : isRtl
                    ? 'متوقف منذ أكثر من 7 أيام'
                    : 'Inactive over 7 days'
                }
                icon={<AlertTriangle className="h-4 w-4" />}
                tone="warning"
                className="h-full hover:border-[var(--cf-warning-border)]"
              />
            </button>
          ) : (
            <KpiTile
              label={isRtl ? 'تحتاج متابعة' : 'Needs Attention'}
              value={0}
              caption={isRtl ? 'الكل ضمن الجدول' : 'All on schedule'}
              icon={<AlertTriangle className="h-4 w-4" />}
              tone="nominal"
              className="h-full"
            />
          )}
        </div>
      </section>

      {/* Search, Filters & Sorting Bar */}
      <div className="rounded-[14px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3 shadow-[var(--cf-shadow-xs)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md min-w-0">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--cf-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isRtl
                  ? 'ابحث بالعنوان أو المنصة أو الجمهور أو الوسم...'
                  : 'Search by title, audience, platform, or tag...'
              }
              aria-label={isRtl ? 'البحث في المشاريع' : 'Search projects'}
              className="w-full rounded-[10px] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] ps-10 pe-4 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none min-h-[40px] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={pinnedOnly}
              onClick={() => setPinnedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                pinnedOnly
                  ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                  : 'border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <Pin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pinned Only</span>
            </button>

            {(overviewStats.attentionCount > 0 || attentionOnly) &&
              archiveTab === 'active' && (
                <button
                  type="button"
                  aria-pressed={attentionOnly}
                  onClick={() => setAttentionOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-[10px] border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                    attentionOnly
                      ? 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)]'
                      : 'border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Needs Attention ({overviewStats.attentionCount})</span>
                </button>
              )}

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="proj-sort-by"
                className="text-xs text-[var(--cf-text-muted)] whitespace-nowrap"
              >
                Sort:
              </label>
              <select
                id="proj-sort-by"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={STUDIO_TOKENS.selectField}
              >
                <option value="updatedAt">Recently Updated</option>
                <option value="lastAccessedAt">Recently Accessed</option>
                <option value="targetDate">Nearest Deadline</option>
                <option value="progress">Highest Progress</option>
                <option value="createdAt">Creation Date</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[var(--cf-border-subtle)]">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | ProjectStatus)
              }
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by project type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'All' | ProjectType)
              }
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Types</option>
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by platform"
              value={platformFilter}
              onChange={(e) =>
                setPlatformFilter(e.target.value as 'All' | ContentPlatform)
              }
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Platforms</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            {availableTags.length > 0 && (
              <div className="inline-flex items-center gap-1.5">
                <Tag
                  className="h-3.5 w-3.5 text-[var(--cf-text-muted)]"
                  aria-hidden="true"
                />
                <select
                  aria-label="Filter by tag"
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  className={STUDIO_TOKENS.selectField}
                >
                  <option value="All">All Tags</option>
                  {availableTags.map((tag) => (
                    <option key={tag} value={tag}>
                      #{tag}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-[var(--cf-primary-text)] hover:underline px-2 py-1 cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          <span className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
            Showing {filteredAndSortedProjects.length} of{' '}
            {archiveTab === 'archived'
              ? overviewStats.archivedCount
              : overviewStats.activeCount}
          </span>
        </div>
      </div>

      {viewState === 'loading' && (
        <LoadingSkeleton rows={4} label="Loading project library..." />
      )}

      {viewState === 'error' && (
        <ErrorState
          title="Could Not Load Projects"
          message="Simulated project list error state. Click Restore View to return to your workspace."
          onRetry={() => setViewState('populated')}
        />
      )}

      {(viewState === 'empty' ||
        (viewState === 'populated' &&
          filteredAndSortedProjects.length === 0)) && (
        <EmptyState
          title={
            archiveTab === 'archived' && !hasActiveFilters
              ? 'No Archived Projects'
              : projects.length === 0
              ? 'No Projects in Your Workspace Yet'
              : 'No Matching Projects Found'
          }
          description={
            archiveTab === 'archived' && !hasActiveFilters
              ? 'Projects you archive are stored safely here without losing scripts, scenes, or schedules, and can be restored anytime.'
              : projects.length === 0
              ? 'Create your first content project to connect scripts, storyboards, social designs, and publishing checklists.'
              : 'No projects match your current search query or filter selections.'
          }
          actionLabel={
            archiveTab === 'archived' && !hasActiveFilters
              ? 'View Active Projects'
              : 'Create Project'
          }
          onAction={() =>
            archiveTab === 'archived' && !hasActiveFilters
              ? setArchiveTab('active')
              : openCreateModal()
          }
          secondaryActionLabel={
            hasActiveFilters
              ? 'Clear Filters'
              : archiveTab === 'active'
              ? 'Restore Sample Projects'
              : undefined
          }
          onSecondaryAction={
            hasActiveFilters
              ? () => {
                  clearAllFilters();
                  setViewState('populated');
                }
              : archiveTab === 'active'
              ? () => {
                  onResetSampleData();
                  setViewState('populated');
                }
              : undefined
          }
        />
      )}

      {/* Project Grid View */}
      {viewState === 'populated' &&
        filteredAndSortedProjects.length > 0 &&
        layoutMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredAndSortedProjects.map((project) => {
              const isCurrent = project.id === activeProjectId;
              const completion = computeProjectCompletion(project, evalCtx);
              const assoc = getProjectAssociations(project, evalCtx);
              const projTags = normalizeTags(project.tags);
              const attentionReason = getProjectAttentionReason(project, todayIso);
              const coverUrl = assoc.coverAsset?.previewUrl;
              const showCoverImage = Boolean(
                coverUrl && !brokenCoverIds[project.id]
              );

              return (
                <article
                  key={project.id}
                  className={`rounded-[14px] border bg-[var(--cf-bg-surface)] overflow-hidden flex flex-col justify-between transition-all shadow-[var(--cf-shadow-xs)] hover:border-[var(--cf-border-strong)] ${
                    isCurrent
                      ? 'border-[var(--cf-primary-border)] ring-1 ring-[var(--cf-primary-border)]/40'
                      : 'border-[var(--cf-border-subtle)]'
                  }`}
                >
                  <div>
                    {/* Visual Identity Header (Optional Cover Thumbnail or Clean Semantic Accent Header) */}
                    <div
                      className={`relative w-full overflow-hidden border-b border-[var(--cf-border-subtle)] ${
                        showCoverImage
                          ? 'h-28 bg-[var(--cf-bg-inset)]'
                          : 'h-16 bg-[var(--cf-bg-inset)]'
                      }`}
                    >
                      {showCoverImage && coverUrl ? (
                        <>
                          <img
                            src={coverUrl}
                            alt={`Cover for ${project.title}`}
                            onError={() =>
                              setBrokenCoverIds((prev) => ({
                                ...prev,
                                [project.id]: true,
                              }))
                            }
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                          <div
                            className="absolute inset-0"
                            style={{
                              background:
                                'linear-gradient(to top, rgba(11, 16, 32, 0.84), rgba(11, 16, 32, 0.34))',
                            }}
                          />
                        </>
                      ) : (
                        <div
                          className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${project.thumbnailGradient}`}
                          aria-hidden="true"
                        />
                      )}

                      <div className="relative h-full px-5 py-3 flex items-center justify-between gap-2">
                        <div
                          className={`flex items-center gap-2 text-xs font-medium min-w-0 ${
                            showCoverImage
                              ? 'text-white drop-shadow-xs'
                              : 'text-[var(--cf-text-primary)]'
                          }`}
                        >
                          <Film
                            className={`h-3.5 w-3.5 shrink-0 ${
                              showCoverImage
                                ? 'text-indigo-200'
                                : 'text-[var(--cf-primary-text)]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{project.projectType}</span>
                          <span
                            aria-hidden="true"
                            className={
                              showCoverImage
                                ? 'text-white/60'
                                : 'text-[var(--cf-text-muted)]'
                            }
                          >
                            ·
                          </span>
                          <span
                            className={`font-mono text-[11px] shrink-0 ${
                              showCoverImage
                                ? 'text-white/90'
                                : 'text-[var(--cf-text-secondary)]'
                            }`}
                          >
                            {project.aspectRatio}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {project.isPinned && (
                            <span
                              title="Pinned project"
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                showCoverImage
                                  ? 'bg-black/55 backdrop-blur-xs border-white/20 text-white'
                                  : 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                              }`}
                            >
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              <span>Pinned</span>
                            </span>
                          )}
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-mono ${
                              showCoverImage
                                ? 'bg-black/55 backdrop-blur-xs border-white/20 text-white'
                                : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]'
                            }`}
                          >
                            {project.isSampleData ? 'Sample' : 'Custom'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 space-y-3.5">
                      {/* Semantic Status + Active/Attention Indicators */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge
                            tone={getProjectStatusTone(project.status)}
                            label={project.status}
                          />
                          {isCurrent && (
                            <StatusBadge tone="primary" label="Active Context" showDefaultIcon={false} />
                          )}
                          {attentionReason === 'overdue' && (
                            <StatusBadge tone="warning" label="Past Target Date" />
                          )}
                          {attentionReason === 'stale' && (
                            <StatusBadge tone="neutral" label="Inactive >7d" showDefaultIcon={false} />
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
                          {project.workflowStage}
                        </span>
                      </div>

                      <MetadataRow
                        highlightFirst
                        items={[
                          project.primaryPlatform,
                          project.language,
                          project.targetDate
                            ? `Due ${project.targetDate}`
                            : null,
                          `Updated ${project.updatedAt}`,
                        ]}
                      />

                      <div>
                        <button
                          type="button"
                          onClick={() => handleInspectProject(project)}
                          className="text-start text-base sm:text-lg font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] transition-colors cursor-pointer line-clamp-2 leading-snug"
                        >
                          {project.title}
                        </button>
                        <p className="mt-1.5 text-xs text-[var(--cf-text-secondary)] leading-relaxed line-clamp-2">
                          {project.description}
                        </p>
                      </div>

                      {/* Real Data-Backed Completion Bar */}
                      <div className="space-y-1.5 pt-0.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--cf-text-muted)]">
                          <span className="truncate">
                            {assoc.sceneCount} scenes · {assoc.scriptWordCount}{' '}
                            words · {assoc.checklistCompleted}/
                            {assoc.checklistTotal} checks
                          </span>
                          <span className="font-mono font-semibold text-[var(--cf-text-primary)] tabular-nums shrink-0">
                            {completion}%
                          </span>
                        </div>
                        <ProgressBar
                          value={completion}
                          tone={
                            completion >= 100
                              ? 'success'
                              : completion >= 50
                              ? 'primary'
                              : 'info'
                          }
                          size="sm"
                        />
                      </div>

                      {projTags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--cf-text-muted)] font-mono">
                          {projTags.slice(0, 4).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => setTagFilter(tag)}
                              className="hover:text-[var(--cf-primary-text)] transition-colors cursor-pointer"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cf-text-muted)]">
                        <span className="font-mono text-[11px] tabular-nums truncate max-w-[200px]">
                          {assoc.coverAsset
                            ? `Cover: ${assoc.coverAsset.name}`
                            : `Created ${project.createdAt}`}
                        </span>
                        <div>
                          <label
                            htmlFor={`status-select-${project.id}`}
                            className="sr-only"
                          >
                            Status
                          </label>
                          <select
                            id={`status-select-${project.id}`}
                            value={project.status}
                            onChange={(e) =>
                              onUpdateProjectStatus(
                                project.id,
                                e.target.value as ProjectStatus
                              )
                            }
                            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)] min-h-[34px] focus:border-[var(--cf-primary)] focus:outline-none"
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-5 py-3 bg-[var(--cf-bg-inset)] border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProjectStage(project.id, project.workflowStage)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] px-3.5 py-2 text-xs font-semibold text-white transition-colors min-h-[36px] cursor-pointer whitespace-nowrap"
                      >
                        <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isRtl
                            ? `متابعة: ${getStageLabel(project.workflowStage, true)}`
                            : `Resume ${project.workflowStage}`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleInspectProject(project)}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-default)] px-3 py-2 text-xs font-medium text-[var(--cf-text-primary)] transition-colors min-h-[36px] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isRtl ? 'التفاصيل' : 'Details'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onTogglePinProject(project.id);
                          toast.notify({
                            title: project.isPinned
                              ? 'Project Unpinned'
                              : 'Project Pinned',
                            message: project.title,
                            tone: 'info',
                            durationMs: 2500,
                          });
                        }}
                        aria-label={
                          project.isPinned
                            ? `Unpin ${project.title}`
                            : `Pin ${project.title}`
                        }
                        title={project.isPinned ? 'Unpin project' : 'Pin project'}
                        className={`p-2 rounded-lg transition-colors cursor-pointer ${
                          project.isPinned
                            ? 'text-[var(--cf-primary-text)] bg-[var(--cf-primary-soft)]'
                            : 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {project.isPinned ? (
                          <PinOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(project)}
                        aria-label={`Edit ${project.title}`}
                        title="Edit Project Details"
                        className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <DropdownMenu
                        align="end"
                        menuWidthClass="w-52"
                        items={[
                          {
                            id: 'duplicate',
                            label: 'Duplicate Project',
                            icon: <Copy className="h-3.5 w-3.5" />,
                            onSelect: () => {
                              onDuplicateProject(project.id);
                              toast.notify({
                                title: 'Project Duplicated',
                                message: `Created a copy of "${project.title}".`,
                                tone: 'success',
                              });
                            },
                          },
                          {
                            id: 'archive',
                            label: project.isArchived
                              ? 'Restore from Archive'
                              : 'Archive Project',
                            icon: project.isArchived ? (
                              <ArchiveRestore className="h-3.5 w-3.5" />
                            ) : (
                              <Archive className="h-3.5 w-3.5" />
                            ),
                            onSelect: () => {
                              onToggleArchiveProject(project.id);
                              toast.notify({
                                title: project.isArchived
                                  ? 'Project Restored'
                                  : 'Project Archived',
                                message: project.title,
                                tone: 'info',
                              });
                            },
                          },
                          {
                            id: 'delete',
                            label: 'Delete Project',
                            icon: <Trash2 className="h-3.5 w-3.5" />,
                            danger: true,
                            onSelect: () => setDeleteTarget(project),
                          },
                        ]}
                        trigger={({ toggle, buttonProps }) => (
                          <button
                            type="button"
                            onClick={toggle}
                            {...buttonProps}
                            aria-label={`More actions for ${project.title}`}
                            className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                          >
                            <MoreHorizontal
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          </button>
                        )}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      {/* Project List View */}
      {viewState === 'populated' &&
        filteredAndSortedProjects.length > 0 &&
        layoutMode === 'list' && (
          <div className="rounded-[14px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] overflow-x-auto shadow-[var(--cf-shadow-xs)]">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
                  <th className="py-3 px-5 text-start">Project</th>
                  <th className="py-3 px-3 text-start">Platform · Type</th>
                  <th className="py-3 px-3 text-start">Stage</th>
                  <th className="py-3 px-3 text-start">Status</th>
                  <th className="py-3 px-3 text-end">Progress</th>
                  <th className="py-3 px-3 text-start">Deadline</th>
                  <th className="py-3 px-5 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cf-border-subtle)] text-xs">
                {filteredAndSortedProjects.map((project) => {
                  const completion = computeProjectCompletion(project, evalCtx);
                  const attentionReason = getProjectAttentionReason(
                    project,
                    todayIso
                  );
                  return (
                    <tr
                      key={project.id}
                      className="hover:bg-[var(--cf-bg-hover)]/60 transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2 min-w-[200px]">
                          {project.isPinned && (
                            <Pin
                              className="h-3.5 w-3.5 text-[var(--cf-primary-text)] shrink-0"
                              aria-label="Pinned"
                            />
                          )}
                          <button
                            type="button"
                            onClick={() => handleInspectProject(project)}
                            className="font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] text-start cursor-pointer line-clamp-1"
                          >
                            {project.title}
                          </button>
                          {attentionReason === 'overdue' && (
                            <StatusBadge tone="warning" label="Overdue" />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-[var(--cf-text-secondary)] whitespace-nowrap">
                        <span className="text-[var(--cf-text-primary)] font-medium">
                          {project.primaryPlatform}
                        </span>{' '}
                        · {project.projectType}
                      </td>
                      <td className="py-3.5 px-3 text-[var(--cf-text-secondary)] whitespace-nowrap">
                        {project.workflowStage}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge
                          tone={getProjectStatusTone(project.status)}
                          label={project.status}
                        />
                      </td>
                      <td className="py-3.5 px-3 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <div className="w-14 hidden sm:block">
                            <ProgressBar
                              value={completion}
                              tone={completion >= 100 ? 'success' : 'primary'}
                              size="sm"
                            />
                          </div>
                          <span className="font-mono tabular-nums text-[var(--cf-text-primary)] font-medium">
                            {completion}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono tabular-nums text-[var(--cf-text-muted)] whitespace-nowrap">
                        {project.targetDate || '—'}
                      </td>
                      <td className="py-3.5 px-5 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleInspectProject(project)}
                            className="px-3 py-1.5 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-white font-semibold cursor-pointer transition-colors"
                          >
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(project)}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleArchiveProject(project.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
                          >
                            {project.isArchived ? 'Restore' : 'Archive'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(project)}
                            className="px-2.5 py-1.5 rounded-lg border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 text-[var(--cf-danger-text)] cursor-pointer transition-opacity"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      {/* Unified Create / Edit Project Modal */}
      <ProjectFormModal
        isOpen={formModalMode !== null}
        mode={formModalMode || 'create'}
        initialProject={editTarget}
        imageAssets={imageAssets}
        defaultPlatform={defaultPlatform}
        defaultAspectRatio={defaultAspectRatio}
        defaultLanguage={defaultLanguage}
        onClose={() => {
          setFormModalMode(null);
          setEditTarget(null);
        }}
        onSubmit={handleFormSubmit}
      />

      {/* Safe Deletion Confirmation Dialog */}
      {renderDeleteModal()}

      <SmartWorkflowAssistant
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        wizardId="projects"
        accent="mint"
        title={isRtl ? 'معالج إنشاء المشروع الذكي' : 'Guided Project Setup Wizard'}
        subtitle={
          isRtl
            ? 'أطلق مشروعاً متعدد المراحل مع تهيئة ذكية لإعدادات مساحة العمل.'
            : 'Launch a multi-stage project step by step with your default platform and aspect ratio pre-filled.'
        }
        activeProject={currentActiveProject}
        initialState={projectWizardInitialState}
        steps={projectWizardSteps}
        completeLabel={isRtl ? 'إنشاء المشروع' : 'Create Project'}
        onComplete={handleCompleteProjectWizard}
      />
    </div>
  );
};
