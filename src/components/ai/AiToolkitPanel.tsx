import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import type {
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
} from '../../types/creatorflow';
import type {
  AiContextScope,
  AiModelId,
  AiProviderStatus,
  AiToolCategory,
  AiToolId,
  AiToolResponse,
  AiTransferTarget,
  AiUsageRecord,
} from '../../types/ai';
import {
  AI_TONE_PRESETS,
  AI_TOOL_CATEGORIES,
  CREATOR_AI_TOOLS,
  getAiToolById,
} from '../../services/aiToolkitRegistry';
import { buildScopedProjectContext } from '../../services/aiContextBuilder';
import { AiClientError, executeAiTool } from '../../services/aiClientService';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { AiContextSelector } from './AiContextSelector';
import { MarkdownRenderer } from './MarkdownRenderer';

export interface AiToolkitTransferPayload {
  target: AiTransferTarget;
  text: string;
  projectId: string | null;
  toolResponse?: AiToolResponse;
}

interface AiToolkitPanelProps {
  projects: Project[];
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  initialToolId?: AiToolId;
  initialProjectId?: string | null;
  defaultScope: AiContextScope;
  preferredModel: AiModelId;
  defaultLanguage: ContentLanguage;
  defaultTone: string;
  providerStatus: AiProviderStatus | null;
  onRecordUsage: (record: AiUsageRecord) => void;
  onTransferResult: (payload: AiToolkitTransferPayload) => void;
  onNavigate?: (page: PageId) => void;
  compact?: boolean;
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

const TRANSFER_LABELS: Record<AiTransferTarget, string> = {
  'script-hook': 'Send to Script Hook',
  'script-intro': 'Send to Script Intro',
  'script-body': 'Append to Script Body',
  'script-outro': 'Send to Script Outro',
  'script-full': 'Apply Full Script',
  'idea-lab': 'Save to Idea Lab',
  planner: 'Add to Content Planner',
  'video-scenes': 'Send Scenes to Video Studio',
  'design-headline': 'Set Design Headline',
  'publish-caption': 'Apply to Publish Caption',
  'publish-hashtags': 'Apply Publish Hashtags',
};

export const AiToolkitPanel: React.FC<AiToolkitPanelProps> = ({
  projects,
  ideas,
  plannerItems,
  mediaAssets,
  initialToolId = 'idea-generation',
  initialProjectId = null,
  defaultScope,
  preferredModel,
  defaultLanguage,
  defaultTone,
  providerStatus,
  onRecordUsage,
  onTransferResult,
  onNavigate,
  compact = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | AiToolCategory>('All');
  const [toolSearch, setToolSearch] = useState('');
  const [selectedToolId, setSelectedToolId] = useState<AiToolId>(initialToolId);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    initialProjectId
  );
  const [contextScope, setContextScope] = useState<AiContextScope>(defaultScope);
  const [inputText, setInputText] = useState('');
  const [language, setLanguage] = useState<ContentLanguage>(defaultLanguage);
  const [tone, setTone] = useState<string>(defaultTone || AI_TONE_PRESETS[0]);
  const [outputFormat, setOutputFormat] = useState<string>(
    getAiToolById(initialToolId).defaultOutputFormat
  );
  const [targetPlatform, setTargetPlatform] = useState<ContentPlatform>('YouTube');

  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    code: string;
    message: string;
    retryable: boolean;
  } | null>(null);
  const [result, setResult] = useState<AiToolResponse | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [transferBanner, setTransferBanner] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const activeTool = useMemo(() => getAiToolById(selectedToolId), [selectedToolId]);

  useEffect(() => {
    setSelectedToolId(initialToolId);
    setOutputFormat(getAiToolById(initialToolId).defaultOutputFormat);
    setErrorState(null);
  }, [initialToolId]);

  useEffect(() => {
    setSelectedProjectId(initialProjectId);
  }, [initialProjectId]);

  const selectedProject = useMemo(
    () =>
      selectedProjectId
        ? projects.find((p) => p.id === selectedProjectId) || null
        : null,
    [projects, selectedProjectId]
  );

