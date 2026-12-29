import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Database,
  Download,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  GitCompare,
  Globe,
  LayoutDashboard,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  AccountGrowthSnapshot,
  AnalyticsAiReportRecord,
  AnalyticsDatePreset,
  AnalyticsExperiment,
  AnalyticsGoal,
  AnalyticsImportBatch,
  AnalyticsSavedReport,
  ContentAnalyticsSnapshot,
  ContentFormat,
  ContentLanguage,
  DesignProject,
  MediaAsset,
  PageId,
  PlannerCampaign,
  PlannerItem,
  PlatformAccountProfile,
  Project,
  ProjectStatus,
  PublishingHistoryRecord,
  PublishingPlatformId,
  ReviewContentItem,
  ReviewWorkflowStatus,
  StudioScript,
  VideoProductionProject,
  ViewStateMode,
  WorkflowStage,
} from '../types/creatorflow';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StateViews';
import { WorkflowProgressBar } from '../components/ui/WorkflowProgressBar';
import { useI18n } from '../i18n';
import { STUDIO_TOKENS } from '../styles/designTokens';
import {
  ANALYTICS_SOURCE_LABELS,
  buildTrackableContentCatalog,
  computeAnalyticsDashboardSummary,
  evaluateAnalyticsGoal,
  filterAnalyticsSnapshots,
  filterTrackableCatalog,
  rankTopPerformingContent,
  resolveAnalyticsDateRange,
  type AnalyticsFilterState,
} from '../utils/analyticsLabUtils';
import { PUBLISHING_PLATFORMS } from '../utils/reviewPublishUtils';
import { AnalyticsDashboardOverview } from '../components/analytics-lab/AnalyticsDashboardOverview';
import { ContentPerformanceWorkspace } from '../components/analytics-lab/ContentPerformanceWorkspace';
import { PlatformAnalyticsWorkspace } from '../components/analytics-lab/PlatformAnalyticsWorkspace';
import { AnalyticsImportPanel } from '../components/analytics-lab/AnalyticsImportPanel';
import { PerformanceComparisonAndTopPanel } from '../components/analytics-lab/PerformanceComparisonAndTopPanel';
import { AiPerformanceAnalystPanel } from '../components/analytics-lab/AiPerformanceAnalystPanel';
import { ExperimentsGoalsReportsPanel } from '../components/analytics-lab/ExperimentsGoalsReportsPanel';

type AnalyticsTabId =
  | 'overview'
  | 'content'
  | 'platforms'
  | 'import'
  | 'compare'
  | 'ai-analyst'
  | 'experiments-goals-reports';

export interface AnalyticsPageProps {
  projects: Project[];
  activeProjectId: string;
  reviewItems: ReviewContentItem[];
  publishingHistory: PublishingHistoryRecord[];
  plannerItems: PlannerItem[];
  campaigns: PlannerCampaign[];
  scripts: StudioScript[];
  designs: DesignProject[];
  videoProjects: VideoProductionProject[];
  mediaAssets: MediaAsset[];
  analyticsSnapshots: ContentAnalyticsSnapshot[];
  platformAccounts: PlatformAccountProfile[];
  accountGrowthSnapshots: AccountGrowthSnapshot[];
  analyticsImportBatches: AnalyticsImportBatch[];
  analyticsExperiments: AnalyticsExperiment[];
  analyticsGoals: AnalyticsGoal[];
  analyticsAiReports: AnalyticsAiReportRecord[];
  analyticsSavedReports: AnalyticsSavedReport[];
  language: ContentLanguage;
  onSelectActiveProject: (id: string) => void;
  onNavigate: (page: PageId) => void;
  onOpenPageForProject: (projectId: string | null | undefined, page: PageId) => void;
  onAdvanceProjectStage: (projectId: string, stage: WorkflowStage) => void;
  onAddAnalyticsSnapshot: (snapshot: ContentAnalyticsSnapshot) => void;
  onDeleteAnalyticsSnapshot: (snapshotId: string) => void;
  onCommitContentImport: (
    snapshots: ContentAnalyticsSnapshot[],
    batch: AnalyticsImportBatch
  ) => void;
  onCommitGrowthImport: (
    growthSnapshots: AccountGrowthSnapshot[],
    batch: AnalyticsImportBatch
  ) => void;
  onUpdatePlatformAccount: (account: PlatformAccountProfile) => void;
  onAddGrowthSnapshot: (snapshot: AccountGrowthSnapshot) => void;
  onDeleteGrowthSnapshot: (snapshotId: string) => void;
  onSaveExperiment: (experiment: AnalyticsExperiment) => void;
  onDeleteExperiment: (experimentId: string) => void;
  onSaveGoal: (goal: AnalyticsGoal) => void;
  onDeleteGoal: (goalId: string) => void;
  onSaveAiReport: (report: AnalyticsAiReportRecord) => void;
  onDeleteAiReport: (reportId: string) => void;
  onSaveReport: (report: AnalyticsSavedReport) => void;
  onDeleteReport: (reportId: string) => void;
  viewState: ViewStateMode;
  onResetViewState: () => void;
}

