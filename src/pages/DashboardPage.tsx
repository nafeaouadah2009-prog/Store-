import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarDays,
  CalendarRange,
  Check,
  CheckCircle2,
  CircleDot,
  Clapperboard,
  Clock,
  Cloud,
  Eye,
  FileText,
  FolderKanban,
  HardDrive,
  Image as ImageIcon,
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
  WorkflowStage,
} from '../types/creatorflow';
import type { AppwriteAuthUser } from '../lib/appwriteClient';
import { useI18n } from '../i18n';
import { EmptyState } from '../components/ui/StateViews';
import {
  KpiTile,
  MetadataRow,
  SectionPanel,
} from '../components/ui/WorkspacePrimitives';
import {
  ProgressBar,
  StatusBadge,
  type PriorityLevel,
} from '../components/ui/DataDisplay';
import { STAGE_TO_PAGE } from '../components/ui/WorkflowProgressBar';
import {
  CREATIVE_ACCENT_TOKENS,
  ICON_STROKE_WIDTH,
  PAGE_ACCENT_MAP,
  STAGE_ACCENT_MAP,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
  type SemanticTone,
} from '../styles/designTokens';
import {
  computeProjectCompletion,
  evaluateProjectWorkflow,
  getProjectAssociations,
  getTodayIsoDate,
} from '../utils/projectMetrics';
import { CreativePrismStage3D } from '../components/visuals/CreativePrismStage3D';
import { LottieMotionBadge } from '../components/visuals/LottieMotionBadge';
import { StaggerCard, StaggerGrid } from '../components/visuals/MotionPrimitives';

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

