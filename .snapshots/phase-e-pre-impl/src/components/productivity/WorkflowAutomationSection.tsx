import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  Play,
  Plus,
  Power,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import type {
  CreatorTaskCategory,
  CreatorTaskPriority,
  Project,
  ProjectStatus,
  RepurposeTargetFormat,
  WorkflowActionConfig,
  WorkflowActionType,
  WorkflowAutomation,
  WorkflowCondition,
  WorkflowConditionField,
  WorkflowConditionOperator,
  WorkflowExecutionRecord,
  WorkflowTriggerType,
} from '../../types/creatorflow';
import {
  REPURPOSE_FORMAT_META,
  STARTER_WORKFLOW_PRESETS,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  WORKFLOW_ACTION_META,
  WORKFLOW_CONDITION_FIELD_LABELS,
  WORKFLOW_TRIGGER_META,
  createProductivityId,
} from '../../utils/productivityUtils';
import { Alert } from '../ui/FeedbackPrimitives';
import { StatusBadge } from '../ui/DataDisplay';
import { MetadataRow, SectionPanel } from '../ui/WorkspacePrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface WorkflowAutomationSectionProps {
  workflows: WorkflowAutomation[];
  executions: WorkflowExecutionRecord[];
  projects: Project[];
  onUpsertWorkflow: (workflow: WorkflowAutomation) => void;
  onDeleteWorkflow: (workflowId: string) => void;
  onManualRunWorkflow: (workflowId: string, projectId?: string) => void;
}

