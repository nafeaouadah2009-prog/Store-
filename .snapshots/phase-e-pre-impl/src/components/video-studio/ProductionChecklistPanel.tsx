import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Film,
  Loader2,
  Paperclip,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  MediaAsset,
  ProductionChecklistCategory,
  VideoProductionProject,
  VideoProductionTask,
} from '../../types/creatorflow';
import type { AiModelId, AiUsageRecord, AiVideoChecklistResponse } from '../../types/ai';
import { generateAiVideoChecklist } from '../../services/aiClientService';
import {
  CHECKLIST_CATEGORIES,
  createVideoEntityId,
} from '../../utils/videoStudioUtils';

interface ProductionChecklistPanelProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  onChangeProject: (patch: Partial<VideoProductionProject>) => void;
  aiModel?: AiModelId;
  onRecordAiUsage?: (record: AiUsageRecord) => void;
  onToast?: (msg: string) => void;
}

const PRIORITY_STYLES: Record<VideoProductionTask['priority'], string> = {
  urgent: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200',
  high: 'border-amber-500/40 bg-amber-500/12 text-amber-800 dark:text-amber-200',
  medium: 'border-cyan-500/40 bg-cyan-500/12 text-cyan-800 dark:text-cyan-200',
  low: 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)]',
};

const VALID_CATEGORIES = new Set<string>(CHECKLIST_CATEGORIES.map((c) => c.id));

function normalizeCategory(raw: string): ProductionChecklistCategory {
  const lower = (raw || '').toLowerCase().trim().replace(/\s+/g, '-');
  if (VALID_CATEGORIES.has(lower)) return lower as ProductionChecklistCategory;
  if (lower.includes('script')) return 'script';
  if (lower.includes('story')) return 'storyboard';
  if (lower.includes('shot')) return 'shot-planning';
  if (lower.includes('media')) return 'media-preparation';
  if (lower.includes('film')) return 'filming';
  if (lower.includes('record')) return 'recording';
  if (lower.includes('edit')) return 'editing';
  if (lower.includes('audio')) return 'audio';
  if (lower.includes('design')) return 'design';
  if (lower.includes('review')) return 'review';
  if (lower.includes('export')) return 'export';
  return 'pre-production';
}

