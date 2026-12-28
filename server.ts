import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AiServiceError,
  createSlidingWindowRateLimiter,
  serverAiService,
} from './server/ai/geminiService';
import {
  serverVideoRenderService,
  VideoRenderError,
} from './server/video/renderService';
import {
  AccountDeletionError,
  serverAccountDeletionService,
} from './server/account/accountDeletionService';
import type { AiChatRequest, AiToolRequest } from './src/types/ai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

const CAPACITOR_CORS_ORIGINS = [
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
] as const;

const LOCAL_DEV_CORS_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://localhost:3000',
  'https://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
] as const;

function parseOriginCandidate(raw?: string | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed === '*' || trimmed.includes('<') || trimmed.startsWith('MY_')) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== 'http:' &&
      parsed.protocol !== 'https:' &&
      parsed.protocol !== 'capacitor:'
    ) {
      return null;
    }
    return parsed.origin === 'null'
      ? `${parsed.protocol}//${parsed.host}`
      : parsed.origin;
  } catch {
    return null;
  }
}

export function getTrustedCorsOrigins(env: NodeJS.ProcessEnv = process.env): Set<string> {
  const allowed = new Set<string>([...CAPACITOR_CORS_ORIGINS, ...LOCAL_DEV_CORS_ORIGINS]);

  const appOrigin = parseOriginCandidate(env.APP_URL);
  if (appOrigin) allowed.add(appOrigin);

  const extra = (env.CORS_ALLOWED_ORIGINS || '').split(',');
  for (const item of extra) {
    const parsed = parseOriginCandidate(item);
    if (parsed) allowed.add(parsed);
  }

  return allowed;
}