  useEffect(() => {
    if (selectedProject) {
      setTargetPlatform(selectedProject.primaryPlatform);
      setLanguage(selectedProject.language);
    }
  }, [selectedProject?.id]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return CREATOR_AI_TOOLS.filter((tool) => {
      if (selectedCategory !== 'All' && tool.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.code.toLowerCase() === q
      );
    });
  }, [selectedCategory, toolSearch]);

  const handleSelectTool = (toolId: AiToolId) => {
    const def = getAiToolById(toolId);
    setSelectedToolId(toolId);
    setOutputFormat(def.defaultOutputFormat);
    setErrorState(null);
  };

  const handleStop = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  };

  const runSelectedTool = async (overrideInput?: string) => {
    const effectiveInput = (overrideInput ?? inputText).trim();
    if (!effectiveInput && !selectedProject) {
      setErrorState({
        code: 'AI_INVALID_REQUEST',
        message: 'Enter a topic/prompt or attach a project context before generating.',
        retryable: false,
      });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorState(null);
    setTransferBanner(null);

    const builtContext = buildScopedProjectContext({
      project: selectedProject,
      scope: contextScope,
      ideas,
      plannerItems,
      mediaAssets,
    });

    try {
      const response = await executeAiTool(
        {
          toolId: selectedToolId,
          input: effectiveInput,
          model: preferredModel,
          language: activeTool.supportsLanguage ? language : undefined,
          tone: activeTool.supportsTone ? tone : undefined,
          outputFormat,
          targetPlatform,
          projectContext: builtContext.payload,
        },
        controller.signal
      );

      setResult(response);
      onRecordUsage({
        id: `usage-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        toolId: selectedToolId,
        model: response.model,
        projectId: selectedProjectId,
        status: 'success',
        usage: response.usage,
        latencyMs: response.latencyMs,
      });
    } catch (err) {
      const clientErr =
        err instanceof AiClientError
          ? err
          : new AiClientError({
              code: 'AI_UPSTREAM_ERROR',
              message: err instanceof Error ? err.message : 'Tool execution failed.',
              retryable: true,
              statusCode: 500,
            });

      if (clientErr.code !== 'AI_CANCELLED') {
        setErrorState({
          code: clientErr.code,
          message: clientErr.message,
          retryable: clientErr.retryable,
        });
        onRecordUsage({
          id: `usage-${Date.now()}`,
          timestamp: new Date().toISOString(),
          kind: 'tool',
          toolId: selectedToolId,
          model: preferredModel,
          projectId: selectedProjectId,
          status: 'error',
        });
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleTransfer = (target: AiTransferTarget, customText?: string) => {
    if (!result) return;
    onTransferResult({
      target,
      text: customText || result.primaryText,
      projectId: selectedProjectId,
      toolResponse: result,
    });
    setTransferBanner(
      `${TRANSFER_LABELS[target]} completed${
        selectedProject ? ` for "${selectedProject.title}"` : ''
      }.`
    );
    setTimeout(() => setTransferBanner(null), 4000);
  };

  return (
    <div
      data-cf-ui="true"
      className={`grid grid-cols-1 ${
        compact ? 'lg:grid-cols-12 gap-4' : 'lg:grid-cols-12 gap-6'
      } items-start`}
    >
      {/* Left: 20-Tool Selector Directory */}
      <aside
        className={`${
          compact ? 'lg:col-span-4' : 'lg:col-span-4'
        } ${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-sm font-medium text-[var(--cf-text-primary)]">
            Creator AI Toolkit
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-[var(--cf-accent-text)]">
            {CREATOR_AI_TOOLS.length} tools
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={toolSearch}
            onChange={(e) => setToolSearch(e.target.value)}
            placeholder="Search 20 AI tools..."
            aria-label="Search AI tools"
            className={`${STUDIO_TOKENS.inputField} ps-9 py-2 text-xs`}
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...AI_TOOL_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                {cat === 'All' ? 'All (20)' : cat.split(' ')[0]}
              </button>
            );
          })}
        </div>

        {/* Tool List */}
        <div className="max-h-[420px] overflow-y-auto space-y-1.5 pe-0.5">
          {filteredTools.map((tool) => {
            const isSelected = tool.id === selectedToolId;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool.id)}
                className={`w-full text-start rounded-xl border px-3 py-2.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-text-primary)]'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)] hover:bg-[var(--cf-bg-surface)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold truncate text-[var(--cf-text-primary)]">
                    {tool.name}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--cf-text-muted)] shrink-0">
                    {tool.code}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)] line-clamp-2">
                  {tool.description}
                </p>
              </button>
            );
          })}
          {filteredTools.length === 0 && (
            <p className="py-6 text-center text-xs text-[var(--cf-text-muted)]">
              No tools match &quot;{toolSearch}&quot;.
            </p>
          )}
        </div>
      </aside>

      {/* Right: Tool Execution Workspace */}
      <section className="lg:col-span-8 space-y-4 min-w-0">
        {/* Provider Unconfigured Honest Notice */}
        {providerStatus && !providerStatus.configured && (
          <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 py-3 flex items-start gap-3">
            <AlertTriangle
              className="h-4 w-4 text-[var(--cf-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs text-[var(--cf-warning-text)] leading-relaxed">
              <strong className="font-semibold">
                {providerStatus.configurationNote?.includes('VITE_API_BASE_URL')
                  ? 'Backend API URL Not Configured:'
                  : providerStatus.configurationNote?.includes('offline')
                  ? 'Offline — AI Requires Connectivity:'
                  : 'Server Gemini Provider Not Configured:'}
              </strong>{' '}
              {providerStatus.configurationNote} Running a tool will return an
              explicit configuration error rather than simulated output.
            </div>
          </div>
        )}

        {/* Tool Header & Inputs Card */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--cf-accent-text)]">
                <span>Tool {activeTool.code}</span>
                <span className="text-[var(--cf-border-strong)]">·</span>
                <span>{activeTool.category}</span>
              </div>
              <h3 className="mt-1 font-editorial text-lg sm:text-xl font-medium text-[var(--cf-text-primary)]">
                {activeTool.name}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                {activeTool.description}
              </p>
            </div>
            <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
              Model: {preferredModel}
            </span>
          </div>

          {/* Transparent Project Context Selector */}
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

          {/* Presets */}
          {activeTool.presets.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[var(--cf-text-muted)]">Presets:</span>
              {activeTool.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setInputText(preset.prompt)}
                  className="inline-flex items-center gap-1.5 min-h-[34px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] text-[var(--cf-text-secondary)] hover:border-[var(--cf-accent-border)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3 w-3 text-[var(--cf-accent-text)]" aria-hidden="true" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Input Textarea */}
          <div>
            <label
              htmlFor="ai-tool-input"
              className={STUDIO_TOKENS.labelField}
            >
              {activeTool.inputLabel}{' '}
              {selectedProject && (
                <span className="text-[var(--cf-text-muted)] font-normal">
                  (Optional when project context is attached)
                </span>
              )}
            </label>
            <textarea
              id="ai-tool-input"
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={activeTool.inputPlaceholder}
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          {/* Compact Parameters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="ai-tool-format"
                className={STUDIO_TOKENS.labelField}
              >
                Output Format
              </label>
              <select
                id="ai-tool-format"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value)}
                className={STUDIO_TOKENS.inputField}
              >
                {activeTool.outputFormats.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-tool-platform"
                className={STUDIO_TOKENS.labelField}
              >
                Target Platform
              </label>
              <select
                id="ai-tool-platform"
                value={targetPlatform}
                onChange={(e) =>
                  setTargetPlatform(e.target.value as ContentPlatform)
                }
                className={STUDIO_TOKENS.inputField}
              >
                {PLATFORMS.map((pl) => (
                  <option key={pl} value={pl}>
                    {pl}
                  </option>
                ))}
              </select>
            </div>

            {activeTool.supportsLanguage && (
              <div>
                <label
                  htmlFor="ai-tool-language"
                  className={STUDIO_TOKENS.labelField}
                >
                  Language
                </label>
                <select
                  id="ai-tool-language"
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as ContentLanguage)
                  }
                  className={STUDIO_TOKENS.inputField}
                >
                  <option value="English">English</option>
                  <option value="Arabic">Arabic</option>
                </select>
              </div>
            )}

            {activeTool.supportsTone && (
              <div>
                <label
                  htmlFor="ai-tool-tone"
                  className={STUDIO_TOKENS.labelField}
                >
                  Tone &amp; Style
                </label>
                <select
                  id="ai-tool-tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                >
                  {AI_TONE_PRESETS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Submit / Cancel Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-[var(--cf-text-muted)]">
              Powered by server-side Google Gemini · Structured JSON output
            </span>
            <div className="flex items-center gap-2">
              {isLoading && (
                <button
                  type="button"
                  onClick={handleStop}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <Square className="h-3.5 w-3.5 text-[var(--cf-danger)]" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              )}
              <button
                type="button"
                disabled={isLoading}
                onClick={() => runSelectedTool()}
                className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-50`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Run {activeTool.shortName}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Error State */}
        {errorState && (
          <div
            role="alert"
            className="rounded-2xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-[var(--cf-danger-text)] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[var(--cf-danger)] shrink-0" aria-hidden="true" />
                <span>{errorState.code}</span>
              </div>
              <p className="text-[var(--cf-danger-text)] leading-relaxed">
                {errorState.message}
              </p>
            </div>
            {errorState.retryable && (
              <button
                type="button"
                onClick={() => runSelectedTool()}
                className={`${STUDIO_TOKENS.btnSecondary} shrink-0`}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        {/* Transfer Confirmation Banner */}
        {transferBanner && (
          <div
            role="status"
            className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cf-success-text)]"
          >
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 text-[var(--cf-success)]" aria-hidden="true" />
              <span>{transferBanner}</span>
            </span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('script-studio')}
                className="inline-flex items-center gap-1 font-semibold text-[var(--cf-accent-text)] hover:underline cursor-pointer"
              >
                <span>Open Studio</span>
                <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Structured Result Display */}
        {result && (
          <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
              <div>
                <h4 className="font-editorial text-base font-medium text-[var(--cf-text-primary)]">
                  {result.toolName} Result
                </h4>
                <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">{result.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] tabular-nums text-[var(--cf-text-muted)]">
                  {result.model} · {(result.latencyMs / 1000).toFixed(1)}s ·{' '}
                  {result.usage.source === 'provider' && result.usage.totalTokens !== null
                    ? `${result.usage.totalTokens} tokens`
                    : `~${result.usage.estimatedPromptTokens + result.usage.estimatedOutputTokens} est. tokens`}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('primary', result.primaryText)}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  {copiedId === 'primary' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--cf-success-text)]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Output</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Primary Deliverable */}
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4">
              <MarkdownRenderer content={result.primaryText} />
            </div>

            {/* Structured Items Grid */}
            {result.items.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5 space-y-1.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="text-xs font-semibold text-[var(--cf-text-primary)]">
                          {item.title}
                        </h5>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(`item-${idx}`, `${item.title}\n${item.body}`)
                          }
                          aria-label={`Copy ${item.title}`}
                          className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-md text-[var(--cf-text-muted)] hover:text-[var(--cf-accent-text)] hover:bg-[var(--cf-bg-inset)] cursor-pointer shrink-0 transition-colors"
                        >
                          {copiedId === `item-${idx}` ? (
                            <Check className="h-3.5 w-3.5 text-[var(--cf-success-text)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed whitespace-pre-line">
                        {item.body}
                      </p>
                      {item.meta && (
                        <p className="text-[11px] text-[var(--cf-accent-text)] pt-0.5">
                          {item.meta}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Structured Scenes Preview (Tools N, O, S) */}
            {result.scenes && result.scenes.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Structured Storyboard Scenes ({result.scenes.length})
                </div>
                <div className="space-y-2">
                  {result.scenes.map((sc, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--cf-text-primary)]">
                          Scene {idx + 1}: {sc.title}
                        </span>
                        <span className="font-mono tabular-nums text-[var(--cf-accent-text)]">
                          {sc.durationSec}s
                        </span>
                      </div>
                      <p className="text-[var(--cf-text-secondary)]">{sc.narration}</p>
                      <p className="text-[11px] text-[var(--cf-text-muted)]">
                        Visual: {sc.visualDescription}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hashtags Preview */}
            {result.hashtags && result.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {result.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1 font-mono text-[11px] text-[var(--cf-accent-text)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Send / Save to CreatorFlow Tools */}
            <div className="pt-3 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[var(--cf-text-muted)] me-1">
                Apply to workspace:
              </span>
              {activeTool.recommendedTargets.map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => handleTransfer(target)}
                  className="min-h-[36px] rounded-lg border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] hover:opacity-90 px-3 py-1.5 text-xs font-medium text-[var(--cf-primary-text)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {TRANSFER_LABELS[target]}
                </button>
              ))}
            </div>

            {/* Follow-up Prompts */}
            {result.followUpPrompts.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-[var(--cf-text-muted)]">Follow up:</span>
                {result.followUpPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setInputText(prompt);
                      runSelectedTool(prompt);
                    }}
                    className="min-h-[34px] rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-accent-border)] px-2.5 py-1 text-[11px] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
