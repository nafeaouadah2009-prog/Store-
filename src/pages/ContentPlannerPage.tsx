import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Calendar as CalendarIcon,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  FileText,
  Film,
  Flag,
  FolderKanban,
  Gauge,
  LayoutGrid,
  Lightbulb,
  List,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type {
  ContentFormat,
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerCampaign,
  PlannerDisplayStatus,
  PlannerItem,
  PlannerPlatformId,
  PlannerPriority,
  PlannerSchedulingPreferences,
  PlannerWorkflowStatus,
  Project,
  WorkflowStage,
} from '../types/creatorflow';
import type { AiModelId, AiProviderStatus, AiUsageRecord } from '../types/ai';
import { WorkflowProgressBar } from '../components/ui/WorkflowProgressBar';
import { EmptyState, MilestoneBanner } from '../components/ui/StateViews';
import { ModalDialog } from '../components/ui/ModalDialog';
import {
  KpiTile,
  PageHeader,
  SmartWorkflowAssistant,
  type WizardStepDefinition,
} from '../components/ui';
import { CREATIVE_ACCENT_TOKENS, STUDIO_TOKENS } from '../styles/designTokens';
import { useI18n } from '../i18n';
import { PlannerItemModal } from '../components/planner/PlannerItemModal';
import { PlannerItemDetailDrawer } from '../components/planner/PlannerItemDetailDrawer';
import { SmartAiSchedulerModal } from '../components/planner/SmartAiSchedulerModal';
import { BestTimeAssistantModal } from '../components/planner/BestTimeAssistantModal';
import { CampaignManagerPanel } from '../components/planner/CampaignManagerPanel';
import { WorkloadOverviewPanel } from '../components/planner/WorkloadOverviewPanel';
import {
  addDaysIso,
  addMonthsIso,
  buildMonthGridCells,
  buildPlannerItemFromIdeaStage5,
  buildPlannerItemFromProject,
  buildWeekGridCells,
  CAMPAIGN_COLOR_CLASSES,
  computeWeekLabelForDate,
  computeWorkloadSummary,
  CONTENT_FORMAT_LIST,
  duplicatePlannerItem,
  filterPlannerItems,
  formatHumanDateShort,
  formatHumanMonthYear,
  getDayWorkloadLevel,
  getDisplayPlatformLabel,
  getEffectivePlannerStatus,
  getStoredPlannerStatus,
  mapPlannerStatusToProjectStatus,
  normalizePlannerItem,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
  PLANNER_PRIORITY_META,
  PLANNER_STATUS_META,
  resolvePlannerPlatformId,
  WEEKDAY_NAMES_MON_FIRST,
  WEEKDAY_NAMES_SUN_FIRST,
} from '../utils/plannerUtils';
import { getTodayIsoDate } from '../utils/projectMetrics';

export type PlannerWorkspaceView =
  | 'month'
  | 'week'
  | 'day'
  | 'list'
  | 'kanban'
  | 'overview'
  | 'campaigns';

interface PlannerWizardState extends Record<string, unknown> {
  title: string;
  objective: string;
  platform: ContentPlatform;
  contentFormat: ContentFormat;
  scheduleMode: 'single' | 'series';
  plannedDate: string;
  plannedTime: string;
  seriesCount: number;
  intervalDays: number;
  priority: PlannerPriority;
  campaignId: string;
  notes: string;
}

interface ContentPlannerPageProps {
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
  onCreateCampaign: (campaign: PlannerCampaign) => void;
  onUpdateCampaign: (campaign: PlannerCampaign) => void;
  onDeleteCampaign: (campaignId: string) => void;
  onUpdateSchedulingPreferences: (next: PlannerSchedulingPreferences) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
  onSelectProject: (projectId: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenPageForProject: (projectId: string | undefined, page: PageId) => void;
  onChangeStage: (stage: WorkflowStage) => void;
  onNavigate: (page: PageId) => void;
}

const KANBAN_COLUMNS: Array<{ status: PlannerWorkflowStatus; label: string }> = [
  { status: 'planned', label: 'Planned' },
  { status: 'in-progress', label: 'In Progress' },
  { status: 'ready', label: 'Ready' },
  { status: 'published', label: 'Published' },
  { status: 'cancelled', label: 'Cancelled' },
];

const VIEW_TABS: Array<{
  id: PlannerWorkspaceView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'month', label: 'Monthly', icon: CalendarIcon },
  { id: 'week', label: 'Weekly', icon: CalendarRange },
  { id: 'day', label: 'Daily Agenda', icon: CalendarDays },
  { id: 'list', label: 'List', icon: List },
  { id: 'kanban', label: 'Kanban', icon: LayoutGrid },
  { id: 'overview', label: 'Overview & Load', icon: Gauge },
  { id: 'campaigns', label: 'Campaigns', icon: Flag },
];

