import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Calendar as CalendarIcon,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clapperboard,
  Eye,
  FileText,
  FolderOpen,
  History,
  Info,
  Layers,
  LayoutGrid,
  List,
  Palette,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import type { AiProviderStatus } from '../types/ai';
import type {
  ContentFormat,
  DesignProject,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  PublishingHistoryRecord,
  PublishingPlatformId,
  ReviewChecklistTemplate,
  ReviewContentItem,
  ReviewWorkflowStatus,
  StudioScript,
  VideoProject,
  WorkflowStage,
} from '../types/creatorflow';
import type { ExtendedMediaAsset } from '../services/appwriteDatabaseService';
import { WorkflowProgressBar } from '../components/ui/WorkflowProgressBar';
import { MilestoneBanner } from '../components/ui/StateViews';
import { useI18n } from '../i18n';
import { ContentPreviewFrame } from '../components/review-publish/ContentPreviewFrame';
import { ReviewChecklistPanel } from '../components/review-publish/ReviewChecklistPanel';
import { ReviewAiAssistantPanel } from '../components/review-publish/ReviewAiAssistantPanel';
import { CaptionHashtagStudioPanel } from '../components/review-publish/CaptionHashtagStudioPanel';
import { PlatformPackagingPanel } from '../components/review-publish/PlatformPackagingPanel';
import { ApprovalAndActivityPanel } from '../components/review-publish/ApprovalAndActivityPanel';
import { ManualPublishHandoffPanel } from '../components/review-publish/ManualPublishHandoffPanel';
import { PublishingHistoryPanel } from '../components/review-publish/PublishingHistoryPanel';
import { PublishingScheduleCalendar } from '../components/review-publish/PublishingScheduleCalendar';
import {
  getChecklistProgress,
  PUBLISHING_PLATFORM_SPECS,
  PUBLISHING_PLATFORMS,
  runDeterministicQualityInspection,
} from '../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../styles/designTokens';

export type PublishCenterMainTab =
  | 'review-center'
  | 'review-workspace'
  | 'publish-center'
  | 'history';

type ReviewWorkspaceSubTab =
  | 'overview'
  | 'inspection'
  | 'checklist'
  | 'ai-review'
  | 'captions'
  | 'packaging'
  | 'approval';

type QueueBucket =
  | 'all'
  | 'awaiting'
  | 'recently-reviewed'
  | 'approved'
  | 'changes-requested'
  | 'ready'
  | 'published';

interface PublishCenterPageProps {
  projects: Project[];
  activeProject: Project;
  scripts?: StudioScript[];
  videoProjects?: VideoProject[];
  designs?: DesignProject[];
  plannerItems?: PlannerItem[];
  mediaAssets?: ExtendedMediaAsset[];
  reviewItems: ReviewContentItem[];
  checklistTemplates: ReviewChecklistTemplate[];
  publishingHistory: PublishingHistoryRecord[];
  aiStatus?: AiProviderStatus | null;
  initialMainTab?: PublishCenterMainTab;
  onCreateReviewItemFromProject: (projectId: string) => void;
  onUpdateReviewItem: (updated: ReviewContentItem) => void;
  onDeleteReviewItem: (reviewItemId: string) => void;
  onSaveChecklistTemplate: (template: ReviewChecklistTemplate) => void;
  onSyncScheduleToPlanner?: (item: ReviewContentItem, date: string, time: string) => void;
  onGetCloudViewUrl?: (asset: MediaAsset) => Promise<string | null>;
  onSelectProject: (projectId: string) => void;
  onChangeStage: (stage: WorkflowStage) => void;
  onNavigate: (page: PageId) => void;
}

const CONTENT_FORMAT_FILTERS: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

const STATUS_BADGE: Record<ReviewWorkflowStatus, string> = {
  Draft:
    'border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)]',
  'In Review':
    'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-info-text)]',
  'Changes Requested':
    'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)]',
  Approved:
    'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]',
  'Ready to Publish':
    'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)]',
  Published:
    'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] font-semibold',
};

