import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  Film,
  Gauge,
  Layers,
  Sliders,
} from 'lucide-react';
import type {
  PlannerItem,
  PlannerSchedulingPreferences,
} from '../../types/creatorflow';
import type { PlannerWorkloadSummary } from '../../utils/plannerUtils';
import {
  formatHumanDateShort,
  getDisplayPlatformLabel,
  PLANNER_PLATFORM_CATALOG,
} from '../../utils/plannerUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface WorkloadOverviewPanelProps {
  workload: PlannerWorkloadSummary;
  preferences: PlannerSchedulingPreferences;
  onUpdatePreferences: (next: PlannerSchedulingPreferences) => void;
  onSelectItem: (item: PlannerItem) => void;
}

const LOAD_BADGE: Record<
  PlannerWorkloadSummary['weeklyLoadLevel'],
  { label: string; className: string }
> = {
  light: {
    label: 'Light Capacity',
    className:
      'bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] border-[var(--cf-border-default)]',
  },
  balanced: {
    label: 'Balanced Pace',
    className:
      'bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] border-[var(--cf-success-border)]',
  },
  heavy: {
    label: 'Heavy Week',
    className:
      'bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border-[var(--cf-warning-border)]',
  },
  overloaded: {
    label: 'Overloaded Week',
    className:
      'bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border-[var(--cf-danger-border)]',
  },
};

