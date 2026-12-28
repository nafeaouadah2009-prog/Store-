import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  FileStack,
  Layers,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CreatorCampaign,
  CreatorTaskCategory,
  CreatorTaskPriority,
  PageId,
  ProductivityTemplate,
  ProductivityTemplateCategory,
  ProductivityTemplateTaskDef,
  Project,
} from '../../types/creatorflow';
import {
  PRODUCTIVITY_TEMPLATE_CATEGORIES,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  createProductivityId,
} from '../../utils/productivityUtils';
import { StatusBadge } from '../ui/DataDisplay';
import { Alert } from '../ui/FeedbackPrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface ProductivityTemplatesSectionProps {
  templates: ProductivityTemplate[];
  projects: Project[];
  campaigns: CreatorCampaign[];
  onUpsertTemplate: (template: ProductivityTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
  onApplyTemplate: (
    templateId: string,
    projectId?: string | null,
    campaignId?: string | null
  ) => void;
  onNavigatePage: (page: PageId) => void;
}

export const ProductivityTemplatesSection: React.FC<
  ProductivityTemplatesSectionProps
> = ({
  templates,
  projects,
  campaigns,
  onUpsertTemplate,
  onDeleteTemplate,
  onApplyTemplate,
  onNavigatePage,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    ProductivityTemplateCategory | 'All'
  >('All');
  const [targetProjectId, setTargetProjectId] = useState<string>('');
  const [targetCampaignId, setTargetCampaignId] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] =
    useState<ProductivityTemplate | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductivityTemplateCategory>(
    'Video Production Workflow'
  );
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [tasksList, setTasksList] = useState<ProductivityTemplateTaskDef[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] =
    useState<CreatorTaskCategory>('Planning');
  const [newTaskPriority, setNewTaskPriority] =
    useState<CreatorTaskPriority>('Medium');
  const [newTaskOffset, setNewTaskOffset] = useState('1');

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (categoryFilter !== 'All' && tpl.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${tpl.name} ${tpl.description} ${tpl.category} ${tpl.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [templates, search, categoryFilter]);

  const openCreateModal = () => {
    setEditingTemplate(null);
    setName('');
    setCategory('Video Production Workflow');
    setDescription('');
    setTagsText('');
    setTasksList([
      {
        id: createProductivityId('tdef'),
        title: 'Define creative brief & angle',
        category: 'Planning',
        priority: 'High',
        dueOffsetDays: 0,
        estimatedMinutes: 30,
      },
    ]);
    setIsEditorOpen(true);
  };

  const openEditModal = (tpl: ProductivityTemplate) => {
    setEditingTemplate(tpl);
    setName(tpl.name);
    setCategory(tpl.category);
    setDescription(tpl.description);
    setTagsText(tpl.tags.join(', '));
    setTasksList(
      tpl.tasks.map((t) => ({
        ...t,
        checklist: t.checklist ? [...t.checklist] : undefined,
      }))
    );
    setIsEditorOpen(true);
  };

  const handleDuplicate = (tpl: ProductivityTemplate) => {
    const nowIso = new Date().toISOString();
    const copy: ProductivityTemplate = {
      ...tpl,
      id: createProductivityId('ptpl'),
      name: `${tpl.name} (Custom Copy)`,
      isBuiltIn: false,
      tasks: tpl.tasks.map((t) => ({
        ...t,
        checklist: t.checklist ? [...t.checklist] : undefined,
      })),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    onUpsertTemplate(copy);
    setStatusMessage(`Duplicated "${tpl.name}" as a customizable template.`);
  };

  const handleAddTaskRow = () => {
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    setTasksList((prev) => [
      ...prev,
      {
        id: createProductivityId('tdef'),
        title: trimmed,
        category: newTaskCategory,
        priority: newTaskPriority,
        dueOffsetDays: Math.max(0, Number(newTaskOffset) || 0),
      },
    ]);
    setNewTaskTitle('');
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || tasksList.length === 0) return;

    const nowIso = new Date().toISOString();
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const saved: ProductivityTemplate = editingTemplate
      ? {
          ...editingTemplate,
          name: trimmedName,
          category,
          description: description.trim(),
          tags,
          tasks: tasksList,
          isBuiltIn: editingTemplate.isBuiltIn ? false : editingTemplate.isBuiltIn,
          updatedAt: nowIso,
        }
      : {
          id: createProductivityId('ptpl'),
          name: trimmedName,
          category,
          description: description.trim(),
          defaultPlatforms: ['YouTube'],
          tags,
          tasks: tasksList,
          isBuiltIn: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

    onUpsertTemplate(saved);
    setIsEditorOpen(false);
    setStatusMessage(
      `Saved template "${saved.name}" with ${saved.tasks.length} task(s).`
    );
  };

  const handleApply = (tpl: ProductivityTemplate) => {
    onApplyTemplate(tpl.id, targetProjectId || null, targetCampaignId || null);
    setStatusMessage(
      `Applied "${tpl.name}" — created ${tpl.tasks.length} real task(s) in Task Manager.`
    );
  };

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Header & Cross-Module Connection */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className={STUDIO_TOKENS.sectionTitle}>
            Productivity &amp; Workflow Templates
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--cf-text-muted)]">
            Launch repeatable project checklists, weekly routines, campaign structures, and repurposing workflows into your Task Manager in one click.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigatePage('templates')}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            <span>Open Content &amp; Design Templates</span>
            <ArrowRight
              className="h-3.5 w-3.5 rtl:rotate-180"
              strokeWidth={ICON_STROKE_WIDTH}
            />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className={STUDIO_TOKENS.btnPrimary}
          >
            <Plus className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
            <span>New Template</span>
          </button>
        </div>
      </div>

      {/* Connected Studios Shortcuts */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigatePage('script-studio')}
          className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between p-4 text-start cursor-pointer`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--cf-primary-text)]">
              Script Templates
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--cf-text-primary)]">
              Launch Script Studio structures
            </p>
          </div>
          <ArrowRight
            className="h-4 w-4 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
            strokeWidth={ICON_STROKE_WIDTH}
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigatePage('design-studio')}
          className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between p-4 text-start cursor-pointer`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--cf-info-text)]">
              Design Templates
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--cf-text-primary)]">
              Open Design Studio presets
            </p>
          </div>
          <ArrowRight
            className="h-4 w-4 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
            strokeWidth={ICON_STROKE_WIDTH}
          />
        </button>

        <button
          type="button"
          onClick={() => onNavigatePage('publish-center')}
          className={`${SURFACE_TOKENS.cardInteractive} flex items-center justify-between p-4 text-start cursor-pointer`}
        >
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--cf-success-text)]">
              Review &amp; Publishing
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--cf-text-primary)]">
              Open Review &amp; Publish checklists
            </p>
          </div>
          <ArrowRight
            className="h-4 w-4 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
            strokeWidth={ICON_STROKE_WIDTH}
          />
        </button>
      </div>

      {/* Apply Target + Search / Category Filters */}
      <div className={`${SURFACE_TOKENS.card} p-4 space-y-3`}>
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cf-text-muted)]"
              strokeWidth={ICON_STROKE_WIDTH}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className={`${STUDIO_TOKENS.inputField} ps-9 py-2 text-xs`}
            />
          </div>

          <select
            aria-label="Filter by template category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(
                e.target.value as ProductivityTemplateCategory | 'All'
              )
            }
            className={STUDIO_TOKENS.selectField}
          >
            <option value="All">All Categories ({templates.length})</option>
            {PRODUCTIVITY_TEMPLATE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Attach applied tasks to project"
            value={targetProjectId}
            onChange={(e) => setTargetProjectId(e.target.value)}
            className={STUDIO_TOKENS.selectField}
          >
            <option value="">Apply to: No linked project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                Project: {p.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Attach applied tasks to campaign"
            value={targetCampaignId}
            onChange={(e) => setTargetCampaignId(e.target.value)}
            className={STUDIO_TOKENS.selectField}
          >
            <option value="">Apply to: No linked campaign</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                Campaign: {c.name}
              </option>
            ))}
          </select>
        </div>

        {statusMessage && (
          <Alert
            tone="success"
            description={statusMessage}
            onDismiss={() => setStatusMessage(null)}
          />
        )}
      </div>

      {/* Template Grid */}
      {filteredTemplates.length === 0 ? (
        <div className={`${SURFACE_TOKENS.card} p-10 text-center`}>
          <FileStack
            className="mx-auto h-8 w-8 text-[var(--cf-text-muted)]"
            strokeWidth={ICON_STROKE_WIDTH}
          />
          <p className="mt-3 text-sm font-semibold text-[var(--cf-text-primary)]">
            No productivity templates match your filter.
          </p>
          <p className="mt-1 text-xs text-[var(--cf-text-muted)]">
            Clear your search or create a custom reusable template.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((tpl) => (
            <article
              key={tpl.id}
              className={`${SURFACE_TOKENS.card} flex flex-col justify-between p-5`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] font-semibold text-[var(--cf-primary-text)]">
                      {tpl.category}
                    </span>
                    <h3 className="mt-1 text-base font-semibold text-[var(--cf-text-primary)]">
                      {tpl.name}
                    </h3>
                  </div>
                  <StatusBadge
                    label={tpl.isBuiltIn ? 'Built-in' : 'Custom'}
                    tone={tpl.isBuiltIn ? 'neutral' : 'info'}
                    showDefaultIcon={false}
                  />
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[var(--cf-text-secondary)]">
                  {tpl.description}
                </p>

                <div className="mt-4 space-y-1.5 border-t border-[var(--cf-border-subtle)] pt-3">
                  <p className="text-[11px] font-semibold text-[var(--cf-text-muted)]">
                    Included Tasks ({tpl.tasks.length})
                  </p>
                  {tpl.tasks.slice(0, 4).map((t, idx) => (
                    <div
                      key={`${tpl.id}-task-${idx}`}
                      className="flex items-center justify-between gap-2 text-xs text-[var(--cf-text-secondary)]"
                    >
                      <span className="truncate">{t.title}</span>
                      <span className="shrink-0 font-mono text-[11px] text-[var(--cf-text-muted)]">
                        +{t.dueOffsetDays}d
                      </span>
                    </div>
                  ))}
                  {tpl.tasks.length > 4 && (
                    <p className="text-[11px] text-[var(--cf-text-muted)]">
                      +{tpl.tasks.length - 4} more task(s)
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cf-border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => handleApply(tpl)}
                  className={`${STUDIO_TOKENS.btnPrimary} min-h-[34px] px-3 py-1.5`}
                >
                  <Play className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                  <span>Apply Template</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(tpl)}
                    title="Duplicate as custom template"
                    aria-label={`Duplicate ${tpl.name}`}
                    className={`${STUDIO_TOKENS.btnIcon} min-h-[34px] min-w-[34px] border border-[var(--cf-border-default)]`}
                  >
                    <Copy className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(tpl)}
                    className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-2.5 py-1`}
                  >
                    Edit
                  </button>
                  {!tpl.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(tpl.id)}
                      title="Delete custom template"
                      aria-label={`Delete ${tpl.name}`}
                      className="p-2 rounded-[var(--cf-radius-md)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Template Editor Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--cf-bg-overlay)] backdrop-blur-[2px] p-4">
          <div className={`${SURFACE_TOKENS.modal} max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6`}>
            <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles
                  className="h-4 w-4 text-[var(--cf-primary)]"
                  strokeWidth={ICON_STROKE_WIDTH}
                />
                <h3 className={STUDIO_TOKENS.sectionTitle}>
                  {editingTemplate
                    ? 'Edit Productivity Template'
                    : 'Create Productivity Template'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close template editor"
                onClick={() => setIsEditorOpen(false)}
                className={STUDIO_TOKENS.btnIcon}
              >
                <X className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={STUDIO_TOKENS.labelField}>Template Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Weekly Podcast Production"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
                <div>
                  <label className={STUDIO_TOKENS.labelField}>Category</label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as ProductivityTemplateCategory)
                    }
                    className={`${STUDIO_TOKENS.selectField} w-full`}
                  >
                    {PRODUCTIVITY_TEMPLATE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className={STUDIO_TOKENS.labelField}>Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe when creators should use this template..."
                  className={`${STUDIO_TOKENS.inputField} min-h-[72px]`}
                />
              </div>

              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="youtube, weekly, launch"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>

              {/* Tasks Builder */}
              <div className={`${SURFACE_TOKENS.cardInset} p-3.5 space-y-3`}>
                <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Template Tasks ({tasksList.length})
                </p>

                <div className="space-y-2">
                  {tasksList.map((task, idx) => (
                    <div
                      key={`edit-tpl-task-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[var(--cf-text-primary)]">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[var(--cf-text-muted)]">
                          {task.category} · {task.priority} · Due +{task.dueOffsetDays}d
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${task.title}`}
                        onClick={() =>
                          setTasksList((prev) =>
                            prev.filter((_, itemIdx) => itemIdx !== idx)
                          )
                        }
                        className="p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add task step..."
                    className={`sm:col-span-5 ${STUDIO_TOKENS.inputField} py-1.5 text-xs`}
                  />
                  <select
                    value={newTaskCategory}
                    onChange={(e) =>
                      setNewTaskCategory(e.target.value as CreatorTaskCategory)
                    }
                    className={`sm:col-span-3 ${STUDIO_TOKENS.selectField}`}
                  >
                    {TASK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newTaskPriority}
                    onChange={(e) =>
                      setNewTaskPriority(e.target.value as CreatorTaskPriority)
                    }
                    className={`sm:col-span-2 ${STUDIO_TOKENS.selectField}`}
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <div className="sm:col-span-2 flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={newTaskOffset}
                      onChange={(e) => setNewTaskOffset(e.target.value)}
                      title="Due offset in days"
                      className={`${STUDIO_TOKENS.inputField} px-2 py-1.5 text-xs`}
                    />
                    <button
                      type="button"
                      onClick={handleAddTaskRow}
                      className={`${STUDIO_TOKENS.btnPrimary} px-3`}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim() || tasksList.length === 0}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
