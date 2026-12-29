import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckSquare,
  Edit3,
  FolderKanban,
  FolderPlus,
  LayoutGrid,
  Lightbulb,
  Link2,
  List,
  Plus,
  Scale,
  Search,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type {
  ContentPlatform,
  IdeaCollection,
  IdeaItem,
  IdeaStatus,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  WorkflowStage,
} from '../types/creatorflow';
import type {
  AiContextScope,
  AiModelId,
  AiProviderStatus,
  AiUsageRecord,
} from '../types/ai';
import { WorkflowProgressBar } from '../components/ui/WorkflowProgressBar';
import { EmptyState, MilestoneBanner } from '../components/ui/StateViews';
import {
  Alert,
  KpiTile,
  MetadataRow,
  ModalDialog,
  PageHeader,
  SmartWorkflowAssistant,
  StatusBadge,
  type WizardStepDefinition,
} from '../components/ui';
import { CREATIVE_ACCENT_TOKENS, STUDIO_TOKENS } from '../styles/designTokens';
import { getTodayIsoDate } from '../utils/projectMetrics';
import { useI18n } from '../i18n';
import { IdeaCollectionsBar } from '../components/ideas/IdeaCollectionsBar';
import { IdeaGeneratorModal } from '../components/ideas/IdeaGeneratorModal';
import { IdeaManualModal } from '../components/ideas/IdeaManualModal';
import { IdeaDetailWorkspace } from '../components/ideas/IdeaDetailWorkspace';
import {
  COLLECTION_COLOR_CLASSES,
  filterAndSortIdeas,
  getIdeaStatus,
  IDEA_STATUS_META,
  IdeaSortOption,
  IdeaWorkspaceView,
  normalizeIdeaItem,
} from '../utils/ideaLabUtils';

interface IdeaWizardState extends Record<string, unknown> {
  title: string;
  topic: string;
  platform: ContentPlatform;
  contentFormat: IdeaItem['contentFormat'];
  language: IdeaItem['language'];
  targetAudience: string;
  goal: string;
  videoHook: string;
  editorialAngle: string;
  tagsText: string;
  researchNotes: string;
}

export interface IdeaLabPageProps {
  projects: Project[];
  activeProject: Project;
  ideas: IdeaItem[];
  collections: IdeaCollection[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  providerStatus: AiProviderStatus | null;
  defaultAiModel: AiModelId;
  defaultAiTone: string;
  defaultAiContextScope: AiContextScope;
  initialProjectFilterId?: string | null;
  onClearInitialProjectFilter?: () => void;
  onCreateIdeas: (newIdeas: IdeaItem[]) => void;
  onToggleSaveIdea: (ideaId: string) => void;
  onUpdateIdea: (updated: IdeaItem) => void;
  onBulkUpdateIdeas: (ideaIds: string[], patch: Partial<IdeaItem>) => void;
  onDeleteIdeas: (ideaIds: string[]) => void;
  onCreateCollection: (collection: IdeaCollection) => void;
  onUpdateCollection: (collection: IdeaCollection) => void;
  onDeleteCollection: (collectionId: string) => void;
  onConvertIdeaToProject: (idea: IdeaItem, allowDuplicate?: boolean) => void;
  onConvertIdeaToScript: (idea: IdeaItem, targetProjectId?: string) => void;
  onConvertIdeaToPlanner: (idea: IdeaItem, targetProjectId?: string) => void;
  onConvertIdeaToStoryboard: (idea: IdeaItem, targetProjectId?: string) => void;
  onSaveBriefToProject: (idea: IdeaItem, briefMarkdown: string, targetProjectId?: string) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
  onOpenProject: (projectId: string) => void;
  onSelectProject: (projectId: string) => void;
  onChangeStage: (stage: WorkflowStage) => void;
  onNavigate: (page: PageId) => void;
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

const STATUSES: Array<{ value: IdeaStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'developing', label: 'Developing' },
  { value: 'researched', label: 'Researched' },
  { value: 'ready', label: 'Ready' },
  { value: 'converted', label: 'Converted' },
  { value: 'archived', label: 'Archived' },
];

export const IdeaLabPage: React.FC<IdeaLabPageProps> = ({
  projects,
  activeProject,
  ideas,
  collections,
  plannerItems,
  mediaAssets,
  providerStatus,
  defaultAiModel,
  defaultAiTone,
  defaultAiContextScope,
  initialProjectFilterId,
  onClearInitialProjectFilter,
  onCreateIdeas,
  onToggleSaveIdea,
  onUpdateIdea,
  onBulkUpdateIdeas,
  onDeleteIdeas,
  onCreateCollection,
  onUpdateCollection,
  onDeleteCollection,
  onConvertIdeaToProject,
  onConvertIdeaToScript,
  onConvertIdeaToPlanner,
  onConvertIdeaToStoryboard,
  onSaveBriefToProject,
  onRecordAiUsage,
  onOpenProject,
  onSelectProject,
  onChangeStage,
  onNavigate,
}) => {
  const { isRtl, formatNumber } = useI18n();
  // Workspace View & Filters
  const [activeView, setActiveView] = useState<IdeaWorkspaceView>('all');
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<ContentPlatform | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<IdeaStatus | 'all'>('all');
  const [projectFilter, setProjectFilter] = useState<string | 'all' | 'unlinked'>(
    initialProjectFilterId || 'all'
  );
  const [tagFilter, setTagFilter] = useState<string | 'all'>('all');
  const [sortBy, setSortBy] = useState<IdeaSortOption>('updated');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');

  // Modals & Detail Workspace
  const [openedIdeaId, setOpenedIdeaId] = useState<string | null>(null);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<IdeaItem | null>(null);
  const [pendingDeleteIds, setPendingDeleteIds] = useState<string[] | null>(null);

  // Multi-selection for Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const ideaWizardInitialState = useMemo<IdeaWizardState>(
    () => ({
      title: '',
      topic: activeProject.objective || '',
      platform: activeProject.primaryPlatform,
      contentFormat: activeProject.contentFormat,
      language: activeProject.language,
      targetAudience: activeProject.targetAudience || '',
      goal: activeProject.objective || '',
      videoHook: '',
      editorialAngle: '',
      tagsText: (activeProject.tags || []).slice(0, 3).join(', '),
      researchNotes: '',
    }),
    [activeProject]
  );

