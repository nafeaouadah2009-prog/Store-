import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FolderKanban,
  Megaphone,
  Plus,
  Send,
  Sparkles,
  Workflow,
} from 'lucide-react';
import type {
  CreatorCampaign,
  CreatorNotification,
  CreatorTask,
  CreatorTaskCategory,
  CreatorTaskPriority,
  PageId,
  PlannerItem,
  ProductivityTabId,
  Project,
  ReviewContentItem,
  WorkflowExecutionRecord,
} from '../../types/creatorflow';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  buildCommandCenterOverview,
  getTodayIsoDate,
} from '../../utils/productivityUtils';
import {
  KpiTile,
  MetadataRow,
  SectionPanel,
} from '../ui/WorkspacePrimitives';
import {
  PriorityBadge,
  StatusBadge,
  type PriorityLevel,
} from '../ui/DataDisplay';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface CommandCenterSectionProps {
  tasks: CreatorTask[];
  projects: Project[];
  reviewItems: ReviewContentItem[];
  plannerItems: PlannerItem[];
  campaigns: CreatorCampaign[];
  workflowExecutions: WorkflowExecutionRecord[];
  notifications: CreatorNotification[];
  onQuickAddTask: (input: {
    title: string;
    priority: CreatorTaskPriority;
    category: CreatorTaskCategory;
    dueDate?: string;
    projectId?: string | null;
  }) => void;
  onToggleTaskComplete: (taskId: string) => void;
  onMarkAllNotificationsRead: () => void;
  onNavigatePage: (page: PageId, projectId?: string) => void;
  onSelectProductivityTab: (tab: ProductivityTabId) => void;
}

