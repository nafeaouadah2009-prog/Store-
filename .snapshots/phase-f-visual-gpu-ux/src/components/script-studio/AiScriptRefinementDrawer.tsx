import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type {
  ContentPlatform,
  ScriptSection,
  ScriptSectionType,
  StudioScript,
  VideoScene,
} from '../../types/creatorflow';
import type {
  AiModelId,
  AiProjectContextPayload,
  AiScriptRefineActionId,
  AiScriptRefineResponse,
} from '../../types/ai';
import { refineAiScript } from '../../services/aiClientService';
import {
  computeLineDiff,
  getScriptSpokenText,
} from '../../utils/scriptStudioUtils';

interface AiScriptRefinementDrawerProps {
  script: StudioScript;
  initialSectionId?: string | null;
  preferredModel: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onApplyRefinedText: (target: {
    scope: 'section' | 'full';
    sectionId?: string;
    refinedText: string;
    actionLabel: string;
    suggestedCta?: string;
  }) => void;
  onApplyGeneratedSections: (sections: ScriptSection[], actionLabel: string) => void;
  onApplyGeneratedScenes: (scenes: VideoScene[], actionLabel: string) => void;
}

const REFINE_GROUPS: Array<{
  title: string;
  actions: Array<{ id: AiScriptRefineActionId; label: string }>;
}> = [
  {
    title: 'Clarity & Flow',
    actions: [
      { id: 'improve-clarity', label: 'Improve Clarity' },
      { id: 'rewrite-section', label: 'Rewrite Section' },
      { id: 'simplify-language', label: 'Simplify Language' },
      { id: 'expand-section', label: 'Expand Section' },
      { id: 'shorten-section', label: 'Shorten Section' },
      { id: 'add-examples', label: 'Add Examples' },
      { id: 'remove-repetition', label: 'Remove Repetition' },
    ],
  },
  {
    title: 'Tone, Voice & Adaptation',
    actions: [
      { id: 'change-tone', label: 'Change Tone' },
      { id: 'improve-storytelling', label: 'Improve Storytelling' },
      { id: 'natural-narration', label: 'Natural Spoken Narration' },
      { id: 'alternative-versions', label: 'Alternative Versions' },
      { id: 'adapt-platform', label: 'Adapt Platform' },
      { id: 'adapt-audience', label: 'Adapt Target Audience' },
    ],
  },
  {
    title: 'Structure, CTA & Production',
    actions: [
      { id: 'improve-structure', label: 'Improve Structure' },
      { id: 'improve-transitions', label: 'Improve Transitions' },
      { id: 'improve-opening', label: 'Improve Opening' },
      { id: 'improve-ending', label: 'Improve Ending' },
      { id: 'generate-cta', label: 'Generate CTA' },
      { id: 'convert-to-scene-directions', label: 'Paragraphs → Scene Directions' },
      { id: 'convert-notes-to-script', label: 'Rough Notes → Script' },
      { id: 'convert-outline-to-script', label: 'Outline → Complete Script' },
    ],
  },
];

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

