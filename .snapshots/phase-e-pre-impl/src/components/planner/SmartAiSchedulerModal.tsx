import React, { useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  StopCircle,
  X,
} from 'lucide-react';
import type {
  ContentFormat,
  ContentLanguage,
  IdeaItem,
  PlannerCampaign,
  PlannerItem,
  PlannerPlatformId,
  PlannerSchedulingPreferences,
  Project,
} from '../../types/creatorflow';
import type {
  AiModelId,
  AiProviderStatus,
  AiScheduledSuggestion,
  AiSmartScheduleResponse,
  AiUsageRecord,
} from '../../types/ai';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import {
  buildPlannerItemFromAiSuggestion,
  COMMON_TIMEZONES,
  CONTENT_FORMAT_LIST,
  getDisplayPlatformLabel,
  getStoredPlannerStatus,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
  WEEKDAY_NAMES_MON_FIRST,
} from '../../utils/plannerUtils';
import { AiClientError, generateAiSmartSchedule } from '../../services/aiClientService';
import { getTodayIsoDate } from '../../utils/projectMetrics';

interface SmartAiSchedulerModalProps {
  isOpen: boolean;
  projects: Project[];
  ideas: IdeaItem[];
  existingPlannerItems: PlannerItem[];
  campaigns: PlannerCampaign[];
  preferences: PlannerSchedulingPreferences;
  providerStatus: AiProviderStatus | null;
  preferredModel: AiModelId;
  defaultLanguage: ContentLanguage;
  defaultNiche: string;
  onClose: () => void;
  onSaveAcceptedItems: (newItems: PlannerItem[]) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
}

interface EditableSuggestion extends AiScheduledSuggestion {
  _localId: string;
  _decision: 'pending' | 'accepted' | 'rejected';
}

