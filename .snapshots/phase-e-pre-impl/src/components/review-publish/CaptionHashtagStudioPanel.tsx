import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Hash,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type {
  AiProviderStatus,
  AiReviewCaptionAssistResponse,
  CaptionAiAction,
} from '../../types/ai';
import type {
  Project,
  PublishingPlatformId,
  ReviewContentItem,
} from '../../types/creatorflow';
import {
  AiClientError,
  assistReviewCaptionWithAi,
} from '../../services/aiClientService';
import {
  createDefaultPlatformPackage,
  dedupeHashtags,
  normalizeHashtag,
  PUBLISHING_PLATFORM_SPECS,
  PUBLISHING_PLATFORMS,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface CaptionHashtagStudioPanelProps {
  item: ReviewContentItem;
  project?: Project;
  aiStatus: AiProviderStatus | null;
  onUpdateItem: (updated: ReviewContentItem) => void;
}

const CAPTION_ACTIONS: Array<{ id: CaptionAiAction; label: string }> = [
  { id: 'improve-hook', label: 'Improve Opening Hook' },
  { id: 'rewrite-clarity', label: 'Rewrite for Clarity' },
  { id: 'shorten', label: 'Shorten Caption' },
  { id: 'expand', label: 'Expand with Value' },
  { id: 'strengthen-cta', label: 'Strengthen CTA' },
  { id: 'suggest-hashtags', label: 'Suggest Hashtags' },
  { id: 'adapt-platform', label: 'Adapt for Platform' },
];

export const CaptionHashtagStudioPanel: React.FC<CaptionHashtagStudioPanelProps> = ({
  item,
  project,
  aiStatus,
  onUpdateItem,
}) => {
  const platform = item.activePackagePlatform || item.targetPlatform;
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const existingPkg = item.packages[platform];

  const [tagInput, setTagInput] = useState('');
  const [aiAction, setAiAction] = useState<CaptionAiAction>('improve-hook');
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<AiReviewCaptionAssistResponse | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const caption = existingPkg?.caption ?? '';
  const cta = existingPkg?.cta ?? '';
  const hashtags = existingPkg?.hashtags ?? [];

  const updateCurrentPackage = (
    patch: Partial<{ caption: string; cta: string; hashtags: string[] }>,
    logNote?: string
  ) => {
    const nowIso = new Date().toISOString();
    const basePkg =
      existingPkg ||
      createDefaultPlatformPackage(platform, {
        title: item.title,
        mediaAssetIds: item.mediaAssetIds,
        designId: item.designId,
        nowIso,
      });

    const nextPkg = {
      ...basePkg,
      ...patch,
      updatedAt: nowIso,
    };

    onUpdateItem({
      ...item,
      packages: {
        ...item.packages,
        [platform]: nextPkg,
      },
      updatedAt: nowIso,
      activityLog: logNote
        ? [
            {
              id: `act-cap-${Date.now()}`,
              timestamp: nowIso,
              action: 'caption_updated' as const,
              note: logNote,
              actorLabel: 'Creator',
            },
            ...(item.activityLog || []),
          ].slice(0, 60)
        : item.activityLog,
    });
  };

  const handleSwitchPlatform = (nextPlatform: PublishingPlatformId) => {
    const nowIso = new Date().toISOString();
    const hasPkg = Boolean(item.packages[nextPlatform]);
    const nextPackages = hasPkg
      ? item.packages
      : {
          ...item.packages,
          [nextPlatform]: createDefaultPlatformPackage(nextPlatform, {
            title: existingPkg?.title || item.title,
            caption,
            cta,
            hashtags,
            designId: existingPkg?.designId ?? item.designId,
            mediaAssetIds: existingPkg?.mediaAssetIds ?? item.mediaAssetIds,
            nowIso,
          }),
        };

    setAiPreview(null);
    onUpdateItem({
      ...item,
      activePackagePlatform: nextPlatform,
      packages: nextPackages,
      updatedAt: nowIso,
    });
  };

  const handleAddHashtag = (e: React.FormEvent) => {
    e.preventDefault();
    const rawParts = tagInput.split(/[\s,]+/).filter(Boolean);
    if (rawParts.length === 0) return;
    const merged = dedupeHashtags([...hashtags, ...rawParts.map(normalizeHashtag)]);
    updateCurrentPackage({ hashtags: merged });
    setTagInput('');
  };

  const handleSaveSnapshot = () => {
    const nowIso = new Date().toISOString();
    const snap = {
      id: `snap-${Date.now()}`,
      label: `${spec.shortLabel} snapshot (${new Date().toLocaleTimeString()})`,
      platform,
      caption,
      cta,
      hashtags: [...hashtags],
      savedAt: nowIso,
    };
    onUpdateItem({
      ...item,
      captionHistory: [snap, ...(item.captionHistory || [])].slice(0, 20),
      updatedAt: nowIso,
    });
    setFeedback(`Saved caption snapshot for ${spec.label}.`);
  };

  const handleRestoreSnapshot = (snapId: string) => {
    const snap = (item.captionHistory || []).find((s) => s.id === snapId);
    if (!snap) return;
    updateCurrentPackage(
      { caption: snap.caption, cta: snap.cta, hashtags: [...snap.hashtags] },
      `Restored caption snapshot "${snap.label}".`
    );
    setFeedback(`Restored "${snap.label}" into ${spec.label}.`);
  };

  const handleCopyFullCopy = async () => {
    const text = [caption, cta, hashtags.join(' ')].filter(Boolean).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setFeedback(`Copied ${spec.label} caption, CTA, and hashtags to clipboard.`);
    } catch {
      setFeedback('Clipboard access unavailable — select and copy directly from the editor.');
    }
  };

  const handleRunAiCaptionAssist = async () => {
    setAiError(null);
    setIsAiRunning(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await assistReviewCaptionWithAi(
        {
          action: aiAction,
          targetPlatform: platform,
          contentTitle: existingPkg?.title || item.title,
          caption,
          cta,
          hashtags,
          tone: project?.tone,
          targetAudience: project?.targetAudience,
          language: item.language,
        },
        controller.signal
      );
      setAiPreview(res);
    } catch (err) {
      if (err instanceof AiClientError) {
        setAiError(err.message);
      } else {
        setAiError(err instanceof Error ? err.message : 'Unable to generate caption draft.');
      }
    } finally {
      setIsAiRunning(false);
      abortRef.current = null;
    }
  };

  const handleApplyAiPreview = () => {
    if (!aiPreview) return;
    const nowIso = new Date().toISOString();
    const preSnapshot = {
      id: `snap-pre-ai-${Date.now()}`,
      label: `Before AI (${aiAction})`,
      platform,
      caption,
      cta,
      hashtags: [...hashtags],
      savedAt: nowIso,
    };

    const basePkg =
      existingPkg ||
      createDefaultPlatformPackage(platform, {
        title: item.title,
        mediaAssetIds: item.mediaAssetIds,
        designId: item.designId,
        nowIso,
      });

    onUpdateItem({
      ...item,
      packages: {
        ...item.packages,
        [platform]: {
          ...basePkg,
          caption: aiPreview.suggestedCaption || caption,
          cta: aiPreview.suggestedCta || cta,
          hashtags:
            aiPreview.suggestedHashtags.length > 0
              ? dedupeHashtags(aiPreview.suggestedHashtags)
              : hashtags,
          updatedAt: nowIso,
        },
      },
      captionHistory: [preSnapshot, ...(item.captionHistory || [])].slice(0, 20),
      updatedAt: nowIso,
      activityLog: [
        {
          id: `act-cap-ai-${Date.now()}`,
          timestamp: nowIso,
          action: 'caption_updated' as const,
          note: `Applied previewed AI Caption draft (${aiAction}) for ${spec.label}.`,
          actorLabel: 'Creator',
        },
        ...(item.activityLog || []),
      ].slice(0, 60),
    });
    setAiPreview(null);
    setFeedback('Applied AI draft and saved a backup snapshot of your previous copy.');
  };

  const overCharLimit = caption.length > spec.maxCaptionLength;
  const overTagLimit = hashtags.length > spec.maxHashtags;

  return (
    <div className="space-y-5">
      {/* Platform Selector Strip */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)]">
              Caption &amp; Hashtag Studio
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Customize independent post copy, CTA, and hashtags per platform. AI drafts are always
              previewed before applying.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Save className="h-3.5 w-3.5 text-[var(--cf-primary)]" />
              <span>Save Snapshot</span>
            </button>
            <button
              type="button"
              onClick={handleCopyFullCopy}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Copy className="h-3.5 w-3.5 text-[var(--cf-info)]" />
              <span>Copy Post Copy</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PUBLISHING_PLATFORMS.map((p) => {
            const active = p === platform;
            const configured = Boolean(item.packages[p]?.caption);
            return (
              <button
                key={p}
                type="button"
                onClick={() => handleSwitchPlatform(p)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                    : configured
                    ? 'border-[var(--cf-info-border)] bg-[var(--cf-bg-inset)] text-[var(--cf-info-text)] hover:border-[var(--cf-border-strong)]'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                {p}
                {configured && !active ? ' •' : ''}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-3.5 py-2 text-xs text-[var(--cf-info-text)] flex items-center justify-between gap-2">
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

        {/* Caption Editor */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
            <label htmlFor="review-caption-editor" className="font-medium text-[var(--cf-text-primary)]">
              {spec.label} Caption / Post Body
            </label>
            <span
              className={`font-mono tabular-nums ${
                overCharLimit ? 'text-[var(--cf-danger-text)] font-semibold' : 'text-[var(--cf-text-muted)]'
              }`}
            >
              {caption.length} / {spec.maxCaptionLength} chars (fold ~{spec.recommendedCaptionFold})
            </span>
          </div>
          <textarea
            id="review-caption-editor"
            rows={6}
            value={caption}
            onChange={(e) => updateCurrentPackage({ caption: e.target.value })}
            placeholder={`Write your ${spec.label} post caption here...`}
            className={STUDIO_TOKENS.inputField}
          />
          <p className="text-[11px] text-[var(--cf-text-muted)]">{spec.specHint}</p>
        </div>

        {/* CTA Field */}
        <div className="space-y-1.5">
          <label htmlFor="review-cta-editor" className="block text-xs font-medium text-[var(--cf-text-primary)]">
            Call-to-Action (CTA)
          </label>
          <input
            id="review-cta-editor"
            type="text"
            value={cta}
            onChange={(e) => updateCurrentPackage({ cta: e.target.value })}
            placeholder="e.g., Comment 'GUIDE' or bookmark this breakdown for your next shoot."
            className={STUDIO_TOKENS.inputField}
          />
        </div>

        {/* Hashtag Manager */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-medium text-[var(--cf-text-primary)]">
              Hashtags ({hashtags.length}/{spec.maxHashtags})
            </span>
            <span
              className={`font-mono text-[11px] tabular-nums ${
                overTagLimit ? 'text-[var(--cf-danger-text)] font-semibold' : 'text-[var(--cf-text-muted)]'
              }`}
            >
              Recommended: {spec.recommendedHashtagRange[0]}–{spec.recommendedHashtagRange[1]}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {hashtags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] px-2.5 py-1 text-xs font-mono text-[var(--cf-info-text)]"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrentPackage({
                      hashtags: hashtags.filter((t) => t !== tag),
                    })
                  }
                  aria-label={`Remove ${tag}`}
                  className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <form onSubmit={handleAddHashtag} className="flex items-center gap-2 max-w-md">
            <div className="relative flex-1">
              <Hash className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]" />
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="Add hashtags (comma or space separated)..."
                className="w-full rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] ps-8 pe-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-border-focus)] min-h-[40px]"
              />
            </div>
            <button type="submit" className={STUDIO_TOKENS.btnSecondary}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </section>

      {/* AI Caption Assist (Preview Before Applying) */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[var(--cf-primary)]" />
              <span>AI Caption &amp; Hashtag Assist (Preview Before Applying)</span>
            </h4>
            <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
              Generate an editable draft for {spec.label}. Your existing copy is never overwritten
              automatically.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={aiAction}
              onChange={(e) => setAiAction(e.target.value as CaptionAiAction)}
              aria-label="Caption AI action"
              className={STUDIO_TOKENS.selectField}
            >
              {CAPTION_ACTIONS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            {isAiRunning ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <Square className="h-3.5 w-3.5 text-[var(--cf-danger)]" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunAiCaptionAssist}
                disabled={aiStatus !== null && !aiStatus.configured}
                className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-50`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Generate Preview</span>
              </button>
            )}
          </div>
        </div>

        {isAiRunning && (
          <div className="flex items-center gap-2 text-xs text-[var(--cf-info-text)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--cf-info)]" />
            <span>Drafting {spec.label} caption variation…</span>
          </div>
        )}

        {aiError && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2 text-xs text-[var(--cf-danger-text)]">
            {aiError}
          </div>
        )}

        {aiPreview && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-primary-border)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[var(--cf-primary-text)]">
                AI Draft Preview — Not Yet Applied
              </span>
              <span className="text-[11px] text-[var(--cf-text-muted)]">{aiPreview.summary}</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 text-[var(--cf-text-primary)] whitespace-pre-wrap">
                {aiPreview.suggestedCaption}
              </div>
              {aiPreview.suggestedCta && (
                <div className="text-[var(--cf-primary-text)]">
                  <strong>Suggested CTA:</strong> {aiPreview.suggestedCta}
                </div>
              )}
              {aiPreview.suggestedHashtags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {aiPreview.suggestedHashtags.map((t) => (
                    <span key={t} className="font-mono text-[var(--cf-info-text)] text-[11px]">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-[var(--cf-text-muted)]">{aiPreview.rationale}</p>
              <p className="text-[11px] text-[var(--cf-warning-text)]">{aiPreview.disclaimer}</p>
            </div>

            <div className="flex items-center justify-end gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setAiPreview(null)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Discard Preview
              </button>
              <button
                type="button"
                onClick={handleApplyAiPreview}
                className={STUDIO_TOKENS.btnPrimary}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Apply Draft (Saves Backup Snapshot)</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Caption Snapshot History */}
      {(item.captionHistory || []).length > 0 && (
        <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
          <div className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
            <History className="h-4 w-4 text-[var(--cf-info)]" />
            <span>Saved Caption Snapshots ({item.captionHistory.length})</span>
          </div>
          <div className="space-y-2">
            {item.captionHistory.slice(0, 8).map((snap) => (
              <div
                key={snap.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
                    <span>{snap.label}</span>
                    <span className="text-[10px] font-mono text-[var(--cf-info-text)]">
                      {snap.platform}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--cf-text-muted)] truncate max-w-xl">
                    {snap.caption || '(empty caption)'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRestoreSnapshot(snap.id)}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