export const ProductionChecklistPanel: React.FC<ProductionChecklistPanelProps> = ({
  project,
  mediaAssets,
  onChangeProject,
  aiModel,
  onRecordAiUsage,
  onToast,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductionChecklistCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | VideoProductionTask['priority']>('all');

  // New task form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductionChecklistCategory>('pre-production');
  const [priority, setPriority] = useState<VideoProductionTask['priority']>('medium');
  const [deadline, setDeadline] = useState('');
  const [sceneId, setSceneId] = useState('');
  const [mediaAssetId, setMediaAssetId] = useState('');
  const [notes, setNotes] = useState('');

  // AI checklist generation
  const [aiConstraints, setAiConstraints] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<AiVideoChecklistResponse | null>(null);
  const [selectedAiIndices, setSelectedAiIndices] = useState<number[]>([]);

  const tasks = project.checklistTasks;

  const progress = useMemo(() => {
    const completed = tasks.filter((t) => t.completed).length;
    const percent = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
    const byCategory = CHECKLIST_CATEGORIES.map((cat) => {
      const catTasks = tasks.filter((t) => t.category === cat.id);
      const catDone = catTasks.filter((t) => t.completed).length;
      return { ...cat, total: catTasks.length, done: catDone };
    });
    return { completed, total: tasks.length, percent, byCategory };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (statusFilter === 'open' && t.completed) return false;
      if (statusFilter === 'completed' && !t.completed) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [tasks, categoryFilter, statusFilter, priorityFilter]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newTask: VideoProductionTask = {
      id: createVideoEntityId('task'),
      title: title.trim(),
      category,
      priority,
      deadline: deadline || undefined,
      completed: false,
      sceneId: sceneId || null,
      mediaAssetId: mediaAssetId || null,
      notes: notes.trim() || undefined,
    };
    onChangeProject({ checklistTasks: [...tasks, newTask] });
    setTitle('');
    setDeadline('');
    setSceneId('');
    setMediaAssetId('');
    setNotes('');
    onToast?.(`Added checklist task "${newTask.title}".`);
  };

  const handleToggleTask = (id: string) => {
    onChangeProject({
      checklistTasks: tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    });
  };

  const handleUpdateTask = (id: string, patch: Partial<VideoProductionTask>) => {
    onChangeProject({
      checklistTasks: tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const handleDeleteTask = (id: string) => {
    onChangeProject({
      checklistTasks: tasks.filter((t) => t.id !== id),
    });
  };

  const handleGenerateAiChecklist = async () => {
    setAiBusy(true);
    setAiError(null);
    setAiDraft(null);
    try {
      const res = await generateAiVideoChecklist({
        projectTitle: project.title,
        videoFormat: project.videoType,
        platform: project.platform,
        productionMethod: project.productionMethod,
        language: project.language,
        sceneCount: project.scenes.length,
        hasScript: Boolean(project.scriptId),
        hasMediaCount: project.projectMediaAssetIds.length,
        productionConstraints: aiConstraints.trim() || undefined,
        model: aiModel,
      });
      setAiDraft(res);
      setSelectedAiIndices(res.tasks.map((_, i) => i));
      onRecordAiUsage?.({
        id: createVideoEntityId('aiu'),
        kind: 'tool',
        toolId: 'storyboard-assistance',
        model: res.model,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI production checklist.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleApplyAiTasks = () => {
    if (!aiDraft) return;
    const existingLower = new Set(tasks.map((t) => t.title.trim().toLowerCase()));
    const toAdd: VideoProductionTask[] = aiDraft.tasks
      .filter((_, idx) => selectedAiIndices.includes(idx))
      .filter((t) => !existingLower.has(t.title.trim().toLowerCase()))
      .map((t) => ({
        id: createVideoEntityId('task'),
        title: t.title.trim(),
        category: normalizeCategory(t.category),
        priority: t.priority || 'medium',
        completed: false,
        notes: t.notes || undefined,
      }));

    if (toAdd.length > 0) {
      onChangeProject({ checklistTasks: [...tasks, ...toAdd] });
      onToast?.(`Merged ${toAdd.length} AI production task(s) into checklist.`);
    } else {
      onToast?.('No new unique tasks selected to add.');
    }
    setAiDraft(null);
  };

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <section className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-editorial text-lg font-medium text-[var(--cf-text-primary)]">
              <CheckSquare
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span>Video Production Checklist</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
              Track all 12 stages of video production with priorities, deadlines, scene links, and asset links.
            </p>
          </div>
          <div className="text-end">
            <div className="font-mono text-xl font-semibold text-[var(--cf-text-primary)]">
              {progress.percent}%
            </div>
            <div className="text-[11px] text-[var(--cf-text-muted)]">
              {progress.completed} of {progress.total} completed
            </div>
          </div>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-[var(--cf-bg-inset)]">
          <div
            className="h-full bg-gradient-to-r from-violet-500 via-cyan-500 to-emerald-500 transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        {/* 12 Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              categoryFilter === 'all'
                ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary)]'
                : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            All ({progress.total})
          </button>
          {progress.byCategory.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                categoryFilter === cat.id
                  ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary)]'
                  : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              {cat.label} ({cat.done}/{cat.total})
            </button>
          ))}
        </div>
      </section>

      {/* AI Checklist Generator */}
      <section className="space-y-3 rounded-2xl border border-violet-500/30 bg-[var(--cf-bg-elevated)] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={aiConstraints}
            onChange={(e) => setAiConstraints(e.target.value)}
            placeholder="Optional filming/production constraints (e.g., solo creator, natural light only, 1-day turnaround)..."
            className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
          />
          <button
            type="button"
            disabled={aiBusy}
            onClick={handleGenerateAiChecklist}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)] disabled:opacity-50"
          >
            {aiBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>{aiBusy ? 'Building Checklist...' : 'AI Generate Tailored Tasks'}</span>
          </button>
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
            {aiError}
          </div>
        )}

        {aiDraft && (
          <div className="space-y-3 rounded-xl border border-cyan-500/40 bg-[var(--cf-bg-inset)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-2.5">
              <div>
                <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                  AI Checklist Preview ({selectedAiIndices.length}/{aiDraft.tasks.length} selected)
                </div>
                <p className="text-[11px] text-[var(--cf-text-muted)]">{aiDraft.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyAiTasks}
                  className="rounded-lg bg-[var(--cf-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--cf-primary-hover)]"
                >
                  Merge Selected Tasks
                </button>
                <button
                  type="button"
                  onClick={() => setAiDraft(null)}
                  className="rounded-lg border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]"
                >
                  Cancel
                </button>
              </div>
            </div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pe-1">
              {aiDraft.tasks.map((t, idx) => {
                const checked = selectedAiIndices.includes(idx);
                return (
                  <label
                    key={`${t.title}-${idx}`}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-2.5 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedAiIndices((prev) =>
                          prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                        )
                      }
                      className="mt-0.5 rounded border-[var(--cf-border-strong)] accent-[var(--cf-primary)]"
                    />
                    <div className="flex-1">
                      <div className="font-medium text-[var(--cf-text-primary)]">{t.title}</div>
                      <div className="mt-0.5 text-[10px] text-[var(--cf-text-muted)]">
                        {normalizeCategory(t.category)} · {t.priority}
                        {t.notes ? ` · ${t.notes}` : ''}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Add Task Form + Task List */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAddTask}
          className="space-y-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 lg:col-span-4"
        >
          <h3 className="flex items-center gap-2 border-b border-[var(--cf-border-subtle)] pb-2.5 text-sm font-semibold text-[var(--cf-text-primary)]">
            <Plus className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>Add Production Task</span>
          </h3>

          <div>
            <label
              htmlFor="chk-title"
              className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
            >
              Task Title *
            </label>
            <input
              id="chk-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Export 9:16 caption safe-zone check"
              className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="chk-cat"
                className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
              >
                Category
              </label>
              <select
                id="chk-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductionChecklistCategory)}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {CHECKLIST_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="chk-prio"
                className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
              >
                Priority
              </label>
              <select
                id="chk-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as VideoProductionTask['priority'])}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="chk-date"
              className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
            >
              Deadline (optional)
            </label>
            <input
              id="chk-date"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="chk-scene"
                className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
              >
                Link Scene
              </label>
              <select
                id="chk-scene"
                value={sceneId}
                onChange={(e) => setSceneId(e.target.value)}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="">None</option>
                {project.scenes.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    Scene {sc.order}: {sc.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="chk-media"
                className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
              >
                Link Media Asset
              </label>
              <select
                id="chk-media"
                value={mediaAssetId}
                onChange={(e) => setMediaAssetId(e.target.value)}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="">None</option>
                {mediaAssets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="chk-notes"
              className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
            >
              Notes
            </label>
            <textarea
              id="chk-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional instructions or handoff notes..."
              className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[var(--cf-primary)] py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--cf-primary-hover)]"
          >
            Add Task to Checklist
          </button>
        </form>

        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-4 py-2.5">
            <div className="text-xs text-[var(--cf-text-secondary)]">
              Showing <strong className="text-[var(--cf-text-primary)]">{filteredTasks.length}</strong> of{' '}
              {tasks.length} tasks
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter tasks by completion status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'open' | 'completed')}
                className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open Only</option>
                <option value="completed">Completed Only</option>
              </select>
              <select
                aria-label="Filter tasks by priority"
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as 'all' | VideoProductionTask['priority'])
                }
                className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-8 text-center text-xs text-[var(--cf-text-muted)]">
              No checklist tasks match the active filters.
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((task) => {
                const catLabel =
                  CHECKLIST_CATEGORIES.find((c) => c.id === task.category)?.label || task.category;
                const linkedScene = project.scenes.find((s) => s.id === task.sceneId);
                const linkedMedia = mediaAssets.find((m) => m.id === task.mediaAssetId);
                return (
                  <div
                    key={task.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      task.completed
                        ? 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] opacity-75'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)]'
                    }`}
                  >
                    <label className="flex flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        onChange={() => handleToggleTask(task.id)}
                        className="mt-0.5 rounded border-[var(--cf-border-strong)] accent-emerald-600"
                      />
                      <div className="flex-1 space-y-1.5">
                        <div
                          className={`text-xs font-medium ${
                            task.completed
                              ? 'text-[var(--cf-text-muted)] line-through'
                              : 'text-[var(--cf-text-primary)]'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="rounded border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-1.5 py-0.5 text-[var(--cf-text-secondary)]">
                            {catLabel}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-semibold uppercase ${PRIORITY_STYLES[task.priority]}`}
                          >
                            {task.priority}
                          </span>
                          {task.deadline && (
                            <span className="inline-flex items-center gap-1 rounded border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-1.5 py-0.5 font-mono text-[var(--cf-text-secondary)]">
                              <Calendar className="h-2.5 w-2.5" aria-hidden="true" />
                              {task.deadline}
                            </span>
                          )}
                          {linkedScene && (
                            <span className="inline-flex items-center gap-1 rounded border border-cyan-500/30 bg-cyan-500/12 px-1.5 py-0.5 text-cyan-800 dark:text-cyan-200">
                              <Film className="h-2.5 w-2.5" aria-hidden="true" />
                              Scene {linkedScene.order}
                            </span>
                          )}
                          {linkedMedia && (
                            <span className="inline-flex items-center gap-1 rounded border border-violet-500/30 bg-violet-500/12 px-1.5 py-0.5 text-violet-700 dark:text-violet-200">
                              <Paperclip className="h-2.5 w-2.5" aria-hidden="true" />
                              {linkedMedia.name}
                            </span>
                          )}
                        </div>
                        {task.notes && (
                          <p className="text-[11px] text-[var(--cf-text-muted)]">{task.notes}</p>
                        )}
                      </div>
                    </label>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <select
                        aria-label={`Priority for ${task.title}`}
                        value={task.priority}
                        onChange={(e) =>
                          handleUpdateTask(task.id, {
                            priority: e.target.value as VideoProductionTask['priority'],
                          })
                        }
                        className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-1 text-[11px] text-[var(--cf-text-secondary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      >
                        <option value="urgent">Urgent</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        aria-label={`Delete task ${task.title}`}
                        className="rounded-lg p-1.5 text-[var(--cf-text-muted)] transition hover:text-rose-600 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
