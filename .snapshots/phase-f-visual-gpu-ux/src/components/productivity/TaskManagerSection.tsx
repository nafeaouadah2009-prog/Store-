import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Columns3,
  List,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CreatorCampaign,
  CreatorTask,
  CreatorTaskCategory,
  CreatorTaskPriority,
  CreatorTaskStatus,
  ProductivityTemplate,
  Project,
  TaskRecurrenceFrequency,
} from '../../types/creatorflow';
import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  classifyTaskBucket,
  createCreatorTask,
  createProductivityId,
  filterAndSortTasks,
  getTodayIsoDate,
} from '../../utils/productivityUtils';
import {
  PriorityBadge,
  StatusBadge,
  type PriorityLevel,
} from '../ui/DataDisplay';
import { Alert } from '../ui/FeedbackPrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
  type SemanticTone,
} from '../../styles/designTokens';

interface TaskManagerSectionProps {
  tasks: CreatorTask[];
  projects: Project[];
  campaigns: CreatorCampaign[];
  templates: ProductivityTemplate[];
  onUpsertTask: (task: CreatorTask) => void;
  onDeleteTask: (taskId: string) => void;
  onBulkUpdateStatus: (taskIds: string[], status: CreatorTaskStatus) => void;
  onGenerateRecurringTasks: () => string;
  onApplyTemplate: (
    templateId: string,
    projectId?: string | null,
    campaignId?: string | null
  ) => void;
}

type TaskViewMode = 'list' | 'board' | 'calendar';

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