export const PublishCenterPage: React.FC<PublishCenterPageProps> = ({
  projects,
  activeProject,
  scripts = [],
  videoProjects = [],
  designs = [],
  plannerItems = [],
  mediaAssets = [],
  reviewItems,
  checklistTemplates,
  publishingHistory,
  aiStatus = null,
  initialMainTab = 'review-center',
  onCreateReviewItemFromProject,
  onUpdateReviewItem,
  onDeleteReviewItem,
  onSaveChecklistTemplate,
  onSyncScheduleToPlanner,
  onGetCloudViewUrl,
  onSelectProject,
  onChangeStage,
  onNavigate,
}) => {
  const { isRtl, formatNumber } = useI18n();
  const [mainTab, setMainTab] = useState<PublishCenterMainTab>(initialMainTab);
  const [workspaceSubTab, setWorkspaceSubTab] = useState<ReviewWorkspaceSubTab>('overview');
  const [selectedReviewId, setSelectedReviewId] = useState<string>(() => {
    const matchActive = reviewItems.find((ri) => ri.projectId === activeProject.id);
    return matchActive?.id || reviewItems[0]?.id || '';
  });

  // Queue filter state
  const [queueBucket, setQueueBucket] = useState<QueueBucket>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<ContentFormat | 'all'>('all');
  const [platformFilter, setPlatformFilter] = useState<PublishingPlatformId | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'scheduled' | 'unscheduled'>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'planned' | 'progress' | 'title'>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'calendar'>('grid');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [addProjectId, setAddProjectId] = useState<string>('');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  useEffect(() => {
    setMainTab(initialMainTab);
  }, [initialMainTab]);

  useEffect(() => {
    if (selectedReviewId && reviewItems.some((ri) => ri.id === selectedReviewId)) {
      return;
    }
    const forActive = reviewItems.find((ri) => ri.projectId === activeProject.id);
    setSelectedReviewId(forActive?.id || reviewItems[0]?.id || '');
  }, [reviewItems, activeProject.id, selectedReviewId]);

  const selectedItem =
    reviewItems.find((ri) => ri.id === selectedReviewId) || reviewItems[0] || null;

  const selectedProject = selectedItem
    ? projects.find((p) => p.id === selectedItem.projectId) || activeProject
    : activeProject;

  const linkedScript = selectedItem
    ? scripts.find((s) => s.id === selectedItem.scriptId) ||
      scripts.find((s) => s.projectId === selectedItem.projectId)
    : undefined;

  const linkedVideoProject = selectedItem
    ? videoProjects.find((v) => v.id === selectedItem.videoProjectId) ||
      videoProjects.find((v) => v.projectId === selectedItem.projectId)
    : undefined;

  const activePkgDesignId = selectedItem
    ? selectedItem.packages[selectedItem.activePackagePlatform || selectedItem.targetPlatform]
        ?.designId ?? selectedItem.designId
    : null;

  const linkedDesign = selectedItem
    ? designs.find((d) => d.id === activePkgDesignId) ||
      designs.find((d) => d.projectId === selectedItem.projectId)
    : undefined;

  const inspectionReport = useMemo(() => {
    if (!selectedItem) return null;
    return runDeterministicQualityInspection({
      item: selectedItem,
      project: selectedProject,
      script: linkedScript,
      videoProject: linkedVideoProject,
      design: linkedDesign,
      mediaAssets,
    });
  }, [selectedItem, selectedProject, linkedScript, linkedVideoProject, linkedDesign, mediaAssets]);

  const queueCounts = useMemo(
    () => ({
      all: reviewItems.length,
      awaiting: reviewItems.filter((i) => i.status === 'Draft' || i.status === 'In Review').length,
      recentlyReviewed: reviewItems.filter((i) => Boolean(i.reviewedAt)).length,
      approved: reviewItems.filter((i) => i.status === 'Approved').length,
      changesRequested: reviewItems.filter((i) => i.status === 'Changes Requested').length,
      ready: reviewItems.filter((i) => i.status === 'Ready to Publish').length,
      published: reviewItems.filter((i) => i.status === 'Published').length,
      scheduled: reviewItems.filter((i) => Boolean(i.plannedPublishDate)).length,
      attention: reviewItems.filter(
        (i) => i.status === 'Changes Requested' || !getChecklistProgress(i.checklist).allRequiredComplete
      ).length,
    }),
    [reviewItems]
  );

  const filteredQueue = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...reviewItems]
      .filter((item) => {
        if (queueBucket === 'awaiting' && item.status !== 'Draft' && item.status !== 'In Review') {
          return false;
        }
        if (queueBucket === 'recently-reviewed' && !item.reviewedAt) return false;
        if (queueBucket === 'approved' && item.status !== 'Approved') return false;
        if (queueBucket === 'changes-requested' && item.status !== 'Changes Requested') {
          return false;
        }
        if (queueBucket === 'ready' && item.status !== 'Ready to Publish') return false;
        if (queueBucket === 'published' && item.status !== 'Published') return false;

        if (projectFilter !== 'all' && item.projectId !== projectFilter) return false;
        if (formatFilter !== 'all' && item.contentFormat !== formatFilter) return false;
        if (platformFilter !== 'all' && item.targetPlatform !== platformFilter) return false;
        if (dateFilter === 'scheduled' && !item.plannedPublishDate) return false;
        if (dateFilter === 'unscheduled' && Boolean(item.plannedPublishDate)) return false;

        if (!q) return true;
        const proj = projects.find((p) => p.id === item.projectId);
        return (
          item.title.toLowerCase().includes(q) ||
          (proj?.title || '').toLowerCase().includes(q) ||
          item.targetPlatform.toLowerCase().includes(q) ||
          item.contentFormat.toLowerCase().includes(q) ||
          item.status.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'progress') {
          return (
            getChecklistProgress(b.checklist).percent - getChecklistProgress(a.checklist).percent
          );
        }
        if (sortBy === 'planned') {
          return (a.plannedPublishDate || '9999-99-99').localeCompare(
            b.plannedPublishDate || '9999-99-99'
          );
        }
        return (
          (new Date(b.updatedAt).getTime() || 0) - (new Date(a.updatedAt).getTime() || 0)
        );
      });
  }, [
    reviewItems,
    queueBucket,
    projectFilter,
    formatFilter,
    platformFilter,
    dateFilter,
    searchQuery,
    sortBy,
    projects,
  ]);

  const handleOpenItemWorkspace = (
    reviewItemId: string,
    targetMain: PublishCenterMainTab = 'review-workspace'
  ) => {
    const found = reviewItems.find((ri) => ri.id === reviewItemId);
    setSelectedReviewId(reviewItemId);
    if (found) {
      onSelectProject(found.projectId);
    }
    setMainTab(targetMain);
  };

  const handleAddProjectToReview = () => {
    const pid = addProjectId || activeProject.id;
    if (!pid) return;
    onCreateReviewItemFromProject(pid);
    const proj = projects.find((p) => p.id === pid);
    setBannerMsg(`Added "${proj?.title || 'Project'}" to Review Center.`);
    setAddProjectId('');
  };

  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      <WorkflowProgressBar
        projects={projects}
        activeProject={activeProject}
        plannerItems={plannerItems}
        mediaAssets={mediaAssets}
        onSelectProject={onSelectProject}
        onChangeStage={onChangeStage}
        onNavigateStagePage={onNavigate}
      />

      {/* Page Header & Top-Level Workspace Switcher */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className={STUDIO_TOKENS.eyebrow}>
            {isRtl
              ? 'المرحلة ٦ (المراجعة والتحقق) · المرحلة ٧ (حزمة النشر اليدوي)'
              : 'Stage 6 Review Checklist · Stage 7 Manual Publish Handoff'}
          </div>
          <h1 className={STUDIO_TOKENS.pageTitle}>
            {isRtl ? 'مركز المراجعة والنشر اليدوي' : 'Review Center & Publishing Workspace'}
          </h1>
          <p className={STUDIO_TOKENS.pageSubtitle}>
            {isRtl
              ? 'افحص جودة المحتوى وأكمل قوائم التحقق (المرحلة ٦)، ثم جهّز النصوص والوسوم وحزمة النشر اليدوي لكل منصة (المرحلة ٧).'
              : 'Stage 6: inspect content quality and finish checklists. Stage 7: tailor captions for 8 platforms, approve releases, and export manual publishing packages.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('media-library')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <FolderOpen className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
            <span>{isRtl ? 'مكتبة الوسائط' : 'Media Library'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <BarChart3 className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
            <span>{isRtl ? 'مختبر التحليلات' : 'Analytics Lab'}</span>
          </button>
        </div>
      </header>

      {/* Publishing Dashboard KPI Strip (Real Workspace Counts Only) */}
      <section aria-label={isRtl ? 'ملخص النشر والمراجعة' : 'Publishing overview metrics'} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <div className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'في قائمة المراجعة' : 'Total Queued'}
          </div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
            {formatNumber(queueCounts.all)}
          </div>
          <div className="text-[10px] text-[var(--cf-text-muted)] mt-0.5 tabular-nums">
            {isRtl ? `${formatNumber(queueCounts.awaiting)} بانتظار المراجعة` : `${queueCounts.awaiting} awaiting review`}
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <div className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'بموعد مستهدف' : 'Target Dated'}
          </div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--cf-info-text)]">
            {formatNumber(queueCounts.scheduled)}
          </div>
          <div className="text-[10px] text-[var(--cf-text-muted)] mt-0.5">
            {isRtl ? 'مواعيد في مساحة العمل' : 'Workspace target dates'}
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <div className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'جاهز للنشر' : 'Ready to Publish'}
          </div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--cf-success-text)]">
            {formatNumber(queueCounts.ready)}
          </div>
          <div className="text-[10px] text-[var(--cf-text-muted)] mt-0.5 tabular-nums">
            {isRtl ? `${formatNumber(queueCounts.approved)} معتمد` : `${queueCounts.approved} approved`}
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5`}>
          <div className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'تم نشره يدوياً' : 'Logged Published'}
          </div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-[var(--cf-primary-text)]">
            {formatNumber(queueCounts.published)}
          </div>
          <div className="text-[10px] text-[var(--cf-text-muted)] mt-0.5 tabular-nums">
            {isRtl
              ? `${formatNumber(publishingHistory.length)} سجل نشر`
              : `${publishingHistory.length} ledger record${publishingHistory.length === 1 ? '' : 's'}`}
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 col-span-2 sm:col-span-1`}>
          <div className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'يتطلب انتباهاً' : 'Attention Needed'}
          </div>
          <div
            className={`mt-1 text-xl font-semibold font-mono tabular-nums ${
              queueCounts.attention > 0
                ? 'text-[var(--cf-warning-text)]'
                : 'text-[var(--cf-success-text)]'
            }`}
          >
            {formatNumber(queueCounts.attention)}
          </div>
          <div className="text-[10px] text-[var(--cf-text-muted)] mt-0.5 tabular-nums">
            {isRtl
              ? `${formatNumber(queueCounts.changesRequested)} يتطلب تعديلات`
              : `${queueCounts.changesRequested} changes requested`}
          </div>
        </div>
      </section>

      {/* 4 Main Workspace Tabs */}
      <div
        role="tablist"
        aria-label={isRtl ? 'أقسام المراجعة والنشر' : 'Review and Publishing workspace sections'}
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-1.5"
      >
        {(
          [
            {
              id: 'review-center' as const,
              label: isRtl ? '٦. قائمة المراجعة' : 'Review Center',
              icon: ClipboardCheck,
              badge: reviewItems.length,
            },
            {
              id: 'review-workspace' as const,
              label: isRtl ? 'فحص الجودة والقائمة' : 'Review Workspace',
              icon: Eye,
            },
            {
              id: 'publish-center' as const,
              label: isRtl ? '٧. حزمة النشر اليدوي' : 'Publish Center',
              icon: Send,
              badge: queueCounts.ready,
            },
            {
              id: 'history' as const,
              label: isRtl ? 'سجل النشر' : 'Publishing History',
              icon: History,
              badge: publishingHistory.length,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = mainTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setMainTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 min-h-[40px] text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                  : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {'badge' in tab && typeof tab.badge === 'number' && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                    active
                      ? 'bg-white/20 text-[var(--cf-primary-foreground)]'
                      : 'bg-[var(--cf-bg-surface)] text-[var(--cf-text-muted)] border border-[var(--cf-border-subtle)]'
                  }`}
                >
                  {formatNumber(tab.badge)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {bannerMsg && (
        <MilestoneBanner
          title={isRtl ? 'تم تحديث المراجعة والنشر' : 'Review & Publish Updated'}
          message={bannerMsg}
          onDismiss={() => setBannerMsg(null)}
        />
      )}

      {/* =================================================================== */}
      {/* TAB 1: REVIEW CENTER QUEUE & SCHEDULE CALENDAR                      */}
      {/* =================================================================== */}
      {mainTab === 'review-center' && (
        <div className="space-y-5">
          {/* Status Queue Tabs + Add Project to Review */}
          <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all' as const, label: isRtl ? 'الكل' : 'All Content', count: queueCounts.all },
                    { id: 'awaiting' as const, label: isRtl ? 'بانتظار المراجعة' : 'Awaiting Review', count: queueCounts.awaiting },
                    {
                      id: 'recently-reviewed' as const,
                      label: isRtl ? 'تمت مراجعتها حديثاً' : 'Recently Reviewed',
                      count: queueCounts.recentlyReviewed,
                    },
                    { id: 'approved' as const, label: isRtl ? 'معتمد' : 'Approved', count: queueCounts.approved },
                    {
                      id: 'changes-requested' as const,
                      label: isRtl ? 'تعديلات مطلوبة' : 'Changes Requested',
                      count: queueCounts.changesRequested,
                    },
                    { id: 'ready' as const, label: isRtl ? 'جاهز للنشر' : 'Ready to Publish', count: queueCounts.ready },
                    { id: 'published' as const, label: isRtl ? 'منشور' : 'Published', count: queueCounts.published },
                  ] as const
                ).map((bucket) => (
                  <button
                    key={bucket.id}
                    type="button"
                    onClick={() => setQueueBucket(bucket.id)}
                    className={`inline-flex items-center rounded-lg border px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors cursor-pointer ${
                      queueBucket === bucket.id
                        ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <span>{bucket.label}</span>
                    <span className="ms-1.5 font-mono text-[10px] opacity-80 tabular-nums">
                      ({formatNumber(bucket.count)})
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0 shrink-0">
                <select
                  aria-label={isRtl ? 'اختر مشروعاً لإضافته إلى المراجعة' : 'Select project to add to Review Center'}
                  value={addProjectId}
                  onChange={(e) => setAddProjectId(e.target.value)}
                  className={`${STUDIO_TOKENS.selectField} w-full sm:w-auto max-w-full min-w-0`}
                >
                  <option value="">{isRtl ? 'إضافة مشروع للمراجعة…' : 'Add project to review…'}</option>
                  {projects
                    .filter((p) => !p.isArchived)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.primaryPlatform})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddProjectToReview}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isRtl ? 'إضافة للمراجعة' : 'Add to Review'}</span>
                </button>
              </div>
            </div>

            {/* Search, Filters, Sort, and Grid/List/Calendar Toggle */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--cf-border-subtle)]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isRtl ? 'ابحث في المحتوى أو المشروع...' : 'Search content or project...'}
                  className="w-full rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] ps-8 pe-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary-border)] focus:outline-none min-h-[38px]"
                />
              </div>

              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                aria-label={isRtl ? 'تصفية حسب المشروع' : 'Filter by project'}
                className={STUDIO_TOKENS.selectField}
              >
                <option value="all">{isRtl ? 'كل المشاريع' : 'All Projects'}</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>

              <select
                value={formatFilter}
                onChange={(e) => setFormatFilter(e.target.value as ContentFormat | 'all')}
                aria-label={isRtl ? 'تصفية حسب النمط' : 'Filter by content format'}
                className={STUDIO_TOKENS.selectField}
              >
                <option value="all">{isRtl ? 'كل الأنماط' : 'All Formats'}</option>
                {CONTENT_FORMAT_FILTERS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <select
                value={platformFilter}
                onChange={(e) =>
                  setPlatformFilter(e.target.value as PublishingPlatformId | 'all')
                }
                aria-label="Filter by platform"
                className={STUDIO_TOKENS.selectField}
              >
                <option value="all">All Platforms</option>
                {PUBLISHING_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                value={dateFilter}
                onChange={(e) =>
                  setDateFilter(e.target.value as 'all' | 'scheduled' | 'unscheduled')
                }
                aria-label="Filter by schedule date"
                className={STUDIO_TOKENS.selectField}
              >
                <option value="all">Any Date</option>
                <option value="scheduled">Dated</option>
                <option value="unscheduled">Undated</option>
              </select>

              <div className="flex items-center gap-1.5 ms-auto">
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'updated' | 'planned' | 'progress' | 'title')
                  }
                  aria-label="Sort review items"
                  className={STUDIO_TOKENS.selectField}
                >
                  <option value="updated">Sort: Updated</option>
                  <option value="planned">Sort: Target Date</option>
                  <option value="progress">Sort: Progress</option>
                  <option value="title">Sort: Title</option>
                </select>

                <div
                  role="group"
                  aria-label="Queue layout mode"
                  className="inline-flex items-center rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] p-0.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    title="Grid view"
                    className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg p-1.5 cursor-pointer transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    title="List view"
                    className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg p-1.5 cursor-pointer transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('calendar')}
                    aria-label="Schedule calendar view"
                    title="Schedule calendar view"
                    className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg p-1.5 cursor-pointer transition-colors ${
                      viewMode === 'calendar'
                        ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Queue Cards / List / Schedule Calendar */}
          {viewMode === 'calendar' ? (
            <PublishingScheduleCalendar
              reviewItems={filteredQueue}
              plannerItems={plannerItems}
              projects={projects}
              onOpenItem={(id, targetTab) => handleOpenItemWorkspace(id, targetTab)}
            />
          ) : filteredQueue.length === 0 ? (
            <div className={`${STUDIO_TOKENS.surfacePrimary} p-10 text-center space-y-3`}>
              <ClipboardCheck className="h-8 w-8 text-[var(--cf-text-muted)] mx-auto" />
              <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                No review items match
              </div>
              <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
                Try clearing a filter or click <strong>Add to Review</strong> above to bring an
                existing CreatorFlow project into the Review Center.
              </p>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-3'
              }
            >
              {filteredQueue.map((item) => {
                const proj = projects.find((p) => p.id === item.projectId);
                const progress = getChecklistProgress(item.checklist);
                const hasScript = Boolean(
                  item.scriptId || scripts.some((s) => s.projectId === item.projectId)
                );
                const hasVideo = Boolean(
                  item.videoProjectId || videoProjects.some((v) => v.projectId === item.projectId)
                );
                const hasDesign = Boolean(
                  item.designId || designs.some((d) => d.projectId === item.projectId)
                );
                const isDeleting = confirmDeleteId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`${STUDIO_TOKENS.surfaceInteractive} p-5 flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="font-mono font-semibold text-[var(--cf-info-text)]">
                            {item.targetPlatform}
                          </span>
                          <span className="text-[var(--cf-text-muted)]">·</span>
                          <span className="text-[var(--cf-text-muted)]">{item.contentFormat}</span>
                        </div>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-mono shrink-0 ${
                            STATUS_BADGE[item.status]
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => handleOpenItemWorkspace(item.id)}
                          className="text-start font-editorial text-base font-medium text-[var(--cf-text-primary)] hover:text-[var(--cf-info-text)] transition-colors cursor-pointer line-clamp-2"
                        >
                          {item.title}
                        </button>
                        <div className="text-xs text-[var(--cf-text-muted)] mt-1 truncate">
                          Project:{' '}
                          <span className="text-[var(--cf-text-secondary)]">
                            {proj?.title || 'Unlinked'}
                          </span>
                        </div>
                      </div>

                      {/* Review Progress Bar */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--cf-text-muted)]">Review Checklist</span>
                          <span className="font-mono text-[var(--cf-info-text)]">
                            {progress.completed}/{progress.total} ({progress.percent}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] overflow-hidden">
                          <div
                            className={`h-full ${
                              progress.allRequiredComplete ? 'bg-emerald-500' : 'bg-cyan-500'
                            }`}
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                      </div>

                      {/* Cross-Module Linked Asset Indicators */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        {hasScript && (
                          <span className="rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2 py-0.5 text-[var(--cf-text-secondary)]">
                            Script
                          </span>
                        )}
                        {hasVideo && (
                          <span className="rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2 py-0.5 text-[var(--cf-text-secondary)]">
                            Video
                          </span>
                        )}
                        {hasDesign && (
                          <span className="rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2 py-0.5 text-[var(--cf-text-secondary)]">
                            Design
                          </span>
                        )}
                        <span className="rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2 py-0.5 text-[var(--cf-text-secondary)]">
                          {item.mediaAssetIds.length} Media
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-[var(--cf-text-muted)] truncate">
                        {item.plannedPublishDate
                          ? `Target ${item.plannedPublishDate}`
                          : `Modified ${new Date(item.updatedAt).toLocaleDateString()}`}
                      </span>

                      {isDeleting ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteReviewItem(item.id);
                              setConfirmDeleteId(null);
                              setBannerMsg(`Removed "${item.title}" from Review Center.`);
                            }}
                            className="rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] text-[var(--cf-text-secondary)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            aria-label={`Remove ${item.title} from review`}
                            className="p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenItemWorkspace(item.id, 'review-workspace')}
                            className="rounded-lg bg-[var(--cf-primary-soft)] hover:opacity-90 border border-[var(--cf-primary-border)] px-3 py-1 text-xs font-medium text-[var(--cf-primary-text)] cursor-pointer transition-opacity"
                          >
                            Inspect →
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: CONTENT REVIEW WORKSPACE (7 Sub-Tabs)                        */}
      {/* =================================================================== */}
      {mainTab === 'review-workspace' && selectedItem && (
        <div className="space-y-5">
          {/* Active Review Item Switcher + Sub-Tab Bar */}
          <section className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-4`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0 w-full md:w-auto">
                <label
                  htmlFor="active-review-switcher"
                  className="text-xs font-semibold text-[var(--cf-info-text)]"
                >
                  Reviewing:
                </label>
                <select
                  id="active-review-switcher"
                  value={selectedItem.id}
                  onChange={(e) => handleOpenItemWorkspace(e.target.value, 'review-workspace')}
                  className={STUDIO_TOKENS.selectField}
                >
                  {reviewItems.map((ri) => (
                    <option key={ri.id} value={ri.id}>
                      {ri.title} [{ri.targetPlatform} · {ri.status}]
                    </option>
                  ))}
                </select>
                <span
                  className={`rounded-md border px-2.5 py-0.5 text-[11px] font-mono ${
                    STATUS_BADGE[selectedItem.status]
                  }`}
                >
                  {selectedItem.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMainTab('publish-center')}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Go to Publish Center</span>
                </button>
              </div>
            </div>

            {/* 7 Workspace Sub-Tabs */}
            <div className="flex flex-wrap gap-1.5 border-t border-[var(--cf-border-subtle)] pt-3">
              {(
                [
                  { id: 'overview' as const, label: 'Overview & Preview', icon: Eye },
                  {
                    id: 'inspection' as const,
                    label: 'Quality Inspection',
                    icon: ShieldCheck,
                    badge: inspectionReport?.errorCount || 0,
                  },
                  { id: 'checklist' as const, label: 'Review Checklist', icon: CheckSquare },
                  { id: 'ai-review' as const, label: 'AI Review Assistant', icon: Sparkles },
                  { id: 'captions' as const, label: 'Caption & Hashtag Studio', icon: Type },
                  { id: 'packaging' as const, label: 'Platform Packaging', icon: Layers },
                  { id: 'approval' as const, label: 'Approval & History', icon: ClipboardCheck },
                ] as const
              ).map((sub) => {
                const Icon = sub.icon;
                const active = workspaceSubTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setWorkspaceSubTab(sub.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
                    <span>{sub.label}</span>
                    {'badge' in sub && typeof sub.badge === 'number' && sub.badge > 0 && (
                      <span className="rounded bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border border-[var(--cf-danger-border)] px-1.5 text-[10px] font-mono">
                        {sub.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Sub-tab 1: Overview & Realistic Preview */}
          {workspaceSubTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <ContentPreviewFrame
                  item={selectedItem}
                  platform={selectedItem.activePackagePlatform || selectedItem.targetPlatform}
                  project={selectedProject}
                  script={linkedScript}
                  videoProject={linkedVideoProject}
                  design={linkedDesign}
                  mediaAssets={mediaAssets}
                  onGetCloudViewUrl={onGetCloudViewUrl}
                />
              </div>

              <aside className="lg:col-span-5 space-y-4">
                <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
                  <h3 className="font-editorial text-sm font-medium text-[var(--cf-text-primary)]">
                    Content Overview & Source Links
                  </h3>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-[var(--cf-text-muted)]">Project</dt>
                      <dd className="text-[var(--cf-text-primary)] font-medium mt-0.5 truncate">
                        {selectedProject.title}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--cf-text-muted)]">Content Format</dt>
                      <dd className="text-[var(--cf-text-primary)] font-medium mt-0.5">
                        {selectedItem.contentFormat}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--cf-text-muted)]">Primary Platform</dt>
                      <dd className="text-[var(--cf-info-text)] font-mono mt-0.5">
                        {selectedItem.targetPlatform}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--cf-text-muted)]">Target Date</dt>
                      <dd className="text-[var(--cf-text-primary)] font-mono mt-0.5">
                        {selectedItem.plannedPublishDate || 'Unscheduled'}
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-3 border-t border-[var(--cf-border-subtle)] grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('script-studio')}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <FileText className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
                      <span>Script Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('video-studio')}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <Clapperboard className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
                      <span>Video Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('design-studio')}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <Palette className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
                      <span>Design Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('media-library')}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-[var(--cf-success-text)]" />
                      <span>Media Library</span>
                    </button>
                  </div>
                </section>

                {/* Quick Platform Preview Switcher */}
                <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    Preview Target Platform Frame
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PUBLISHING_PLATFORMS.map((p) => {
                      const active =
                        (selectedItem.activePackagePlatform || selectedItem.targetPlatform) === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() =>
                            onUpdateReviewItem({
                              ...selectedItem,
                              activePackagePlatform: p,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium cursor-pointer transition-colors ${
                            active
                              ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                              : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)]'
                          }`}
                        >
                          {PUBLISHING_PLATFORM_SPECS[p].shortLabel} · {p}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </aside>
            </div>
          )}

          {/* Sub-tab 2: Deterministic Quality Inspection */}
          {workspaceSubTab === 'inspection' && inspectionReport && (
            <div className="space-y-4">
              <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-3">
                  <div>
                    <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)]">
                      Automated Quality Inspection (Deterministic Rules)
                    </h3>
                    <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                      Clearly separated from AI Review suggestions and manual checklist items.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="rounded-lg border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-2.5 py-1 text-[var(--cf-success-text)]">
                      Pass: {inspectionReport.passCount}
                    </span>
                    <span className="rounded-lg border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-2.5 py-1 text-[var(--cf-warning-text)]">
                      Warnings: {inspectionReport.warningCount}
                    </span>
                    <span className="rounded-lg border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-2.5 py-1 text-[var(--cf-danger-text)]">
                      Errors: {inspectionReport.errorCount}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-4 py-3 text-xs text-[var(--cf-text-primary)] flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-[var(--cf-info-text)] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[var(--cf-info-text)]">
                      Inspection Scope Disclosure:
                    </strong>{' '}
                    {inspectionReport.scopeDisclosure}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {inspectionReport.issues.map((issue) => (
                    <div
                      key={issue.id}
                      className={`rounded-xl border p-3.5 text-xs flex items-start gap-3 ${
                        issue.severity === 'error'
                          ? 'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)]'
                          : issue.severity === 'warning'
                          ? 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)]'
                          : issue.severity === 'pass'
                          ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                      }`}
                    >
                      {issue.severity === 'error' ? (
                        <AlertCircle className="h-4 w-4 text-[var(--cf-danger-text)] shrink-0 mt-0.5" />
                      ) : issue.severity === 'warning' ? (
                        <AlertTriangle className="h-4 w-4 text-[var(--cf-warning-text)] shrink-0 mt-0.5" />
                      ) : issue.severity === 'pass' ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--cf-success-text)] shrink-0 mt-0.5" />
                      ) : (
                        <Info className="h-4 w-4 text-[var(--cf-info-text)] shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[var(--cf-text-primary)]">
                            {issue.title}
                          </span>
                          <span className="rounded bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--cf-text-muted)]">
                            {issue.category} · Automated
                          </span>
                        </div>
                        <p className="text-[var(--cf-text-secondary)] leading-relaxed">
                          {issue.detail}
                        </p>
                        {issue.fixHint && (
                          <p className="text-[var(--cf-info-text)] text-[11px]">
                            Next step: {issue.fixHint}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* Sub-tab 3: Review Checklist */}
          {workspaceSubTab === 'checklist' && (
            <ReviewChecklistPanel
              item={selectedItem}
              templates={checklistTemplates}
              onUpdateItem={onUpdateReviewItem}
              onSaveTemplate={onSaveChecklistTemplate}
            />
          )}

          {/* Sub-tab 4: AI Review Assistant */}
          {workspaceSubTab === 'ai-review' && (
            <ReviewAiAssistantPanel
              item={selectedItem}
              project={selectedProject}
              script={linkedScript}
              mediaAssets={mediaAssets}
              aiStatus={aiStatus}
              onUpdateItem={onUpdateReviewItem}
            />
          )}

          {/* Sub-tab 5: Caption & Hashtag Studio */}
          {workspaceSubTab === 'captions' && (
            <CaptionHashtagStudioPanel
              item={selectedItem}
              project={selectedProject}
              aiStatus={aiStatus}
              onUpdateItem={onUpdateReviewItem}
            />
          )}

          {/* Sub-tab 6: Platform Packaging */}
          {workspaceSubTab === 'packaging' && (
            <PlatformPackagingPanel
              item={selectedItem}
              designs={designs}
              mediaAssets={mediaAssets}
              onUpdateItem={onUpdateReviewItem}
              onNavigate={onNavigate}
            />
          )}

          {/* Sub-tab 7: Approval & History */}
          {workspaceSubTab === 'approval' && (
            <ApprovalAndActivityPanel
              item={selectedItem}
              onUpdateItem={onUpdateReviewItem}
              onJumpToPublishHandoff={() => setMainTab('publish-center')}
            />
          )}
        </div>
      )}

      {mainTab === 'review-workspace' && !selectedItem && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-8 text-center space-y-3`}>
          <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
            No content selected for review
          </div>
          <button
            type="button"
            onClick={() => setMainTab('review-center')}
            className={STUDIO_TOKENS.btnPrimary}
          >
            Open Review Center Queue
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: PUBLISH CENTER & MANUAL HANDOFF                              */}
      {/* =================================================================== */}
      {mainTab === 'publish-center' && selectedItem && (
        <div className="space-y-5">
          <section
            className={`${STUDIO_TOKENS.surfacePrimary} p-4 flex flex-wrap items-center justify-between gap-3`}
          >
            <div className="flex flex-wrap items-center gap-2.5 min-w-0 w-full sm:w-auto">
              <label
                htmlFor="publish-item-switcher"
                className="text-xs font-semibold text-[var(--cf-info-text)]"
              >
                Publishing Package:
              </label>
              <select
                id="publish-item-switcher"
                value={selectedItem.id}
                onChange={(e) => handleOpenItemWorkspace(e.target.value, 'publish-center')}
                className={STUDIO_TOKENS.selectField}
              >
                {reviewItems.map((ri) => (
                  <option key={ri.id} value={ri.id}>
                    {ri.title} [{ri.activePackagePlatform || ri.targetPlatform} · {ri.status}]
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setMainTab('review-workspace')}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Back to Review Workspace
            </button>
          </section>

          <ManualPublishHandoffPanel
            item={selectedItem}
            project={selectedProject}
            script={linkedScript}
            videoProject={linkedVideoProject}
            design={linkedDesign}
            mediaAssets={mediaAssets}
            onUpdateItem={onUpdateReviewItem}
            onSyncScheduleToPlanner={onSyncScheduleToPlanner}
          />
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: PUBLISHING HISTORY LEDGER                                    */}
      {/* =================================================================== */}
      {mainTab === 'history' && (
        <PublishingHistoryPanel
          history={publishingHistory}
          reviewItems={reviewItems}
          onOpenReviewItem={(id) => handleOpenItemWorkspace(id, 'review-workspace')}
        />
      )}
    </div>
  );
};
