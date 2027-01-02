/**
 * CreatorFlow Production AI Proxy — Cloudflare Worker
 *
 * Lightweight zero-dependency proxy that keeps GEMINI_API_KEY strictly on Cloudflare Edge
 * while letting packaged Android Capacitor APKs (and web builds) call `/api/ai/status` and `/api/ai/chat`.
 *
 * Secret required in Cloudflare:
 *   npx wrangler secret put GEMINI_API_KEY
 * Optional vars in wrangler.toml:
 *   GEMINI_MODEL = "gemini-2.5-flash"
 *   ALLOWED_ORIGINS = "https://your-domain.com"
 */

const BASE_ALLOWED_ORIGINS = new Set([
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const ipBuckets = new Map();

function getAllowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return 'capacitor://localhost';
  if (BASE_ALLOWED_ORIGINS.has(origin)) return origin;

  const extra = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (extra.includes(origin)) return origin;

  return null;
}

function buildCorsHeaders(origin) {
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(payload, status, origin) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...buildCorsHeaders(origin),
    },
  });
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = ipBuckets.get(ip);
  if (!entry || now - entry.windowStart >= RATE_WINDOW_MS) {
    ipBuckets.set(ip, { windowStart: now, count: 1 });
    return { allowed: true, remaining: MAX_REQUESTS_PER_WINDOW - 1 };
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - entry.count),
  };
}

export default {
  async fetch(request, env) {
    const allowedOrigin = getAllowedOrigin(request, env);
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin) {
        return new Response('Forbidden origin', { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(allowedOrigin),
      });
    }

    if (!allowedOrigin) {
      return jsonResponse(
        {
          error: {
            code: 'AI_FORBIDDEN_ORIGIN',
            message: 'Origin not allowed by CreatorFlow AI proxy.',
            retryable: false,
          },
        },
        403,
        null
      );
    }

    if (url.pathname === '/api/health') {
      return jsonResponse({ ok: true, service: 'creatorflow-ai-worker' }, 200, allowedOrigin);
    }

    const configured = Boolean(env.GEMINI_API_KEY && String(env.GEMINI_API_KEY).trim());
    const activeModel = (env.GEMINI_MODEL || 'gemini-2.5-flash').trim();

    if (url.pathname === '/api/ai/status' && request.method === 'GET') {
      return jsonResponse(
        {
          configured,
          provider: 'Google Gemini (Cloudflare Edge)',
          activeModel: 'gemini-3.1-flash-lite',
          availableModels: ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'],
          promptRegistryVersion: '4.0.0',
          registeredToolCount: 20,
          streamingSupported: false,
          rateLimit: {
            maxRequestsPerMinute: MAX_REQUESTS_PER_WINDOW,
            remainingThisMinute: MAX_REQUESTS_PER_WINDOW,
          },
          configurationNote: configured
            ? 'Cloudflare Worker proxy ready.'
            : 'GEMINI_API_KEY secret is missing in Cloudflare Worker.',
        },
        200,
        allowedOrigin
      );
    }

    if (url.pathname === '/api/ai/chat' && request.method === 'POST') {
      const clientIp =
        request.headers.get('CF-Connecting-IP') ||
        request.headers.get('X-Forwarded-For') ||
        'unknown';
      const limit = checkRateLimit(clientIp);
      if (!limit.allowed) {
        return jsonResponse(
          {
            error: {
              code: 'AI_RATE_LIMITED',
              message: 'Too many requests. Please wait a minute and try again.',
              retryable: true,
              retryAfterSec: 60,
            },
          },
          429,
          allowedOrigin
        );
      }

      if (!configured) {
        return jsonResponse(
          {
            error: {
              code: 'AI_PROVIDER_NOT_CONFIGURED',
              message: 'GEMINI_API_KEY secret is not configured on the proxy server.',
              retryable: false,
            },
          },
          503,
          allowedOrigin
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse(
          {
            error: {
              code: 'AI_BAD_REQUEST',
              message: 'Invalid JSON request body.',
              retryable: false,
            },
          },
          400,
          allowedOrigin
        );
      }

      const incomingMessages = Array.isArray(body?.messages) ? body.messages : [];
      if (incomingMessages.length === 0) {
        return jsonResponse(
          {
            error: {
              code: 'AI_BAD_REQUEST',
              message: 'messages array is required.',
              retryable: false,
            },
          },
          400,
          allowedOrigin
        );
      }

      const contextDesc =
        typeof body?.projectContext?.description === 'string'
          ? body.projectContext.description
          : '';
      const systemText = [
        'You are CreatorFlow AI, a creative short-form studio partner.',
        body?.language ? `Language: ${body.language}` : '',
        body?.tone ? `Tone: ${body.tone}` : '',
        contextDesc ? `Context: ${contextDesc}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const geminiContents = incomingMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }],
      }));

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        activeModel
      )}:generateContent`;

      const upstream = await fetch(geminiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': String(env.GEMINI_API_KEY).trim(),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemText }] },
          contents: geminiContents,
          generationConfig: { temperature: 0.75 },
        }),
      });

      if (!upstream.ok) {
        const errPayload = await upstream.json().catch(() => ({}));
        return jsonResponse(
          {
            error: {
              code: upstream.status === 429 ? 'AI_RATE_LIMITED' : 'AI_UPSTREAM_ERROR',
              message:
                errPayload?.error?.message ||
                `Upstream Gemini error (HTTP ${upstream.status}).`,
              retryable: upstream.status >= 500 || upstream.status === 429,
            },
          },
          upstream.status >= 500 ? 502 : upstream.status,
          allowedOrigin
        );
      }

      const data = await upstream.json();
      const content =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => (typeof p?.text === 'string' ? p.text : ''))
          .join('')
          .trim() || '';

      return jsonResponse(
        {
          content,
          model: body?.model || 'gemini-3.1-flash-lite',
        },
        200,
        allowedOrigin
      );
    }

    return jsonResponse(
      {
        error: {
          code: 'NOT_FOUND',
          message: 'Route not found on CreatorFlow AI Worker.',
          retryable: false,
        },
      },
      404,
      allowedOrigin
    );
  },
};
