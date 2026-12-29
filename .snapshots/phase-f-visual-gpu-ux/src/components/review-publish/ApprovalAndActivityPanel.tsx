import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  RotateCcw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  ReviewContentItem,
  ReviewWorkflowStatus,
} from '../../types/creatorflow';
import {
  getChecklistProgress,
  transitionReviewItemStatus,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface ApprovalAndActivityPanelProps {
  item: ReviewContentItem;
  onUpdateItem: (updated: ReviewContentItem) => void;
  onJumpToPublishHandoff: () => void;
}

const STATUS_BADGE_STYLE: Record<ReviewWorkflowStatus, string> = {
  Draft:
    'border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)]',
  'In Review':
    'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-info-text)]',
  'Changes Requested':
    'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)]',
  Approved:
    'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]',
  'Ready to Publish':
    'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)]',
  Published:
    'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)]',
};

export const ApprovalAndActivityPanel: React.FC<ApprovalAndActivityPanelProps> = ({
  item,
  onUpdateItem,
  onJumpToPublishHandoff,
}) => {
  const [changeReason, setChangeReason] = useState(item.changeRequestReason || '');
  const [showChangeForm, setShowChangeForm] = useState(false);
  const [newLogNote, setNewLogNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const checklistProgress = getChecklistProgress(item.checklist);

  const runTransition = (
    nextStatus: ReviewWorkflowStatus,
    extra?: { note?: string; changeRequestReason?: string }
  ) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const result = transitionReviewItemStatus(item, nextStatus, extra);
    if (!result.ok || !result.item) {
      setErrorMsg(result.error || 'Transition blocked.');
      return;
    }
    onUpdateItem(result.item);
    setSuccessMsg(`Status updated to "${nextStatus}".`);
    if (nextStatus === 'Changes Requested') {
      setShowChangeForm(false);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLogNote.trim();
    if (!trimmed) return;
    const nowIso = new Date().toISOString();
    onUpdateItem({
      ...item,
      reviewNotes: item.reviewNotes ? `${item.reviewNotes}\n• ${trimmed}` : trimmed,
      updatedAt: nowIso,
      activityLog: [
        {
          id: `act-note-${Date.now()}`,
          timestamp: nowIso,
          action: 'note_added' as const,
          note: trimmed,
          actorLabel: 'Creator',
        },
        ...(item.activityLog || []),
      ].slice(0, 60),
    });
    setNewLogNote('');
    setSuccessMsg('Added note to review log.');
  };

  return (
    <div className="space-y-5">
      {/* Workflow Control Bar */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-4">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--cf-info)]" />
              <span>Single-User Review &amp; Approval Workflow</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Move this piece cleanly through Draft → In Review → Approved → Ready to Publish.
              Every decision is logged with an exact timestamp.
            </p>
          </div>
          <span
            className={`rounded-lg border px-3 py-1 text-xs font-mono font-semibold ${
              STATUS_BADGE_STYLE[item.status]
            }`}
          >
            {item.status}
          </span>
        </div>

        {/* Status Transition Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {item.status !== 'In Review' && item.status !== 'Published' && (
            <button
              type="button"
              onClick={() => runTransition('In Review')}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Send className="h-3.5 w-3.5 text-[var(--cf-info)]" />
              <span>
                {item.status === 'Changes Requested' ? 'Resubmit for Review' : 'Submit for Review'}
              </span>
            </button>
          )}

          {item.status !== 'Published' && (
            <button
              type="button"
              onClick={() => setShowChangeForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer min-h-[40px] transition-opacity"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>Request Changes</span>
            </button>
          )}

          {item.status !== 'Approved' && item.status !== 'Published' && (
            <button
              type="button"
              onClick={() => runTransition('Approved')}
              className={STUDIO_TOKENS.btnTertiary}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Approve Content</span>
            </button>
          )}

          {item.status !== 'Ready to Publish' && item.status !== 'Published' && (
            <button
              type="button"
              onClick={() => runTransition('Ready to Publish')}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Mark Ready to Publish</span>
            </button>
          )}

          {item.status !== 'Draft' && item.status !== 'Published' && (
            <button
              type="button"
              onClick={() => runTransition('Draft')}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--cf-text-muted)]" />
              <span>Return to Draft</span>
            </button>
          )}

          {(item.status === 'Approved' ||
            item.status === 'Ready to Publish' ||
            item.status === 'Published') && (
            <button
              type="button"
              onClick={onJumpToPublishHandoff}
              className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-[var(--cf-success-text)] cursor-pointer min-h-[40px] transition-opacity"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Open Publish Center Handoff →</span>
            </button>
          )}
        </div>

        {/* Mandatory Checklist Gate Indicator */}
        {!checklistProgress.allRequiredComplete && item.status !== 'Published' && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 text-xs text-[var(--cf-warning-text)] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[var(--cf-warning)] shrink-0 mt-0.5" />
            <span>
              <strong>Mandatory Gate Active:</strong>{' '}
              {checklistProgress.requiredTotal - checklistProgress.requiredCompleted} required
              checklist item(s) remain unchecked. Complete them in the Review Checklist tab before
              marking <strong>Ready to Publish</strong>.
            </span>
          </div>
        )}

        {/* Request Changes Form (Mandatory Reason) */}
        {showChangeForm && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
            <label
              htmlFor="change-req-reason"
              className="block text-xs font-semibold text-[var(--cf-danger-text)]"
            >
              What changes are required before approval? (Required)
            </label>
            <textarea
              id="change-req-reason"
              rows={3}
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="e.g., Tighten the first 2 lines of the caption and attach the exported 16:9 thumbnail..."
              className={STUDIO_TOKENS.inputField}
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowChangeForm(false)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  runTransition('Changes Requested', {
                    changeRequestReason: changeReason,
                    note: changeReason,
                  })
                }
                className={STUDIO_TOKENS.btnDanger}
              >
                Confirm Request Changes
              </button>
            </div>
          </div>
        )}

        {item.changeRequestReason && item.status === 'Changes Requested' && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-4 py-3 text-xs text-[var(--cf-danger-text)]">
            <strong>Open Change Request:</strong> {item.changeRequestReason}
          </div>
        )}

        {errorMsg && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-4 py-2.5 text-xs text-[var(--cf-danger-text)]">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-2.5 text-xs text-[var(--cf-success-text)]">
            {successMsg}
          </div>
        )}
      </section>

      {/* Persistent Review Notes */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
        <label
          htmlFor="persistent-review-notes"
          className="block text-xs font-semibold text-[var(--cf-text-primary)]"
        >
          Creator Review Notes
        </label>
        <textarea
          id="persistent-review-notes"
          rows={3}
          value={item.reviewNotes}
          onChange={(e) =>
            onUpdateItem({
              ...item,
              reviewNotes: e.target.value,
              updatedAt: new Date().toISOString(),
            })
          }
          placeholder="Record editorial decisions, brand reminders, or final tweaks..."
          className={STUDIO_TOKENS.inputField}
        />

        <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={newLogNote}
            onChange={(e) => setNewLogNote(e.target.value)}
            placeholder="Append a timestamped log entry..."
            className={`flex-1 ${STUDIO_TOKENS.inputField}`}
          />
          <button
            type="submit"
            disabled={!newLogNote.trim()}
            className={`${STUDIO_TOKENS.btnSecondary} disabled:opacity-50`}
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-[var(--cf-info)]" />
            <span>Log Note</span>
          </button>
        </form>
      </section>

      {/* Timestamped Activity Log */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
        <div className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-[var(--cf-info)]" />
          <span>Review Activity Log ({item.activityLog.length})</span>
        </div>

        <div className="space-y-2 max-h-[360px] overflow-y-auto pe-1">
          {item.activityLog.map((entry) => (
            <div
              key={entry.id}
              className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="text-[var(--cf-text-primary)]">{entry.note}</div>
                <div className="text-[10px] font-mono text-[var(--cf-text-muted)]">
                  {entry.actorLabel}
                  {entry.fromStatus && entry.toStatus
                    ? ` · ${entry.fromStatus} → ${entry.toStatus}`
                    : entry.toStatus
                    ? ` · ${entry.toStatus}`
                    : ''}
                </div>
              </div>
              <span className="text-[10px] font-mono text-[var(--cf-text-muted)] shrink-0 tabular-nums">
                {new Date(entry.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
