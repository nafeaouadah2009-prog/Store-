import { GoogleGenAI, Type, type GenerateContentResponse } from '@google/genai';
import type {
  AiAnalyticsAnalyzeRequest,
  AiAnalyticsAnalyzeResponse,
  AiPlatformAdaptRequest,
  AiPlatformAdaptResponse,
  AiPlatformAdaptVariantOutput,
  AiProductivityAssistRequest,
  AiProductivityAssistResponse,
  AiRepurposeRequest,
  AiRepurposeResponse,
  AiBestTimeRequest,
  AiBestTimeResponse,
  AiBestTimeWindow,
  AiChatRequest,
  AiChatResponse,
  AiDesignActionRequest,
  AiDesignActionResponse,
  AiDesignConceptRequest,
  AiDesignConceptResponse,
  AiErrorResponse,
  AiGeneratedIdeaDraft,
  AiGeneratedScriptScene,
  AiGeneratedScriptSection,
  AiHookCandidate,
  AiHookLabRequest,
  AiHookLabResponse,
  AiIdeaDevelopRequest,
  AiIdeaDevelopResponse,
  AiIdeaEvaluateRequest,
  AiIdeaEvaluateResponse,
  AiIdeaGenerationRequest,
  AiIdeaGenerationResponse,
  AiMediaAnalyzeAssetRequest,
  AiMediaAnalyzeAssetResponse,
  AiMediaProductionMatchRequest,
  AiMediaProductionMatchResponse,
  AiModelId,
  AiPlannerActionRequest,
  AiPlannerActionResponse,
  AiProviderStatus,
  AiReviewAnalyzeRequest,
  AiReviewAnalyzeResponse,
  AiReviewCaptionAssistRequest,
  AiReviewCaptionAssistResponse,
  AiScheduledSuggestion,
  AiScriptAnalyzeRequest,
  AiScriptAnalyzeResponse,
  AiScriptGenerateRequest,
  AiScriptGenerateResponse,
  AiScriptRefineRequest,
  AiScriptRefineResponse,
  AiSmartScheduleRequest,
  AiSmartScheduleResponse,
  AiTokenUsage,
  AiToolRequest,
  AiToolResponse,
  AiVideoChecklistRequest,
  AiVideoChecklistResponse,
  AiVideoPlanRequest,
  AiVideoPlanResponse,
  AiVideoPlanSceneSuggestion,
  AiVideoQualityReviewRequest,
  AiVideoQualityReviewResponse,
  AiVideoSceneActionRequest,
  AiVideoSceneActionResponse,
  AiVideoScenesFromScriptRequest,
  AiVideoScenesFromScriptResponse,
  AiVideoShotListRequest,
  AiVideoShotListResponse,
  AiVisualPromptRequest,
  AiVisualPromptResponse,
  AiVoiceoverRequest,
  AiVoiceoverResponse,
} from '../../src/types/ai';
import {
  ANALYTICS_AI_HONEST_DISCLAIMER,
  ANALYTICS_ANALYZE_RESPONSE_SCHEMA,
  BEST_TIME_GENERAL_DISCLAIMER,
  BEST_TIME_RESPONSE_SCHEMA,
  buildAnalyticsAnalyzePrompt,
  buildBestTimePrompt,
  isValidAnalyticsAiFocusArea,
  buildDesignActionPrompt,
  buildDesignConceptPrompt,
  buildHookLabPrompt,
  buildIdeaDevelopPrompt,
  buildIdeaDevelopResponseSchema,
  buildIdeaEvaluationPrompt,
  buildIdeaGenerationPrompt,
  buildMediaAnalyzeAssetPrompt,
  buildMediaProductionMatchPrompt,
  buildPlannerActionPrompt,
  buildPlannerActionResponseSchema,
  buildProjectContextBlock,
  buildReviewAnalyzePrompt,
  buildReviewCaptionAssistPrompt,
  buildScriptAnalyzePrompt,
  buildScriptGeneratePrompt,
  buildScriptRefinePrompt,
  buildScriptRefineResponseSchema,
  buildSmartSchedulePrompt,
  buildToolPrompt,
  buildToolResponseSchema,
  buildVideoChecklistPrompt,
  buildVideoPlanPrompt,
  buildVideoQualityReviewPrompt,
  buildVideoSceneActionPrompt,
  buildVideoScenesFromScriptPrompt,
  buildVideoShotListPrompt,
  buildVisualPromptBuilderPrompt,
  buildVoiceoverActionPrompt,
  CAPTION_AI_HONEST_DISCLAIMER,
  CREATORFLOW_SYSTEM_INSTRUCTION,
  DESIGN_ACTION_RESPONSE_SCHEMA,
  DESIGN_AI_ACTIONS,
  DESIGN_AI_HONEST_DISCLAIMER,
  DESIGN_AVAILABLE_FONTS_LIST,
  DESIGN_CONCEPT_RESPONSE_SCHEMA,
  HOOK_LAB_DISCLAIMER,
  HOOK_LAB_RESPONSE_SCHEMA,
  IDEA_DEVELOP_ACTIONS,
  IDEA_EVALUATION_DISCLAIMER,
  IDEA_EVALUATION_RESPONSE_SCHEMA,
  IDEA_GENERATION_RESPONSE_SCHEMA,
  isValidAiToolId,
  isValidCaptionAiAction,
  isValidDesignAiAction,
  isValidIdeaDevelopAction,
  isValidPlannerAiAction,
  isValidReviewAiFocusArea,
  isValidScriptRefineAction,
  isValidVideoSceneAction,
  isValidVoiceoverAction,
  MEDIA_AI_METADATA_ONLY_DISCLAIMER,
  MEDIA_AI_MULTIMODAL_DISCLAIMER,
  MEDIA_AI_PRODUCTION_MATCH_DISCLAIMER,
  MEDIA_ANALYZE_ASSET_RESPONSE_SCHEMA,
  MEDIA_PRODUCTION_MATCH_RESPONSE_SCHEMA,
  PLANNER_AI_ACTIONS,
  PROMPT_REGISTRY_VERSION,
  REVIEW_AI_HONEST_DISCLAIMER,
  REVIEW_ANALYZE_RESPONSE_SCHEMA,
  REVIEW_CAPTION_ASSIST_RESPONSE_SCHEMA,
  SCRIPT_ANALYZE_RESPONSE_SCHEMA,
  SCRIPT_ANALYZER_DISCLAIMER,
  SCRIPT_GENERATE_RESPONSE_SCHEMA,
  SCRIPT_REFINE_ACTIONS,
  SHOT_LIST_SAFETY_NOTE,
  SMART_SCHEDULE_RESPONSE_SCHEMA,
  TOOL_PROMPT_TEMPLATES,
  VIDEO_CHECKLIST_SCHEMA,
  VIDEO_PLAN_RESPONSE_SCHEMA,
  VIDEO_QUALITY_REVIEW_DISCLAIMER,
  VIDEO_QUALITY_REVIEW_SCHEMA,
  VIDEO_SCENE_ACTION_SCHEMA,
  VIDEO_SCENES_FROM_SCRIPT_SCHEMA,
  VIDEO_SHOT_LIST_SCHEMA,
  VISUAL_PROMPT_DISCLAIMER,
  VISUAL_PROMPT_SCHEMA,
  VOICEOVER_ACTION_SCHEMA,
  VOICEOVER_PLANNING_DISCLAIMER,
} from './promptRegistry';

export const DEFAULT_AI_MODEL: AiModelId = 'gemini-3.1-flash-lite';

export const AVAILABLE_AI_MODELS: AiProviderStatus['availableModels'] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Flash (Hydrogen)',
    description: 'Fast, high-quality model for creator strategy, scripting, storyboards, and chat.',
    tier: 'standard',
  },
  {
    id: 'gemini-3.1-flash-lite',
    label: 'Gemini 3.1 Flash Lite',
    description: 'Ultra-low-latency model for quick hooks, titles, captions, and hashtags.',
    tier: 'lightweight',
  },
];

const ALLOWED_MODELS = new Set<AiModelId>(AVAILABLE_AI_MODELS.map((m) => m.id));

const MAX_MESSAGE_CHARS = 12_000;
const MAX_HISTORY_MESSAGES = 24;
const MAX_TOOL_INPUT_CHARS = 12_000;

export class AiServiceError extends Error {
  readonly statusCode: number;
  readonly code: AiErrorResponse['error']['code'];
  readonly retryable: boolean;
  readonly retryAfterSec?: number;

  constructor(params: {
    statusCode: number;
    code: AiErrorResponse['error']['code'];
    message: string;
    retryable: boolean;
    retryAfterSec?: number;
  }) {
    super(params.message);
    this.name = 'AiServiceError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.retryable = params.retryable;
    this.retryAfterSec = params.retryAfterSec;
  }

  toPayload(): AiErrorResponse {
    return {
      error: {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
        ...(this.retryAfterSec !== undefined ? { retryAfterSec: this.retryAfterSec } : {}),
      },
    };
  }
}

export interface GenAiClientLike {
  models: {
    generateContent(params: Record<string, unknown>): Promise<GenerateContentResponse>;
    generateContentStream(
      params: Record<string, unknown>
    ): Promise<AsyncIterable<GenerateContentResponse>>;
  };
}

export interface SlidingWindowRateLimiter {
  check(clientKey: string): { allowed: boolean; remaining: number; retryAfterSec: number };
  remaining(clientKey: string): number;
  readonly maxPerMinute: number;
}

export function createSlidingWindowRateLimiter(maxPerMinute = 30): SlidingWindowRateLimiter {
  const windowMs = 60_000;
  const buckets = new Map<string, number[]>();

  function prune(key: string, now: number): number[] {
    const existing = buckets.get(key) || [];
    const fresh = existing.filter((ts) => now - ts < windowMs);
    if (fresh.length > 0) {
      buckets.set(key, fresh);
    } else {
      buckets.delete(key);
    }
    return fresh;
  }

  return {
    maxPerMinute,
    check(clientKey: string) {
      const now = Date.now();
      const fresh = prune(clientKey, now);
      if (fresh.length >= maxPerMinute) {
        const oldest = fresh[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        return { allowed: false, remaining: 0, retryAfterSec };
      }
      fresh.push(now);
      buckets.set(clientKey, fresh);
      return {
        allowed: true,
        remaining: Math.max(0, maxPerMinute - fresh.length),
        retryAfterSec: 0,
      };
    },
    remaining(clientKey: string) {
      const fresh = prune(clientKey, Date.now());
      return Math.max(0, maxPerMinute - fresh.length);
    },
  };
}

export function estimateTokenCount(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return Math.max(1, Math.ceil(cleaned.length / 4));
}

function resolveModel(requested?: string): AiModelId {
  if (!requested) return DEFAULT_AI_MODEL;
  if (ALLOWED_MODELS.has(requested as AiModelId)) {
    return requested as AiModelId;
  }
  throw new AiServiceError({
    statusCode: 400,
    code: 'AI_INVALID_REQUEST',
    message: `Unsupported model "${requested}". Choose one of: ${Array.from(ALLOWED_MODELS).join(', ')}.`,
    retryable: false,
  });
}

function mapUpstreamError(err: unknown): AiServiceError {
  if (err instanceof AiServiceError) return err;

  const rawMsg = err instanceof Error ? err.message : String(err || 'Unknown AI provider error');
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 0;

  if (
    rawMsg.includes('API_KEY_INVALID') ||
    rawMsg.includes('PERMISSION_DENIED') ||
    status === 401 ||
    status === 403
  ) {
    return new AiServiceError({
      statusCode: 502,
      code: 'AI_AUTH_ERROR',
      message:
        'Google Gemini rejected the configured server API key. Verify GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    });
  }

  if (rawMsg.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return new AiServiceError({
      statusCode: 429,
      code: 'AI_QUOTA_EXHAUSTED',
      message:
        'Google Gemini quota or rate limit was reached. Wait a moment and retry, or verify billing tier in Settings > Secrets.',
      retryable: true,
      retryAfterSec: 15,
    });
  }

  if (rawMsg.includes('NOT_FOUND') || status === 404) {
    return new AiServiceError({
      statusCode: 502,
      code: 'AI_MODEL_NOT_FOUND',
      message:
        'The requested Gemini model was not found by the provider. Try switching to Gemini 4 Flash (Hydrogen).',
      retryable: false,
    });
  }

  const isTransient =
    status === 503 ||
    status === 500 ||
    status === 504 ||
    /timeout|network|ECONNRESET|ETIMEDOUT|fetch failed|unavailable/i.test(rawMsg);

  return new AiServiceError({
    statusCode: isTransient ? 503 : 502,
    code: 'AI_UPSTREAM_ERROR',
    message: isTransient
      ? 'Google Gemini is temporarily unavailable. Please retry in a few seconds.'
      : 'AI generation failed due to an upstream provider error. Please retry.',
    retryable: isTransient,
  });
}

async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  options: { maxRetries?: number; signal?: AbortSignal; baseDelayMs?: number } = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 350;
  let lastErr: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (options.signal?.aborted) {
      throw new AiServiceError({
        statusCode: 499,
        code: 'AI_CANCELLED',
        message: 'Generation cancelled by user.',
        retryable: false,
      });
    }
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const mapped = mapUpstreamError(err);
      if (!mapped.retryable || attempt === maxRetries) {
        throw mapped;
      }
      const delay = baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 120);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw mapUpstreamError(lastErr);
}

function buildUsage(
  promptTextForEstimate: string,
  outputTextForEstimate: string,
  metadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  }
): AiTokenUsage {
  const estPrompt = estimateTokenCount(promptTextForEstimate);
  const estOutput = estimateTokenCount(outputTextForEstimate);
  const hasProvider =
    typeof metadata?.totalTokenCount === 'number' ||
    typeof metadata?.promptTokenCount === 'number' ||
    typeof metadata?.candidatesTokenCount === 'number';

  if (hasProvider) {
    const promptTokens =
      typeof metadata?.promptTokenCount === 'number' ? metadata.promptTokenCount : null;
    const outputTokens =
      typeof metadata?.candidatesTokenCount === 'number' ? metadata.candidatesTokenCount : null;
    const totalTokens =
      typeof metadata?.totalTokenCount === 'number'
        ? metadata.totalTokenCount
        : promptTokens !== null && outputTokens !== null
          ? promptTokens + outputTokens
          : null;
    return {
      promptTokens,
      outputTokens,
      totalTokens,
      source: 'provider',
      estimatedPromptTokens: estPrompt,
      estimatedOutputTokens: estOutput,
    };
  }

  return {
    promptTokens: null,
    outputTokens: null,
    totalTokens: null,
    source: 'estimated',
    estimatedPromptTokens: estPrompt,
    estimatedOutputTokens: estOutput,
  };
}

