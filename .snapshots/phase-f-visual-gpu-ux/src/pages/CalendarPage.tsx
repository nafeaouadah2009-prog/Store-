import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ContentLanguage,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerCampaign,
  PlannerDisplayStatus,
  PlannerItem,
  PlannerPlatformId,
  PlannerSchedulingPreferences,
  Project,
} from '../types/creatorflow';
import type { AiModelId, AiProviderStatus, AiUsageRecord } from '../types/ai';
import { EmptyState, MilestoneBanner } from '../components/ui/StateViews';
import { STUDIO_TOKENS } from '../styles/designTokens';
import { useI18n } from '../i18n';
import { PlannerItemModal } from '../components/planner/PlannerItemModal';
import { PlannerItemDetailDrawer } from '../components/planner/PlannerItemDetailDrawer';
import { SmartAiSchedulerModal } from '../components/planner/SmartAiSchedulerModal';
import { BestTimeAssistantModal } from '../components/planner/BestTimeAssistantModal';
import {
  addDaysIso,
  addMonthsIso,
  buildMonthGridCells,
  buildWeekGridCells,
  CAMPAIGN_COLOR_CLASSES,
  computeWeekLabelForDate,
  computeWorkloadSummary,
  duplicatePlannerItem,
  filterPlannerItems,
  formatHumanDateShort,
  formatHumanMonthYear,
  getDayWorkloadLevel,
  getDisplayPlatformLabel,
  getEffectivePlannerStatus,
  normalizePlannerItem,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
  PLANNER_STATUS_META,
  resolvePlannerPlatformId,
  WEEKDAY_NAMES_MON_FIRST,
  WEEKDAY_NAMES_SUN_FIRST,
} from '../utils/plannerUtils';
import { getTodayIsoDate } from '../utils/projectMetrics';