export function isTrustedCorsOrigin(
  originHeader: string | undefined,
  requestHostHeader?: string | string[],
  env: NodeJS.ProcessEnv = process.env
): boolean {
  const normalized = parseOriginCandidate(originHeader);
  if (!normalized) return false;

  if (getTrustedCorsOrigins(env).has(normalized)) {
    return true;
  }

  const hostRaw = Array.isArray(requestHostHeader)
    ? requestHostHeader[0]
    : requestHostHeader;
  const host = (hostRaw || '').split(',')[0].trim().toLowerCase();
  if (host) {
    try {
      const originUrl = new URL(normalized);
      if (
        (originUrl.protocol === 'http:' || originUrl.protocol === 'https:') &&
        originUrl.host.toLowerCase() === host
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    const firstHop = forwarded.split(',')[0].trim().slice(0, 64);
    if (firstHop) return firstHop;
  }
  return String(req.ip || req.socket.remoteAddress || 'local').slice(0, 64);
}

export function createApiApp() {
  const app = express();
  const renderJobLimiter = createSlidingWindowRateLimiter(12);
  const accountDeleteLimiter = createSlidingWindowRateLimiter(5);

  app.disable('x-powered-by');

  // Explicit CORS policy for Capacitor mobile shells and trusted web origins (no wildcard '*')
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const originHeader = req.headers.origin;
    res.setHeader('Vary', 'Origin');

    if (typeof originHeader === 'string' && originHeader.trim()) {
      const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
      if (!isTrustedCorsOrigin(originHeader, requestHost)) {
        res.status(403).json({
          error: {
            code: 'CORS_ORIGIN_FORBIDDEN',
            message: 'Origin is not allowed to access CreatorFlow API endpoints.',
          },
        });
        return;
      }

      const safeOrigin = parseOriginCandidate(originHeader);
      if (safeOrigin) {
        res.setHeader('Access-Control-Allow-Origin', safeOrigin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, Accept'
        );
        res.setHeader(
          'Access-Control-Expose-Headers',
          'Retry-After, Content-Disposition'
        );
        res.setHeader('Access-Control-Max-Age', '86400');
      }
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    next();
  });

  // Scoped 7 MB JSON parser solely for optional <=4 MB base64 raster image inspection
  app.use('/api/ai/media/analyze-asset', express.json({ limit: '7mb' }));
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'creatorflow-api' });
  });

  app.get('/api/ai/status', (req: Request, res: Response) => {
    res.json(serverAiService.getStatus(getClientKey(req)));
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const body = req.body as AiChatRequest;
      const result = await serverAiService.chat(body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while processing AI chat.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/chat/stream', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (event: string, data: unknown) => {
      if (res.writableEnded) return;
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const body = req.body as AiChatRequest;
      await serverAiService.streamChat(
        body,
        {
          onChunk: (delta) => writeEvent('chunk', { delta }),
          onDone: (final) => writeEvent('done', final),
        },
        {
          clientKey: getClientKey(req),
          signal: controller.signal,
        }
      );
      if (!res.writableEnded) res.end();
    } catch (err) {
      if (err instanceof AiServiceError) {
        writeEvent('error', err.toPayload().error);
      } else {
        writeEvent('error', {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error during AI stream.',
          retryable: true,
        });
      }
      if (!res.writableEnded) res.end();
    }
  });

  app.post('/api/ai/tool', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const body = req.body as AiToolRequest;
      const result = await serverAiService.runTool(body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while running AI tool.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/ideas/generate', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.generateIdeas(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while generating ideas.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/ideas/develop', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.developIdea(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while developing idea.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/ideas/evaluate', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.evaluateIdea(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while evaluating idea.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/planner/schedule', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.generateSmartSchedule(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while generating smart schedule.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/planner/best-time', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.recommendBestTimes(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while recommending publishing times.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/planner/action', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.runPlannerAction(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while running planner AI action.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/scripts/generate', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.generateScript(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while generating script.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/scripts/hooks', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.runHookLab(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while running Hook Lab.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/scripts/refine', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.refineScript(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while refining script.',
          retryable: true,
        },
      });
    }
  });

  app.post('/api/ai/scripts/analyze', async (req: Request, res: Response) => {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    try {
      const result = await serverAiService.analyzeScript(req.body, {
        clientKey: getClientKey(req),
        signal: controller.signal,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AiServiceError) {
        if (err.retryAfterSec) {
          res.setHeader('Retry-After', String(err.retryAfterSec));
        }
        res.status(err.statusCode).json(err.toPayload());
        return;
      }
      res.status(500).json({
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'Unexpected server error while analyzing script.',
          retryable: true,
        },
      });
    }
  });

  // ---------------- Stage 7: Video Studio Centralized AI Routes ----------------

  const handleAiJsonRoute = <T,>(
    pathRoute: string,
    executor: (
      body: Record<string, unknown>,
      opts: { clientKey: string; signal: AbortSignal }
    ) => Promise<T>,
    fallbackMessage: string
  ) => {
    app.post(pathRoute, async (req: Request, res: Response) => {
      const controller = new AbortController();
      res.on('close', () => {
        if (!res.writableEnded) controller.abort();
      });

      try {
        const result = await executor(req.body, {
          clientKey: getClientKey(req),
          signal: controller.signal,
        });
        res.json(result);
      } catch (err) {
        if (err instanceof AiServiceError) {
          if (err.retryAfterSec) {
            res.setHeader('Retry-After', String(err.retryAfterSec));
          }
          res.status(err.statusCode).json(err.toPayload());
          return;
        }
        res.status(500).json({
          error: {
            code: 'AI_UPSTREAM_ERROR',
            message: fallbackMessage,
            retryable: true,
          },
        });
      }
    });
  };

  handleAiJsonRoute(
    '/api/ai/video/plan',
    (body, opts) => serverAiService.generateVideoPlan(body as never, opts),
    'Unexpected server error while generating video production plan.'
  );
  handleAiJsonRoute(
    '/api/ai/video/scenes-from-script',
    (body, opts) => serverAiService.generateScenesFromScript(body as never, opts),
    'Unexpected server error while converting script to scenes.'
  );
  handleAiJsonRoute(
    '/api/ai/video/scene-action',
    (body, opts) => serverAiService.runVideoSceneAction(body as never, opts),
    'Unexpected server error while running scene-level AI action.'
  );
  handleAiJsonRoute(
    '/api/ai/video/shot-list',
    (body, opts) => serverAiService.generateShotList(body as never, opts),
    'Unexpected server error while generating shot list.'
  );
  handleAiJsonRoute(
    '/api/ai/video/visual-prompt',
    (body, opts) => serverAiService.generateVisualPrompt(body as never, opts),
    'Unexpected server error while generating structured visual text prompt.'
  );
  handleAiJsonRoute(
    '/api/ai/video/voiceover',
    (body, opts) => serverAiService.runVoiceoverAction(body as never, opts),
    'Unexpected server error while running voiceover planning action.'
  );
  handleAiJsonRoute(
    '/api/ai/video/checklist',
    (body, opts) => serverAiService.generateVideoChecklist(body as never, opts),
    'Unexpected server error while generating production checklist.'
  );
  handleAiJsonRoute(
    '/api/ai/video/quality-review',
    (body, opts) => serverAiService.reviewVideoProduction(body as never, opts),
    'Unexpected server error while running video production quality review.'
  );

  // ---------------- Stage 8: Design Studio Centralized AI Routes ----------------

  handleAiJsonRoute(
    '/api/ai/design/concept',
    (body, opts) => serverAiService.generateDesignConcept(body as never, opts),
    'Unexpected server error while generating visual design concept.'
  );
  handleAiJsonRoute(
    '/api/ai/design/action',
    (body, opts) => serverAiService.runDesignAction(body as never, opts),
    'Unexpected server error while running Design Studio AI action.'
  );

  // ---------------- Stage 9: Media Library Centralized AI Routes ----------------

  handleAiJsonRoute(
    '/api/ai/media/analyze-asset',
    (body, opts) => serverAiService.analyzeMediaAsset(body as never, opts),
    'Unexpected server error while analyzing media asset.'
  );
  handleAiJsonRoute(
    '/api/ai/media/production-match',
    (body, opts) => serverAiService.matchMediaToProduction(body as never, opts),
    'Unexpected server error while matching media assets to production scenes.'
  );

  // ---------------- Stage 10: Review Center & Caption Studio AI Routes ----------------

  handleAiJsonRoute(
    '/api/ai/review-analyze',
    (body, opts) => serverAiService.analyzeContentForReview(body as never, opts),
    'Unexpected server error while running AI Review Assistant.'
  );
  handleAiJsonRoute(
    '/api/ai/review-caption-assist',
    (body, opts) => serverAiService.assistReviewCaption(body as never, opts),
    'Unexpected server error while generating caption and hashtag draft.'
  );

  // ---------------- Stage 11: Analytics Lab AI Performance Analyst Route ----------------

  handleAiJsonRoute(
    '/api/ai/analytics/analyze',
    (body, opts) => serverAiService.analyzePerformanceAnalytics(body as never, opts),
    'Unexpected server error while running AI Performance Analyst.'
  );

  // ---------------- Stage 13: Productivity, Repurposing & Adaptation AI Routes ----------------

  handleAiJsonRoute(
    '/api/ai/productivity/repurpose',
    (body, opts) => serverAiService.repurposeContent(body as never, opts),
    'Unexpected server error while repurposing content.'
  );
  handleAiJsonRoute(
    '/api/ai/productivity/adapt',
    (body, opts) => serverAiService.adaptContentForPlatforms(body as never, opts),
    'Unexpected server error while adapting content across platforms.'
  );
  handleAiJsonRoute(
    '/api/ai/productivity/assist',
    (body, opts) => serverAiService.analyzeProductivityWorkspace(body as never, opts),
    'Unexpected server error while running Smart Productivity Assistant.'
  );

  // ---------------- Stage 7: Real Server-Side FFmpeg Animatic Render Queue ----------------

  const sendRenderError = (res: Response, err: unknown, fallback: string) => {
    if (err instanceof VideoRenderError) {
      res.status(err.statusCode).json({ error: { code: err.code, message: err.message } });
      return;
    }
    res.status(500).json({ error: { code: 'RENDER_ERROR', message: fallback } });
  };

  app.get('/api/video/render-capabilities', async (_req: Request, res: Response) => {
    try {
      const caps = await serverVideoRenderService.getCapabilities();
      res.json(caps);
    } catch (err) {
      sendRenderError(res, err, 'Failed to inspect server render capabilities.');
    }
  });

  app.get('/api/video/render-jobs', (req: Request, res: Response) => {
    try {
      const videoProjectId =
        typeof req.query.videoProjectId === 'string' ? req.query.videoProjectId : undefined;
      res.json({ jobs: serverVideoRenderService.listJobs(videoProjectId) });
    } catch (err) {
      sendRenderError(res, err, 'Failed to list render jobs.');
    }
  });

  app.post('/api/video/render-jobs', async (req: Request, res: Response) => {
    const limit = renderJobLimiter.check(getClientKey(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({
        error: {
          code: 'RENDER_RATE_LIMITED',
          message: `Too many render requests. Please wait ${limit.retryAfterSec}s before starting another render.`,
        },
      });
      return;
    }
    try {
      const job = await serverVideoRenderService.createJob(req.body);
      res.status(202).json({ job });
    } catch (err) {
      sendRenderError(res, err, 'Failed to create animatic render job.');
    }
  });

  app.get('/api/video/render-jobs/:jobId', (req: Request, res: Response) => {
    try {
      const job = serverVideoRenderService.getJob(req.params.jobId);
      res.json({ job });
    } catch (err) {
      sendRenderError(res, err, 'Failed to load render job.');
    }
  });

  app.post('/api/video/render-jobs/:jobId/cancel', (req: Request, res: Response) => {
    try {
      const job = serverVideoRenderService.cancelJob(req.params.jobId);
      res.json({ job });
    } catch (err) {
      sendRenderError(res, err, 'Failed to cancel render job.');
    }
  });

  app.post('/api/video/render-jobs/:jobId/retry', (req: Request, res: Response) => {
    try {
      const job = serverVideoRenderService.retryJob(req.params.jobId);
      res.status(202).json({ job });
    } catch (err) {
      sendRenderError(res, err, 'Failed to retry render job.');
    }
  });

  app.get('/api/video/render-jobs/:jobId/download', (req: Request, res: Response) => {
    try {
      const file = serverVideoRenderService.getDownloadableFile(req.params.jobId);
      res.setHeader('Content-Type', 'video/mp4');
      res.setHeader('Content-Length', String(file.sizeBytes));
      const safeHeaderFileName = file.fileName.replace(/[\r\n"\\]/g, '') || 'animatic.mp4';
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeHeaderFileName}"`
      );
      res.sendFile(file.filePath);
    } catch (err) {
      sendRenderError(res, err, 'Failed to download rendered animatic.');
    }
  });

  // ---------------- Stage 12: Account Deletion Capability & Verified Removal ----------------

  app.get('/api/account/deletion-capability', (_req: Request, res: Response) => {
    res.json(serverAccountDeletionService.getCapability());
  });

  app.post('/api/account/delete', async (req: Request, res: Response) => {
    const limit = accountDeleteLimiter.check(getClientKey(req));
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSec));
      res.status(429).json({
        error: {
          code: 'ACCOUNT_DELETION_RATE_LIMITED',
          message: `Too many account deletion attempts. Please wait ${limit.retryAfterSec}s before trying again.`,
        },
      });
      return;
    }
    try {
      const authHeader = String(req.headers.authorization || '');
      const jwt = authHeader.toLowerCase().startsWith('bearer ')
        ? authHeader.slice(7).trim()
        : '';
      const body = (req.body || {}) as {
        confirmEmail?: unknown;
        confirmPhrase?: unknown;
      };
      const result = await serverAccountDeletionService.deleteVerifiedAccount({
        jwt,
        confirmEmail: typeof body.confirmEmail === 'string' ? body.confirmEmail : '',
        confirmPhrase: typeof body.confirmPhrase === 'string' ? body.confirmPhrase : '',
      });
      res.json(result);
    } catch (err) {
      if (err instanceof AccountDeletionError) {
        res.status(err.statusCode).json({
          error: { code: err.code, message: err.message },
        });
        return;
      }
      res.status(500).json({
        error: {
          code: 'ACCOUNT_DELETION_FAILED',
          message: 'Unexpected server error while processing account deletion.',
        },
      });
    }
  });

  // Catch malformed JSON bodies cleanly without leaking HTML stack traces
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const syntaxErr = err as { status?: number; type?: string; message?: string };
    if (syntaxErr && (syntaxErr.type === 'entity.parse.failed' || syntaxErr.status === 400)) {
      res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Request body must be valid JSON.',
        },
      });
      return;
    }
    if (syntaxErr && syntaxErr.type === 'entity.too.large') {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload exceeds the maximum allowed size.',
        },
      });
      return;
    }
    next(err);
  });

  return app;
}

async function startServer() {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (isProd) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`CreatorFlow server listening on http://${HOST}:${PORT}`);
  });
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start CreatorFlow server:', err);
    process.exit(1);
  });
}
