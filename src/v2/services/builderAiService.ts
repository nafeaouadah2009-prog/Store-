import { AiClientError } from '../../services/aiClientService';
import { runV2AiGeneration } from './v2AiBridge';
import type {
  HookDoctorResult,
  HookStyle,
  ScriptRewriteMode,
  SparkIdea,
  V2CreatorProfile,
} from '../types';

export interface GeneratedScriptResult {
  hook: string;
  body: string;
  cta: string;
}

export interface GeneratedReadyKitResult {
  shots: string[];
  caption: string;
  hashtags: string[];
}

export class BuilderAiError extends Error {
  readonly isOfflineOrUnconfigured: boolean;

  constructor(message: string, isOfflineOrUnconfigured = false) {
    super(message);
    this.name = 'BuilderAiError';
    this.isOfflineOrUnconfigured = isOfflineOrUnconfigured;
  }
}

function buildVoiceGuidance(profile: V2CreatorProfile): string {
  if (profile.language === 'ar') {
    if (profile.tone === 'Casual / Darja') {
      return 'Write in natural, punchy spoken Arabic / light conversational Darja.';
    }
    if (profile.tone === 'Energetic') {
      return 'Write in crisp, high-energy modern Arabic built for fast short-form retention.';
    }
    if (profile.tone === 'Storytelling') {
      return 'Write in warm narrative Arabic that pulls viewers into a personal moment.';
    }
    return 'Write in clean, modern, effortless Arabic (عربية مبسطة واضحة وجذابة).';
  }
  return `Write in sharp, conversational English matching the "${profile.tone}" creator tone.`;
}

function stripMarkdownFences(raw: string): string {
  return raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
}

function parseJsonObjectFromAi(raw: string): Record<string, unknown> | null {
  const cleaned = stripMarkdownFences(raw);
  const startIdx = cleaned.indexOf('{');
  const endIdx = cleaned.lastIndexOf('}');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return null;
  }
  try {
    const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function parseJsonArrayFromAi(raw: string): string[] | null {
  const cleaned = stripMarkdownFences(raw);
  const startIdx = cleaned.indexOf('[');
  const endIdx = cleaned.lastIndexOf(']');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return null;
  }
  try {
    const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1));
    if (!Array.isArray(parsed)) return null;
    return parsed
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          if (typeof rec.hook === 'string') return rec.hook.trim();
          if (typeof rec.text === 'string') return rec.text.trim();
        }
        return '';
      })
      .filter(Boolean);
  } catch {
    return null;
  }
}

function normalizeBuilderError(err: unknown, language: 'ar' | 'en'): BuilderAiError {
  if (err instanceof BuilderAiError) return err;

  if (err instanceof AiClientError) {
    const offlineOrMissing =
      err.code === 'AI_PROVIDER_NOT_CONFIGURED' ||
      err.statusCode === 0 ||
      err.statusCode === 503;
    if (err.code === 'AI_CANCELLED') {
      return new BuilderAiError(
        language === 'ar' ? 'تم إيقاف الطلب.' : 'Request cancelled.',
        false
      );
    }
    if (offlineOrMissing) {
      return new BuilderAiError(
        language === 'ar'
          ? 'خدمة الذكاء غير متصلة أو غير مهيأة حالياً. يمكنك التعديل يدوياً بحرية.'
          : 'AI service is currently offline or unconfigured. You can keep editing manually.',
        true
      );
    }
    return new BuilderAiError(
      err.message ||
        (language === 'ar'
          ? 'تعذر تنفيذ طلب الذكاء الاصطناعي حالياً.'
          : 'Could not complete the AI request right now.'),
      false
    );
  }

  return new BuilderAiError(
    language === 'ar'
      ? 'تعذر الوصول إلى المساعد الذكي حالياً. يمكنك التعديل يدوياً.'
      : 'Could not reach the AI assistant right now. You can continue editing manually.',
    true
  );
}

async function runBuilderPrompt(
  idea: SparkIdea,
  profile: V2CreatorProfile,
  prompt: string,
  signal?: AbortSignal
): Promise<string> {
  try {
    const res = await runV2AiGeneration({
      profile,
      activeIdea: idea,
      projectId: idea.id,
      title: idea.title,
      description: `${profile.niche} | ${profile.platform} | ${profile.tone} | ${idea.angle || ''}`,
      workflowStage: 'Script',
      messages: [{ role: 'user', content: prompt }],
      signal,
    });
    return res.content;
  } catch (err) {
    throw normalizeBuilderError(err, profile.language);
  }
}