function mapStatusTone(status: CreatorTaskStatus): SemanticTone {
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

export const TaskManagerSection: React.FC<TaskManagerSectionProps> = ({
  tasks,
  projects,
  campaigns,
  templates,
  onUpsertTask,
  onDeleteTask,
  onBulkUpdateStatus,
  onGenerateRecurringTasks,
  onApplyTemplate,
}) => {
  const todayIso = getTodayIsoDate();
  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CreatorTaskStatus | 'All'>('All');
  const [priorityFilter, setPriorityFilter] = useState<CreatorTaskPriority | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<CreatorTaskCategory | 'All'>('All');
  const [projectFilter, setProjectFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'updatedAt' | 'title'>('dueDate');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<CreatorTaskStatus>('Completed');
  const [recurringNotice, setRecurringNotice] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<CreatorTask | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form state for create/edit drawer
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formStatus, setFormStatus] = useState<CreatorTaskStatus>('To Do');
  const [formPriority, setFormPriority] = useState<CreatorTaskPriority>('Medium');
  const [formCategory, setFormCategory] = useState<CreatorTaskCategory>('Planning');
  const [formDueDate, setFormDueDate] = useState(todayIso);
  const [formDueTime, setFormDueTime] = useState('');
  const [formProjectId, setFormProjectId] = useState('');
  const [formCampaignId, setFormCampaignId] = useState('');
  const [formEstimatedMin, setFormEstimatedMin] = useState('');
  const [formActualMin, setFormActualMin] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formChecklistText, setFormChecklistText] = useState('');
  const [formRecurrenceEnabled, setFormRecurrenceEnabled] = useState(false);
  const [formRecurrenceFreq, setFormRecurrenceFreq] = useState<TaskRecurrenceFrequency>('weekly');
  const [formRecurrenceInterval, setFormRecurrenceInterval] = useState(1);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const campaignMap = useMemo(() => new Map(campaigns.map((c) => [c.id, c])), [campaigns]);

  const filteredTasks = useMemo(
    () =>
      filterAndSortTasks(
        tasks,
        {
          search,
          status: statusFilter,
          priority: priorityFilter,
          category: categoryFilter,
          projectId: projectFilter,
          sortBy,
        },
        todayIso
      ),
    [tasks, search, statusFilter, priorityFilter, categoryFilter, projectFilter, sortBy, todayIso]
  );

  const openCreateForm = () => {
    setEditingTask(null);
    setFormTitle('');
    setFormDesc('');
    setFormStatus('To Do');
    setFormPriority('Medium');
    setFormCategory('Planning');
    setFormDueDate(todayIso);
    setFormDueTime('');
    setFormProjectId('');
    setFormCampaignId('');
    setFormEstimatedMin('');
    setFormActualMin('');
    setFormTags('');
    setFormChecklistText('');
    setFormRecurrenceEnabled(false);
    setFormRecurrenceFreq('weekly');
    setFormRecurrenceInterval(1);
    setIsCreating(true);
  };

  const openEditForm = (task: CreatorTask) => {
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDesc(task.description || '');
    setFormStatus(task.status);
    setFormPriority(task.priority);
    setFormCategory(task.category);
    setFormDueDate(task.dueDate || '');
    setFormDueTime(task.dueTime || '');
    setFormProjectId(task.projectId || '');
    setFormCampaignId(task.campaignId || '');
    setFormEstimatedMin(task.estimatedMinutes ? String(task.estimatedMinutes) : '');
    setFormActualMin(task.actualMinutes !== undefined ? String(task.actualMinutes) : '');
    setFormTags(task.tags.join(', '));
    setFormChecklistText(task.checklist.map((c) => c.label).join('\n'));
    setFormRecurrenceEnabled(Boolean(task.recurrence?.enabled));
    setFormRecurrenceFreq(task.recurrence?.frequency || 'weekly');
    setFormRecurrenceInterval(task.recurrence?.interval || 1);
    setIsCreating(true);
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    const checklistLines = formChecklistText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const existingCheckMap = new Map(
      (editingTask?.checklist || []).map((c) => [c.label, c.completed])
    );

    const checklist = checklistLines.map((label) => ({
      id: createProductivityId('chk'),
      label,
      completed: existingCheckMap.get(label) || false,
    }));

    const parsedEst = formEstimatedMin ? Number(formEstimatedMin) : undefined;
    const parsedAct = formActualMin !== '' ? Number(formActualMin) : undefined;

    const nextTask = createCreatorTask({
      ...(editingTask || {}),
      title: formTitle.trim(),
      description: formDesc.trim(),
      status: formStatus,
      priority: formPriority,
      category: formCategory,
      dueDate: formDueDate || undefined,
      dueTime: formDueTime || undefined,
      projectId: formProjectId || null,
      campaignId: formCampaignId || null,
      estimatedMinutes: parsedEst && !Number.isNaN(parsedEst) ? parsedEst : undefined,
      actualMinutes:
        parsedAct !== undefined && !Number.isNaN(parsedAct) && parsedAct >= 0
          ? parsedAct
          : undefined,
      tags: formTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      checklist,
      recurrence: formRecurrenceEnabled
        ? {
            enabled: true,
            frequency: formRecurrenceFreq,
            interval: Math.max(1, formRecurrenceInterval),
            lastGeneratedDate: editingTask?.recurrence?.lastGeneratedDate,
          }
        : undefined,
    });

    onUpsertTask(nextTask);
    setIsCreating(false);
    setEditingTask(null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleChecklistItem = (task: CreatorTask, itemId: string) => {
    onUpsertTask({
      ...task,
      checklist: task.checklist.map((c) =>
        c.id === itemId ? { ...c, completed: !c.completed } : c
      ),
      updatedAt: new Date().toISOString(),
    });
  };

  const groupedByDate = useMemo(() => {
    const map = new Map<string, CreatorTask[]>();
    for (const t of filteredTasks) {
      const key = t.dueDate || 'Unscheduled';
      const arr = map.get(key) || [];
      arr.push(t);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === 'Unscheduled') return 1;
      if (b === 'Unscheduled') return -1;
      return a.localeCompare(b);
    });
  }, [filteredTasks]);

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Toolbar */}
      <div className={`${SURFACE_TOKENS.card} p-4 sm:p-5 space-y-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={openCreateForm}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
              <span>New Task</span>
            </button>
            <button
              type="button"
              onClick={() => setRecurringNotice(onGenerateRecurringTasks())}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <RefreshCw
                className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
              <span>Run Recurring Check</span>
            </button>
            <select
              aria-label="Apply task template"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onApplyTemplate(
                    e.target.value,
                    projectFilter !== 'All' ? projectFilter : null
                  );
                  e.target.value = '';
                }
              }}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="">Apply Task Template...</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.tasks.length} tasks)
                </option>
              ))}
            </select>
          </div>

          {/* View Switcher */}
          <div
            role="group"
            aria-label="Task view mode"
            className="inline-flex rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-1 gap-1"
          >
            {(
              [
                { id: 'list', label: 'List', icon: List },
                { id: 'board', label: 'Board', icon: Columns3 },
                { id: 'calendar', label: 'Schedule', icon: Calendar },
              ] as const
            ).map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setViewMode(v.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-sm)] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer min-h-[34px] ${
                    active
                      ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] shadow-[var(--cf-shadow-xs)] border border-[var(--cf-border-subtle)]'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                  <span>{v.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search
              className="h-3.5 w-3.5 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={ICON_STROKE_WIDTH}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks, tags, descriptions..."
              className={`${STUDIO_TOKENS.inputField} ps-9 py-2 text-xs`}
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CreatorTaskStatus | 'All')}
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">All Statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as CreatorTaskPriority | 'All')
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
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
          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as 'dueDate' | 'priority' | 'updatedAt' | 'title'
              )
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="dueDate">Sort: Due Date</option>
            <option value="priority">Sort: Priority</option>
            <option value="updatedAt">Sort: Recently Updated</option>
            <option value="title">Sort: Title</option>
          </select>
        </div>

        {/* Secondary Category Filter + Bulk Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as CreatorTaskCategory | 'All')
              }
              className={`${STUDIO_TOKENS.selectField} min-h-[34px] py-1`}
            >
              <option value="All">All Categories</option>
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <span className="text-xs text-[var(--cf-text-muted)] font-mono tabular-nums">
              Showing {filteredTasks.length} of {tasks.length} task(s)
            </span>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] px-3 py-1.5">
              <span className="text-xs font-semibold text-[var(--cf-primary-text)]">
                {selectedIds.length} selected
              </span>
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as CreatorTaskStatus)}
                className={`${STUDIO_TOKENS.selectField} min-h-[30px] py-0.5 px-2`}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  onBulkUpdateStatus(selectedIds, bulkStatus);
                  setSelectedIds([]);
                }}
                className={`${STUDIO_TOKENS.btnPrimary} min-h-[30px] px-2.5 py-1`}
              >
                Apply Status
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer px-1"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {recurringNotice && (
          <Alert
            tone="info"
            description={recurringNotice}
            onDismiss={() => setRecurringNotice(null)}
          />
        )}
      </div>

      {/* Create / Edit Task Form Panel */}
      {isCreating && (
        <form
          onSubmit={handleSaveTask}
          className={`${SURFACE_TOKENS.cardElevated} border-[var(--cf-primary-border)] p-5 space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {editingTask ? 'Edit Creator Task' : 'Create Creator Task'}
            </h3>
            <button
              type="button"
              aria-label="Close task form"
              onClick={() => {
                setIsCreating(false);
                setEditingTask(null);
              }}
              className={STUDIO_TOKENS.btnIcon}
            >
              <X className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>Task Title *</label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="e.g., Film B-roll inserts for Episode 14"
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>Description</label>
              <textarea
                rows={2}
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="Deliverable expectations, links, or notes..."
                className={`${STUDIO_TOKENS.inputField} min-h-[72px]`}
              />
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as CreatorTaskStatus)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>Priority</label>
              <select
                value={formPriority}
                onChange={(e) => setFormPriority(e.target.value as CreatorTaskPriority)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>Category</label>
              <select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as CreatorTaskCategory)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {TASK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={STUDIO_TOKENS.labelField}>Due Date</label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={(e) => setFormDueDate(e.target.value)}
                  className={`${STUDIO_TOKENS.inputField} px-2.5 text-xs`}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>Time (optional)</label>
                <input
                  type="time"
                  value={formDueTime}
                  onChange={(e) => setFormDueTime(e.target.value)}
                  className={`${STUDIO_TOKENS.inputField} px-2.5 text-xs`}
                />
              </div>
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>Linked Project</label>
              <select
                value={formProjectId}
                onChange={(e) => setFormProjectId(e.target.value)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>Linked Campaign</label>
              <select
                value={formCampaignId}
                onChange={(e) => setFormCampaignId(e.target.value)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                <option value="">None</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className={STUDIO_TOKENS.labelField}>Estimated Minutes</label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={formEstimatedMin}
                  onChange={(e) => setFormEstimatedMin(e.target.value)}
                  placeholder="e.g. 45"
                  className={`${STUDIO_TOKENS.inputField} text-xs`}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  Actual Minutes (tracked)
                </label>
                <input
                  type="number"
                  min={0}
                  max={2000}
                  value={formActualMin}
                  onChange={(e) => setFormActualMin(e.target.value)}
                  placeholder="Optional"
                  className={`${STUDIO_TOKENS.inputField} text-xs`}
                />
              </div>
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>Tags (comma-separated)</label>
              <input
                type="text"
                value={formTags}
                onChange={(e) => setFormTags(e.target.value)}
                placeholder="youtube, batching, sponsor"
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>

            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>
                Checklist Items (one per line)
              </label>
              <textarea
                rows={3}
                value={formChecklistText}
                onChange={(e) => setFormChecklistText(e.target.value)}
                placeholder={'Verify hook pacing\nExport 1080p master\nCheck captions'}
                className={`${STUDIO_TOKENS.inputField} min-h-[84px] text-xs`}
              />
            </div>

            {/* Recurring Rule Definition */}
            <div className="md:col-span-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 space-y-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={formRecurrenceEnabled}
                  onChange={(e) => setFormRecurrenceEnabled(e.target.checked)}
                />
                <span>
                  Enable Recurring Task Schedule (in-app deterministic occurrence generator)
                </span>
              </label>
              {formRecurrenceEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <select
                    value={formRecurrenceFreq}
                    onChange={(e) =>
                      setFormRecurrenceFreq(e.target.value as TaskRecurrenceFrequency)
                    }
                    className={STUDIO_TOKENS.selectField}
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="biweekly">Every 2 Weeks</option>
                    <option value="monthly">Monthly</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={formRecurrenceInterval}
                    onChange={(e) =>
                      setFormRecurrenceInterval(Math.max(1, Number(e.target.value)))
                    }
                    className={`${STUDIO_TOKENS.inputField} text-xs`}
                  />
                  <div className="text-[11px] text-[var(--cf-text-muted)] flex items-center">
                    Generates upcoming occurrences without duplicates when checked in-app.
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setEditingTask(null);
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      )}

      {/* Views */}
      {filteredTasks.length === 0 ? (
        <div className={`${SURFACE_TOKENS.card} p-10 text-center`}>
          <CheckSquare
            className="h-8 w-8 text-[var(--cf-text-muted)] mx-auto mb-2.5"
            strokeWidth={ICON_STROKE_WIDTH}
          />
          <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
            No tasks match your current filters
          </p>
          <p className="text-xs text-[var(--cf-text-muted)] mt-1">
            Create a task, clear filters, or apply a productivity workflow template above.
          </p>
        </div>
      ) : viewMode === 'list' ? (
        <div
          className={`${SURFACE_TOKENS.card} divide-y divide-[var(--cf-border-subtle)] overflow-hidden`}
        >
          {filteredTasks.map((task) => {
            const bucket = classifyTaskBucket(task, todayIso);
            const project = task.projectId ? projectMap.get(task.projectId) : null;
            const campaign = task.campaignId ? campaignMap.get(task.campaignId) : null;
            const checkedCount = task.checklist.filter((c) => c.completed).length;

            return (
              <div
                key={task.id}
                className="p-4 hover:bg-[var(--cf-bg-surface)]/70 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${task.title}`}
                    checked={selectedIds.includes(task.id)}
                    onChange={() => toggleSelect(task.id)}
                    className="mt-1 shrink-0"
                  />
                  <button
                    type="button"
                    aria-label={`Toggle completion for ${task.title}`}
                    onClick={() =>
                      onUpsertTask({
                        ...task,
                        status: task.status === 'Completed' ? 'To Do' : 'Completed',
                        completedAt:
                          task.status === 'Completed'
                            ? undefined
                            : new Date().toISOString(),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="mt-0.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-success)] cursor-pointer shrink-0"
                  >
                    {task.status === 'Completed' ? (
                      <CheckCircle2
                        className="h-4 w-4 text-[var(--cf-success)]"
                        strokeWidth={ICON_STROKE_WIDTH}
                      />
                    ) : (
                      <Circle className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(task)}
                        className={`text-sm font-semibold text-start hover:text-[var(--cf-primary-text)] cursor-pointer transition-colors ${
                          task.status === 'Completed'
                            ? 'line-through text-[var(--cf-text-muted)]'
                            : 'text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {task.title}
                      </button>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            onUpsertTask({
                              ...task,
                              status: e.target.value as CreatorTaskStatus,
                              completedAt:
                                e.target.value === 'Completed'
                                  ? task.completedAt || new Date().toISOString()
                                  : undefined,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className={`${STUDIO_TOKENS.selectField} min-h-[32px] py-1 px-2 text-[11px]`}
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="p-1.5 rounded-[var(--cf-radius-sm)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                        </button>
                      </div>
                    </div>

                    {task.description && (
                      <p className="text-xs text-[var(--cf-text-muted)] mt-1 line-clamp-2">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--cf-text-muted)]">
                      <PriorityBadge priority={mapPriority(task.priority)} />
                      <span className="font-medium text-[var(--cf-text-secondary)]">
                        {task.category}
                      </span>
                      {task.dueDate && (
                        <span
                          className={`font-mono tabular-nums ${
                            bucket === 'overdue'
                              ? 'text-[var(--cf-danger-text)] font-semibold'
                              : ''
                          }`}
                        >
                          Due {task.dueDate}
                          {task.dueTime ? ` ${task.dueTime}` : ''}
                        </span>
                      )}
                      {project && (
                        <span className="text-[var(--cf-primary-text)] font-medium">
                          Project: {project.title}
                        </span>
                      )}
                      {campaign && (
                        <span className="text-[var(--cf-info-text)] font-medium">
                          Campaign: {campaign.name}
                        </span>
                      )}
                      {task.estimatedMinutes && (
                        <span className="font-mono tabular-nums">
                          Est. {task.estimatedMinutes}m
                        </span>
                      )}
                      {task.actualMinutes !== undefined && (
                        <span className="font-mono tabular-nums text-[var(--cf-success-text)]">
                          Actual {task.actualMinutes}m
                        </span>
                      )}
                      {task.recurrence?.enabled && (
                        <StatusBadge
                          label={`Recurring · ${task.recurrence.frequency}`}
                          tone="info"
                          icon={
                            <RefreshCw
                              className="h-3 w-3"
                              strokeWidth={ICON_STROKE_WIDTH}
                            />
                          }
                        />
                      )}
                    </div>

                    {task.checklist.length > 0 && (
                      <div className="mt-2.5 ps-3 border-s border-[var(--cf-border-default)] space-y-1">
                        <div className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                          Checklist: {checkedCount}/{task.checklist.length}
                        </div>
                        {task.checklist.map((item) => (
                          <label
                            key={item.id}
                            className="flex items-center gap-2 text-xs text-[var(--cf-text-secondary)] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={item.completed}
                              onChange={() => handleToggleChecklistItem(task, item.id)}
                            />
                            <span
                              className={
                                item.completed
                                  ? 'line-through text-[var(--cf-text-muted)]'
                                  : ''
                              }
                            >
                              {item.label}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3">
          {TASK_STATUSES.map((colStatus) => {
            const colTasks = filteredTasks.filter((t) => t.status === colStatus);
            return (
              <div
                key={colStatus}
                className={`${SURFACE_TOKENS.cardSubtle} p-3 flex flex-col gap-2.5 min-h-[260px]`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-[var(--cf-border-subtle)]">
                  <StatusBadge
                    label={colStatus}
                    tone={mapStatusTone(colStatus)}
                    showDefaultIcon={false}
                  />
                  <span className="text-xs font-mono tabular-nums text-[var(--cf-text-muted)]">
                    {colTasks.length}
                  </span>
                </div>
                {colTasks.length === 0 ? (
                  <p className="text-xs text-[var(--cf-text-muted)] py-6 text-center">
                    No tasks
                  </p>
                ) : (
                  colTasks.map((t) => (
                    <div
                      key={t.id}
                      className={`${SURFACE_TOKENS.card} p-3 space-y-2`}
                    >
                      <button
                        type="button"
                        onClick={() => openEditForm(t)}
                        className="text-xs font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] text-start cursor-pointer block w-full"
                      >
                        {t.title}
                      </button>
                      <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--cf-text-muted)]">
                        <PriorityBadge priority={mapPriority(t.priority)} />
                        <span className="font-mono tabular-nums">
                          {t.dueDate || 'No date'}
                        </span>
                      </div>
                      <select
                        aria-label={`Move ${t.title}`}
                        value={t.status}
                        onChange={(e) =>
                          onUpsertTask({
                            ...t,
                            status: e.target.value as CreatorTaskStatus,
                            completedAt:
                              e.target.value === 'Completed'
                                ? new Date().toISOString()
                                : undefined,
                            updatedAt: new Date().toISOString(),
                          })
                        }
                        className={`${STUDIO_TOKENS.selectField} w-full min-h-[32px] py-1 px-2 text-[11px]`}
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            Move to {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByDate.map(([dateKey, dayTasks]) => (
            <div key={dateKey} className={`${SURFACE_TOKENS.card} p-4`}>
              <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--cf-border-subtle)]">
                <span
                  className={`text-xs font-semibold font-mono tabular-nums ${
                    dateKey !== 'Unscheduled' && dateKey < todayIso
                      ? 'text-[var(--cf-danger-text)]'
                      : dateKey === todayIso
                      ? 'text-[var(--cf-primary-text)]'
                      : 'text-[var(--cf-text-primary)]'
                  }`}
                >
                  {dateKey === todayIso ? `Today · ${dateKey}` : dateKey}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                  {dayTasks.length} task(s)
                </span>
              </div>
              <div className="space-y-2">
                {dayTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => openEditForm(t)}
                      className="text-xs font-medium text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] text-start truncate cursor-pointer"
                    >
                      {t.title}
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-[var(--cf-text-muted)]">
                        {t.category}
                      </span>
                      <StatusBadge
                        label={t.status}
                        tone={mapStatusTone(t.status)}
                        showDefaultIcon={false}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