const ProjectCardThumbnail: React.FC<{
  project: Project;
  coverUrl?: string | null;
}> = ({ project, coverUrl }) => {
  const [imgFailed, setImgFailed] = useState(false);
  if (!coverUrl || imgFailed) return null;

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] mb-3">
      <img
        src={coverUrl}
        alt={project.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
    </div>
  );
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
  creatorTasks = [],
  authUser,
  onNavigate,
  onSelectActiveProject,
  onInspectProject,
  onStartNewProject,
  onOpenAuthModal,
}) => {
  const {
    isRtl,
    dict,
    formatDate,
    formatNumber,
    getGreeting,
    getStageLabel,
    getStatusLabel,
  } = useI18n();

  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const readableDate = useMemo(() => formatDate(todayIso), [formatDate, todayIso]);
  const greeting = getGreeting();
  const firstName =
    creatorName.trim().split(/\s+/)[0] || (isRtl ? 'مبدع' : 'Creator');

  const evalCtx = useMemo(
    () => ({ ideas, plannerItems, mediaAssets }),
    [ideas, plannerItems, mediaAssets]
  );

  const activeProjects = useMemo(
    () => projects.filter((p) => !p.isArchived),
    [projects]
  );

  const publishedOrReadyCount = useMemo(
    () =>
      activeProjects.filter(
        (p) => p.status === 'Published' || p.status === 'Ready to Publish'
      ).length,
    [activeProjects]
  );

  const totalRecordedViews = useMemo(
    () =>
      analyticsSnapshots.reduce(
        (sum, snap) => sum + (Number(snap.metrics?.views) || 0),
        0
      ),
    [analyticsSnapshots]
  );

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

  // Recommend the earliest unfinished stage on the active project, or its current stage
  const recommendedStageEval = useMemo(() => {
    if (spotlightStages.length === 0) return null;
    const currentEval = spotlightStages.find((s) => s.isCurrent);
    if (currentEval && currentEval.readiness !== 'complete') return currentEval;
    return (
      spotlightStages.find((s) => s.readiness !== 'complete') ||
      currentEval ||
      spotlightStages[0]
    );
  }, [spotlightStages]);

  const sortedRecentProjects = useMemo(() => {
    return [...activeProjects]
      .sort((a, b) => {
        if (Boolean(b.isPinned) !== Boolean(a.isPinned)) {
          return b.isPinned ? 1 : -1;
        }
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      })
      .slice(0, 4);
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

  const unifiedUpcomingWork = useMemo<UnifiedUpcomingItem[]>(() => {
    const plannerEntries: UnifiedUpcomingItem[] = upcomingPlannerItems.map(
      (item) => ({
        id: `planner-${item.id}`,
        source: 'planner',
        title: item.title,
        date: item.plannedDate,
        isOverdue: Boolean(item.plannedDate && item.plannedDate < todayIso),
        isToday: item.plannedDate === todayIso,
        statusLabel: getStatusLabel(item.status),
        statusTone: getProjectStatusTone(item.status),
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
        meta: t.category,
        targetPage: 'productivity',
      }));

    return [...taskEntries, ...plannerEntries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [upcomingPlannerItems, openTasks, todayIso, getStatusLabel]);

  const creativeTools: {
    id: PageId;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = [
    {
      id: 'idea-lab',
      title: dict.nav.pages['idea-lab'].title,
      desc: dict.dashboard.quickTools.ideaLabDesc,
      icon: Lightbulb,
    },
    {
      id: 'script-studio',
      title: dict.nav.pages['script-studio'].title,
      desc: dict.dashboard.quickTools.scriptStudioDesc,
      icon: FileText,
    },
    {
      id: 'video-studio',
      title: dict.nav.pages['video-studio'].title,
      desc: dict.dashboard.quickTools.videoStudioDesc,
      icon: Clapperboard,
    },
    {
      id: 'design-studio',
      title: dict.nav.pages['design-studio'].title,
      desc: dict.dashboard.quickTools.designStudioDesc,
      icon: Palette,
    },
    {
      id: 'media-library',
      title: dict.nav.pages['media-library'].title,
      desc: dict.dashboard.quickTools.mediaLibraryDesc,
      icon: ImageIcon,
    },
    {
      id: 'ai-assistant',
      title: dict.nav.pages['ai-assistant'].title,
      desc: dict.dashboard.quickTools.aiAssistantDesc,
      icon: Bot,
    },
  ];

  const handleResumeRecommended = () => {
    if (!spotlightProject) {
      onStartNewProject();
      return;
    }
    const targetStage: WorkflowStage =
      recommendedStageEval?.stage ?? spotlightProject.workflowStage;
    onSelectActiveProject(spotlightProject.id, false);
    onNavigate(STAGE_TO_PAGE[targetStage]);
  };

  const activeStageIndex = useMemo(() => {
    if (!spotlightProject) return 0;
    const idx = spotlightStages.findIndex((s) => s.isCurrent);
    return idx >= 0 ? idx : 0;
  }, [spotlightProject, spotlightStages]);

  return (
    <div data-cf-ui="true" className="space-y-5 sm:space-y-6">
      {/* A. PERSONALIZED GREETING, INTERACTIVE 3D PRISM & SINGLE RECOMMENDED NEXT STEP HERO */}
      <section
        aria-label="Workspace Welcome"
        className={`relative overflow-hidden ${SURFACE_TOKENS.cardElevated} p-4 sm:p-6 lg:p-7 space-y-5`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[3px] cf-brand-surface"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-4">
            <div className="min-w-0 space-y-1.5">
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
                        className="h-3.5 w-3.5 text-[var(--cf-mint)]"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                      <span>{dict.common.cloudSynced}</span>
                    </>
                  ) : (
                    <>
                      <HardDrive
                        className="h-3.5 w-3.5 text-[var(--cf-cyan)]"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                      <span>{dict.dashboard.syncPrompt}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <LottieMotionBadge preset="spark" accent="purple" size={30} />
                <h1 className="cf-text-page-title">
                  {greeting}، {firstName}
                </h1>
              </div>

              <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed max-w-2xl">
                {authUser
                  ? dict.dashboard.heroSublineCloud
                  : dict.dashboard.heroSublineGuest}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onStartNewProject}
                className={`${STUDIO_TOKENS.btnSecondary} min-h-[42px]`}
              >
                <Plus
                  className="h-4 w-4 shrink-0 text-[var(--cf-cyan)]"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>{dict.common.newProject}</span>
              </button>

              <button
                type="button"
                onClick={handleResumeRecommended}
                className={`${STUDIO_TOKENS.btnPrimary} min-h-[42px]`}
              >
                <Sparkles
                  className="h-4 w-4 shrink-0"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>
                  {spotlightProject && recommendedStageEval
                    ? `${dict.dashboard.nextActionResumeLabel} ${getStageLabel(recommendedStageEval.stage, true)}`
                    : dict.common.newProject}
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <CreativePrismStage3D
              variant="compact"
              isRtl={isRtl}
              activeStageIndex={activeStageIndex}
            />
          </div>
        </div>

        {/* Highlighted Recommended Next Step Card */}
        {spotlightProject && recommendedStageEval ? (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="text-[11px] font-semibold text-[var(--cf-primary-text)]">
                {dict.dashboard.nextActionEyebrow} · {spotlightProject.title}
              </div>
              <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                {getStageLabel(recommendedStageEval.stage)} —{' '}
                <span className="font-normal text-[var(--cf-text-secondary)]">
                  {dict.stages[recommendedStageEval.stage].description}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-mono tabular-nums font-semibold text-[var(--cf-primary-text)]">
                {formatNumber(spotlightCompletionPct)}%
              </span>
              <button
                type="button"
                onClick={handleResumeRecommended}
                className={`${STUDIO_TOKENS.btnSecondary} min-h-[38px] px-3.5`}
              >
                <span>{dict.common.resume}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                {dict.dashboard.nextActionNoProjectTitle}
              </div>
              <p className="text-xs text-[var(--cf-text-muted)]">
                {dict.dashboard.nextActionNoProjectDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={onStartNewProject}
              className={`${STUDIO_TOKENS.btnPrimary} shrink-0`}
            >
              <Plus className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>{dict.common.newProject}</span>
            </button>
          </div>
        )}
      </section>

      {/* B. 4 MEANINGFUL WORKSPACE KPIS */}
      <section aria-label={isRtl ? 'ملخص الأداء' : 'Workspace Metrics'}>
        <StaggerGrid className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StaggerCard>
            <KpiTile
              label={dict.dashboard.kpiActiveProjects}
              value={formatNumber(activeProjects.length)}
              caption={
                spotlightProject
                  ? getStageLabel(spotlightProject.workflowStage, true)
                  : dict.dashboard.kpiActiveProjectsSub
              }
              tone="progress"
              accent="purple"
              icon={<FolderKanban className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />}
            />
          </StaggerCard>
          <StaggerCard>
            <KpiTile
              label={dict.dashboard.kpiScheduledWeek}
              value={formatNumber(upcomingPlannerItems.length)}
              caption={
                upcomingPlannerItems[0]
                  ? formatDate(upcomingPlannerItems[0].plannedDate, {
                      month: 'short',
                      day: 'numeric',
                    })
                  : dict.dashboard.kpiScheduledWeekSub
              }
              tone={upcomingPlannerItems.length > 0 ? 'active' : 'muted'}
              accent="cyan"
              icon={<CalendarRange className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />}
            />
          </StaggerCard>
          <StaggerCard>
            <KpiTile
              label={dict.dashboard.kpiReadyPublish}
              value={formatNumber(publishedOrReadyCount)}
              caption={dict.dashboard.kpiReadyPublishSub}
              tone={publishedOrReadyCount > 0 ? 'nominal' : 'muted'}
              accent="mint"
              icon={<Send className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />}
            />
          </StaggerCard>
          <StaggerCard>
            <KpiTile
              label={dict.dashboard.kpiRecordedViews}
              value={
                analyticsSnapshots.length > 0
                  ? formatNumber(totalRecordedViews)
                  : '—'
              }
              caption={
                analyticsSnapshots.length > 0
                  ? dict.dashboard.kpiRecordedViewsSub
                  : dict.dashboard.kpiNoViewsYet
              }
              tone={analyticsSnapshots.length > 0 ? 'nominal' : 'muted'}
              accent="pink"
              icon={<CheckCircle2 className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />}
            />
          </StaggerCard>
        </StaggerGrid>
      </section>

      {/* C. 8-STAGE INTERACTIVE CREATIVE JOURNEY FOR ACTIVE PROJECT */}
      <SectionPanel
        title={dict.dashboard.journeyTitle}
        subtitle={
          spotlightProject
            ? `${spotlightProject.title} — ${dict.dashboard.journeySubtitle}`
            : dict.dashboard.nextActionNoProjectDesc
        }
        headerAction={
          spotlightProject ? (
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                label={`${formatNumber(spotlightCompletedCount)}/8 ${dict.workflowBar.verifiedStages}`}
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
                <span>{isRtl ? 'التفاصيل' : 'Details'}</span>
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
                  <h2 className="text-sm sm:text-base font-semibold text-[var(--cf-text-primary)] truncate">
                    {spotlightProject.title}
                  </h2>
                  <StatusBadge
                    label={getStatusLabel(spotlightProject.status)}
                    tone={getProjectStatusTone(spotlightProject.status)}
                  />
                </div>
                <MetadataRow
                  highlightFirst
                  items={[
                    spotlightProject.primaryPlatform,
                    spotlightProject.projectType,
                    spotlightProject.aspectRatio,
                  ]}
                />
              </div>
              <div className="w-full sm:w-44 shrink-0">
                <ProgressBar
                  value={spotlightCompletionPct}
                  label={isRtl ? 'تقدم المشروع' : 'Verified progress'}
                  showValue
                  size="sm"
                  tone={spotlightCompletionPct === 100 ? 'success' : 'primary'}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
              {spotlightStages.map((ev, idx) => {
                const isComplete = ev.readiness === 'complete';
                const isCurrent = ev.isCurrent;
                const isInProgress = ev.readiness === 'in-progress';
                const stageTitle = getStageLabel(ev.stage, true);
                const stageAccent = CREATIVE_ACCENT_TOKENS[STAGE_ACCENT_MAP[ev.stage]];
                const stateLabel = isComplete
                  ? dict.dashboard.stageDone
                  : isCurrent || isInProgress
                  ? dict.dashboard.stageCurrent
                  : dict.dashboard.stageUpcoming;

                return (
                  <button
                    key={ev.stage}
                    type="button"
                    onClick={() => {
                      onSelectActiveProject(spotlightProject.id, false);
                      onNavigate(STAGE_TO_PAGE[ev.stage]);
                    }}
                    aria-current={isCurrent ? 'step' : undefined}
                    title={`${stageTitle}: ${ev.evidence}`}
                    className={`rounded-[var(--cf-radius-md)] border p-3 text-start transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2 min-w-0 min-h-[76px] focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                      isCurrent
                        ? `${stageAccent.softSurface} shadow-[var(--cf-shadow-xs)]`
                        : isComplete
                        ? 'bg-[var(--cf-bg-elevated)] border-[var(--cf-success-border)] hover:bg-[var(--cf-bg-surface)]'
                        : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] hover:bg-[var(--cf-bg-surface)] hover:border-[var(--cf-border-default)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full shrink-0 ${stageAccent.dot}`}
                        />
                        <span className="font-mono text-[10px] font-medium text-[var(--cf-text-muted)]">
                          0{idx + 1}
                        </span>
                      </span>
                      {isComplete ? (
                        <Check
                          className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-label={dict.dashboard.stageDone}
                        />
                      ) : isCurrent ? (
                        <CircleDot
                          className={`h-3.5 w-3.5 shrink-0 ${stageAccent.icon}`}
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-label={dict.dashboard.stageCurrent}
                        />
                      ) : isInProgress ? (
                        <Clock
                          className="h-3.5 w-3.5 text-[var(--cf-warning)] shrink-0"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-label={dict.dashboard.stageCurrent}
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
                            ? stageAccent.text
                            : 'text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {stageTitle}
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
            title={dict.dashboard.nextActionNoProjectTitle}
            description={dict.dashboard.nextActionNoProjectDesc}
            actionLabel={dict.common.newProject}
            onAction={onStartNewProject}
          />
        )}
      </SectionPanel>

      {/* D. RECENT PROJECTS + UPCOMING SCHEDULE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 sm:gap-6">
        <div className="xl:col-span-7">
          <SectionPanel
            title={dict.dashboard.recentProjectsTitle}
            headerAction={
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
              >
                <span>{dict.dashboard.recentProjectsAll}</span>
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
                title={dict.common.noProjectsYet}
                description={dict.dashboard.nextActionNoProjectDesc}
                actionLabel={dict.common.newProject}
                onAction={onStartNewProject}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {sortedRecentProjects.map((project) => {
                  const isSpotlight = spotlightProject?.id === project.id;
                  const assoc = getProjectAssociations(project, evalCtx);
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
                                  aria-hidden="true"
                                />
                              )}
                              <h3 className="text-sm font-semibold leading-snug text-[var(--cf-text-primary)] line-clamp-2">
                                {project.title}
                              </h3>
                            </div>
                            <MetadataRow
                              className="mt-1"
                              items={[
                                project.primaryPlatform,
                                getStageLabel(project.workflowStage, true),
                              ]}
                            />
                          </div>
                          <StatusBadge
                            label={getStatusLabel(project.status)}
                            tone={getProjectStatusTone(project.status)}
                            showDefaultIcon={false}
                          />
                        </div>

                        <div className="mt-3.5">
                          <ProgressBar
                            value={pct}
                            showValue
                            size="sm"
                            tone={pct === 100 ? 'success' : 'primary'}
                          />
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onInspectProject(project.id)}
                          className={`${STUDIO_TOKENS.btnGhost} min-h-[36px] px-2.5 py-1`}
                        >
                          <Eye
                            className="h-3.5 w-3.5"
                            strokeWidth={ICON_STROKE_WIDTH}
                            aria-hidden="true"
                          />
                          <span>{isRtl ? 'تفاصيل' : 'Details'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectActiveProject(project.id, true)}
                          className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1`}
                        >
                          <span>{dict.common.resume}</span>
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
        </div>

        <div className="xl:col-span-5">
          <SectionPanel
            title={dict.dashboard.upcomingScheduleTitle}
            headerAction={
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1`}
              >
                <CalendarDays
                  className="h-3.5 w-3.5"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>{dict.dashboard.openCalendar}</span>
              </button>
            }
          >
            {unifiedUpcomingWork.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-xs sm:text-sm text-[var(--cf-text-muted)]">
                  {dict.dashboard.upcomingScheduleEmpty}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('planner')}
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    {dict.nav.pages.planner.shortTitle}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('productivity')}
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    {dict.nav.pages.productivity.shortTitle}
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
                    className="w-full py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-start hover:bg-[var(--cf-bg-surface)] rounded-[var(--cf-radius-sm)] px-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs sm:text-sm font-medium text-[var(--cf-text-primary)] truncate">
                        {entry.title}
                      </div>
                      <MetadataRow items={[entry.meta]} />
                    </div>
                    <div className="text-end shrink-0 space-y-1">
                      <div
                        className={`text-xs font-mono tabular-nums font-medium ${
                          entry.isOverdue
                            ? 'text-[var(--cf-danger-text)]'
                            : entry.isToday
                            ? 'text-[var(--cf-primary-text)]'
                            : 'text-[var(--cf-text-muted)]'
                        }`}
                      >
                        {formatDate(entry.date, { month: 'short', day: 'numeric' })}
                      </div>
                      <StatusBadge
                        label={entry.statusLabel}
                        tone={entry.statusTone}
                        showDefaultIcon={false}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </SectionPanel>
        </div>
      </div>

      {/* E. CREATIVE TOOLS LAUNCHPAD */}
      <SectionPanel
        title={dict.dashboard.toolsTitle}
        subtitle={dict.dashboard.toolsSubtitle}
        accent="cyan"
      >
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {creativeTools.map((tool) => {
            const Icon = tool.icon;
            const toolAccent = CREATIVE_ACCENT_TOKENS[PAGE_ACCENT_MAP[tool.id]];
            return (
              <StaggerCard key={tool.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(tool.id)}
                  className={`w-full ${SURFACE_TOKENS.cardInteractive} p-4 text-start flex items-start gap-3.5 min-h-[78px] cursor-pointer group focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]`}
                >
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] border ${toolAccent.softSurface} transition-transform duration-150 group-hover:scale-[1.04]`}
                  >
                    <Icon
                      className="h-5 w-5"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                        {tool.title}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[var(--cf-text-muted)] opacity-0 group-hover:opacity-100 transition-opacity rtl:rotate-180 shrink-0"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-xs text-[var(--cf-text-muted)] line-clamp-2 leading-relaxed">
                      {tool.desc}
                    </p>
                  </div>
                </button>
              </StaggerCard>
            );
          })}
        </StaggerGrid>
      </SectionPanel>
    </div>
  );
};