const DATE_PRESETS: Array<{ id: AnalyticsDatePreset; en: string; ar: string }> = [
  { id: 'today', en: 'Today', ar: 'اليوم' },
  { id: '7d', en: 'Last 7d', ar: 'آخر 7 أيام' },
  { id: '30d', en: 'Last 30d', ar: 'آخر 30 يوماً' },
  { id: '90d', en: 'Last 90d', ar: 'آخر 90 يوماً' },
  { id: 'this-month', en: 'This Month', ar: 'هذا الشهر' },
  { id: 'prev-month', en: 'Prev Month', ar: 'الشهر الماضي' },
  { id: 'custom', en: 'Custom', ar: 'مخصص' },
];

const FORMAT_OPTIONS: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

const STATUS_OPTIONS: Array<ReviewWorkflowStatus | ProjectStatus> = [
  'Published',
  'Ready to Publish',
  'Approved',
  'In Review',
  'Changes Requested',
  'In Progress',
  'Draft',
];

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  projects,
  activeProjectId,
  reviewItems,
  publishingHistory,
  plannerItems,
  campaigns,
  scripts,
  designs,
  videoProjects,
  analyticsSnapshots,
  platformAccounts,
  accountGrowthSnapshots,
  analyticsImportBatches,
  analyticsExperiments,
  analyticsGoals,
  analyticsAiReports,
  analyticsSavedReports,
  language,
  onSelectActiveProject,
  onNavigate,
  onOpenPageForProject,
  onAdvanceProjectStage,
  onAddAnalyticsSnapshot,
  onDeleteAnalyticsSnapshot,
  onCommitContentImport,
  onCommitGrowthImport,
  onUpdatePlatformAccount,
  onAddGrowthSnapshot,
  onDeleteGrowthSnapshot,
  onSaveExperiment,
  onDeleteExperiment,
  onSaveGoal,
  onDeleteGoal,
  onSaveAiReport,
  onDeleteAiReport,
  onSaveReport,
  onDeleteReport,
  viewState,
  onResetViewState,
}) => {
  const { isRtl } = useI18n();
  const isArabic = isRtl || language === 'Arabic';
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>('overview');
  const [selectedContentId, setSelectedContentId] = useState<string | null>(null);

  const [filters, setFilters] = useState<AnalyticsFilterState>(() => {
    const today = new Date().toISOString().slice(0, 10);
    const thirtyDaysAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
    return {
      datePreset: '30d',
      customStartDate: thirtyDaysAgo,
      customEndDate: today,
      platform: 'All',
      projectId: 'All',
      contentFormat: 'All',
      contentStatus: 'All',
      campaignId: 'All',
      publishedDateFilter: '',
      searchQuery: '',
    };
  });

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || null;

  const catalog = useMemo(
    () =>
      buildTrackableContentCatalog({
        projects,
        reviewItems,
        publishingHistory,
        plannerItems,
        scripts,
        designs,
        videoProjects,
        snapshots: analyticsSnapshots,
      }),
    [
      projects,
      reviewItems,
      publishingHistory,
      plannerItems,
      scripts,
      designs,
      videoProjects,
      analyticsSnapshots,
    ]
  );

  const catalogMap = useMemo(
    () => new Map(catalog.map((c) => [c.contentId, c])),
    [catalog]
  );

  const resolvedRange = useMemo(
    () =>
      resolveAnalyticsDateRange(
        filters.datePreset,
        filters.customStartDate,
        filters.customEndDate
      ),
    [filters.datePreset, filters.customStartDate, filters.customEndDate]
  );

  const filteredCatalog = useMemo(
    () => filterTrackableCatalog(catalog, filters),
    [catalog, filters]
  );

  const snapshotsInRange = useMemo(
    () =>
      filterAnalyticsSnapshots(
        analyticsSnapshots,
        filters,
        resolvedRange,
        catalogMap
      ),
    [analyticsSnapshots, catalogMap, filters, resolvedRange]
  );

  const summary = useMemo(
    () =>
      computeAnalyticsDashboardSummary({
        catalog,
        allSnapshots: analyticsSnapshots,
        growthSnapshots: accountGrowthSnapshots,
        filters,
      }),
    [catalog, analyticsSnapshots, accountGrowthSnapshots, filters]
  );

  const rankedForReports = useMemo(
    () =>
      rankTopPerformingContent({
        catalog: filteredCatalog,
        snapshotsInRange,
        metric: 'views',
      }).ranked,
    [filteredCatalog, snapshotsInRange]
  );

  const evaluatedGoals = useMemo(
    () =>
      analyticsGoals.map((goal) =>
        evaluateAnalyticsGoal(goal, {
          catalog,
          snapshots: analyticsSnapshots,
          growthSnapshots: accountGrowthSnapshots,
          videoProjects,
          plannerItems,
          campaigns,
        })
      ),
    [
      analyticsGoals,
      catalog,
      analyticsSnapshots,
      accountGrowthSnapshots,
      videoProjects,
      plannerItems,
      campaigns,
    ]
  );

  const provenanceLabel = useMemo(() => {
    if (summary.sourcesUsed.length === 0) {
      return isArabic ? 'لا توجد بيانات مسجلة بعد' : 'No Recorded Data';
    }
    return summary.sourcesUsed.map((s) => ANALYTICS_SOURCE_LABELS[s].shortLabel).join(' + ');
  }, [summary.sourcesUsed, isArabic]);

  const hasActiveFilters =
    filters.platform !== 'All' ||
    filters.projectId !== 'All' ||
    filters.contentFormat !== 'All' ||
    filters.contentStatus !== 'All' ||
    filters.campaignId !== 'All' ||
    Boolean(filters.publishedDateFilter) ||
    Boolean(filters.searchQuery?.trim());

  const resetFilters = () => {
    setFilters((prev) => ({
      ...prev,
      platform: 'All',
      projectId: 'All',
      contentFormat: 'All',
      contentStatus: 'All',
      campaignId: 'All',
      publishedDateFilter: '',
      searchQuery: '',
    }));
  };

  const handleOpenContentInspector = (contentId: string) => {
    setSelectedContentId(contentId);
    setActiveTab('content');
  };

  const handleNavigateModule = (page: PageId, projectId?: string | null) => {
    if (projectId) {
      onOpenPageForProject(projectId, page);
    } else {
      onNavigate(page);
    }
  };

  if (viewState === 'loading') {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (viewState === 'error') {
    return (
      <div data-cf-ui="true">
        <ErrorState
          title={isArabic ? 'تعذر تحميل مختبر التحليلات' : 'Unable to load Analytics Lab'}
          message={
            isArabic
              ? 'حدث خطأ أثناء عرض حالة التحليلات. يمكنك إعادة المحاولة بأمان دون فقدان أي بيانات.'
              : 'An error occurred while rendering Analytics Lab. Retry safely without losing any workspace records.'
          }
          onRetry={onResetViewState}
        />
      </div>
    );
  }

  if (viewState === 'empty') {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <EmptyState
          title={
            isArabic
              ? 'لا توجد بيانات تحليلات مسجلة بعد'
              : 'No Analytics Snapshots Recorded Yet'
          }
          description={
            isArabic
              ? 'سجّل لقطات الأداء يدوياً أو استورد ملفات CSV/JSON من منصاتك لبدء التحليل الحقيقي.'
              : 'Log manual performance snapshots or import validated CSV/JSON exports from your platforms to begin real analysis.'
          }
          actionLabel={isArabic ? 'العودة إلى مختبر التحليلات' : 'Return to Analytics Lab'}
          onAction={onResetViewState}
        />
      </div>
    );
  }

  const tabs: Array<{
    id: AnalyticsTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'overview',
      label: isArabic ? 'لوحة التحليلات' : 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      id: 'content',
      label: isArabic ? 'أداء المحتوى' : 'Content Performance',
      icon: TrendingUp,
    },
    {
      id: 'platforms',
      label: isArabic ? 'المنصات (8)' : 'Platforms (8)',
      icon: Globe,
    },
    {
      id: 'import',
      label: isArabic ? 'الاستيراد والإدخال' : 'Import & Log',
      icon: FileSpreadsheet,
    },
    {
      id: 'compare',
      label: isArabic ? 'المقارنة والأفضل والنمو' : 'Compare, Top & Growth',
      icon: GitCompare,
    },
    {
      id: 'ai-analyst',
      label: isArabic ? 'المحلل الذكي' : 'AI Analyst',
      icon: Sparkles,
    },
    {
      id: 'experiments-goals-reports',
      label: isArabic ? 'التجارب والأهداف والتقارير' : 'Experiments, Goals & Reports',
      icon: FlaskConical,
    },
  ];

  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      {activeProject && (
        <WorkflowProgressBar
          projects={projects}
          activeProject={activeProject}
          onSelectProject={onSelectActiveProject}
          onChangeStage={(stage: WorkflowStage) =>
            onAdvanceProjectStage(activeProject.id, stage)
          }
          onNavigateStagePage={onNavigate}
        />
      )}

      {/* Header */}
      <header className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className={`${STUDIO_TOKENS.eyebrow} inline-flex items-center gap-1.5`}>
            <BarChart3 className="w-3.5 h-3.5 text-[var(--cf-info-text)]" />
            {isArabic ? 'مختبر التحليلات وذكاء الأداء' : 'Analytics Lab · Performance Intelligence'}
          </span>
          <h1 className={STUDIO_TOKENS.pageTitle}>
            {isArabic ? 'تحليلات المحتوى والنمو الفعلي' : 'Content Performance & Growth Intelligence'}
          </h1>
          <p className={STUDIO_TOKENS.pageSubtitle}>
            {isArabic
              ? 'قياس شفاف لأداء محتواك من البيانات الحقيقية المسجلة والمستوردة — دون أرقام مختلقة أو تكاملات وهمية.'
              : 'Transparent performance tracking powered strictly by your recorded workspace data, manual snapshots, and validated CSV/JSON imports.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('publish-center')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Send className="w-3.5 h-3.5 text-[var(--cf-info-text)]" />
            <span>{isArabic ? 'مركز النشر' : 'Publish Center'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('experiments-goals-reports')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Download className="w-3.5 h-3.5 text-[var(--cf-primary-text)]" />
            <span>{isArabic ? 'التقارير والتصدير' : 'Reports & Export'}</span>
          </button>
        </div>
      </header>

      {/* Date Range Presets (All 7 Required Ranges) + Data Provenance */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Analytics date range presets"
          className="flex flex-wrap items-center gap-1 bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-xl p-1"
        >
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, datePreset: preset.id }))}
              className={`inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filters.datePreset === preset.id
                  ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)]'
                  : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] border border-transparent'
              }`}
            >
              {isArabic ? preset.ar : preset.en}
            </button>
          ))}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-3 py-1.5 text-xs font-mono text-[var(--cf-info-text)]">
          <Database className="w-3.5 h-3.5 shrink-0" />
          <span>{provenanceLabel}</span>
          <span className="opacity-70">·</span>
          <span>
            {resolvedRange.startDate} → {resolvedRange.endDate}
          </span>
        </span>
      </div>

      {/* Custom Date Range Pickers */}
      {filters.datePreset === 'custom' && (
        <div
          className={`${STUDIO_TOKENS.surfaceSubtle} p-3.5 flex flex-wrap items-center gap-3 text-xs`}
        >
          <span className="font-medium text-[var(--cf-text-secondary)]">
            {isArabic ? 'النطاق الزمني المخصص:' : 'Custom Range:'}
          </span>
          <input
            type="date"
            value={filters.customStartDate || ''}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, customStartDate: e.target.value }))
            }
            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs font-mono text-[var(--cf-text-primary)]"
            aria-label="Custom start date"
          />
          <span className="text-[var(--cf-text-muted)]">→</span>
          <input
            type="date"
            value={filters.customEndDate || ''}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, customEndDate: e.target.value }))
            }
            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs font-mono text-[var(--cf-text-primary)]"
            aria-label="Custom end date"
          />
          <span className="font-mono text-[var(--cf-text-muted)] ms-auto">
            {resolvedRange.startDate} → {resolvedRange.endDate}
          </span>
        </div>
      )}

      {/* Global Multi-Facet Filters Bar */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 space-y-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.searchQuery || ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, searchQuery: e.target.value }))
              }
              placeholder={
                isArabic ? 'ابحث في المحتوى أو المشاريع...' : 'Search content or project...'
              }
              className="w-full rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] ps-8 pe-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary-border)] focus:outline-none min-h-[38px]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[var(--cf-text-muted)] hidden sm:block" />
            <select
              aria-label="Filter by platform"
              value={filters.platform}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  platform: e.target.value as 'All' | PublishingPlatformId,
                }))
              }
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">{isArabic ? 'كل المنصات' : 'All Platforms'}</option>
              {PUBLISHING_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Filter by project"
            value={filters.projectId}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, projectId: e.target.value }))
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">{isArabic ? 'كل المشاريع' : 'All Projects'}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by format"
            value={filters.contentFormat}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                contentFormat: e.target.value as 'All' | ContentFormat,
              }))
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">{isArabic ? 'كل الأنماط' : 'All Formats'}</option>
            {FORMAT_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={filters.contentStatus}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                contentStatus: e.target.value as 'All' | ReviewWorkflowStatus | ProjectStatus,
              }))
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">{isArabic ? 'كل الحالات' : 'All Statuses'}</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by campaign"
            value={filters.campaignId}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, campaignId: e.target.value }))
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">{isArabic ? 'كل الحملات' : 'All Campaigns'}</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter by publication date"
            title={isArabic ? 'تصفية بتاريخ النشر' : 'Filter by publication date'}
            value={filters.publishedDateFilter || ''}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, publishedDateFilter: e.target.value }))
            }
            className="rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-xs font-mono text-[var(--cf-text-primary)] min-h-[40px]"
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className={STUDIO_TOKENS.btnGhost}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isArabic ? 'مسح' : 'Reset'}
            </button>
          )}
        </div>
      </div>

      {/* Consolidated 4-Group Analytics Navigation + Contextual Sub-View */}
      {(() => {
        const analyticsGroups: Array<{
          id: string;
          label: string;
          icon: React.ComponentType<{ className?: string }>;
          tabIds: AnalyticsTabId[];
        }> = [
          {
            id: 'overview-group',
            label: isArabic ? 'نظرة عامة وأفضل المحتوى' : 'Overview & Top Content',
            icon: LayoutDashboard,
            tabIds: ['overview', 'content'],
          },
          {
            id: 'platforms-group',
            label: isArabic ? 'المنصات (٨)' : 'Platforms (8)',
            icon: Globe,
            tabIds: ['platforms'],
          },
          {
            id: 'ai-group',
            label: isArabic ? 'المحلل الذكي والمقارنة' : 'AI Analyst & Insights',
            icon: Sparkles,
            tabIds: ['ai-analyst', 'compare'],
          },
          {
            id: 'tools-group',
            label: isArabic ? 'الاستيراد والأهداف والتقارير' : 'Import, Goals & Reports',
            icon: FlaskConical,
            tabIds: ['import', 'experiments-goals-reports'],
          },
        ];
        const activeGroup =
          analyticsGroups.find((g) => g.tabIds.includes(activeTab)) || analyticsGroups[0];

        return (
          <div className="space-y-2">
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[var(--cf-border-subtle)]"
              role="tablist"
              aria-label={isArabic ? 'أقسام مختبر التحليلات' : 'Analytics Lab sections'}
            >
              {analyticsGroups.map((group) => {
                const Icon = group.icon;
                const isActive = activeGroup.id === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(group.tabIds[0])}
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] text-xs font-semibold rounded-t-xl border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[var(--cf-info-text)] text-[var(--cf-text-primary)] bg-[var(--cf-info-soft)]'
                        : 'border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-inset)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {group.label}
                  </button>
                );
              })}
            </div>

            {activeGroup.tabIds.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {activeGroup.tabIds.map((subId) => {
                  const subTab = tabs.find((t) => t.id === subId);
                  if (!subTab) return null;
                  const SubIcon = subTab.icon;
                  const activeSub = activeTab === subTab.id;
                  return (
                    <button
                      key={subTab.id}
                      type="button"
                      onClick={() => setActiveTab(subTab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeSub
                          ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                          : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                      }`}
                    >
                      <SubIcon className="w-3.5 h-3.5" />
                      <span>{subTab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Active Workspace Panel */}
      {activeTab === 'overview' && (
        <AnalyticsDashboardOverview
          summary={summary}
          filteredCatalog={filteredCatalog}
          snapshotsInRange={snapshotsInRange}
          isArabic={isArabic}
          onOpenImport={() => setActiveTab('import')}
          onOpenContentInspector={handleOpenContentInspector}
          onOpenPlatforms={() => setActiveTab('platforms')}
        />
      )}

      {activeTab === 'content' && (
        <ContentPerformanceWorkspace
          filteredCatalog={filteredCatalog}
          selectedContentId={selectedContentId}
          onSelectContent={setSelectedContentId}
          onAddManualSnapshot={onAddAnalyticsSnapshot}
          onDeleteSnapshot={onDeleteAnalyticsSnapshot}
          onNavigateModule={handleNavigateModule}
          isArabic={isArabic}
        />
      )}

      {activeTab === 'platforms' && (
        <PlatformAnalyticsWorkspace
          platformAccounts={platformAccounts}
          catalog={filteredCatalog}
          snapshotsInRange={snapshotsInRange}
          growthSnapshots={accountGrowthSnapshots}
          onUpdatePlatformAccount={onUpdatePlatformAccount}
          onAddGrowthSnapshot={onAddGrowthSnapshot}
          onDeleteGrowthSnapshot={onDeleteGrowthSnapshot}
          onOpenContentInspector={handleOpenContentInspector}
          isArabic={isArabic}
        />
      )}

      {activeTab === 'import' && (
        <AnalyticsImportPanel
          catalog={catalog}
          existingSnapshots={analyticsSnapshots}
          existingGrowth={accountGrowthSnapshots}
          importBatches={analyticsImportBatches}
          onCommitContentImport={onCommitContentImport}
          onCommitGrowthImport={onCommitGrowthImport}
          onAddManualSnapshot={onAddAnalyticsSnapshot}
          isArabic={isArabic}
        />
      )}

      {activeTab === 'compare' && (
        <PerformanceComparisonAndTopPanel
          filteredCatalog={filteredCatalog}
          snapshotsInRange={snapshotsInRange}
          growthSnapshots={accountGrowthSnapshots}
          videoProjects={videoProjects}
          plannerItems={plannerItems}
          onOpenContentInspector={handleOpenContentInspector}
          onNavigateModule={handleNavigateModule}
          isArabic={isArabic}
        />
      )}

      {activeTab === 'ai-analyst' && (
        <AiPerformanceAnalystPanel
          summary={summary}
          snapshotsInRange={snapshotsInRange}
          growthSnapshots={accountGrowthSnapshots}
          evaluatedGoals={evaluatedGoals}
          projects={projects}
          savedAiReports={analyticsAiReports}
          onSaveAiReport={onSaveAiReport}
          onDeleteAiReport={onDeleteAiReport}
          onCreateExperimentFromAi={onSaveExperiment}
          onNavigateModule={handleNavigateModule}
          language={language}
          isArabic={isArabic}
        />
      )}

      {activeTab === 'experiments-goals-reports' && (
        <ExperimentsGoalsReportsPanel
          experiments={analyticsExperiments}
          goals={analyticsGoals}
          evaluatedGoals={evaluatedGoals}
          savedReports={analyticsSavedReports}
          savedAiReports={analyticsAiReports}
          catalog={filteredCatalog}
          snapshotsInRange={snapshotsInRange}
          growthSnapshots={accountGrowthSnapshots}
          projects={projects}
          summary={summary}
          rankedTop={rankedForReports}
          onSaveExperiment={onSaveExperiment}
          onDeleteExperiment={onDeleteExperiment}
          onSaveGoal={onSaveGoal}
          onDeleteGoal={onDeleteGoal}
          onSaveReport={onSaveReport}
          onDeleteReport={onDeleteReport}
          isArabic={isArabic}
        />
      )}
    </div>
  );
};
