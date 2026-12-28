import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Lock,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  DesignProject,
  MediaAsset,
  Project,
  ReviewContentItem,
  StudioScript,
  VideoProject,
} from '../../types/creatorflow';
import {
  evaluatePublishingReadiness,
  formatPublishingPackageJson,
  formatPublishingPackageText,
  PUBLISHING_PLATFORM_SPECS,
  transitionReviewItemStatus,
  validateSafeHttpUrl,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { useBackLayer } from '../../lib/androidBackHandler';

interface ManualPublishHandoffPanelProps {
  item: ReviewContentItem;
  project?: Project;
  script?: StudioScript;
  videoProject?: VideoProject;
  design?: DesignProject;
  mediaAssets: MediaAsset[];
  onUpdateItem: (updated: ReviewContentItem) => void;
  onSyncScheduleToPlanner?: (item: ReviewContentItem, date: string, time: string) => void;
}

export const ManualPublishHandoffPanel: React.FC<ManualPublishHandoffPanelProps> = ({
  item,
  project,
  script,
  videoProject,
  design,
  mediaAssets,
  onUpdateItem,
  onSyncScheduleToPlanner,
}) => {
  const platform = item.activePackagePlatform || item.targetPlatform;
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const pkg = item.packages[platform];

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [livePostUrl, setLivePostUrl] = useState(item.publishedUrl || '');
  const [publishNotes, setPublishNotes] = useState(item.publishingNotes || '');
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useBackLayer(showConfirmModal, () => {
    setShowConfirmModal(false);
    setModalError(null);
  });

  const readiness = evaluatePublishingReadiness({
    item,
    design,
    videoProject,
    mediaAssets,
  });

  const hookSection = script?.sections?.find((s) => s.type === 'hook' || s.type === 'opening');
  const scriptHook = (
    hookSection?.content ||
    hookSection?.dialogue ||
    project?.script?.hook ||
    ''
  ).trim();

  const handleCopyFullPackage = async () => {
    const text = formatPublishingPackageText({
      item,
      projectTitle: project?.title || item.title,
      platform,
      mediaAssets,
      design,
      scriptHook,
    });
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`Copied full ${spec.label} publishing package to clipboard.`);
    } catch {
      setFeedback('Clipboard access unavailable — use Download .txt or .json below.');
    }
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const safeSlug = (pkg?.title || item.title || 'creatorflow-content')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const handleExportTxt = () => {
    const text = formatPublishingPackageText({
      item,
      projectTitle: project?.title || item.title,
      platform,
      mediaAssets,
      design,
      scriptHook,
    });
    triggerDownload(
      text,
      `${safeSlug}-${platform.toLowerCase().replace(/\s+/g, '-')}.txt`,
      'text/plain;charset=utf-8'
    );
    setFeedback(`Exported ${spec.label} publishing package (.txt).`);
  };

  const handleExportJson = () => {
    const json = formatPublishingPackageJson({
      item,
      projectTitle: project?.title || item.title,
      platform,
      mediaAssets,
      design,
    });
    triggerDownload(
      json,
      `${safeSlug}-${platform.toLowerCase().replace(/\s+/g, '-')}.json`,
      'application/json;charset=utf-8'
    );
    setFeedback(`Exported structured ${spec.label} publishing package (.json).`);
  };

  const handleScheduleChange = (nextDate: string, nextTime: string) => {
    const updated: ReviewContentItem = {
      ...item,
      plannedPublishDate: nextDate,
      plannedPublishTime: nextTime,
      updatedAt: new Date().toISOString(),
    };
    onUpdateItem(updated);
    if (onSyncScheduleToPlanner && nextDate) {
      onSyncScheduleToPlanner(updated, nextDate, nextTime);
    }
  };

  const handleConfirmManualPublication = (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const trimmedUrl = livePostUrl.trim();
    if (trimmedUrl) {
      const check = validateSafeHttpUrl(trimmedUrl);
      if (!check.valid) {
        setModalError(check.error || 'Enter a valid http:// or https:// URL.');
        return;
      }
    }

    const res = transitionReviewItemStatus(item, 'Published', {
      publishedUrl: trimmedUrl || undefined,
      publishedAt: new Date().toISOString(),
      publishingNotes: publishNotes.trim() || undefined,
      note: trimmedUrl
        ? `Manually published on ${spec.label} (${trimmedUrl}).`
        : `Manually confirmed published on ${spec.label}.`,
    });

    if (!res.ok || !res.item) {
      setModalError(res.error || 'Unable to confirm publication.');
      return;
    }

    onUpdateItem(res.item);
    setShowConfirmModal(false);
    setFeedback(`Logged manual publication for "${pkg?.title || item.title}" in Publishing History.`);
  };

  return (
    <div className="space-y-5">
      {/* Honest Manual Handoff Banner */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-4 flex items-start gap-3 text-xs text-[var(--cf-warning-text)]">
        <Lock className="h-4 w-4 text-[var(--cf-warning)] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>
            Manual Publishing Handoff (Direct Social Auto-Publishing Not Connected):
          </strong>{' '}
          CreatorFlow does not store fake connected social accounts or auto-post to external APIs.
          Verify the 7-point readiness check below, export or copy your verified package, upload on{' '}
          <strong>{spec.label}</strong>, and record your real publication timestamp and live URL.
        </div>
      </div>

      {feedback && (
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-2.5 text-xs text-[var(--cf-success-text)] flex items-center justify-between gap-2">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-semibold hover:opacity-75 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 7-Point Publishing Readiness Verification */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-3">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--cf-info)]" />
              <span>7-Point Publishing Readiness Verification ({spec.label})</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              {readiness.passedCount}/{readiness.totalCount} checks passed
              {readiness.blockingIssues.length > 0
                ? ` · ${readiness.blockingIssues.length} blocking issue(s)`
                : ' · Ready for manual handoff'}
            </p>
          </div>
          <span
            className={`rounded-lg border px-3 py-1 text-xs font-mono font-semibold ${
              readiness.isReady
                ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)]'
                : 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)]'
            }`}
          >
            {readiness.isReady ? 'READY FOR HANDOFF' : 'ACTION REQUIRED'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {readiness.checks.map((chk) => (
            <div
              key={chk.id}
              className={`rounded-[var(--cf-radius-md)] border px-3.5 py-2.5 text-xs flex items-start gap-2.5 ${
                chk.passed
                  ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
                  : chk.blocking
                  ? 'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)]'
                  : 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)]'
              }`}
            >
              {chk.passed ? (
                <CheckCircle2 className="h-4 w-4 text-[var(--cf-success)] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    chk.blocking ? 'text-[var(--cf-danger)]' : 'text-[var(--cf-warning)]'
                  }`}
                />
              )}
              <div className="min-w-0">
                <div className="font-medium text-[var(--cf-text-primary)]">{chk.label}</div>
                <div className="text-[11px] text-[var(--cf-text-secondary)] mt-0.5">
                  {chk.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Schedule Sync (Planner Integration) + Export & Official Platform Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
          <div className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-[var(--cf-primary)]" />
            <span>Target Publish Slot (Synced with Content Planner)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="handoff-date" className="block text-[11px] text-[var(--cf-text-secondary)]">
                Planned Date (YYYY-MM-DD)
              </label>
              <input
                id="handoff-date"
                type="date"
                value={item.plannedPublishDate || ''}
                onChange={(e) =>
                  handleScheduleChange(e.target.value, item.plannedPublishTime || '10:00')
                }
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="handoff-time" className="block text-[11px] text-[var(--cf-text-secondary)]">
                Planned Time
              </label>
              <input
                id="handoff-time"
                type="time"
                value={item.plannedPublishTime || '10:00'}
                onChange={(e) =>
                  handleScheduleChange(item.plannedPublishDate || '', e.target.value)
                }
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>

          {item.publishedAt && (
            <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-3 text-xs space-y-1">
              <div className="font-semibold text-[var(--cf-success-text)]">
                Confirmed Published: {new Date(item.publishedAt).toLocaleString()}
              </div>
              {item.publishedUrl && validateSafeHttpUrl(item.publishedUrl).valid && (
                <a
                  href={validateSafeHttpUrl(item.publishedUrl).normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--cf-info-text)] hover:underline break-all"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span>{item.publishedUrl}</span>
                </a>
              )}
              {item.publishingNotes && (
                <div className="text-[var(--cf-text-secondary)]">{item.publishingNotes}</div>
              )}
            </div>
          )}
        </section>

        <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
          <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
            Export Package &amp; Manual Platform Handoff
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopyFullPackage}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Copy className="h-3.5 w-3.5 text-[var(--cf-info)]" />
              <span>Copy Full Package</span>
            </button>

            <button
              type="button"
              onClick={handleExportTxt}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Download className="h-3.5 w-3.5 text-[var(--cf-primary)]" />
              <span>Export .txt</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <FileJson className="h-3.5 w-3.5 text-[var(--cf-success)]" />
              <span>Export .json</span>
            </button>

            <a
              href={spec.officialUploadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={STUDIO_TOKENS.btnSecondary}
            >
              <ExternalLink className="h-3.5 w-3.5 text-[var(--cf-info)]" />
              <span>{spec.officialUploadLabel}</span>
            </a>
          </div>

          <div className="pt-2 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-[var(--cf-text-muted)]">
              After uploading manually on {spec.label}, confirm publication to record the real
              timestamp and optional live URL. Exporting or opening the platform does not mark the
              post published automatically.
            </p>
            <button
              type="button"
              onClick={() => {
                setModalError(null);
                setLivePostUrl(item.publishedUrl || '');
                setPublishNotes(item.publishingNotes || '');
                setShowConfirmModal(true);
              }}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {item.status === 'Published'
                  ? 'Update Published Record'
                  : 'Confirm Manual Publication'}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Manual Publication Confirmation Modal */}
      {showConfirmModal && (
        <div
          data-cf-ui="true"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-pub-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleConfirmManualPublication}
            className="w-full max-w-lg rounded-[var(--cf-radius-xl)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] p-6 space-y-4 shadow-[var(--cf-shadow-lg)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
              <h4
                id="confirm-pub-title"
                className="font-editorial text-base font-medium text-[var(--cf-text-primary)]"
              >
                Confirm Manual Publication on {spec.label}
              </h4>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                aria-label="Close modal"
                className="text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
              This records the current real timestamp in Publishing History and syncs the project
              status to <strong>Published</strong>. CreatorFlow does not auto-post externally.
            </p>

            <div className="space-y-1.5">
              <label
                htmlFor="live-post-url"
                className="block text-xs font-medium text-[var(--cf-text-primary)]"
              >
                Live Published Post URL (optional, https:// only)
              </label>
              <input
                id="live-post-url"
                type="url"
                value={livePostUrl}
                onChange={(e) => setLivePostUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="pub-log-notes"
                className="block text-xs font-medium text-[var(--cf-text-primary)]"
              >
                Publication Notes (optional)
              </label>
              <textarea
                id="pub-log-notes"
                rows={3}
                value={publishNotes}
                onChange={(e) => setPublishNotes(e.target.value)}
                placeholder="e.g., Uploaded native 4K MP4, pinned first comment with resource link..."
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            {modalError && (
              <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2 text-xs text-[var(--cf-danger-text)]">
                {modalError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Cancel
              </button>
              <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Confirm &amp; Save Record</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
