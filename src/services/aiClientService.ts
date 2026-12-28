import type {
  AiAnalyticsAnalyzeRequest,
  AiAnalyticsAnalyzeResponse,
  AiBestTimeRequest,
  AiBestTimeResponse,
  AiChatRequest,
  AiChatResponse,
  AiDesignActionRequest,
  AiDesignActionResponse,
  AiDesignConceptRequest,
  AiDesignConceptResponse,
  AiErrorResponse,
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
  AiPlannerActionRequest,
  AiPlannerActionResponse,
  AiPlatformAdaptRequest,
  AiPlatformAdaptResponse,
  AiProductivityAssistRequest,
  AiProductivityAssistResponse,
  AiProviderStatus,
  AiRepurposeRequest,
  AiRepurposeResponse,
  AiReviewAnalyzeRequest,
  AiReviewAnalyzeResponse,
  AiReviewCaptionAssistRequest,
  AiReviewCaptionAssistResponse,
  AiScriptAnalyzeRequest,
  AiScriptAnalyzeResponse,
  AiScriptGenerateRequest,
  AiScriptGenerateResponse,
  AiScriptRefineRequest,
  AiScriptRefineResponse,
  AiSmartScheduleRequest,
  AiSmartScheduleResponse,
  AiToolRequest,
  AiToolResponse,
  AiUsageRecord,
  AiVideoChecklistRequest,
  AiVideoChecklistResponse,
  AiVideoPlanRequest,
  AiVideoPlanResponse,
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
} from '../types/ai';
import type {
  AspectRatioOption,
  ServerRendererCapabilities,
  ServerRenderJobRecord,
  VideoFrameRatePreference,
  VideoResolutionPreference,
} from '../types/creatorflow';
import {
  HTML_FALLBACK_API_ERROR_MESSAGE,
  OFFLINE_BACKEND_ERROR_MESSAGE,
  STANDALONE_BACKEND_UNCONFIGURED_MESSAGE,
  isHtmlFallbackResponse,
  isNativeBackendUnconfigured,
  parseJsonApiResponse,
  resolveApiUrl,
} from '../lib/apiUrl';
import { isDeviceOnline } from '../lib/networkStatus';

export class AiClientError extends Error {
  readonly code: AiErrorResponse['error']['code'];
  readonly retryable: boolean;
  readonly retryAfterSec?: number;
  readonly statusCode: number;

  constructor(params: {
    code: AiErrorResponse['error']['code'];
    message: string;
    retryable: boolean;
    statusCode: number;
    retryAfterSec?: number;
  }) {
    super(params.message);
    this.name = 'AiClientError';
    this.code = params.code;
    this.retryable = params.retryable;
    this.statusCode = params.statusCode;
    this.retryAfterSec = params.retryAfterSec;
  }
}

function assertAiBackendAvailable(): void {
  if (isNativeBackendUnconfigured()) {
    throw new AiClientError({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      message: STANDALONE_BACKEND_UNCONFIGURED_MESSAGE,
      retryable: false,
      statusCode: 503,
    });
  }
  if (!isDeviceOnline()) {
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message: OFFLINE_BACKEND_ERROR_MESSAGE,
      retryable: true,
      statusCode: 0,
    });
  }
}

async function parseErrorResponse(res: Response): Promise<AiClientError> {
  if (isHtmlFallbackResponse(res)) {
    return new AiClientError({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      message: HTML_FALLBACK_API_ERROR_MESSAGE,
      retryable: false,
      statusCode: 503,
    });
  }
  try {
    const json = (await res.json()) as Partial<AiErrorResponse>;
    if (json?.error?.code && json?.error?.message) {
      return new AiClientError({
        code: json.error.code,
        message: json.error.message,
        retryable: Boolean(json.error.retryable),
        retryAfterSec: json.error.retryAfterSec,
        statusCode: res.status,
      });
    }
  } catch {
    // Non-JSON response fallback
  }

  return new AiClientError({
    code: res.status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR',
    message: `AI request failed with HTTP ${res.status}.`,
    retryable: res.status >= 500 || res.status === 429,
    statusCode: res.status,
  });
}

