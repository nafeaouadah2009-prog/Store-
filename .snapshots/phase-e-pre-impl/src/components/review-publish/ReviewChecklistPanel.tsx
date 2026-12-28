import React, { useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  CheckSquare,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type {
  ReviewChecklistCategory,
  ReviewChecklistItem,
  ReviewChecklistTemplate,
  ReviewContentItem,
} from '../../types/creatorflow';
import {
  getChecklistProgress,
  instantiateChecklistFromTemplate,
  REVIEW_CHECKLIST_CATEGORIES,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface ReviewChecklistPanelProps {
  item: ReviewContentItem;
  templates: ReviewChecklistTemplate[];
  onUpdateItem: (updated: ReviewContentItem) => void;
  onSaveTemplate: (template: ReviewChecklistTemplate) => void;
}

export const ReviewChecklistPanel: React.FC<ReviewChecklistPanelProps> = ({
  item,
  templates,
  onUpdateItem,
  onSaveTemplate,
}) => {
  const [newLabel, setNewLabel] = useState('');
  const [newCategory, setNewCategory] = useState<ReviewChecklistCategory>('Content & Script');
  const [newRequired, setNewRequired] = useState(true);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const progress = getChecklistProgress(item.checklist);

  const commitChecklist = (
    nextChecklist: ReviewChecklistItem[],
    logNote: string,
    appliedTemplateId?: string
  ) => {
    const nowIso = new Date().toISOString();
    onUpdateItem({
      ...item,
      checklist: nextChecklist,
      appliedTemplateId: appliedTemplateId ?? item.appliedTemplateId,
      updatedAt: nowIso,
      activityLog: [
        {
          id: `act-chk-${Date.now()}`,
          timestamp: nowIso,
          action: 'checklist_updated' as const,
          note: logNote,
          actorLabel: 'Creator',
        },
        ...(item.activityLog || []),
      ].slice(0, 60),
    });
  };

  const handleToggleItem = (checkId: string) => {
    const nowIso = new Date().toISOString();
    const target = item.checklist.find((c) => c.id === checkId);
    if (!target) return;
    const next = item.checklist.map((c) =>
      c.id === checkId
        ? { ...c, checked: !c.checked, checkedAt: !c.checked ? nowIso : undefined }
        : c
    );
    commitChecklist(
      next,
      `${!target.checked ? 'Checked' : 'Unchecked'} checklist item: "${target.label}".`
    );
  };

  const handleToggleRequired = (checkId: string) => {
    const next = item.checklist.map((c) =>
      c.id === checkId ? { ...c, required: !c.required } : c
    );
    commitChecklist(next, 'Updated required publish-gate flag on checklist item.');
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    const customItem: ReviewChecklistItem = {
      id: `chk-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: newCategory,
      label: trimmed,
      required: newRequired,
      checked: false,
      isCustom: true,
    };
    commitChecklist([...item.checklist, customItem], `Added custom checklist item "${trimmed}".`);
    setNewLabel('');
    setStatusMessage(`Added "${trimmed}" under ${newCategory}.`);
  };

  const handleDeleteItem = (checkId: string) => {
    const target = item.checklist.find((c) => c.id === checkId);
    const next = item.checklist.filter((c) => c.id !== checkId);
    commitChecklist(next, `Removed checklist item "${target?.label || checkId}".`);
  };

  const handleApplyTemplate = (templateId: string) => {
    const tpl = templates.find((t) => t.id === templateId);
    if (!tpl) return;
    const fresh = instantiateChecklistFromTemplate(tpl, `chk-${item.id}`);
    commitChecklist(fresh, `Applied checklist template "${tpl.name}".`, tpl.id);
    setStatusMessage(`Applied template "${tpl.name}" (${fresh.length} items).`);
  };

  const handleResetAll = () => {
    const reset = item.checklist.map((c) => ({ ...c, checked: false, checkedAt: undefined }));
    commitChecklist(reset, 'Reset all checklist items to unchecked.');
    setStatusMessage('Reset checklist progress for a fresh review pass.');
  };

  const handleSaveAsTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = templateName.trim();
    if (!trimmed || item.checklist.length === 0) return;
    const nowIso = new Date().toISOString();
    const tpl: ReviewChecklistTemplate = {
      id: `rev-tpl-custom-${Date.now()}`,
      name: trimmed,
      description:
        templateDescription.trim() ||
        `Custom ${item.checklist.length}-point checklist saved from "${item.title}".`,
      targetFormat: item.contentFormat,
      isBuiltIn: false,
      items: item.checklist.map((c) => ({
        category: c.category,
        label: c.label,
        description: c.description,
        required: c.required,
      })),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    onSaveTemplate(tpl);
    setTemplateName('');
    setTemplateDescription('');
    setShowSaveTemplate(false);
    setStatusMessage(`Saved reusable checklist template "${tpl.name}".`);
  };

  return (
    <div className="space-y-5">
      {/* Progress & Template Controls */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-[var(--cf-info-text)]" />
              <span>Customizable Pre-Publish Checklist</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              All items marked{' '}
              <span className="text-[var(--cf-warning-text)] font-semibold">Required</span> block
              marking content Ready to Publish until checked.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Apply checklist template"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleApplyTemplate(e.target.value);
                e.target.value = '';
              }}
              className={STUDIO_TOKENS.selectField}
            >
              <option value="">Apply template…</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.items.length})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowSaveTemplate((v) => !v)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
              <span>Save as Template</span>
            </button>

            <button
              type="button"
              onClick={handleResetAll}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--cf-text-secondary)]" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[var(--cf-text-secondary)]">
              Overall Progress:{' '}
              <strong className="text-[var(--cf-text-primary)] font-mono">
                {progress.completed}/{progress.total} ({progress.percent}%)
              </strong>
            </span>
            <span
              className={`font-mono font-semibold ${
                progress.allRequiredComplete
                  ? 'text-[var(--cf-success-text)]'
                  : 'text-[var(--cf-warning-text)]'
              }`}
            >
              Required Gate: {progress.requiredCompleted}/{progress.requiredTotal}{' '}
              {progress.allRequiredComplete ? '✓ Passed' : '· Blocking Publish'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] overflow-hidden">
            <div
              className={`h-full transition-all ${
                progress.allRequiredComplete ? 'bg-emerald-500' : 'bg-cyan-500'
              }`}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>

        {statusMessage && (
          <div className="rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-3.5 py-2 text-xs text-[var(--cf-info-text)] flex items-center justify-between gap-2">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="font-medium hover:underline text-xs cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {showSaveTemplate && (
          <form
            onSubmit={handleSaveAsTemplate}
            className="rounded-xl border border-[var(--cf-primary-border)] bg-[var(--cf-bg-inset)] p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
              Save Current Checklist as Reusable Template
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Template name (e.g., Weekly YouTube Launch)..."
                className={STUDIO_TOKENS.inputField}
              />
              <input
                type="text"
                value={templateDescription}
                onChange={(e) => setTemplateDescription(e.target.value)}
                placeholder="Optional short description..."
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveTemplate(false)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Cancel
              </button>
              <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                Save Template
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Honest Copyright & Originality Disclosure */}
      <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 flex items-start gap-3 text-xs">
        <ShieldAlert className="h-4 w-4 text-[var(--cf-warning-text)] shrink-0 mt-0.5" />
        <p className="text-[var(--cf-text-primary)] leading-relaxed">
          <strong className="text-[var(--cf-warning-text)]">
            Manual Rights & Originality Self-Review:
          </strong>{' '}
          Checklist items under <em>Rights & Originality</em> record your own verification.
          CreatorFlow does not perform automated audio fingerprinting, Content ID checks, or legal
          copyright clearance.
        </p>
      </div>

      {/* Categorized Checklist Groups */}
      <div className="space-y-4">
        {REVIEW_CHECKLIST_CATEGORIES.map((category) => {
          const groupItems = item.checklist.filter((c) => c.category === category);
          if (groupItems.length === 0) return null;
          const groupDone = groupItems.filter((c) => c.checked).length;

          return (
            <section
              key={category}
              className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-2.5`}
            >
              <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-2">
                <h4 className="text-xs font-semibold text-[var(--cf-text-primary)]">{category}</h4>
                <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
                  {groupDone}/{groupItems.length} complete
                </span>
              </div>

              <div className="space-y-2">
                {groupItems.map((chk) => (
                  <div
                    key={chk.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      chk.checked
                        ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                    }`}
                  >
                    <label className="flex items-start gap-3 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={chk.checked}
                        onChange={() => handleToggleItem(chk.id)}
                        className="mt-0.5 h-4 w-4 accent-violet-600 rounded shrink-0"
                      />
                      <div className="space-y-0.5 min-w-0">
                        <div
                          className={`text-xs font-medium ${
                            chk.checked
                              ? 'text-[var(--cf-text-muted)] line-through'
                              : 'text-[var(--cf-text-primary)]'
                          }`}
                        >
                          {chk.label}
                        </div>
                        {chk.description && (
                          <div className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
                            {chk.description}
                          </div>
                        )}
                      </div>
                    </label>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleRequired(chk.id)}
                        title="Toggle mandatory publish gate"
                        className={`rounded-md px-2 py-0.5 text-[10px] font-mono border cursor-pointer ${
                          chk.required
                            ? 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)]'
                            : 'border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-muted)]'
                        }`}
                      >
                        {chk.required ? 'Required' : 'Optional'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteItem(chk.id)}
                        aria-label={`Delete checklist item ${chk.label}`}
                        className="p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Custom Checklist Item */}
      <form
        onSubmit={handleAddCustomItem}
        className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}
      >
        <div className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
          <Plus className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
          <span>Add Custom Review Check</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="e.g., Verify sponsor disclosure link and promo code..."
            className={`md:col-span-6 ${STUDIO_TOKENS.inputField}`}
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ReviewChecklistCategory)}
            aria-label="Checklist item category"
            className={`md:col-span-3 ${STUDIO_TOKENS.selectField}`}
          >
            {REVIEW_CHECKLIST_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <label className="md:col-span-2 flex items-center justify-center gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={newRequired}
              onChange={(e) => setNewRequired(e.target.checked)}
              className="accent-violet-600"
            />
            <span>Required</span>
          </label>
          <button
            type="submit"
            disabled={!newLabel.trim()}
            className={`md:col-span-1 justify-center ${STUDIO_TOKENS.btnPrimary} disabled:opacity-50`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </form>
    </div>
  );
};
