import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  ContentFormat,
  ContentLanguage,
  ContentPlatform,
  IdeaCollection,
  IdeaItem,
  MediaAsset,
  PlannerItem,
  Project,
} from '../../types/creatorflow';
import type {
  AiContextScope,
  AiGeneratedIdeaDraft,
  AiModelId,
  AiProviderStatus,
  AiTokenUsage,
  AiUsageRecord,
} from '../../types/ai';
import { DEFAULT_AI_CONTEXT_SCOPE } from '../../types/ai';
import { AiContextSelector } from '../ai/AiContextSelector';
import { buildScopedProjectContext } from '../../services/aiContextBuilder';
import { AiClientError, generateAiIdeas } from '../../services/aiClientService';
import { createIdeaFromAiDraft } from '../../utils/ideaLabUtils';

interface IdeaGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  activeProject: Project | null;
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  collections: IdeaCollection[];
  providerStatus: AiProviderStatus | null;
  defaultModel: AiModelId;
  defaultTone: string;
  defaultContextScope: AiContextScope;
  onSaveGeneratedIdeas: (newIdeas: IdeaItem[], openFirst?: boolean) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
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

const FORMATS: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

const EXPERIENCE_LEVELS = [
  'Beginners',
  'Intermediate',
  'Advanced / Operators',
  'Mixed Audience',
];

