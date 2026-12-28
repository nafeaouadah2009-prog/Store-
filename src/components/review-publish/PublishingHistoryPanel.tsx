import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  History,
  Search,
} from 'lucide-react';
import type {
  PublishingHistoryRecord,
  PublishingPlatformId,
  ReviewContentItem,
  ReviewWorkflowStatus,
} from '../../types/creatorflow';
import {
  PUBLISHING_PLATFORMS,
  validateSafeHttpUrl,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface PublishingHistoryPanelProps {
  history: PublishingHistoryRecord[];
  reviewItems: ReviewContentItem[];
  onOpenReviewItem: (reviewItemId: string) => void;
}

export const PublishingHistoryPanel: React.FC<PublishingHistoryPanelProps> = ({
  history,
  reviewItems,
  onOpenReviewItem,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReviewWorkflowStatus | 'All'>('All');
  const [platformFilter, setPlatformFilter] = useState<PublishingPlatformId | 'All'>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...history]
      .filter((entry) => {
        if (statusFilter !== 'All' && entry.status !== statusFilter) return false;
        if (platformFilter !== 'All' && entry.platform !== platformFilter) return false;
        if (!q) return true;
        return (
          entry.contentTitle.toLowerCase().includes(q) ||
          entry.projectTitle.toLowerCase().includes(q) ||
          entry.platform.toLowerCase().includes(q) ||
          (entry.notes || '').toLowerCase().includes(q) ||
          (entry.publishedUrl || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aTime = new Date(a.publishedAt || a.updatedAt).getTime() || 0;
        const bTime = new Date(b.publishedAt || b.updatedAt).getTime() || 0;
        return bTime - aTime;
      });
  }, [history, search, statusFilter, platformFilter]);

  const publishedCount = history.filter((h) => h.status === 'Published').length;
  const readyCount = history.filter((h) => h.status === 'Ready to Publish').length;

  return (
    <div className="space-y-5">
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <History className="h-4 w-4 text-[var(--cf-info-text)]" />
              <span>Publishing History Ledger</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Authentic record of prepared, ready, and manually confirmed publications. Timestamps
              and URLs appear only when explicitly logged by you.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="rounded-lg border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-2.5 py-1 text-[var(--cf-success-text)]">
              Published: {publishedCount}
            </span>
            <span className="rounded-lg border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-2.5 py-1 text-[var(--cf-info-text)]">
              Ready: {readyCount}
            </span>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, projects, URLs, or notes..."
              className="w-full rounded-xl border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] ps-8 pe-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary-border)] focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ReviewWorkflowStatus | 'All')}
            aria-label="Filter history by status"
            className={`sm:col-span-3 ${STUDIO_TOKENS.selectField}`}
          >
            <option value="All">All Statuses</option>
            <option value="Published">Published</option>
            <option value="Ready to Publish">Ready to Publish</option>
            <option value="Approved">Approved</option>
            <option value="In Review">In Review</option>
            <option value="Changes Requested">Changes Requested</option>
            <option value="Draft">Draft</option>
          </select>

          <select
            value={platformFilter}
            onChange={(e) =>
              setPlatformFilter(e.target.value as PublishingPlatformId | 'All')
            }
            aria-label="Filter history by platform"
            className={`sm:col-span-3 ${STUDIO_TOKENS.selectField}`}
          >
            <option value="All">All Platforms</option>
            {PUBLISHING_PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-8 text-center space-y-2`}>
          <History className="h-6 w-6 text-[var(--cf-text-muted)] mx-auto" />
          <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
            No matching publishing records
          </div>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Adjust your filters or confirm a manual publication in Publish Center to log a release.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((entry) => {
            const linkedReview = reviewItems.find((ri) => ri.id === entry.reviewItemId);
            const isExpanded = expandedId === entry.id;
            const safeUrl = entry.publishedUrl ? validateSafeHttpUrl(entry.publishedUrl) : null;

            return (
              <article
                key={entry.id}
                className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-[var(--cf-info-text)]">
                        {entry.platform}
                      </span>
                      <span className="text-[var(--cf-text-muted)]">·</span>
                      <span className="text-[var(--cf-text-muted)]">{entry.contentFormat}</span>
                      <span className="text-[var(--cf-text-muted)]">·</span>
                      <span
                        className={`font-mono font-medium ${
                          entry.status === 'Published'
                            ? 'text-[var(--cf-success-text)]'
                            : entry.status === 'Ready to Publish'
                            ? 'text-[var(--cf-info-text)]'
                            : 'text-[var(--cf-text-secondary)]'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                      {entry.contentTitle}
                    </div>
                    <div className="text-xs text-[var(--cf-text-muted)]">
                      Project:{' '}
                      <span className="text-[var(--cf-text-secondary)]">{entry.projectTitle}</span>
                      {entry.plannedDate ? ` · Planned: ${entry.plannedDate}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {linkedReview && (
                      <button
                        type="button"
                        onClick={() => onOpenReviewItem(linkedReview.id)}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        Open Workspace
                      </button>
                    )}
                    {linkedReview && linkedReview.activityLog.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        <span>Log ({linkedReview.activityLog.length})</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[var(--cf-text-muted)] border-t border-[var(--cf-border-subtle)] pt-2.5">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Clock className="h-3 w-3 text-[var(--cf-text-muted)]" />
                    {entry.publishedAt
                      ? `Published: ${new Date(entry.publishedAt).toLocaleString()}`
                      : `Updated: ${new Date(entry.updatedAt).toLocaleString()}`}
                  </span>
                  <span>
                    {entry.mediaCount ?? 0} media · {entry.hashtagCount ?? 0} hashtags
                  </span>
                  {safeUrl && safeUrl.valid && safeUrl.normalizedUrl && (
                    <a
                      href={safeUrl.normalizedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--cf-info-text)] hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span className="truncate max-w-[260px]">{safeUrl.normalizedUrl}</span>
                    </a>
                  )}
                </div>

                {entry.notes && (
                  <p className="text-xs text-[var(--cf-text-secondary)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-xl px-3 py-2">
                    {entry.notes}
                  </p>
                )}

                {isExpanded && linkedReview && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--cf-border-subtle)]">
                    {linkedReview.activityLog.slice(0, 10).map((act) => (
                      <div
                        key={act.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-3 py-1.5"
                      >
                        <span className="text-[var(--cf-text-primary)]">{act.note}</span>
                        <span className="font-mono text-[var(--cf-text-muted)] shrink-0">
                          {new Date(act.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