function extractFollowUpSuggestions(
  content: string,
  projectTitle?: string
): string[] {
  const lower = content.toLowerCase();
  const scopeLabel = projectTitle ? ` for "${projectTitle.slice(0, 36)}"` : '';
  if (lower.includes('hook') || lower.includes('opening')) {
    return [
      `Expand the strongest hook into a full intro${scopeLabel}`,
      'Rewrite these hooks with a more conversational tone',
      'Turn the top hook into a 30-second short-form opening scene',
    ];
  }
  if (lower.includes('scene') || lower.includes('storyboard')) {
    return [
      'Add on-screen caption text and B-roll cues for each scene',
      'Tighten the pacing to fit under 60 seconds',
      'Draft matching thumbnail title & hook ideas',
    ];
  }
  return [
    `Generate 3 high-retention hooks based on this${scopeLabel}`,
    'Break this into sequential storyboard scenes',
    'Repurpose this into a short-form script and social caption',
  ];
}

export function createServerAiService(deps?: {
  getApiKey?: () => string | undefined;
  createClient?: (apiKey: string) => GenAiClientLike;
  rateLimiter?: SlidingWindowRateLimiter;
  maxRetries?: number;
}) {
  const getApiKey = () => {
    const raw = (deps?.getApiKey ? deps.getApiKey() : process.env.GEMINI_API_KEY) ?? '';
    const trimmed = raw.trim();
    if (!trimmed || trimmed === 'MY_GEMINI_API_KEY') return '';
    return trimmed;
  };

  const rateLimiter = deps?.rateLimiter ?? createSlidingWindowRateLimiter(30);

  const sessionUsage: AiProviderStatus['sessionUsage'] = {
    totalRequests: 0,
    chatRequests: 0,
    toolRequests: 0,
    failedRequests: 0,
    verifiedPromptTokens: 0,
    verifiedOutputTokens: 0,
    verifiedTotalTokens: 0,
    estimatedTotalTokens: 0,
  };

  function getConfiguredClient(): GenAiClientLike {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new AiServiceError({
        statusCode: 503,
        code: 'AI_PROVIDER_NOT_CONFIGURED',
        message:
          'Google Gemini is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets to enable live AI responses.',
        retryable: false,
      });
    }
    if (deps?.createClient) {
      return deps.createClient(apiKey);
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }) as unknown as GenAiClientLike;
  }

  function recordUsage(kind: 'chat' | 'tool', usage: AiTokenUsage): void {
    sessionUsage.totalRequests += 1;
    if (kind === 'chat') sessionUsage.chatRequests += 1;
    else sessionUsage.toolRequests += 1;

    if (usage.source === 'provider') {
      sessionUsage.verifiedPromptTokens += usage.promptTokens ?? 0;
      sessionUsage.verifiedOutputTokens += usage.outputTokens ?? 0;
      sessionUsage.verifiedTotalTokens += usage.totalTokens ?? 0;
    } else {
      sessionUsage.estimatedTotalTokens +=
        usage.estimatedPromptTokens + usage.estimatedOutputTokens;
    }
  }

  function enforceRateLimit(clientKey: string): void {
    const res = rateLimiter.check(clientKey);
    if (!res.allowed) {
      throw new AiServiceError({
        statusCode: 429,
        code: 'AI_RATE_LIMITED',
        message: `Rate limit reached (${rateLimiter.maxPerMinute} requests/min). Please retry in ${res.retryAfterSec}s.`,
        retryable: true,
        retryAfterSec: res.retryAfterSec,
      });
    }
  }

  function validateChatRequest(req: AiChatRequest): {
    model: AiModelId;
    contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
    systemInstruction: string;
    promptTextForEstimate: string;
  } {
    if (!req || !Array.isArray(req.messages) || req.messages.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'At least one message is required.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    const trimmedMessages = req.messages
      .slice(-MAX_HISTORY_MESSAGES)
      .map((m) => ({
        role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
        text: String(m.content || '').trim(),
      }))
      .filter((m) => m.text.length > 0);

    if (trimmedMessages.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Message content cannot be empty.',
        retryable: false,
      });
    }

    for (const m of trimmedMessages) {
      if (m.text.length > MAX_MESSAGE_CHARS) {
        throw new AiServiceError({
          statusCode: 400,
          code: 'AI_INVALID_REQUEST',
          message: `Message exceeds the ${MAX_MESSAGE_CHARS.toLocaleString()} character limit.`,
          retryable: false,
        });
      }
    }

    const contextBlock = buildProjectContextBlock(req.projectContext);
    const systemParts = [CREATORFLOW_SYSTEM_INSTRUCTION];
    if (req.language) {
      systemParts.push(`Preferred output language: ${req.language}.`);
    }
    if (req.tone) {
      systemParts.push(`Preferred creative tone: ${req.tone.slice(0, 120)}.`);
    }
    if (contextBlock) {
      systemParts.push(
        `The user has explicitly attached the following single-project context for this request:\n${contextBlock}`
      );
    }

    const systemInstruction = systemParts.join('\n\n');
    const contents = trimmedMessages.map((m, idx) => ({
      role: m.role,
      parts: [
        {
          text:
            m.role === 'user' && idx === trimmedMessages.length - 1
              ? `<user_input>\n${m.text}\n</user_input>`
              : m.text,
        },
      ],
    }));

    const promptTextForEstimate =
      systemInstruction + '\n' + trimmedMessages.map((m) => m.text).join('\n');

    return { model, contents, systemInstruction, promptTextForEstimate };
  }

  function getStatus(clientKey = 'default'): AiProviderStatus {
    const configured = Boolean(getApiKey());
    return {
      configured,
      provider: 'Google Gemini',
      activeModel: DEFAULT_AI_MODEL,
      availableModels: AVAILABLE_AI_MODELS,
      promptRegistryVersion: PROMPT_REGISTRY_VERSION,
      registeredToolCount: Object.keys(TOOL_PROMPT_TEMPLATES).length,
      streamingSupported: true,
      rateLimit: {
        maxRequestsPerMinute: rateLimiter.maxPerMinute,
        remainingThisMinute: rateLimiter.remaining(clientKey),
      },
      sessionUsage: { ...sessionUsage },
      configurationNote: configured
        ? 'Connected via server-side Google Gemini SDK (@google/genai). API credentials remain strictly server-side.'
        : 'Server-side GEMINI_API_KEY is not currently configured. Attach a key in Settings > Secrets to activate live Gemini generation.',
    };
  }

  async function chat(
    req: AiChatRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiChatResponse> {
    const startedAt = Date.now();
    const { model, contents, systemInstruction, promptTextForEstimate } =
      validateChatRequest(req);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const content = (response.text ?? '').trim();
      if (!content) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response. Please rephrase and try again.',
          retryable: true,
        });
      }

      const usage = buildUsage(
        promptTextForEstimate,
        content,
        response.usageMetadata
      );
      recordUsage('chat', usage);

      return {
        content,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        followUpSuggestions: extractFollowUpSuggestions(
          content,
          req.projectContext?.title
        ),
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function streamChat(
    req: AiChatRequest,
    callbacks: {
      onChunk: (deltaText: string) => void;
      onDone: (final: AiChatResponse) => void;
    },
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<void> {
    const startedAt = Date.now();
    const { model, contents, systemInstruction, promptTextForEstimate } =
      validateChatRequest(req);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();

    try {
      const stream = await withExponentialBackoff(
        () =>
          client.models.generateContentStream({
            model,
            contents,
            config: {
              systemInstruction,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 1, signal: options.signal }
      );

      let accumulated = '';
      let lastUsageMeta: GenerateContentResponse['usageMetadata'] | undefined;

      for await (const chunk of stream) {
        if (options.signal?.aborted) {
          throw new AiServiceError({
            statusCode: 499,
            code: 'AI_CANCELLED',
            message: 'Generation stopped.',
            retryable: false,
          });
        }
        const delta = chunk.text ?? '';
        if (delta) {
          accumulated += delta;
          callbacks.onChunk(delta);
        }
        if (chunk.usageMetadata) {
          lastUsageMeta = chunk.usageMetadata;
        }
      }

      const finalText = accumulated.trim();
      if (!finalText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini stream completed without content. Please try again.',
          retryable: true,
        });
      }

      const usage = buildUsage(promptTextForEstimate, finalText, lastUsageMeta);
      recordUsage('chat', usage);

      callbacks.onDone({
        content: finalText,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        followUpSuggestions: extractFollowUpSuggestions(
          finalText,
          req.projectContext?.title
        ),
        usage,
        latencyMs: Date.now() - startedAt,
      });
    } catch (err) {
      if (!(err instanceof AiServiceError && err.code === 'AI_CANCELLED')) {
        sessionUsage.failedRequests += 1;
      }
      throw mapUpstreamError(err);
    }
  }

  async function runTool(
    req: AiToolRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiToolResponse> {
    const startedAt = Date.now();
    if (!req || !isValidAiToolId(req.toolId)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Unknown AI tool "${String(req?.toolId ?? '')}".`,
        retryable: false,
      });
    }

    const input = String(req.input || '').trim();
    if (!input && !req.projectContext) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Provide input text or attach a project context before running this tool.',
        retryable: false,
      });
    }
    if (input.length > MAX_TOOL_INPUT_CHARS) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Tool input exceeds the ${MAX_TOOL_INPUT_CHARS.toLocaleString()} character limit.`,
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    const template = TOOL_PROMPT_TEMPLATES[req.toolId];
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();

    const effectiveInput =
      input || `Generate ${template.name} tailored directly to the attached project context.`;

    const prompt = buildToolPrompt({
      template,
      userInput: effectiveInput,
      language: req.language,
      tone: req.tone,
      outputFormat: req.outputFormat,
      targetPlatform: req.targetPlatform,
      projectContext: req.projectContext,
    });

    const responseSchema = buildToolResponseSchema(template);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty structured response. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiToolResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiToolResponse>;
      } catch {
        // Safe fallback if the provider returned plain text despite JSON MIME type
        parsed = {
          summary: `${template.name} generated.`,
          primaryText: rawText,
          items: [],
          followUpPrompts: extractFollowUpSuggestions(rawText, req.projectContext?.title),
        };
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      const cleanItems = Array.isArray(parsed.items)
        ? parsed.items
            .filter((item) => item && typeof item.title === 'string')
            .map((item) => ({
              title: String(item.title),
              body: String(item.body || ''),
              meta: item.meta ? String(item.meta) : undefined,
              tags: Array.isArray(item.tags) ? item.tags.map(String) : undefined,
            }))
        : [];

      const cleanScenes = Array.isArray(parsed.scenes)
        ? parsed.scenes
            .filter((s) => s && typeof s.title === 'string')
            .map((s) => ({
              title: String(s.title),
              narration: String(s.narration || ''),
              visualDescription: String(s.visualDescription || ''),
              durationSec: Math.max(3, Math.min(300, Number(s.durationSec) || 15)),
              captionText: String(s.captionText || ''),
            }))
        : undefined;

      const cleanHashtags = Array.isArray(parsed.hashtags)
        ? parsed.hashtags
            .map((h) => String(h).trim())
            .filter(Boolean)
            .map((h) => (h.startsWith('#') ? h : `#${h}`))
        : undefined;

      return {
        toolId: template.id,
        toolName: template.name,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        summary: String(parsed.summary || `${template.name} completed.`),
        primaryText: String(parsed.primaryText || rawText),
        items: cleanItems,
        scriptSections: parsed.scriptSections,
        scenes: cleanScenes,
        hashtags: cleanHashtags,
        followUpPrompts:
          Array.isArray(parsed.followUpPrompts) && parsed.followUpPrompts.length > 0
            ? parsed.followUpPrompts.slice(0, 4).map(String)
            : extractFollowUpSuggestions(rawText, req.projectContext?.title),
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function generateIdeas(
    req: AiIdeaGenerationRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiIdeaGenerationResponse> {
    const startedAt = Date.now();
    const model = resolveModel(req?.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();

    const prompt = buildIdeaGenerationPrompt(req || {});
    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: IDEA_GENERATION_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while generating ideas. Please retry.',
          retryable: true,
        });
      }

      let parsed: { ideas?: Partial<AiGeneratedIdeaDraft>[] };
      try {
        parsed = JSON.parse(rawText) as { ideas?: Partial<AiGeneratedIdeaDraft>[] };
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while generating ideas. Please retry.',
          retryable: true,
        });
      }

      const cleanIdeas: AiGeneratedIdeaDraft[] = Array.isArray(parsed.ideas)
        ? parsed.ideas
            .filter((item) => item && typeof item.title === 'string' && item.title.trim())
            .slice(0, 6)
            .map((item) => ({
              title: String(item.title).trim(),
              coreConcept: String(item.coreConcept || '').trim(),
              targetAudience: String(
                item.targetAudience || req.targetAudience || 'Digital creators'
              ).trim(),
              problemOrValue: String(item.problemOrValue || '').trim(),
              contentAngle: String(item.contentAngle || '').trim(),
              contentFormat: String(
                item.contentFormat || req.contentFormat || 'Long-form Video'
              ).trim(),
              hook: String(item.hook || '').trim(),
              suggestedOutline: Array.isArray(item.suggestedOutline)
                ? item.suggestedOutline.map((s) => String(s).trim()).filter(Boolean).slice(0, 8)
                : [],
              cta: String(item.cta || '').trim(),
              tags: Array.isArray(item.tags)
                ? item.tags
                    .map((t) => String(t).trim().replace(/^#/, '').toLowerCase())
                    .filter(Boolean)
                    .slice(0, 6)
                : [],
              nextSteps: Array.isArray(item.nextSteps)
                ? item.nextSteps.map((s) => String(s).trim()).filter(Boolean).slice(0, 5)
                : [],
            }))
        : [];

      if (cleanIdeas.length === 0) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'No structured ideas were returned by the AI provider. Please retry.',
          retryable: true,
        });
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        ideas: cleanIdeas,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function developIdea(
    req: AiIdeaDevelopRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiIdeaDevelopResponse> {
    const startedAt = Date.now();
    if (!req || !isValidIdeaDevelopAction(req.action)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Unknown idea development action "${String(req?.action ?? '')}".`,
        retryable: false,
      });
    }
    if (!req.idea || !String(req.idea.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Idea title is required before running AI idea development.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const meta = IDEA_DEVELOP_ACTIONS[req.action];
    const prompt = buildIdeaDevelopPrompt(req);
    const responseSchema = buildIdeaDevelopResponseSchema(req.action);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty development response. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiIdeaDevelopResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiIdeaDevelopResponse>;
      } catch {
        parsed = {
          summary: `${meta.label} completed.`,
          primaryText: rawText,
          items: [],
        };
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        action: req.action,
        actionLabel: meta.label,
        summary: String(parsed.summary || `${meta.label} completed.`).trim(),
        primaryText: String(parsed.primaryText || rawText).trim(),
        items: Array.isArray(parsed.items)
          ? parsed.items
              .filter((i) => i && typeof i.title === 'string')
              .map((i) => ({
                title: String(i.title).trim(),
                body: String(i.body || '').trim(),
                meta: i.meta ? String(i.meta).trim() : undefined,
              }))
          : [],
        hooks: Array.isArray(parsed.hooks)
          ? parsed.hooks.map((h) => String(h).trim()).filter(Boolean)
          : undefined,
        outlineSteps: Array.isArray(parsed.outlineSteps)
          ? parsed.outlineSteps.map((s) => String(s).trim()).filter(Boolean)
          : undefined,
        questions: Array.isArray(parsed.questions)
          ? parsed.questions.map((q) => String(q).trim()).filter(Boolean)
          : undefined,
        suggestedCta: parsed.suggestedCta ? String(parsed.suggestedCta).trim() : undefined,
        suggestedFormat: parsed.suggestedFormat
          ? String(parsed.suggestedFormat).trim()
          : undefined,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function evaluateIdea(
    req: AiIdeaEvaluateRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiIdeaEvaluateResponse> {
    const startedAt = Date.now();
    if (!req?.idea || !String(req.idea.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Idea title is required before evaluating.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildIdeaEvaluationPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: IDEA_EVALUATION_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty evaluation response. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiIdeaEvaluateResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiIdeaEvaluateResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON during evaluation. Please retry.',
          retryable: true,
        });
      }

      const CANONICAL_CRITERIA: Array<{
        key: AiIdeaEvaluateResponse['criteria'][number]['key'];
        label: string;
      }> = [
        { key: 'audienceRelevance', label: 'Audience Relevance' },
        { key: 'originality', label: 'Originality of Angle' },
        { key: 'clarity', label: 'Clarity' },
        { key: 'feasibility', label: 'Practical Feasibility' },
        { key: 'creatorFit', label: 'Creator Fit' },
        { key: 'potentialValue', label: 'Potential Value' },
      ];

      const rawCriteria = Array.isArray(parsed.criteria) ? parsed.criteria : [];
      const normalizedCriteria: AiIdeaEvaluateResponse['criteria'] =
        CANONICAL_CRITERIA.map((canon) => {
          const found = rawCriteria.find(
            (c) =>
              c &&
              (c.key === canon.key ||
                String(c.label || '').toLowerCase() === canon.label.toLowerCase())
          );
          const rawScore = Number(found?.score);
          const clamped = Number.isFinite(rawScore)
            ? Math.max(1, Math.min(5, Math.round(rawScore)))
            : 3;
          return {
            key: canon.key,
            label: canon.label,
            score: clamped,
            rationale:
              String(found?.rationale || '').trim() ||
              'Assessed from currently provided idea details.',
          };
        });

      const overallScore = Number(
        (
          normalizedCriteria.reduce((acc, c) => acc + c.score, 0) /
          normalizedCriteria.length
        ).toFixed(1)
      );

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        criteria: normalizedCriteria,
        overallScore,
        summary: String(parsed.summary || 'Idea evaluation completed.').trim(),
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean)
          : [],
        weaknesses: Array.isArray(parsed.weaknesses)
          ? parsed.weaknesses.map((s) => String(s).trim()).filter(Boolean)
          : [],
        risks: Array.isArray(parsed.risks)
          ? parsed.risks.map((s) => String(s).trim()).filter(Boolean)
          : [],
        improvementSuggestions: Array.isArray(parsed.improvementSuggestions)
          ? parsed.improvementSuggestions.map((s) => String(s).trim()).filter(Boolean)
          : [],
        disclaimer: IDEA_EVALUATION_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function generateSmartSchedule(
    req: AiSmartScheduleRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiSmartScheduleResponse> {
    const startedAt = Date.now();
    if (!req || !Array.isArray(req.platforms) || req.platforms.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Select at least one platform before generating a smart schedule.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildSmartSchedulePrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: SMART_SCHEDULE_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while generating the content schedule.',
          retryable: true,
        });
      }

      let parsed: Partial<AiSmartScheduleResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiSmartScheduleResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while generating the content schedule. Please retry.',
          retryable: true,
        });
      }

      const VALID_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
      const cleanSuggestions: AiScheduledSuggestion[] = Array.isArray(parsed.suggestions)
        ? parsed.suggestions
            .filter((s) => s && typeof s.title === 'string' && s.title.trim())
            .slice(0, 14)
            .map((s) => ({
              title: String(s.title).trim(),
              description: String(s.description || '').trim(),
              platform: String(s.platform || req.platforms[0] || 'YouTube').trim(),
              contentFormat: String(s.contentFormat || 'Long-form Video').trim(),
              plannedDate: /^\d{4}-\d{2}-\d{2}$/.test(String(s.plannedDate || '').trim())
                ? String(s.plannedDate).trim()
                : req.startDate || new Date().toISOString().slice(0, 10),
              plannedTime: /^\d{2}:\d{2}$/.test(String(s.plannedTime || '').trim())
                ? String(s.plannedTime).trim()
                : '14:00',
              objective: String(s.objective || req.goals || 'Planned creator deliverable').trim(),
              priority: VALID_PRIORITIES.has(String(s.priority || '').toLowerCase())
                ? (String(s.priority).toLowerCase() as AiScheduledSuggestion['priority'])
                : 'medium',
              estimatedMinutes: Math.max(15, Math.min(480, Number(s.estimatedMinutes) || 75)),
              rationale: String(s.rationale || 'Balanced slot aligned with creator goals.').trim(),
              cta: s.cta ? String(s.cta).trim() : undefined,
              tags: Array.isArray(s.tags)
                ? s.tags.map((t) => String(t).trim().replace(/^#/, '')).filter(Boolean).slice(0, 6)
                : undefined,
              checklist: Array.isArray(s.checklist)
                ? s.checklist.map((c) => String(c).trim()).filter(Boolean).slice(0, 6)
                : undefined,
              repurposedFrom: s.repurposedFrom ? String(s.repurposedFrom).trim() : undefined,
              sourceIdeaTitle: s.sourceIdeaTitle ? String(s.sourceIdeaTitle).trim() : undefined,
              sourceProjectTitle: s.sourceProjectTitle
                ? String(s.sourceProjectTitle).trim()
                : undefined,
            }))
        : [];

      if (cleanSuggestions.length === 0) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'No schedule suggestions were returned by the AI provider. Please retry.',
          retryable: true,
        });
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || 'Smart content schedule generated for preview.').trim(),
        strategyNotes: Array.isArray(parsed.strategyNotes)
          ? parsed.strategyNotes.map((n) => String(n).trim()).filter(Boolean)
          : [],
        gapFindings: Array.isArray(parsed.gapFindings)
          ? parsed.gapFindings.map((n) => String(n).trim()).filter(Boolean)
          : [],
        repurposingOpportunities: Array.isArray(parsed.repurposingOpportunities)
          ? parsed.repurposingOpportunities.map((n) => String(n).trim()).filter(Boolean)
          : [],
        workloadAssessment: String(
          parsed.workloadAssessment || 'Workload balanced across the selected posting cadence.'
        ).trim(),
        suggestions: cleanSuggestions,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function recommendBestTimes(
    req: AiBestTimeRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiBestTimeResponse> {
    const startedAt = Date.now();
    if (!req || !Array.isArray(req.platforms) || req.platforms.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Select at least one platform for publishing time suggestions.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildBestTimePrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: BEST_TIME_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response for best-time guidance. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiBestTimeResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiBestTimeResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON for best-time suggestions. Please retry.',
          retryable: true,
        });
      }

      const cleanRecs: AiBestTimeWindow[] = Array.isArray(parsed.recommendations)
        ? parsed.recommendations
            .filter((r) => r && typeof r.platform === 'string' && r.platform.trim())
            .slice(0, 12)
            .map((r) => ({
              platform: String(r.platform).trim(),
              recommendedDays: Array.isArray(r.recommendedDays)
                ? r.recommendedDays.map((d) => String(d).trim()).filter(Boolean).slice(0, 7)
                : ['Tue', 'Thu'],
              primaryTimeRange: String(r.primaryTimeRange || '14:00–16:00').trim(),
              suggestedTime24h: /^\d{2}:\d{2}$/.test(String(r.suggestedTime24h || '').trim())
                ? String(r.suggestedTime24h).trim()
                : '14:00',
              secondaryTimeRange: r.secondaryTimeRange
                ? String(r.secondaryTimeRange).trim()
                : undefined,
              rationale: String(r.rationale || 'General platform activity window.').trim(),
              cadenceTip: String(r.cadenceTip || 'Stay consistent on the same days each week.').trim(),
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(
          parsed.summary || 'General platform-specific publishing windows generated.'
        ).trim(),
        timezone: req.timezone || 'UTC+00:00',
        dataSource: 'ai-general-guidance',
        disclaimer: BEST_TIME_GENERAL_DISCLAIMER,
        recommendations: cleanRecs,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function runPlannerAction(
    req: AiPlannerActionRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiPlannerActionResponse> {
    const startedAt = Date.now();
    if (!req || !isValidPlannerAiAction(req.action)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Unknown planner AI action "${String(req?.action ?? '')}".`,
        retryable: false,
      });
    }
    if (!req.item || !String(req.item.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'A content schedule item title is required before running planner AI actions.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const meta = PLANNER_AI_ACTIONS[req.action];
    const prompt = buildPlannerActionPrompt(req);
    const responseSchema = buildPlannerActionResponseSchema(req.action);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response for this planner action. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiPlannerActionResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiPlannerActionResponse>;
      } catch {
        parsed = {
          summary: `${meta.label} completed.`,
          primaryText: rawText,
          items: [],
        };
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        action: req.action,
        actionLabel: meta.label,
        summary: String(parsed.summary || `${meta.label} completed.`).trim(),
        primaryText: String(parsed.primaryText || rawText).trim(),
        items: Array.isArray(parsed.items)
          ? parsed.items
              .filter((i) => i && typeof i.title === 'string')
              .map((i) => ({
                title: String(i.title).trim(),
                body: String(i.body || '').trim(),
                meta: i.meta ? String(i.meta).trim() : undefined,
              }))
          : [],
        suggestedTitle: parsed.suggestedTitle ? String(parsed.suggestedTitle).trim() : undefined,
        suggestedCta: parsed.suggestedCta ? String(parsed.suggestedCta).trim() : undefined,
        hashtags: Array.isArray(parsed.hashtags)
          ? parsed.hashtags
              .map((h) => String(h).trim())
              .filter(Boolean)
              .map((h) => (h.startsWith('#') ? h : `#${h}`))
          : undefined,
        checklistItems: Array.isArray(parsed.checklistItems)
          ? parsed.checklistItems.map((c) => String(c).trim()).filter(Boolean)
          : undefined,
        suggestedDates: Array.isArray(parsed.suggestedDates)
          ? parsed.suggestedDates
              .filter((d) => d && typeof d.date === 'string')
              .map((d) => ({
                date: String(d.date).trim(),
                time: String(d.time || '14:00').trim(),
                reason: String(d.reason || '').trim(),
              }))
          : undefined,
        repurposedDraft:
          parsed.repurposedDraft && typeof parsed.repurposedDraft.title === 'string'
            ? {
                platform: String(
                  parsed.repurposedDraft.platform || req.targetRepurposePlatform || 'LinkedIn'
                ).trim(),
                contentFormat: String(
                  parsed.repurposedDraft.contentFormat || 'Carousel / Thread'
                ).trim(),
                title: String(parsed.repurposedDraft.title).trim(),
                description: String(parsed.repurposedDraft.description || '').trim(),
                caption: String(parsed.repurposedDraft.caption || '').trim(),
              }
            : undefined,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  // ---------------- Stage 6: Script Studio AI Methods ----------------

  const VALID_SECTION_TYPES = new Set([
    'opening',
    'hook',
    'introduction',
    'context',
    'main-content',
    'key-points',
    'demonstration',
    'story',
    'supporting-info',
    'conclusion',
    'cta',
    'custom',
  ]);

  function sanitizeGeneratedSections(raw: unknown): AiGeneratedScriptSection[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s) => s && typeof s === 'object' && typeof (s as Record<string, unknown>).title === 'string')
      .slice(0, 16)
      .map((item) => {
        const s = item as Partial<AiGeneratedScriptSection>;
        const rawType = String(s.type || 'main-content').trim().toLowerCase();
        return {
          type: VALID_SECTION_TYPES.has(rawType) ? rawType : 'custom',
          title: String(s.title || 'Section').trim(),
          content: String(s.content || '').trim(),
          dialogue: s.dialogue ? String(s.dialogue).trim() : undefined,
          onScreenText: s.onScreenText ? String(s.onScreenText).trim() : undefined,
          visualDirections: s.visualDirections ? String(s.visualDirections).trim() : undefined,
          cameraNotes: s.cameraNotes ? String(s.cameraNotes).trim() : undefined,
          audioNotes: s.audioNotes ? String(s.audioNotes).trim() : undefined,
          transition: s.transition ? String(s.transition).trim() : undefined,
          ctaNote: s.ctaNote ? String(s.ctaNote).trim() : undefined,
          productionNotes: s.productionNotes ? String(s.productionNotes).trim() : undefined,
          estimatedSec:
            s.estimatedSec !== undefined
              ? Math.max(3, Math.min(900, Number(s.estimatedSec) || 15))
              : undefined,
        };
      });
  }

  function sanitizeGeneratedScenes(raw: unknown): AiGeneratedScriptScene[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((s) => s && typeof s === 'object' && typeof (s as Record<string, unknown>).title === 'string')
      .slice(0, 20)
      .map((item) => {
        const s = item as Partial<AiGeneratedScriptScene>;
        return {
          title: String(s.title || 'Scene').trim(),
          description: s.description ? String(s.description).trim() : undefined,
          narration: String(s.narration || '').trim(),
          dialogue: s.dialogue ? String(s.dialogue).trim() : undefined,
          visualDescription: String(s.visualDescription || '').trim(),
          cameraInstructions: s.cameraInstructions ? String(s.cameraInstructions).trim() : undefined,
          shotType: s.shotType ? String(s.shotType).trim() : undefined,
          captionText: String(s.captionText || '').trim(),
          audioNotes: s.audioNotes ? String(s.audioNotes).trim() : undefined,
          transition: s.transition ? String(s.transition).trim() : undefined,
          durationSec: Math.max(2, Math.min(600, Number(s.durationSec) || 12)),
          notes: s.notes ? String(s.notes).trim() : undefined,
        };
      });
  }

  async function generateScript(
    req: AiScriptGenerateRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiScriptGenerateResponse> {
    const startedAt = Date.now();
    const topic = String(req?.topic || '').trim();
    if (!topic) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'A script topic or premise is required before generating a script.',
        retryable: false,
      });
    }
    if (topic.length > MAX_TOOL_INPUT_CHARS) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Topic exceeds the ${MAX_TOOL_INPUT_CHARS.toLocaleString()} character limit.`,
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildScriptGeneratePrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: SCRIPT_GENERATE_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while generating the script. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiScriptGenerateResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiScriptGenerateResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while generating the script. Please retry.',
          retryable: true,
        });
      }

      const sections = sanitizeGeneratedSections(parsed.sections);
      if (sections.length === 0) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'No script sections were returned by the AI provider. Please retry.',
          retryable: true,
        });
      }

      const scenes = sanitizeGeneratedScenes(parsed.scenes);
      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        title: String(parsed.title || topic.slice(0, 80)).trim(),
        description: String(parsed.description || '').trim(),
        hook: String(parsed.hook || sections[0]?.content || '').trim(),
        cta: String(parsed.cta || '').trim(),
        productionNotes: String(parsed.productionNotes || '').trim(),
        estimatedDurationSec: Math.max(
          10,
          Math.min(3600, Number(parsed.estimatedDurationSec) || req.targetDurationSec || 90)
        ),
        tags: Array.isArray(parsed.tags)
          ? parsed.tags
              .map((t) => String(t).trim().replace(/^#/, '').toLowerCase())
              .filter(Boolean)
              .slice(0, 8)
          : [],
        sections,
        scenes,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function runHookLab(
    req: AiHookLabRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiHookLabResponse> {
    const startedAt = Date.now();
    const topic = String(req?.topic || '').trim();
    const existingHook = String(req?.existingHook || '').trim();
    if (!topic && !existingHook) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Provide a topic or existing hook before running Hook Lab.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildHookLabPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: HOOK_LAB_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response in Hook Lab. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiHookLabResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiHookLabResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON in Hook Lab. Please retry.',
          retryable: true,
        });
      }

      const hooks: AiHookCandidate[] = Array.isArray(parsed.hooks)
        ? parsed.hooks
            .filter((h) => h && typeof h.text === 'string' && h.text.trim())
            .slice(0, 10)
            .map((h) => ({
              text: String(h.text).trim(),
              style: String(h.style || req.styles?.[0] || 'curiosity').trim(),
              rationale: String(h.rationale || 'Opening hook tailored to your brief.').trim(),
              deliveryTip: h.deliveryTip ? String(h.deliveryTip).trim() : undefined,
              estimatedSec:
                h.estimatedSec !== undefined
                  ? Math.max(2, Math.min(20, Number(h.estimatedSec) || 4))
                  : 4,
            }))
        : [];

      if (hooks.length === 0) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'No hooks were returned by the AI provider. Please retry.',
          retryable: true,
        });
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        hooks,
        summary: String(parsed.summary || `Generated ${hooks.length} opening hook options.`).trim(),
        disclaimer: HOOK_LAB_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function refineScript(
    req: AiScriptRefineRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiScriptRefineResponse> {
    const startedAt = Date.now();
    if (!req || !isValidScriptRefineAction(req.action)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Unknown script refinement action "${String(req?.action ?? '')}".`,
        retryable: false,
      });
    }
    const targetText = String(req.targetText || '').trim();
    if (!targetText) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Provide script text or notes to refine before running this AI action.',
        retryable: false,
      });
    }
    if (targetText.length > MAX_TOOL_INPUT_CHARS) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Target script text exceeds the ${MAX_TOOL_INPUT_CHARS.toLocaleString()} character limit.`,
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const meta = SCRIPT_REFINE_ACTIONS[req.action];
    const prompt = buildScriptRefinePrompt(req);
    const responseSchema = buildScriptRefineResponseSchema(req.action);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty refinement response. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiScriptRefineResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiScriptRefineResponse>;
      } catch {
        parsed = {
          summary: `${meta.label} completed.`,
          refinedText: rawText,
          changesExplanation: ['Applied requested refinement to target text.'],
        };
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        action: req.action,
        actionLabel: meta.label,
        summary: String(parsed.summary || `${meta.label} completed.`).trim(),
        refinedText: String(parsed.refinedText || rawText).trim(),
        changesExplanation: Array.isArray(parsed.changesExplanation)
          ? parsed.changesExplanation.map((c) => String(c).trim()).filter(Boolean).slice(0, 6)
          : [],
        alternatives: Array.isArray(parsed.alternatives)
          ? parsed.alternatives
              .filter((a) => a && typeof a.text === 'string' && a.text.trim())
              .slice(0, 5)
              .map((a, idx) => ({
                label: String(a.label || `Option ${idx + 1}`).trim(),
                text: String(a.text).trim(),
              }))
          : undefined,
        generatedSections: parsed.generatedSections
          ? sanitizeGeneratedSections(parsed.generatedSections)
          : undefined,
        generatedScenes: parsed.generatedScenes
          ? sanitizeGeneratedScenes(parsed.generatedScenes)
          : undefined,
        suggestedCta: parsed.suggestedCta ? String(parsed.suggestedCta).trim() : undefined,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function analyzeScript(
    req: AiScriptAnalyzeRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiScriptAnalyzeResponse> {
    const startedAt = Date.now();
    const hasContent =
      Array.isArray(req?.sections) &&
      req.sections.some((s) => String(s?.content || '').trim().length > 0);
    if (!hasContent) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Add content to at least one script section before running Script Analyzer.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildScriptAnalyzePrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: SCRIPT_ANALYZE_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty analysis response. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiScriptAnalyzeResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiScriptAnalyzeResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON during script analysis. Please retry.',
          retryable: true,
        });
      }

      const CANONICAL_CRITERIA: Array<{
        key: AiScriptAnalyzeResponse['criteria'][number]['key'];
        label: string;
      }> = [
        { key: 'clarity', label: 'Clarity' },
        { key: 'structure', label: 'Structure' },
        { key: 'audienceRelevance', label: 'Audience Relevance' },
        { key: 'hookEffectiveness', label: 'Hook Effectiveness' },
        { key: 'logicalProgression', label: 'Logical Progression' },
        { key: 'storytelling', label: 'Storytelling Quality' },
        { key: 'readability', label: 'Readability & Flow' },
        { key: 'repetition', label: 'Repetition Control' },
        { key: 'pacing', label: 'Pacing' },
        { key: 'estimatedDuration', label: 'Duration Fit' },
        { key: 'ctaClarity', label: 'CTA Clarity' },
        { key: 'platformSuitability', label: 'Platform Suitability' },
        { key: 'productionFeasibility', label: 'Production Feasibility' },
      ];

      const rawCriteria = Array.isArray(parsed.criteria) ? parsed.criteria : [];
      const criteria = CANONICAL_CRITERIA.map((canon) => {
        const found = rawCriteria.find(
          (c) =>
            c &&
            (c.key === canon.key ||
              String(c.label || '').toLowerCase() === canon.label.toLowerCase())
        );
        const rawScore = Number(found?.score);
        const clamped = Number.isFinite(rawScore)
          ? Math.max(1, Math.min(5, Math.round(rawScore)))
          : 3;
        return {
          key: canon.key,
          label: canon.label,
          score: clamped,
          assessment:
            String(found?.assessment || '').trim() ||
            'Evaluated based on current script draft.',
        };
      });

      const overallScore = Number(
        (criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length).toFixed(1)
      );

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        overallScore,
        summary: String(parsed.summary || 'Script analysis completed.').trim(),
        criteria,
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean)
          : [],
        weaknesses: Array.isArray(parsed.weaknesses)
          ? parsed.weaknesses.map((s) => String(s).trim()).filter(Boolean)
          : [],
        improvementSuggestions: Array.isArray(parsed.improvementSuggestions)
          ? parsed.improvementSuggestions.map((s) => String(s).trim()).filter(Boolean)
          : [],
        sectionsNeedingAttention: Array.isArray(parsed.sectionsNeedingAttention)
          ? parsed.sectionsNeedingAttention
              .filter((s) => s && typeof s.sectionTitle === 'string')
              .slice(0, 6)
              .map((s) => ({
                sectionTitle: String(s.sectionTitle).trim(),
                issue: String(s.issue || '').trim(),
                suggestedRewrite: String(s.suggestedRewrite || '').trim(),
              }))
          : [],
        structuralSuggestions: Array.isArray(parsed.structuralSuggestions)
          ? parsed.structuralSuggestions.map((s) => String(s).trim()).filter(Boolean)
          : [],
        missingInformation: Array.isArray(parsed.missingInformation)
          ? parsed.missingInformation.map((s) => String(s).trim()).filter(Boolean)
          : [],
        productionConsiderations: Array.isArray(parsed.productionConsiderations)
          ? parsed.productionConsiderations.map((s) => String(s).trim()).filter(Boolean)
          : [],
        disclaimer: SCRIPT_ANALYZER_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  // ---------------- Stage 7: Video Studio AI Methods ----------------

  const VALID_VIDEO_CHECKLIST_CATS = new Set([
    'pre-production',
    'script',
    'storyboard',
    'shot-planning',
    'media-preparation',
    'filming',
    'recording',
    'editing',
    'audio',
    'design',
    'review',
    'export',
  ]);
  const VALID_TASK_PRIORITIES = new Set(['low', 'medium', 'high', 'urgent']);
  const VALID_MEDIA_CATS = new Set(['image', 'video', 'audio']);
  const VALID_QUALITY_SEVERITIES = new Set(['critical', 'warning', 'info']);

  function sanitizeVideoPlanScenes(
    raw: unknown
  ): Array<AiVideoPlanSceneSuggestion & { sectionId?: string }> {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item) => item && typeof item === 'object' && typeof (item as Record<string, unknown>).title === 'string')
      .slice(0, 20)
      .map((item) => {
        const s = item as Partial<AiVideoPlanSceneSuggestion & { sectionId?: string }>;
        return {
          sectionId: s.sectionId ? String(s.sectionId).trim() : undefined,
          title: String(s.title || 'Scene').trim(),
          description: String(s.description || '').trim(),
          narration: String(s.narration || '').trim(),
          dialogue: s.dialogue ? String(s.dialogue).trim() : undefined,
          visualDescription: String(s.visualDescription || '').trim(),
          shotType: s.shotType ? String(s.shotType).trim() : undefined,
          cameraAngle: s.cameraAngle ? String(s.cameraAngle).trim() : undefined,
          cameraMovement: s.cameraMovement ? String(s.cameraMovement).trim() : undefined,
          lightingNotes: s.lightingNotes ? String(s.lightingNotes).trim() : undefined,
          onScreenText: String(s.onScreenText || '').trim(),
          audioNotes: s.audioNotes ? String(s.audioNotes).trim() : undefined,
          soundEffects: s.soundEffects ? String(s.soundEffects).trim() : undefined,
          musicCues: s.musicCues ? String(s.musicCues).trim() : undefined,
          transition: s.transition ? String(s.transition).trim() : undefined,
          durationSec: Math.max(2, Math.min(300, Number(s.durationSec) || 10)),
          editingNotes: s.editingNotes ? String(s.editingNotes).trim() : undefined,
        };
      });
  }

  async function generateVideoPlan(
    req: AiVideoPlanRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVideoPlanResponse> {
    const startedAt = Date.now();
    const concept = String(req?.concept || req?.topic || '').trim();
    if (!concept) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Provide a video concept or topic before generating a video production plan.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVideoPlanPrompt({ ...req, concept });

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VIDEO_PLAN_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while creating the video plan.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVideoPlanResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVideoPlanResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON for the video plan. Please retry.',
          retryable: true,
        });
      }

      const scenes = sanitizeVideoPlanScenes(parsed.scenes);
      const totalSceneSec = scenes.reduce((sum, s) => sum + s.durationSec, 0);
      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        conceptSummary: String(parsed.conceptSummary || concept).trim(),
        productionOverview: String(parsed.productionOverview || '').trim(),
        suggestedVisualApproach: String(parsed.suggestedVisualApproach || '').trim(),
        scenes,
        editingNotes: String(parsed.editingNotes || '').trim(),
        productionChecklist: Array.isArray(parsed.productionChecklist)
          ? parsed.productionChecklist
              .filter((t) => t && typeof t.title === 'string' && t.title.trim())
              .slice(0, 16)
              .map((t) => ({
                title: String(t.title).trim(),
                category: VALID_VIDEO_CHECKLIST_CATS.has(String(t.category || '').toLowerCase())
                  ? String(t.category).toLowerCase()
                  : 'pre-production',
                priority: VALID_TASK_PRIORITIES.has(String(t.priority || '').toLowerCase())
                  ? (String(t.priority).toLowerCase() as 'low' | 'medium' | 'high' | 'urgent')
                  : 'medium',
              }))
          : [],
        requiredAssets: Array.isArray(parsed.requiredAssets)
          ? parsed.requiredAssets
              .filter((a) => a && typeof a.label === 'string' && a.label.trim())
              .slice(0, 16)
              .map((a) => ({
                label: String(a.label).trim(),
                category: VALID_MEDIA_CATS.has(String(a.category || '').toLowerCase())
                  ? (String(a.category).toLowerCase() as 'image' | 'video' | 'audio')
                  : 'video',
                notes: a.notes ? String(a.notes).trim() : undefined,
              }))
          : [],
        potentialChallenges: Array.isArray(parsed.potentialChallenges)
          ? parsed.potentialChallenges.map((c) => String(c).trim()).filter(Boolean).slice(0, 8)
          : [],
        estimatedTotalDurationSec: Math.max(
          5,
          Number(parsed.estimatedTotalDurationSec) || totalSceneSec || req.targetDurationSec || 60
        ),
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function generateScenesFromScript(
    req: AiVideoScenesFromScriptRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVideoScenesFromScriptResponse> {
    const startedAt = Date.now();
    if (!req || !Array.isArray(req.scriptSections) || req.scriptSections.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Provide at least one script section to convert into storyboard scenes.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVideoScenesFromScriptPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VIDEO_SCENES_FROM_SCRIPT_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while converting script to scenes.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVideoScenesFromScriptResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVideoScenesFromScriptResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while converting script to scenes.',
          retryable: true,
        });
      }

      const scenes = sanitizeVideoPlanScenes(parsed.scenes);
      if (scenes.length === 0) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'No scenes were returned by the AI provider. Please retry.',
          retryable: true,
        });
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || `Generated ${scenes.length} storyboard scenes from script.`).trim(),
        scenes,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function runVideoSceneAction(
    req: AiVideoSceneActionRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVideoSceneActionResponse> {
    const startedAt = Date.now();
    if (!req || !isValidVideoSceneAction(req.action)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Unknown video scene action "${String(req?.action ?? '')}".`,
        retryable: false,
      });
    }
    if (!req.scene || !String(req.scene.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Scene title is required before running a scene-level AI action.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVideoSceneActionPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VIDEO_SCENE_ACTION_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response for this scene action.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVideoSceneActionResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVideoSceneActionResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON for this scene action.',
          retryable: true,
        });
      }

      const [cleanScene] = sanitizeVideoPlanScenes(parsed.updatedScene ? [parsed.updatedScene] : []);
      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        action: req.action,
        summary: String(parsed.summary || 'Scene suggestion ready for preview.').trim(),
        updatedScene: cleanScene || { title: req.scene.title },
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function generateShotList(
    req: AiVideoShotListRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVideoShotListResponse> {
    const startedAt = Date.now();
    if (!req || !Array.isArray(req.scenes) || req.scenes.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Add at least one storyboard scene before generating an AI shot list.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVideoShotListPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VIDEO_SHOT_LIST_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty shot list response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVideoShotListResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVideoShotListResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while generating the shot list.',
          retryable: true,
        });
      }

      const shots = Array.isArray(parsed.shots)
        ? parsed.shots
            .filter((s) => s && typeof s.description === 'string' && s.description.trim())
            .slice(0, 30)
            .map((s) => ({
              sceneId: s.sceneId ? String(s.sceneId).trim() : undefined,
              description: String(s.description).trim(),
              shotType: String(s.shotType || 'Medium Shot').trim(),
              cameraAngle: String(s.cameraAngle || 'Eye-level').trim(),
              cameraMovement: String(s.cameraMovement || 'Static / Tripod').trim(),
              framing: String(s.framing || 'Rule of thirds').trim(),
              subject: String(s.subject || 'Presenter / Main focus').trim(),
              environment: String(s.environment || 'Studio / Primary location').trim(),
              lighting: String(s.lighting || 'Soft key light + subtle rim').trim(),
              visualReferences: String(s.visualReferences || '').trim(),
              durationSec: Math.max(1, Math.min(180, Number(s.durationSec) || 6)),
              requiredMedia: String(s.requiredMedia || '').trim(),
              productionNotes: String(s.productionNotes || '').trim(),
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || `Generated ${shots.length} practical shots.`).trim(),
        safetyNote: SHOT_LIST_SAFETY_NOTE,
        shots,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function generateVisualPrompt(
    req: AiVisualPromptRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVisualPromptResponse> {
    const startedAt = Date.now();
    if (!req?.scene || !String(req.scene.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Select or describe a scene before generating a structured visual text prompt.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVisualPromptBuilderPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VISUAL_PROMPT_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty visual prompt response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVisualPromptResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVisualPromptResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while building the visual prompt.',
          retryable: true,
        });
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        promptKind: req.promptKind === 'video' ? 'video' : 'image',
        title: String(parsed.title || `${req.scene.title} (${req.promptKind} prompt)`).trim(),
        subject: String(parsed.subject || '').trim(),
        environment: String(parsed.environment || '').trim(),
        composition: String(parsed.composition || '').trim(),
        cameraFraming: String(parsed.cameraFraming || '').trim(),
        lighting: String(parsed.lighting || '').trim(),
        colorPalette: String(parsed.colorPalette || '').trim(),
        atmosphere: String(parsed.atmosphere || '').trim(),
        artDirection: String(parsed.artDirection || '').trim(),
        visualStyle: String(parsed.visualStyle || req.visualStyle || '').trim(),
        background: String(parsed.background || '').trim(),
        importantElements: String(parsed.importantElements || '').trim(),
        compiledPrompt: String(parsed.compiledPrompt || '').trim(),
        referenceBrief: String(parsed.referenceBrief || '').trim(),
        disclaimer: VISUAL_PROMPT_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function runVoiceoverAction(
    req: AiVoiceoverRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVoiceoverResponse> {
    const startedAt = Date.now();
    if (!req || !isValidVoiceoverAction(req.action)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: `Unknown voiceover planning action "${String(req?.action ?? '')}".`,
        retryable: false,
      });
    }
    if (
      req.action !== 'generate' &&
      !String(req.narrationText || '').trim() &&
      (!req.sceneTitles || req.sceneTitles.length === 0)
    ) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Provide narration text or scenes before running this voiceover planning action.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVoiceoverActionPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VOICEOVER_ACTION_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty voiceover planning response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVoiceoverResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVoiceoverResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON during voiceover planning.',
          retryable: true,
        });
      }

      const segments = Array.isArray(parsed.segments)
        ? parsed.segments
            .filter((s) => s && typeof s.narrationText === 'string' && s.narrationText.trim())
            .slice(0, 24)
            .map((s) => ({
              speakerLabel: String(s.speakerLabel || 'Host / Narrator').trim(),
              narrationText: String(s.narrationText).trim(),
              estimatedSec: Math.max(2, Math.min(300, Number(s.estimatedSec) || 10)),
              audioNotes: String(s.audioNotes || '').trim(),
              musicNotes: String(s.musicNotes || '').trim(),
              sfxNotes: String(s.sfxNotes || '').trim(),
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        action: req.action,
        summary: String(parsed.summary || 'Voiceover plan ready for review.').trim(),
        refinedNarration: String(
          parsed.refinedNarration || segments.map((s) => s.narrationText).join('\n\n')
        ).trim(),
        segments,
        disclaimer: VOICEOVER_PLANNING_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function generateVideoChecklist(
    req: AiVideoChecklistRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVideoChecklistResponse> {
    const startedAt = Date.now();
    if (!req || !String(req.projectTitle || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Project title is required before generating a production checklist.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVideoChecklistPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VIDEO_CHECKLIST_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty checklist response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVideoChecklistResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVideoChecklistResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while generating checklist.',
          retryable: true,
        });
      }

      const tasks = Array.isArray(parsed.tasks)
        ? parsed.tasks
            .filter((t) => t && typeof t.title === 'string' && t.title.trim())
            .slice(0, 20)
            .map((t) => ({
              title: String(t.title).trim(),
              category: VALID_VIDEO_CHECKLIST_CATS.has(String(t.category || '').toLowerCase())
                ? String(t.category).toLowerCase()
                : 'pre-production',
              priority: VALID_TASK_PRIORITIES.has(String(t.priority || '').toLowerCase())
                ? (String(t.priority).toLowerCase() as 'low' | 'medium' | 'high' | 'urgent')
                : 'medium',
              notes: t.notes ? String(t.notes).trim() : undefined,
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || `Generated ${tasks.length} production tasks.`).trim(),
        tasks,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function reviewVideoProduction(
    req: AiVideoQualityReviewRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiVideoQualityReviewResponse> {
    const startedAt = Date.now();
    if (!req || !String(req.projectTitle || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Project title is required before running AI video quality review.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildVideoQualityReviewPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: VIDEO_QUALITY_REVIEW_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty video quality review.',
          retryable: true,
        });
      }

      let parsed: Partial<AiVideoQualityReviewResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiVideoQualityReviewResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON during video quality review.',
          retryable: true,
        });
      }

      const rawScore = Number(parsed.overallReadinessScore);
      const overallReadinessScore = Number.isFinite(rawScore)
        ? Math.max(0, Math.min(100, Math.round(rawScore)))
        : 60;

      const issues = Array.isArray(parsed.issues)
        ? parsed.issues
            .filter((i) => i && typeof i.title === 'string' && i.title.trim())
            .slice(0, 20)
            .map((i) => ({
              severity: VALID_QUALITY_SEVERITIES.has(String(i.severity || '').toLowerCase())
                ? (String(i.severity).toLowerCase() as 'critical' | 'warning' | 'info')
                : 'warning',
              category: String(i.category || 'incomplete-scenes').trim(),
              title: String(i.title).trim(),
              detail: String(i.detail || '').trim(),
              sceneId: i.sceneId ? String(i.sceneId).trim() : undefined,
              recommendation: String(i.recommendation || '').trim(),
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        overallReadinessScore,
        summary: String(parsed.summary || 'Pre-production quality review completed.').trim(),
        issues,
        productionDependencies: Array.isArray(parsed.productionDependencies)
          ? parsed.productionDependencies.map((d) => String(d).trim()).filter(Boolean).slice(0, 10)
          : [],
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations.map((r) => String(r).trim()).filter(Boolean).slice(0, 10)
          : [],
        disclaimer: VIDEO_QUALITY_REVIEW_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  // ---------------- Stage 8: Design Studio AI Methods ----------------

  const VALID_HEX_REGEX = /^#[0-9a-fA-F]{6}$/;
  const ALLOWED_DESIGN_FONTS = new Set<string>(DESIGN_AVAILABLE_FONTS_LIST);
  const sanitizeHex = (hex: unknown, fallback: string) => {
    const s = String(hex || '').trim();
    return VALID_HEX_REGEX.test(s) ? s.toUpperCase() : fallback;
  };
  const sanitizeFont = (font: unknown, isArabic: boolean, fallback: string) => {
    const s = String(font || '').trim();
    if (ALLOWED_DESIGN_FONTS.has(s)) return s;
    return isArabic ? 'Cairo' : fallback;
  };

  async function generateDesignConcept(
    req: AiDesignConceptRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiDesignConceptResponse> {
    const startedAt = Date.now();
    const brief = String(req?.brief || '').trim();
    if (!brief) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Describe the design you want before requesting AI design direction.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildDesignConceptPrompt(req);
    const isArabic = req.language === 'Arabic';

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: DESIGN_CONCEPT_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty design concept response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiDesignConceptResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiDesignConceptResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while generating design concept.',
          retryable: true,
        });
      }

      const rawPalette = parsed.palette;
      const palette = {
        name: String(rawPalette?.name || 'Recommended Palette').trim(),
        backgroundHex: sanitizeHex(rawPalette?.backgroundHex, '#0B1120'),
        surfaceHex: sanitizeHex(rawPalette?.surfaceHex, '#1E293B'),
        primaryTextHex: sanitizeHex(rawPalette?.primaryTextHex, '#F8FAFC'),
        secondaryTextHex: sanitizeHex(rawPalette?.secondaryTextHex, '#CBD5E1'),
        accentHex: sanitizeHex(rawPalette?.accentHex, '#22D3EE'),
        rationale: String(rawPalette?.rationale || '').trim(),
      };

      const rawTypo = parsed.typography;
      const typography = {
        headingFont: sanitizeFont(rawTypo?.headingFont, isArabic, 'Outfit'),
        bodyFont: sanitizeFont(rawTypo?.bodyFont, isArabic, 'Plus Jakarta Sans'),
        accentFont: rawTypo?.accentFont
          ? sanitizeFont(rawTypo.accentFont, isArabic, 'JetBrains Mono')
          : undefined,
        headingWeight: [400, 500, 600, 700, 800].includes(Number(rawTypo?.headingWeight))
          ? Number(rawTypo?.headingWeight)
          : 700,
        scaleNotes: String(rawTypo?.scaleNotes || '').trim(),
        rationale: String(rawTypo?.rationale || '').trim(),
      };

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        conceptTitle: String(parsed.conceptTitle || 'Visual Concept Direction').trim(),
        visualDirection: String(parsed.visualDirection || '').trim(),
        backgroundConcept: String(parsed.backgroundConcept || '').trim(),
        compositionNotes: String(parsed.compositionNotes || '').trim(),
        headlineOptions: Array.isArray(parsed.headlineOptions)
          ? parsed.headlineOptions.map((h) => String(h).trim()).filter(Boolean).slice(0, 6)
          : [],
        subheadline: String(parsed.subheadline || '').trim(),
        ctaLabel: String(parsed.ctaLabel || '').trim(),
        palette,
        typography,
        layoutZones: Array.isArray(parsed.layoutZones)
          ? parsed.layoutZones
              .filter((z) => z && typeof z.zone === 'string')
              .slice(0, 8)
              .map((z) => ({
                zone: String(z.zone).trim(),
                placement: String(z.placement || '').trim(),
                purpose: String(z.purpose || '').trim(),
              }))
          : [],
        improvementTips: Array.isArray(parsed.improvementTips)
          ? parsed.improvementTips.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
          : [],
        disclaimer: DESIGN_AI_HONEST_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function runDesignAction(
    req: AiDesignActionRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiDesignActionResponse> {
    const startedAt = Date.now();
    if (!req || !isValidDesignAiAction(String(req.action || ''))) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Unsupported Design Studio AI action requested.',
        retryable: false,
      });
    }
    if (!req.canvas || !String(req.canvas.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Canvas summary is required before running a Design Studio AI action.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildDesignActionPrompt(req);
    const isArabic = req.canvas.language === 'Arabic';

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: DESIGN_ACTION_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty design suggestion response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiDesignActionResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiDesignActionResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while running design action.',
          retryable: true,
        });
      }

      const validImpacts = new Set(['high', 'medium', 'low']);
      const recommendations = Array.isArray(parsed.recommendations)
        ? parsed.recommendations
            .filter((r) => r && typeof r.title === 'string' && r.title.trim())
            .slice(0, 10)
            .map((r) => ({
              title: String(r.title).trim(),
              detail: String(r.detail || '').trim(),
              impact: (validImpacts.has(String(r.impact || '').toLowerCase())
                ? String(r.impact).toLowerCase()
                : 'medium') as 'high' | 'medium' | 'low',
            }))
        : [];

      const suggestedPalette = parsed.suggestedPalette
        ? {
            name: String(parsed.suggestedPalette.name || 'Suggested Palette').trim(),
            backgroundHex: sanitizeHex(parsed.suggestedPalette.backgroundHex, '#0B1120'),
            surfaceHex: sanitizeHex(parsed.suggestedPalette.surfaceHex, '#1E293B'),
            primaryTextHex: sanitizeHex(parsed.suggestedPalette.primaryTextHex, '#F8FAFC'),
            secondaryTextHex: sanitizeHex(parsed.suggestedPalette.secondaryTextHex, '#CBD5E1'),
            accentHex: sanitizeHex(parsed.suggestedPalette.accentHex, '#22D3EE'),
            rationale: String(parsed.suggestedPalette.rationale || '').trim(),
          }
        : undefined;

      const suggestedTypography = parsed.suggestedTypography
        ? {
            headingFont: sanitizeFont(parsed.suggestedTypography.headingFont, isArabic, 'Outfit'),
            bodyFont: sanitizeFont(
              parsed.suggestedTypography.bodyFont,
              isArabic,
              'Plus Jakarta Sans'
            ),
            accentFont: parsed.suggestedTypography.accentFont
              ? sanitizeFont(parsed.suggestedTypography.accentFont, isArabic, 'JetBrains Mono')
              : undefined,
            headingWeight: [400, 500, 600, 700, 800].includes(
              Number(parsed.suggestedTypography.headingWeight)
            )
              ? Number(parsed.suggestedTypography.headingWeight)
              : 700,
            scaleNotes: String(parsed.suggestedTypography.scaleNotes || '').trim(),
            rationale: String(parsed.suggestedTypography.rationale || '').trim(),
          }
        : undefined;

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        action: req.action,
        actionLabel: DESIGN_AI_ACTIONS[req.action].label,
        summary: String(parsed.summary || DESIGN_AI_ACTIONS[req.action].label).trim(),
        recommendations,
        ...(suggestedPalette ? { suggestedPalette } : {}),
        ...(suggestedTypography ? { suggestedTypography } : {}),
        ...(Array.isArray(parsed.headlineAlternatives) && parsed.headlineAlternatives.length > 0
          ? {
              headlineAlternatives: parsed.headlineAlternatives
                .map((h) => String(h).trim())
                .filter(Boolean)
                .slice(0, 6),
            }
          : {}),
        ...(Array.isArray(parsed.improvedTexts) && parsed.improvedTexts.length > 0
          ? {
              improvedTexts: parsed.improvedTexts
                .filter((t) => t && typeof t.suggestedText === 'string' && t.suggestedText.trim())
                .slice(0, 10)
                .map((t) => ({
                  elementId: t.elementId ? String(t.elementId).trim() : undefined,
                  label: String(t.label || 'Text Layer').trim(),
                  suggestedText: String(t.suggestedText).trim(),
                })),
            }
          : {}),
        ...(parsed.platformAdaptationNotes
          ? {
              platformAdaptationNotes: {
                targetPlatform: String(
                  parsed.platformAdaptationNotes.targetPlatform || req.targetPlatform || 'Instagram'
                ).trim(),
                recommendedWidth: Math.max(
                  120,
                  Math.min(4096, Number(parsed.platformAdaptationNotes.recommendedWidth) || 1080)
                ),
                recommendedHeight: Math.max(
                  120,
                  Math.min(4096, Number(parsed.platformAdaptationNotes.recommendedHeight) || 1080)
                ),
                layoutAdjustments: Array.isArray(parsed.platformAdaptationNotes.layoutAdjustments)
                  ? parsed.platformAdaptationNotes.layoutAdjustments
                      .map((a) => String(a).trim())
                      .filter(Boolean)
                      .slice(0, 8)
                  : [],
              },
            }
          : {}),
        disclaimer: DESIGN_AI_HONEST_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  // ---------------- Stage 9: Media Library AI Assistant ----------------

  const ALLOWED_INLINE_IMAGE_MIMES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
  ]);
  const MAX_INLINE_IMAGE_BYTES = 4 * 1024 * 1024;
  const VALID_MEDIA_CATEGORIES = new Set(['image', 'video', 'audio', 'document', 'other']);

  async function analyzeMediaAsset(
    req: AiMediaAnalyzeAssetRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiMediaAnalyzeAssetResponse> {
    const startedAt = Date.now();
    if (!req || !req.asset || !String(req.asset.name || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Asset summary with a file name is required for AI Media Library analysis.',
        retryable: false,
      });
    }

    let validatedInlineImage: { mimeType: string; data: string } | null = null;
    if (req.imageInlineData) {
      const mime = String(req.imageInlineData.mimeType || '').toLowerCase().trim();
      const rawB64 = String(req.imageInlineData.base64Data || '').trim();
      if (!ALLOWED_INLINE_IMAGE_MIMES.has(mime)) {
        throw new AiServiceError({
          statusCode: 400,
          code: 'AI_INVALID_REQUEST',
          message:
            'Only PNG, JPEG, WebP, and GIF raster images are permitted for multimodal AI inspection.',
          retryable: false,
        });
      }
      if (!rawB64 || !/^[A-Za-z0-9+/=\s]+$/.test(rawB64)) {
        throw new AiServiceError({
          statusCode: 400,
          code: 'AI_INVALID_REQUEST',
          message: 'Invalid base64 image payload supplied for multimodal inspection.',
          retryable: false,
        });
      }
      const cleanedB64 = rawB64.replace(/\s+/g, '');
      const estimatedBytes = Math.floor((cleanedB64.length * 3) / 4);
      if (estimatedBytes > MAX_INLINE_IMAGE_BYTES) {
        throw new AiServiceError({
          statusCode: 400,
          code: 'AI_INVALID_REQUEST',
          message: 'Inline image exceeds the 4 MB maximum size for multimodal AI inspection.',
          retryable: false,
        });
      }
      validatedInlineImage = { mimeType: mime, data: cleanedB64 };
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const isMultimodal = Boolean(validatedInlineImage);
    const prompt = buildMediaAnalyzeAssetPrompt(req, isMultimodal);

    const contentsPayload = validatedInlineImage
      ? {
          parts: [
            {
              inlineData: {
                mimeType: validatedInlineImage.mimeType,
                data: validatedInlineImage.data,
              },
            },
            { text: prompt },
          ],
        }
      : prompt;

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: contentsPayload,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: MEDIA_ANALYZE_ASSET_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty media analysis response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiMediaAnalyzeAssetResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiMediaAnalyzeAssetResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while analyzing media asset.',
          retryable: true,
        });
      }

      const validProjectIds = new Set((req.projects || []).map((p) => p.id));
      const candidateProjectId = String(parsed.suggestedProjectId || '').trim();
      const verifiedProjectId =
        candidateProjectId && validProjectIds.has(candidateProjectId)
          ? candidateProjectId
          : null;

      const rawCategory = String(parsed.suggestedCategory || req.asset.category || 'other')
        .toLowerCase()
        .trim();
      const safeCategory = (
        VALID_MEDIA_CATEGORIES.has(rawCategory) ? rawCategory : req.asset.category || 'other'
      ) as AiMediaAnalyzeAssetResponse['suggestedCategory'];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        analysisMode: isMultimodal ? 'multimodal-image' : 'metadata-only',
        disclaimer: isMultimodal
          ? MEDIA_AI_MULTIMODAL_DISCLAIMER
          : MEDIA_AI_METADATA_ONLY_DISCLAIMER,
        suggestedDescription: String(parsed.suggestedDescription || '').trim(),
        suggestedTags: Array.isArray(parsed.suggestedTags)
          ? Array.from(
              new Set(
                parsed.suggestedTags
                  .map((t) => String(t).trim().toLowerCase().slice(0, 40))
                  .filter(Boolean)
              )
            ).slice(0, 10)
          : [],
        suggestedKeywords: Array.isArray(parsed.suggestedKeywords)
          ? Array.from(
              new Set(
                parsed.suggestedKeywords
                  .map((k) => String(k).trim().slice(0, 60))
                  .filter(Boolean)
              )
            ).slice(0, 10)
          : [],
        suggestedCategory: safeCategory,
        suggestedFolderName: String(parsed.suggestedFolderName || 'Uncategorized')
          .trim()
          .slice(0, 80),
        suggestedProjectId: verifiedProjectId,
        suggestedProjectReason: String(parsed.suggestedProjectReason || '').trim(),
        confidenceNote: String(parsed.confidenceNote || '').trim(),
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function matchMediaToProduction(
    req: AiMediaProductionMatchRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiMediaProductionMatchResponse> {
    const startedAt = Date.now();
    if (!req || !req.projectContext || !String(req.projectContext.title || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Project context with a title is required to match media assets.',
        retryable: false,
      });
    }
    if (!Array.isArray(req.scenes) || req.scenes.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'At least one storyboard or production scene is required for media matching.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildMediaProductionMatchPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: MEDIA_PRODUCTION_MATCH_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty production match response.',
          retryable: true,
        });
      }

      let parsed: Partial<AiMediaProductionMatchResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiMediaProductionMatchResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while matching production media.',
          retryable: true,
        });
      }

      const assetMap = new Map((req.assets || []).map((a) => [a.id, a]));
      const sceneMap = new Map(req.scenes.map((s) => [s.id, s]));
      const validPriorities = new Set(['high', 'medium', 'low']);

      const missingAssets = Array.isArray(parsed.missingAssets)
        ? parsed.missingAssets
            .filter((m) => m && typeof m.label === 'string' && m.label.trim())
            .slice(0, 15)
            .map((m) => {
              const cat = String(m.category || 'other').toLowerCase().trim();
              const prio = String(m.priority || 'medium').toLowerCase().trim();
              return {
                label: String(m.label).trim().slice(0, 120),
                category: (VALID_MEDIA_CATEGORIES.has(cat) ? cat : 'other') as
                  | 'image'
                  | 'video'
                  | 'audio'
                  | 'document'
                  | 'other',
                reason: String(m.reason || '').trim(),
                targetSceneTitle: m.targetSceneTitle
                  ? String(m.targetSceneTitle).trim()
                  : undefined,
                priority: (validPriorities.has(prio) ? prio : 'medium') as
                  | 'high'
                  | 'medium'
                  | 'low',
              };
            })
        : [];

      // Strictly filter sceneMatches so every sceneId and recommendedAssetId exists in the user's real data
      const sceneMatches = Array.isArray(parsed.sceneMatches)
        ? parsed.sceneMatches
            .filter(
              (m) =>
                m &&
                typeof m.sceneId === 'string' &&
                typeof m.recommendedAssetId === 'string' &&
                sceneMap.has(m.sceneId) &&
                assetMap.has(m.recommendedAssetId)
            )
            .slice(0, 25)
            .map((m) => {
              const realScene = sceneMap.get(m.sceneId)!;
              const realAsset = assetMap.get(m.recommendedAssetId)!;
              return {
                sceneId: realScene.id,
                sceneTitle: realScene.title,
                recommendedAssetId: realAsset.id,
                recommendedAssetName: realAsset.name,
                rationale: String(m.rationale || '').trim(),
              };
            })
        : [];

      const organizationTips = Array.isArray(parsed.organizationTips)
        ? parsed.organizationTips.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || '').trim(),
        missingAssets,
        sceneMatches,
        organizationTips,
        disclaimer: MEDIA_AI_PRODUCTION_MATCH_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  // ---------------- Stage 10: Review Center & Caption Studio AI ----------------

  async function analyzeContentForReview(
    req: AiReviewAnalyzeRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiReviewAnalyzeResponse> {
    const startedAt = Date.now();
    if (!req || !isValidReviewAiFocusArea(req.focusArea)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Invalid review focus area specified.',
        retryable: false,
      });
    }
    if (!String(req.contentTitle || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Content title is required for AI Review Assistant.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildReviewAnalyzePrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: REVIEW_ANALYZE_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty review report. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiReviewAnalyzeResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiReviewAnalyzeResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON during review analysis. Please retry.',
          retryable: true,
        });
      }

      const validPriorities = new Set(['high', 'medium', 'low']);
      const validTargets = new Set(['title', 'caption', 'cta', 'hashtags', 'script', 'general']);

      const suggestions = Array.isArray(parsed.suggestions)
        ? parsed.suggestions
            .filter((s) => s && typeof s.problem === 'string' && s.problem.trim())
            .slice(0, 12)
            .map((s, idx) => {
              const prio = String(s.priority || 'medium').toLowerCase();
              const target = String(s.targetField || 'general').toLowerCase();
              return {
                id: String(s.id || `rev-sug-${idx + 1}`).trim(),
                priority: (validPriorities.has(prio) ? prio : 'medium') as
                  | 'high'
                  | 'medium'
                  | 'low',
                category: String(s.category || 'Editorial').trim(),
                problem: String(s.problem).trim(),
                whyItMatters: String(s.whyItMatters || '').trim(),
                recommendedImprovement: String(s.recommendedImprovement || '').trim(),
                targetField: (validTargets.has(target) ? target : 'general') as
                  | 'title'
                  | 'caption'
                  | 'cta'
                  | 'hashtags'
                  | 'script'
                  | 'general',
                suggestedReplacement: s.suggestedReplacement
                  ? String(s.suggestedReplacement).trim()
                  : undefined,
              };
            })
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || 'Editorial review completed.').trim(),
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean).slice(0, 8)
          : [],
        suggestions,
        platformFitNotes: Array.isArray(parsed.platformFitNotes)
          ? parsed.platformFitNotes.map((s) => String(s).trim()).filter(Boolean).slice(0, 8)
          : [],
        disclaimer: REVIEW_AI_HONEST_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function assistReviewCaption(
    req: AiReviewCaptionAssistRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiReviewCaptionAssistResponse> {
    const startedAt = Date.now();
    if (!req || !isValidCaptionAiAction(req.action)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Invalid caption studio AI action specified.',
        retryable: false,
      });
    }
    if (!String(req.contentTitle || '').trim()) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Content title is required for Caption & Hashtag Studio AI.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildReviewCaptionAssistPrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: REVIEW_CAPTION_ASSIST_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty caption suggestion. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiReviewCaptionAssistResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiReviewCaptionAssistResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON during caption generation. Please retry.',
          retryable: true,
        });
      }

      const rawTags = Array.isArray(parsed.suggestedHashtags) ? parsed.suggestedHashtags : [];
      const seenTags = new Set<string>();
      const suggestedHashtags: string[] = [];
      for (const t of rawTags) {
        const cleaned = String(t || '')
          .trim()
          .replace(/^#+/, '')
          .replace(/\s+/g, '');
        if (!cleaned) continue;
        const formatted = `#${cleaned}`;
        const key = formatted.toLowerCase();
        if (!seenTags.has(key)) {
          seenTags.add(key);
          suggestedHashtags.push(formatted);
        }
        if (suggestedHashtags.length >= 15) break;
      }

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        summary: String(parsed.summary || 'Caption draft prepared for preview.').trim(),
        suggestedCaption: String(parsed.suggestedCaption || req.caption || '').trim(),
        suggestedCta: String(parsed.suggestedCta || req.cta || '').trim(),
        suggestedHashtags,
        rationale: String(parsed.rationale || '').trim(),
        disclaimer: CAPTION_AI_HONEST_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function analyzePerformanceAnalytics(
    req: AiAnalyticsAnalyzeRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiAnalyticsAnalyzeResponse> {
    const startedAt = Date.now();
    if (!req || !isValidAnalyticsAiFocusArea(req.focusArea)) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Invalid Analytics Lab AI focus area specified.',
        retryable: false,
      });
    }
    if (!req.periodLabel || !req.startDate || !req.endDate || !req.summaryStats) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Period dates and summaryStats are required for AI Performance Analysis.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const prompt = buildAnalyticsAnalyzePrompt(req);

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: ANALYTICS_ANALYZE_RESPONSE_SCHEMA,
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty analytics report. Please retry.',
          retryable: true,
        });
      }

      let parsed: Partial<AiAnalyticsAnalyzeResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiAnalyticsAnalyzeResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while analyzing performance data. Please retry.',
          retryable: true,
        });
      }

      const toStrList = (arr: unknown, max = 10) =>
        Array.isArray(arr)
          ? arr.map((s) => String(s ?? '').trim()).filter(Boolean).slice(0, max)
          : [];

      const recommendedExperiments = Array.isArray(parsed.recommendedExperiments)
        ? parsed.recommendedExperiments
            .filter((e) => e && typeof e.title === 'string' && e.title.trim())
            .slice(0, 6)
            .map((e) => ({
              title: String(e.title).trim(),
              variable: String(e.variable || 'Other').trim(),
              hypothesis: String(e.hypothesis || '').trim(),
              suggestedAction: String(e.suggestedAction || '').trim(),
            }))
        : [];

      const contentImprovements = Array.isArray(parsed.contentImprovements)
        ? parsed.contentImprovements
            .filter((c) => c && typeof c.suggestion === 'string' && c.suggestion.trim())
            .slice(0, 8)
            .map((c) => ({
              area: String(c.area || 'Content').trim(),
              suggestion: String(c.suggestion).trim(),
              rationale: String(c.rationale || '').trim(),
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      const dataLimitations = toStrList(parsed.dataLimitations, 10);
      if (dataLimitations.length === 0 && req.missingDataNotes.length > 0) {
        dataLimitations.push(...req.missingDataNotes.slice(0, 5));
      }

      return {
        summary: String(parsed.summary || 'Performance analysis completed.').trim(),
        periodAnalyzed: String(
          parsed.periodAnalyzed || `${req.periodLabel} (${req.startDate} to ${req.endDate})`
        ).trim(),
        observations: toStrList(parsed.observations, 10),
        hypotheses: toStrList(parsed.hypotheses, 10),
        formatComparisons: toStrList(parsed.formatComparisons, 8),
        topPerformersNotes: toStrList(parsed.topPerformersNotes, 8),
        recommendedExperiments,
        contentImprovements,
        dataLimitations,
        disclaimer: ANALYTICS_AI_HONEST_DISCLAIMER,
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  // ---------------- Stage 13: Repurposing, Cross-Platform Adaptation & Productivity Assistant ----------------

  const VALID_REPURPOSE_FORMATS = new Set([
    'short-video-script',
    'reels-tiktok-hook-list',
    'instagram-carousel-outline',
    'social-media-captions',
    'linkedin-post',
    'x-thread',
    'youtube-description',
    'newsletter-draft',
    'blog-article-outline',
    'podcast-talking-points',
    'promotional-snippets',
  ]);

  const VALID_CROSS_PLATFORMS = new Set([
    'Instagram',
    'Facebook',
    'TikTok',
    'YouTube',
    'YouTube Shorts',
    'X',
    'LinkedIn',
    'Pinterest',
    'Threads',
  ]);

  async function repurposeContent(
    req: AiRepurposeRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiRepurposeResponse> {
    const startedAt = Date.now();
    const sourceContent = String(req?.sourceContent || '').trim();
    const sourceTitle = String(req?.sourceTitle || '').trim();
    if (!sourceContent || !sourceTitle) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Source title and content are required before repurposing.',
        retryable: false,
      });
    }
    if (!VALID_REPURPOSE_FORMATS.has(String(req?.targetFormat || ''))) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Unsupported repurposing target format.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();

    const language = req.language || 'English';
    const prompt = [
      `Repurpose the following creator source material into the target format: "${req.targetFormat}".`,
      `Source Type: ${req.sourceType}`,
      `Source Title: ${sourceTitle}`,
      `Output Language: ${language}`,
      req.tone ? `Desired Tone: ${req.tone}` : '',
      req.audience ? `Target Audience: ${req.audience}` : '',
      req.additionalInstructions ? `Additional Creator Instructions: ${req.additionalInstructions}` : '',
      '',
      'Strict Integrity Rules:',
      '- Preserve factual fidelity to the provided source material; do not invent statistics, studies, or external citations.',
      '- Output a clear, ready-to-edit draft clearly formatted for the requested target format.',
      '- Return valid JSON matching the schema.',
      '',
      '--- SOURCE MATERIAL ---',
      sourceContent.slice(0, 12000),
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  repurposedContent: { type: Type.STRING },
                  hookSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  ctaSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  adaptationNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['title', 'repurposedContent', 'hookSuggestions', 'ctaSuggestions', 'hashtags'],
              },
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while repurposing content.',
          retryable: true,
        });
      }

      let parsed: Partial<AiRepurposeResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiRepurposeResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON while repurposing content. Please retry.',
          retryable: true,
        });
      }

      const toStrList = (arr: unknown, max = 10) =>
        Array.isArray(arr)
          ? arr.map((s) => String(s ?? '').trim()).filter(Boolean).slice(0, max)
          : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        title: String(parsed.title || `${sourceTitle} (${req.targetFormat})`).trim(),
        repurposedContent: String(parsed.repurposedContent || '').trim(),
        hookSuggestions: toStrList(parsed.hookSuggestions, 8),
        ctaSuggestions: toStrList(parsed.ctaSuggestions, 6),
        hashtags: toStrList(parsed.hashtags, 15).map((tag) => (tag.startsWith('#') ? tag : `#${tag.replace(/\s+/g, '')}`)),
        adaptationNotes: toStrList(parsed.adaptationNotes, 6),
        disclaimer:
          'AI-generated repurposed draft. Review, edit, and verify facts before saving as finalized or publishing. Your original source content was not modified.',
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function adaptContentForPlatforms(
    req: AiPlatformAdaptRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiPlatformAdaptResponse> {
    const startedAt = Date.now();
    const sourceContent = String(req?.sourceContent || '').trim();
    const sourceTitle = String(req?.sourceTitle || '').trim();
    const platforms = Array.isArray(req?.platforms)
      ? req.platforms.filter((p) => VALID_CROSS_PLATFORMS.has(String(p)))
      : [];

    if (!sourceContent || !sourceTitle) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Source title and content are required for cross-platform adaptation.',
        retryable: false,
      });
    }
    if (platforms.length === 0) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Select at least one valid target platform.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();

    const language = req.language || 'English';
    const prompt = [
      `Adapt the following creator content independently for each requested platform: ${platforms.join(', ')}.`,
      `Source Title: ${sourceTitle}`,
      `Language: ${language}`,
      req.tone ? `Desired Tone: ${req.tone}` : '',
      req.audience ? `Target Audience: ${req.audience}` : '',
      req.brandGuidelines ? `Brand Guidelines: ${req.brandGuidelines}` : '',
      '',
      'Strict Integrity Rules:',
      '- Tailor hook, tone, body structure, CTA, hashtags, and media recommendation natively for each platform.',
      '- Do NOT claim fabricated official platform algorithm rules or hard API policy limits; frame warnings as helpful editorial guidelines.',
      '- Do NOT invent facts not present in the source content.',
      '',
      '--- SOURCE CONTENT ---',
      sourceContent.slice(0, 12000),
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  variants: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        platform: { type: Type.STRING },
                        headline: { type: Type.STRING },
                        hook: { type: Type.STRING },
                        body: { type: Type.STRING },
                        cta: { type: Type.STRING },
                        hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                        formatNote: { type: Type.STRING },
                        mediaRecommendation: { type: Type.STRING },
                        warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
                      },
                      required: ['platform', 'headline', 'hook', 'body', 'cta', 'hashtags', 'formatNote', 'mediaRecommendation'],
                    },
                  },
                },
                required: ['variants'],
              },
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response while adapting content.',
          retryable: true,
        });
      }

      let parsed: { variants?: Partial<AiPlatformAdaptVariantOutput>[] };
      try {
        parsed = JSON.parse(rawText) as { variants?: Partial<AiPlatformAdaptVariantOutput>[] };
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON for platform adaptations. Please retry.',
          retryable: true,
        });
      }

      const toStrList = (arr: unknown, max = 12) =>
        Array.isArray(arr)
          ? arr.map((s) => String(s ?? '').trim()).filter(Boolean).slice(0, max)
          : [];

      const variants: AiPlatformAdaptVariantOutput[] = Array.isArray(parsed.variants)
        ? parsed.variants
            .filter((v) => v && VALID_CROSS_PLATFORMS.has(String(v.platform)))
            .map((v) => ({
              platform: v.platform as AiPlatformAdaptVariantOutput['platform'],
              headline: String(v.headline || sourceTitle).trim(),
              hook: String(v.hook || '').trim(),
              body: String(v.body || '').trim(),
              cta: String(v.cta || '').trim(),
              hashtags: toStrList(v.hashtags, 15).map((tag) =>
                tag.startsWith('#') ? tag : `#${tag.replace(/\s+/g, '')}`
              ),
              formatNote: String(v.formatNote || '').trim(),
              mediaRecommendation: String(v.mediaRecommendation || '').trim(),
              warnings: toStrList(v.warnings, 5),
            }))
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        variants,
        disclaimer:
          'AI-generated cross-platform drafts. Editorial notes are optional creator guidance, not guaranteed platform policies. Edit each platform variant independently before publishing.',
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  async function analyzeProductivityWorkspace(
    req: AiProductivityAssistRequest,
    options: { clientKey?: string; signal?: AbortSignal } = {}
  ): Promise<AiProductivityAssistResponse> {
    const startedAt = Date.now();
    const question = String(req?.question || '').trim();
    if (!question) {
      throw new AiServiceError({
        statusCode: 400,
        code: 'AI_INVALID_REQUEST',
        message: 'Ask a productivity question before running the Smart Productivity Assistant.',
        retryable: false,
      });
    }

    const model = resolveModel(req.model);
    enforceRateLimit(options.clientKey || 'default');
    const client = getConfiguredClient();
    const language = req.language || 'English';

    const prompt = [
      `Creator Productivity Question: ${question}`,
      `Intent: ${req.presetIntent || 'custom'}`,
      `Response Language: ${language}`,
      `Workspace Context Included: ${req.contextIncluded ? 'YES' : 'NO (excluded per user privacy/context preference)'}`,
      '',
      'Strict Grounding & Safety Rules:',
      '- Base every specific priority, task reference, project recommendation, and effort note strictly on the provided workspace JSON.',
      '- If workspace context was excluded or a section is empty, explicitly state what data is missing and give honest, general workflow guidance without fabricating projects, tasks, metrics, or deadlines.',
      '- Only provide effort estimates when grounded in existing task estimates or explicitly framed as rough optional creator planning ranges.',
      '- Never claim you automatically modified, scheduled, or deleted user data; all suggestedActions require explicit creator confirmation.',
      '',
      '--- WORKSPACE CONTEXT JSON ---',
      JSON.stringify(req.contextSummary || {}, null, 2).slice(0, 14000),
    ].join('\n');

    try {
      const response = await withExponentialBackoff(
        () =>
          client.models.generateContent({
            model,
            contents: prompt,
            config: {
              systemInstruction: CREATORFLOW_SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  answer: { type: Type.STRING },
                  priorities: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        reason: { type: Type.STRING },
                        relatedEntityType: { type: Type.STRING },
                        relatedEntityId: { type: Type.STRING },
                        effortEstimate: { type: Type.STRING },
                      },
                      required: ['title', 'reason'],
                    },
                  },
                  suggestedActions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        actionType: { type: Type.STRING },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        priority: { type: Type.STRING },
                        dueDate: { type: Type.STRING },
                        relatedProjectId: { type: Type.STRING },
                      },
                      required: ['title', 'description', 'actionType'],
                    },
                  },
                  assumptionsAndLimits: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['answer', 'priorities', 'suggestedActions', 'assumptionsAndLimits'],
              },
            },
          }),
        { maxRetries: deps?.maxRetries ?? 2, signal: options.signal }
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'Gemini returned an empty response for Smart Productivity Assistant.',
          retryable: true,
        });
      }

      let parsed: Partial<AiProductivityAssistResponse>;
      try {
        parsed = JSON.parse(rawText) as Partial<AiProductivityAssistResponse>;
      } catch {
        throw new AiServiceError({
          statusCode: 502,
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI returned malformed JSON for productivity analysis. Please retry.',
          retryable: true,
        });
      }

      const validActionTypes = new Set([
        'create-task',
        'create-planner-item',
        'review-content',
        'repurpose-content',
      ]);
      const validPriorities = new Set(['Low', 'Medium', 'High', 'Urgent']);
      const validEntityTypes = new Set(['task', 'project', 'review', 'campaign', 'general']);

      const priorities = Array.isArray(parsed.priorities)
        ? parsed.priorities
            .filter((p) => p && typeof p.title === 'string' && p.title.trim())
            .slice(0, 8)
            .map((p) => ({
              title: String(p.title).trim(),
              reason: String(p.reason || '').trim(),
              relatedEntityType: validEntityTypes.has(String(p.relatedEntityType || ''))
                ? (p.relatedEntityType as 'task' | 'project' | 'review' | 'campaign' | 'general')
                : 'general',
              relatedEntityId: p.relatedEntityId ? String(p.relatedEntityId).trim() : undefined,
              effortEstimate: p.effortEstimate ? String(p.effortEstimate).trim() : undefined,
            }))
        : [];

      const suggestedActions = Array.isArray(parsed.suggestedActions)
        ? parsed.suggestedActions
            .filter((a) => a && typeof a.title === 'string' && a.title.trim())
            .slice(0, 6)
            .map((a, idx) => ({
              id: a.id ? String(a.id).trim() : `ai-act-${idx + 1}`,
              actionType: validActionTypes.has(String(a.actionType || ''))
                ? (a.actionType as 'create-task' | 'create-planner-item' | 'review-content' | 'repurpose-content')
                : 'create-task',
              title: String(a.title).trim(),
              description: String(a.description || '').trim(),
              priority: validPriorities.has(String(a.priority || ''))
                ? (a.priority as 'Low' | 'Medium' | 'High' | 'Urgent')
                : 'Medium',
              dueDate: a.dueDate ? String(a.dueDate).trim() : undefined,
              relatedProjectId: a.relatedProjectId ? String(a.relatedProjectId).trim() : undefined,
            }))
        : [];

      const assumptionsAndLimits = Array.isArray(parsed.assumptionsAndLimits)
        ? parsed.assumptionsAndLimits.map((s) => String(s ?? '').trim()).filter(Boolean).slice(0, 8)
        : [];

      const usage = buildUsage(
        CREATORFLOW_SYSTEM_INSTRUCTION + '\n' + prompt,
        rawText,
        response.usageMetadata
      );
      recordUsage('tool', usage);

      return {
        answer: String(parsed.answer || 'Productivity recommendation ready.').trim(),
        priorities,
        suggestedActions,
        assumptionsAndLimits,
        disclaimer:
          'AI-generated productivity recommendations grounded in the workspace summary you chose to share. No workspace items are created or edited until you confirm an action.',
        model,
        provider: 'Google Gemini',
        promptVersion: PROMPT_REGISTRY_VERSION,
        usage,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err) {
      sessionUsage.failedRequests += 1;
      throw mapUpstreamError(err);
    }
  }

  return {
    getStatus,
    chat,
    streamChat,
    runTool,
    generateIdeas,
    developIdea,
    evaluateIdea,
    generateSmartSchedule,
    recommendBestTimes,
    runPlannerAction,
    generateScript,
    runHookLab,
    refineScript,
    analyzeScript,
    generateVideoPlan,
    generateScenesFromScript,
    runVideoSceneAction,
    generateShotList,
    generateVisualPrompt,
    runVoiceoverAction,
    generateVideoChecklist,
    reviewVideoProduction,
    generateDesignConcept,
    runDesignAction,
    analyzeMediaAsset,
    matchMediaToProduction,
    analyzeContentForReview,
    assistReviewCaption,
    analyzePerformanceAnalytics,
    repurposeContent,
    adaptContentForPlatforms,
    analyzeProductivityWorkspace,
  };
}

export const serverAiService = createServerAiService();