  const ideaWizardSteps = useMemo<WizardStepDefinition<IdeaWizardState>[]>(
    () => [
      {
        id: 'core',
        title: isRtl ? 'الفكرة والمنصة' : 'Concept & Platform',
        purpose: isRtl
          ? 'حدد عنوان الفكرة والموضوع والمنصة المستهدفة مع الاستفادة من إعدادات المشروع النشط.'
          : 'Define the idea title, core topic, and target channel pre-seeded from your active project.',
        validate: (s) => {
          if (!String(s.title || '').trim()) {
            return isRtl ? 'يرجى إدخال عنوان للفكرة.' : 'Please enter a working title for your idea.';
          }
          if (!String(s.topic || '').trim()) {
            return isRtl ? 'يرجى تحديد الموضوع الرئيسي.' : 'Please specify the main topic.';
          }
          return null;
        },
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'عنوان الفكرة' : 'Idea Title'}
              </label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={isRtl ? 'مثال: 5 أخطاء تبطئ نمو قناتك' : 'e.g. 5 Retention Mistakes Slowing Down Creators'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الموضوع الأساسي' : 'Topic & Goal'}
              </label>
              <input
                type="text"
                value={state.topic}
                onChange={(e) => updateField('topic', e.target.value)}
                placeholder={isRtl ? 'ماذا سيتعلم المشاهد أو يحصل عليه؟' : 'Core subject and audience takeaway'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'المنصة' : 'Platform'}
                </label>
                <select
                  value={state.platform}
                  onChange={(e) => updateField('platform', e.target.value as ContentPlatform)}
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
                  {isRtl ? 'الجمهور المستهدف' : 'Target Audience'}
                </label>
                <input
                  type="text"
                  value={state.targetAudience}
                  onChange={(e) => updateField('targetAudience', e.target.value)}
                  placeholder={isRtl ? 'صناع المحتوى المبتدئون...' : 'Solo creators, founders...'}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'video-hook',
        title: isRtl ? 'الخطاف البصري للفيديو' : 'Video Hook & Promise',
        purpose: isRtl
          ? 'صمم جملة الافتتاح لأول 3 ثوانٍ بما يناسب منصات الفيديو.'
          : 'Craft an attention-grabbing opening hook tailored for video viewers.',
        shouldShow: (s) =>
          s.platform === 'YouTube' || s.platform === 'TikTok' || s.platform === 'Instagram',
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الخطاف الافتتاحي (أول 5 ثوانٍ)' : 'Opening Hook (First 5 Seconds)'}
              </label>
              <textarea
                rows={3}
                value={state.videoHook}
                onChange={(e) => updateField('videoHook', e.target.value)}
                placeholder={isRtl ? 'توقف عن فعل هذا قبل تصوير الفيديو القادم...' : 'Most creators lose 60% of viewers in the first 4 seconds because...'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'هدف الفيديو' : 'Viewer Goal'}
              </label>
              <input
                type="text"
                value={state.goal}
                onChange={(e) => updateField('goal', e.target.value)}
                placeholder={isRtl ? 'زيادة الاحتفاظ بالمشاهدات / التحويل' : 'Improve retention & drive saves'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
      {
        id: 'editorial-angle',
        title: isRtl ? 'زاوية الطرح التحريري' : 'Editorial Angle & Thesis',
        purpose: isRtl
          ? 'حدد الأطروحة الأساسية أو خط القصة للمنشور أو البودكاست أو النشرة.'
          : 'Shape the core narrative thesis for newsletters, podcasts, or long-form social posts.',
        shouldShow: (s) =>
          s.platform === 'Newsletter' ||
          s.platform === 'Podcast' ||
          s.platform === 'LinkedIn' ||
          s.platform === 'X / Twitter',
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'زاوية الطرح الرئيسية' : 'Core Editorial Angle'}
              </label>
              <textarea
                rows={3}
                value={state.editorialAngle}
                onChange={(e) => updateField('editorialAngle', e.target.value)}
                placeholder={isRtl ? 'ما الفكرة غير التقليدية التي تطرحها؟' : 'Counter-intuitive takeaway or structured lesson'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'النتيجة المطلوبة' : 'Audience Outcome'}
              </label>
              <input
                type="text"
                value={state.goal}
                onChange={(e) => updateField('goal', e.target.value)}
                placeholder={isRtl ? 'بدء نقاش / اشتراك في النشرة' : 'Spark replies & newsletter signups'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
      {
        id: 'notes-tags',
        title: isRtl ? 'الوسوم وملاحظات البحث' : 'Tags & Research Notes',
        purpose: isRtl
          ? 'أضف وسوماً ومصادر أولية إن توفرت، أو تخطَّ هذه الخطوة للبدء فوراً.'
          : 'Capture quick tags and starter research notes, or skip straight to saving.',
        optional: true,
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'الوسوم (مفصولة بفاصلة)' : 'Tags (comma-separated)'}
              </label>
              <input
                type="text"
                value={state.tagsText}
                onChange={(e) => updateField('tagsText', e.target.value)}
                placeholder="growth, storytelling, workflow"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'ملاحظات بحث أولية' : 'Initial Research Notes'}
              </label>
              <textarea
                rows={3}
                value={state.researchNotes}
                onChange={(e) => updateField('researchNotes', e.target.value)}
                placeholder={isRtl ? 'أمثلة أو إحصائيات تريد التحقق منها لاحقاً...' : 'Key examples, stats, or angles to verify later...'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
    ],
    [isRtl]
  );

  const handleCompleteIdeaWizard = (s: IdeaWizardState) => {
    const today = getTodayIsoDate();
    const tags = String(s.tagsText || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const created = normalizeIdeaItem({
      id: `idea-wiz-${Date.now().toString(36)}`,
      title: String(s.title).trim(),
      topic: String(s.topic).trim(),
      targetAudience: String(s.targetAudience || '').trim() || activeProject.targetAudience,
      goal: String(s.goal || '').trim() || activeProject.objective,
      platform: s.platform,
      language: s.language,
      contentFormat: s.contentFormat,
      hook: String(s.videoHook || s.editorialAngle || '').trim(),
      coreConcept: String(s.editorialAngle || s.goal || s.topic).trim(),
      description: String(s.editorialAngle || s.researchNotes || '').trim(),
      suggestedOutline: [
        String(s.videoHook || s.editorialAngle || 'Opening Hook').trim(),
        `Core insight on ${String(s.topic).trim()}`,
        'Actionable takeaway & CTA',
      ],
      tags,
      notes: String(s.researchNotes || '').trim(),
      status: s.researchNotes.trim() ? 'developing' : 'draft',
      isSaved: true,
      linkedProjectId: activeProject.id,
      collectionId: activeView === 'collection' ? activeCollectionId : null,
      createdAt: today,
      updatedAt: today,
      isSampleData: false,
    });
    onCreateIdeas([created]);
    setOpenedIdeaId(created.id);
    setFeedbackMsg(
      isRtl
        ? `تم إنشاء الفكرة "${created.title}" عبر المعالج الذكي.`
        : `Created idea "${created.title}" via Smart Workflow Assistant.`
    );
  };

  // Sync incoming project filter from ProjectDetailView navigation
  useEffect(() => {
    if (initialProjectFilterId) {
      setProjectFilter(initialProjectFilterId);
      setActiveView('all');
      setActiveCollectionId(null);
      setOpenedIdeaId(null);
    }
  }, [initialProjectFilterId]);

  const normalizedIdeas = useMemo(() => ideas.map(normalizeIdeaItem), [ideas]);

  const openedIdea = useMemo(
    () => normalizedIdeas.find((i) => i.id === openedIdeaId) || null,
    [normalizedIdeas, openedIdeaId]
  );

  // Available unique tags derived from real ideas
  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const idea of normalizedIdeas) {
      for (const t of idea.tags || []) {
        if (t.trim()) tagSet.add(t.trim());
      }
    }
    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
  }, [normalizedIdeas]);

  // Filtered + Sorted list
  const visibleIdeas = useMemo(
    () =>
      filterAndSortIdeas(normalizedIdeas, {
        view: activeView,
        collectionId: activeCollectionId,
        search: searchQuery,
        platform: platformFilter,
        status: statusFilter,
        projectId: projectFilter,
        tag: tagFilter,
        sortBy,
      }),
    [
      normalizedIdeas,
      activeView,
      activeCollectionId,
      searchQuery,
      platformFilter,
      statusFilter,
      projectFilter,
      tagFilter,
      sortBy,
    ]
  );

  // Real derived workspace summary stats
  const workspaceStats = useMemo(() => {
    const active = normalizedIdeas.filter((i) => getIdeaStatus(i) !== 'archived');
    const saved = active.filter((i) => i.isSaved).length;
    const drafts = active.filter((i) => getIdeaStatus(i) === 'draft').length;
    const totalSources = active.reduce(
      (sum, i) => sum + (i.research?.sources.length || 0),
      0
    );
    const converted = active.filter(
      (i) => getIdeaStatus(i) === 'converted' || Boolean(i.convertedProjectId)
    ).length;
    return {
      activeCount: active.length,
      savedCount: saved,
      draftCount: drafts,
      sourcesCount: totalSources,
      convertedCount: converted,
    };
  }, [normalizedIdeas]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    platformFilter !== 'all' ||
    statusFilter !== 'all' ||
    projectFilter !== 'all' ||
    tagFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setPlatformFilter('all');
    setStatusFilter('all');
    setProjectFilter('all');
    setTagFilter('all');
    onClearInitialProjectFilter?.();
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = visibleIdeas.map((i) => i.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleIds);
    }
  };

