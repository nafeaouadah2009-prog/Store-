import { getApiBaseUrl, isNativeBackendUnconfigured } from '../../lib/apiUrl';
import { isDeviceOnline } from '../../lib/networkStatus';
import {
  AiClientError,
  fetchAiProviderStatus,
  sendAiChat,
} from '../../services/aiClientService';
import type { ContentLanguage, ContentPlatform } from '../../types/creatorflow';
import type { SparkIdea, V2CreatorProfile, V2Platform } from '../types';

export type V2AiExecutionMode = 'personal-key' | 'cloud-proxy';

export interface V2AiConnectionTestResult {
  ok: boolean;
  mode: V2AiExecutionMode | 'offline';
  latencyMs?: number;
  error?: string;
}

export interface V2AiGenerationOptions {
  profile: V2CreatorProfile;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  activeIdea?: SparkIdea | null;
  workflowStage?: 'Idea' | 'Script';
  projectId?: string;
  title?: string;
  description?: string;
  signal?: AbortSignal;
}

export interface V2AiGenerationResponse {
  content: string;
  mode: V2AiExecutionMode;
  modelUsed: string;
}

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const PRIMARY_PERSONAL_KEY_MODEL = 'gemini-2.5-flash';
const FALLBACK_PERSONAL_KEY_MODEL = 'gemini-2.0-flash';

function mapPlatformToLegacy(platform: V2Platform): ContentPlatform {
  switch (platform) {
    case 'Reels':
      return 'Instagram';
    case 'TikTok':
      return 'TikTok';
    case 'YouTube Shorts':
    case 'YouTube':
    default:
      return 'YouTube';
  }
}

export function buildCreatorSystemInstruction(profile: V2CreatorProfile): string {
  const langLabel = profile.language === 'ar' ? 'Arabic' : 'English';
  const dnaLine = profile.creatorDna?.trim()
    ? `Creator Voice DNA (MATCH THIS VOICE CLOSELY): ${profile.creatorDna.trim()}`
    : '';

  return [
    `You are CreatorFlow AI, an expert short-form content studio partner.`,
    `Creator Niche: ${profile.niche}`,
    `Primary Platform: ${profile.platform}`,
    `Preferred Tone: ${profile.tone}`,
    `Output Language: ${langLabel}`,
    dnaLine,
    `Keep outputs crisp, authentic, spoken-word ready, and non-robotic.`,
  ]
    .filter(Boolean)
    .join('\n');
}

function resolvePersonalGeminiModel(preferredModel: V2CreatorProfile['aiModel']): string {
  if (preferredModel === 'gemini-4-hydrogen') {
    return PRIMARY_PERSONAL_KEY_MODEL;
  }
  return PRIMARY_PERSONAL_KEY_MODEL;
}