export async function generateHooksForIdea(
  idea: SparkIdea,
  profile: V2CreatorProfile,
  style: HookStyle = 'default',
  signal?: AbortSignal
): Promise<string[]> {
  const currentHook = idea.selectedHook?.trim() || idea.hookPreview?.trim() || '';
  const styleDirective: Record<HookStyle, string> = {
    default: 'Give 3 varied, scroll-stopping opening lines (1–2 sentences each).',
    bolder: 'Make all 3 hooks sharper, high-conviction, and debate-starting without clickbait.',
    shorter: 'Make all 3 hooks ultra-short and punchy (under 10 words, spoken in under 3 seconds).',
    curiosity: 'Focus all 3 hooks on an irresistible curiosity gap or unexpected contrast.',
  };

  const prompt = [
    `Generate 3 spoken opening hooks for a ${profile.platform} video.`,
    `Niche: ${profile.niche}.`,
    `Language: ${profile.language === 'ar' ? 'Arabic' : 'English'}.`,
    buildVoiceGuidance(profile),
    `Idea title: "${idea.title}".`,
    idea.angle ? `Creative angle: "${idea.angle}".` : '',
    currentHook ? `Current hook draft: "${currentHook}".` : '',
    styleDirective[style],
    `Return ONLY a valid JSON object with shape {"hooks":["hook 1","hook 2","hook 3"]}. No markdown, no intro, no extra keys.`,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await runBuilderPrompt(idea, profile, prompt, signal);
  const obj = parseJsonObjectFromAi(raw);
  let hooks: string[] = [];

  if (obj && Array.isArray(obj.hooks)) {
    hooks = obj.hooks
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }
  if (hooks.length === 0) {
    hooks = parseJsonArrayFromAi(raw) ?? [];
  }

  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const hook of hooks) {
    const clean = hook.replace(/^["'\-\d.\s]+/, '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(clean);
  }

  if (deduped.length === 0) {
    throw new BuilderAiError(
      profile.language === 'ar'
        ? 'لم يُعد المساعد صيغة صالحة للخطافات. حاول مجدداً.'
        : 'AI returned an unexpected format for hooks. Please try again.',
      false
    );
  }

  return deduped.slice(0, 3);
}

export async function generateScriptForIdea(
  idea: SparkIdea,
  profile: V2CreatorProfile,
  mode: ScriptRewriteMode = 'draft',
  signal?: AbortSignal
): Promise<GeneratedScriptResult> {
  const currentHook = idea.selectedHook?.trim() || idea.hookPreview?.trim() || '';
  const currentBody = idea.scriptBody?.trim() || '';
  const currentCta = idea.scriptCta?.trim() || '';

  const modeDirective: Record<ScriptRewriteMode, string> = {
    draft: `Write a crisp, ready-to-speak ${idea.estimatedSeconds}-second short video script broken into hook, body, and cta.`,
    shorten30s:
      'Compress and tighten the script so it flows effortlessly in ~25–30 seconds (~60–75 words total) without losing clarity.',
    punchier:
      'Rewrite to remove filler words, sharpen transitions, and raise spoken rhythm and audience retention.',
  };

  const prompt = [
    `You are helping a ${profile.niche} creator prepare a spoken teleprompter script for ${profile.platform}.`,
    `Language: ${profile.language === 'ar' ? 'Arabic' : 'English'}.`,
    buildVoiceGuidance(profile),
    `Idea title: "${idea.title}".`,
    idea.angle ? `Creative angle: "${idea.angle}".` : '',
    currentHook ? `Hook: "${currentHook}".` : '',
    currentBody ? `Current body draft: "${currentBody}".` : '',
    currentCta ? `Current CTA draft: "${currentCta}".` : '',
    modeDirective[mode],
    'Keep sentences short and natural to read aloud cleanly on a phone teleprompter.',
    'Return ONLY a valid JSON object: {"hook":"...","body":"...","cta":"..."}. No markdown or extra commentary.',
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await runBuilderPrompt(idea, profile, prompt, signal);
  const obj = parseJsonObjectFromAi(raw);

  const hook = typeof obj?.hook === 'string' ? obj.hook.trim() : currentHook;
  const body = typeof obj?.body === 'string' ? obj.body.trim() : '';
  const cta = typeof obj?.cta === 'string' ? obj.cta.trim() : '';

  if (!body) {
    throw new BuilderAiError(
      profile.language === 'ar'
        ? 'لم يُعد المساعد نص سكربت مكتمل. يمكنك المحاولة مجدداً أو الكتابة يدوياً.'
        : 'AI returned an incomplete script response. Please retry or edit manually.',
      false
    );
  }

  return { hook, body, cta };
}

export async function generateReadyKitForIdea(
  idea: SparkIdea,
  profile: V2CreatorProfile,
  signal?: AbortSignal
): Promise<GeneratedReadyKitResult> {
  const hook = idea.selectedHook?.trim() || idea.hookPreview?.trim() || '';
  const body = idea.scriptBody?.trim() || '';
  const cta = idea.scriptCta?.trim() || '';

  const prompt = [
    `Generate a practical filming & posting Ready Kit for this ${profile.platform} video.`,
    `Niche: ${profile.niche}. Language: ${profile.language === 'ar' ? 'Arabic' : 'English'}.`,
    buildVoiceGuidance(profile),
    `Title: "${idea.title}".`,
    hook ? `Opening hook: "${hook}".` : '',
    body ? `Script body: "${body.slice(0, 800)}".` : '',
    cta ? `CTA: "${cta}".` : '',
    'Produce:',
    '1) "shots": array of exactly 3 concise, practical phone filming shot instructions (framing/visual/action).',
    '2) "caption": a short high-engagement post caption ready to paste.',
    '3) "hashtags": array of 4–6 relevant hashtags (each starting with #).',
    'Return ONLY a valid JSON object: {"shots":["...","...","..."],"caption":"...","hashtags":["#tag1","#tag2"]}. No markdown.',
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await runBuilderPrompt(idea, profile, prompt, signal);
  const obj = parseJsonObjectFromAi(raw);

  const shots = Array.isArray(obj?.shots)
    ? obj.shots
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean)
        .slice(0, 5)
    : [];
  const caption = typeof obj?.caption === 'string' ? obj.caption.trim() : '';
  const hashtags = Array.isArray(obj?.hashtags)
    ? obj.hashtags
        .map((h) => {
          if (typeof h !== 'string') return '';
          const clean = h.trim().replace(/\s+/g, '');
          if (!clean) return '';
          return clean.startsWith('#') ? clean : `#${clean}`;
        })
        .filter(Boolean)
        .slice(0, 6)
    : [];

  if (shots.length === 0 && !caption) {
    throw new BuilderAiError(
      profile.language === 'ar'
        ? 'لم يتمكن المساعد من تجهيز اللقطات والوصف. حاول مجدداً.'
        : 'AI could not generate the Ready Kit format. Please try again.',
      false
    );
  }

  return { shots, caption, hashtags };
}

function clampScore(val: unknown, fallback = 65): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export async function analyzeHookWithDoctor(
  hookText: string,
  idea: SparkIdea,
  profile: V2CreatorProfile,
  signal?: AbortSignal
): Promise<HookDoctorResult> {
  const cleanHook = hookText.trim();
  if (!cleanHook) {
    throw new BuilderAiError(
      profile.language === 'ar'
        ? 'اكتب الخطّاف أولاً ليقوم الطبيب بفحصه.'
        : 'Write a hook first so Hook Doctor can analyze it.',
      false
    );
  }

  const prompt = [
    `Act as Hook Doctor — a ruthless, constructive short-form retention coach for ${profile.platform}.`,
    `Evaluate this 3-second opening hook:`,
    `Hook: "${cleanHook}"`,
    `Idea Title: "${idea.title}"`,
    `Niche: ${profile.niche} | Tone: ${profile.tone}`,
    `Language for diagnosis & rewrite: ${profile.language === 'ar' ? 'Arabic' : 'English'}`,
    profile.creatorDna?.trim()
      ? `Creator DNA voice sample: "${profile.creatorDna.trim()}"`
      : '',
    `Score honestly from 0 to 100 on: overall score, curiosity, clarity, and pacing.`,
    `Give 1 crisp sentence explaining what works or loses viewers in the first 3 seconds.`,
    `Write 1 noticeably stronger rewrite matching the creator's exact tone and Creator DNA.`,
    `Return ONLY a valid JSON object (no markdown fences):`,
    `{"score":74,"metrics":{"curiosity":70,"clarity":85,"pacing":68},"diagnosis":"...","strongerRewrite":"..."}`,
  ]
    .filter(Boolean)
    .join('\n');

  const raw = await runBuilderPrompt(idea, profile, prompt, signal);
  const obj = parseJsonObjectFromAi(raw);

  const rawMetrics =
    obj?.metrics && typeof obj.metrics === 'object'
      ? (obj.metrics as Record<string, unknown>)
      : {};
  const curiosity = clampScore(rawMetrics.curiosity, 68);
  const clarity = clampScore(rawMetrics.clarity, 72);
  const pacing = clampScore(rawMetrics.pacing, 70);
  const score = clampScore(
    obj?.score,
    Math.round((curiosity + clarity + pacing) / 3)
  );
  const diagnosis = typeof obj?.diagnosis === 'string' ? obj.diagnosis.trim() : '';
  const strongerRewrite =
    typeof obj?.strongerRewrite === 'string' ? obj.strongerRewrite.trim() : '';

  if (!diagnosis && !strongerRewrite) {
    throw new BuilderAiError(
      profile.language === 'ar'
        ? 'لم يتمكن فاحص الخطاف من قراءة التقييم. حاول مجدداً.'
        : 'Hook Doctor returned an unexpected response format. Please retry.',
      false
    );
  }

  return {
    score,
    metrics: { curiosity, clarity, pacing },
    diagnosis:
      diagnosis ||
      (profile.language === 'ar'
        ? 'الخطاف واضح لكن يمكن رفع عنصر الفضول في أول ثانيتين.'
        : 'Clear opening, though sharper curiosity in the first 2 seconds will lift retention.'),
    strongerRewrite: strongerRewrite || cleanHook,
  };
}