export const WorkflowAutomationSection: React.FC<WorkflowAutomationSectionProps> = ({
  workflows,
  executions,
  projects,
  onUpsertWorkflow,
  onDeleteWorkflow,
  onManualRunWorkflow,
}) => {
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [manualProjectId, setManualProjectId] = useState<string>(projects[0]?.id || '');

  // Builder state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState<WorkflowTriggerType>('project_created');
  const [conditions, setConditions] = useState<WorkflowCondition[]>([]);
  const [actions, setActions] = useState<WorkflowActionConfig[]>([
    {
      id: createProductivityId('wfact'),
      type: 'create_task',
      taskTitleTemplate: 'Follow-up task for {{title}}',
      taskCategory: 'Planning',
      taskPriority: 'High',
      dueOffsetDays: 2,
    },
  ]);

  const openNewBuilder = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setTrigger('project_created');
    setConditions([]);
    setActions([
      {
        id: createProductivityId('wfact'),
        type: 'create_task',
        taskTitleTemplate: 'Follow-up task for {{title}}',
        taskCategory: 'Planning',
        taskPriority: 'High',
        dueOffsetDays: 2,
      },
    ]);
    setIsBuilderOpen(true);
  };

  const openEditBuilder = (wf: WorkflowAutomation) => {
    setEditingId(wf.id);
    setName(wf.name);
    setDescription(wf.description);
    setTrigger(wf.trigger);
    setConditions(wf.conditions || []);
    setActions(wf.actions || []);
    setIsBuilderOpen(true);
  };

  const handleSaveWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || actions.length === 0) return;
    const nowIso = new Date().toISOString();
    const existing = workflows.find((w) => w.id === editingId);
    const meta = WORKFLOW_TRIGGER_META[trigger];

    onUpsertWorkflow({
      id: editingId || createProductivityId('wf'),
      name: name.trim(),
      description: description.trim() || meta.description,
      trigger,
      conditions: conditions.filter((c) => c.value.trim().length > 0),
      actions,
      enabled: existing ? existing.enabled : true,
      requiresServerWorkerForBackground: meta.requiresServerWorkerForBackground,
      executionCount: existing?.executionCount || 0,
      lastRunAt: existing?.lastRunAt,
      lastRunStatus: existing?.lastRunStatus,
      lastError: existing?.lastError,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    });
    setIsBuilderOpen(false);
    setEditingId(null);
  };

  const addStarterPreset = (idx: number) => {
    const preset = STARTER_WORKFLOW_PRESETS[idx];
    if (!preset) return;
    const nowIso = new Date().toISOString();
    onUpsertWorkflow({
      ...preset,
      id: createProductivityId('wf'),
      executionCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  };

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Honest Execution Architecture Notice */}
      <Alert
        tone="info"
        title="Deterministic, Non-Destructive In-App Workflow Automation"
        description="Automations execute immediately when matching in-app events occur (such as creating a project, approving a review item, or completing a task) or when you click Run Now. Automations never silently delete or overwrite user content, and every event uses idempotency keys to prevent duplicate actions. Time-based triggers are evaluated in-app on demand; unattended closed-browser scheduling requires a separate backend worker."
      />

      {/* Controls */}
      <div className={`${SURFACE_TOKENS.card} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openNewBuilder}
            className={STUDIO_TOKENS.btnPrimary}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            <span>New Automation</span>
          </button>
          <select
            aria-label="Add starter workflow preset"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value !== '') {
                addStarterPreset(Number(e.target.value));
                e.target.value = '';
              }
            }}
            className={STUDIO_TOKENS.selectField}
          >
            <option value="">Add Starter Workflow Preset...</option>
            {STARTER_WORKFLOW_PRESETS.map((p, idx) => (
              <option key={p.name} value={idx}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex flex-wrap items-center gap-2 text-xs text-[var(--cf-text-muted)]">
          <span>Manual run target project:</span>
          <select
            value={manualProjectId}
            onChange={(e) => setManualProjectId(e.target.value)}
            className={`${STUDIO_TOKENS.selectField} max-w-[230px]`}
          >
            <option value="">General Workspace Context</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Visual Builder */}
      {isBuilderOpen && (
        <form
          onSubmit={handleSaveWorkflow}
          className={`${SURFACE_TOKENS.cardElevated} border-[var(--cf-primary-border)] p-5 space-y-4`}
        >
          <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {editingId ? 'Edit Workflow Automation' : 'Build Workflow Automation'}
            </h3>
            <button
              type="button"
              aria-label="Close workflow builder"
              onClick={() => setIsBuilderOpen(false)}
              className={STUDIO_TOKENS.btnIcon}
            >
              <X className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className={STUDIO_TOKENS.labelField}>Workflow Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Script Completed → Create Filming Checklist"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label className={STUDIO_TOKENS.labelField}>1. Trigger</label>
              <select
                value={trigger}
                onChange={(e) => setTrigger(e.target.value as WorkflowTriggerType)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {Object.values(WORKFLOW_TRIGGER_META).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[var(--cf-text-muted)] mt-1">
                {WORKFLOW_TRIGGER_META[trigger].honestExecutionNote}
              </p>
            </div>
            <div className="md:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what this workflow automates..."
                className={`${STUDIO_TOKENS.inputField} text-xs`}
              />
            </div>
          </div>

          {/* 2. Conditions */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                2. Optional Conditions (all must match)
              </span>
              <button
                type="button"
                onClick={() =>
                  setConditions((prev) => [
                    ...prev,
                    {
                      id: createProductivityId('wfcond'),
                      field: 'platform',
                      operator: 'equals',
                      value: '',
                    },
                  ])
                }
                className="text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer"
              >
                + Add Condition
              </button>
            </div>
            {conditions.map((cond, idx) => (
              <div key={cond.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={cond.field}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) =>
                        i === idx
                          ? { ...c, field: e.target.value as WorkflowConditionField }
                          : c
                      )
                    )
                  }
                  className={`sm:col-span-4 ${STUDIO_TOKENS.selectField}`}
                >
                  {Object.entries(WORKFLOW_CONDITION_FIELD_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                <select
                  value={cond.operator}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) =>
                        i === idx
                          ? {
                              ...c,
                              operator: e.target.value as WorkflowConditionOperator,
                            }
                          : c
                      )
                    )
                  }
                  className={`sm:col-span-3 ${STUDIO_TOKENS.selectField}`}
                >
                  <option value="equals">equals</option>
                  <option value="not_equals">does not equal</option>
                  <option value="contains">contains</option>
                </select>
                <input
                  type="text"
                  value={cond.value}
                  onChange={(e) =>
                    setConditions((prev) =>
                      prev.map((c, i) =>
                        i === idx ? { ...c, value: e.target.value } : c
                      )
                    )
                  }
                  placeholder="Value (e.g. YouTube)"
                  className={`sm:col-span-4 ${STUDIO_TOKENS.inputField} text-xs`}
                />
                <button
                  type="button"
                  aria-label="Remove condition"
                  onClick={() =>
                    setConditions((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="sm:col-span-1 flex items-center justify-center rounded-[var(--cf-radius-md)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] cursor-pointer min-h-[40px]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                </button>
              </div>
            ))}
          </div>

          {/* 3. Ordered Non-Destructive Actions */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                3. Ordered Actions (non-destructive)
              </span>
              <button
                type="button"
                onClick={() =>
                  setActions((prev) => [
                    ...prev,
                    {
                      id: createProductivityId('wfact'),
                      type: 'send_in_app_notification',
                      notificationMessage: 'Workflow ran for "{{title}}".',
                    },
                  ])
                }
                className="text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer"
              >
                + Add Action
              </button>
            </div>

            {actions.map((act, idx) => (
              <div
                key={act.id}
                className={`${SURFACE_TOKENS.cardInset} p-3.5 space-y-2.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <select
                    value={act.type}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? { ...a, type: e.target.value as WorkflowActionType }
                            : a
                        )
                      )
                    }
                    className={STUDIO_TOKENS.selectField}
                  >
                    {Object.values(WORKFLOW_ACTION_META).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="Remove action"
                    onClick={() =>
                      setActions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    disabled={actions.length <= 1}
                    className="p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                  </button>
                </div>

                {(act.type === 'create_task' ||
                  act.type === 'create_checklist_tasks' ||
                  act.type === 'create_planner_item' ||
                  act.type === 'create_repurposing_task') && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={act.taskTitleTemplate || ''}
                      onChange={(e) =>
                        setActions((prev) =>
                          prev.map((a, i) =>
                            i === idx
                              ? { ...a, taskTitleTemplate: e.target.value }
                              : a
                          )
                        )
                      }
                      placeholder="Title template (use {{title}})"
                      className={`sm:col-span-2 ${STUDIO_TOKENS.inputField} text-xs`}
                    />
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={act.dueOffsetDays ?? 2}
                      onChange={(e) =>
                        setActions((prev) =>
                          prev.map((a, i) =>
                            i === idx
                              ? { ...a, dueOffsetDays: Number(e.target.value) }
                              : a
                          )
                        )
                      }
                      placeholder="Due +days"
                      className={`${STUDIO_TOKENS.inputField} text-xs`}
                    />
                  </div>
                )}

                {(act.type === 'create_task' ||
                  act.type === 'create_checklist_tasks') && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={act.taskCategory || 'Planning'}
                      onChange={(e) =>
                        setActions((prev) =>
                          prev.map((a, i) =>
                            i === idx
                              ? {
                                  ...a,
                                  taskCategory: e.target.value as CreatorTaskCategory,
                                }
                              : a
                          )
                        )
                      }
                      className={STUDIO_TOKENS.selectField}
                    >
                      {TASK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={act.taskPriority || 'Medium'}
                      onChange={(e) =>
                        setActions((prev) =>
                          prev.map((a, i) =>
                            i === idx
                              ? {
                                  ...a,
                                  taskPriority: e.target.value as CreatorTaskPriority,
                                }
                              : a
                          )
                        )
                      }
                      className={STUDIO_TOKENS.selectField}
                    >
                      {TASK_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {act.type === 'create_checklist_tasks' && (
                  <textarea
                    rows={2}
                    value={(act.checklistItems || []).join('\n')}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? {
                                ...a,
                                checklistItems: e.target.value.split('\n'),
                              }
                            : a
                        )
                      )
                    }
                    placeholder="Checklist items (one per line)"
                    className={`${STUDIO_TOKENS.inputField} min-h-[68px] text-xs`}
                  />
                )}

                {act.type === 'create_repurposing_task' && (
                  <select
                    value={act.repurposeTargetFormat || 'reels-tiktok-hook-list'}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? {
                                ...a,
                                repurposeTargetFormat: e.target
                                  .value as RepurposeTargetFormat,
                              }
                            : a
                        )
                      )
                    }
                    className={`${STUDIO_TOKENS.selectField} w-full`}
                  >
                    {Object.values(REPURPOSE_FORMAT_META).map((f) => (
                      <option key={f.id} value={f.id}>
                        Target Format: {f.label}
                      </option>
                    ))}
                  </select>
                )}

                {act.type === 'add_project_note' && (
                  <input
                    type="text"
                    value={act.noteTemplate || ''}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, noteTemplate: e.target.value } : a
                        )
                      )
                    }
                    placeholder="Note to append (supports {{title}}, {{date}})"
                    className={`${STUDIO_TOKENS.inputField} text-xs`}
                  />
                )}

                {act.type === 'change_project_status' && (
                  <select
                    value={act.targetProjectStatus || 'In Progress'}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? {
                                ...a,
                                targetProjectStatus: e.target.value as ProjectStatus,
                              }
                            : a
                        )
                      )
                    }
                    className={`${STUDIO_TOKENS.selectField} w-full`}
                  >
                    {(
                      ['Draft', 'In Progress', 'Ready to Publish', 'Published'] as const
                    ).map((st) => (
                      <option key={st} value={st}>
                        Set Project Status: {st}
                      </option>
                    ))}
                  </select>
                )}

                {act.type === 'send_in_app_notification' && (
                  <input
                    type="text"
                    value={act.notificationMessage || ''}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? { ...a, notificationMessage: e.target.value }
                            : a
                        )
                      )
                    }
                    placeholder="Notification message (supports {{title}})"
                    className={`${STUDIO_TOKENS.inputField} text-xs`}
                  />
                )}

                {act.type === 'generate_ai_suggestion_prompt' && (
                  <input
                    type="text"
                    value={act.aiPromptTemplate || ''}
                    onChange={(e) =>
                      setActions((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, aiPromptTemplate: e.target.value } : a
                        )
                      )
                    }
                    placeholder="AI prompt to queue for creator confirmation..."
                    className={`${STUDIO_TOKENS.inputField} text-xs`}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
            <button
              type="button"
              onClick={() => setIsBuilderOpen(false)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              Save Automation
            </button>
          </div>
        </form>
      )}

      {/* Workflows List & Execution History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              Configured Workflows ({workflows.length})
            </h3>
            <span className="text-xs text-[var(--cf-text-muted)]">
              {workflows.filter((w) => w.enabled).length} enabled ·{' '}
              {workflows.filter((w) => !w.enabled).length} disabled
            </span>
          </div>

          {workflows.length === 0 ? (
            <div className={`${SURFACE_TOKENS.card} p-8 text-center`}>
              <Workflow
                className="h-7 w-7 text-[var(--cf-text-muted)] mx-auto mb-2"
                strokeWidth={ICON_STROKE_WIDTH}
              />
              <p className="text-xs text-[var(--cf-text-muted)]">
                No workflow automations configured yet. Add a starter preset or build a custom rule.
              </p>
            </div>
          ) : (
            workflows.map((wf) => (
              <article
                key={wf.id}
                className={`${SURFACE_TOKENS.card} p-4 space-y-3`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditBuilder(wf)}
                        className="text-sm font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] text-start cursor-pointer"
                      >
                        {wf.name}
                      </button>
                      <StatusBadge
                        label={wf.enabled ? 'Enabled' : 'Disabled'}
                        tone={wf.enabled ? 'success' : 'neutral'}
                        icon={<Power className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} />}
                      />
                      {wf.lastRunStatus === 'success' && (
                        <StatusBadge label="Last Run: Executed" tone="info" />
                      )}
                      {wf.lastRunStatus === 'error' && (
                        <StatusBadge label="Last Run: Failed" tone="danger" />
                      )}
                      {wf.lastRunStatus === 'skipped' && (
                        <StatusBadge label="Last Run: Skipped" tone="warning" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      {wf.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpsertWorkflow({
                          ...wf,
                          enabled: !wf.enabled,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-2.5 py-1`}
                    >
                      <Power className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>{wf.enabled ? 'Disable' : 'Enable'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onManualRunWorkflow(wf.id, manualProjectId || undefined)
                      }
                      className={`${STUDIO_TOKENS.btnTertiary} min-h-[34px] px-2.5 py-1`}
                    >
                      <Play className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>Run Now</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${wf.name}`}
                      onClick={() => onDeleteWorkflow(wf.id)}
                      className="p-1.5 rounded-[var(--cf-radius-sm)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                    </button>
                  </div>
                </div>

                <MetadataRow
                  highlightFirst
                  items={[
                    `Trigger: ${WORKFLOW_TRIGGER_META[wf.trigger]?.label || wf.trigger}`,
                    `${wf.conditions.length} condition(s)`,
                    `${wf.actions.length} action(s)`,
                    `${wf.executionCount} run(s)`,
                    wf.lastRunAt
                      ? `Last run ${wf.lastRunAt.slice(0, 16).replace('T', ' ')}`
                      : 'Never executed',
                  ]}
                />

                {wf.lastError && (
                  <Alert
                    tone="danger"
                    title="Last execution failed"
                    description={wf.lastError}
                  />
                )}
              </article>
            ))
          )}
        </div>

        {/* Execution History */}
        <div className="lg:col-span-5">
          <SectionPanel
            title={`Execution History (${executions.length})`}
            subtitle="Verified log of real in-app trigger and manual runs."
            padding="none"
            headerAction={
              <History
                className="h-4 w-4 text-[var(--cf-text-muted)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            }
          >
            <div className="divide-y divide-[var(--cf-border-subtle)] max-h-[540px] overflow-y-auto">
              {executions.length === 0 ? (
                <p className="text-xs text-[var(--cf-text-muted)] p-6 text-center">
                  No workflow executions recorded yet. Trigger an event or click &ldquo;Run Now&rdquo;.
                </p>
              ) : (
                executions.slice(0, 30).map((ex) => {
                  const statusTone =
                    ex.status === 'success'
                      ? 'success'
                      : ex.status === 'error'
                      ? 'danger'
                      : 'warning';
                  const statusLabel =
                    ex.status === 'success'
                      ? `Executed · ${ex.mode}`
                      : ex.status === 'error'
                      ? `Failed · ${ex.mode}`
                      : `Skipped · ${ex.mode}`;

                  return (
                    <div key={ex.id} className="p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--cf-text-primary)] truncate">
                          {ex.workflowName}
                        </span>
                        <StatusBadge
                          label={statusLabel}
                          tone={statusTone}
                          icon={
                            ex.status === 'success' ? (
                              <CheckCircle2
                                className="h-3 w-3"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            ) : ex.status === 'error' ? (
                              <AlertCircle
                                className="h-3 w-3"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            ) : (
                              <Clock
                                className="h-3 w-3"
                                strokeWidth={ICON_STROKE_WIDTH}
                              />
                            )
                          }
                        />
                      </div>
                      <p className="text-[var(--cf-text-secondary)]">{ex.summary}</p>
                      {ex.errorDetail && (
                        <p className="text-[var(--cf-danger-text)]">{ex.errorDetail}</p>
                      )}
                      <div className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                        {ex.executedAt.slice(0, 19).replace('T', ' ')} ·{' '}
                        {ex.actionsExecuted} action(s)
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </SectionPanel>
        </div>
      </div>
    </div>
  );
};
