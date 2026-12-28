import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  CheckSquare,
  CircleDot,
  Clapperboard,
  Clock,
  Cloud,
  Eye,
  FileText,
  FolderKanban,
  HardDrive,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Palette,
  Pin,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  ContentAnalyticsSnapshot,
  CreatorCampaign,
  CreatorTask,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  PublishingHistoryRecord,
  ViewStateMode,
  WorkflowStage,
} from '../types/creatorflow';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import {
  DemoDataBanner,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from '../components/ui/StateViews';
import {
  KpiTile,
  MetadataRow,
  SectionPanel,
} from '../components/ui/WorkspacePrimitives';
import {
  PriorityBadge,
  ProgressBar,
  StatusBadge,
  type PriorityLevel,
} from '../components/ui/DataDisplay';
import { STAGE_TO_PAGE } from '../components/ui/WorkflowProgressBar';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
  type SemanticTone,
} from '../styles/designTokens';
import {
  computeProjectCompletion,
  deriveWorkspaceActivity,
  evaluateProjectWorkflow,
  getProjectAssociations,
  getTodayIsoDate,
} from '../utils/projectMetrics';

interface DashboardPageProps {
  creatorName: string;
  creatorRole: string;
  projects: Project[];
  activeProject: Project | null;
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  analyticsSnapshots?: ContentAnalyticsSnapshot[];
  publishingHistory?: PublishingHistoryRecord[];
  creatorTasks?: CreatorTask[];
  creatorCampaigns?: CreatorCampaign[];
  authUser?: AppwriteAuthUser | null;
  onNavigate: (page: PageId) => void;
  onSelectActiveProject: (projectId: string, navigateToStage?: boolean) => void;
  onInspectProject: (projectId: string) => void;
  onStartNewProject: () => void;
  onOpenAuthModal: () => void;
  onResetSampleData: () => void;
}

interface UnifiedUpcomingItem {
  id: string;
  source: 'task' | 'planner';
  title: string;
  date: string;
  isOverdue: boolean;
  isToday: boolean;
  statusLabel: string;
  statusTone: SemanticTone;
  priority?: PriorityLevel;
  meta: string;
  targetPage: PageId;
}

function getContextualGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function formatReadableDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getProjectStatusTone(status: Project['status']): SemanticTone {
  switch (status) {
    case 'Published':
      return 'success';
    case 'Ready to Publish':
      return 'primary';
    case 'In Progress':
      return 'info';
    default:
      return 'neutral';
  }
}

function mapTaskPriority(priority: CreatorTask['priority']): PriorityLevel {
  switch (priority) {
    case 'Urgent':
      return 'urgent';
    case 'High':
      return 'high';
    case 'Low':
      return 'low';
    default:
      return 'medium';
  }
}

function mapTaskStatusTone(status: CreatorTask['status']): SemanticTone {
  switch (status) {
    case 'Completed':
      return 'success';
    case 'Blocked':
      return 'danger';
    case 'In Progress':
      return 'primary';
    case 'Review':
      return 'info';
    default:
      return 'neutral';
  }
}

function mapPlannerStatusTone(status: PlannerItem['status']): SemanticTone {
  return getProjectStatusTone(status);
}