export const IdeaGeneratorModal: React.FC<IdeaGeneratorModalProps> = ({
  isOpen,
  onClose,
  projects,
  activeProject,
  ideas,
  plannerItems,
  mediaAssets,
  collections,
  providerStatus,
  defaultModel,
  defaultTone,
  defaultContextScope,
  onSaveGeneratedIdeas,
  onRecordAiUsage,
}) => {
  const [niche, setNiche] = useState('Creator Workflows & Digital Media');
  const [topic, setTopic] = useState('');
  const [targetAudience, setTargetAudience] = useState(
    activeProject?.targetAudience || 'Independent creators & digital builders'
  );
  const [platform, setPlatform] = useState<ContentPlatform>(
    activeProject?.primaryPlatform || 'YouTube'
  );
  const [contentFormat, setContentFormat] = useState<ContentFormat>(
    activeProject?.contentFormat || 'Long-form Video'
  );
  const [language, setLanguage] = useState<ContentLanguage>(
    activeProject?.language || 'English'
  );
  const [tone, setTone] = useState(defaultTone || 'Clear, insightful, and practical');
  const [objective, setObjective] = useState(
    activeProject?.objective || 'Deliver actionable value and strong retention'
  );
  const [experienceLevel, setExperienceLevel] = useState('Mixed Audience');
  const [keywords, setKeywords] = useState('');
  const [constraints, setConstraints] = useState('');
  const [count, setCount] = useState(4);
  const [targetCollectionId, setTargetCollectionId] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    activeProject?.id || null
  );
  const [contextScope, setContextScope] = useState<AiContextScope>(
    defaultContextScope || DEFAULT_AI_CONTEXT_SCOPE
  );
  const [model, setModel] = useState<AiModelId>(defaultModel);

  const [drafts, setDrafts] = useState<AiGeneratedIdeaDraft[]>([]);
  const [savedIndices, setSavedIndices] = useState<Set<number>>(new Set());
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUsage, setLastUsage] = useState<{
    usage: AiTokenUsage;
    model: string;
    latencyMs: number;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const selectedProject =
    projects.find((p) => p.id === selectedProjectId) || null;

  const builtContext = buildScopedProjectContext({
    project: selectedProject,
    scope: contextScope,
    ideas,
    plannerItems,
    mediaAssets,
  });

  const runGeneration = async (refineText?: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const response = await generateAiIdeas(
        {
          niche: niche.trim() || undefined,
          topic: topic.trim() || undefined,
          targetAudience: targetAudience.trim() || undefined,
          platform,
          contentFormat,
          language,
          tone: tone.trim() || undefined,
          objective: objective.trim() || undefined,
          experienceLevel,
          keywords: keywords.trim() || undefined,
          constraints: constraints.trim() || undefined,
          count,
          refinementPrompt: refineText?.trim() || undefined,
          previousTitles: [
            ...ideas.slice(0, 8).map((i) => i.title),
            ...drafts.map((d) => d.title),
          ],
          projectContext: builtContext.payload,
          model,
        },
        controller.signal
      );

      setDrafts(response.ideas);
      setSavedIndices(new Set());
      setLastUsage({
        usage: response.usage,
        model: response.model,
        latencyMs: response.latencyMs,
      });
      if (refineText) setRefinementPrompt('');

      onRecordAiUsage({
        id: `ai-usage-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        toolId: 'idea-generation',
        model: response.model,
        projectId: selectedProject?.id || null,
        status: 'success',
        usage: response.usage,
        latencyMs: response.latencyMs,
      });
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setErrorMsg('Idea generation stopped.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to generate ideas right now. Please try again.'
        );
        onRecordAiUsage({
          id: `ai-usage-${Date.now()}`,
          timestamp: new Date().toISOString(),
          kind: 'tool',
          toolId: 'idea-generation',
          model,
          projectId: selectedProject?.id || null,
          status: 'error',
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const buildIdeaFromDraftIndex = (draft: AiGeneratedIdeaDraft, saved = true): IdeaItem =>
    createIdeaFromAiDraft({
      draft,
      topic: topic.trim() || niche.trim() || 'Creator Strategy',
      platform,
      language,
      tone,
      objective,
      experienceLevel,
      collectionId: targetCollectionId || null,
      linkedProjectId: selectedProject?.id || null,
      isSaved: saved,
    });

  const handleSaveOne = (idx: number, openImmediately = false) => {
    const draft = drafts[idx];
    if (!draft) return;
    const item = buildIdeaFromDraftIndex(draft, true);
    onSaveGeneratedIdeas([item], openImmediately);
    setSavedIndices((prev) => new Set(prev).add(idx));
    if (openImmediately) {
      onClose();
    }
  };

  const handleSaveAll = () => {
    const unsaved = drafts
      .map((d, idx) => ({ d, idx }))
      .filter(({ idx }) => !savedIndices.has(idx));
    if (unsaved.length === 0) return;
    const items = unsaved.map(({ d }) => buildIdeaFromDraftIndex(d, true));
    onSaveGeneratedIdeas(items, false);
    setSavedIndices(new Set(drafts.map((_, i) => i)));
  };

  const isConfigured = providerStatus ? providerStatus.configured : true;

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={() => {
        abortRef.current?.abort();
        onClose();
      }}
      title="Generate Ideas with CreatorFlow AI"
      subtitle="Powered by the centralized server-side Google Gemini engine. Fill only what you need — defaults adapt automatically."
      size="xl"
    >
      <div className="space-y-5">
        {/* Provider Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                isConfigured ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="font-medium text-[var(--cf-text-primary)]">
              {isConfigured
                ? 'Google Gemini Connected (Server-Side)'
                : 'AI Provider Not Configured'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="idea-gen-model"
              className="text-[11px] text-[var(--cf-text-muted)]"
            >
              Model
            </label>
            <select
              id="idea-gen-model"
              value={model}
              onChange={(e) => setModel(e.target.value as AiModelId)}
              className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-2.5 py-1 text-[11px] text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            >
              {(providerStatus?.availableModels || [
                { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash Lite' },
                { id: 'gemini-4-hydrogen', label: 'Gemini 4 Flash (Hydrogen)' },
              ]).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Core Streamlined Inputs */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runGeneration();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="ai-idea-topic"
                className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
              >
                Topic or Specific Angle
              </label>
              <input
                id="ai-idea-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Repurposing YouTube scripts into Shorts"
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div>
              <label
                htmlFor="ai-idea-niche"
                className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
              >
                Creator Niche
              </label>
              <input
                id="ai-idea-niche"
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="e.g., Tech education, personal finance, design"
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div>
              <label
                htmlFor="ai-idea-audience"
                className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
              >
                Target Audience
              </label>
              <input
                id="ai-idea-audience"
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="e.g., Solo YouTubers with <50k subscribers"
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div>
              <label
                htmlFor="ai-idea-platform"
                className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
              >
                Platform
              </label>
              <select
                id="ai-idea-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
                className={`w-full ${STUDIO_TOKENS.selectField}`}
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-idea-format"
                className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
              >
                Content Format
              </label>
              <select
                id="ai-idea-format"
                value={contentFormat}
                onChange={(e) => setContentFormat(e.target.value as ContentFormat)}
                className={`w-full ${STUDIO_TOKENS.selectField}`}
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-idea-language"
                className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
              >
                Language
              </label>
              <select
                id="ai-idea-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
                className={`w-full ${STUDIO_TOKENS.selectField}`}
              >
                <option value="English">English</option>
                <option value="Arabic">Arabic (العربية)</option>
              </select>
            </div>
          </div>

          {/* Toggle Advanced Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer"
            >
              {showAdvanced ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {showAdvanced
                  ? 'Hide advanced brief & project context'
                  : 'Advanced options (tone, objective, keywords, constraints, project context)'}
              </span>
            </button>

            <div className="flex items-center gap-2 text-xs text-[var(--cf-text-muted)]">
              <label htmlFor="ai-idea-count">Ideas:</label>
              <select
                id="ai-idea-count"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2 py-1 text-xs text-[var(--cf-text-primary)]"
              >
                {[2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showAdvanced && (
            <div className="space-y-4 rounded-[12px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <div>
                  <label
                    htmlFor="ai-idea-tone"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
                  >
                    Tone
                  </label>
                  <input
                    id="ai-idea-tone"
                    type="text"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    placeholder="e.g., Contrarian, calm analytical, punchy"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-idea-objective"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
                  >
                    Objective
                  </label>
                  <input
                    id="ai-idea-objective"
                    type="text"
                    value={objective}
                    onChange={(e) => setObjective(e.target.value)}
                    placeholder="e.g., High saves, newsletter signups, watch time"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-idea-level"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
                  >
                    Audience Experience Level
                  </label>
                  <select
                    id="ai-idea-level"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value)}
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ai-idea-keywords"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
                  >
                    Optional Keywords
                  </label>
                  <input
                    id="ai-idea-keywords"
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="e.g., batching, retention, lighting"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-idea-constraints"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
                  >
                    Optional Constraints
                  </label>
                  <input
                    id="ai-idea-constraints"
                    type="text"
                    value={constraints}
                    onChange={(e) => setConstraints(e.target.value)}
                    placeholder="e.g., No talking head, under 60s, zero paid tools"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>

                <div>
                  <label
                    htmlFor="ai-idea-collection"
                    className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5"
                  >
                    Save Into Collection
                  </label>
                  <select
                    id="ai-idea-collection"
                    value={targetCollectionId}
                    onChange={(e) => setTargetCollectionId(e.target.value)}
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    <option value="">No collection (Unassigned)</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <AiContextSelector
                projects={projects}
                selectedProjectId={selectedProjectId}
                onChangeProjectId={setSelectedProjectId}
                scope={contextScope}
                onChangeScope={setContextScope}
                ideas={ideas}
                plannerItems={plannerItems}
                mediaAssets={mediaAssets}
                compact
              />
            </div>
          )}

          {/* Submit / Stop Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--cf-border-subtle)]">
            <p className="text-[11px] text-[var(--cf-text-muted)]">
              AI-generated ideas are brainstorming drafts — verify facts and add sources in the Research tab.
            </p>
            <div className="flex items-center gap-2">
              {isGenerating && (
                <button
                  type="button"
                  onClick={handleStop}
                  className={STUDIO_TOKENS.btnDanger}
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              )}
              <button
                type="submit"
                disabled={isGenerating}
                className={STUDIO_TOKENS.btnPrimary}
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{isGenerating ? 'Generating Ideas…' : 'Generate Ideas with AI'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Honest Error Banner */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[12px] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3.5 text-xs text-[var(--cf-danger-text)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="font-semibold">AI Generation Error</div>
              <p className="leading-relaxed opacity-90">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Generated Structured Results */}
        {drafts.length > 0 && (
          <div className="space-y-4 border-t border-[var(--cf-border-subtle)] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  Generated Concepts ({drafts.length})
                </h3>
                {lastUsage && (
                  <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 font-mono tabular-nums">
                    {lastUsage.model} · {lastUsage.latencyMs}ms ·{' '}
                    {lastUsage.usage.source === 'provider' && lastUsage.usage.totalTokens
                      ? `${lastUsage.usage.totalTokens} verified tokens`
                      : `~${lastUsage.usage.estimatedPromptTokens + lastUsage.usage.estimatedOutputTokens} est. tokens`}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveAll}
                disabled={savedIndices.size === drafts.length}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <BookmarkPlus
                  className="h-3.5 w-3.5 text-[var(--cf-primary-text)]"
                  aria-hidden="true"
                />
                <span>
                  {savedIndices.size === drafts.length
                    ? 'All Saved to Idea Lab'
                    : `Save All (${drafts.length - savedIndices.size})`}
                </span>
              </button>
            </div>

            {/* Refine Generated Results */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={refinementPrompt}
                onChange={(e) => setRefinementPrompt(e.target.value)}
                placeholder="Refine these results (e.g., 'Make angles more contrarian' or 'Focus on under-10-minute workflows')"
                className={`${STUDIO_TOKENS.inputField} flex-1`}
              />
              <button
                type="button"
                disabled={isGenerating || !refinementPrompt.trim()}
                onClick={() => void runGeneration(refinementPrompt)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Refine Results</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {drafts.map((draft, idx) => {
                const isSaved = savedIndices.has(idx);
                return (
                  <article
                    key={`${draft.title}-${idx}`}
                    dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                    className="rounded-[12px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-[var(--cf-text-muted)]">
                        <span className="font-medium text-[var(--cf-primary-text)]">
                          {platform} · {draft.contentFormat}
                        </span>
                        <span className="font-mono text-[10px] rounded-md bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] px-1.5 py-0.5">
                          AI Draft
                        </span>
                      </div>

                      <h4 className="text-sm font-semibold text-[var(--cf-text-primary)] leading-snug">
                        {draft.title}
                      </h4>

                      <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                        {draft.coreConcept}
                      </p>

                      {draft.contentAngle && (
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          <span className="text-[var(--cf-text-secondary)] font-medium">
                            Angle:
                          </span>{' '}
                          {draft.contentAngle}
                        </div>
                      )}

                      {draft.problemOrValue && (
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          <span className="text-[var(--cf-text-secondary)] font-medium">
                            Value:
                          </span>{' '}
                          {draft.problemOrValue}
                        </div>
                      )}

                      {draft.hook && (
                        <div className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)]">
                          <span className="text-[10px] uppercase tracking-wider text-[var(--cf-primary-text)] font-semibold block mb-0.5">
                            Suggested Hook
                          </span>
                          &ldquo;{draft.hook}&rdquo;
                        </div>
                      )}

                      {draft.suggestedOutline.length > 0 && (
                        <ol className="list-decimal list-inside space-y-1 text-[11px] text-[var(--cf-text-secondary)] pt-1">
                          {draft.suggestedOutline.slice(0, 4).map((step, sIdx) => (
                            <li key={sIdx} className="truncate">
                              {step}
                            </li>
                          ))}
                        </ol>
                      )}

                      {draft.cta && (
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          <span className="text-[var(--cf-text-secondary)] font-medium">
                            CTA:
                          </span>{' '}
                          {draft.cta}
                        </div>
                      )}

                      {draft.tags.length > 0 && (
                        <div className="flex flex-wrap gap-x-2 gap-y-1 pt-1 text-[10px] font-mono text-[var(--cf-text-muted)]">
                          {draft.tags.map((t) => (
                            <span key={t}>#{t}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2.5 border-t border-[var(--cf-border-subtle)]">
                      <button
                        type="button"
                        disabled={isSaved}
                        onClick={() => handleSaveOne(idx, false)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-60 px-2.5 py-1.5 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                      >
                        {isSaved ? (
                          <Check
                            className="h-3.5 w-3.5 text-[var(--cf-success-text)]"
                            aria-hidden="true"
                          />
                        ) : (
                          <BookmarkPlus
                            className="h-3.5 w-3.5 text-[var(--cf-primary-text)]"
                            aria-hidden="true"
                          />
                        )}
                        <span>{isSaved ? 'Saved' : 'Save Idea'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveOne(idx, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                      >
                        <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save &amp; Develop</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