export const SmartAiSchedulerModal: React.FC<SmartAiSchedulerModalProps> = ({
  isOpen,
  projects,
  ideas,
  existingPlannerItems,
  campaigns,
  preferences,
  providerStatus,
  preferredModel,
  defaultLanguage,
  defaultNiche,
  onClose,
  onSaveAcceptedItems,
  onRecordAiUsage,
}) => {
  const [niche, setNiche] = useState(defaultNiche || 'Creator operations & digital media');
  const [targetAudience, setTargetAudience] = useState(
    'Independent creators, solo founders, and digital builders'
  );
  const [selectedPlatforms, setSelectedPlatforms] = useState<PlannerPlatformId[]>([
    'YouTube',
    'LinkedIn',
    'TikTok',
  ]);
  const [postsPerWeek, setPostsPerWeek] = useState(3);
  const [weeksCount, setWeeksCount] = useState(2);
  const [startDate, setStartDate] = useState(getTodayIsoDate());
  const [timezone, setTimezone] = useState(preferences.timezone);
  const [goals, setGoals] = useState(
    'Consistent multi-platform publishing with realistic solo creator workload and smart repurposing'
  );
  const [preferredDays, setPreferredDays] = useState<string[]>(
    preferences.preferredDays || ['Mon', 'Wed', 'Fri']
  );
  const [preferredTimeRange, setPreferredTimeRange] = useState('09:00–19:00');
  const [selectedFormats, setSelectedFormats] = useState<ContentFormat[]>([
    'Long-form Video',
    'Short-form Vertical',
    'Carousel / Thread',
  ]);
  const [campaignId, setCampaignId] = useState('');
  const [campaignPriority, setCampaignPriority] = useState('Balanced flagship + short-form support');
  const [creatorAvailability, setCreatorAvailability] = useState(
    'Approx. 8–10 hours/week for scripting, filming, and design'
  );
  const [language, setLanguage] = useState<ContentLanguage>(defaultLanguage);
  const [includeIdeas, setIncludeIdeas] = useState(true);
  const [includeProjects, setIncludeProjects] = useState(true);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [responseMeta, setResponseMeta] = useState<AiSmartScheduleResponse | null>(null);
  const [suggestions, setSuggestions] = useState<EditableSuggestion[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const togglePlatform = (pid: PlannerPlatformId) => {
    setSelectedPlatforms((prev) =>
      prev.includes(pid) ? (prev.length > 1 ? prev.filter((p) => p !== pid) : prev) : [...prev, pid]
    );
  };

  const toggleDay = (day: string) => {
    setPreferredDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleFormat = (fmt: ContentFormat) => {
    setSelectedFormats((prev) =>
      prev.includes(fmt) ? prev.filter((f) => f !== fmt) : [...prev, fmt]
    );
  };

  const handleGenerate = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    setErrorMsg(null);

    const activeCampaign = campaigns.find((c) => c.id === campaignId);

    try {
      const res = await generateAiSmartSchedule(
        {
          niche: niche.trim(),
          targetAudience: targetAudience.trim(),
          platforms: selectedPlatforms.map((p) => PLANNER_PLATFORM_CATALOG[p].label),
          postsPerWeek,
          weeksCount,
          startDate,
          timezone,
          goals: goals.trim(),
          preferredDays,
          preferredTimeRange: preferredTimeRange.trim(),
          formats: selectedFormats,
          campaignName: activeCampaign?.name,
          campaignPriority: campaignPriority.trim(),
          creatorAvailability: creatorAvailability.trim(),
          language,
          existingScheduledItems: existingPlannerItems
            .filter((i) => !i.isArchived)
            .slice(0, 24)
            .map((i) => ({
              title: i.title,
              platform: getDisplayPlatformLabel(i),
              plannedDate: i.plannedDate,
              plannedTime: i.plannedTime,
              status: getStoredPlannerStatus(i),
            })),
          availableIdeas: includeIdeas
            ? ideas.slice(0, 12).map((idea) => ({
                id: idea.id,
                title: idea.title,
                platform: idea.platform,
                topic: idea.topic,
                hook: idea.hook,
              }))
            : [],
          availableProjects: includeProjects
            ? projects
                .filter((p) => !p.isArchived)
                .slice(0, 10)
                .map((p) => ({
                  id: p.id,
                  title: p.title,
                  platform: p.primaryPlatform,
                  workflowStage: p.workflowStage,
                  status: p.status,
                  hasScript: Boolean(p.script.hook.trim() || p.script.mainBody.trim()),
                }))
            : [],
          model: preferredModel,
        },
        controller.signal
      );

      setResponseMeta(res);
      setSuggestions(
        res.suggestions.map((s, idx) => ({
          ...s,
          _localId: `sug-${Date.now()}-${idx}`,
          _decision: 'accepted',
        }))
      );

      onRecordAiUsage({
        id: `usage-sched-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        model: res.model,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setErrorMsg('Smart schedule generation cancelled.');
      } else {
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to generate smart schedule right now.'
        );
      }
      onRecordAiUsage({
        id: `usage-sched-err-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        model: preferredModel,
        status:
          err instanceof AiClientError && err.code === 'AI_CANCELLED'
            ? 'cancelled'
            : 'error',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const acceptedSuggestions = suggestions.filter((s) => s._decision === 'accepted');

  const handleSaveAccepted = () => {
    if (acceptedSuggestions.length === 0) return;
    const builtItems = acceptedSuggestions.map((s, idx) =>
      buildPlannerItemFromAiSuggestion(s, {
        timezone,
        campaignId: campaignId || null,
        ideas,
        projects,
        index: idx,
      })
    );
    onSaveAcceptedItems(builtItems);
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title="Smart AI Content Scheduler"
      subtitle="Generate a balanced, non-duplicate content schedule from your workspace ideas, projects, and capacity — always previewed before saving."
      onClose={() => {
        abortRef.current?.abort();
        onClose();
      }}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {!responseMeta ? (
          /* STEP 1: Configure Smart Schedule Inputs */
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ai-sched-niche" className={STUDIO_TOKENS.labelField}>
                  Niche / Content Focus
                </label>
                <input
                  id="ai-sched-niche"
                  type="text"
                  value={niche}
                  onChange={(e) => setNiche(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label htmlFor="ai-sched-aud" className={STUDIO_TOKENS.labelField}>
                  Target Audience
                </label>
                <input
                  id="ai-sched-aud"
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>

            <div>
              <div className={STUDIO_TOKENS.labelField}>
                Target Platforms ({selectedPlatforms.length} selected)
              </div>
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="ai-sched-ppw" className={STUDIO_TOKENS.labelField}>
                  Posts / Week
                </label>
                <input
                  id="ai-sched-ppw"
                  type="number"
                  min={1}
                  max={10}
                  value={postsPerWeek}
                  onChange={(e) =>
                    setPostsPerWeek(Math.max(1, Math.min(10, Number(e.target.value) || 3)))
                  }
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="ai-sched-wks" className={STUDIO_TOKENS.labelField}>
                  Weeks
                </label>
                <select
                  id="ai-sched-wks"
                  value={weeksCount}
                  onChange={(e) => setWeeksCount(Number(e.target.value))}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  <option value={1}>1 Week</option>
                  <option value={2}>2 Weeks</option>
                  <option value={3}>3 Weeks</option>
                  <option value={4}>4 Weeks</option>
                </select>
              </div>
              <div>
                <label htmlFor="ai-sched-start" className={STUDIO_TOKENS.labelField}>
                  Start Date
                </label>
                <input
                  id="ai-sched-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="ai-sched-lang" className={STUDIO_TOKENS.labelField}>
                  Output Language
                </label>
                <select
                  id="ai-sched-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  <option value="English">English</option>
                  <option value="Arabic">Arabic</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="ai-sched-tz" className={STUDIO_TOKENS.labelField}>
                  Timezone
                </label>
                <select
                  id="ai-sched-tz"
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
                <label htmlFor="ai-sched-range" className={STUDIO_TOKENS.labelField}>
                  Preferred Time Window
                </label>
                <input
                  id="ai-sched-range"
                  type="text"
                  value={preferredTimeRange}
                  onChange={(e) => setPreferredTimeRange(e.target.value)}
                  placeholder="09:00–19:00"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label htmlFor="ai-sched-camp" className={STUDIO_TOKENS.labelField}>
                  Link to Campaign (Optional)
                </label>
                <select
                  id="ai-sched-camp"
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  <option value="">No specific campaign</option>
                  {campaigns
                    .filter((c) => !c.isArchived)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className={STUDIO_TOKENS.labelField}>Preferred Publishing Days</div>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_NAMES_MON_FIRST.map((day) => {
                    const active = preferredDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className={STUDIO_TOKENS.labelField}>Preferred Formats</div>
                <div className="flex flex-wrap gap-1.5">
                  {CONTENT_FORMAT_LIST.map((fmt) => {
                    const active = selectedFormats.includes(fmt);
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => toggleFormat(fmt)}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)]'
                            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ai-sched-goals" className={STUDIO_TOKENS.labelField}>
                  Content Goals
                </label>
                <input
                  id="ai-sched-goals"
                  type="text"
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label htmlFor="ai-sched-avail" className={STUDIO_TOKENS.labelField}>
                  Creator Availability & Campaign Priority
                </label>
                <input
                  id="ai-sched-avail"
                  type="text"
                  value={creatorAvailability}
                  onChange={(e) => setCreatorAvailability(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-[var(--cf-text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeIdeas}
                    onChange={(e) => setIncludeIdeas(e.target.checked)}
                    className="h-4 w-4 accent-[var(--cf-primary)]"
                  />
                  <span>Reuse Idea Lab concepts ({ideas.length})</span>
                </label>
                <label className="inline-flex items-center gap-2 text-[var(--cf-text-primary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeProjects}
                    onChange={(e) => setIncludeProjects(e.target.checked)}
                    className="h-4 w-4 accent-[var(--cf-primary)]"
                  />
                  <span>
                    Include active Studio projects ({projects.filter((p) => !p.isArchived).length})
                  </span>
                </label>
              </div>
              <span className="text-[11px] text-[var(--cf-text-muted)]">
                Respects {existingPlannerItems.filter((i) => !i.isArchived).length} existing items
                (never overwrites)
              </span>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3.5 text-xs text-[var(--cf-danger-text)]">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--cf-border-subtle)]">
              <span className="text-[11px] text-[var(--cf-text-muted)]">
                Model: {preferredModel} ·{' '}
                {providerStatus?.configured
                  ? 'Server Gemini Ready'
                  : 'Requires server GEMINI_API_KEY'}
              </span>
              <div className="flex items-center gap-2">
                {isGenerating && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--cf-danger-text)] min-h-[40px]"
                  >
                    <StopCircle className="h-4 w-4" />
                    <span>Stop</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerate}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating Schedule Preview…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Generate Schedule Preview</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* STEP 2: Preview, Edit Individual, Accept/Reject, Save Accepted (Never Overwrites Existing) */
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-[var(--cf-text-primary)]">
                  Preview Proposed Schedule ({acceptedSuggestions.length} of {suggestions.length}{' '}
                  accepted)
                </div>
                <span className="font-mono text-[11px] text-[var(--cf-accent-text)]">
                  {responseMeta.model} · Non-destructive preview
                </span>
              </div>
              <p className="text-[var(--cf-text-secondary)] leading-relaxed">
                {responseMeta.summary}
              </p>
              <p className="text-[var(--cf-text-secondary)]">
                <span className="text-[var(--cf-accent-text)] font-medium">
                  Workload Assessment:
                </span>{' '}
                {responseMeta.workloadAssessment}
              </p>

              {(responseMeta.gapFindings.length > 0 ||
                responseMeta.repurposingOpportunities.length > 0) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--cf-accent-border)]">
                  {responseMeta.gapFindings.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--cf-warning-text)] mb-1">
                        Schedule Gaps Identified
                      </div>
                      <ul className="space-y-1 text-[var(--cf-text-secondary)] list-disc ps-4">
                        {responseMeta.gapFindings.map((g, i) => (
                          <li key={i}>{g}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {responseMeta.repurposingOpportunities.length > 0 && (
                    <div>
                      <div className="text-[11px] font-semibold text-[var(--cf-primary-text)] mb-1">
                        Repurposing Opportunities
                      </div>
                      <ul className="space-y-1 text-[var(--cf-text-secondary)] list-disc ps-4">
                        {responseMeta.repurposingOpportunities.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bulk Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSuggestions((prev) =>
                      prev.map((s) => ({ ...s, _decision: 'accepted' }))
                    )
                  }
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success-text)]" />
                  <span>Accept All</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResponseMeta(null)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  Edit Parameters
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerate}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                  <span>Regenerate</span>
                </button>
              </div>
              <span className="text-[11px] text-[var(--cf-text-muted)]">
                Existing planner items will NOT be modified or overwritten.
              </span>
            </div>

            {/* Editable Suggestion Cards */}
            <div className="space-y-3 max-h-[380px] overflow-y-auto pe-1">
              {suggestions.map((sug) => {
                const accepted = sug._decision === 'accepted';
                const rejected = sug._decision === 'rejected';
                return (
                  <div
                    key={sug._localId}
                    className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                      accepted
                        ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
                        : rejected
                          ? 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] opacity-55'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <input
                        type="text"
                        aria-label="Edit suggested content title"
                        value={sug.title}
                        onChange={(e) =>
                          setSuggestions((prev) =>
                            prev.map((s) =>
                              s._localId === sug._localId ? { ...s, title: e.target.value } : s
                            )
                          )
                        }
                        className="flex-1 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--cf-text-primary)]"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setSuggestions((prev) =>
                              prev.map((s) =>
                                s._localId === sug._localId
                                  ? { ...s, _decision: 'accepted' }
                                  : s
                              )
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            accepted
                              ? 'bg-[var(--cf-success)] text-white'
                              : 'bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-success-soft)] hover:text-[var(--cf-success-text)]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSuggestions((prev) =>
                              prev.map((s) =>
                                s._localId === sug._localId
                                  ? { ...s, _decision: 'rejected' }
                                  : s
                              )
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            rejected
                              ? 'bg-[var(--cf-danger)] text-white'
                              : 'bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-danger-soft)] hover:text-[var(--cf-danger-text)]'
                          }`}
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <input
                        type="date"
                        aria-label="Edit suggested date"
                        value={sug.plannedDate}
                        onChange={(e) =>
                          setSuggestions((prev) =>
                            prev.map((s) =>
                              s._localId === sug._localId
                                ? { ...s, plannedDate: e.target.value }
                                : s
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2 py-1 font-mono text-[11px] text-[var(--cf-accent-text)]"
                      />
                      <input
                        type="time"
                        aria-label="Edit suggested time"
                        value={sug.plannedTime}
                        onChange={(e) =>
                          setSuggestions((prev) =>
                            prev.map((s) =>
                              s._localId === sug._localId
                                ? { ...s, plannedTime: e.target.value }
                                : s
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2 py-1 font-mono text-[11px] text-[var(--cf-text-primary)]"
                      />
                      <input
                        type="text"
                        aria-label="Edit suggested platform"
                        value={sug.platform}
                        onChange={(e) =>
                          setSuggestions((prev) =>
                            prev.map((s) =>
                              s._localId === sug._localId ? { ...s, platform: e.target.value } : s
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2 py-1 text-[11px] text-[var(--cf-primary-text)]"
                      />
                      <select
                        aria-label="Edit suggested priority"
                        value={sug.priority}
                        onChange={(e) =>
                          setSuggestions((prev) =>
                            prev.map((s) =>
                              s._localId === sug._localId
                                ? {
                                    ...s,
                                    priority: e.target.value as AiScheduledSuggestion['priority'],
                                  }
                                : s
                            )
                          )
                        }
                        className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2 py-1 text-[11px] text-[var(--cf-text-primary)]"
                      >
                        <option value="low">Low Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="high">High Priority</option>
                        <option value="urgent">Urgent Priority</option>
                      </select>
                    </div>

                    <p className="text-[11px] text-[var(--cf-text-secondary)] leading-relaxed">
                      <span className="text-[var(--cf-text-muted)]">Why:</span> {sug.rationale}
                      {sug.estimatedMinutes ? ` · ~${sug.estimatedMinutes} min` : ''}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[var(--cf-border-subtle)]">
              <button
                type="button"
                onClick={onClose}
                className={STUDIO_TOKENS.btnSecondary}
              >
                Discard Preview
              </button>
              <button
                type="button"
                disabled={acceptedSuggestions.length === 0}
                onClick={handleSaveAccepted}
                className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-50`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Save Accepted ({acceptedSuggestions.length}) to Planner</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