interface CalendarPageProps {
  projects: Project[];
  activeProject: Project;
  ideas: IdeaItem[];
  mediaAssets: MediaAsset[];
  plannerItems: PlannerItem[];
  campaigns: PlannerCampaign[];
  schedulingPreferences: PlannerSchedulingPreferences;
  providerStatus: AiProviderStatus | null;
  preferredModel: AiModelId;
  defaultLanguage: ContentLanguage;
  defaultNiche: string;
  startWeekOnMonday: boolean;
  onCreatePlannerItems: (items: PlannerItem[]) => void;
  onUpdatePlannerItem: (item: PlannerItem, syncLinkedProjectStatus?: boolean) => void;
  onDeletePlannerItem: (id: string) => void;
  onUpdateSchedulingPreferences: (next: PlannerSchedulingPreferences) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
  onOpenProject: (projectId: string) => void;
  onOpenPageForProject: (projectId: string | undefined, page: PageId) => void;
  onNavigate: (page: PageId) => void;
  initialOpenScheduleModal?: boolean;
  onClearInitialScheduleModal?: () => void;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({
  projects,
  activeProject,
  ideas,
  mediaAssets,
  plannerItems,
  campaigns,
  schedulingPreferences,
  providerStatus,
  preferredModel,
  defaultLanguage,
  defaultNiche,
  startWeekOnMonday,
  onCreatePlannerItems,
  onUpdatePlannerItem,
  onDeletePlannerItem,
  onUpdateSchedulingPreferences,
  onRecordAiUsage,
  onOpenProject,
  onOpenPageForProject,
  onNavigate,
  initialOpenScheduleModal = false,
  onClearInitialScheduleModal,
}) => {
  const { isRtl } = useI18n();
  const todayIso = getTodayIsoDate();
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');
  const [anchorDate, setAnchorDate] = useState<string>(todayIso);

  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'All' | PlannerPlatformId>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | PlannerDisplayStatus>('All');
  const [campaignFilter, setCampaignFilter] = useState<string>('All');

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(initialOpenScheduleModal);
  const [editingItem, setEditingItem] = useState<PlannerItem | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string>(todayIso);
  const [isSmartAiOpen, setIsSmartAiOpen] = useState(false);
  const [isBestTimeOpen, setIsBestTimeOpen] = useState(false);

  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dropDateKey, setDropDateKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialOpenScheduleModal) {
      setEditingItem(null);
      setModalDefaultDate(anchorDate);
      setIsModalOpen(true);
      onClearInitialScheduleModal?.();
    }
  }, [initialOpenScheduleModal, onClearInitialScheduleModal, anchorDate]);

  const normalizedItems = useMemo(
    () => plannerItems.map(normalizePlannerItem),
    [plannerItems]
  );

  const campaignMap = useMemo(
    () => new Map(campaigns.map((c) => [c.id, c])),
    [campaigns]
  );

  const filteredItems = useMemo(() => {
    return filterPlannerItems(normalizedItems, {
      searchQuery,
      platform: platformFilter,
      status: statusFilter,
      campaignId: campaignFilter,
      showArchived: false,
      todayIso,
    }).sort((a, b) => {
      const d = a.plannedDate.localeCompare(b.plannedDate);
      return d !== 0 ? d : (a.plannedTime || '00:00').localeCompare(b.plannedTime || '00:00');
    });
  }, [normalizedItems, searchQuery, platformFilter, statusFilter, campaignFilter, todayIso]);

  const workload = useMemo(
    () =>
      computeWorkloadSummary({
        plannerItems: normalizedItems,
        projects,
        anchorDateIso: anchorDate,
        todayIso,
        startWeekOnMonday,
        preferences: schedulingPreferences,
      }),
    [normalizedItems, projects, anchorDate, todayIso, startWeekOnMonday, schedulingPreferences]
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, PlannerItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.plannedDate) || [];
      list.push(item);
      map.set(item.plannedDate, list);
    }
    return map;
  }, [filteredItems]);

  const monthCells = useMemo(
    () => buildMonthGridCells(anchorDate, startWeekOnMonday, todayIso),
    [anchorDate, startWeekOnMonday, todayIso]
  );

  const weekCells = useMemo(
    () => buildWeekGridCells(anchorDate, startWeekOnMonday, todayIso),
    [anchorDate, startWeekOnMonday, todayIso]
  );

  const weekdayHeaders = startWeekOnMonday
    ? WEEKDAY_NAMES_MON_FIRST
    : WEEKDAY_NAMES_SUN_FIRST;

  const selectedItem = useMemo(
    () =>
      selectedItemId
        ? normalizedItems.find((i) => i.id === selectedItemId) || null
        : null,
    [normalizedItems, selectedItemId]
  );

  const navigatePeriod = (dir: -1 | 1) => {
    if (viewMode === 'month') {
      setAnchorDate((prev) => addMonthsIso(prev, dir));
    } else if (viewMode === 'week') {
      setAnchorDate((prev) => addDaysIso(prev, dir * 7));
    } else {
      setAnchorDate((prev) => addDaysIso(prev, dir));
    }
  };

  const handleDropOnDate = (itemId: string, newDate: string) => {
    const target = normalizedItems.find((i) => i.id === itemId);
    if (!target || target.plannedDate === newDate) return;
    const updated = normalizePlannerItem({
      ...target,
      plannedDate: newDate,
      weekLabel: computeWeekLabelForDate(newDate),
      updatedAt: todayIso,
    });
    onUpdatePlannerItem(updated, true);
    setFeedback(`Rescheduled "${updated.title}" to ${newDate}.`);
  };

  const openCreateModal = (dateIso?: string) => {
    setEditingItem(null);
    setModalDefaultDate(dateIso || anchorDate);
    setIsModalOpen(true);
  };

  const periodHeadline = useMemo(() => {
    if (viewMode === 'month') return formatHumanMonthYear(anchorDate);
    if (viewMode === 'week' && weekCells.length === 7) {
      return `${formatHumanDateShort(weekCells[0].dateStr)} – ${formatHumanDateShort(
        weekCells[6].dateStr
      )}`;
    }
    return formatHumanDateShort(anchorDate);
  }, [viewMode, anchorDate, weekCells]);

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    platformFilter !== 'All' ||
    statusFilter !== 'All' ||
    campaignFilter !== 'All';

  const dayItems = itemsByDate.get(anchorDate) || [];

  return (
    <div data-cf-ui="true" className="space-y-5 cf-animate-in">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className={STUDIO_TOKENS.pageTitle}>
            {isRtl ? 'تقويم النشر والجدولة' : 'Content Calendar'}
          </h1>
          <p className={STUDIO_TOKENS.pageSubtitle}>
            {isRtl
              ? 'تقويم شهري وأسبوعي ويومي متزامن مع مخطط المحتوى ومراحل عمل المشاريع. (تخطيط ومتابعة يدوية للمواعيد.)'
              : 'Interactive Month, Week, and Day calendar synced live with your Content Planner, campaigns, and workflow stages. (Manual publishing only.)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <span>{isRtl ? 'فتح المخطط الاستراتيجي' : 'Open Full Planner'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSmartAiOpen(true)}
            className={STUDIO_TOKENS.btnTertiary}
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
            <span>{isRtl ? 'جدولة ذكية' : 'AI Schedule'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBestTimeOpen(true)}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Clock className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
            <span>{isRtl ? 'أفضل الأوقات' : 'Best Times'}</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className={STUDIO_TOKENS.btnPrimary}
          >
            <Plus className="h-4 w-4" />
            <span>{isRtl ? 'جدولة محتوى' : 'Schedule Content'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <MilestoneBanner
          title={isRtl ? 'تم تحديث تقويم النشر' : 'Content Calendar Updated'}
          message={feedback}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Navigation & View Switcher */}
      <div
        className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-xl bg-[var(--cf-bg-inset)] p-1 border border-[var(--cf-border-subtle)]"
            role="group"
            aria-label={isRtl ? 'طريقة عرض التقويم' : 'Calendar view mode'}
          >
            {(['month', 'week', 'day'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`inline-flex items-center justify-center min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer ${
                  viewMode === m
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                }`}
              >
                {m === 'month'
                  ? isRtl
                    ? 'شهري'
                    : 'Month'
                  : m === 'week'
                  ? isRtl
                    ? 'أسبوعي'
                    : 'Week'
                  : isRtl
                  ? 'يومي'
                  : 'Day'}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-0.5">
            <button
              type="button"
              onClick={() => navigatePeriod(-1)}
              aria-label={isRtl ? 'الفترة السابقة' : 'Previous calendar period'}
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-lg text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(todayIso)}
              className="inline-flex items-center justify-center min-h-[36px] px-3 py-1 text-xs font-medium text-[var(--cf-accent-text)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
            >
              {isRtl ? 'اليوم' : 'Today'}
            </button>
            <button
              type="button"
              onClick={() => navigatePeriod(1)}
              aria-label="Next calendar period"
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-lg text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--cf-text-primary)] ps-1">
            <CalendarIcon className="h-4 w-4 text-[var(--cf-accent-text)]" />
            <span>{periodHeadline}</span>
          </div>

          <input
            type="date"
            aria-label="Jump calendar to date"
            value={anchorDate}
            onChange={(e) => {
              if (e.target.value) setAnchorDate(e.target.value);
            }}
            className="rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 min-h-[38px] text-xs font-mono text-[var(--cf-text-primary)] focus:border-[var(--cf-border-focus)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cf-text-secondary)]">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success-text)]" />
            <span>Confirmed</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[var(--cf-warning-text)]" />
            <span>Tentative</span>
          </span>
          {workload.overdueItems.length > 0 && (
            <span className="flex items-center gap-1 text-[var(--cf-danger-text)]">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{workload.overdueItems.length} Overdue</span>
            </span>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 flex flex-wrap items-center gap-2.5`}>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search calendar items..."
            aria-label="Search calendar items"
            className={`${STUDIO_TOKENS.inputField} ps-9`}
          />
        </div>

        <select
          aria-label="Filter calendar by platform"
          value={platformFilter}
          onChange={(e) =>
            setPlatformFilter(e.target.value as 'All' | PlannerPlatformId)
          }
          className={STUDIO_TOKENS.selectField}
        >
          <option value="All">All Platforms</option>
          {PLANNER_PLATFORM_LIST.map((p) => (
            <option key={p} value={p}>
              {PLANNER_PLATFORM_CATALOG[p].label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter calendar by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'All' | PlannerDisplayStatus)
          }
          className={STUDIO_TOKENS.selectField}
        >
          <option value="All">All Statuses</option>
          <option value="planned">Planned</option>
          <option value="in-progress">In Progress</option>
          <option value="ready">Ready</option>
          <option value="published">Published</option>
          <option value="overdue">Overdue</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          aria-label="Filter calendar by campaign"
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          className={STUDIO_TOKENS.selectField}
        >
          <option value="All">All Campaigns</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setPlatformFilter('All');
              setStatusFilter('All');
              setCampaignFilter('All');
            }}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Calendar Views */}
      {viewMode === 'day' ? (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--cf-text-primary)]">
                {formatHumanDateShort(anchorDate)}
              </h2>
              <p className="text-xs text-[var(--cf-text-muted)]">
                {dayItems.length} item(s) scheduled
              </p>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal(anchorDate)}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Plus className="h-4 w-4" />
              <span>Add on This Date</span>
            </button>
          </div>

          {dayItems.length === 0 ? (
            <EmptyState
              title="No Items Scheduled for This Day"
              description="Click below to add a deliverable or switch to Month/Week view."
              actionLabel="Schedule Content"
              onAction={() => openCreateModal(anchorDate)}
            />
          ) : (
            <div className="space-y-2.5">
              {dayItems.map((item) => {
                const effective = getEffectivePlannerStatus(item, todayIso);
                const statusMeta = PLANNER_STATUS_META[effective];
                const platformId = resolvePlannerPlatformId(item);
                const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    className={`w-full text-start rounded-xl border border-[var(--cf-border-subtle)] border-s-4 ${platformMeta.accentBorderClass} bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] hover:bg-[var(--cf-bg-surface)] p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors cursor-pointer`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-mono text-[var(--cf-accent-text)]">
                          {item.plannedTime}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 ${platformMeta.badgeClass}`}
                        >
                          {getDisplayPlatformLabel(item)}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[var(--cf-text-primary)] mt-1">
                        {item.title}
                      </div>
                    </div>
                    <span className="text-xs text-[var(--cf-text-muted)]">Inspect</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3 sm:p-4 space-y-3`}>
          {viewMode === 'month' && (
            <div className="hidden md:grid grid-cols-7 gap-2 text-[11px] font-semibold text-[var(--cf-text-muted)] px-1">
              {weekdayHeaders.map((wd) => (
                <div key={wd} className="text-center">
                  {wd}
                </div>
              ))}
            </div>
          )}

          <div
            className={`grid ${
              viewMode === 'month'
                ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-7'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-7'
            } gap-2`}
          >
            {(viewMode === 'month' ? monthCells : weekCells).map((cell) => {
              const cellItems = itemsByDate.get(cell.dateStr) || [];
              const dayCount = workload.dailyCounts[cell.dateStr] || 0;
              const loadLevel = getDayWorkloadLevel(
                dayCount,
                schedulingPreferences.dailyMaxItems
              );
              const isDropTarget = dropDateKey === cell.dateStr;

              return (
                <div
                  key={cell.dateStr}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropDateKey(cell.dateStr);
                  }}
                  onDragLeave={() => {
                    if (dropDateKey === cell.dateStr) setDropDateKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain') || draggingItemId;
                    setDropDateKey(null);
                    setDraggingItemId(null);
                    if (id) handleDropOnDate(id, cell.dateStr);
                  }}
                  className={`${
                    viewMode === 'week' ? 'min-h-[240px]' : 'min-h-[120px]'
                  } rounded-xl border p-2 flex flex-col gap-1.5 transition-colors ${
                    isDropTarget
                      ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)]'
                      : cell.isToday
                        ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]'
                        : cell.inCurrentMonth
                          ? 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                          : 'border-[var(--cf-border-subtle)]/60 bg-[var(--cf-bg-surface)]/55 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAnchorDate(cell.dateStr);
                        setViewMode('day');
                      }}
                      className={`inline-flex items-center min-h-[28px] px-1 text-xs font-mono tabular-nums hover:underline cursor-pointer ${
                        cell.isToday
                          ? 'text-[var(--cf-primary-text)] font-bold'
                          : cell.inCurrentMonth
                            ? 'text-[var(--cf-text-primary)]'
                            : 'text-[var(--cf-text-muted)]'
                      }`}
                    >
                      <span
                        className={`${
                          viewMode === 'month' ? 'md:hidden ' : ''
                        }me-1 font-sans text-[11px] text-[var(--cf-text-muted)]`}
                      >
                        {cell.weekdayLabel}
                      </span>
                      {cell.dayNum}
                    </button>

                    <div className="flex items-center gap-1">
                      {loadLevel === 'overloaded' && (
                        <span
                          className="h-2 w-2 rounded-full bg-rose-400"
                          title={`Overloaded (${dayCount} items)`}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => openCreateModal(cell.dateStr)}
                        aria-label={`Schedule on ${cell.dateStr}`}
                        className="inline-flex items-center justify-center min-h-[28px] min-w-[28px] p-1 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-accent-text)] hover:bg-[var(--cf-bg-surface)] transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {cellItems.map((item) => {
                      const effective = getEffectivePlannerStatus(item, todayIso);
                      const statusMeta = PLANNER_STATUS_META[effective];
                      const platformId = resolvePlannerPlatformId(item);
                      const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
                      const camp = item.campaignId
                        ? campaignMap.get(item.campaignId)
                        : undefined;
                      const campColors = camp
                        ? CAMPAIGN_COLOR_CLASSES[camp.color]
                        : null;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            setDraggingItemId(item.id);
                            e.dataTransfer.setData('text/plain', item.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggingItemId(null);
                            setDropDateKey(null);
                          }}
                          onClick={() => setSelectedItemId(item.id)}
                          className={`w-full text-start rounded-lg border border-[var(--cf-border-subtle)] border-s-2 ${platformMeta.accentBorderClass} bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-accent-border)] hover:bg-[var(--cf-bg-surface)] px-2 py-1.5 transition-colors cursor-pointer shadow-[var(--cf-shadow-xs)]`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span className="font-semibold text-[var(--cf-text-secondary)] truncate">
                              {platformMeta.shortLabel} · {item.plannedTime}
                            </span>
                            <span className="flex items-center gap-1 shrink-0">
                              {campColors && (
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${campColors.dot}`}
                                />
                              )}
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
                              />
                            </span>
                          </div>
                          <div className="text-[11px] font-medium text-[var(--cf-text-primary)] truncate mt-0.5">
                            {item.title}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Shared Stage 5 Modals & Detail Drawer */}
      <PlannerItemModal
        isOpen={isModalOpen}
        editingItem={editingItem}
        defaultDate={modalDefaultDate}
        defaultTimezone={schedulingPreferences.timezone}
        projects={projects}
        ideas={ideas}
        mediaAssets={mediaAssets}
        campaigns={campaigns}
        activeProject={activeProject}
        onClose={() => {
          setIsModalOpen(false);
          setEditingItem(null);
        }}
        onSave={(saved, isNew) => {
          if (isNew) {
            onCreatePlannerItems([saved]);
            setFeedback(`Scheduled "${saved.title}" for ${saved.plannedDate}.`);
          } else {
            onUpdatePlannerItem(saved, true);
            setFeedback(`Updated "${saved.title}".`);
          }
          setIsModalOpen(false);
          setEditingItem(null);
        }}
      />

      <PlannerItemDetailDrawer
        item={selectedItem}
        allItems={normalizedItems}
        projects={projects}
        ideas={ideas}
        mediaAssets={mediaAssets}
        campaigns={campaigns}
        providerStatus={providerStatus}
        preferredModel={preferredModel}
        defaultLanguage={defaultLanguage}
        onClose={() => setSelectedItemId(null)}
        onEdit={(it) => {
          setSelectedItemId(null);
          setEditingItem(it);
          setIsModalOpen(true);
        }}
        onUpdate={(updated, syncProj) => onUpdatePlannerItem(updated, syncProj)}
        onDuplicate={(src) => {
          const copy = duplicatePlannerItem(src);
          onCreatePlannerItems([copy]);
          setSelectedItemId(copy.id);
          setFeedback(`Duplicated "${src.title}" to ${copy.plannedDate}.`);
        }}
        onCreateRepurposedItem={(newItem) => {
          onCreatePlannerItems([newItem]);
          setSelectedItemId(newItem.id);
          setFeedback(`Created repurposed item "${newItem.title}".`);
        }}
        onDelete={(id) => {
          onDeletePlannerItem(id);
          setSelectedItemId(null);
          setFeedback('Deleted calendar item.');
        }}
        onOpenProject={onOpenProject}
        onOpenPageForProject={onOpenPageForProject}
        onRecordAiUsage={onRecordAiUsage}
      />

      <SmartAiSchedulerModal
        isOpen={isSmartAiOpen}
        projects={projects}
        ideas={ideas}
        existingPlannerItems={normalizedItems}
        campaigns={campaigns}
        preferences={schedulingPreferences}
        providerStatus={providerStatus}
        preferredModel={preferredModel}
        defaultLanguage={defaultLanguage}
        defaultNiche={defaultNiche}
        onClose={() => setIsSmartAiOpen(false)}
        onSaveAcceptedItems={(newItems) => {
          onCreatePlannerItems(newItems);
          setIsSmartAiOpen(false);
          setFeedback(`Added ${newItems.length} AI-suggested calendar item(s).`);
        }}
        onRecordAiUsage={onRecordAiUsage}
      />

      <BestTimeAssistantModal
        isOpen={isBestTimeOpen}
        preferences={schedulingPreferences}
        providerStatus={providerStatus}
        preferredModel={preferredModel}
        defaultLanguage={defaultLanguage}
        defaultNiche={defaultNiche}
        onClose={() => setIsBestTimeOpen(false)}
        onSavePreferences={(next) => {
          onUpdateSchedulingPreferences(next);
          setFeedback('Saved scheduling timezone and preferred posting windows.');
        }}
        onRecordAiUsage={onRecordAiUsage}
      />
    </div>
  );
};