const ProjectCardThumbnail: React.FC<{
  project: Project;
  coverUrl?: string | null;
}> = ({ project, coverUrl }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(coverUrl && !imgFailed);

  if (showImage) {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] mb-3">
        <img
          src={coverUrl || undefined}
          alt={`${project.title} thumbnail`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return null;
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  creatorName,
  creatorRole,
  projects,
  activeProject,
  ideas,
  plannerItems,
  mediaAssets,
  analyticsSnapshots = [],
  publishingHistory = [],
  creatorTasks = [],
  creatorCampaigns = [],
  authUser,
  onNavigate,
  onSelectActiveProject,
  onInspectProject,
  onStartNewProject,
  onOpenAuthModal,
  onResetSampleData,
}) => {
  const [viewState, setViewState] = useState<ViewStateMode>('populated');

  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const readableDate = useMemo(() => formatReadableDate(todayIso), [todayIso]);
  const greeting = useMemo(() => getContextualGreeting(), []);
  const firstName = creatorName.trim().split(/\s+/)[0] || 'Creator';

  const evalCtx = useMemo(
    () => ({ ideas, plannerItems, mediaAssets }),
    [ideas, plannerItems, mediaAssets]
  );

  // Derived strictly from real workspace state (zero fabricated metrics)
  const activeProjects = useMemo(
    () => projects.filter((p) => !p.isArchived),
    [projects]
  );

  const archivedCount = projects.length - activeProjects.length;

  const publishedProjectsCount = useMemo(
    () => activeProjects.filter((p) => p.status === 'Published').length,
    [activeProjects]
  );

  const readyToPublishCount = useMemo(
    () => activeProjects.filter((p) => p.status === 'Ready to Publish').length,
    [activeProjects]
  );

  const completedOrPublishedCount = publishedProjectsCount + readyToPublishCount;

  const spotlightProject = useMemo(() => {
    if (activeProject && !activeProject.isArchived) return activeProject;
    return activeProjects[0] || projects[0] || null;
  }, [activeProject, activeProjects, projects]);

  const spotlightStages = useMemo(
    () =>
      spotlightProject ? evaluateProjectWorkflow(spotlightProject, evalCtx) : [],
    [spotlightProject, evalCtx]
  );

  const spotlightCompletedCount = useMemo(
    () => spotlightStages.filter((s) => s.readiness === 'complete').length,
    [spotlightStages]
  );

  const spotlightCompletionPct = useMemo(
    () =>
      spotlightProject ? computeProjectCompletion(spotlightProject, evalCtx) : 0,
    [spotlightProject, evalCtx]
  );

  const sortedRecentProjects = useMemo(() => {
    return [...activeProjects]
      .sort((a, b) => {
        if (Boolean(b.isPinned) !== Boolean(a.isPinned)) {
          return b.isPinned ? 1 : -1;
        }
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      })
      .slice(0, 6);
  }, [activeProjects]);

  const upcomingPlannerItems = useMemo(() => {
    return [...plannerItems]
      .filter((item) => item.status !== 'Published')
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  }, [plannerItems]);

  const openTasks = useMemo(
    () => creatorTasks.filter((t) => t.status !== 'Completed'),
    [creatorTasks]
  );

  const overdueTasks = useMemo(
    () => openTasks.filter((t) => Boolean(t.dueDate && t.dueDate < todayIso)),
    [openTasks, todayIso]
  );

  const dueTodayTasks = useMemo(
    () => openTasks.filter((t) => t.dueDate === todayIso),
    [openTasks, todayIso]
  );

  const activeCampaignsCount = useMemo(
    () =>
      creatorCampaigns.filter(
        (c) => c.status === 'Active' || c.status === 'Planning'
      ).length,
    [creatorCampaigns]
  );

  // Unified Upcoming Work list combining actual open tasks and actual planner items without duplicating records
  const unifiedUpcomingWork = useMemo<UnifiedUpcomingItem[]>(() => {
    const plannerEntries: UnifiedUpcomingItem[] = upcomingPlannerItems.map(
      (item) => ({
        id: `planner-${item.id}`,
        source: 'planner',
        title: item.title,
        date: item.plannedDate,
        isOverdue: Boolean(item.plannedDate && item.plannedDate < todayIso),
        isToday: item.plannedDate === todayIso,
        statusLabel: item.status,
        statusTone: mapPlannerStatusTone(item.status),
        meta: `${item.platform} · ${item.contentFormat}`,
        targetPage: 'planner',
      })
    );

    const taskEntries: UnifiedUpcomingItem[] = openTasks
      .filter((t) => Boolean(t.dueDate))
      .map((t) => ({
        id: `task-${t.id}`,
        source: 'task',
        title: t.title,
        date: t.dueDate || '',
        isOverdue: Boolean(t.dueDate && t.dueDate < todayIso),
        isToday: t.dueDate === todayIso,
        statusLabel: t.status,
        statusTone: mapTaskStatusTone(t.status),
        priority: mapTaskPriority(t.priority),
        meta: `${t.category}${t.recurrence?.enabled ? ' · Recurring' : ''}`,
        targetPage: 'productivity',
      }));

    return [...taskEntries, ...plannerEntries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 7);
  }, [upcomingPlannerItems, openTasks, todayIso]);

  const recentActivity = useMemo(
    () =>
      deriveWorkspaceActivity({
        projects,
        ideas,
        plannerItems,
        mediaAssets,
        limit: 6,
      }),
    [projects, ideas, plannerItems, mediaAssets]
  );

  // Honest, data-derived workflow stage concentration (for real operational insight only)
  const stageConcentration = useMemo(() => {
    if (activeProjects.length === 0) return null;
    const counts = new Map<WorkflowStage, number>();
    for (const p of activeProjects) {
      counts.set(p.workflowStage, (counts.get(p.workflowStage) || 0) + 1);
    }
    let topStage: WorkflowStage | null = null;
    let topCount = 0;
    counts.forEach((count, stage) => {
      if (count > topCount) {
        topStage = stage;
        topCount = count;
      }
    });
    return topStage ? { stage: topStage as WorkflowStage, count: topCount } : null;
  }, [activeProjects]);

  const hasSampleRecords = useMemo(
    () =>
      projects.some((p) => p.isSampleData) ||
      ideas.some((i) => i.isSampleData) ||
      plannerItems.some((pl) => pl.isSampleData),
    [projects, ideas, plannerItems]
  );

  const quickActions: {
    id: string;
    title: string;
    detail: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    onClick: () => void;
    tone: SemanticTone;
  }[] = [
    {
      id: 'create-project',
      title: 'Create Project',
      detail: 'Start a new production workspace',
      icon: Plus,
      onClick: onStartNewProject,
      tone: 'primary',
    },
    {
      id: 'generate-idea',
      title: 'Generate Idea',
      detail: `${ideas.length} saved in Idea Lab`,
      icon: Lightbulb,
      onClick: () => onNavigate('idea-lab'),
      tone: 'warning',
    },
    {
      id: 'write-script',
      title: 'Write Script',
      detail: 'Draft hooks, scenes & narration',
      icon: FileText,
      onClick: () => onNavigate('script-studio'),
      tone: 'info',
    },
    {
      id: 'create-video',
      title: 'Create Video',
      detail: 'Timeline, storyboard & voice',
      icon: Clapperboard,
      onClick: () => onNavigate('video-studio'),
      tone: 'primary',
    },
    {
      id: 'design-content',
      title: 'Design Content',
      detail: 'Thumbnails & visual kits',
      icon: Palette,
      onClick: () => onNavigate('design-studio'),
      tone: 'success',
    },
    {
      id: 'open-calendar',
      title: 'Open Content Calendar',
      detail: `${upcomingPlannerItems.length} scheduled slot${upcomingPlannerItems.length === 1 ? '' : 's'}`,
      icon: CalendarDays,
      onClick: () => onNavigate('calendar'),
      tone: 'neutral',
    },
  ];

  // Dynamic workspace summary line built strictly from real workspace records
  const workspaceSummaryLine = useMemo(() => {
    const segments: string[] = [];
    if (activeProjects.length > 0) {
      segments.push(
        `${activeProjects.length} active project${activeProjects.length === 1 ? '' : 's'}`
      );
    }
    if (openTasks.length > 0) {
      segments.push(
        `${openTasks.length} open task${openTasks.length === 1 ? '' : 's'}${
          overdueTasks.length > 0 ? ` (${overdueTasks.length} overdue)` : ''
        }`
      );
    }
    if (upcomingPlannerItems.length > 0) {
      segments.push(
        `${upcomingPlannerItems.length} scheduled post${upcomingPlannerItems.length === 1 ? '' : 's'}`
      );
    }
    if (segments.length === 0) {
      return 'Your studio is ready. Create your first project or capture an idea to start your production pipeline.';
    }
    return `You currently have ${segments.join(', ')} in motion.`;
  }, [activeProjects.length, openTasks.length, overdueTasks.length, upcomingPlannerItems.length]);

  const hasOperationalInsights =
    activeProjects.length > 0 ||
    openTasks.length > 0 ||
    upcomingPlannerItems.length > 0 ||
    analyticsSnapshots.length > 0 ||
    publishingHistory.length > 0;

  return (
    <div data-cf-ui="true" className="space-y-4 sm:space-y-6">
      {viewState === 'loading' && <LoadingSkeleton rows={4} />}

      {viewState === 'error' && (
        <ErrorState
          title="Unable to load workspace command center"
          message="We could not read your current studio state. Try reloading your workspace snapshot."
          onRetry={() => setViewState('populated')}
        />
      )}

      {viewState === 'empty' && (
        <EmptyState
          title="Your creator studio is ready"
          description="Create your first video, podcast, or short-form project to unlock the 8-stage workflow tracker, upcoming schedule, and productivity insights."
          actionLabel="Create First Project"
          onAction={() => {
            setViewState('populated');
            onStartNewProject();
          }}
        />
      )}

      {viewState === 'populated' && (
        <>
          {/* A. WELCOME SECTION — Restrained Premium Command Header */}
          <section
            aria-label="Workspace Welcome"
            className={`${SURFACE_TOKENS.card} p-4 sm:p-6 lg:p-7`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
              <div className="min-w-0 space-y-1.5 sm:space-y-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--cf-text-muted)]">
                  <span className="font-medium text-[var(--cf-text-secondary)]">
                    {readableDate}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{creatorRole}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="inline-flex items-center gap-1.5 font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-primary-text)] transition-colors cursor-pointer"
                  >
                    {authUser ? (
                      <>
                        <Cloud
                          className="h-3.5 w-3.5 text-[var(--cf-success)]"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                        <span>Cloud synced</span>
                      </>
                    ) : (
                      <>
                        <HardDrive
                          className="h-3.5 w-3.5 text-[var(--cf-text-muted)]"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                        <span>Guest Mode · Sign in to sync</span>
                      </>
                    )}
                  </button>
                </div>

                <h1 className="cf-text-page-title">
                  {greeting}, {firstName}
                </h1>

                <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed max-w-2xl">
                  {workspaceSummaryLine}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onStartNewProject}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  <Plus
                    className="h-4 w-4 shrink-0"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                  <span>Create Project</span>
                </button>

                {spotlightProject && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectActiveProject(spotlightProject.id, true)
                    }
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    <span>Continue {spotlightProject.workflowStage}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 rtl:rotate-180"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* B. WORKSPACE OVERVIEW — Honest Data-Backed KPI Strip */}
          <section aria-label="Workspace Overview">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
              <KpiTile
                label="Total Projects"
                value={projects.length}
                caption={
                  archivedCount > 0 ? `${archivedCount} archived` : 'All active'
                }
                tone="muted"
                icon={
                  <FolderKanban
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                }
              />
              <KpiTile
                label="Active Projects"
                value={activeProjects.length}
                caption={
                  spotlightProject
                    ? `Focus: ${spotlightProject.workflowStage}`
                    : 'None yet'
                }
                tone="progress"
                icon={
                  <Layers
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                }
              />
              <KpiTile
                label="Completed / Ready"
                value={completedOrPublishedCount}
                caption={`${publishedProjectsCount} published · ${readyToPublishCount} ready`}
                tone={completedOrPublishedCount > 0 ? 'nominal' : 'muted'}
                icon={
                  <CheckCircle2
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                }
              />
              <KpiTile
                label="Planned Content"
                value={upcomingPlannerItems.length}
                caption={
                  upcomingPlannerItems[0]
                    ? `Next: ${upcomingPlannerItems[0].plannedDate}`
                    : 'Schedule open'
                }
                tone={upcomingPlannerItems.length > 0 ? 'active' : 'muted'}
                icon={
                  <CalendarRange
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                }
              />
              <KpiTile
                label="Pending Tasks"
                value={openTasks.length}
                caption={
                  overdueTasks.length > 0
                    ? `${overdueTasks.length} overdue`
                    : dueTodayTasks.length > 0
                    ? `${dueTodayTasks.length} due today`
                    : openTasks.length > 0
                    ? 'On schedule'
                    : 'All caught up'
                }
                tone={
                  overdueTasks.length > 0
                    ? 'danger'
                    : dueTodayTasks.length > 0
                    ? 'warning'
                    : 'nominal'
                }
                icon={
                  <CheckSquare
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                }
                className="col-span-2 sm:col-span-1"
              />
            </div>
          </section>

          {/* F. QUICK ACTIONS — 6 Primary Creator Shortcuts */}
          <section aria-label="Quick Actions">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    type="button"
                    onClick={action.onClick}
                    className={`${SURFACE_TOKENS.cardInteractive} p-3.5 text-start flex flex-col justify-between gap-2.5 min-h-[88px] cursor-pointer group focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-primary)] group-hover:border-[var(--cf-primary-border)] group-hover:bg-[var(--cf-primary-soft)] transition-colors">
                        <Icon
                          className="h-4 w-4"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[var(--cf-text-muted)] opacity-0 group-hover:opacity-100 transition-opacity rtl:rotate-180"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {action.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--cf-text-muted)] truncate">
                        {action.detail}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* C. CREATOR WORKFLOW OVERVIEW — 8-Stage Pipeline for Spotlight Project */}
          <SectionPanel
            title="Creator Workflow Overview"
            subtitle={
              spotlightProject
                ? `Active pipeline for "${spotlightProject.title}" — click any stage to jump directly into its studio.`
                : 'Select or create a project to inspect its 8-stage creative pipeline.'
            }
            headerAction={
              spotlightProject ? (
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    label={`${spotlightCompletedCount}/8 stages verified`}
                    tone={spotlightCompletedCount === 8 ? 'success' : 'primary'}
                  />
                  <button
                    type="button"
                    onClick={() => onInspectProject(spotlightProject.id)}
                    className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                  >
                    <Eye
                      className="h-3.5 w-3.5"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                    <span>Inspect</span>
                  </button>
                </div>
              ) : undefined
            }
          >
            {spotlightProject ? (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-semibold text-[var(--cf-text-primary)] truncate">
                        {spotlightProject.title}
                      </h3>
                      <StatusBadge
                        label={spotlightProject.status}
                        tone={getProjectStatusTone(spotlightProject.status)}
                      />
                    </div>
                    <MetadataRow
                      highlightFirst
                      items={[
                        spotlightProject.primaryPlatform,
                        spotlightProject.projectType,
                        spotlightProject.aspectRatio,
                        `Updated ${spotlightProject.updatedAt}`,
                      ]}
                    />
                  </div>
                  <div className="w-full sm:w-44 shrink-0">
                    <ProgressBar
                      value={spotlightCompletionPct}
                      label="Verified progress"
                      showValue
                      size="sm"
                      tone={
                        spotlightCompletionPct === 100 ? 'success' : 'primary'
                      }
                    />
                  </div>
                </div>

                {/* 8 Connected Workflow Stages */}
                <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
                  {spotlightStages.map((ev, idx) => {
                    const isComplete = ev.readiness === 'complete';
                    const isCurrent = ev.isCurrent;
                    const isInProgress = ev.readiness === 'in-progress';
                    const stateLabel = isComplete
                      ? 'Done'
                      : isCurrent
                      ? 'Current'
                      : isInProgress
                      ? 'Active'
                      : 'Upcoming';

                    return (
                      <button
                        key={ev.stage}
                        type="button"
                        onClick={() => {
                          onSelectActiveProject(spotlightProject.id, false);
                          onNavigate(STAGE_TO_PAGE[ev.stage]);
                        }}
                        aria-current={isCurrent ? 'step' : undefined}
                        title={`${ev.stage}: ${ev.evidence}`}
                        className={`rounded-[var(--cf-radius-md)] border p-3 text-start transition-colors cursor-pointer flex flex-col justify-between gap-2 min-w-0 focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                          isCurrent
                            ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)]'
                            : isComplete
                            ? 'bg-[var(--cf-bg-elevated)] border-[var(--cf-success-border)] hover:bg-[var(--cf-bg-surface)]'
                            : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] hover:bg-[var(--cf-bg-surface)] hover:border-[var(--cf-border-default)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] font-medium text-[var(--cf-text-muted)]">
                            0{idx + 1}
                          </span>
                          {isComplete ? (
                            <Check
                              className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-label="Completed"
                            />
                          ) : isCurrent ? (
                            <CircleDot
                              className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-label="Current stage"
                            />
                          ) : isInProgress ? (
                            <Clock
                              className="h-3.5 w-3.5 text-[var(--cf-warning)] shrink-0"
                              strokeWidth={ICON_STROKE_WIDTH}
                              aria-label="In progress"
                            />
                          ) : (
                            <span
                              className="h-2 w-2 rounded-full bg-[var(--cf-border-strong)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold truncate ${
                              isCurrent
                                ? 'text-[var(--cf-primary-text)]'
                                : 'text-[var(--cf-text-primary)]'
                            }`}
                          >
                            {ev.stage}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--cf-text-muted)] truncate">
                            {stateLabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <EmptyState
                title="No active project pipeline yet"
                description="Create a project to track progress across all 8 stages from Idea to Analytics."
                actionLabel="Create Project"
                onAction={onStartNewProject}
              />
            )}
          </SectionPanel>

          {/* MAIN WORKSPACE SPLIT: Recent Projects + Upcoming Work & Operational Insights */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* D. RECENT PROJECTS (7 cols on xl) */}
            <div className="xl:col-span-7 space-y-6">
              <SectionPanel
                title="Recent Projects"
                subtitle="Your active content workspaces ordered by pinned priority and latest update."
                headerAction={
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                  >
                    <span>View All Projects</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                }
              >
                {sortedRecentProjects.length === 0 ? (
                  <EmptyState
                    title="No projects created yet"
                    description="Start your first project to organize scripts, media assets, designs, and publishing checklists in one workspace."
                    actionLabel="Create Project"
                    onAction={onStartNewProject}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {sortedRecentProjects.map((project) => {
                      const isSpotlight = spotlightProject?.id === project.id;
                      const assoc = getProjectAssociations(project, evalCtx);
                      const stages = evaluateProjectWorkflow(project, evalCtx);
                      const verifiedCount = stages.filter(
                        (s) => s.readiness === 'complete'
                      ).length;
                      const pct = computeProjectCompletion(project, evalCtx);

                      return (
                        <article
                          key={project.id}
                          className={`group rounded-[var(--cf-radius-md)] border p-4 flex flex-col justify-between transition-colors ${
                            isSpotlight
                              ? 'border-[var(--cf-primary-border)] bg-[var(--cf-bg-elevated)]'
                              : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-default)] hover:bg-[var(--cf-bg-surface)]'
                          }`}
                        >
                          <div>
                            <ProjectCardThumbnail
                              project={project}
                              coverUrl={assoc.coverAsset?.previewUrl}
                            />

                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start gap-1.5 min-w-0">
                                  {project.isPinned && (
                                    <Pin
                                      className="mt-0.5 h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0"
                                      strokeWidth={ICON_STROKE_WIDTH}
                                      aria-label="Pinned project"
                                    />
                                  )}
                                  <h3 className="text-sm font-semibold leading-snug text-[var(--cf-text-primary)] line-clamp-2">
                                    {project.title}
                                  </h3>
                                </div>
                                <MetadataRow
                                  className="mt-1"
                                  items={[
                                    project.projectType,
                                    project.primaryPlatform,
                                    project.workflowStage,
                                  ]}
                                />
                              </div>
                              <StatusBadge
                                label={project.status}
                                tone={getProjectStatusTone(project.status)}
                                showDefaultIcon={false}
                              />
                            </div>

                            <div className="mt-3.5 space-y-1.5">
                              <ProgressBar
                                value={pct}
                                label={`${verifiedCount}/8 stages verified`}
                                showValue
                                size="sm"
                                tone={pct === 100 ? 'success' : 'primary'}
                              />
                              <div className="text-[11px] text-[var(--cf-text-muted)]">
                                Updated {project.updatedAt}
                              </div>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectProject(project.id)}
                              className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                            >
                              <Eye
                                className="h-3.5 w-3.5"
                                strokeWidth={ICON_STROKE_WIDTH}
                                aria-hidden="true"
                              />
                              <span>Details</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectActiveProject(project.id, true)
                              }
                              className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                            >
                              <span>Continue</span>
                              <ArrowRight
                                className="h-3.5 w-3.5 rtl:rotate-180"
                                strokeWidth={ICON_STROKE_WIDTH}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </SectionPanel>

              {/* RECENT ACTIVITY — Real Workspace Activity Feed */}
              <SectionPanel
                title="Recent Workspace Activity"
                subtitle="Latest updates derived directly from your projects, scripts, planner, ideas, and media."
                headerAction={
                  <button
                    type="button"
                    onClick={() => onNavigate('productivity')}
                    className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                  >
                    <span>Productivity Hub</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </button>
                }
              >
                {recentActivity.length === 0 ? (
                  <p className="text-xs text-[var(--cf-text-muted)] py-4 text-center">
                    No recorded activity yet. Create a project, save a script, or upload a media asset to begin.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--cf-border-subtle)]">
                    {recentActivity.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.projectId) {
                            onSelectActiveProject(item.projectId, false);
                          }
                          onNavigate(item.targetPage);
                        }}
                        className="w-full py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-start hover:bg-[var(--cf-bg-surface)]/70 rounded-[var(--cf-radius-sm)] px-2 -mx-2 transition-colors cursor-pointer"
                      >
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)]">
                            {item.kind === 'media' ? (
                              <ImageIcon
                                className="h-3.5 w-3.5"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            ) : item.kind === 'planner' ? (
                              <CalendarRange
                                className="h-3.5 w-3.5"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            ) : item.kind === 'idea' ? (
                              <Lightbulb
                                className="h-3.5 w-3.5"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            ) : item.kind === 'script-version' ? (
                              <FileText
                                className="h-3.5 w-3.5"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            ) : (
                              <Activity
                                className="h-3.5 w-3.5"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-sm font-medium text-[var(--cf-text-primary)] truncate">
                              {item.title}
                            </div>
                            <div className="text-xs text-[var(--cf-text-muted)] truncate">
                              {item.detail}
                            </div>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)] shrink-0">
                          {item.dateLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </SectionPanel>
            </div>

            {/* RIGHT COLUMN (5 cols on xl): E. Upcoming Work + G. Honest Productivity Insights */}
            <div className="xl:col-span-5 space-y-6">
              {/* E. UPCOMING WORK — Unified Planner Items & Open Tasks */}
              <SectionPanel
                title="Upcoming Work"
                subtitle="Deadlines across your open tasks and scheduled planner items."
                headerAction={
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onNavigate('productivity')}
                      className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                    >
                      Tasks
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('planner')}
                      className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                    >
                      Planner
                    </button>
                  </div>
                }
              >
                {unifiedUpcomingWork.length === 0 ? (
                  <div className="py-6 text-center space-y-3">
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      No upcoming tasks or scheduled content slots right now.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('productivity')}
                        className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                      >
                        Add Task
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('planner')}
                        className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`}
                      >
                        Schedule Content
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--cf-border-subtle)]">
                    {unifiedUpcomingWork.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onNavigate(entry.targetPage)}
                        className="w-full py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-start hover:bg-[var(--cf-bg-surface)]/70 rounded-[var(--cf-radius-sm)] px-2 -mx-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs sm:text-sm font-medium text-[var(--cf-text-primary)] truncate">
                              {entry.title}
                            </span>
                          </div>
                          <MetadataRow
                            items={[
                              entry.source === 'task' ? 'Task' : 'Planner',
                              entry.meta,
                            ]}
                          />
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <StatusBadge
                              label={entry.statusLabel}
                              tone={entry.statusTone}
                              showDefaultIcon={false}
                            />
                            {entry.priority && (
                              <PriorityBadge priority={entry.priority} />
                            )}
                          </div>
                        </div>
                        <div className="text-end shrink-0">
                          <div
                            className={`text-xs font-mono tabular-nums font-medium ${
                              entry.isOverdue
                                ? 'text-[var(--cf-danger-text)]'
                                : entry.isToday
                                ? 'text-[var(--cf-warning-text)]'
                                : 'text-[var(--cf-text-secondary)]'
                            }`}
                          >
                            {entry.date}
                          </div>
                          <div className="text-[11px] text-[var(--cf-text-muted)]">
                            {entry.isOverdue
                              ? 'Overdue'
                              : entry.isToday
                              ? 'Today'
                              : 'Upcoming'}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </SectionPanel>

              {/* G. HONEST PRODUCTIVITY INSIGHTS — Strictly Data-Backed */}
              <SectionPanel
                title="Productivity Insights"
                subtitle="Operational signals derived directly from your workspace data."
                headerAction={
                  <button
                    type="button"
                    onClick={() => onNavigate('analytics')}
                    className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
                  >
                    <BarChart3
                      className="h-3.5 w-3.5"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                    <span>Analytics Lab</span>
                  </button>
                }
              >
                {!hasOperationalInsights ? (
                  <div className="py-5 text-center space-y-2">
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      Operational insights appear automatically as you add projects, tasks, publishing records, or analytics snapshots.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Deadline Health Insight */}
                    <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {overdueTasks.length > 0 ? (
                          <AlertCircle
                            className="h-4 w-4 text-[var(--cf-danger)] mt-0.5 shrink-0"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--cf-success)] mt-0.5 shrink-0"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                            {overdueTasks.length > 0
                              ? `${overdueTasks.length} overdue task${overdueTasks.length === 1 ? '' : 's'} need attention`
                              : openTasks.length > 0
                              ? 'All open tasks are on schedule'
                              : 'Task queue is clear'}
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                            {overdueTasks.length > 0
                              ? 'Review overdue items in Task Manager to keep your publishing dates intact.'
                              : dueTodayTasks.length > 0
                              ? `${dueTodayTasks.length} task${dueTodayTasks.length === 1 ? '' : 's'} scheduled for completion today.`
                              : `${openTasks.length} open task${openTasks.length === 1 ? '' : 's'} across ${activeCampaignsCount} active campaign${activeCampaignsCount === 1 ? '' : 's'}.`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('productivity')}
                        className="text-xs font-medium text-[var(--cf-primary-text)] hover:underline shrink-0 cursor-pointer"
                      >
                        Open
                      </button>
                    </div>

                    {/* Pipeline Concentration Insight */}
                    {stageConcentration && (
                      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Sparkles
                            className="h-4 w-4 text-[var(--cf-primary)] mt-0.5 shrink-0"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                              Pipeline focus: {stageConcentration.stage} stage
                            </div>
                            <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                              {stageConcentration.count} of {activeProjects.length} active project
                              {activeProjects.length === 1 ? '' : 's'} currently sit in{' '}
                              {stageConcentration.stage}.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(STAGE_TO_PAGE[stageConcentration.stage])
                          }
                          className="text-xs font-medium text-[var(--cf-primary-text)] hover:underline shrink-0 cursor-pointer"
                        >
                          Go
                        </button>
                      </div>
                    )}

                    {/* Publishing & Analytics Data Coverage */}
                    <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Send
                          className="h-4 w-4 text-[var(--cf-info)] mt-0.5 shrink-0"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                            Publishing &amp; Analytics records
                          </div>
                          <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                            {publishingHistory.length} publish log
                            {publishingHistory.length === 1 ? '' : 's'} ·{' '}
                            {analyticsSnapshots.length} recorded analytics snapshot
                            {analyticsSnapshots.length === 1 ? '' : 's'} ·{' '}
                            {mediaAssets.length} media asset
                            {mediaAssets.length === 1 ? '' : 's'}.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('publish-center')}
                        className="text-xs font-medium text-[var(--cf-primary-text)] hover:underline shrink-0 cursor-pointer"
                      >
                        Publish
                      </button>
                    </div>
                  </div>
                )}
              </SectionPanel>
            </div>
          </div>
        </>
      )}

      <DemoDataBanner
        label={hasSampleRecords ? 'Local Sample Workspace' : 'Live Workspace'}
        description={
          hasSampleRecords
            ? 'Workspace includes sample projects stored locally in your browser (creatorflow_workspace_v2). Every metric below is calculated live from your real workspace records.'
            : 'All metrics, workflow stages, upcoming work, and activity below reflect your live workspace records.'
        }
        viewState={viewState}
        onChangeViewState={setViewState}
        onResetSampleData={onResetSampleData}
      />
    </div>
  );
};