function buildUnconfiguredProviderStatus(note: string): AiProviderStatus {
  return {
    configured: false,
    provider: 'Google Gemini',
    activeModel: 'gemini-3.1-flash-lite',
    availableModels: [],
    promptRegistryVersion: '3.6.0',
    registeredToolCount: 20,
    streamingSupported: false,
    rateLimit: {
      maxRequestsPerMinute: 30,
      remainingThisMinute: 0,
    },
    configurationNote: note,
    sessionUsage: {
      totalRequests: 0,
      chatRequests: 0,
      toolRequests: 0,
      failedRequests: 0,
      verifiedPromptTokens: 0,
      verifiedOutputTokens: 0,
      verifiedTotalTokens: 0,
      estimatedTotalTokens: 0,
    },
  };
}

export async function fetchAiProviderStatus(
  signal?: AbortSignal
): Promise<AiProviderStatus> {
  if (isNativeBackendUnconfigured()) {
    return buildUnconfiguredProviderStatus(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE);
  }
  if (!isDeviceOnline()) {
    return buildUnconfiguredProviderStatus(OFFLINE_BACKEND_ERROR_MESSAGE);
  }
  const res = await fetch(resolveApiUrl('/api/ai/status'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  if (isHtmlFallbackResponse(res)) {
    return buildUnconfiguredProviderStatus(HTML_FALLBACK_API_ERROR_MESSAGE);
  }
  return parseJsonApiResponse<AiProviderStatus>(res, HTML_FALLBACK_API_ERROR_MESSAGE);
}

export async function sendAiChat(
  req: AiChatRequest,
  signal?: AbortSignal
): Promise<AiChatResponse> {
  assertAiBackendAvailable();
  try {
    const res = await fetch(resolveApiUrl('/api/ai/chat'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(req),
      signal,
    });
    if (!res.ok) {
      throw await parseErrorResponse(res);
    }
    return parseJsonApiResponse<AiChatResponse>(res, HTML_FALLBACK_API_ERROR_MESSAGE);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiClientError({
        code: 'AI_CANCELLED',
        message: 'Generation stopped.',
        retryable: false,
        statusCode: 499,
      });
    }
    if (err instanceof AiClientError) throw err;
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message:
        err instanceof Error
          ? err.message
          : 'Network error while contacting CreatorFlow AI server.',
      retryable: true,
      statusCode: 0,
    });
  }
}

