import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  Bookmark,
  Copy,
  Flame,
  Info,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ContentPlatform,
  HookStyleId,
  SavedHook,
  StudioScript,
} from '../../types/creatorflow';
import type {
  AiHookCandidate,
  AiHookLabMode,
  AiModelId,
  AiProjectContextPayload,
} from '../../types/ai';
import { runAiHookLab } from '../../services/aiClientService';
import { HOOK_STYLES } from '../../utils/scriptStudioUtils';

interface HookLabPanelProps {
  script: StudioScript;
  savedHooks: SavedHook[];
  preferredModel: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onInsertHookIntoScript: (hookText: string) => void;
  onSaveFavoriteHook: (hook: SavedHook) => void;
  onDeleteFavoriteHook: (hookId: string) => void;
  onNotify: (title: string, message: string, tone?: 'info' | 'success' | 'warning') => void;
}

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

const MODES: Array<{ id: AiHookLabMode; label: string }> = [
  { id: 'generate', label: 'Generate Fresh Hooks' },
  { id: 'variations', label: 'Variations of Current Hook' },
  { id: 'rewrite', label: 'Rewrite Stronger' },
  { id: 'change-tone', label: 'Change Tone' },
  { id: 'shorten', label: 'Shorten (<3s)' },
  { id: 'expand', label: 'Expand with Context' },
  { id: 'adapt-platform', label: 'Adapt Platform' },
];

