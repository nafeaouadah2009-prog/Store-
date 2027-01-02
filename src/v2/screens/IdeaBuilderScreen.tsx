import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  Loader2,
  MonitorPlay,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { useToast } from '../../components/ui/ToastProvider';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { TeleprompterOverlay } from '../components/TeleprompterOverlay';
import { getV2Copy } from '../i18n';
import {
  analyzeHookWithDoctor,
  generateHooksForIdea,
  generateReadyKitForIdea,
  generateScriptForIdea,
} from '../services/builderAiService';
import type {
  HookDoctorResult,
  HookStyle,
  ScriptRewriteMode,
  SparkIdea,
  SparkShot,
  V2CreatorProfile,
} from '../types';

interface IdeaBuilderScreenProps {
  idea: SparkIdea;
  profile: V2CreatorProfile;
  onBack: () => void;
  onUpdateIdea: (id: string, patch: Partial<SparkIdea>) => void;
  onCompleteIdea: (id: string, status: 'ready' | 'posted') => void;
  onDeleteIdea: (id: string) => void;
  onOpenCopilot: (idea: SparkIdea) => void;
}

function estimateSpeakingSeconds(hook: string, body: string, cta: string): number {
  const combined = `${hook} ${body} ${cta}`.trim();
  if (!combined) return 0;
  const wordCount = combined.split(/\s+/).filter(Boolean).length;
  // Natural short-form Arabic & English spoken pacing (~2.15 words/sec)
  return Math.max(5, Math.round(wordCount / 2.15));
}