export async function streamAiChat(
  req: AiChatRequest,
  handlers: {
    onChunk: (deltaText: string) => void;
    onDone: (final: AiChatResponse) => void;
    signal?: AbortSignal;
  }
): Promise<void> {
  assertAiBackendAvailable();
  let res: Response;
  try {
    res = await fetch(resolveApiUrl('/api/ai/chat/stream'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(req),
      signal: handlers.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiClientError({
        code: 'AI_CANCELLED',
        message: 'Generation stopped.',
        retryable: false,
        statusCode: 499,
      });
    }
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message: 'Could not reach the CreatorFlow AI server. Check your connection and retry.',
      retryable: true,
      statusCode: 0,
    });
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  if (isHtmlFallbackResponse(res)) {
    throw new AiClientError({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      message: HTML_FALLBACK_API_ERROR_MESSAGE,
      retryable: false,
      statusCode: 503,
    });
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message: 'Streaming response body unavailable.',
      retryable: true,
      statusCode: 500,
    });
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let receivedDone = false;

  const dispatchBlock = (block: string) => {
    const lines = block.split(/\r?\n/);
    let eventName = 'message';
    const dataLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }
    const rawData = dataLines.join('\n');
    if (!rawData) return;

    const payload = JSON.parse(rawData);
    if (eventName === 'chunk' && typeof payload?.delta === 'string') {
      handlers.onChunk(payload.delta);
    } else if (eventName === 'done') {
      receivedDone = true;
      handlers.onDone(payload as AiChatResponse);
    } else if (eventName === 'error') {
      throw new AiClientError({
        code: payload?.code || 'AI_UPSTREAM_ERROR',
        message: payload?.message || 'AI generation failed.',
        retryable: Boolean(payload?.retryable),
        retryAfterSec: payload?.retryAfterSec,
        statusCode: payload?.code === 'AI_PROVIDER_NOT_CONFIGURED' ? 503 : 502,
      });
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';
      for (const block of blocks) {
        if (block.trim()) {
          dispatchBlock(block);
        }
      }
    }
    if (buffer.trim()) {
      dispatchBlock(buffer);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiClientError({
        code: 'AI_CANCELLED',
        message: 'Generation stopped.',
        retryable: false,
        statusCode: 499,
      });
    }
    if (err instanceof AiClientError) throw err;
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message: err instanceof Error ? err.message : 'Stream interrupted.',
      retryable: true,
      statusCode: 500,
    });
  } finally {
    reader.releaseLock();
  }

  if (!receivedDone && !handlers.signal?.aborted) {
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message: 'AI stream ended before completing.',
      retryable: true,
      statusCode: 502,
    });
  }
}

export async function executeAiTool(
  req: AiToolRequest,
  signal?: AbortSignal
): Promise<AiToolResponse> {
  assertAiBackendAvailable();
  try {
    const res = await fetch(resolveApiUrl('/api/ai/tool'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(req),
      signal,
    });
    if (!res.ok) {
      throw await parseErrorResponse(res);
    }
    return parseJsonApiResponse<AiToolResponse>(res, HTML_FALLBACK_API_ERROR_MESSAGE);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiClientError({
        code: 'AI_CANCELLED',
        message: 'Tool generation stopped.',
        retryable: false,
        statusCode: 499,
      });
    }
    if (err instanceof AiClientError) throw err;
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message:
        err instanceof Error
          ? err.message
          : 'Network error while running AI tool.',
      retryable: true,
      statusCode: 0,
    });
  }
}

async function postAiJson<TReq, TRes>(
  endpoint: string,
  req: TReq,
  cancelLabel: string,
  signal?: AbortSignal
): Promise<TRes> {
  assertAiBackendAvailable();
  try {
    const res = await fetch(resolveApiUrl(endpoint), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(req),
      signal,
    });
    if (!res.ok) {
      throw await parseErrorResponse(res);
    }
    return parseJsonApiResponse<TRes>(res, HTML_FALLBACK_API_ERROR_MESSAGE);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiClientError({
        code: 'AI_CANCELLED',
        message: cancelLabel,
        retryable: false,
        statusCode: 499,
      });
    }
    if (err instanceof AiClientError) throw err;
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message:
        err instanceof Error ? err.message : 'Network error while contacting AI service.',
      retryable: true,
      statusCode: 0,
    });
  }
}

export async function generateAiIdeas(
  req: AiIdeaGenerationRequest,
  signal?: AbortSignal
): Promise<AiIdeaGenerationResponse> {
  return postAiJson<AiIdeaGenerationRequest, AiIdeaGenerationResponse>(
    '/api/ai/ideas/generate',
    req,
    'Idea generation stopped.',
    signal
  );
}

export async function developAiIdea(
  req: AiIdeaDevelopRequest,
  signal?: AbortSignal
): Promise<AiIdeaDevelopResponse> {
  return postAiJson<AiIdeaDevelopRequest, AiIdeaDevelopResponse>(
    '/api/ai/ideas/develop',
    req,
    'Idea development stopped.',
    signal
  );
}