export const HookLabPanel: React.FC<HookLabPanelProps> = ({
  script,
  savedHooks,
  preferredModel,
  projectContext,
  onInsertHookIntoScript,
  onSaveFavoriteHook,
  onDeleteFavoriteHook,
  onNotify,
}) => {
  const currentHookSection = script.sections.find(
    (s) => s.type === 'hook' || s.type === 'opening'
  );

  const [mode, setMode] = useState<AiHookLabMode>('generate');
  const [topic, setTopic] = useState(script.title);
  const [existingHook, setExistingHook] = useState(currentHookSection?.content || '');
  const [selectedStyles, setSelectedStyles] = useState<HookStyleId[]>([
    'curiosity',
    'problem-focused',
    'story',
  ]);
  const [targetPlatform, setTargetPlatform] = useState<ContentPlatform>(script.platform);
  const [tone, setTone] = useState(script.tone || 'Direct, clear, natural');
  const [count, setCount] = useState(5);
  const [extraInstruction, setExtraInstruction] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<AiHookCandidate[]>([]);
  const [disclaimer, setDisclaimer] = useState(
    'AI-crafted opening hook suggestions for editorial exploration. Hook Lab does not guarantee viral performance, views, or algorithmic reach.'
  );

  const toggleStyle = (styleId: HookStyleId) => {
    setSelectedStyles((prev) =>
      prev.includes(styleId)
        ? prev.length > 1
          ? prev.filter((s) => s !== styleId)
          : prev
        : [...prev, styleId]
    );
  };

  const handleRunHookLab = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await runAiHookLab({
        mode,
        topic: topic.trim() || script.title,
        existingHook: existingHook.trim() || undefined,
        styles: selectedStyles,
        platform: script.platform,
        targetPlatform: mode === 'adapt-platform' ? targetPlatform : undefined,
        targetAudience: script.targetAudience || undefined,
        tone: tone.trim() || undefined,
        language: script.language,
        count,
        extraInstruction: extraInstruction.trim() || undefined,
        projectContext,
        model: preferredModel,
      });
      setResults(res.hooks);
      setDisclaimer(res.disclaimer);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Hook Lab request failed. Please retry.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCandidate = (candidate: AiHookCandidate) => {
    const validStyle = HOOK_STYLES.some((s) => s.id === candidate.style)
      ? (candidate.style as HookStyleId)
      : selectedStyles[0] || 'curiosity';

    onSaveFavoriteHook({
      id: `hook-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      text: candidate.text,
      style: validStyle,
      platform: mode === 'adapt-platform' ? targetPlatform : script.platform,
      tone,
      rationale: candidate.rationale,
      scriptId: script.id,
      isFavorite: true,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    onNotify('Hook Saved', 'Added to your Favorite Hooks library.', 'success');
  };

  return (
    <div className="space-y-4 min-w-0">
      {/* Honesty Notice */}
      <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-100">
        <Info className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
        <span>{disclaimer}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Controls */}
        <div className="lg:col-span-2 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--cf-text-primary)] flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              AI-Powered Hook Lab
            </h2>
            <span className="text-[11px] text-[var(--cf-text-muted)]">
              11 editorial hook styles · {script.language}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                  mode === m.id
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-800 dark:text-amber-100 font-semibold'
                    : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Topic / Premise</label>
              <input
                type="text"
                dir={script.language === 'Arabic' ? 'rtl' : 'ltr'}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Tone & Variations Count
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="flex-1 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
                />
                <select
                  aria-label="Number of hooks"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                >
                  {[3, 5, 7].map((n) => (
                    <option key={n} value={n}>
                      {n} hooks
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {mode !== 'generate' && (
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Current Hook to Transform
              </label>
              <textarea
                rows={2}
                dir={script.language === 'Arabic' ? 'rtl' : 'ltr'}
                value={existingHook}
                onChange={(e) => setExistingHook(e.target.value)}
                placeholder="Paste or edit the hook you want to rewrite, shorten, expand, or adapt..."
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>
          )}

          {mode === 'adapt-platform' && (
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Adapt For Target Platform
              </label>
              <select
                value={targetPlatform}
                onChange={(e) => setTargetPlatform(e.target.value as ContentPlatform)}
                className="w-full sm:w-56 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)]"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1.5">
              Hook Styles ({selectedStyles.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {HOOK_STYLES.map((st) => {
                const active = selectedStyles.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleStyle(st.id)}
                    title={st.description}
                    className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                      active
                        ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary)]/40 text-[var(--cf-primary)] font-semibold'
                        : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder="Optional direction (e.g., avoid clickbait, speak directly to beginners)..."
              className="flex-1 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
            />
            <button
              type="button"
              onClick={handleRunHookLab}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold disabled:opacity-60 shrink-0 shadow-sm cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Crafting Hooks...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Run Hook Lab
                </>
              )}
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Generated Hook Candidates */}
          {results.length > 0 && (
            <div className="space-y-2.5 pt-2.5 border-t border-[var(--cf-border-subtle)]">
              <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                Generated Hook Candidates ({results.length})
              </div>
              {results.map((item, idx) => (
                <div
                  key={`${item.style}-${idx}`}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-200 border border-amber-500/25">
                      {item.style}
                    </span>
                    {item.estimatedSec && (
                      <span className="text-[11px] text-[var(--cf-text-muted)]">~{item.estimatedSec}s</span>
                    )}
                  </div>
                  <p
                    dir={script.language === 'Arabic' ? 'rtl' : 'ltr'}
                    className="text-sm font-medium text-[var(--cf-text-primary)] leading-relaxed"
                  >
                    {item.text}
                  </p>
                  <p className="text-[11px] text-[var(--cf-text-muted)]">{item.rationale}</p>
                  {item.deliveryTip && (
                    <p className="text-[11px] text-[var(--cf-primary)] font-medium">
                      Delivery tip: {item.deliveryTip}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onInsertHookIntoScript(item.text)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5" />
                      Insert into Script Hook
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveCandidate(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-secondary)] cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Save Favorite
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExistingHook(item.text);
                        setMode('variations');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-secondary)] cursor-pointer"
                    >
                      Make Variations
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(item.text);
                          onNotify('Copied', 'Hook copied to clipboard.', 'success');
                        } catch {
                          // ignore
                        }
                      }}
                      className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                      title="Copy hook"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Saved Favorite Hooks */}
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 h-fit shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
              <Bookmark className="w-4 h-4 text-[var(--cf-primary)]" />
              Saved Favorite Hooks
            </h3>
            <span className="text-[11px] font-semibold text-[var(--cf-text-muted)]">{savedHooks.length}</span>
          </div>

          {savedHooks.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)] py-4 text-center">
              Save standout hooks from Hook Lab to reuse across scripts.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pe-1">
              {savedHooks.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="uppercase font-semibold text-amber-700 dark:text-amber-300">
                      {h.style} · {h.platform}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteFavoriteHook(h.id)}
                      className="text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 cursor-pointer"
                      aria-label="Delete saved hook"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--cf-text-primary)] leading-relaxed">{h.text}</p>
                  <button
                    type="button"
                    onClick={() => onInsertHookIntoScript(h.text)}
                    className="w-full py-1.5 rounded-lg bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-white border border-[var(--cf-primary)]/30 text-[11px] font-semibold text-[var(--cf-primary)] transition cursor-pointer"
                  >
                    Insert into Script Hook
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