  const confirmDeleteIdeas = () => {
    if (!pendingDeleteIds || pendingDeleteIds.length === 0) return;
    const count = pendingDeleteIds.length;
    if (openedIdeaId && pendingDeleteIds.includes(openedIdeaId)) {
      setOpenedIdeaId(null);
    }
    onDeleteIdeas(pendingDeleteIds);
    setSelectedIds((prev) => prev.filter((id) => !pendingDeleteIds.includes(id)));
    setPendingDeleteIds(null);
    setFeedbackMsg(`Deleted ${count} idea${count === 1 ? '' : 's'}.`);
  };

  const collectionMap = useMemo(
    () => new Map(collections.map((c) => [c.id, c])),
    [collections]
  );
  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const filteredProjectRecord =
    projectFilter !== 'all' && projectFilter !== 'unlinked'
      ? projectMap.get(projectFilter) || null
      : null;

  // ---------------- RENDER: IDEA DETAIL WORKSPACE ----------------
  if (openedIdea) {
    return (
      <div data-cf-ui="true" className="space-y-6">
        <WorkflowProgressBar
          projects={projects}
          activeProject={activeProject}
          onSelectProject={onSelectProject}
          onChangeStage={onChangeStage}
          onNavigateStagePage={onNavigate}
        />

        <IdeaDetailWorkspace
          idea={openedIdea}
          projects={projects}
          allIdeas={normalizedIdeas}
          plannerItems={plannerItems}
          mediaAssets={mediaAssets}
          collections={collections}
          providerStatus={providerStatus}
          defaultModel={defaultAiModel}
          defaultContextScope={defaultAiContextScope}
          onBack={() => setOpenedIdeaId(null)}
          onUpdateIdea={onUpdateIdea}
          onEditMetadataModal={(item) => {
            setEditingIdea(item);
            setManualModalOpen(true);
          }}
          onRequestDeleteIdea={(item) => setPendingDeleteIds([item.id])}
          onOpenProject={onOpenProject}
          onRecordAiUsage={onRecordAiUsage}
          onConvertToProject={(item, allowDup) => {
            onConvertIdeaToProject(item, allowDup);
          }}
          onConvertToScript={onConvertIdeaToScript}
          onConvertToPlanner={onConvertIdeaToPlanner}
          onConvertToStoryboard={onConvertIdeaToStoryboard}
          onSaveBriefToProject={onSaveBriefToProject}
        />

        {/* Manual Edit Modal */}
        <IdeaManualModal
          isOpen={manualModalOpen}
          onClose={() => {
            setManualModalOpen(false);
            setEditingIdea(null);
          }}
          initialIdea={editingIdea}
          projects={projects}
          collections={collections}
          onSave={(saved, isNew) => {
            if (isNew) onCreateIdeas([saved]);
            else onUpdateIdea(saved);
          }}
        />

        {/* Delete Confirmation Modal */}
        <ModalDialog
          isOpen={Boolean(pendingDeleteIds && pendingDeleteIds.length > 0)}
          onClose={() => setPendingDeleteIds(null)}
          title="Delete Idea?"
          subtitle="This action removes the idea along with its local research notes and evaluation."
          size="sm"
        >
          <div className="space-y-4">
            <Alert
              tone="danger"
              title="Permanent idea removal"
              description={
                <>
                  Are you sure you want to permanently delete{' '}
                  <strong className="font-semibold text-[var(--cf-text-primary)]">
                    {openedIdea.title}
                  </strong>
                  ? Any linked or previously converted projects will remain intact.
                </>
              }
            />
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
              <button
                type="button"
                onClick={() => setPendingDeleteIds(null)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteIdeas}
                className={STUDIO_TOKENS.btnDanger}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete Idea</span>
              </button>
            </div>
          </div>
        </ModalDialog>
      </div>
    );
  }

