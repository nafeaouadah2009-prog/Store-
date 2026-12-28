import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Sparkles,
  StopCircle,
} from 'lucide-react';
import type {
  ContentLanguage,
  PlannerPlatformId,
  PlannerSchedulingPreferences,
} from '../../types/creatorflow';
import type {
  AiBestTimeResponse,
  AiModelId,
  AiProviderStatus,
  AiUsageRecord,
} from '../../types/ai';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import {
  COMMON_TIMEZONES,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
} from '../../utils/plannerUtils';
import { AiClientError, fetchAiBestTimes } from '../../services/aiClientService';

interface BestTimeAssistantModalProps {
  isOpen: boolean;
  preferences: PlannerSchedulingPreferences;
  providerStatus: AiProviderStatus | null;
  preferredModel: AiModelId;
  defaultLanguage: ContentLanguage;
  defaultNiche: string;
  onClose: () => void;
  onSavePreferences: (next: PlannerSchedulingPreferences) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
}

export const BestTimeAssistantModal: React.FC<BestTimeAssistantModalProps> = ({
  isOpen,
  preferences,
  providerStatus,
  preferredModel,
  defaultLanguage,
  defaultNiche,
  onClose,
  onSavePreferences,
  onRecordAiUsage,
}) => {
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlannerPlatformId[]>([
    'YouTube',
    'Instagram Reels',
    'TikTok',
    'LinkedIn',
  ]);
  const [timezone, setTimezone] = useState(preferences.timezone);
  const [niche, setNiche] = useState(defaultNiche || 'Digital creators & tech education');
  const [targetAudience, setTargetAudience] = useState('Working creators & founders');
  const [goals, setGoals] = useState('Consistent discovery and steady repeat viewership');
  const [manualOverrides, setManualOverrides] = useState<Record<string, string>>(
    preferences.preferredTimeWindows || {}
  );

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AiBestTimeResponse | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const togglePlatform = (pid: PlannerPlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(pid) ? (prev.length > 1 ? prev.filter((p) => p !== pid) : prev) : [...prev, pid]
    );
  };

  const handleFetch = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    setErrorMsg(null);
    setSavedNotice(null);

    try {
      const res = await fetchAiBestTimes(
        {
          platforms: selectedPlatforms.map((p) => PLANNER_PLATFORM_CATALOG[p].label),
          timezone,
          niche: niche.trim(),
          targetAudience: targetAudience.trim(),
          goals: goals.trim(),
          language: defaultLanguage,
          model: preferredModel,
        },
        controller.signal
      );

      setResult(res);
      const nextOverrides = { ...manualOverrides };
      for (const rec of res.recommendations) {
        nextOverrides[rec.platform] = rec.suggestedTime24h;
      }
      setManualOverrides(nextOverrides);

      onRecordAiUsage({
        id: `usage-bt-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        model: res.model,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setErrorMsg('Best-time lookup cancelled.');
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to generate best-time suggestions.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyToPreferences = () => {
    const mergedDays = result
      ? Array.from(
          new Set(
            result.recommendations.flatMap((r) => r.recommendedDays.slice(0, 2))
          )
        ).slice(0, 5)
      : preferences.preferredDays;

    onSavePreferences({
      ...preferences,
      timezone,
      preferredDays: mergedDays.length > 0 ? mergedDays : preferences.preferredDays,
      preferredTimeWindows: {
        ...preferences.preferredTimeWindows,
        ...manualOverrides,
      },
    });
    setSavedNotice('Saved timezone and platform time overrides to workspace scheduling preferences.');
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title="Best-Time Planning Assistant"
      subtitle="Explore platform-specific publishing windows by audience timezone and customize your preferred slots."
      onClose={() => {
        abortRef.current?.abort();
        onClose();
      }}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Mandatory Honesty Banner */}
        <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--cf-warning-text)]">
          <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-semibold">
              AI-Generated General Scheduling Guidance (No Live Social Analytics Connected)
            </div>
            <p className="opacity-90 mt-0.5 leading-relaxed">
              Recommendations below are AI-generated general platform patterns tailored to your
              audience timezone—not private metrics from connected social accounts. You can manually
              override any time window below.
            </p>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-3">
          <div>
            <div className={STUDIO_TOKENS.labelField}>Select Platforms</div>
            <div className="flex flex-wrap gap-1.5">
              {PLANNER_PLATFORM_LIST.filter((p) => p !== 'Custom').map((pid) => {
                const active = selectedPlatforms.includes(pid);
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => togglePlatform(pid)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    {PLANNER_PLATFORM_CATALOG[pid].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="bt-tz" className={STUDIO_TOKENS.labelField}>
                Audience Timezone
              </label>
              <select
                id="bt-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className={`w-full ${STUDIO_TOKENS.selectField}`}
              >
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bt-niche" className={STUDIO_TOKENS.labelField}>
                Niche / Audience Context
              </label>
              <input
                id="bt-niche"
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="bt-aud" className={STUDIO_TOKENS.labelField}>
                Audience Routine
              </label>
              <input
                id="bt-aud"
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Students, B2B professionals, Evening hobbyists"
                className={STUDIO_TOKENS.inputField}
              />
            </div>
            <div>
              <label htmlFor="bt-goal" className={STUDIO_TOKENS.labelField}>
                Publishing Goal
              </label>
              <input
                id="bt-goal"
                type="text"
                value={goals}
                onChange={(e) => setGoals(e.target.value)}
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--cf-text-muted)]">
            {providerStatus?.configured
              ? `Live Gemini AI (${preferredModel})`
              : 'Configure GEMINI_API_KEY on server for AI suggestions'}
          </span>
          <div className="flex items-center gap-2">
            {isLoading && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--cf-danger-text)]"
              >
                <StopCircle className="h-3.5 w-3.5" />
                <span>Stop</span>
              </button>
            )}
            <button
              type="button"
              disabled={isLoading}
              onClick={handleFetch}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Analyzing Time Windows…</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Get Best-Time Suggestions</span>
                </>
              )}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger-text)]">
            {errorMsg}
          </div>
        )}

        {savedNotice && (
          <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-3 text-xs text-[var(--cf-success-text)] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        {/* AI Recommendations + Manual Override Controls */}
        {result && (
          <div className="space-y-3 pt-2 border-t border-[var(--cf-border-subtle)]">
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 text-xs space-y-1">
              <div className="font-semibold text-[var(--cf-text-primary)]">
                General Guidance Summary ({result.timezone})
              </div>
              <p className="text-[var(--cf-text-secondary)] leading-relaxed">{result.summary}</p>
              <p className="text-[11px] text-[var(--cf-warning-text)] pt-1">{result.disclaimer}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pe-1">
              {result.recommendations.map((rec) => (
                <div
                  key={rec.platform}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                      {rec.platform}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--cf-accent-text)]">
                      {rec.primaryTimeRange}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {rec.recommendedDays.map((d) => (
                      <span
                        key={d}
                        className="rounded-md bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] px-2 py-0.5 text-[10px] font-medium text-[var(--cf-primary-text)]"
                      >
                        {d}
                      </span>
                    ))}
                    {rec.secondaryTimeRange && (
                      <span className="rounded-md bg-[var(--cf-bg-surface)] px-2 py-0.5 text-[10px] text-[var(--cf-text-secondary)] font-mono">
                        Alt: {rec.secondaryTimeRange}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-[var(--cf-text-secondary)] leading-relaxed">
                    {rec.rationale}
                  </p>
                  <p className="text-[11px] text-[var(--cf-text-muted)]">
                    Cadence: {rec.cadenceTip}
                  </p>

                  {/* Manual Override */}
                  <div className="pt-2 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-2">
                    <label
                      htmlFor={`override-${rec.platform}`}
                      className="text-[11px] text-[var(--cf-text-muted)]"
                    >
                      Manual override time:
                    </label>
                    <input
                      id={`override-${rec.platform}`}
                      type="time"
                      value={manualOverrides[rec.platform] || rec.suggestedTime24h}
                      onChange={(e) =>
                        setManualOverrides((prev) => ({
                          ...prev,
                          [rec.platform]: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2 py-1 font-mono text-[11px] text-[var(--cf-text-primary)]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[var(--cf-border-subtle)]">
          <button type="button" onClick={onClose} className={STUDIO_TOKENS.btnSecondary}>
            Close
          </button>
          <button
            type="button"
            onClick={handleApplyToPreferences}
            className={STUDIO_TOKENS.btnPrimary}
          >
            Save Timezone & Preferred Slots
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
