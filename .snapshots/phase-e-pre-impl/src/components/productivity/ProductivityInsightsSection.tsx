import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  FolderKanban,
  Megaphone,
  Workflow,
} from 'lucide-react';
import type {
  CreatorCampaign,
  CreatorTask,
  Project,
  RepurposedContentItem,
  ReviewContentItem,
  WorkflowAutomation,
  WorkflowExecutionRecord,
} from '../../types/creatorflow';
import { computeProductivityInsights } from '../../utils/productivityUtils';
import { KpiTile, SectionPanel } from '../ui/WorkspacePrimitives';
import { ProgressBar } from '../ui/DataDisplay';
import { Alert } from '../ui/FeedbackPrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface ProductivityInsightsSectionProps {
  tasks: CreatorTask[];
  projects: Project[];
  campaigns: CreatorCampaign[];
  workflows: WorkflowAutomation[];
  workflowExecutions: WorkflowExecutionRecord[];
  reviewItems: ReviewContentItem[];
  repurposedItems: RepurposedContentItem[];
}

export const ProductivityInsightsSection: React.FC<
  ProductivityInsightsSectionProps
> = ({
  tasks,
  projects,
  campaigns,
  workflows,
  workflowExecutions,
  reviewItems,
  repurposedItems,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [projectId, setProjectId] = useState<string>('all');

  const insights = useMemo(
    () =>
      computeProductivityInsights({
        tasks,
        projects,
        campaigns,
        workflows,
        workflowExecutions,
        reviewItems,
        repurposedItems,
        filter: {
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          projectId,
        },
      }),
    [
      tasks,
      projects,
      campaigns,
      workflows,
      workflowExecutions,
      reviewItems,
      repurposedItems,
      dateFrom,
      dateTo,
      projectId,
    ]
  );

  const hasAnyFilter = Boolean(dateFrom || dateTo || projectId !== 'all');

  return (
    <div data-cf-ui="true" className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className={STUDIO_TOKENS.sectionTitle}>
            Personal Productivity Insights
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--cf-text-muted)]">
            Measured exclusively from your real CreatorFlow tasks, projects, campaigns, reviews, repurposing outputs, and workflow logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--cf-text-muted)]">
            <span>From</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={`${STUDIO_TOKENS.selectField} min-h-[36px] py-1 px-2.5`}
            />
          </label>
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--cf-text-muted)]">
            <span>To</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={`${STUDIO_TOKENS.selectField} min-h-[36px] py-1 px-2.5`}
            />
          </label>
          <select
            aria-label="Filter insights by project"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className={`${STUDIO_TOKENS.selectField} min-h-[36px] py-1`}
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
                setProjectId('all');
              }}
              className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] px-3 py-1`}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          label="Task Completion"
          value={`${insights.completedTasks} / ${insights.totalTasks}`}
          caption={
            insights.completionRatePct !== null
              ? `${insights.completionRatePct}% · ${insights.overdueTasks} overdue`
              : 'No tracked tasks'
          }
          tone={insights.overdueTasks > 0 ? 'warning' : 'nominal'}
          icon={
            <CheckCircle2
              className="h-4 w-4 text-[var(--cf-success)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        />

        <KpiTile
          label="Projects Pipeline"
          value={`${insights.projectsCompleted} Published`}
          caption={`${insights.projectsInProgress} active · ${insights.projectsDraft} draft`}
          tone="progress"
          icon={
            <FolderKanban
              className="h-4 w-4 text-[var(--cf-primary)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        />

        <KpiTile
          label="Avg Completion Time"
          value={
            insights.avgCompletionMinutesTracked !== null
              ? `${insights.avgCompletionMinutesTracked} min`
              : '—'
          }
          caption={
            insights.trackedCompletedTaskCount > 0
              ? `${insights.trackedCompletedTaskCount} tracked task(s)`
              : 'No tracked minutes yet'
          }
          tone="muted"
          icon={
            <Clock
              className="h-4 w-4 text-[var(--cf-info)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        />

        <KpiTile
          label="Workflow Runs"
          value={insights.workflowExecutionStats.totalRuns}
          caption={`${insights.workflowExecutionStats.successRuns} ok · ${insights.workflowExecutionStats.skippedRuns} skip · ${insights.workflowExecutionStats.errorRuns} err`}
          tone={
            insights.workflowExecutionStats.errorRuns > 0 ? 'danger' : 'active'
          }
          icon={
            <Workflow
              className="h-4 w-4 text-[var(--cf-warning)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        />
      </div>

      {/* Effort Comparison + Workload by Priority */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionPanel
          title="Effort Tracking (Estimated vs. Actual Logged)"
          padding="sm"
          headerAction={
            <Activity
              className="h-4 w-4 text-[var(--cf-primary)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
              <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
                Estimated Effort
              </p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
                {insights.estimatedTotalMinutes > 0
                  ? `${insights.estimatedTotalMinutes}m`
                  : '—'}
              </p>
              <p className="text-[11px] text-[var(--cf-text-muted)]">
                User estimate
              </p>
            </div>
            <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
              <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
                Actual Logged
              </p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
                {insights.actualTotalMinutes > 0
                  ? `${insights.actualTotalMinutes}m`
                  : '—'}
              </p>
              <p className="text-[11px] text-[var(--cf-text-muted)]">
                Tracked duration
              </p>
            </div>
            <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
              <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
                Production Output
              </p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
                {insights.productionActivityCount}
              </p>
              <p className="text-[11px] text-[var(--cf-text-muted)]">
                Done tasks + reviews + repurposes
              </p>
            </div>
          </div>
        </SectionPanel>

        <SectionPanel
          title="Open Workload by Priority"
          padding="sm"
          headerAction={
            <BarChart3
              className="h-4 w-4 text-[var(--cf-info)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        >
          <div className="space-y-3">
            {insights.workloadByPriority.map((row) => {
              const pct =
                insights.remainingTasks > 0
                  ? Math.round((row.openCount / insights.remainingTasks) * 100)
                  : 0;
              const tone =
                row.priority === 'Urgent'
                  ? 'danger'
                  : row.priority === 'High'
                  ? 'warning'
                  : row.priority === 'Medium'
                  ? 'primary'
                  : 'neutral';
              return (
                <ProgressBar
                  key={row.priority}
                  value={pct}
                  label={`${row.priority} (${row.openCount} open)`}
                  showValue
                  tone={tone}
                  size="sm"
                />
              );
            })}
          </div>
        </SectionPanel>
      </div>

      {/* Category & Project Distribution + Campaign Progress */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <SectionPanel title="Tasks by Category" padding="sm">
          {insights.workloadByCategory.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)]">
              No tasks recorded in this filter window.
            </p>
          ) : (
            <div className="space-y-2">
              {insights.workloadByCategory.map((item) => (
                <div
                  key={item.category}
                  className="flex items-center justify-between rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs"
                >
                  <span className="font-medium text-[var(--cf-text-primary)]">
                    {item.category}
                  </span>
                  <span className="font-mono tabular-nums text-[var(--cf-text-muted)]">
                    {item.openCount} open · {item.completedCount} done
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        <SectionPanel title="Workload by Project" padding="sm">
          {insights.workloadByProject.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)]">
              No project-linked tasks found.
            </p>
          ) : (
            <div className="space-y-2">
              {insights.workloadByProject.slice(0, 8).map((item) => (
                <div
                  key={item.projectId}
                  className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs"
                >
                  <span className="truncate font-medium text-[var(--cf-text-primary)]">
                    {item.projectTitle}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-[var(--cf-text-muted)]">
                    {item.openCount} open · {item.completedCount} done
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        <SectionPanel
          title="Campaign Progress"
          padding="sm"
          headerAction={
            <Megaphone
              className="h-4 w-4 text-[var(--cf-success)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          }
        >
          {insights.campaignProgressList.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)]">
              No campaigns created yet. Create a campaign to track linked task progress.
            </p>
          ) : (
            <div className="space-y-3">
              {insights.campaignProgressList.map((c) => (
                <ProgressBar
                  key={c.campaignId}
                  value={c.progressPct ?? 0}
                  label={`${c.campaignName} (${c.completedTasks}/${c.totalTasks})`}
                  showValue
                  tone="success"
                  size="sm"
                />
              ))}
            </div>
          )}
        </SectionPanel>
      </div>

      {/* Data Provenance & Transparency Notes */}
      <Alert
        tone="info"
        title="Data Transparency & Measurement Basis"
        description={
          <ul className="mt-1 space-y-1">
            {insights.dataBasisNotes.map((note, idx) => (
              <li key={`basis-${idx}`}>• {note}</li>
            ))}
          </ul>
        }
      />
    </div>
  );
};
