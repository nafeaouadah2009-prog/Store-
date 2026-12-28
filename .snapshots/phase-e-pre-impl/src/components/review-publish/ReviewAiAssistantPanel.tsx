import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  Loader2,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import type {
  AiProviderStatus,
  ReviewAiFocusArea,
} from '../../types/ai';
import type {
  MediaAsset,
  Project,
  ReviewAiSuggestionRecord,
  ReviewContentItem,
  StudioScript,
} from '../../types/creatorflow';
import {
  AiClientError,
  analyzeReviewContentWithAi,
} from '../../services/aiClientService';
import {
  createDefaultPlatformPackage,
  dedupeHashtags,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface ReviewAiAssistantPanelProps {
  item: ReviewContentItem;
  project?: Project;
  script?: StudioScript;
  mediaAssets: MediaAsset[];
  aiStatus: AiProviderStatus | null;
  onUpdateItem: (updated: ReviewContentItem) => void;
}

const FOCUS_OPTIONS: Array<{ id: ReviewAiFocusArea; label: string }> = [
  { id: 'full-report', label: 'Full Editorial Review' },
  { id: 'title', label: 'Title Clarity' },
  { id: 'hook', label: 'Opening Hook' },
  { id: 'structure', label: 'Content Structure' },
  { id: 'clarity', label: 'Message Clarity' },
  { id: 'grammar', label: 'Grammar & Spelling' },
  { id: 'caption', label: 'Caption Quality' },
  { id: 'cta', label: 'CTA Strength' },
  { id: 'hashtags', label: 'Hashtag Relevance' },
  { id: 'platform-fit', label: 'Platform Compatibility' },
];

export const ReviewAiAssistantPanel: React.FC<ReviewAiAssistantPanelProps> = ({
  item,
  project,
  script,
  mediaAssets,
  aiStatus,
  onUpdateItem,
}) => {
  const [focusArea, setFocusArea] = useState<ReviewAiFocusArea>('full-report');
  const [isRunning, setIsRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [platformNotes, setPlatformNotes] = useState<string[]>([]);
  const [disclaimer, setDisclaimer] = useState<string>(
    'AI Review Assistant outputs are creative and editorial suggestions—not verified facts, legal/copyright clearance, or guaranteed audience/engagement predictions. Review, edit, accept, or reject each suggestion manually.'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const activePlatform = item.activePackagePlatform || item.targetPlatform;
  const activePkg = item.packages[activePlatform];

  const handleRunAiReview = async () => {
    setErrorMsg(null);
    setIsRunning(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const hookSection = script?.sections?.find((s) => s.type === 'hook' || s.type === 'opening');
      const scriptHook = (
        hookSection?.content ||
        hookSection?.dialogue ||
        project?.script?.hook ||
        ''
      ).trim();
      const scriptExcerpt = script?.sections?.length
        ? script.sections
            .map((s) => `[${s.type.toUpperCase()}] ${s.content || s.dialogue || ''}`)
            .join('\n')
            .slice(0, 2200)
        : [project?.script?.intro, project?.script?.mainBody, project?.script?.outro]
            .filter(Boolean)
            .join('\n')
            .slice(0, 2200);

      const attachedIds = Array.from(
        new Set([...(item.mediaAssetIds || []), ...(activePkg?.mediaAssetIds || [])])
      );
      const mediaSummary = attachedIds
        .map((id) => mediaAssets.find((m) => m.id === id && !m.deletedAt))
        .filter((m): m is MediaAsset => Boolean(m))
        .map(
          (m) =>
            `${m.name} (${m.category}, ${m.formatLabel}, ${m.sizeLabel}${
              m.durationOrDimensions ? `, ${m.durationOrDimensions}` : ''
            })`
        );

      const res = await analyzeReviewContentWithAi(
        {
          focusArea,
          contentTitle: activePkg?.title || item.title,
          projectTitle: project?.title || item.title,
          targetPlatform: activePlatform,
          contentFormat: item.contentFormat,
          caption: activePkg?.caption || '',
          cta: activePkg?.cta || '',
          hashtags: activePkg?.hashtags || [],
          scriptHook,
          scriptExcerpt,
          mediaSummary,
          checklistIncomplete: item.checklist
            .filter((c) => !c.checked)
            .map((c) => c.label)
            .slice(0, 8),
          creatorNotes: item.reviewNotes,
          language: item.language,
        },
        controller.signal
      );

      const nowIso = new Date().toISOString();
      const records: ReviewAiSuggestionRecord[] = res.suggestions.map((s) => ({
        ...s,
        decision: 'pending',
      }));

      setStrengths(res.strengths);
      setPlatformNotes(res.platformFitNotes);
      setDisclaimer(res.disclaimer);

      onUpdateItem({
        ...item,
        aiSuggestions: records,
        aiReviewSummary: res.summary,
        aiReviewedAt: nowIso,
        updatedAt: nowIso,
        activityLog: [
          {
            id: `act-ai-${Date.now()}`,
            timestamp: nowIso,
            action: 'ai_reviewed' as const,
            note: `Ran AI Review Assistant (${focusArea}) — ${records.length} advisory suggestion(s) generated.`,
            actorLabel: 'AI Assistant (Advisory)',
          },
          ...(item.activityLog || []),
        ].slice(0, 60),
      });
    } catch (err) {
      if (err instanceof AiClientError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to complete AI review right now.'
        );
      }
    } finally {
      setIsRunning(false);
      abortRef.current = null;
    }
  };

  const applySuggestionDecision = (
    sug: ReviewAiSuggestionRecord,
    decision: 'accepted' | 'edited' | 'rejected',
    replacementValue?: string
  ) => {
    const nowIso = new Date().toISOString();
    const basePkg =
      activePkg ||
      createDefaultPlatformPackage(activePlatform, {
        title: item.title,
        nowIso,
      });

    let nextPkg = { ...basePkg };
    let nextTitle = item.title;

    if (decision === 'accepted' || decision === 'edited') {
      const valueToApply = (replacementValue ?? sug.suggestedReplacement ?? '').trim();
      if (valueToApply) {
        if (sug.targetField === 'title') {
          nextPkg = { ...nextPkg, title: valueToApply, updatedAt: nowIso };
          nextTitle = valueToApply;
        } else if (sug.targetField === 'caption') {
          nextPkg = { ...nextPkg, caption: valueToApply, updatedAt: nowIso };
        } else if (sug.targetField === 'cta') {
          nextPkg = { ...nextPkg, cta: valueToApply, updatedAt: nowIso };
        } else if (sug.targetField === 'hashtags') {
          const parsedTags = valueToApply.split(/[\s,]+/).filter(Boolean);
          nextPkg = {
            ...nextPkg,
            hashtags: dedupeHashtags(parsedTags),
            updatedAt: nowIso,
          };
        }
      }
    }

    const nextSuggestions = item.aiSuggestions.map((s) =>
      s.id === sug.id
        ? {
            ...s,
            decision,
            editedValue: decision === 'edited' ? replacementValue : s.editedValue,
            decidedAt: nowIso,
          }
        : s
    );

    onUpdateItem({
      ...item,
      title: nextTitle,
      packages: {
        ...item.packages,
        [activePlatform]: nextPkg,
      },
      aiSuggestions: nextSuggestions,
      updatedAt: nowIso,
      activityLog: [
        {
          id: `act-aisug-${Date.now()}`,
          timestamp: nowIso,
          action: 'caption_updated' as const,
          note: `${decision.toUpperCase()} AI suggestion (${sug.category}).`,
          actorLabel: 'Creator',
        },
        ...(item.activityLog || []),
      ].slice(0, 60),
    });
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <div className="space-y-5">
      {/* Controls & Advisory Banner */}
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--cf-primary-text)]" />
              <span>AI Review Assistant (Server-Side Gemini)</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Generate structured editorial suggestions for your saved copy and metadata. Every
              change requires your explicit accept or edit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value as ReviewAiFocusArea)}
              aria-label="AI review focus area"
              className={STUDIO_TOKENS.selectField}
            >
              {FOCUS_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            {isRunning ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <Square className="h-3.5 w-3.5 text-[var(--cf-danger-text)]" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunAiReview}
                disabled={aiStatus !== null && !aiStatus.configured}
                className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-50`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Run AI Review</span>
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] px-4 py-3 text-xs text-[var(--cf-text-primary)] leading-relaxed">
          <strong className="text-[var(--cf-primary-text)]">Advisory Notice:</strong> {disclaimer}
        </div>

        {aiStatus && !aiStatus.configured && (
          <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 text-xs text-[var(--cf-warning-text)] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Gemini AI is not configured on the server (missing <code>GEMINI_API_KEY</code>).
              Deterministic Quality Inspection and manual Review Checklist remain fully functional.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-4 py-3 text-xs text-[var(--cf-danger-text)]">
            {errorMsg}
          </div>
        )}

        {isRunning && (
          <div className="flex items-center gap-2.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-4 py-3 text-xs text-[var(--cf-info-text)]">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>
              Reviewing &ldquo;{activePkg?.title || item.title}&rdquo; for {activePlatform} (
              {focusArea})…
            </span>
          </div>
        )}
      </section>

      {/* AI Review Summary */}
      {item.aiReviewSummary && (
        <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--cf-text-primary)]">Editorial Summary</span>
            {item.aiReviewedAt && (
              <span className="font-mono text-[var(--cf-text-muted)]">
                Reviewed {new Date(item.aiReviewedAt).toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
            {item.aiReviewSummary}
          </p>

          {strengths.length > 0 && (
            <div className="pt-2 border-t border-[var(--cf-border-subtle)] space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--cf-success-text)]">
                Observed Strengths
              </div>
              <ul className="space-y-1 text-xs text-[var(--cf-text-secondary)] list-disc ps-5">
                {strengths.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {platformNotes.length > 0 && (
            <div className="pt-2 border-t border-[var(--cf-border-subtle)] space-y-1.5">
              <div className="text-[11px] font-semibold text-[var(--cf-info-text)]">
                Platform Fit Notes
              </div>
              <ul className="space-y-1 text-xs text-[var(--cf-text-secondary)] list-disc ps-5">
                {platformNotes.map((n, idx) => (
                  <li key={idx}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Actionable Suggestions (Accept / Edit / Reject) */}
      {item.aiSuggestions.length > 0 ? (
        <div className="space-y-3">
          {item.aiSuggestions.map((sug) => {
            const isEditing = editingId === sug.id;
            const prioTone =
              sug.priority === 'high'
                ? 'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)]'
                : sug.priority === 'medium'
                ? 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)]'
                : 'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-info-text)]';

            return (
              <article
                key={sug.id}
                className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-mono uppercase ${prioTone}`}
                    >
                      {sug.priority}
                    </span>
                    <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                      {sug.category}
                    </span>
                    {sug.targetField && sug.targetField !== 'general' && (
                      <span className="rounded-md bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] px-2 py-0.5 text-[10px] font-mono text-[var(--cf-info-text)]">
                        Target: {sug.targetField}
                      </span>
                    )}
                  </div>

                  <span
                    className={`text-[11px] font-mono uppercase ${
                      sug.decision === 'accepted' || sug.decision === 'edited'
                        ? 'text-[var(--cf-success-text)]'
                        : sug.decision === 'rejected'
                        ? 'text-[var(--cf-text-muted)]'
                        : 'text-[var(--cf-primary-text)]'
                    }`}
                  >
                    {sug.decision}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="text-[var(--cf-text-primary)] font-medium">{sug.problem}</p>
                  {sug.whyItMatters && (
                    <p className="text-[var(--cf-text-muted)]">
                      <strong className="text-[var(--cf-text-secondary)]">Why it matters:</strong>{' '}
                      {sug.whyItMatters}
                    </p>
                  )}
                  <p className="text-[var(--cf-text-secondary)]">
                    <strong className="text-[var(--cf-info-text)]">Suggestion:</strong>{' '}
                    {sug.recommendedImprovement}
                  </p>
                </div>

                {sug.suggestedReplacement && !isEditing && (
                  <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-xs text-[var(--cf-text-primary)] whitespace-pre-wrap">
                    <div className="text-[10px] font-mono uppercase text-[var(--cf-text-muted)] mb-1">
                      Proposed Replacement
                    </div>
                    {sug.editedValue || sug.suggestedReplacement}
                  </div>
                )}

                {isEditing && (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      className={STUDIO_TOKENS.inputField}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft('');
                        }}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => applySuggestionDecision(sug, 'edited', editDraft)}
                        className={STUDIO_TOKENS.btnPrimary}
                      >
                        Apply Edited Version
                      </button>
                    </div>
                  </div>
                )}

                {!isEditing && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => applySuggestionDecision(sug, 'accepted')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cf-success-soft)] hover:opacity-90 border border-[var(--cf-success-border)] px-3 py-1.5 text-xs font-medium text-[var(--cf-success-text)] cursor-pointer transition-opacity"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {sug.suggestedReplacement &&
                        sug.targetField &&
                        ['title', 'caption', 'cta', 'hashtags'].includes(sug.targetField)
                          ? `Accept & Apply to ${sug.targetField}`
                          : 'Accept'}
                      </span>
                    </button>

                    {sug.suggestedReplacement && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(sug.id);
                          setEditDraft(sug.editedValue || sug.suggestedReplacement || '');
                        }}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
                        <span>Edit Before Applying</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => applySuggestionDecision(sug, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-6 text-center space-y-2`}>
          <Sparkles className="h-6 w-6 text-[var(--cf-primary-text)] mx-auto" />
          <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
            No AI review suggestions yet
          </div>
          <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
            Select a focus area above and click <strong>Run AI Review</strong> to get prioritized
            editorial feedback grounded in your saved content.
          </p>
        </div>
      )}
    </div>
  );
};