export async function evaluateAiIdea(
  req: AiIdeaEvaluateRequest,
  signal?: AbortSignal
): Promise<AiIdeaEvaluateResponse> {
  return postAiJson<AiIdeaEvaluateRequest, AiIdeaEvaluateResponse>(
    '/api/ai/ideas/evaluate',
    req,
    'Idea evaluation stopped.',
    signal
  );
}

export async function generateAiSmartSchedule(
  req: AiSmartScheduleRequest,
  signal?: AbortSignal
): Promise<AiSmartScheduleResponse> {
  return postAiJson<AiSmartScheduleRequest, AiSmartScheduleResponse>(
    '/api/ai/planner/schedule',
    req,
    'Smart schedule generation stopped.',
    signal
  );
}

export async function fetchAiBestTimes(
  req: AiBestTimeRequest,
  signal?: AbortSignal
): Promise<AiBestTimeResponse> {
  return postAiJson<AiBestTimeRequest, AiBestTimeResponse>(
    '/api/ai/planner/best-time',
    req,
    'Best-time guidance stopped.',
    signal
  );
}

export async function runAiPlannerAction(
  req: AiPlannerActionRequest,
  signal?: AbortSignal
): Promise<AiPlannerActionResponse> {
  return postAiJson<AiPlannerActionRequest, AiPlannerActionResponse>(
    '/api/ai/planner/action',
    req,
    'Planner AI action stopped.',
    signal
  );
}

export async function generateAiScript(
  req: AiScriptGenerateRequest,
  signal?: AbortSignal
): Promise<AiScriptGenerateResponse> {
  return postAiJson<AiScriptGenerateRequest, AiScriptGenerateResponse>(
    '/api/ai/scripts/generate',
    req,
    'Script generation stopped.',
    signal
  );
}

export async function runAiHookLab(
  req: AiHookLabRequest,
  signal?: AbortSignal
): Promise<AiHookLabResponse> {
  return postAiJson<AiHookLabRequest, AiHookLabResponse>(
    '/api/ai/scripts/hooks',
    req,
    'Hook Lab generation stopped.',
    signal
  );
}

export async function refineAiScript(
  req: AiScriptRefineRequest,
  signal?: AbortSignal
): Promise<AiScriptRefineResponse> {
  return postAiJson<AiScriptRefineRequest, AiScriptRefineResponse>(
    '/api/ai/scripts/refine',
    req,
    'Script refinement stopped.',
    signal
  );
}

export async function analyzeAiScript(
  req: AiScriptAnalyzeRequest,
  signal?: AbortSignal
): Promise<AiScriptAnalyzeResponse> {
  return postAiJson<AiScriptAnalyzeRequest, AiScriptAnalyzeResponse>(
    '/api/ai/scripts/analyze',
    req,
    'Script analysis stopped.',
    signal
  );
}

// ---------------- Stage 7: Video Studio AI & Server Animatic Render Client ----------------

export async function generateAiVideoPlan(
  req: AiVideoPlanRequest,
  signal?: AbortSignal
): Promise<AiVideoPlanResponse> {
  return postAiJson<AiVideoPlanRequest, AiVideoPlanResponse>(
    '/api/ai/video/plan',
    req,
    'Video plan generation stopped.',
    signal
  );
}

export async function generateAiScenesFromScript(
  req: AiVideoScenesFromScriptRequest,
  signal?: AbortSignal
): Promise<AiVideoScenesFromScriptResponse> {
  return postAiJson<AiVideoScenesFromScriptRequest, AiVideoScenesFromScriptResponse>(
    '/api/ai/video/scenes-from-script',
    req,
    'Script-to-scene conversion stopped.',
    signal
  );
}

export async function runAiVideoSceneAction(
  req: AiVideoSceneActionRequest,
  signal?: AbortSignal
): Promise<AiVideoSceneActionResponse> {
  return postAiJson<AiVideoSceneActionRequest, AiVideoSceneActionResponse>(
    '/api/ai/video/scene-action',
    req,
    'Scene AI action stopped.',
    signal
  );
}