  // ---------------- RENDER: IDEA LAB MAIN WORKSPACE ----------------
  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      <WorkflowProgressBar
        projects={projects}
        activeProject={activeProject}
        onSelectProject={onSelectProject}
        onChangeStage={onChangeStage}
        onNavigateStagePage={onNavigate}
      />

      {/* Page Header & Primary Actions */}
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span>{isRtl ? 'المرحلة 01 · الأفكار والبحث' : 'Ideation & Research'}</span>
            <StatusBadge
              tone="neutral"
              showDefaultIcon={false}
              label={`${formatNumber(workspaceStats.activeCount)} ${isRtl ? 'نشطة' : 'active'}`}
            />
          </span>
        }
        title={isRtl ? 'مختبر الأفكار الإبداعية' : 'Idea Lab & Research'}
        subtitle={
          isRtl
            ? 'ولّد وطوّر أفكار المحتوى وحوّلها مباشرة إلى مشاريع ونصوص وجداول نشر.'
            : 'Generate, develop, evaluate, research, organize, and convert ideas into scripts, storyboards, plans, and full CreatorFlow projects.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setWizardOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border px-3.5 py-2 text-xs font-semibold min-h-[40px] cursor-pointer transition-colors ${CREATIVE_ACCENT_TOKENS.orange.softSurface}`}
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRtl ? 'معالج الفكرة' : 'Guided Wizard'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingIdea(null);
                setManualModalOpen(true);
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'فكرة جديدة' : 'New Idea'}</span>
            </button>

            <button
              type="button"
              onClick={() => setGeneratorOpen(true)}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'توليد بالذكاء الاصطناعي' : 'Generate with AI'}</span>
            </button>
          </>
        }
      />

      {/* Real Workspace Metrics Strip */}
      <section aria-label={isRtl ? 'ملخص مختبر الأفكار' : 'Idea Lab summary'}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setActiveView('all');
              setActiveCollectionId(null);
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'أفكار نشطة' : 'Active Ideas'}
              value={formatNumber(workspaceStats.activeCount)}
              caption={
                isRtl
                  ? `${formatNumber(workspaceStats.draftCount)} مسودة أولية`
                  : `${workspaceStats.draftCount} in draft stage`
              }
              icon={<Lightbulb className="h-4 w-4" />}
              tone="active"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveView('saved');
              setActiveCollectionId(null);
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'أفكار محفوظة' : 'Saved Concepts'}
              value={formatNumber(workspaceStats.savedCount)}
              caption={isRtl ? 'القائمة المفضلة' : 'Bookmarked shortlist'}
              icon={<Bookmark className="h-4 w-4" />}
              tone="progress"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
          <KpiTile
            label={isRtl ? 'مصادر بحثية' : 'Recorded Sources'}
            value={formatNumber(workspaceStats.sourcesCount)}
            caption={isRtl ? 'مراجع موثقة' : 'Creator-verified references'}
            icon={<BookOpen className="h-4 w-4" />}
            tone="muted"
            className="h-full"
          />
          <button
            type="button"
            onClick={() => {
              setActiveView('all');
              setStatusFilter('converted');
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'تم تحويلها لمشاريع' : 'Converted to Projects'}
              value={formatNumber(workspaceStats.convertedCount)}
              caption={isRtl ? 'دخلت حيز الإنتاج' : 'Promoted into production'}
              icon={<FolderKanban className="h-4 w-4" />}
              tone="nominal"
              className="h-full hover:border-[var(--cf-border-strong)]"
            />
          </button>
        </div>
      </section>

      {feedbackMsg && (
        <MilestoneBanner
          title="Idea Lab Updated"
          message={feedbackMsg}
          onDismiss={() => setFeedbackMsg(null)}
        />
      )}

      {filteredProjectRecord && (
        <div className="rounded-[12px] border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cf-info-text)]">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Filtered to ideas linked with project:{' '}
              <strong className="font-semibold text-[var(--cf-text-primary)]">
                {filteredProjectRecord.title}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenProject(filteredProjectRecord.id)}
              className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
            >
              <span>Open Project</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setProjectFilter('all');
                onClearInitialProjectFilter?.();
              }}
              className="text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer"
            >
              Clear filter
            </button>
          </div>
        </div>
      )}

      {/* Workspace Views & Collections Bar */}
      <IdeaCollectionsBar
        ideas={normalizedIdeas}
        collections={collections}
        activeView={activeView}
        activeCollectionId={activeCollectionId}
        onSelectView={(view, colId) => {
          setActiveView(view);
          setActiveCollectionId(colId ?? null);
          setSelectedIds([]);
        }}
        onCreateCollection={(col) => {
          onCreateCollection(col);
          setFeedbackMsg(`Created collection "${col.name}".`);
        }}
        onUpdateCollection={(col) => {
          onUpdateCollection(col);
          setFeedbackMsg(`Updated collection "${col.name}".`);
        }}
        onDeleteCollection={(colId) => {
          onDeleteCollection(colId);
          setFeedbackMsg('Collection deleted — all ideas inside were safely preserved.');
        }}
      />

      {/* Search, Filters, Sort & View Toggle */}
      <div className="rounded-[14px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3 shadow-[var(--cf-shadow-xs)]">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="h-4 w-4 text-[var(--cf-text-muted)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search ideas"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, topics, hooks, tags, or research notes..."
              className={`${STUDIO_TOKENS.inputField} ps-10`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Sort ideas"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as IdeaSortOption)}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="updated">Sort: Recently Updated</option>
              <option value="newest">Sort: Newest</option>
              <option value="score">Sort: Highest Evaluation</option>
              <option value="status">Sort: Workflow Readiness</option>
              <option value="title">Sort: Title A–Z</option>
            </select>

            <div
              className="inline-flex rounded-[10px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-0.5"
              role="group"
              aria-label="Idea layout view"
            >
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                aria-pressed={layoutMode === 'grid'}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-[var(--cf-primary)] text-white'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
                aria-label="Grid view"
                title="Grid view"
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                aria-pressed={layoutMode === 'list'}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'list'
                    ? 'bg-[var(--cf-primary)] text-white'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
                aria-label="List view"
                title="List view"
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by platform"
            value={platformFilter}
            onChange={(e) =>
              setPlatformFilter(e.target.value as ContentPlatform | 'all')
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="all">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as IdeaStatus | 'all')
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => {
              setProjectFilter(e.target.value);
              if (e.target.value === 'all') onClearInitialProjectFilter?.();
            }}
            className={STUDIO_TOKENS.selectField}
          >
            <option value="all">All Projects</option>
            <option value="unlinked">Unlinked Ideas</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          {availableTags.length > 0 && (
            <select
              aria-label="Filter by tag"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="all">All Tags</option>
              {availableTags.map((t) => (
                <option key={t} value={t}>
                  #{t}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Sub-row: Result count, Select All, Reset Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-muted)]">
          <div className="flex items-center gap-3">
            <span>
              Showing{' '}
              <strong className="text-[var(--cf-text-primary)] font-mono tabular-nums">
                {visibleIdeas.length}
              </strong>{' '}
              idea{visibleIdeas.length === 1 ? '' : 's'}
            </span>
            {visibleIdeas.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAllVisible}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--cf-primary-text)] hover:underline cursor-pointer"
              >
                {selectedIds.length === visibleIdeas.length && visibleIdeas.length > 0 ? (
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {selectedIds.length === visibleIdeas.length && visibleIdeas.length > 0
                    ? 'Deselect all'
                    : 'Select all visible'}
                </span>
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 font-medium text-[var(--cf-primary-text)] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Select Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <div className="rounded-[14px] border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[var(--cf-primary-text)]">
            <span className="font-mono tabular-nums">{selectedIds.length}</span> idea
            {selectedIds.length === 1 ? '' : 's'} selected
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Bulk move to collection"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value === '') return;
                const targetCol = e.target.value === '__none__' ? null : e.target.value;
                onBulkUpdateIdeas(selectedIds, { collectionId: targetCol });
                setFeedbackMsg(
                  `Moved ${selectedIds.length} idea(s) to ${
                    targetCol ? collectionMap.get(targetCol)?.name || 'collection' : 'Unassigned'
                  }.`
                );
                setSelectedIds([]);
                e.target.value = '';
              }}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="">Move to Collection...</option>
              <option value="__none__">Unassigned</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Bulk change status"
              defaultValue=""
              onChange={(e) => {
                if (!e.target.value) return;
                const nextStatus = e.target.value as IdeaStatus;
                onBulkUpdateIdeas(selectedIds, { status: nextStatus });
                setFeedbackMsg(
                  `Updated ${selectedIds.length} idea(s) to ${IDEA_STATUS_META[nextStatus].label}.`
                );
                setSelectedIds([]);
                e.target.value = '';
              }}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="">Set Status...</option>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                onBulkUpdateIdeas(selectedIds, { isSaved: true });
                setFeedbackMsg(`Bookmarked ${selectedIds.length} idea(s).`);
                setSelectedIds([]);
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onBulkUpdateIdeas(selectedIds, { status: 'archived' });
                setFeedbackMsg(`Archived ${selectedIds.length} idea(s).`);
                setSelectedIds([]);
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Archive</span>
            </button>

            <button
              type="button"
              onClick={() => setPendingDeleteIds([...selectedIds])}
              className={STUDIO_TOKENS.btnDanger}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] px-2 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Empty States OR Idea Cards */}
      {visibleIdeas.length === 0 ? (
        <EmptyState
          icon={<Lightbulb className="h-5 w-5" />}
          title={
            hasActiveFilters
              ? 'No ideas match your current filters'
              : activeView === 'collection'
              ? 'This collection has no ideas yet'
              : activeView === 'archived'
              ? 'No archived ideas'
              : 'Your Idea Lab is ready'
          }
          description={
            hasActiveFilters
              ? 'Try broadening your search terms or clearing active platform, status, tag, or project filters.'
              : 'Generate structured ideas with CreatorFlow AI or capture your own concept manually to start developing hooks, research, and projects.'
          }
          actionLabel={
            hasActiveFilters ? 'Reset Filters' : 'Generate Ideas with AI'
          }
          onAction={
            hasActiveFilters ? resetFilters : () => setGeneratorOpen(true)
          }
          secondaryActionLabel={
            hasActiveFilters ? undefined : 'Create Idea Manually'
          }
          onSecondaryAction={
            hasActiveFilters
              ? undefined
              : () => {
                  setEditingIdea(null);
                  setManualModalOpen(true);
                }
          }
        />
      ) : (
        <div
          className={
            layoutMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
              : 'space-y-3'
          }
        >
          {visibleIdeas.map((idea) => {
            const isSelected = selectedIds.includes(idea.id);
            const isArabic = idea.language === 'Arabic';
            const status = getIdeaStatus(idea);
            const statusMeta = IDEA_STATUS_META[status];
            const col = idea.collectionId ? collectionMap.get(idea.collectionId) : null;
            const colPalette = col
              ? COLLECTION_COLOR_CLASSES[col.color] || COLLECTION_COLOR_CLASSES.cyan
              : null;
            const convertedProj = idea.convertedProjectId
              ? projectMap.get(idea.convertedProjectId) || null
              : null;
            const linkedProj =
              projectMap.get(idea.linkedProjectId || idea.convertedProjectId || '') ||
              null;
            const sourcesCount = idea.research?.sources.length || 0;
            const claimsCount = idea.research?.claims.length || 0;

            return (
              <article
                key={idea.id}
                dir={isArabic ? 'rtl' : 'ltr'}
                className={`rounded-[14px] border p-5 transition-all flex flex-col justify-between gap-4 shadow-[var(--cf-shadow-xs)] ${
                  isSelected
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]/50 ring-1 ring-[var(--cf-primary-border)]/40'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] hover:border-[var(--cf-border-strong)]'
                }`}
              >
                <div className="space-y-3 min-w-0">
                  {/* Top Meta Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSelectId(idea.id)}
                        className="text-[var(--cf-text-muted)] hover:text-[var(--cf-primary-text)] cursor-pointer me-0.5"
                        aria-label={`Select idea ${idea.title}`}
                      >
                        {isSelected ? (
                          <CheckSquare className="h-4 w-4 text-[var(--cf-primary-text)]" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>

                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>

                      <MetadataRow
                        highlightFirst
                        items={[idea.platform, idea.contentFormat]}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleSaveIdea(idea.id)}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                        idea.isSaved
                          ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                      }`}
                      aria-label={idea.isSaved ? 'Unsave idea' : 'Save idea'}
                      title={idea.isSaved ? 'Saved' : 'Save idea'}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${idea.isSaved ? 'fill-current' : ''}`}
                      />
                    </button>
                  </div>

                  {/* Title & Concept/Hook */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setOpenedIdeaId(idea.id)}
                      className="text-start text-base font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] transition-colors leading-snug line-clamp-2 cursor-pointer"
                    >
                      {idea.title}
                    </button>

                    {idea.coreConcept && (
                      <p className="text-xs text-[var(--cf-text-secondary)] line-clamp-2 leading-relaxed">
                        {idea.coreConcept}
                      </p>
                    )}

                    {idea.hook && (
                      <p className="rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-secondary)] line-clamp-2 italic leading-relaxed">
                        &ldquo;{idea.hook}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Collection, Linked Project, Eval & Research Metadata */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {col && colPalette && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-0.5 text-[var(--cf-text-secondary)]">
                        <span className={`h-1.5 w-1.5 rounded-full ${colPalette.dot}`} />
                        <span className="truncate max-w-[120px]">{col.name}</span>
                      </span>
                    )}

                    {linkedProj && (
                      <button
                        type="button"
                        onClick={() => onOpenProject(linkedProj.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] hover:opacity-90 px-2 py-0.5 text-[var(--cf-primary-text)] font-medium cursor-pointer transition-opacity"
                        title={`Open linked project: ${linkedProj.title}`}
                      >
                        <FolderKanban className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate max-w-[130px]">{linkedProj.title}</span>
                      </button>
                    )}

                    {idea.evaluation && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-2 py-0.5 font-mono tabular-nums text-[var(--cf-info-text)]">
                        <Scale className="h-3 w-3" aria-hidden="true" />
                        <span>{idea.evaluation.overallScore.toFixed(1)}/5</span>
                      </span>
                    )}

                    {(sourcesCount > 0 || claimsCount > 0) && (
                      <span className="inline-flex items-center gap-1 text-[var(--cf-text-muted)] font-mono tabular-nums">
                        <BookOpen className="h-3 w-3 text-[var(--cf-primary-text)]" aria-hidden="true" />
                        <span>
                          {sourcesCount} src{claimsCount > 0 ? ` · ${claimsCount} clm` : ''}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Tags (lightweight monospace tokens) */}
                  {(idea.tags || []).length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[var(--cf-text-muted)]">
                      {idea.tags!.slice(0, 4).map((tag) => (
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
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setOpenedIdeaId(idea.id)}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-white border border-[var(--cf-primary-border)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-primary-text)] transition-colors cursor-pointer min-h-[34px]"
                  >
                    <span>Develop &amp; Research</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      aria-hidden="true"
                    />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIdea(idea);
                        setManualModalOpen(true);
                      }}
                      className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] transition-colors cursor-pointer"
                      aria-label={`Edit ${idea.title}`}
                      title="Edit idea"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {convertedProj ? (
                      <button
                        type="button"
                        onClick={() => onOpenProject(convertedProj.id)}
                        className="p-2 rounded-lg text-[var(--cf-success-text)] hover:bg-[var(--cf-success-soft)] transition-colors cursor-pointer"
                        aria-label={`Open linked project for ${idea.title}`}
                        title={`Open Linked Project: ${convertedProj.title}`}
                      >
                        <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onConvertIdeaToProject(idea, false);
                          setFeedbackMsg(`Converted "${idea.title}" into a Project.`);
                        }}
                        className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-primary-text)] hover:bg-[var(--cf-primary-soft)] transition-colors cursor-pointer"
                        aria-label={`Convert ${idea.title} to project`}
                        title="Convert to Project"
                      >
                        <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPendingDeleteIds([idea.id])}
                      className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] transition-colors cursor-pointer"
                      aria-label={`Delete ${idea.title}`}
                      title="Delete idea"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* AI Idea Generator Modal */}
      <IdeaGeneratorModal
        isOpen={generatorOpen}
        onClose={() => setGeneratorOpen(false)}
        projects={projects}
        activeProject={activeProject}
        ideas={normalizedIdeas}
        plannerItems={plannerItems}
        mediaAssets={mediaAssets}
        collections={collections}
        providerStatus={providerStatus}
        defaultModel={defaultAiModel}
        defaultTone={defaultAiTone}
        defaultContextScope={defaultAiContextScope}
        onSaveGeneratedIdeas={(newIdeas, openFirst) => {
          onCreateIdeas(newIdeas);
          setFeedbackMsg(
            `Saved ${newIdeas.length} AI-generated idea${newIdeas.length === 1 ? '' : 's'} to Idea Lab.`
          );
          if (openFirst && newIdeas[0]) {
            setGeneratorOpen(false);
            setOpenedIdeaId(newIdeas[0].id);
          }
        }}
        onRecordAiUsage={onRecordAiUsage}
      />

      {/* Manual Create / Edit Idea Modal */}
      <IdeaManualModal
        isOpen={manualModalOpen}
        onClose={() => {
          setManualModalOpen(false);
          setEditingIdea(null);
        }}
        initialIdea={editingIdea}
        projects={projects}
        collections={collections}
        defaultCollectionId={activeView === 'collection' ? activeCollectionId : null}
        defaultProjectId={
          projectFilter !== 'all' && projectFilter !== 'unlinked' ? projectFilter : null
        }
        onSave={(saved, isNew) => {
          if (isNew) {
            onCreateIdeas([saved]);
            setFeedbackMsg(`Created idea "${saved.title}".`);
          } else {
            onUpdateIdea(saved);
            setFeedbackMsg(`Updated idea "${saved.title}".`);
          }
        }}
      />

      {/* Delete Idea(s) Confirmation Modal */}
      <ModalDialog
        isOpen={Boolean(pendingDeleteIds && pendingDeleteIds.length > 0)}
        onClose={() => setPendingDeleteIds(null)}
        title={
          pendingDeleteIds && pendingDeleteIds.length > 1
            ? `Delete ${pendingDeleteIds.length} Ideas?`
            : 'Delete Idea?'
        }
        subtitle="Confirm before permanently removing selected idea records."
        size="sm"
      >
        <div className="space-y-4">
          <Alert
            tone="danger"
            title="Projects remain intact"
            description={
              <>
                This will remove{' '}
                <strong className="font-semibold text-[var(--cf-text-primary)]">
                  {pendingDeleteIds?.length === 1
                    ? normalizedIdeas.find((i) => i.id === pendingDeleteIds[0])?.title || 'this idea'
                    : `${pendingDeleteIds?.length || 0} selected ideas`}
                </strong>{' '}
                along with associated local notes and evaluations. Any previously created Projects
                will remain untouched.
              </>
            }
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => setPendingDeleteIds(null)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteIdeas}
              className={STUDIO_TOKENS.btnDanger}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </ModalDialog>

      <SmartWorkflowAssistant
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        wizardId="idea-lab"
        accent="orange"
        title={isRtl ? 'معالج صياغة الفكرة الذكي' : 'Guided Idea Capture Wizard'}
        subtitle={
          isRtl
            ? 'خطوات متسلسلة لتحويل أي خاطرة إلى مفهوم متكامل مرتبط بمشروعك.'
            : 'Structured step-by-step capture tailored to your target platform and active project.'
        }
        activeProject={activeProject}
        initialState={ideaWizardInitialState}
        steps={ideaWizardSteps}
        completeLabel={isRtl ? 'إنشاء وفتح الفكرة' : 'Create & Open Idea'}
        onComplete={handleCompleteIdeaWizard}
      />
    </div>
  );
};