export const ContentPlannerPage: React.FC<ContentPlannerPageProps> = ({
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
  onCreateCampaign,
  onUpdateCampaign,
  onDeleteCampaign,
  onUpdateSchedulingPreferences,
  onRecordAiUsage,
  onSelectProject,
  onOpenProject,
  onOpenPageForProject,
  onChangeStage,
  onNavigate,
}) => {
  const { isRtl, formatNumber } = useI18n();
  const todayIso = getTodayIsoDate();
  const [activeView, setActiveView] = useState<PlannerWorkspaceView>('month');
  const [anchorDate, setAnchorDate] = useState<string>(todayIso);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'All' | PlannerPlatformId>('All');
  const [formatFilter, setFormatFilter] = useState<'All' | ContentFormat>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | PlannerDisplayStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PlannerPriority>('All');
  const [campaignFilter, setCampaignFilter] = useState<string>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [showArchived, setShowArchived] = useState(false);

  // Modals & Drawers
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PlannerItem | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<string>(todayIso);
  const [modalDefaultCampaignId, setModalDefaultCampaignId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const [isSmartAiOpen, setIsSmartAiOpen] = useState(false);
  const [isBestTimeOpen, setIsBestTimeOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isPipelineModalOpen, setIsPipelineModalOpen] = useState(false);
  const [pipelineTab, setPipelineTab] = useState<'projects' | 'ideas' | 'scripts' | 'storyboards'>(
    'projects'
  );
  const [pipelineDate, setPipelineDate] = useState<string>(addDaysIso(todayIso, 2));
  const [pipelineCampaignId, setPipelineCampaignId] = useState<string>('');

  // Drag & Drop state (desktop)
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<string | null>(null);

  const plannerWizardInitialState = useMemo<PlannerWizardState>(
    () => ({
      title: '',
      objective: activeProject.objective || '',
      platform: activeProject.primaryPlatform,
      contentFormat: activeProject.contentFormat,
      scheduleMode: 'single',
      plannedDate: addDaysIso(todayIso, 1),
      plannedTime: '18:00',
      seriesCount: 3,
      intervalDays: 3,
      priority: 'medium',
      campaignId: '',
      notes: '',
    }),
    [activeProject, todayIso]
  );

  const plannerWizardSteps = useMemo<WizardStepDefinition<PlannerWizardState>[]>(
    () => [
      {
        id: 'slot-basics',
        title: isRtl ? 'العنصر والمنصة' : 'Item & Channel',
        purpose: isRtl
          ? 'حدد عنوان المنشور والصيغة والمنصة مع تعبئة افتراضية من المشروع النشط.'
          : 'Name your deliverable and pick the channel pre-filled from your active project.',
        validate: (s) => {
          if (!String(s.title || '').trim()) {
            return isRtl ? 'يرجى إدخال عنوان للجدولة.' : 'Please enter a schedule title.';
          }
          return null;
        },
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'عنوان الجدولة' : 'Schedule Title'}
              </label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder={isRtl ? 'مثال: إطلاق الحلقة الجديدة' : 'e.g. Product Launch Walkthrough'}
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
                  {(
                    [
                      'YouTube',
                      'TikTok',
                      'Instagram',
                      'LinkedIn',
                      'X / Twitter',
                      'Newsletter',
                      'Podcast',
                    ] as ContentPlatform[]
                  ).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'الصيغة' : 'Content Format'}
                </label>
                <select
                  value={state.contentFormat}
                  onChange={(e) => updateField('contentFormat', e.target.value as ContentFormat)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  {CONTENT_FORMAT_LIST.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'schedule-mode',
        title: isRtl ? 'نمط الجدولة والتاريخ' : 'Schedule & Timing',
        purpose: isRtl
          ? 'اختر بين عنصر واحد أو سلسلة حلقات مجدولة تلقائياً.'
          : 'Schedule a single release or generate an evenly spaced content series.',
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    id: 'single' as const,
                    label: isRtl ? 'منشور منفرد' : 'Single Deliverable',
                    desc: isRtl ? 'موعد نشر محدد' : 'One target publish slot',
                  },
                  {
                    id: 'series' as const,
                    label: isRtl ? 'سلسلة مجدولة' : 'Multi-Part Series',
                    desc: isRtl ? 'توليد عدة مواعيد متتالية' : 'Auto-space multiple dates',
                  },
                ]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField('scheduleMode', opt.id)}
                  className={`text-start rounded-[var(--cf-radius-md)] border p-3 cursor-pointer transition-colors ${
                    state.scheduleMode === opt.id
                      ? CREATIVE_ACCENT_TOKENS.cyan.softSurface
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)]'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {state.scheduleMode === 'series'
                    ? isRtl
                      ? 'تاريخ البداية'
                      : 'Start Date'
                    : isRtl
                    ? 'تاريخ النشر'
                    : 'Planned Date'}
                </label>
                <input
                  type="date"
                  value={state.plannedDate}
                  onChange={(e) => updateField('plannedDate', e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'الوقت' : 'Publish Time'}
                </label>
                <input
                  type="time"
                  value={state.plannedTime}
                  onChange={(e) => updateField('plannedTime', e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'series-cadence',
        title: isRtl ? 'إيقاع السلسلة' : 'Series Cadence',
        purpose: isRtl
          ? 'حدد عدد الحلقات والفاصل الزمني بالأيام بين كل نشر.'
          : 'Configure how many installments to create and the spacing between releases.',
        shouldShow: (s) => s.scheduleMode === 'series',
        render: ({ state, updateField }) => (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'عدد الأجزاء (2–6)' : 'Number of Entries (2–6)'}
              </label>
              <input
                type="number"
                min={2}
                max={6}
                value={state.seriesCount}
                onChange={(e) =>
                  updateField('seriesCount', Math.max(2, Math.min(6, Number(e.target.value) || 2)))
                }
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'كل كم يوم؟' : 'Days Between Releases'}
              </label>
              <input
                type="number"
                min={1}
                max={14}
                value={state.intervalDays}
                onChange={(e) =>
                  updateField('intervalDays', Math.max(1, Math.min(14, Number(e.target.value) || 3)))
                }
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
      {
        id: 'campaign-notes',
        title: isRtl ? 'الحملة والأولوية' : 'Campaign & Notes',
        purpose: isRtl
          ? 'اربط الجدولة بحملة قائمة وأضف أولوية وملاحظات تنفيذية، أو تخطَّ للحفظ فوراً.'
          : 'Optionally attach a campaign, set priority, or skip right to scheduling.',
        optional: true,
        render: ({ state, updateField }) => (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'الأولوية' : 'Priority'}
                </label>
                <select
                  value={state.priority}
                  onChange={(e) => updateField('priority', e.target.value as PlannerPriority)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  {isRtl ? 'الحملة المرتبطة' : 'Campaign'}
                </label>
                <select
                  value={state.campaignId}
                  onChange={(e) => updateField('campaignId', e.target.value)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="">{isRtl ? 'بدون حملة' : 'No campaign'}</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                {isRtl ? 'ملاحظات التحضير' : 'Preparation Notes'}
              </label>
              <textarea
                rows={2}
                value={state.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                placeholder={isRtl ? 'متطلبات الصور المصغرة أو الكابشن...' : 'Thumbnail reminder, CTA link, or collab note...'}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        ),
      },
    ],
    [campaigns, isRtl]
  );

  const handleCompletePlannerWizard = (s: PlannerWizardState) => {
    const count = s.scheduleMode === 'series' ? Math.max(2, Math.min(6, Number(s.seriesCount) || 3)) : 1;
    const stepDays = Math.max(1, Number(s.intervalDays) || 3);
    const created: PlannerItem[] = [];
    const baseDate = s.plannedDate || addDaysIso(todayIso, 1);

    for (let i = 0; i < count; i += 1) {
      const targetDate = addDaysIso(baseDate, i * stepDays);
      const itemTitle =
        count > 1 ? `${String(s.title).trim()} — Part ${i + 1}` : String(s.title).trim();
      created.push(
        normalizePlannerItem({
          id: `plan-wiz-${Date.now().toString(36)}-${i}`,
          projectId: activeProject.id,
          title: itemTitle,
          objective: String(s.objective || activeProject.objective || itemTitle).trim(),
          platform: s.platform,
          platformDetail: resolvePlannerPlatformId({ platform: s.platform }),
          contentFormat: s.contentFormat,
          status: 'Draft',
          plannerStatus: 'planned',
          priority: s.priority,
          campaignId: s.campaignId || null,
          plannedDate: targetDate,
          plannedTime: s.plannedTime || '18:00',
          isConfirmedDate: true,
          weekLabel: computeWeekLabelForDate(targetDate),
          notes: String(s.notes || '').trim(),
          isSampleData: false,
        })
      );
    }

    onCreatePlannerItems(created);
    setAnchorDate(created[0].plannedDate);
    setFeedback(
      isRtl
        ? `تمت جدولة ${created.length} عنصر عبر المعالج الذكي.`
        : `Scheduled ${created.length} item${created.length === 1 ? '' : 's'} via Guided Wizard.`
    );
  };

  const normalizedItems = useMemo(
    () => plannerItems.map(normalizePlannerItem),
    [plannerItems]
  );

  const campaignMap = useMemo(
    () => new Map(campaigns.map((c) => [c.id, c])),
    [campaigns]
  );

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const filteredItems = useMemo(() => {
    return filterPlannerItems(normalizedItems, {
      searchQuery,
      platform: platformFilter,
      format: formatFilter,
      status: statusFilter,
      priority: priorityFilter,
      campaignId: campaignFilter,
      projectId: projectFilter,
      showArchived,
      todayIso,
    }).sort((a, b) => {
      const dateCmp = a.plannedDate.localeCompare(b.plannedDate);
      if (dateCmp !== 0) return dateCmp;
      return (a.plannedTime || '00:00').localeCompare(b.plannedTime || '00:00');
    });
  }, [
    normalizedItems,
    searchQuery,
    platformFilter,
    formatFilter,
    statusFilter,
    priorityFilter,
    campaignFilter,
    projectFilter,
    showArchived,
    todayIso,
  ]);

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
    [
      normalizedItems,
      projects,
      anchorDate,
      todayIso,
      startWeekOnMonday,
      schedulingPreferences,
    ]
  );

  const selectedItem = useMemo(
    () =>
      selectedItemId
        ? normalizedItems.find((i) => i.id === selectedItemId) || null
        : null,
    [normalizedItems, selectedItemId]
  );

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    platformFilter !== 'All' ||
    formatFilter !== 'All' ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    campaignFilter !== 'All' ||
    projectFilter !== 'All' ||
    showArchived;

  const clearAllFilters = () => {
    setSearchQuery('');
    setPlatformFilter('All');
    setFormatFilter('All');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCampaignFilter('All');
    setProjectFilter('All');
    setShowArchived(false);
  };

  // Date navigation helpers
  const navigateDate = (direction: -1 | 1) => {
    if (activeView === 'month') {
      setAnchorDate((prev) => addMonthsIso(prev, direction));
    } else if (activeView === 'week') {
      setAnchorDate((prev) => addDaysIso(prev, direction * 7));
    } else {
      setAnchorDate((prev) => addDaysIso(prev, direction));
    }
  };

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

  const itemsByDate = useMemo(() => {
    const map = new Map<string, PlannerItem[]>();
    for (const item of filteredItems) {
      const list = map.get(item.plannedDate) || [];
      list.push(item);
      map.set(item.plannedDate, list);
    }
    return map;
  }, [filteredItems]);

  const openCreateModal = (presetDate?: string, presetCampaignId?: string | null) => {
    setEditingItem(null);
    setModalDefaultDate(presetDate || anchorDate || todayIso);
    setModalDefaultCampaignId(
      presetCampaignId !== undefined
        ? presetCampaignId
        : campaignFilter !== 'All' && campaignFilter !== 'unassigned'
          ? campaignFilter
          : null
    );
    setIsItemModalOpen(true);
  };

  const openEditModal = (item: PlannerItem) => {
    setEditingItem(item);
    setIsItemModalOpen(true);
  };

  const handleSaveItemModal = (saved: PlannerItem, isNew: boolean) => {
    if (isNew) {
      onCreatePlannerItems([saved]);
      setFeedback(`Scheduled "${saved.title}" for ${saved.plannedDate}.`);
    } else {
      onUpdatePlannerItem(saved, true);
      setFeedback(`Updated "${saved.title}".`);
    }
    setIsItemModalOpen(false);
    setEditingItem(null);
  };

  const handleDuplicateItem = (source: PlannerItem) => {
    const copy = duplicatePlannerItem(source);
    onCreatePlannerItems([copy]);
    setSelectedItemId(copy.id);
    setFeedback(`Duplicated "${source.title}" to ${copy.plannedDate}.`);
  };

  const handleQuickRescheduleDrop = (itemId: string, newDate: string) => {
    const target = normalizedItems.find((i) => i.id === itemId);
    if (!target || target.plannedDate === newDate) return;
    const updated: PlannerItem = normalizePlannerItem({
      ...target,
      plannedDate: newDate,
      weekLabel: computeWeekLabelForDate(newDate),
      updatedAt: todayIso,
    });
    onUpdatePlannerItem(updated, true);
    setFeedback(`Rescheduled "${updated.title}" to ${newDate}.`);
  };

  const handleQuickStatusChange = (
    item: PlannerItem,
    nextStatus: PlannerWorkflowStatus
  ) => {
    const updated: PlannerItem = normalizePlannerItem({
      ...item,
      plannerStatus: nextStatus,
      status: mapPlannerStatusToProjectStatus(nextStatus),
      updatedAt: todayIso,
    });
    onUpdatePlannerItem(updated, true);
    setFeedback(`Moved "${item.title}" to ${PLANNER_STATUS_META[nextStatus].label}.`);
  };

  const handleScheduleFromProject = (
    project: Project,
    mode: 'project' | 'script' | 'storyboard'
  ) => {
    const created = buildPlannerItemFromProject(project, {
      plannedDate: pipelineDate || todayIso,
      mode,
      campaignId: pipelineCampaignId || null,
    });
    onCreatePlannerItems([created]);
    setIsPipelineModalOpen(false);
    setSelectedItemId(created.id);
    setFeedback(`Scheduled "${created.title}" from ${mode} pipeline for ${created.plannedDate}.`);
  };

  const handleScheduleFromIdea = (idea: IdeaItem) => {
    const created = buildPlannerItemFromIdeaStage5(idea, {
      plannedDate: pipelineDate || todayIso,
      campaignId: pipelineCampaignId || null,
    });
    onCreatePlannerItems([created]);
    setIsPipelineModalOpen(false);
    setSelectedItemId(created.id);
    setFeedback(`Scheduled idea "${created.title}" for ${created.plannedDate}.`);
  };

  const renderCalendarItemPill = (item: PlannerItem, compact = false) => {
    const effective = getEffectivePlannerStatus(item, todayIso);
    const statusMeta = PLANNER_STATUS_META[effective];
    const platformId = resolvePlannerPlatformId(item);
    const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
    const campaign = item.campaignId ? campaignMap.get(item.campaignId) : undefined;
    const campColors = campaign ? CAMPAIGN_COLOR_CLASSES[campaign.color] : null;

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
          setDropTargetKey(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedItemId(item.id);
        }}
        className={`w-full text-start rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-accent-border)] hover:bg-[var(--cf-bg-surface)] px-2.5 py-1.5 transition-colors group shadow-[var(--cf-shadow-xs)] ${
          effective === 'overdue' ? 'ring-1 ring-[var(--cf-danger-border)]' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-1 text-[10px]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--cf-text-secondary)] truncate">
            <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${platformMeta.dotClass}`} />
            <span className="truncate">
              {platformMeta.shortLabel} · {item.plannedTime || '10:00'}
            </span>
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {campColors && (
              <span
                className={`h-1.5 w-1.5 rounded-full ${campColors.dot}`}
                title={campaign?.name}
              />
            )}
            <span
              className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`}
              title={statusMeta.label}
            />
          </div>
        </div>
        <div
          className={`text-[11px] font-medium text-[var(--cf-text-primary)] truncate mt-0.5 ${
            effective === 'cancelled' ? 'line-through text-[var(--cf-text-muted)]' : ''
          }`}
        >
          {item.title}
        </div>
        {!compact && (
          <div className="flex items-center justify-between gap-1 mt-1 text-[10px] text-[var(--cf-text-muted)]">
            <span className="truncate">{item.contentFormat}</span>
            {item.isConfirmedDate ? (
              <CheckCircle2 className="h-3 w-3 text-[var(--cf-success-text)] shrink-0" />
            ) : (
              <Clock className="h-3 w-3 text-[var(--cf-warning-text)] shrink-0" />
            )}
          </div>
        )}
      </button>
    );
  };

  const dayAgendaItems = itemsByDate.get(anchorDate) || [];

  const showDateNav =
    activeView === 'month' || activeView === 'week' || activeView === 'day';

  const dateRangeHeadline = useMemo(() => {
    if (activeView === 'month') return formatHumanMonthYear(anchorDate);
    if (activeView === 'week' && weekCells.length === 7) {
      return `${formatHumanDateShort(weekCells[0].dateStr)} – ${formatHumanDateShort(
        weekCells[6].dateStr
      )}`;
    }
    return formatHumanDateShort(anchorDate);
  }, [activeView, anchorDate, weekCells]);

  return (
    <div data-cf-ui="true" className="space-y-5 cf-animate-in">
      <WorkflowProgressBar
        projects={projects}
        activeProject={activeProject}
        onSelectProject={onSelectProject}
        onChangeStage={onChangeStage}
        onNavigateStagePage={onNavigate}
      />

      {/* Page Header */}
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <span>Editorial Calendar</span>
            {workload.overdueItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('overdue');
                  setActiveView('list');
                }}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--cf-danger-text)] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                <span>{workload.overdueItems.length} Overdue</span>
              </button>
            )}
          </span>
        }
        title={isRtl ? 'مخطط المحتوى الاستراتيجي' : 'Content Planner'}
        subtitle={
          isRtl
            ? 'نظّم الحملات وتوازن النشر الأسبوعي، ثم اعرض المواعيد في تقويم النشر.'
            : 'Schedule across 14+ platforms, coordinate campaigns, balance weekly workload, and plan smarter with preview-first AI scheduling.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsWizardOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border px-3.5 py-2 text-xs font-semibold min-h-[40px] cursor-pointer transition-colors ${CREATIVE_ACCENT_TOKENS.cyan.softSurface}`}
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRtl ? 'معالج الجدولة' : 'Guided Wizard'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <CalendarDays className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" aria-hidden="true" />
              <span>{isRtl ? 'عرض التقويم' : 'Open Calendar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSmartAiOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-[var(--cf-primary-foreground)] px-3.5 py-2 text-xs font-semibold text-[var(--cf-primary-text)] min-h-[40px] transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isRtl ? 'جدولة ذكية' : 'Smart AI Scheduler'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBestTimeOpen(true)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Clock className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" aria-hidden="true" />
              <span>{isRtl ? 'أفضل الأوقات' : 'Best-Time Assistant'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPipelineModalOpen(true)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <FolderKanban className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" aria-hidden="true" />
              <span>{isRtl ? 'من المشاريع' : 'From Pipeline'}</span>
            </button>

            <button
              type="button"
              onClick={() => openCreateModal()}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isRtl ? 'عنصر مجدول جديد' : 'New Schedule Item'}</span>
            </button>
          </div>
        }
      />

      {feedback && (
        <MilestoneBanner
          title={isRtl ? 'تم تحديث المخطط' : 'Planner Updated'}
          message={feedback}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Real Editorial Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile
          label={isRtl ? 'مجدول هذا الأسبوع' : 'Planned This Week'}
          value={formatNumber(workload.plannedThisWeek)}
          caption={
            isRtl
              ? `الهدف ${formatNumber(workload.weeklyCapacityTarget)}/أسبوع · ~${formatNumber(workload.estimatedHoursThisWeek)} س`
              : `Target ${workload.weeklyCapacityTarget}/wk · ~${workload.estimatedHoursThisWeek}h`
          }
          icon={<CalendarRange className="h-4 w-4" />}
          tone="active"
        />
        <KpiTile
          label={isRtl ? 'مجدول هذا الشهر' : 'Planned This Month'}
          value={formatNumber(workload.plannedThisMonth)}
          caption={
            isRtl
              ? `${formatNumber(campaigns.filter((c) => !c.isArchived).length)} حملات نشطة`
              : `${campaigns.filter((c) => !c.isArchived).length} active campaigns`
          }
          icon={<CalendarIcon className="h-4 w-4" />}
          tone="progress"
        />
        <KpiTile
          label={isRtl ? 'جاهز للنشر' : 'Ready to Publish'}
          value={formatNumber(workload.readyToPublishItems.length)}
          caption={
            isRtl
              ? `إجمالي المنشور: ${formatNumber(workload.publishedCount)}`
              : `${workload.publishedCount} published total`
          }
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="nominal"
        />
        {workload.overdueItems.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('overdue');
              setActiveView('list');
            }}
            className="text-start w-full rounded-[var(--cf-radius-lg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cf-border-focus)] cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <KpiTile
              label={isRtl ? 'عناصر متأخرة' : 'Overdue Items'}
              value={formatNumber(workload.overdueItems.length)}
              caption={isRtl ? 'اضغط لمراجعة العناصر المتأخرة' : 'Click to review overdue items'}
              icon={<AlertTriangle className="h-4 w-4" />}
              tone="danger"
              className="h-full hover:border-[var(--cf-danger-border)]"
            />
          </button>
        ) : (
          <KpiTile
            label={isRtl ? 'عناصر متأخرة' : 'Overdue Items'}
            value={0}
            caption={
              isRtl
                ? `${formatNumber(workload.upcomingDeadlines.length)} خلال 7 أيام قادمة`
                : `${workload.upcomingDeadlines.length} due in next 7 days`
            }
            icon={<AlertTriangle className="h-4 w-4" />}
            tone="muted"
          />
        )}
      </div>

      {/* View Switcher + Date Navigation Bar */}
      <div
        className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3`}
      >
        <div
          className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--cf-bg-inset)] p-1 border border-[var(--cf-border-subtle)]"
          role="tablist"
          aria-label="Content planner views"
        >
          {VIEW_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveView(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {showDateNav && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-0.5">
              <button
                type="button"
                onClick={() => navigateDate(-1)}
                aria-label="Previous period"
                className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-lg text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(todayIso)}
                className="inline-flex items-center justify-center min-h-[36px] px-3 py-1 text-xs font-medium text-[var(--cf-accent-text)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => navigateDate(1)}
                aria-label="Next period"
                className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-lg text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>

            <span className="text-xs font-semibold text-[var(--cf-text-primary)] px-1 min-w-[130px]">
              {dateRangeHeadline}
            </span>

            <input
              type="date"
              aria-label="Jump to date"
              value={anchorDate}
              onChange={(e) => {
                if (e.target.value) setAnchorDate(e.target.value);
              }}
              className="rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs font-mono text-[var(--cf-text-primary)] focus:border-[var(--cf-border-focus)] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Search & Multi-Filter Bar (shown for schedule views) */}
      {activeView !== 'overview' && activeView !== 'campaigns' && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 space-y-3`}>
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search schedule titles, objectives, tags, campaigns, or notes..."
                aria-label="Search planner items"
                className={`${STUDIO_TOKENS.inputField} ps-9`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowArchived((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors min-h-[40px] ${
                  showArchived
                    ? 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)]'
                    : 'border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <Archive className="h-3.5 w-3.5" />
                <span>{showArchived ? 'Viewing Archived' : 'Active Items'}</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            <select
              aria-label="Filter by platform"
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
              aria-label="Filter by format"
              value={formatFilter}
              onChange={(e) =>
                setFormatFilter(e.target.value as 'All' | ContentFormat)
              }
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Formats</option>
              {CONTENT_FORMAT_LIST.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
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
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as 'All' | PlannerPriority)
              }
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter by campaign"
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Campaigns</option>
              <option value="unassigned">No Campaign</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.isArchived ? ' (Archived)' : ''}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="All">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--cf-text-muted)]">
            <span>
              Showing{' '}
              <strong className="text-[var(--cf-text-primary)]">{filteredItems.length}</strong>{' '}
              {showArchived ? 'archived' : 'active'} scheduled items
            </span>
            <span>
              Local planning & manual publishing workflow · No fake social auto-posting
            </span>
          </div>
        </div>
      )}

      {/* VIEW 1: MONTHLY CALENDAR */}
      {activeView === 'month' && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3 sm:p-4 space-y-3`}>
          <div className="hidden md:grid grid-cols-7 gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)] px-1">
            {weekdayHeaders.map((wd) => (
              <div key={wd} className="text-center">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-2">
            {monthCells.map((cell) => {
              const cellItems = itemsByDate.get(cell.dateStr) || [];
              const dayCount = workload.dailyCounts[cell.dateStr] || 0;
              const loadLevel = getDayWorkloadLevel(
                dayCount,
                schedulingPreferences.dailyMaxItems
              );
              const isDropTarget = dropTargetKey === cell.dateStr;

              return (
                <div
                  key={cell.dateStr}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDropTargetKey(cell.dateStr);
                  }}
                  onDragLeave={() => {
                    if (dropTargetKey === cell.dateStr) setDropTargetKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const droppedId =
                      e.dataTransfer.getData('text/plain') || draggingItemId;
                    setDropTargetKey(null);
                    setDraggingItemId(null);
                    if (droppedId) handleQuickRescheduleDrop(droppedId, cell.dateStr);
                  }}
                  className={`min-h-[120px] rounded-xl border p-2 flex flex-col gap-1.5 transition-colors ${
                    isDropTarget
                      ? 'border-[var(--cf-accent)] bg-[var(--cf-accent-soft)]'
                      : cell.isToday
                        ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] ring-1 ring-[var(--cf-primary-border)]'
                        : cell.inCurrentMonth
                          ? 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAnchorDate(cell.dateStr);
                        setActiveView('day');
                      }}
                      className={`text-xs font-mono tabular-nums hover:underline ${
                        cell.isToday
                          ? 'text-[var(--cf-primary-text)] font-bold'
                          : cell.inCurrentMonth
                            ? 'text-[var(--cf-text-primary)] font-medium'
                            : 'text-[var(--cf-text-muted)]'
                      }`}
                    >
                      <span className="md:hidden me-1 font-sans text-[11px]">
                        {cell.weekdayLabel}
                      </span>
                      {cell.dayNum}
                    </button>

                    <div className="flex items-center gap-1">
                      {loadLevel === 'overloaded' && (
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--cf-danger)]"
                          title={`Overloaded day (${dayCount} items)`}
                        />
                      )}
                      {loadLevel === 'heavy' && (
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--cf-warning)]"
                          title={`Heavy day (${dayCount} items)`}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => openCreateModal(cell.dateStr)}
                        aria-label={`Schedule content on ${cell.dateStr}`}
                        className="p-0.5 rounded text-[var(--cf-text-muted)] hover:text-[var(--cf-primary-text)] hover:bg-[var(--cf-bg-surface)] transition-colors"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {cellItems.map((item) => renderCalendarItemPill(item, true))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: WEEKLY CALENDAR */}
      {activeView === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekCells.map((cell) => {
            const cellItems = itemsByDate.get(cell.dateStr) || [];
            const dayCount = workload.dailyCounts[cell.dateStr] || 0;
            const loadLevel = getDayWorkloadLevel(
              dayCount,
              schedulingPreferences.dailyMaxItems
            );
            const isDropTarget = dropTargetKey === cell.dateStr;

            return (
              <section
                key={cell.dateStr}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetKey(cell.dateStr);
                }}
                onDragLeave={() => {
                  if (dropTargetKey === cell.dateStr) setDropTargetKey(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId =
                    e.dataTransfer.getData('text/plain') || draggingItemId;
                  setDropTargetKey(null);
                  setDraggingItemId(null);
                  if (droppedId) handleQuickRescheduleDrop(droppedId, cell.dateStr);
                }}
                className={`${STUDIO_TOKENS.surfacePrimary} p-3 min-h-[260px] flex flex-col gap-2.5 transition-colors ${
                  isDropTarget
                    ? 'ring-2 ring-[var(--cf-accent)]'
                    : cell.isToday
                      ? 'border-[var(--cf-primary-border)] ring-1 ring-[var(--cf-primary-border)]'
                      : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-2">
                  <div>
                    <div className="text-[11px] font-medium text-[var(--cf-text-muted)]">
                      {cell.weekdayLabel}
                    </div>
                    <div
                      className={`text-sm font-mono font-semibold ${
                        cell.isToday
                          ? 'text-[var(--cf-primary-text)]'
                          : 'text-[var(--cf-text-primary)]'
                      }`}
                    >
                      {cell.dateStr.slice(5)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {loadLevel === 'overloaded' && (
                      <span className="rounded-md border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cf-danger-text)]">
                        Heavy
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openCreateModal(cell.dateStr)}
                      aria-label={`Add item on ${cell.dateStr}`}
                      className="p-1 rounded-lg bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2 flex-1">
                  {cellItems.length === 0 ? (
                    <div className="text-[11px] text-[var(--cf-text-muted)] text-center py-6">
                      Open slot
                    </div>
                  ) : (
                    cellItems.map((item) => renderCalendarItemPill(item, false))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* VIEW 3: DAILY AGENDA */}
      {activeView === 'day' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className={`lg:col-span-8 ${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--cf-text-primary)]">
                  Daily Agenda — {formatHumanDateShort(anchorDate)}
                </h2>
                <p className="text-xs text-[var(--cf-text-muted)]">
                  {dayAgendaItems.length} scheduled item(s) · Timezone:{' '}
                  {schedulingPreferences.timezone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal(anchorDate)}
                className={STUDIO_TOKENS.btnPrimary}
              >
                <Plus className="h-4 w-4" />
                <span>Schedule for This Day</span>
              </button>
            </div>

            {dayAgendaItems.length === 0 ? (
              <EmptyState
                title={`No Content Scheduled for ${formatHumanDateShort(anchorDate)}`}
                description="Use this open day to schedule a new deliverable, pull an item from your pipeline, or generate a plan with Smart AI Scheduler."
                actionLabel="Schedule for This Day"
                onAction={() => openCreateModal(anchorDate)}
                secondaryActionLabel="Open Smart AI Scheduler"
                onSecondaryAction={() => setIsSmartAiOpen(true)}
              />
            ) : (
              <div className="space-y-3">
                {dayAgendaItems.map((item) => {
                  const effective = getEffectivePlannerStatus(item, todayIso);
                  const statusMeta = PLANNER_STATUS_META[effective];
                  const platformId = resolvePlannerPlatformId(item);
                  const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
                  const campaign = item.campaignId
                    ? campaignMap.get(item.campaignId)
                    : undefined;
                  const doneCount = (item.checklist || []).filter(
                    (c) => c.completed
                  ).length;

                  return (
                    <article
                      key={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      className="cursor-pointer rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] p-4 transition-colors"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="font-mono font-semibold text-[var(--cf-accent-text)]">
                              {item.plannedTime || '10:00'}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-medium ${platformMeta.badgeClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${platformMeta.dotClass}`}
                              />
                              {getDisplayPlatformLabel(item)}
                            </span>
                            <span
                              className={`rounded-md border px-2 py-0.5 font-medium ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                            {campaign && (
                              <span
                                className={`rounded-md border px-2 py-0.5 ${
                                  CAMPAIGN_COLOR_CLASSES[campaign.color].badge
                                }`}
                              >
                                {campaign.name}
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[var(--cf-text-secondary)]">
                            {item.objective}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-[var(--cf-text-muted)] font-mono">
                            {item.estimatedMinutes || 60}m
                          </span>
                          {item.checklist && item.checklist.length > 0 && (
                            <span className="text-[11px] text-[var(--cf-text-secondary)] bg-[var(--cf-bg-surface)] px-2 py-0.5 rounded-md">
                              {doneCount}/{item.checklist.length} tasks
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(item);
                            }}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right rail: Overdue + Upcoming 7-Day Queue */}
          <aside className="lg:col-span-4 space-y-4">
            {workload.overdueItems.length > 0 && (
              <div className="rounded-2xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-danger-text)]">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Overdue Items ({workload.overdueItems.length})</span>
                </div>
                <div className="space-y-1.5">
                  {workload.overdueItems.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      className="w-full text-start rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-danger)] px-3 py-2 text-xs transition-colors"
                    >
                      <div className="font-medium text-[var(--cf-text-primary)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[var(--cf-danger-text)] font-mono">
                        Was due {item.plannedDate} · {getDisplayPlatformLabel(item)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-2.5`}>
              <h3 className="text-xs font-semibold text-[var(--cf-text-primary)]">
                Upcoming 7 Days ({workload.upcomingDeadlines.length})
              </h3>
              {workload.upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-[var(--cf-text-muted)]">
                  No upcoming items scheduled in the next 7 days.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {workload.upcomingDeadlines.slice(0, 8).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedItemId(item.id)}
                      className="w-full text-start rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--cf-text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)] truncate">
                          {getDisplayPlatformLabel(item)}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--cf-accent-text)] shrink-0">
                        {item.plannedDate.slice(5)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* VIEW 4: LIST / TABLE VIEW */}
      {activeView === 'list' &&
        (filteredItems.length === 0 ? (
          <EmptyState
            title="No Planned Items Match"
            description="Adjust your search or filters, or create a new scheduled item."
            actionLabel="New Schedule Item"
            onAction={() => openCreateModal()}
            secondaryActionLabel={hasActiveFilters ? 'Reset Filters' : undefined}
            onSecondaryAction={hasActiveFilters ? clearAllFilters : undefined}
          />
        ) : (
          <div className={`${STUDIO_TOKENS.surfacePrimary} overflow-x-auto`}>
            <table className="w-full text-start border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs font-medium text-[var(--cf-text-muted)]">
                  <th className="py-3 px-4 text-start">Date & Time</th>
                  <th className="py-3 px-3 text-start">Content Deliverable</th>
                  <th className="py-3 px-3 text-start">Platform & Format</th>
                  <th className="py-3 px-3 text-start">Campaign / Link</th>
                  <th className="py-3 px-3 text-start">Priority</th>
                  <th className="py-3 px-3 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cf-border-subtle)] text-xs">
                {filteredItems.map((item) => {
                  const effective = getEffectivePlannerStatus(item, todayIso);
                  const stored = getStoredPlannerStatus(item);
                  const statusMeta = PLANNER_STATUS_META[effective];
                  const prioMeta = PLANNER_PRIORITY_META[item.priority || 'medium'];
                  const platformId = resolvePlannerPlatformId(item);
                  const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
                  const campaign = item.campaignId
                    ? campaignMap.get(item.campaignId)
                    : undefined;
                  const linkedProject = item.projectId
                    ? projectMap.get(item.projectId)
                    : undefined;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      className="hover:bg-[var(--cf-bg-surface)] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                        <div
                          className={
                            effective === 'overdue'
                              ? 'text-[var(--cf-danger-text)] font-semibold'
                              : 'text-[var(--cf-accent-text)] font-medium'
                          }
                        >
                          {item.plannedDate}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          {item.plannedTime} ·{' '}
                          {item.isConfirmedDate ? 'Confirmed' : 'Tentative'}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 max-w-xs">
                        <div className="font-semibold text-[var(--cf-text-primary)] truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)] truncate">
                          {item.objective}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${platformMeta.badgeClass}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${platformMeta.dotClass}`}
                          />
                          {getDisplayPlatformLabel(item)}
                        </span>
                        <div className="text-[11px] text-[var(--cf-text-muted)] mt-1">
                          {item.contentFormat}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex flex-col gap-1">
                          {campaign && (
                            <span
                              className={`inline-flex w-fit rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                                CAMPAIGN_COLOR_CLASSES[campaign.color].badge
                              }`}
                            >
                              {campaign.name}
                            </span>
                          )}
                          {linkedProject && (
                            <span className="text-[11px] text-[var(--cf-text-muted)] truncate max-w-[160px]">
                              Project: {linkedProject.title}
                            </span>
                          )}
                          {!campaign && !linkedProject && (
                            <span className="text-[11px] text-[var(--cf-text-muted)]">—</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${prioMeta.badgeClass}`}
                        >
                          {prioMeta.label}
                        </span>
                      </td>

                      <td
                        className="py-3.5 px-3 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-col gap-1">
                          <select
                            aria-label={`Status for ${item.title}`}
                            value={stored}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                item,
                                e.target.value as PlannerWorkflowStatus
                              )
                            }
                            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2 py-1 text-xs text-[var(--cf-text-primary)]"
                          >
                            {KANBAN_COLUMNS.map((col) => (
                              <option key={col.status} value={col.status}>
                                {col.label}
                              </option>
                            ))}
                          </select>
                          {effective === 'overdue' && (
                            <span
                              className={`inline-flex w-fit rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                            >
                              Overdue
                            </span>
                          )}
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-4 text-end whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-interactive)] hover:text-[var(--cf-text-primary)] transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateItem(item)}
                            aria-label={`Duplicate ${item.title}`}
                            className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-interactive)] hover:text-[var(--cf-text-primary)] transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePlannerItem(item.id)}
                            aria-label={`Delete ${item.title}`}
                            className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-danger-soft)] hover:text-[var(--cf-danger-text)] transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}

      {/* VIEW 5: KANBAN WORKFLOW BOARD */}
      {activeView === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
          {KANBAN_COLUMNS.map((col) => {
            const colItems = filteredItems.filter(
              (item) => getStoredPlannerStatus(item) === col.status
            );
            const meta = PLANNER_STATUS_META[col.status];
            const colKey = `kanban-${col.status}`;
            const isDropTarget = dropTargetKey === colKey;

            return (
              <section
                key={col.status}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetKey(colKey);
                }}
                onDragLeave={() => {
                  if (dropTargetKey === colKey) setDropTargetKey(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId =
                    e.dataTransfer.getData('text/plain') || draggingItemId;
                  setDropTargetKey(null);
                  setDraggingItemId(null);
                  if (droppedId) {
                    const target = normalizedItems.find((i) => i.id === droppedId);
                    if (target) handleQuickStatusChange(target, col.status);
                  }
                }}
                className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 flex flex-col gap-3 min-h-[340px] transition-colors ${
                  isDropTarget ? 'ring-2 ring-[var(--cf-accent)] bg-[var(--cf-accent-soft)]' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                    <h2 className="text-xs font-semibold text-[var(--cf-text-primary)]">
                      {col.label}
                    </h2>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-[var(--cf-accent-text)]">
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--cf-border-default)] p-4 text-center text-[11px] text-[var(--cf-text-muted)]">
                      Drop item here
                    </div>
                  ) : (
                    colItems.map((item) => {
                      const effective = getEffectivePlannerStatus(item, todayIso);
                      const platformId = resolvePlannerPlatformId(item);
                      const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
                      const prioMeta =
                        PLANNER_PRIORITY_META[item.priority || 'medium'];
                      const campaign = item.campaignId
                        ? campaignMap.get(item.campaignId)
                        : undefined;

                      return (
                        <article
                          key={item.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggingItemId(item.id);
                            e.dataTransfer.setData('text/plain', item.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggingItemId(null);
                            setDropTargetKey(null);
                          }}
                          onClick={() => setSelectedItemId(item.id)}
                          className="cursor-pointer rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] p-3 space-y-2 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium ${platformMeta.badgeClass}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${platformMeta.dotClass}`}
                              />
                              {getDisplayPlatformLabel(item)}
                            </span>
                            <span
                              className={`font-mono ${
                                effective === 'overdue'
                                  ? 'text-[var(--cf-danger-text)] font-semibold'
                                  : 'text-[var(--cf-text-muted)]'
                              }`}
                            >
                              {item.plannedDate}
                            </span>
                          </div>

                          <h3 className="text-xs font-semibold text-[var(--cf-text-primary)] leading-snug">
                            {item.title}
                          </h3>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span
                              className={`rounded-md border px-1.5 py-0.5 font-medium ${prioMeta.badgeClass}`}
                            >
                              {prioMeta.label}
                            </span>
                            {effective === 'overdue' && (
                              <span className="rounded-md border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-1.5 py-0.5 font-medium text-[var(--cf-danger-text)]">
                                Overdue
                              </span>
                            )}
                            {campaign && (
                              <span
                                className={`rounded-md border px-1.5 py-0.5 truncate max-w-[130px] ${
                                  CAMPAIGN_COLOR_CLASSES[campaign.color].badge
                                }`}
                              >
                                {campaign.name}
                              </span>
                            )}
                          </div>

                          {/* Mobile-friendly move & action row */}
                          <div
                            className="pt-2 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label={`Move ${item.title} stage`}
                              value={col.status}
                              onChange={(e) =>
                                handleQuickStatusChange(
                                  item,
                                  e.target.value as PlannerWorkflowStatus
                                )
                              }
                              className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-1.5 py-1 text-[11px] text-[var(--cf-text-primary)] min-w-0 flex-1"
                            >
                              {KANBAN_COLUMNS.map((c) => (
                                <option key={c.status} value={c.status}>
                                  {c.label}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.title}`}
                              className="p-1 rounded-lg text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] shrink-0 transition-colors"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* VIEW 6: WORKLOAD & SCHEDULE OVERVIEW */}
      {activeView === 'overview' && (
        <WorkloadOverviewPanel
          workload={workload}
          preferences={schedulingPreferences}
          onUpdatePreferences={(next) => {
            onUpdateSchedulingPreferences(next);
            setFeedback('Updated scheduling capacity thresholds.');
          }}
          onSelectItem={(item) => setSelectedItemId(item.id)}
        />
      )}

      {/* VIEW 7: CAMPAIGN PLANNING */}
      {activeView === 'campaigns' && (
        <CampaignManagerPanel
          campaigns={campaigns}
          plannerItems={normalizedItems}
          activeCampaignFilterId={campaignFilter}
          onFilterByCampaign={(campId) => {
            setCampaignFilter(campId);
            setActiveView('month');
            setFeedback(
              campId === 'All'
                ? 'Cleared campaign filter.'
                : `Filtered calendar by campaign "${campaignMap.get(campId)?.name || campId}".`
            );
          }}
          onCreateCampaign={(camp) => {
            onCreateCampaign(camp);
            setFeedback(`Created campaign "${camp.name}".`);
          }}
          onUpdateCampaign={(camp) => {
            onUpdateCampaign(camp);
            setFeedback(`Updated campaign "${camp.name}".`);
          }}
          onDeleteCampaign={(campId) => {
            const name = campaignMap.get(campId)?.name || 'Campaign';
            onDeleteCampaign(campId);
            if (campaignFilter === campId) setCampaignFilter('All');
            setFeedback(
              `Deleted campaign "${name}". All linked content items were safely preserved.`
            );
          }}
          onScheduleInCampaign={(campId) => openCreateModal(anchorDate, campId)}
        />
      )}

      {/* Quick-Schedule From Pipeline Modal */}
      <ModalDialog
        isOpen={isPipelineModalOpen}
        title="Schedule From CreatorFlow Pipeline"
        subtitle="Turn existing Ideas, Projects, Scripts, or Storyboards into scheduled calendar items without duplicating projects."
        onClose={() => setIsPipelineModalOpen(false)}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="pipe-date"
                className={STUDIO_TOKENS.labelField}
              >
                Target Schedule Date
              </label>
              <input
                id="pipe-date"
                type="date"
                value={pipelineDate}
                onChange={(e) => setPipelineDate(e.target.value)}
                className={`${STUDIO_TOKENS.inputField} font-mono`}
              />
            </div>
            <div>
              <label
                htmlFor="pipe-camp"
                className={STUDIO_TOKENS.labelField}
              >
                Assign to Campaign (Optional)
              </label>
              <select
                id="pipe-camp"
                value={pipelineCampaignId}
                onChange={(e) => setPipelineCampaignId(e.target.value)}
                className={`w-full ${STUDIO_TOKENS.selectField}`}
              >
                <option value="">No Campaign</option>
                {campaigns
                  .filter((c) => !c.isArchived)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 border-b border-[var(--cf-border-subtle)] pb-2.5">
            {(
              [
                { id: 'projects', label: 'Projects', icon: FolderKanban },
                { id: 'ideas', label: 'Idea Lab', icon: Lightbulb },
                { id: 'scripts', label: 'Scripts Ready', icon: FileText },
                { id: 'storyboards', label: 'Storyboards', icon: Film },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPipelineTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    pipelineTab === t.id
                      ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)]'
                      : 'bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 pe-1">
            {pipelineTab === 'projects' &&
              projects
                .filter((p) => !p.isArchived)
                .map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-[var(--cf-text-muted)]">
                        {proj.primaryPlatform} · {proj.workflowStage} · {proj.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleScheduleFromProject(proj, 'project')}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Schedule
                    </button>
                  </div>
                ))}

            {pipelineTab === 'ideas' &&
              ideas
                .filter((i) => i.status !== 'archived')
                .map((idea) => (
                  <div
                    key={idea.id}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {idea.title}
                      </div>
                      <div className="text-[11px] text-[var(--cf-text-muted)]">
                        {idea.platform} · {idea.contentFormat}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleScheduleFromIdea(idea)}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Schedule
                    </button>
                  </div>
                ))}

            {pipelineTab === 'scripts' &&
              projects
                .filter(
                  (p) =>
                    !p.isArchived &&
                    (p.script.hook.trim().length > 0 ||
                      p.script.mainBody.trim().length > 0)
                )
                .map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-[var(--cf-text-muted)] truncate">
                        Hook: {proj.script.hook || 'Drafted script body'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleScheduleFromProject(proj, 'script')}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Schedule Script
                    </button>
                  </div>
                ))}

            {pipelineTab === 'storyboards' &&
              projects
                .filter((p) => !p.isArchived && p.scenes.length > 0)
                .map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {proj.title}
                      </div>
                      <div className="text-[11px] text-[var(--cf-text-muted)]">
                        {proj.scenes.length} storyboard scenes · {proj.aspectRatio}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleScheduleFromProject(proj, 'storyboard')
                      }
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Schedule Storyboard
                    </button>
                  </div>
                ))}
          </div>
        </div>
      </ModalDialog>

      {/* Complete Stage 5 Create / Edit Schedule Modal */}
      <PlannerItemModal
        isOpen={isItemModalOpen}
        editingItem={editingItem}
        defaultDate={modalDefaultDate}
        defaultTimezone={schedulingPreferences.timezone}
        defaultCampaignId={modalDefaultCampaignId}
        projects={projects}
        ideas={ideas}
        mediaAssets={mediaAssets}
        campaigns={campaigns}
        activeProject={activeProject}
        onClose={() => {
          setIsItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItemModal}
      />

      {/* Item Detail & 13 Contextual AI Actions Drawer */}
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
          openEditModal(it);
        }}
        onUpdate={(updated, syncProj) => {
          onUpdatePlannerItem(updated, syncProj);
        }}
        onDuplicate={handleDuplicateItem}
        onCreateRepurposedItem={(newItem) => {
          onCreatePlannerItems([newItem]);
          setSelectedItemId(newItem.id);
          setFeedback(
            `Created repurposed schedule item "${newItem.title}" for ${getDisplayPlatformLabel(newItem)}.`
          );
        }}
        onDelete={(id) => {
          onDeletePlannerItem(id);
          setSelectedItemId(null);
          setFeedback('Removed item from Content Planner.');
        }}
        onOpenProject={onOpenProject}
        onOpenPageForProject={onOpenPageForProject}
        onRecordAiUsage={onRecordAiUsage}
      />

      {/* Smart AI Content Scheduler Modal (Preview-Before-Save) */}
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
          setFeedback(
            `Added ${newItems.length} AI-planned schedule item(s) without overwriting existing items.`
          );
        }}
        onRecordAiUsage={onRecordAiUsage}
      />

      {/* Best-Time Planning Assistant Modal (Honest General Guidance) */}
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
          setFeedback('Saved preferred scheduling timezone and platform time windows.');
        }}
        onRecordAiUsage={onRecordAiUsage}
      />

      <SmartWorkflowAssistant
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        wizardId="content-planner"
        accent="cyan"
        title={isRtl ? 'معالج جدولة المحتوى' : 'Guided Schedule Wizard'}
        subtitle={
          isRtl
            ? 'جدول منشوراً واحداً أو سلسلة متباعدة خطوة بخطوة مع حفظ المسودة تلقائياً.'
            : 'Plan a single release or an evenly spaced series step by step with active project defaults.'
        }
        activeProject={activeProject}
        initialState={plannerWizardInitialState}
        steps={plannerWizardSteps}
        completeLabel={isRtl ? 'حفظ في المخطط' : 'Add to Planner'}
        onComplete={handleCompletePlannerWizard}
      />
    </div>
  );
};
