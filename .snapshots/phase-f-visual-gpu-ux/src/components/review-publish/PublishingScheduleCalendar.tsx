import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
} from 'lucide-react';
import type {
  PlannerItem,
  Project,
  ReviewContentItem,
  ReviewWorkflowStatus,
} from '../../types/creatorflow';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface PublishingScheduleCalendarProps {
  reviewItems: ReviewContentItem[];
  plannerItems: PlannerItem[];
  projects: Project[];
  onOpenItem: (reviewItemId: string, targetTab?: 'review-workspace' | 'publish-center') => void;
}

type CalendarViewMode = 'month' | 'week' | 'agenda';

interface ScheduledEntry {
  id: string;
  reviewItemId: string;
  title: string;
  projectTitle: string;
  platform: string;
  status: ReviewWorkflowStatus;
  dateIso: string; // YYYY-MM-DD
  timeLabel?: string;
  source: 'review' | 'planner';
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizeIsoDate(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return toLocalIsoDate(parsed);
}

const STATUS_DOT: Record<ReviewWorkflowStatus, string> = {
  Draft: 'bg-[var(--cf-text-muted)]',
  'In Review': 'bg-cyan-500',
  'Changes Requested': 'bg-rose-500',
  Approved: 'bg-violet-500',
  'Ready to Publish': 'bg-emerald-500',
  Published: 'bg-emerald-400',
};

export const PublishingScheduleCalendar: React.FC<PublishingScheduleCalendarProps> = ({
  reviewItems,
  plannerItems,
  projects,
  onOpenItem,
}) => {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });

  const todayIso = useMemo(() => toLocalIsoDate(new Date()), []);

  const { scheduledEntries, unscheduledItems, entriesByDate, conflictDates } = useMemo(() => {
    const scheduled: ScheduledEntry[] = [];
    const unscheduled: ReviewContentItem[] = [];

    for (const item of reviewItems) {
      const projTitle =
        projects.find((p) => p.id === item.projectId)?.title || 'Workspace Project';
      const reviewDate = normalizeIsoDate(item.plannedPublishDate);

      if (reviewDate) {
        scheduled.push({
          id: item.id,
          reviewItemId: item.id,
          title: item.title,
          projectTitle: projTitle,
          platform: item.activePackagePlatform || item.targetPlatform,
          status: item.status,
          dateIso: reviewDate,
          timeLabel: item.plannedPublishTime || undefined,
          source: 'review',
        });
      } else {
        const linkedPlanner = plannerItems.find(
          (pi) => pi.projectId === item.projectId && normalizeIsoDate(pi.plannedDate)
        );
        const plannerDate = normalizeIsoDate(linkedPlanner?.plannedDate);
        if (plannerDate) {
          scheduled.push({
            id: `${item.id}-planner`,
            reviewItemId: item.id,
            title: item.title,
            projectTitle: projTitle,
            platform: item.activePackagePlatform || item.targetPlatform,
            status: item.status,
            dateIso: plannerDate,
            timeLabel: linkedPlanner?.plannedTime || undefined,
            source: 'planner',
          });
        } else {
          unscheduled.push(item);
        }
      }
    }

    const byDate = new Map<string, ScheduledEntry[]>();
    for (const entry of scheduled) {
      const existing = byDate.get(entry.dateIso) || [];
      existing.push(entry);
      byDate.set(entry.dateIso, existing);
    }

    const conflicts = new Set<string>();
    byDate.forEach((list, dateKey) => {
      if (list.length > 1) {
        conflicts.add(dateKey);
      }
    });

    scheduled.sort((a, b) => a.dateIso.localeCompare(b.dateIso));

    return {
      scheduledEntries: scheduled,
      unscheduledItems: unscheduled,
      entriesByDate: byDate,
      conflictDates: conflicts,
    };
  }, [reviewItems, plannerItems, projects]);

  const monthCells = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);

    const cells: Array<{ date: Date; iso: string; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(
        gridStart.getFullYear(),
        gridStart.getMonth(),
        gridStart.getDate() + i
      );
      cells.push({
        date: cellDate,
        iso: toLocalIsoDate(cellDate),
        inMonth: cellDate.getMonth() === month,
      });
    }
    return cells;
  }, [anchorDate]);

  const weekCells = useMemo(() => {
    const startOfWeek = new Date(
      anchorDate.getFullYear(),
      anchorDate.getMonth(),
      anchorDate.getDate() - anchorDate.getDay()
    );
    const cells: Array<{ date: Date; iso: string }> = [];
    for (let i = 0; i < 7; i++) {
      const cellDate = new Date(
        startOfWeek.getFullYear(),
        startOfWeek.getMonth(),
        startOfWeek.getDate() + i
      );
      cells.push({ date: cellDate, iso: toLocalIsoDate(cellDate) });
    }
    return cells;
  }, [anchorDate]);

  const shiftPeriod = (direction: -1 | 1) => {
    if (viewMode === 'week') {
      setAnchorDate(
        (prev) => new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + direction * 7)
      );
    } else {
      setAnchorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + direction, 1));
    }
  };

  const periodHeading = useMemo(() => {
    if (viewMode === 'week') {
      const first = weekCells[0]?.date;
      const last = weekCells[6]?.date;
      if (first && last) {
        return `${first.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        })} – ${last.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`;
      }
    }
    return anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [anchorDate, viewMode, weekCells]);

  return (
    <div className="space-y-4">
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-[var(--cf-info-text)]" />
              <span>Publishing Target Schedule</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Target release dates from your Review Center packages and linked Content Planner
              entries. All releases remain manual publishing handoffs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period Navigation */}
            {viewMode !== 'agenda' && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-1">
                <button
                  type="button"
                  onClick={() => shiftPeriod(-1)}
                  aria-label="Previous period"
                  className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg p-1.5 text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                </button>
                <span className="px-2 text-xs font-semibold text-[var(--cf-text-primary)] min-w-[120px] sm:min-w-[130px] text-center">
                  {periodHeading}
                </span>
                <button
                  type="button"
                  onClick={() => shiftPeriod(1)}
                  aria-label="Next period"
                  className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] rounded-lg p-1.5 text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setAnchorDate(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Today
            </button>

            <div
              role="group"
              aria-label="Calendar view mode"
              className="inline-flex items-center rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-1"
            >
              {(['month', 'week', 'agenda'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`inline-flex items-center justify-center min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    viewMode === mode
                      ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)]'
                      : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Same-day overlap notice */}
        {conflictDates.size > 0 && (
          <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-warning-text)] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {conflictDates.size} date{conflictDates.size === 1 ? '' : 's'} have multiple
              scheduled releases. Click any item to adjust its target release slot.
            </span>
          </div>
        )}

        {/* MONTH VIEW */}
        {viewMode === 'month' && (
          <div className="overflow-x-auto">
            <div className="min-w-[640px] space-y-1.5">
              <div className="grid grid-cols-7 gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
                {WEEKDAY_LABELS.map((day) => (
                  <div key={day} className="px-2 py-1 text-start">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthCells.map((cell) => {
                  const items = entriesByDate.get(cell.iso) || [];
                  const isToday = cell.iso === todayIso;
                  const hasOverlap = conflictDates.has(cell.iso);

                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[92px] rounded-xl border p-2 flex flex-col gap-1 transition-colors ${
                        isToday
                          ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]/50'
                          : cell.inMonth
                          ? 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                          : 'border-[var(--cf-border-subtle)]/50 bg-[var(--cf-bg-inset)]/40 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span
                          className={`font-mono ${
                            isToday
                              ? 'font-bold text-[var(--cf-primary-text)]'
                              : 'text-[var(--cf-text-secondary)]'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                        {hasOverlap && (
                          <span
                            title="Multiple items targeted on this date"
                            className="rounded px-1 text-[9px] font-mono bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border border-[var(--cf-warning-border)]"
                          >
                            {items.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 flex-1 overflow-hidden">
                        {items.slice(0, 2).map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => onOpenItem(entry.reviewItemId, 'review-workspace')}
                            className="w-full rounded-md border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-1.5 py-1 text-start text-[10px] hover:border-[var(--cf-primary-border)] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                  STATUS_DOT[entry.status]
                                }`}
                              />
                              <span className="truncate font-medium text-[var(--cf-text-primary)]">
                                {entry.title}
                              </span>
                            </div>
                            <div className="truncate font-mono text-[9px] text-[var(--cf-text-muted)]">
                              {entry.platform}
                              {entry.timeLabel ? ` · ${entry.timeLabel}` : ''}
                            </div>
                          </button>
                        ))}
                        {items.length > 2 && (
                          <div className="text-[10px] font-mono text-[var(--cf-info-text)] px-1">
                            +{items.length - 2} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* WEEK VIEW */}
        {viewMode === 'week' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5">
            {weekCells.map((cell) => {
              const items = entriesByDate.get(cell.iso) || [];
              const isToday = cell.iso === todayIso;
              return (
                <div
                  key={cell.iso}
                  className={`rounded-xl border p-3 min-h-[160px] flex flex-col gap-2 ${
                    isToday
                      ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]/50'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-1.5">
                    <span className="text-[11px] font-semibold text-[var(--cf-text-secondary)]">
                      {WEEKDAY_LABELS[cell.date.getDay()]}
                    </span>
                    <span
                      className={`text-xs font-mono ${
                        isToday
                          ? 'font-bold text-[var(--cf-primary-text)]'
                          : 'text-[var(--cf-text-muted)]'
                      }`}
                    >
                      {cell.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-[11px] text-[var(--cf-text-muted)]">
                      Open slot
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {items.map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => onOpenItem(entry.reviewItemId, 'review-workspace')}
                          className="w-full rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] p-2 text-start space-y-1 hover:border-[var(--cf-primary-border)] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5 text-[10px] font-mono text-[var(--cf-info-text)]">
                            <span
                              className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                STATUS_DOT[entry.status]
                              }`}
                            />
                            <span className="truncate">{entry.platform}</span>
                          </div>
                          <div className="text-xs font-medium text-[var(--cf-text-primary)] line-clamp-2">
                            {entry.title}
                          </div>
                          <div className="text-[10px] font-mono text-[var(--cf-text-muted)]">
                            {entry.timeLabel || entry.status}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* AGENDA VIEW */}
        {viewMode === 'agenda' && (
          <div className="space-y-2.5">
            {scheduledEntries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] p-8 text-center space-y-2">
                <CalendarIcon className="h-6 w-6 text-[var(--cf-text-muted)] mx-auto" />
                <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  No dated publishing targets yet
                </div>
                <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
                  Open any review item in Publish Center to set a target release date and optional
                  sync to your Content Planner.
                </p>
              </div>
            ) : (
              scheduledEntries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1 text-[var(--cf-info-text)] font-semibold">
                        <Clock className="h-3 w-3" />
                        {entry.dateIso}
                        {entry.timeLabel ? ` · ${entry.timeLabel}` : ''}
                      </span>
                      <span className="text-[var(--cf-text-muted)]">·</span>
                      <span className="text-[var(--cf-text-secondary)]">{entry.platform}</span>
                      <span className="text-[var(--cf-text-muted)]">·</span>
                      <span className="inline-flex items-center gap-1 text-[var(--cf-text-primary)]">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[entry.status]}`}
                        />
                        {entry.status}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                      {entry.title}
                    </div>
                    <div className="text-xs text-[var(--cf-text-muted)]">
                      Project: {entry.projectTitle}
                      {entry.source === 'planner' ? ' · Date from Content Planner' : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenItem(entry.reviewItemId, 'review-workspace')}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      Review
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenItem(entry.reviewItemId, 'publish-center')}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Publish Package</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* Unscheduled Review Items Shelf */}
      {unscheduledItems.length > 0 && (
        <section className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--cf-text-primary)]">
              Unscheduled Queue ({unscheduledItems.length})
            </span>
            <span className="text-[var(--cf-text-muted)]">
              Set a target date in Publish Center to place items on the calendar
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unscheduledItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenItem(item.id, 'publish-center')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-primary-border)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] transition-colors cursor-pointer"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[item.status]}`} />
                <span className="font-medium truncate max-w-[180px]">{item.title}</span>
                <span className="font-mono text-[10px] text-[var(--cf-text-muted)]">
                  {item.targetPlatform}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