async function callGeminiDirectWithKey(params: {
  apiKey: string;
  modelName: string;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  signal?: AbortSignal;
}): Promise<{ text: string; status: number }> {
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(params.modelName)}:generateContent`;

  const contents = params.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: params.systemInstruction }],
      },
      contents,
      generationConfig: {
        temperature: 0.75,
      },
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    let errMsg = `Gemini API request failed (${response.status}).`;
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string; status?: string };
      };
      if (errJson?.error?.message) {
        errMsg = errJson.error.message;
      }
    } catch {
      // Ignore parse failures
    }
    return { text: errMsg, status: response.status };
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
      .join('')
      .trim() || '';

  return { text, status: response.status };
}

async function executeDirectPersonalKey(
  apiKey: string,
  options: V2AiGenerationOptions
): Promise<V2AiGenerationResponse> {
  if (!isDeviceOnline()) {
    throw new AiClientError({
      code: 'AI_UPSTREAM_ERROR',
      message:
        options.profile.language === 'ar'
          ? 'لا يوجد اتصال بالإنترنت حالياً.'
          : 'You appear to be offline right now.',
      retryable: true,
      statusCode: 0,
    });
  }

  const systemInstruction = buildCreatorSystemInstruction(options.profile);
  const firstModel = resolvePersonalGeminiModel(options.profile.aiModel);

  try {
    let attempt = await callGeminiDirectWithKey({
      apiKey,
      modelName: firstModel,
      systemInstruction,
      messages: options.messages,
      signal: options.signal,
    });

    let modelUsed = firstModel;
    if (attempt.status === 404 && firstModel !== FALLBACK_PERSONAL_KEY_MODEL) {
      modelUsed = FALLBACK_PERSONAL_KEY_MODEL;
      attempt = await callGeminiDirectWithKey({
        apiKey,
        modelName: FALLBACK_PERSONAL_KEY_MODEL,
        systemInstruction,
        messages: options.messages,
        signal: options.signal,
      });
    }

    if (attempt.status < 200 || attempt.status >= 300) {
      throw new AiClientError({
        code: attempt.status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR',
        message: attempt.text,
        retryable: attempt.status === 429 || attempt.status >= 500,
        statusCode: attempt.status,
      });
    }

    if (!attempt.text) {
      throw new AiClientError({
        code: 'AI_UPSTREAM_ERROR',
        message:
          options.profile.language === 'ar'
            ? 'أعاد Gemini استجابة فارغة. حاول مجدداً.'
            : 'Gemini returned an empty response. Please try again.',
        retryable: true,
        statusCode: 502,
      });
    }

    return {
      content: attempt.text,
      mode: 'personal-key',
      modelUsed,
    };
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
          : 'Network error while contacting Gemini API directly.',
      retryable: true,
      statusCode: 0,
    });
  }
}

export async function runV2AiGeneration(
  options: V2AiGenerationOptions
): Promise<V2AiGenerationResponse> {
  const personalKey = options.profile.personalGeminiApiKey?.trim();
  if (personalKey) {
    return executeDirectPersonalKey(personalKey, options);
  }

  const { profile, messages, activeIdea, workflowStage = 'Idea', signal } = options;
  const langLabel: ContentLanguage = profile.language === 'ar' ? 'Arabic' : 'English';
  const systemDirective = buildCreatorSystemInstruction(profile);

  const enrichedMessages = messages.map((msg, idx) => {
    if (idx === 0 && msg.role === 'user') {
      return {
        role: msg.role,
        content: `[Creator System Profile]\n${systemDirective}\n\n${msg.content}`,
      };
    }
    return msg;
  });

  const activeHook =
    activeIdea?.selectedHook?.trim() || activeIdea?.hookPreview?.trim() || '';

  const response = await sendAiChat(
    {
      model: profile.aiModel,
      language: langLabel,
      tone: profile.tone,
      projectContext: {
        projectId: options.projectId || activeIdea?.id || 'v2-spark',
        title: options.title || activeIdea?.title || `${profile.niche} Creator Flow`,
        description:
          options.description ||
          `${profile.niche} | ${profile.platform} | ${profile.tone}${
            profile.creatorDna?.trim() ? ` | DNA: ${profile.creatorDna.trim()}` : ''
          }`,
        projectType: 'Short Video',
        contentFormat: profile.platform,
        primaryPlatform: mapPlatformToLegacy(profile.platform),
        language: langLabel,
        tone: profile.tone,
        status: 'In Progress',
        workflowStage,
        ideas: activeIdea
          ? [
              {
                title: activeIdea.title,
                topic: profile.niche,
                hook: activeHook,
              },
            ]
          : undefined,
      },
      messages: enrichedMessages,
    },
    signal
  );

  return {
    content: response.content,
    mode: 'cloud-proxy',
    modelUsed: response.model || profile.aiModel,
  };
}

export function getActiveAiTransportMode(
  profile: V2CreatorProfile
): V2AiExecutionMode | 'unconfigured' {
  if (profile.personalGeminiApiKey?.trim()) {
    return 'personal-key';
  }
  if (getApiBaseUrl()) {
    return 'cloud-proxy';
  }
  if (!isNativeBackendUnconfigured()) {
    return 'cloud-proxy';
  }
  return 'unconfigured';
}

export async function testAiConnection(
  profile: V2CreatorProfile,
  signal?: AbortSignal
): Promise<V2AiConnectionTestResult> {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const personalKey = profile.personalGeminiApiKey?.trim();

  if (!isDeviceOnline()) {
    return {
      ok: false,
      mode: 'offline',
      error:
        profile.language === 'ar'
          ? 'الجهاز غير متصل بالإنترنت.'
          : 'Device is currently offline.',
    };
  }

  if (personalKey) {
    try {
      await executeDirectPersonalKey(personalKey, {
        profile,
        messages: [{ role: 'user', content: 'Reply with OK' }],
        signal,
      });
      const elapsed = Math.round(
        (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt
      );
      return {
        ok: true,
        mode: 'personal-key',
        latencyMs: elapsed,
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'personal-key',
        error:
          err instanceof Error && err.message
            ? err.message
            : 'Invalid Gemini API key or network error.',
      };
    }
  }

  try {
    const status = await fetchAiProviderStatus(signal);
    const elapsed = Math.round(
      (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt
    );
    if (status.configured) {
      return {
        ok: true,
        mode: 'cloud-proxy',
        latencyMs: elapsed,
      };
    }
    return {
      ok: false,
      mode: 'offline',
      latencyMs: elapsed,
      error: status.configurationNote,
    };
  } catch (err) {
    return {
      ok: false,
      mode: 'offline',
      error: err instanceof Error ? err.message : 'Backend proxy unreachable.',
    };
  }
}