function mapPriority(priority: CreatorTaskPriority): PriorityLevel {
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

export const CommandCenterSection: React.FC<CommandCenterSectionProps> = ({
  tasks,
  projects,
  reviewItems,
  plannerItems,
  campaigns,
  workflowExecutions,
  notifications,
  onQuickAddTask,
  onToggleTaskComplete,
  onMarkAllNotificationsRead,
  onNavigatePage,
  onSelectProductivityTab,
}) => {
  const todayIso = getTodayIsoDate();
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] =
    useState<CreatorTaskPriority>('High');
  const [quickCategory, setQuickCategory] =
    useState<CreatorTaskCategory>('Planning');
  const [quickDueDate, setQuickDueDate] = useState(todayIso);
  const [quickProjectId, setQuickProjectId] = useState<string>('');

  const overview = buildCommandCenterOverview({
    tasks,
    projects,
    reviewItems,
    plannerItems,
    campaigns,
    workflowExecutions,
    notifications,
    todayIso,
  });

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const unreadNotifications = notifications.filter((n) => !n.read);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAddTask({
      title: quickTitle.trim(),
      priority: quickPriority,
      category: quickCategory,
      dueDate: quickDueDate || undefined,
      projectId: quickProjectId || null,
    });
    setQuickTitle('');
  };

  return (
    <div data-cf-ui="true" className="space-y-6">
      {/* Live Operational KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiTile
          label="Open Tasks"
          value={overview.summary.openTasksCount}
          caption={`${overview.summary.completedTasksToday} done today`}
          tone="progress"
        />
        <KpiTile
          label="Overdue"
          value={overview.summary.overdueCount}
          caption={
            overview.summary.overdueCount > 0 ? 'Needs triage' : 'On track'
          }
          tone={overview.summary.overdueCount > 0 ? 'danger' : 'nominal'}
        />
        <KpiTile
          label="Active Projects"
          value={overview.summary.activeProjectsCount}
          caption={`${overview.projectsNeedingAttention.length} attention`}
          tone={
            overview.projectsNeedingAttention.length > 0 ? 'warning' : 'muted'
          }
        />
        <KpiTile
          label="Awaiting Review"
          value={overview.summary.awaitingReviewCount}
          caption="Review Center"
          tone={overview.summary.awaitingReviewCount > 0 ? 'warning' : 'muted'}
        />
        <KpiTile
          label="Ready to Publish"
          value={overview.summary.readyToPublishCount}
          caption="Approved"
          tone={overview.summary.readyToPublishCount > 0 ? 'nominal' : 'muted'}
        />
        <KpiTile
          label="Active Campaigns"
          value={overview.summary.activeCampaignsCount}
          caption={`${campaigns.length} total`}
          tone="active"
          icon={<Megaphone className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />}
        />
      </div>

      {/* Quick Task Capture + Workspace Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleQuickCreate}
          className={`lg:col-span-8 ${SURFACE_TOKENS.card} p-4 sm:p-5 space-y-3.5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className={STUDIO_TOKENS.sectionTitle}>Quick Task Capture</h3>
              <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                Adds directly to your Task Manager and links with your active projects.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add an actionable creator task (e.g., Finalize thumbnail for Q2 launch video)..."
              className={`sm:col-span-6 ${STUDIO_TOKENS.inputField}`}
            />
            <select
              aria-label="Task priority"
              value={quickPriority}
              onChange={(e) =>
                setQuickPriority(e.target.value as CreatorTaskPriority)
              }
              className={`sm:col-span-2 ${STUDIO_TOKENS.selectField}`}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              aria-label="Task category"
              value={quickCategory}
              onChange={(e) =>
                setQuickCategory(e.target.value as CreatorTaskCategory)
              }
              className={`sm:col-span-2 ${STUDIO_TOKENS.selectField}`}
            >
              {TASK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!quickTitle.trim()}
              className={`sm:col-span-2 ${STUDIO_TOKENS.btnPrimary}`}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
              <span>Add Task</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--cf-text-muted)]">
              <span>Due:</span>
              <input
                type="date"
                value={quickDueDate}
                onChange={(e) => setQuickDueDate(e.target.value)}
                className={`${STUDIO_TOKENS.selectField} min-h-[34px] py-1 px-2.5`}
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[var(--cf-text-muted)]">
              <span>Project:</span>
              <select
                value={quickProjectId}
                onChange={(e) => setQuickProjectId(e.target.value)}
                className={`${STUDIO_TOKENS.selectField} min-h-[34px] py-1 px-2.5 max-w-[220px]`}
              >
                <option value="">General / No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </form>

        {/* Quick Workspace Shortcuts */}
        <div
          className={`lg:col-span-4 ${SURFACE_TOKENS.card} p-4 sm:p-5 flex flex-col justify-between gap-3`}
        >
          <div>
            <h3 className={STUDIO_TOKENS.sectionTitle}>Quick Actions</h3>
            <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
              Jump directly into connected CreatorFlow tools.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectProductivityTab('repurposing')}
              className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between px-3 py-2.5 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer min-h-[42px]`}
            >
              <span>Repurpose</span>
              <ArrowRight
                className="h-3.5 w-3.5 text-[var(--cf-primary)] rtl:rotate-180"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            </button>
            <button
              type="button"
              onClick={() => onSelectProductivityTab('smart-assistant')}
              className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between px-3 py-2.5 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer min-h-[42px]`}
            >
              <span>AI Focus</span>
              <Sparkles
                className="h-3.5 w-3.5 text-[var(--cf-info)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('publish-center')}
              className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between px-3 py-2.5 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer min-h-[42px]`}
            >
              <span>Review Center</span>
              <Send
                className="h-3.5 w-3.5 text-[var(--cf-success)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            </button>
            <button
              type="button"
              onClick={() => onSelectProductivityTab('automations')}
              className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between px-3 py-2.5 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer min-h-[42px]`}
            >
              <span>Workflows</span>
              <Workflow
                className="h-3.5 w-3.5 text-[var(--cf-warning)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Unread In-App Workflow Notifications */}
      {unreadNotifications.length > 0 && (
        <div className="rounded-[var(--cf-radius-lg)] border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-info-text)]">
              <Bell className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
              <span>
                {unreadNotifications.length} Unread In-App Notification
                {unreadNotifications.length === 1 ? '' : 's'}
              </span>
            </div>
            <button
              type="button"
              onClick={onMarkAllNotificationsRead}
              className="text-xs font-semibold text-[var(--cf-info-text)] hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          </div>
          <div className="space-y-2">
            {unreadNotifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[var(--cf-text-primary)]">
                    {n.title}:
                  </span>{' '}
                  <span className="text-[var(--cf-text-secondary)]">
                    {n.message}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)] shrink-0">
                  {n.createdAt.slice(0, 16).replace('T', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Command Center 3-Column Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Column 1: Today's Priorities & Overdue/Upcoming Deadlines */}
        <div className="lg:col-span-5 space-y-5">
          <SectionPanel
            title="Today's Priorities"
            padding="sm"
            headerAction={
              <button
                type="button"
                onClick={() => onSelectProductivityTab('tasks')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[32px] px-2 py-1`}
              >
                Manage all ({tasks.length})
              </button>
            }
          >
            {overview.todaysPriorities.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-5 text-center">
                No urgent or due-today tasks. Add a task above or apply a workflow template.
              </p>
            ) : (
              <div className="divide-y divide-[var(--cf-border-subtle)]">
                {overview.todaysPriorities.map((task) => {
                  const linkedProject = task.projectId
                    ? projectMap.get(task.projectId)
                    : null;
                  return (
                    <div
                      key={task.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-start gap-2.5"
                    >
                      <button
                        type="button"
                        aria-label={`Mark ${task.title} completed`}
                        onClick={() => onToggleTaskComplete(task.id)}
                        className="mt-0.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-success)] transition-colors cursor-pointer shrink-0"
                      >
                        {task.status === 'Completed' ? (
                          <CheckCircle2
                            className="h-4 w-4 text-[var(--cf-success)]"
                            strokeWidth={ICON_STROKE_WIDTH}
                          />
                        ) : (
                          <Circle
                            className="h-4 w-4"
                            strokeWidth={ICON_STROKE_WIDTH}
                          />
                        )}
                      </button>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-sm font-medium text-[var(--cf-text-primary)] truncate">
                          {task.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PriorityBadge priority={mapPriority(task.priority)} />
                          <MetadataRow
                            items={[
                              task.category,
                              task.dueDate ? `Due ${task.dueDate}` : null,
                              linkedProject?.title || null,
                            ]}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionPanel>

          <SectionPanel
            title={`Overdue (${overview.overdueTasks.length}) & Upcoming (7d)`}
            padding="sm"
            headerAction={
              overview.overdueTasks.length > 0 ? (
                <StatusBadge
                  label={`${overview.overdueTasks.length} overdue`}
                  tone="danger"
                  icon={
                    <AlertTriangle
                      className="h-3 w-3"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  }
                />
              ) : (
                <StatusBadge label="On schedule" tone="success" />
              )
            }
          >
            {overview.overdueTasks.length === 0 &&
            overview.upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-4 text-center">
                No overdue tasks or upcoming 7-day deadlines.
              </p>
            ) : (
              <div className="space-y-2">
                {overview.overdueTasks.slice(0, 4).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {t.title}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--cf-danger-text)]">
                        Overdue since {t.dueDate} · {t.category}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleTaskComplete(t.id)}
                      className="text-xs font-semibold text-[var(--cf-success-text)] hover:underline shrink-0 cursor-pointer"
                    >
                      Complete
                    </button>
                  </div>
                ))}
                {overview.upcomingDeadlines.slice(0, 4).map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--cf-text-primary)] truncate">
                        {t.title}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                        Due {t.dueDate} · {t.priority}
                      </div>
                    </div>
                    <Clock
                      className="h-3.5 w-3.5 text-[var(--cf-text-muted)] shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  </div>
                ))}
              </div>
            )}
          </SectionPanel>
        </div>

        {/* Column 2: Active Projects, Attention Queue & Scheduled Posts */}
        <div className="lg:col-span-4 space-y-5">
          <SectionPanel
            title="Projects & Attention Queue"
            padding="sm"
            headerAction={
              <button
                type="button"
                onClick={() => onNavigatePage('projects')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[32px] px-2 py-1`}
              >
                All projects
              </button>
            }
          >
            <div className="space-y-4">
              {overview.projectsNeedingAttention.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--cf-warning-text)]">
                    Requires Attention ({overview.projectsNeedingAttention.length})
                  </div>
                  {overview.projectsNeedingAttention
                    .slice(0, 3)
                    .map(({ project, reasons }) => (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => onNavigatePage('projects', project.id)}
                        className="w-full text-start rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-3 py-2.5 hover:opacity-95 transition-opacity cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                          {project.title}
                        </div>
                        <div className="text-[11px] text-[var(--cf-warning-text)] mt-0.5">
                          {reasons.join(' · ')}
                        </div>
                      </button>
                    ))}
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-text-secondary)]">
                  <FolderKanban
                    className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                    strokeWidth={ICON_STROKE_WIDTH}
                  />
                  <span>Active Projects ({overview.activeProjects.length})</span>
                </div>
                {overview.activeProjects.length === 0 ? (
                  <p className="text-xs text-[var(--cf-text-muted)] py-2">
                    No active projects right now.
                  </p>
                ) : (
                  overview.activeProjects.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onNavigatePage('projects', p.id)}
                      className={`${SURFACE_TOKENS.cardInteractive} w-full text-start flex items-center justify-between gap-2 px-3 py-2.5 cursor-pointer`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--cf-text-primary)] truncate">
                          {p.title}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)] truncate">
                          {p.primaryPlatform} · {p.workflowStage} · {p.status}
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[var(--cf-primary-text)] tabular-nums shrink-0">
                        {p.completionPercent}%
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </SectionPanel>

          <SectionPanel
            title="Upcoming Scheduled Posts"
            padding="sm"
            headerAction={
              <button
                type="button"
                onClick={() => onNavigatePage('planner')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[32px] px-2 py-1`}
              >
                Open Planner
              </button>
            }
          >
            {overview.upcomingScheduledPosts.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-2">
                No upcoming scheduled posts found in Content Planner or Review Center.
              </p>
            ) : (
              <div className="space-y-2">
                {overview.upcomingScheduledPosts.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2.5"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <CalendarClock
                        className="h-3.5 w-3.5 text-[var(--cf-primary)] mt-0.5 shrink-0"
                        strokeWidth={ICON_STROKE_WIDTH}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--cf-text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          {item.platform} · {item.status}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-medium text-[var(--cf-primary-text)] tabular-nums shrink-0">
                      {item.date}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionPanel>
        </div>

        {/* Column 3: Production Queue & Recent Activity */}
        <div className="lg:col-span-3 space-y-5">
          <SectionPanel
            title={`Production Queue (${overview.incompleteProductionTasks.length})`}
            padding="sm"
          >
            {overview.incompleteProductionTasks.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-2">
                No open scripting, filming, design, review, or publishing tasks.
              </p>
            ) : (
              <div className="space-y-2">
                {overview.incompleteProductionTasks.slice(0, 5).map((t) => (
                  <div
                    key={t.id}
                    className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2.5"
                  >
                    <div className="text-xs font-medium text-[var(--cf-text-primary)] truncate">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                      {t.category} · {t.status}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionPanel>

          <SectionPanel title="Recent Activity" padding="sm">
            {overview.recentActivity.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-2">
                No recent workspace activity yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--cf-border-subtle)]">
                {overview.recentActivity.slice(0, 6).map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                    <div className="font-medium text-[var(--cf-text-primary)] truncate">
                      {act.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--cf-text-muted)] flex items-center justify-between gap-2">
                      <span className="truncate">{act.detail}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {act.timestamp ? act.timestamp.slice(0, 10) : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionPanel>
        </div>
      </div>
    </div>
  );
};