export async function generateAiShotList(
  req: AiVideoShotListRequest,
  signal?: AbortSignal
): Promise<AiVideoShotListResponse> {
  return postAiJson<AiVideoShotListRequest, AiVideoShotListResponse>(
    '/api/ai/video/shot-list',
    req,
    'Shot list generation stopped.',
    signal
  );
}

export async function generateAiVisualPrompt(
  req: AiVisualPromptRequest,
  signal?: AbortSignal
): Promise<AiVisualPromptResponse> {
  return postAiJson<AiVisualPromptRequest, AiVisualPromptResponse>(
    '/api/ai/video/visual-prompt',
    req,
    'Visual prompt generation stopped.',
    signal
  );
}

export async function runAiVoiceoverAction(
  req: AiVoiceoverRequest,
  signal?: AbortSignal
): Promise<AiVoiceoverResponse> {
  return postAiJson<AiVoiceoverRequest, AiVoiceoverResponse>(
    '/api/ai/video/voiceover',
    req,
    'Voiceover planning stopped.',
    signal
  );
}

export async function generateAiVideoChecklist(
  req: AiVideoChecklistRequest,
  signal?: AbortSignal
): Promise<AiVideoChecklistResponse> {
  return postAiJson<AiVideoChecklistRequest, AiVideoChecklistResponse>(
    '/api/ai/video/checklist',
    req,
    'Checklist generation stopped.',
    signal
  );
}

export async function runAiVideoQualityReview(
  req: AiVideoQualityReviewRequest,
  signal?: AbortSignal
): Promise<AiVideoQualityReviewResponse> {
  return postAiJson<AiVideoQualityReviewRequest, AiVideoQualityReviewResponse>(
    '/api/ai/video/quality-review',
    req,
    'Quality review stopped.',
    signal
  );
}

// ---------------- Stage 8: Design Studio AI Client ----------------

export async function generateAiDesignConcept(
  req: AiDesignConceptRequest,
  signal?: AbortSignal
): Promise<AiDesignConceptResponse> {
  return postAiJson<AiDesignConceptRequest, AiDesignConceptResponse>(
    '/api/ai/design/concept',
    req,
    'Design concept generation stopped.',
    signal
  );
}

export async function runAiDesignAction(
  req: AiDesignActionRequest,
  signal?: AbortSignal
): Promise<AiDesignActionResponse> {
  return postAiJson<AiDesignActionRequest, AiDesignActionResponse>(
    '/api/ai/design/action',
    req,
    'Design AI action stopped.',
    signal
  );
}

// ---------------- Stage 9: Media Library AI Client ----------------

export async function analyzeAiMediaAsset(
  req: AiMediaAnalyzeAssetRequest,
  signal?: AbortSignal
): Promise<AiMediaAnalyzeAssetResponse> {
  return postAiJson<AiMediaAnalyzeAssetRequest, AiMediaAnalyzeAssetResponse>(
    '/api/ai/media/analyze-asset',
    req,
    'Media asset analysis stopped.',
    signal
  );
}

export async function matchAiMediaToProduction(
  req: AiMediaProductionMatchRequest,
  signal?: AbortSignal
): Promise<AiMediaProductionMatchResponse> {
  return postAiJson<AiMediaProductionMatchRequest, AiMediaProductionMatchResponse>(
    '/api/ai/media/production-match',
    req,
    'Production media match stopped.',
    signal
  );
}

export async function fetchServerRenderCapabilities(): Promise<ServerRendererCapabilities> {
  if (isNativeBackendUnconfigured()) {
    throw new Error(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE);
  }
  if (!isDeviceOnline()) {
    throw new Error(OFFLINE_BACKEND_ERROR_MESSAGE);
  }
  const res = await fetch(resolveApiUrl('/api/video/render-capabilities'), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error('Could not check server FFmpeg render capabilities.');
  }
  return parseJsonApiResponse<ServerRendererCapabilities>(res, HTML_FALLBACK_API_ERROR_MESSAGE);
}