export const AiScriptRefinementDrawer: React.FC<AiScriptRefinementDrawerProps> = ({
  script,
  initialSectionId,
  preferredModel,
  projectContext,
  onApplyRefinedText,
  onApplyGeneratedSections,
  onApplyGeneratedScenes,
}) => {
  const orderedSections = useMemo(
    () => [...script.sections].sort((a, b) => a.order - b.order),
    [script.sections]
  );

  const [scope, setScope] = useState<'section' | 'full' | 'custom-input'>(
    initialSectionId ? 'section' : orderedSections.length > 0 ? 'section' : 'full'
  );
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    initialSectionId || orderedSections[0]?.id || ''
  );
  const [customInputText, setCustomInputText] = useState('');
  const [action, setAction] = useState<AiScriptRefineActionId>('improve-clarity');
  const [targetTone, setTargetTone] = useState(script.tone || 'Conversational & authoritative');
  const [targetPlatform, setTargetPlatform] = useState<ContentPlatform>(script.platform);
  const [targetAudience, setTargetAudience] = useState(script.targetAudience || '');
  const [extraInstruction, setExtraInstruction] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<AiScriptRefineResponse | null>(null);
  const [editablePreviewText, setEditablePreviewText] = useState('');

  const activeSection = useMemo(
    () => orderedSections.find((s) => s.id === selectedSectionId) || orderedSections[0],
    [orderedSections, selectedSectionId]
  );

  const originalTargetText = useMemo(() => {
    if (scope === 'custom-input') return customInputText;
    if (scope === 'section' && activeSection) return activeSection.content;
    return getScriptSpokenText(script);
  }, [scope, customInputText, activeSection, script]);

  const diffLines = useMemo(() => {
    if (!preview) return [];
    return computeLineDiff(originalTargetText, editablePreviewText);
  }, [preview, originalTargetText, editablePreviewText]);

  const handleRunRefine = async () => {
    const textToSend = originalTargetText.trim();
    if (!textToSend) {
      setErrorMsg('The selected scope is empty. Add text or paste rough notes/outline first.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setPreview(null);
    try {
      const res = await refineAiScript({
        action,
        scriptTitle: script.title,
        platform: script.platform,
        scriptFormat: script.scriptType,
        language: script.language,
        targetTone: action === 'change-tone' ? targetTone : undefined,
        targetPlatform: action === 'adapt-platform' ? targetPlatform : undefined,
        targetAudience: action === 'adapt-audience' ? targetAudience : script.targetAudience || undefined,
        sectionTitle: scope === 'section' ? activeSection?.title : undefined,
        sectionType: scope === 'section' ? activeSection?.type : undefined,
        targetText: textToSend,
        fullScriptContext: scope === 'section' ? getScriptSpokenText(script) : undefined,
        extraInstruction: extraInstruction.trim() || undefined,
        projectContext,
        model: preferredModel,
      });
      setPreview(res);
      setEditablePreviewText(res.refinedText);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Script refinement failed. Please retry.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
        <span>
          Non-destructive AI editing: every refinement previews its diff before replacing content, and an automatic Pre-AI Backup snapshot is saved to Version History whenever you apply changes.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Scope & 21 Actions Picker */}
        <div className="lg:col-span-5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-4">
          <h2 className="text-base font-bold text-[var(--cf-text-primary)] flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-violet-600 dark:text-violet-300" />
            AI Script Refinement (21 Actions)
          </h2>

          {/* Scope Selector */}
          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-[var(--cf-text-muted)]">
              Target Scope
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'section', label: 'Single Section' },
                  { id: 'full', label: 'Full Script' },
                  { id: 'custom-input', label: 'Notes / Outline' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setScope(opt.id);
                    setPreview(null);
                  }}
                  className={`py-1.5 px-2 rounded-xl text-xs font-medium border transition ${
                    scope === opt.id
                      ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary)]/45 text-[var(--cf-primary)] font-semibold'
                      : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {scope === 'section' && (
              <select
                aria-label="Target script section"
                value={activeSection?.id || ''}
                onChange={(e) => {
                  setSelectedSectionId(e.target.value);
                  setPreview(null);
                }}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
              >
                {orderedSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.order}. {s.title} ({s.type})
                  </option>
                ))}
              </select>
            )}

            {scope === 'custom-input' && (
              <textarea
                rows={4}
                dir={script.language === 'Arabic' ? 'rtl' : 'ltr'}
                value={customInputText}
                onChange={(e) => setCustomInputText(e.target.value)}
                placeholder="Paste rough bullet notes or an outline here to convert into a full structured script..."
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            )}
          </div>

          {/* 21 Actions Grouped */}
          <div className="space-y-3">
            {REFINE_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
                  {group.title}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {group.actions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setAction(item.id);
                        if (
                          (item.id === 'convert-notes-to-script' ||
                            item.id === 'convert-outline-to-script') &&
                          scope === 'section' &&
                          !activeSection?.content.trim()
                        ) {
                          setScope('custom-input');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] border transition ${
                        action === item.id
                          ? 'bg-violet-500/15 border-violet-500/45 text-violet-700 dark:text-violet-200 font-semibold'
                          : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Action-Specific Controls */}
          {action === 'change-tone' && (
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Desired Tone</label>
              <input
                type="text"
                value={targetTone}
                onChange={(e) => setTargetTone(e.target.value)}
                placeholder="e.g., Documentary calm, energetic & witty, executive concise"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>
          )}

          {action === 'adapt-platform' && (
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Target Platform</label>
              <select
                value={targetPlatform}
                onChange={(e) => setTargetPlatform(e.target.value as ContentPlatform)}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}

          {action === 'adapt-audience' && (
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Target Audience</label>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., First-time founders, intermediate filmmakers"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
              Optional Extra Guidance
            </label>
            <input
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder="Any specific constraint or phrase to keep..."
              className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
            />
          </div>

          <button
            type="button"
            onClick={handleRunRefine}
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--cf-primary)] hover:opacity-95 text-xs font-bold text-white disabled:opacity-60 transition shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating Preview...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Run Refinement Preview
              </>
            )}
          </button>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Right: Preview & Diff Before Applying */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-4">
          {!preview ? (
            <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center p-6 space-y-2">
              <Wand2 className="w-8 h-8 text-[var(--cf-text-muted)]" />
              <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                Refinement Preview Appears Here
              </div>
              <p className="text-xs text-[var(--cf-text-muted)] max-w-md">
                Pick a section (or full script / notes) and choose any of the 21 refinement actions on the left. Nothing in your script changes until you explicitly click Apply.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[var(--cf-text-primary)] flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    {preview.actionLabel} — Preview
                  </h3>
                  <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">{preview.summary}</p>
                </div>
                <span className="text-[11px] text-[var(--cf-text-muted)] font-mono">{preview.model}</span>
              </div>

              {preview.changesExplanation.length > 0 && (
                <div className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3 space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cf-primary)]">
                    What Changed
                  </div>
                  <ul className="list-disc ps-4 space-y-1 text-xs text-[var(--cf-text-secondary)]">
                    {preview.changesExplanation.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Editable Output */}
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                  Refined Output (Editable Before Applying)
                </label>
                <textarea
                  rows={7}
                  dir={script.language === 'Arabic' ? 'rtl' : 'ltr'}
                  value={editablePreviewText}
                  onChange={(e) => setEditablePreviewText(e.target.value)}
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-primary)]/40 px-3 py-2 text-xs text-[var(--cf-text-primary)] leading-relaxed focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>

              {/* Alternatives (for alternative-versions / generate-cta) */}
              {preview.alternatives && preview.alternatives.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[var(--cf-text-secondary)]">
                    Alternative Versions (Click to Load into Preview)
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {preview.alternatives.map((alt, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-2.5 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                            {alt.label}
                          </div>
                          <p className="text-xs text-[var(--cf-text-primary)] whitespace-pre-wrap">
                            {alt.text}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditablePreviewText(alt.text)}
                          className="shrink-0 px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-[11px] font-medium text-[var(--cf-text-primary)] transition"
                        >
                          Select
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Generated Structured Sections (Notes/Outline -> Script) */}
              {preview.generatedSections && preview.generatedSections.length > 0 && (
                <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-violet-700 dark:text-violet-200">
                      Generated {preview.generatedSections.length} Structured Script Sections
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const now = Date.now();
                        const mapped: ScriptSection[] = preview.generatedSections!.map(
                          (s, idx) => ({
                            id: `sec-ref-${now}-${idx + 1}`,
                            type: (s.type as ScriptSectionType) || 'main-content',
                            title: s.title,
                            order: idx + 1,
                            content: s.content,
                            dialogue: s.dialogue,
                            onScreenText: s.onScreenText,
                            visualDirections: s.visualDirections,
                            cameraNotes: s.cameraNotes,
                            audioNotes: s.audioNotes,
                            transition: s.transition,
                            estimatedSec: s.estimatedSec,
                          })
                        );
                        onApplyGeneratedSections(mapped, preview.actionLabel);
                        setPreview(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition"
                    >
                      Replace Script Sections (Auto-Backup)
                    </button>
                  </div>
                </div>
              )}

              {/* Generated Scenes (Paragraphs -> Scene Directions) */}
              {preview.generatedScenes && preview.generatedScenes.length > 0 && (
                <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-800 dark:text-cyan-200">
                      Generated {preview.generatedScenes.length} Production Scenes
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const now = Date.now();
                        const mapped: VideoScene[] = preview.generatedScenes!.map(
                          (sc, idx) => ({
                            id: `scene-ref-${now}-${idx + 1}`,
                            order: idx + 1,
                            title: sc.title,
                            description: sc.description || '',
                            narration: sc.narration,
                            dialogue: sc.dialogue || '',
                            visualDescription: sc.visualDescription,
                            cameraInstructions: sc.cameraInstructions || '',
                            shotType: (sc.shotType as VideoScene['shotType']) || 'Medium',
                            captionText: sc.captionText,
                            audioNotes: sc.audioNotes || '',
                            transition: sc.transition || 'Cut',
                            durationSec: sc.durationSec,
                            productionStatus: 'drafted',
                            notes: sc.notes || '',
                          })
                        );
                        onApplyGeneratedScenes(mapped, preview.actionLabel);
                        setPreview(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[var(--cf-primary)] hover:opacity-95 text-white text-xs font-bold transition"
                    >
                      Load into Scene Builder (Auto-Backup)
                    </button>
                  </div>
                </div>
              )}

              {/* Diff Preview */}
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
                  Change Comparison Diff
                </div>
                <div className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-2.5 max-h-44 overflow-y-auto font-mono text-[11px] space-y-0.5">
                  {diffLines.map((line, i) => (
                    <div
                      key={i}
                      className={
                        line.kind === 'added'
                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 px-1.5 rounded'
                          : line.kind === 'removed'
                            ? 'bg-rose-500/15 text-rose-800 dark:text-rose-200 px-1.5 rounded line-through opacity-85'
                            : 'text-[var(--cf-text-muted)] px-1.5'
                      }
                    >
                      {line.kind === 'added' ? '+ ' : line.kind === 'removed' ? '- ' : '  '}
                      {line.text || ' '}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-secondary)] transition"
                >
                  Discard Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyRefinedText({
                      scope: scope === 'section' ? 'section' : 'full',
                      sectionId: scope === 'section' ? activeSection?.id : undefined,
                      refinedText: editablePreviewText,
                      actionLabel: preview.actionLabel,
                      suggestedCta: preview.suggestedCta,
                    });
                    setPreview(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm"
                >
                  Apply to {scope === 'section' ? `"${activeSection?.title}"` : 'Script'} (Auto-Backup)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