export const WorkloadOverviewPanel: React.FC<WorkloadOverviewPanelProps> = ({
  workload,
  preferences,
  onUpdatePreferences,
  onSelectItem,
}) => {
  const loadBadge = LOAD_BADGE[workload.weeklyLoadLevel];

  return (
    <div className="space-y-5">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-1`}>
          <div className="flex items-center justify-between text-xs text-[var(--cf-text-muted)]">
            <span>Planned This Week</span>
            <CalendarClock className="h-4 w-4 text-[var(--cf-accent-text)]" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`${STUDIO_TOKENS.kpiValue} text-[var(--cf-text-primary)]`}>
              {workload.plannedThisWeek}
            </span>
            <span className="text-xs font-mono text-[var(--cf-text-muted)]">
              / {workload.weeklyCapacityTarget} target
            </span>
          </div>
          <div className="pt-1 flex items-center justify-between gap-2">
            <span
              className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${loadBadge.className}`}
            >
              {loadBadge.label}
            </span>
            <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
              ~{workload.estimatedHoursThisWeek}h
            </span>
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-1`}>
          <div className="flex items-center justify-between text-xs text-[var(--cf-text-muted)]">
            <span>Planned This Month</span>
            <Layers className="h-4 w-4 text-[var(--cf-primary-text)]" />
          </div>
          <div className={`${STUDIO_TOKENS.kpiValue} text-[var(--cf-text-primary)]`}>
            {workload.plannedThisMonth}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {workload.publishedCount} published total
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-1`}>
          <div className="flex items-center justify-between text-xs text-[var(--cf-text-muted)]">
            <span>Ready to Publish</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--cf-success-text)]" />
          </div>
          <div className={`${STUDIO_TOKENS.kpiValue} text-[var(--cf-success-text)]`}>
            {workload.readyToPublishItems.length}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {workload.awaitingReviewItems.length} awaiting final review
          </div>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-1`}>
          <div className="flex items-center justify-between text-xs text-[var(--cf-text-muted)]">
            <span>Overdue Tasks</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                workload.overdueItems.length > 0
                  ? 'text-[var(--cf-danger-text)]'
                  : 'text-[var(--cf-text-muted)]'
              }`}
            />
          </div>
          <div
            className={`${STUDIO_TOKENS.kpiValue} ${
              workload.overdueItems.length > 0
                ? 'text-[var(--cf-danger-text)]'
                : 'text-[var(--cf-text-primary)]'
            }`}
          >
            {workload.overdueItems.length}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {workload.upcomingDeadlines.length} due in next 7 days
          </div>
        </div>
      </div>

      {/* Overloaded Days Alert */}
      {workload.overloadedDates.length > 0 && (
        <div className="rounded-2xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[var(--cf-warning-text)]">
            <Gauge className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">
                Daily Capacity Warning ({workload.overloadedDates.length} heavy day
                {workload.overloadedDates.length > 1 ? 's' : ''})
              </div>
              <p className="opacity-90 mt-0.5">
                Days exceeding your daily max ({preferences.dailyMaxItems}/day):{' '}
                {workload.overloadedDates
                  .map(
                    (d) =>
                      `${d.date} (${d.count} items · ~${Math.round(d.estimatedMinutes / 60)}h)`
                  )
                  .join(', ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Pipeline Readiness Queues */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {(
          [
            {
              title: 'Overdue / Needs Attention',
              icon: AlertTriangle,
              iconClass: 'text-[var(--cf-danger-text)]',
              items: workload.overdueItems,
              emptyText: 'No overdue items. Schedule is on track.',
            },
            {
              title: 'Needs Script',
              icon: FileText,
              iconClass: 'text-[var(--cf-warning-text)]',
              items: workload.needsScriptItems,
              emptyText: 'All active items have script starts.',
            },
            {
              title: 'In Production',
              icon: Film,
              iconClass: 'text-[var(--cf-primary-text)]',
              items: workload.needsProductionItems,
              emptyText: 'No items waiting in production.',
            },
            {
              title: 'Ready for Publishing',
              icon: CheckCircle2,
              iconClass: 'text-[var(--cf-success-text)]',
              items: workload.readyToPublishItems,
              emptyText: 'Mark completed items Ready to queue them here.',
            },
          ] as const
        ).map((bucket) => {
          const Icon = bucket.icon;
          return (
            <section
              key={bucket.title}
              className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3 flex flex-col`}
            >
              <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
                  <Icon className={`h-4 w-4 ${bucket.iconClass}`} />
                  <span>{bucket.title}</span>
                </div>
                <span className="font-mono text-xs text-[var(--cf-accent-text)] tabular-nums">
                  {bucket.items.length}
                </span>
              </div>
              {bucket.items.length === 0 ? (
                <p className="text-xs text-[var(--cf-text-muted)] py-2">{bucket.emptyText}</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pe-1">
                  {bucket.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="w-full text-start rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] p-2.5 space-y-1 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-[var(--cf-text-muted)]">
                        <span className="text-[var(--cf-accent-text)]">
                          {getDisplayPlatformLabel(item)}
                        </span>
                        <span>{formatHumanDateShort(item.plannedDate)}</span>
                      </div>
                      <div className="text-xs font-medium text-[var(--cf-text-primary)] line-clamp-1">
                        {item.title}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Platform Distribution & Capacity Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-7 ${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
          <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
            Platform Workload Distribution
          </div>
          {workload.platformDistribution.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)]">No active items scheduled yet.</p>
          ) : (
            <div className="space-y-2.5">
              {workload.platformDistribution.map(({ platform, count }) => {
                const maxCount = Math.max(
                  1,
                  ...workload.platformDistribution.map((p) => p.count)
                );
                const pct = Math.round((count / maxCount) * 100);
                const meta = PLANNER_PLATFORM_CATALOG[platform];
                return (
                  <div key={platform} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--cf-text-primary)] font-medium flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        {meta.label}
                      </span>
                      <span className="font-mono text-[var(--cf-text-muted)]">
                        {count} item(s)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--cf-bg-surface)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${meta.dotClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`lg:col-span-5 ${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
            <Sliders className="h-4 w-4 text-[var(--cf-accent-text)]" />
            <span>Creator Capacity Thresholds</span>
          </div>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Configure your sustainable publishing pace so workload badges warn you before burnout.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label htmlFor="wl-weekly-cap" className={STUDIO_TOKENS.labelField}>
                Weekly Target (posts)
              </label>
              <input
                id="wl-weekly-cap"
                type="number"
                min={1}
                max={21}
                value={preferences.weeklyCapacityTarget}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    weeklyCapacityTarget: Math.max(
                      1,
                      Math.min(21, Number(e.target.value) || 4)
                    ),
                  })
                }
                className={`${STUDIO_TOKENS.inputField} font-mono`}
              />
            </div>
            <div>
              <label htmlFor="wl-daily-max" className={STUDIO_TOKENS.labelField}>
                Daily Max (posts)
              </label>
              <input
                id="wl-daily-max"
                type="number"
                min={1}
                max={10}
                value={preferences.dailyMaxItems}
                onChange={(e) =>
                  onUpdatePreferences({
                    ...preferences,
                    dailyMaxItems: Math.max(1, Math.min(10, Number(e.target.value) || 2)),
                  })
                }
                className={`${STUDIO_TOKENS.inputField} font-mono`}
              />
            </div>
          </div>
          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-[11px] text-[var(--cf-text-muted)] flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-[var(--cf-accent-text)] shrink-0" />
            <span>Active Timezone: {preferences.timezone}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