export const IdeaBuilderScreen: React.FC<IdeaBuilderScreenProps> = ({
  idea,
  profile,
  onBack,
  onUpdateIdea,
  onCompleteIdea,
  onDeleteIdea,
  onOpenCopilot,
}) => {
  const copy = getV2Copy(profile.language);
  const { notify } = useToast();

  const [activeStep, setActiveStep] = useState<1 | 2 | 3>(idea.builderStep ?? 1);
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);

  const [aiLoadingKey, setAiLoadingKey] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hookDoctorResult, setHookDoctorResult] = useState<HookDoctorResult | null>(null);
  const [savePulse, setSavePulse] = useState<'saved' | 'saving'>('saved');
  const [newHashtag, setNewHashtag] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveStep(idea.builderStep ?? 1);
    setAiError(null);
    setHookDoctorResult(null);
    setConfirmDelete(false);
  }, [idea.id]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const commitPatch = useCallback(
    (patch: Partial<SparkIdea>) => {
      setSavePulse('saving');
      onUpdateIdea(idea.id, patch);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(() => {
        setSavePulse('saved');
      }, 320);
    },
    [idea.id, onUpdateIdea]
  );

  const handleStepChange = useCallback(
    (nextStep: 1 | 2 | 3) => {
      setActiveStep(nextStep);
      setAiError(null);
      commitPatch({ builderStep: nextStep });
    },
    [commitPatch]
  );

  const activeHook = idea.selectedHook ?? idea.hookPreview ?? '';
  const scriptBody = idea.scriptBody ?? '';
  const scriptCta = idea.scriptCta ?? '';
  const hookOptions = idea.hookOptions ?? [];
  const shots = idea.shots ?? [];
  const caption = idea.caption ?? '';
  const hashtags = idea.hashtags ?? [];

  const estimatedSpeakSec = useMemo(
    () => estimateSpeakingSeconds(activeHook, scriptBody, scriptCta),
    [activeHook, scriptBody, scriptCta]
  );

  const handleRunHookAi = async (style: HookStyle) => {
    if (aiLoadingKey) return;
    setAiError(null);
    setAiLoadingKey(`hook-${style}`);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const nextHooks = await generateHooksForIdea(idea, profile, style, controller.signal);
      commitPatch({ hookOptions: nextHooks });
    } catch (err) {
      if (controller.signal.aborted) return;
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : copy.copilot.errorFallback
      );
    } finally {
      setAiLoadingKey(null);
    }
  };

  const handleRunHookDoctor = async () => {
    if (aiLoadingKey) return;
    setAiError(null);
    setAiLoadingKey('hook-doctor');
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await analyzeHookWithDoctor(
        activeHook,
        idea,
        profile,
        controller.signal
      );
      setHookDoctorResult(result);
    } catch (err) {
      if (controller.signal.aborted) return;
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : copy.copilot.errorFallback
      );
    } finally {
      setAiLoadingKey(null);
    }
  };

  const handleRunScriptAi = async (mode: ScriptRewriteMode) => {
    if (aiLoadingKey) return;
    setAiError(null);
    setAiLoadingKey(`script-${mode}`);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await generateScriptForIdea(idea, profile, mode, controller.signal);
      commitPatch({
        selectedHook: result.hook || activeHook,
        hookPreview: result.hook || activeHook,
        scriptBody: result.body,
        scriptCta: result.cta,
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : copy.copilot.errorFallback
      );
    } finally {
      setAiLoadingKey(null);
    }
  };

  const handleRunReadyKitAi = async () => {
    if (aiLoadingKey) return;
    setAiError(null);
    setAiLoadingKey('ready-kit');
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const kit = await generateReadyKitForIdea(idea, profile, controller.signal);
      const nextShots: SparkShot[] = kit.shots.map((text, idx) => ({
        id: `shot-${Date.now().toString(36)}-${idx}`,
        text,
        done: false,
      }));
      commitPatch({
        shots: nextShots.length > 0 ? nextShots : shots,
        caption: kit.caption || caption,
        hashtags: kit.hashtags.length > 0 ? kit.hashtags : hashtags,
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : copy.copilot.errorFallback
      );
    } finally {
      setAiLoadingKey(null);
    }
  };

  const handleToggleShotDone = (shotId: string) => {
    const next = shots.map((s) => (s.id === shotId ? { ...s, done: !s.done } : s));
    commitPatch({ shots: next });
  };

  const handleUpdateShotText = (shotId: string, text: string) => {
    const next = shots.map((s) => (s.id === shotId ? { ...s, text } : s));
    commitPatch({ shots: next });
  };

  const handleAddShot = () => {
    const next: SparkShot[] = [
      ...shots,
      { id: `shot-${Date.now().toString(36)}`, text: '', done: false },
    ];
    commitPatch({ shots: next });
  };

  const handleRemoveShot = (shotId: string) => {
    commitPatch({ shots: shots.filter((s) => s.id !== shotId) });
  };

  const handleAddHashtag = () => {
    const clean = newHashtag.trim().replace(/\s+/g, '');
    if (!clean) return;
    const formatted = clean.startsWith('#') ? clean : `#${clean}`;
    if (!hashtags.some((h) => h.toLowerCase() === formatted.toLowerCase())) {
      commitPatch({ hashtags: [...hashtags, formatted] });
    }
    setNewHashtag('');
  };

  const handleRemoveHashtag = (tag: string) => {
    commitPatch({ hashtags: hashtags.filter((h) => h !== tag) });
  };

  const handleCopyCaptionAndTags = async () => {
    const combined = [caption.trim(), hashtags.join(' ').trim()]
      .filter(Boolean)
      .join('\n\n');
    if (!combined) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(combined);
      }
      notify({ title: copy.builder.copiedCaptionToast, tone: 'success' });
    } catch {
      notify({ title: copy.builder.copiedCaptionToast, tone: 'info' });
    }
  };

  const isSuccessStage = idea.status === 'ready' || idea.status === 'posted';

  const steps: Array<{ num: 1 | 2 | 3; label: string }> = [
    { num: 1, label: copy.builder.step1Label },
    { num: 2, label: copy.builder.step2Label },
    { num: 3, label: copy.builder.step3Label },
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Clean Builder Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={copy.builder.backLabel}
          className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#F5F6FA] hover:border-[#FF5A36] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={idea.title}
            onChange={(e) => commitPatch({ title: e.target.value })}
            placeholder={copy.builder.untitledPlaceholder}
            aria-label={copy.builder.untitledPlaceholder}
            className="w-full min-h-[44px] rounded-2xl bg-transparent border border-transparent hover:border-[rgba(255,255,255,0.08)] focus:bg-[#161821] focus:border-[#FF5A36] px-2.5 text-sm sm:text-base font-bold text-[#F5F6FA] placeholder:text-[#8E92A4] focus:outline-none truncate"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`hidden sm:inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold ${
              isSuccessStage
                ? 'bg-[rgba(34,197,94,0.14)] text-[#4ADE80]'
                : 'bg-[rgba(255,90,54,0.12)] text-[#FF8367]'
            }`}
          >
            {copy.statuses[idea.status]}
          </span>

          <AiAssistButton language={profile.language} onClick={() => onOpenCopilot(idea)} />
        </div>
      </header>

      {/* 3-Step Pill Stepper + Subtle Auto-Save */}
      <div className="flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label={copy.builder.step1Label}
          className="flex-1 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-1"
        >
          {steps.map((s) => {
            const active = activeStep === s.num;
            return (
              <button
                key={s.num}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleStepChange(s.num)}
                className={`min-h-[38px] px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#FF5A36] text-[#FFFFFF] shadow-sm'
                    : 'text-[#8E92A4] hover:text-[#F5F6FA]'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] font-medium text-[#8E92A4] inline-flex items-center gap-1 shrink-0">
          <Check
            className={`h-3 w-3 ${savePulse === 'saved' ? 'text-[#22C55E]' : 'text-[#8E92A4]'}`}
            strokeWidth={2.2}
            aria-hidden="true"
          />
          <span>
            {savePulse === 'saving'
              ? copy.builder.savingIndicator
              : copy.builder.savedIndicator}
          </span>
        </span>
      </div>

      {/* Honest Non-Blocking AI Error Banner */}
      {aiError && (
        <div
          role="alert"
          className="rounded-2xl border border-[rgba(239,68,68,0.34)] bg-[rgba(239,68,68,0.12)] px-4 py-3 text-xs text-[#FCA5A5] flex items-start justify-between gap-2.5"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.85} aria-hidden="true" />
            <span className="leading-relaxed">{aiError}</span>
          </div>
          <button
            type="button"
            onClick={() => setAiError(null)}
            aria-label={copy.copilot.close}
            className="text-[#FCA5A5] hover:text-[#FFFFFF] p-1 cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ==================== STEP 1: HOOK ==================== */}
      {activeStep === 1 && (
        <section className="space-y-4">
          <div className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="builder-hook-input"
                className="text-xs font-bold text-[#FF8367]"
              >
                {copy.builder.hookSectionLabel}
              </label>
              {idea.angle && (
                <span className="text-[11px] text-[#8E92A4] truncate max-w-[50%]">
                  {idea.angle}
                </span>
              )}
            </div>

            <textarea
              id="builder-hook-input"
              rows={3}
              value={activeHook}
              onChange={(e) =>
                commitPatch({
                  selectedHook: e.target.value,
                  hookPreview: e.target.value,
                })
              }
              placeholder={copy.builder.hookPlaceholder}
              className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] p-3.5 text-sm sm:text-base font-medium text-[#F5F6FA] placeholder:text-[#8E92A4] leading-relaxed focus:border-[#FF5A36] focus:outline-none"
            />

            {/* Inline AI Hook Quick Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(
                [
                  { style: 'default', label: copy.builder.aiSuggest3Hooks },
                  { style: 'bolder', label: copy.builder.aiHookBolder },
                  { style: 'shorter', label: copy.builder.aiHookShorter },
                  { style: 'curiosity', label: copy.builder.aiHookCuriosity },
                ] as const
              ).map((chip) => {
                const isBusy = aiLoadingKey === `hook-${chip.style}`;
                return (
                  <button
                    key={chip.style}
                    type="button"
                    disabled={Boolean(aiLoadingKey)}
                    onClick={() => void handleRunHookAi(chip.style)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55 ${
                      chip.style === 'default'
                        ? 'bg-[rgba(255,90,54,0.14)] border-[rgba(255,90,54,0.34)] text-[#FF8367] hover:border-[#FF5A36]'
                        : 'bg-[#101219] border-[rgba(255,255,255,0.08)] text-[#C6C9D8] hover:text-[#F5F6FA] hover:border-[rgba(255,255,255,0.2)]'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF5A36]" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.8} aria-hidden="true" />
                    )}
                    <span>{chip.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                disabled={Boolean(aiLoadingKey)}
                onClick={() => void handleRunHookDoctor()}
                className="min-h-[38px] px-3 rounded-xl border bg-[rgba(34,197,94,0.12)] border-[rgba(34,197,94,0.34)] text-[#4ADE80] hover:border-[#22C55E] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55"
              >
                {aiLoadingKey === 'hook-doctor' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4ADE80]" aria-hidden="true" />
                ) : (
                  <Activity className="h-3.5 w-3.5 text-[#4ADE80]" strokeWidth={1.9} aria-hidden="true" />
                )}
                <span>{copy.builder.hookDoctorBtn}</span>
              </button>
            </div>
          </div>

          {/* Hook Doctor Score & Diagnostic Card */}
          {hookDoctorResult && (() => {
            const score = hookDoctorResult.score;
            const scoreTone =
              score >= 80
                ? {
                    badge: 'bg-[rgba(34,197,94,0.16)] border-[#22C55E] text-[#4ADE80]',
                    bar: 'bg-[#22C55E]',
                  }
                : score >= 60
                ? {
                    badge: 'bg-[rgba(255,90,54,0.16)] border-[#FF5A36] text-[#FF8367]',
                    bar: 'bg-[#FF5A36]',
                  }
                : {
                    badge: 'bg-[rgba(239,68,68,0.16)] border-[#EF4444] text-[#FCA5A5]',
                    bar: 'bg-[#EF4444]',
                  };

            const metricItems = [
              { label: copy.builder.metricCuriosity, value: hookDoctorResult.metrics.curiosity },
              { label: copy.builder.metricClarity, value: hookDoctorResult.metrics.clarity },
              { label: copy.builder.metricPacing, value: hookDoctorResult.metrics.pacing },
            ];

            return (
              <div className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.09)] p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#4ADE80]" strokeWidth={2} aria-hidden="true" />
                    <h3 className="text-xs font-bold text-[#F5F6FA]">
                      {copy.builder.hookDoctorTitle}
                    </h3>
                  </div>
                  <span
                    className={`rounded-xl border px-2.5 py-1 text-xs font-extrabold tabular-nums ${scoreTone.badge}`}
                  >
                    {score}/100
                  </span>
                </div>

                {/* 3 Mini Metric Bars */}
                <div className="grid grid-cols-3 gap-2.5">
                  {metricItems.map((m) => (
                    <div key={m.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-medium text-[#8E92A4] tabular-nums">
                        <span>{m.label}</span>
                        <span className="text-[#F5F6FA]">{m.value}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#101219] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${scoreTone.bar}`}
                          style={{ width: `${m.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-[#C6C9D8] leading-relaxed">
                  {hookDoctorResult.diagnosis}
                </p>

                <div className="rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3.5 space-y-2.5">
                  <p className="text-sm font-medium text-[#F5F6FA] leading-relaxed">
                    {hookDoctorResult.strongerRewrite}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      commitPatch({
                        selectedHook: hookDoctorResult.strongerRewrite,
                        hookPreview: hookDoctorResult.strongerRewrite,
                      });
                      notify({ title: copy.builder.hookAppliedToast, tone: 'success' });
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl cf-coral-cta text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                    <span>{copy.builder.applyStrongerHook}</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Selectable AI Hook Cards */}
          {hookOptions.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#8E92A4] px-1">
                {copy.builder.hookSuggestionsTitle}
              </p>
              <div className="space-y-2">
                {hookOptions.map((option, idx) => {
                  const selected =
                    activeHook.trim().toLowerCase() === option.trim().toLowerCase();
                  return (
                    <button
                      key={`${idx}-${option.slice(0, 20)}`}
                      type="button"
                      onClick={() =>
                        commitPatch({
                          selectedHook: option,
                          hookPreview: option,
                        })
                      }
                      className={`w-full text-start rounded-2xl border p-4 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        selected
                          ? 'bg-[rgba(255,90,54,0.12)] border-[#FF5A36] text-[#F5F6FA]'
                          : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#F5F6FA] hover:border-[rgba(255,255,255,0.2)]'
                      }`}
                    >
                      <span className="text-sm leading-relaxed flex-1">{option}</span>
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full shrink-0 ${
                          selected
                            ? 'bg-[#FF5A36] text-[#FFFFFF]'
                            : 'bg-[#101219] border border-[rgba(255,255,255,0.12)] text-[#8E92A4]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Next CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleStepChange(2)}
              className="w-full min-h-[50px] rounded-2xl cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{copy.builder.nextToScript}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ==================== STEP 2: SCRIPT & TELEPROMPTER ==================== */}
      {activeStep === 2 && (
        <section className="space-y-4">
          {/* Top Action Row: Speaking Time + Teleprompter Launch */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] px-3 min-h-[42px] text-xs font-bold text-[#C6C9D8] tabular-nums">
              <Clock className="h-3.5 w-3.5 text-[#FF8367]" strokeWidth={1.9} aria-hidden="true" />
              <span>{copy.builder.speakingTimeLabel(estimatedSpeakSec)}</span>
            </div>

            <button
              type="button"
              onClick={() => setTeleprompterOpen(true)}
              className="min-h-[44px] px-4 rounded-2xl bg-[#161821] border border-[rgba(255,90,54,0.36)] text-[#F5F6FA] hover:border-[#FF5A36] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <MonitorPlay className="h-4 w-4 text-[#FF5A36]" strokeWidth={2} aria-hidden="true" />
              <span>{copy.builder.teleprompterBtn}</span>
            </button>
          </div>

          {/* Inline AI Script Quick Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { mode: 'draft', label: copy.builder.aiDraftScript },
                { mode: 'shorten30s', label: copy.builder.aiTrim30s },
                { mode: 'punchier', label: copy.builder.aiMakePunchier },
              ] as const
            ).map((chip) => {
              const isBusy = aiLoadingKey === `script-${chip.mode}`;
              return (
                <button
                  key={chip.mode}
                  type="button"
                  disabled={Boolean(aiLoadingKey)}
                  onClick={() => void handleRunScriptAi(chip.mode)}
                  className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55 ${
                    chip.mode === 'draft'
                      ? 'bg-[rgba(255,90,54,0.14)] border-[rgba(255,90,54,0.34)] text-[#FF8367] hover:border-[#FF5A36]'
                      : 'bg-[#161821] border-[rgba(255,255,255,0.08)] text-[#C6C9D8] hover:text-[#F5F6FA]'
                  }`}
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF5A36]" aria-hidden="true" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.85} aria-hidden="true" />
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          {/* Structured 3-Block Script Editor */}
          <div className="space-y-3">
            {/* Block 1: Hook (Synced with Step 1) */}
            <div className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 space-y-2">
              <label
                htmlFor="builder-script-hook"
                className="block text-xs font-bold text-[#FF8367]"
              >
                {copy.builder.scriptHookLabel}
              </label>
              <textarea
                id="builder-script-hook"
                rows={2}
                value={activeHook}
                onChange={(e) =>
                  commitPatch({
                    selectedHook: e.target.value,
                    hookPreview: e.target.value,
                  })
                }
                placeholder={copy.builder.scriptHookPlaceholder}
                className="w-full rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] leading-relaxed focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            {/* Block 2: Core Points / Body */}
            <div className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 space-y-2">
              <label
                htmlFor="builder-script-body"
                className="block text-xs font-bold text-[#C6C9D8]"
              >
                {copy.builder.scriptBodyLabel}
              </label>
              <textarea
                id="builder-script-body"
                rows={6}
                value={scriptBody}
                onChange={(e) => commitPatch({ scriptBody: e.target.value })}
                placeholder={copy.builder.scriptBodyPlaceholder}
                className="w-full rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3 text-sm sm:text-base text-[#F5F6FA] placeholder:text-[#8E92A4] leading-relaxed focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            {/* Block 3: Closing CTA */}
            <div className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 space-y-2">
              <label
                htmlFor="builder-script-cta"
                className="block text-xs font-bold text-[#4ADE80]"
              >
                {copy.builder.scriptCtaLabel}
              </label>
              <textarea
                id="builder-script-cta"
                rows={2}
                value={scriptCta}
                onChange={(e) => commitPatch({ scriptCta: e.target.value })}
                placeholder={copy.builder.scriptCtaPlaceholder}
                className="w-full rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] leading-relaxed focus:border-[#FF5A36] focus:outline-none"
              />
            </div>
          </div>

          {/* Sticky Bottom Navigation */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => handleStepChange(1)}
              className="min-h-[48px] px-4 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.09)] text-xs font-bold text-[#F5F6FA] hover:border-[rgba(255,255,255,0.22)] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={2} aria-hidden="true" />
              <span>{copy.builder.backToHook}</span>
            </button>

            <button
              type="button"
              onClick={() => handleStepChange(3)}
              className="flex-1 min-h-[48px] rounded-2xl cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{copy.builder.nextToReady}</span>
              <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ==================== STEP 3: READY KIT & FINISH ==================== */}
      {activeStep === 3 && (
        <section className="space-y-4">
          {/* One-Tap AI Ready Kit Generator Card */}
          <div className="rounded-3xl bg-[#161821] border border-[rgba(255,90,54,0.3)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-[#F5F6FA]">
                {copy.builder.aiReadyKitBannerTitle}
              </h2>
              <p className="text-xs text-[#8E92A4] leading-relaxed">
                {copy.builder.aiReadyKitBannerSubtitle}
              </p>
            </div>
            <button
              type="button"
              disabled={Boolean(aiLoadingKey)}
              onClick={() => void handleRunReadyKitAi()}
              className="min-h-[44px] px-4 rounded-2xl cf-coral-cta text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-55"
            >
              {aiLoadingKey === 'ready-kit' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              )}
              <span>{copy.builder.aiReadyKitBtn}</span>
            </button>
          </div>

          {/* Interactive Filming Shot Checklist */}
          <div className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[#FF8367]">
                {copy.builder.shotsSectionLabel}
              </h3>
              {shots.length > 0 && (
                <button
                  type="button"
                  onClick={handleAddShot}
                  className="min-h-[36px] px-3 rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#F5F6FA] hover:border-[#FF5A36] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={2.2} aria-hidden="true" />
                  <span>{copy.builder.addShotBtn}</span>
                </button>
              )}
            </div>

            {shots.length === 0 ? (
              <div className="rounded-2xl bg-[#101219] border border-dashed border-[rgba(255,255,255,0.1)] p-4 text-center">
                <button
                  type="button"
                  onClick={handleAddShot}
                  className="text-xs font-semibold text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer"
                >
                  + {copy.builder.addShotBtn}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {shots.map((shot, idx) => (
                  <div
                    key={shot.id}
                    className="flex items-center gap-2 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-2 py-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleShotDone(shot.id)}
                      aria-pressed={shot.done}
                      aria-label={copy.builder.shotPlaceholder(idx + 1)}
                      className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
                    >
                      {shot.done ? (
                        <CheckCircle2
                          className="h-5 w-5 text-[#22C55E]"
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="h-5 w-5 text-[#8E92A4]"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                      )}
                    </button>

                    <input
                      type="text"
                      value={shot.text}
                      onChange={(e) => handleUpdateShotText(shot.id, e.target.value)}
                      placeholder={copy.builder.shotPlaceholder(idx + 1)}
                      className={`flex-1 min-w-0 bg-transparent text-sm focus:outline-none ${
                        shot.done ? 'line-through text-[#8E92A4]' : 'text-[#F5F6FA]'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => handleRemoveShot(shot.id)}
                      aria-label={copy.builder.removeShotLabel}
                      className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#8E92A4] hover:text-[#FCA5A5] cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Caption & Hashtags */}
          <div className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="builder-caption-input"
                className="text-xs font-bold text-[#C6C9D8]"
              >
                {copy.builder.captionSectionLabel}
              </label>

              <button
                type="button"
                disabled={!caption.trim() && hashtags.length === 0}
                onClick={() => void handleCopyCaptionAndTags()}
                className="min-h-[36px] px-3 rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#F5F6FA] hover:border-[#FF5A36] disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.9} aria-hidden="true" />
                <span>{copy.builder.copyCaptionBtn}</span>
              </button>
            </div>

            <textarea
              id="builder-caption-input"
              rows={3}
              value={caption}
              onChange={(e) => commitPatch({ caption: e.target.value })}
              placeholder={copy.builder.captionPlaceholder}
              className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3.5 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] leading-relaxed focus:border-[#FF5A36] focus:outline-none"
            />

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#8E92A4]">
                {copy.builder.hashtagsLabel}
              </p>

              {hashtags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.09)] px-2.5 py-1 text-xs font-medium text-[#C6C9D8]"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveHashtag(tag)}
                        aria-label={tag}
                        className="text-[#8E92A4] hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <X className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddHashtag();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={newHashtag}
                  onChange={(e) => setNewHashtag(e.target.value)}
                  placeholder={copy.builder.hashtagPlaceholder}
                  className="flex-1 min-h-[42px] rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.07)] px-3 text-xs text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newHashtag.trim()}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.09)] text-xs font-semibold text-[#F5F6FA] hover:border-[#FF5A36] disabled:opacity-45 cursor-pointer"
                >
                  {copy.builder.addHashtagBtn}
                </button>
              </form>
            </div>
          </div>

          {/* Finish Flow Controls */}
          <div className="space-y-2.5 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onCompleteIdea(idea.id, 'ready')}
                className="min-h-[50px] rounded-2xl bg-[rgba(34,197,94,0.16)] border border-[#22C55E] text-[#4ADE80] hover:bg-[rgba(34,197,94,0.24)] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                <span>{copy.builder.markReadyBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => onCompleteIdea(idea.id, 'posted')}
                className="min-h-[50px] rounded-2xl cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                <span>{copy.builder.markPostedBtn}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleStepChange(2)}
                className="min-h-[44px] px-4 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.08)] text-xs font-bold text-[#C6C9D8] hover:text-[#F5F6FA] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={2} aria-hidden="true" />
                <span>{copy.builder.backToScript}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!confirmDelete) {
                    setConfirmDelete(true);
                    return;
                  }
                  onDeleteIdea(idea.id);
                }}
                className={`min-h-[44px] px-4 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  confirmDelete
                    ? 'bg-[rgba(239,68,68,0.18)] border-[#EF4444] text-[#FCA5A5]'
                    : 'bg-[#161821] border-[rgba(255,255,255,0.08)] text-[#8E92A4] hover:text-[#FCA5A5]'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} aria-hidden="true" />
                <span>
                  {confirmDelete ? copy.builder.confirmDeleteHint : copy.builder.deleteIdeaBtn}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Teleprompter Fullscreen Overlay */}
      <TeleprompterOverlay
        isOpen={teleprompterOpen}
        onClose={() => setTeleprompterOpen(false)}
        language={profile.language}
        title={idea.title}
        hook={activeHook}
        body={scriptBody}
        cta={scriptCta}
      />
    </div>
  );
};