export async function listServerRenderJobs(
  videoProjectId?: string
): Promise<ServerRenderJobRecord[]> {
  if (isNativeBackendUnconfigured()) {
    return [];
  }
  if (!isDeviceOnline()) {
    return [];
  }
  const path = videoProjectId
    ? `/api/video/render-jobs?videoProjectId=${encodeURIComponent(videoProjectId)}`
    : '/api/video/render-jobs';
  const res = await fetch(resolveApiUrl(path), { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error('Could not load render queue jobs.');
  }
  const data = await parseJsonApiResponse<{ jobs?: ServerRenderJobRecord[] }>(
    res,
    HTML_FALLBACK_API_ERROR_MESSAGE
  );
  return Array.isArray(data.jobs) ? data.jobs : [];
}

export async function createServerRenderJob(payload: {
  videoProjectId: string;
  projectTitle: string;
  aspectRatio: AspectRatioOption;
  resolution: VideoResolutionPreference;
  frameRate: VideoFrameRatePreference;
  scenes: Array<{
    id?: string;
    order?: number;
    title: string;
    captionText?: string;
    narration?: string;
    visualDescription?: string;
    durationSec: number;
  }>;
}): Promise<ServerRenderJobRecord> {
  if (isNativeBackendUnconfigured()) {
    throw new Error(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE);
  }
  if (!isDeviceOnline()) {
    throw new Error(OFFLINE_BACKEND_ERROR_MESSAGE);
  }
  const res = await fetch(resolveApiUrl('/api/video/render-jobs'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  if (isHtmlFallbackResponse(res)) {
    throw new Error(HTML_FALLBACK_API_ERROR_MESSAGE);
  }
  const data = (await res.json().catch(() => ({}))) as {
    job?: ServerRenderJobRecord;
    error?: { message?: string };
  };
  if (!res.ok || !data.job) {
    throw new Error(data.error?.message || 'Failed to queue storyboard animatic render.');
  }
  return data.job;
}

export async function cancelServerRenderJob(jobId: string): Promise<ServerRenderJobRecord> {
  if (isNativeBackendUnconfigured()) {
    throw new Error(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE);
  }
  const res = await fetch(
    resolveApiUrl(`/api/video/render-jobs/${encodeURIComponent(jobId)}/cancel`),
    {
      method: 'POST',
      headers: { Accept: 'application/json' },
    }
  );
  if (isHtmlFallbackResponse(res)) {
    throw new Error(HTML_FALLBACK_API_ERROR_MESSAGE);
  }
  const data = (await res.json().catch(() => ({}))) as {
    job?: ServerRenderJobRecord;
    error?: { message?: string };
  };
  if (!res.ok || !data.job) {
    throw new Error(data.error?.message || 'Failed to cancel render job.');
  }
  return data.job;
}

export async function retryServerRenderJob(jobId: string): Promise<ServerRenderJobRecord> {
  if (isNativeBackendUnconfigured()) {
    throw new Error(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE);
  }
  const res = await fetch(
    resolveApiUrl(`/api/video/render-jobs/${encodeURIComponent(jobId)}/retry`),
    {
      method: 'POST',
      headers: { Accept: 'application/json' },
    }
  );
  if (isHtmlFallbackResponse(res)) {
    throw new Error(HTML_FALLBACK_API_ERROR_MESSAGE);
  }
  const data = (await res.json().catch(() => ({}))) as {
    job?: ServerRenderJobRecord;
    error?: { message?: string };
  };
  if (!res.ok || !data.job) {
    throw new Error(data.error?.message || 'Failed to retry render job.');
  }
  return data.job;
}

export function getServerRenderDownloadUrl(jobId: string): string {
  return resolveApiUrl(`/api/video/render-jobs/${encodeURIComponent(jobId)}/download`);
}

export async function analyzeReviewContentWithAi(
  req: AiReviewAnalyzeRequest,
  signal?: AbortSignal
): Promise<AiReviewAnalyzeResponse> {
  return postAiJson<AiReviewAnalyzeRequest, AiReviewAnalyzeResponse>(
    '/api/ai/review-analyze',
    req,
    'AI review analysis stopped.',
    signal
  );
}

export async function assistReviewCaptionWithAi(
  req: AiReviewCaptionAssistRequest,
  signal?: AbortSignal
): Promise<AiReviewCaptionAssistResponse> {
  return postAiJson<AiReviewCaptionAssistRequest, AiReviewCaptionAssistResponse>(
    '/api/ai/review-caption-assist',
    req,
    'AI caption assist stopped.',
    signal
  );
}

export async function analyzePerformanceWithAi(
  req: AiAnalyticsAnalyzeRequest,
  signal?: AbortSignal
): Promise<AiAnalyticsAnalyzeResponse> {
  return postAiJson<AiAnalyticsAnalyzeRequest, AiAnalyticsAnalyzeResponse>(
    '/api/ai/analytics/analyze',
    req,
    'AI performance analysis stopped.',
    signal
  );
}

export async function requestAiContentRepurpose(
  req: AiRepurposeRequest,
  signal?: AbortSignal
): Promise<AiRepurposeResponse> {
  return postAiJson<AiRepurposeRequest, AiRepurposeResponse>(
    '/api/ai/productivity/repurpose',
    req,
    'Content repurposing stopped.',
    signal
  );
}

export async function requestAiPlatformAdaptation(
  req: AiPlatformAdaptRequest,
  signal?: AbortSignal
): Promise<AiPlatformAdaptResponse> {
  return postAiJson<AiPlatformAdaptRequest, AiPlatformAdaptResponse>(
    '/api/ai/productivity/adapt',
    req,
    'Cross-platform adaptation stopped.',
    signal
  );
}

export async function requestAiProductivityAssistant(
  req: AiProductivityAssistRequest,
  signal?: AbortSignal
): Promise<AiProductivityAssistResponse> {
  return postAiJson<AiProductivityAssistRequest, AiProductivityAssistResponse>(
    '/api/ai/productivity/assist',
    req,
    'Smart productivity assistant request stopped.',
    signal
  );
}

export interface AggregatedLocalUsage {
  totalRequests: number;
  chatRequests: number;
  toolRequests: number;
  failedRequests: number;
  verifiedPromptTokens: number;
  verifiedOutputTokens: number;
  verifiedTotalTokens: number;
  estimatedTotalTokens: number;
}

export function aggregateLocalUsageRecords(
  records: AiUsageRecord[]
): AggregatedLocalUsage {
  const out: AggregatedLocalUsage = {
    totalRequests: 0,
    chatRequests: 0,
    toolRequests: 0,
    failedRequests: 0,
    verifiedPromptTokens: 0,
    verifiedOutputTokens: 0,
    verifiedTotalTokens: 0,
    estimatedTotalTokens: 0,
  };

  for (const r of records) {
    out.totalRequests += 1;
    if (r.kind === 'chat') out.chatRequests += 1;
    else out.toolRequests += 1;
    if (r.status === 'error') out.failedRequests += 1;
    if (r.usage) {
      if (r.usage.source === 'provider') {
        out.verifiedPromptTokens += r.usage.promptTokens ?? 0;
        out.verifiedOutputTokens += r.usage.outputTokens ?? 0;
        out.verifiedTotalTokens += r.usage.totalTokens ?? 0;
      } else {
        out.estimatedTotalTokens +=
          r.usage.estimatedPromptTokens + r.usage.estimatedOutputTokens;
      }
    }
  }

  return out;
}
