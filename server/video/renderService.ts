import { execFile, spawn, type ChildProcess } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import type {
  AspectRatioOption,
  ServerRendererCapabilities,
  ServerRenderJobRecord,
  VideoFrameRatePreference,
  VideoResolutionPreference,
} from '../../src/types/creatorflow';

const execFileAsync = promisify(execFile);

export const VIDEO_RENDER_LIMITS = {
  maxScenes: 25,
  maxTotalDurationSec: 180,
  maxConcurrentJobs: 2,
  jobTimeoutMs: 90_000,
  retentionMinutes: 30,
};

const VALID_JOB_ID_REGEX = /^[a-f0-9-]{8,64}$/;

const VALID_ASPECT_RATIOS = new Set<AspectRatioOption>(['16:9', '9:16', '1:1', '4:5']);
const VALID_RESOLUTIONS = new Set<VideoResolutionPreference>([
  '720p HD',
  '1080p Full HD',
  '1440p QHD',
  '4K UHD',
]);
const VALID_FPS = new Set<VideoFrameRatePreference>(['24fps', '25fps', '30fps', '60fps']);

export interface RenderAnimaticSceneInput {
  id?: string;
  order?: number;
  title: string;
  captionText?: string;
  narration?: string;
  visualDescription?: string;
  durationSec: number;
}

export interface CreateServerRenderJobPayload {
  videoProjectId: string;
  projectTitle: string;
  aspectRatio?: AspectRatioOption;
  resolution?: VideoResolutionPreference;
  frameRate?: VideoFrameRatePreference;
  scenes: RenderAnimaticSceneInput[];
}

export class VideoRenderError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.name = 'VideoRenderError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

interface InternalRenderJob {
  record: ServerRenderJobRecord;
  payload: {
    videoProjectId: string;
    projectTitle: string;
    aspectRatio: AspectRatioOption;
    resolution: VideoResolutionPreference;
    frameRate: VideoFrameRatePreference;
    scenes: Array<{
      order: number;
      title: string;
      captionText: string;
      visualNote: string;
      durationSec: number;
    }>;
  };
  outputPath?: string;
  activeChild?: ChildProcess | null;
  cancelled?: boolean;
}

const SCENE_PALETTE = [
  '0x0B1528',
  '0x10203A',
  '0x132238',
  '0x18203C',
  '0x0F2537',
  '0x1B1D36',
];

function detectSystemFontPath(): string | null {
  const candidates = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
    '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
    '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function resolveAnimaticDimensions(
  aspectRatio: AspectRatioOption,
  resolution: VideoResolutionPreference
): { width: number; height: number } {
  // Animatic preview caps longest side at 1280px for deterministic server render latency
  // while preserving exact requested aspect ratio and even dimensions required by yuv420p.
  const baseScale = resolution === '720p HD' ? 720 : 960;
  let width = 1280;
  let height = 720;

  if (aspectRatio === '16:9') {
    width = resolution === '720p HD' ? 1280 : 1280;
    height = 720;
  } else if (aspectRatio === '9:16') {
    width = 720;
    height = 1280;
  } else if (aspectRatio === '1:1') {
    width = baseScale;
    height = baseScale;
  } else if (aspectRatio === '4:5') {
    width = 720;
    height = 900;
  } else if (aspectRatio === '4:3') {
    width = 960;
    height = 720;
  }

  return {
    width: Math.max(320, width - (width % 2)),
    height: Math.max(320, height - (height % 2)),
  };
}

function parseFps(frameRate: VideoFrameRatePreference): number {
  const parsed = Number.parseInt(frameRate.replace(/[^0-9]/g, ''), 10);
  if (parsed === 24 || parsed === 25 || parsed === 30 || parsed === 60) {
    // Cap animatic encode fps at 30 for fast, reliable server output
    return Math.min(30, parsed);
  }
  return 24;
}

function sanitizeCardText(value: string, maxChars: number): string {
  // Strip control characters and keep printable UTF-8 lines safe for drawtext textfile
  const cleaned = String(value || '')
    .replace(/[\r\t]+/g, ' ')
    .replace(/[^\P{C}\n]/gu, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars - 1)}…`;
}

function wrapTextLines(text: string, maxLineLen: number, maxLines: number): string {
  const words = text.replace(/\n/g, ' ').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxLineLen) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.slice(0, maxLineLen);
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.slice(0, maxLines).join('\n');
}

function escapeFfmpegFilterPath(filePath: string): string {
  return filePath.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

function safeFileSlug(title: string): string {
  const slug = String(title || 'creatorflow-animatic')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'creatorflow-animatic';
}

export function createVideoRenderService(options?: { baseDir?: string }) {
  const baseDir = path.resolve(
    options?.baseDir || path.join(os.tmpdir(), 'creatorflow-video-renders')
  );
  fs.mkdirSync(baseDir, { recursive: true });

  const jobs = new Map<string, InternalRenderJob>();
  const pendingQueue: string[] = [];
  let runningCount = 0;
  let cachedCapabilities: ServerRendererCapabilities | null = null;
  const fontPath = detectSystemFontPath();

  function assertConfinedPath(targetPath: string): string {
    const resolved = path.resolve(targetPath);
    if (!resolved.startsWith(baseDir + path.sep)) {
      throw new VideoRenderError(400, 'INVALID_RENDER_PATH', 'Resolved render path is outside workspace.');
    }
    return resolved;
  }

  function sweepExpiredOutputs() {
    const now = Date.now();
    for (const job of jobs.values()) {
      if (job.outputPath && job.record.expiresAt) {
        const exp = Date.parse(job.record.expiresAt);
        if (Number.isFinite(exp) && exp < now) {
          try {
            if (fs.existsSync(job.outputPath)) {
              fs.unlinkSync(job.outputPath);
            }
          } catch {
            // Best-effort cleanup
          }
          job.outputPath = undefined;
        }
      }
    }
  }

  async function detectCapabilities(): Promise<ServerRendererCapabilities> {
    if (cachedCapabilities) return cachedCapabilities;

    let ffmpegAvailable = false;
    let ffmpegVersion = 'Unavailable';
    try {
      const { stdout } = await execFileAsync('ffmpeg', ['-version'], { timeout: 5000 });
      const firstLine = (stdout || '').split('\n')[0]?.trim() || 'ffmpeg detected';
      ffmpegAvailable = true;
      ffmpegVersion = firstLine;
    } catch {
      ffmpegAvailable = false;
      ffmpegVersion = 'FFmpeg not found on server';
    }

    cachedCapabilities = {
      ffmpegAvailable,
      ffmpegVersion,
      supportedOutputFormat: 'mp4',
      codec: 'H.264 (libx264) + AAC (silent track)',
      maxScenes: VIDEO_RENDER_LIMITS.maxScenes,
      maxTotalDurationSec: VIDEO_RENDER_LIMITS.maxTotalDurationSec,
      maxConcurrentJobs: VIDEO_RENDER_LIMITS.maxConcurrentJobs,
      retentionMinutes: VIDEO_RENDER_LIMITS.retentionMinutes,
      honestScopeNote: ffmpegAvailable
        ? 'Generates a real playable H.264/AAC .mp4 Storyboard Animatic / Timing Reel from your scene cards, captions, aspect ratio, and scene durations using server-side FFmpeg. It does not composite external raw camera footage or synthesize AI voiceover audio.'
        : 'Server-side FFmpeg is currently unavailable in this runtime. You can still export structured Production Briefs, Storyboard JSON, Shot Lists, and Cloud Render Specifications.',
    };

    return cachedCapabilities;
  }

  function spawnFfmpeg(
    args: string[],
    job: InternalRenderJob,
    timeoutMs: number
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      if (job.cancelled) {
        reject(new VideoRenderError(499, 'RENDER_CANCELLED', 'Render job was cancelled.'));
        return;
      }

      const child = spawn('ffmpeg', args, {
        shell: false,
        stdio: ['ignore', 'ignore', 'pipe'],
      });
      job.activeChild = child;

      let stderrTail = '';
      child.stderr?.on('data', (chunk: Buffer) => {
        stderrTail = (stderrTail + chunk.toString('utf8')).slice(-1500);
      });

      const timer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
        reject(
          new VideoRenderError(
            504,
            'RENDER_TIMEOUT',
            `Render exceeded the ${Math.round(timeoutMs / 1000)}s server time limit.`
          )
        );
      }, timeoutMs);

      child.on('error', (err) => {
        clearTimeout(timer);
        job.activeChild = null;
        reject(new VideoRenderError(500, 'FFMPEG_SPAWN_FAILED', err.message));
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        job.activeChild = null;
        if (job.cancelled) {
          reject(new VideoRenderError(499, 'RENDER_CANCELLED', 'Render job was cancelled.'));
          return;
        }
        if (code === 0) {
          resolve();
        } else {
          reject(
            new VideoRenderError(
              500,
              'FFMPEG_FAILED',
              `FFmpeg exited with code ${code ?? 'unknown'}: ${stderrTail.slice(-260) || 'encoding error'}`
            )
          );
        }
      });
    });
  }

  async function processJob(jobId: string) {
    const job = jobs.get(jobId);
    if (!job || job.cancelled) return;

    const caps = await detectCapabilities();
    if (!caps.ffmpegAvailable) {
      job.record.status = 'failed';
      job.record.errorMessage = 'FFmpeg is unavailable on this server.';
      job.record.completedAt = new Date().toISOString();
      return;
    }

    const jobTempDir = assertConfinedPath(path.join(baseDir, `tmp-${jobId}`));
    const outputFileName = `${safeFileSlug(job.payload.projectTitle)}-${jobId.slice(0, 8)}.mp4`;
    const outputPath = assertConfinedPath(path.join(baseDir, outputFileName));

    fs.mkdirSync(jobTempDir, { recursive: true });
    job.record.status = 'processing';
    job.record.startedAt = new Date().toISOString();
    job.record.completedScenes = 0;
    job.record.errorMessage = undefined;

    const { width, height } = resolveAnimaticDimensions(
      job.payload.aspectRatio,
      job.payload.resolution
    );
    const fps = parseFps(job.payload.frameRate);
    const startedAtMs = Date.now();

    try {
      const segmentPaths: string[] = [];

      for (let i = 0; i < job.payload.scenes.length; i += 1) {
        if (job.cancelled) {
          throw new VideoRenderError(499, 'RENDER_CANCELLED', 'Render job cancelled by user.');
        }

        const scene = job.payload.scenes[i];
        const segPath = assertConfinedPath(path.join(jobTempDir, `seg-${String(i).padStart(3, '0')}.mp4`));
        const bgColor = SCENE_PALETTE[i % SCENE_PALETTE.length];

        const headerTextFile = assertConfinedPath(path.join(jobTempDir, `hdr-${i}.txt`));
        const titleTextFile = assertConfinedPath(path.join(jobTempDir, `ttl-${i}.txt`));
        const bodyTextFile = assertConfinedPath(path.join(jobTempDir, `bdy-${i}.txt`));

        const headerStr = sanitizeCardText(
          `SCENE ${scene.order} OF ${job.payload.scenes.length}  |  ${scene.durationSec}s  |  ${job.payload.aspectRatio}`,
          90
        );
        const titleStr = wrapTextLines(sanitizeCardText(scene.title, 120) || `Scene ${scene.order}`, 28, 2);
        const bodySource =
          scene.captionText || scene.visualNote || 'Storyboard timing preview card';
        const bodyStr = wrapTextLines(sanitizeCardText(bodySource, 220), 42, 4);

        fs.writeFileSync(headerTextFile, headerStr, 'utf8');
        fs.writeFileSync(titleTextFile, titleStr, 'utf8');
        fs.writeFileSync(bodyTextFile, bodyStr, 'utf8');

        const filters: string[] = [
          `drawbox=x=0:y=0:w=iw:h=8:color=0x38BDF8@0.95:t=fill`,
          `drawbox=x=36:y=36:w=iw-72:h=ih-72:color=0x38BDF8@0.22:t=2`,
        ];

        if (fontPath) {
          const escFont = escapeFfmpegFilterPath(fontPath);
          const headerFontSize = Math.max(18, Math.round(Math.min(width, height) * 0.032));
          const titleFontSize = Math.max(26, Math.round(Math.min(width, height) * 0.058));
          const bodyFontSize = Math.max(20, Math.round(Math.min(width, height) * 0.036));

          filters.push(
            `drawtext=fontfile='${escFont}':textfile='${escapeFfmpegFilterPath(headerTextFile)}':fontcolor=0x38BDF8:fontsize=${headerFontSize}:x=64:y=68`,
            `drawtext=fontfile='${escFont}':textfile='${escapeFfmpegFilterPath(titleTextFile)}':fontcolor=0xF8FAFC:fontsize=${titleFontSize}:line_spacing=10:x=64:y=h*0.30`,
            `drawtext=fontfile='${escFont}':textfile='${escapeFfmpegFilterPath(bodyTextFile)}':fontcolor=0xCBD5E1:fontsize=${bodyFontSize}:line_spacing=10:x=64:y=h*0.56`
          );
        }

        const remainingTimeout = Math.max(
          10_000,
          VIDEO_RENDER_LIMITS.jobTimeoutMs - (Date.now() - startedAtMs)
        );

        const segArgs = [
          '-y',
          '-f',
          'lavfi',
          '-i',
          `color=c=${bgColor}:s=${width}x${height}:r=${fps}:d=${scene.durationSec}`,
          '-vf',
          filters.join(','),
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-pix_fmt',
          'yuv420p',
          '-r',
          String(fps),
          '-an',
          segPath,
        ];

        await spawnFfmpeg(segArgs, job, remainingTimeout);
        segmentPaths.push(segPath);
        job.record.completedScenes = i + 1;
      }

      const concatListPath = assertConfinedPath(path.join(jobTempDir, 'concat.txt'));
      const concatContent = segmentPaths
        .map((seg) => `file '${seg.replace(/'/g, "'\\''")}'`)
        .join('\n');
      fs.writeFileSync(concatListPath, concatContent, 'utf8');

      const remainingTimeout = Math.max(
        10_000,
        VIDEO_RENDER_LIMITS.jobTimeoutMs - (Date.now() - startedAtMs)
      );

      // Concatenate storyboard segments and mux a clean silent AAC track so players recognize standard MP4 A/V streams
      const muxArgs = [
        '-y',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        concatListPath,
        '-f',
        'lavfi',
        '-i',
        'anullsrc=channel_layout=stereo:sample_rate=44100',
        '-c:v',
        'copy',
        '-c:a',
        'aac',
        '-b:a',
        '96k',
        '-shortest',
        '-movflags',
        '+faststart',
        outputPath,
      ];

      await spawnFfmpeg(muxArgs, job, remainingTimeout);

      const stats = fs.statSync(outputPath);
      if (!stats.size) {
        throw new VideoRenderError(500, 'EMPTY_RENDER_OUTPUT', 'Rendered MP4 file was empty.');
      }

      const completedAt = new Date();
      const expiresAt = new Date(
        completedAt.getTime() + VIDEO_RENDER_LIMITS.retentionMinutes * 60_000
      );

      job.outputPath = outputPath;
      job.record.status = 'completed';
      job.record.outputFileName = outputFileName;
      job.record.outputSizeBytes = stats.size;
      job.record.completedAt = completedAt.toISOString();
      job.record.expiresAt = expiresAt.toISOString();
    } catch (err) {
      if (job.cancelled) {
        job.record.status = 'cancelled';
        job.record.errorMessage = 'Cancelled by user.';
        job.record.completedAt = new Date().toISOString();
      } else {
        job.record.status = 'failed';
        job.record.errorMessage =
          err instanceof Error ? err.message : 'Unexpected server error while rendering animatic.';
        job.record.completedAt = new Date().toISOString();
      }
      try {
        if (fs.existsSync(outputPath)) {
          fs.unlinkSync(outputPath);
        }
      } catch {
        // ignore cleanup error
      }
    } finally {
      try {
        fs.rmSync(jobTempDir, { recursive: true, force: true });
      } catch {
        // ignore temp cleanup error
      }
    }
  }

  function pumpQueue() {
    sweepExpiredOutputs();
    while (runningCount < VIDEO_RENDER_LIMITS.maxConcurrentJobs && pendingQueue.length > 0) {
      const nextId = pendingQueue.shift();
      if (!nextId) break;
      const job = jobs.get(nextId);
      if (!job || job.cancelled || job.record.status !== 'queued') continue;

      runningCount += 1;
      void processJob(nextId).finally(() => {
        runningCount = Math.max(0, runningCount - 1);
        pumpQueue();
      });
    }
  }

  async function createJob(payload: CreateServerRenderJobPayload): Promise<ServerRenderJobRecord> {
    sweepExpiredOutputs();
    const caps = await detectCapabilities();
    if (!caps.ffmpegAvailable) {
      throw new VideoRenderError(
        503,
        'FFMPEG_UNAVAILABLE',
        'Server-side FFmpeg rendering is unavailable in this environment.'
      );
    }

    const videoProjectId = String(payload?.videoProjectId || '').trim();
    const projectTitle = sanitizeCardText(payload?.projectTitle || 'Untitled Video Project', 120);
    if (!videoProjectId) {
      throw new VideoRenderError(400, 'INVALID_REQUEST', 'videoProjectId is required.');
    }

    if (!Array.isArray(payload?.scenes) || payload.scenes.length === 0) {
      throw new VideoRenderError(
        400,
        'NO_SCENES',
        'Add at least one storyboard scene before rendering an animatic MP4.'
      );
    }

    if (payload.scenes.length > VIDEO_RENDER_LIMITS.maxScenes) {
      throw new VideoRenderError(
        400,
        'TOO_MANY_SCENES',
        `Storyboard animatic renders support up to ${VIDEO_RENDER_LIMITS.maxScenes} scenes per job.`
      );
    }

    const cleanScenes = payload.scenes.map((scene, idx) => ({
      order: Number.isFinite(Number(scene.order)) ? Math.max(1, Math.round(Number(scene.order))) : idx + 1,
      title: sanitizeCardText(scene.title || `Scene ${idx + 1}`, 120) || `Scene ${idx + 1}`,
      captionText: sanitizeCardText(scene.captionText || '', 220),
      visualNote: sanitizeCardText(scene.visualDescription || scene.narration || '', 220),
      durationSec: Math.max(1, Math.min(30, Math.round(Number(scene.durationSec) || 4))),
    }));

    const totalDurationSec = cleanScenes.reduce((sum, s) => sum + s.durationSec, 0);
    if (totalDurationSec > VIDEO_RENDER_LIMITS.maxTotalDurationSec) {
      throw new VideoRenderError(
        400,
        'DURATION_LIMIT_EXCEEDED',
        `Total animatic duration (${totalDurationSec}s) exceeds the ${VIDEO_RENDER_LIMITS.maxTotalDurationSec}s server cap. Trim scene durations or render a shorter preview cut.`
      );
    }

    const aspectRatio: AspectRatioOption = VALID_ASPECT_RATIOS.has(
      payload.aspectRatio as AspectRatioOption
    )
      ? (payload.aspectRatio as AspectRatioOption)
      : '16:9';
    const resolution: VideoResolutionPreference = VALID_RESOLUTIONS.has(
      payload.resolution as VideoResolutionPreference
    )
      ? (payload.resolution as VideoResolutionPreference)
      : '1080p Full HD';
    const frameRate: VideoFrameRatePreference = VALID_FPS.has(
      payload.frameRate as VideoFrameRatePreference
    )
      ? (payload.frameRate as VideoFrameRatePreference)
      : '24fps';

    const id = crypto.randomUUID();
    const record: ServerRenderJobRecord = {
      id,
      videoProjectId,
      projectTitle,
      status: 'queued',
      aspectRatio,
      resolution,
      frameRate,
      sceneCount: cleanScenes.length,
      completedScenes: 0,
      totalDurationSec,
      createdAt: new Date().toISOString(),
    };

    jobs.set(id, {
      record,
      payload: {
        videoProjectId,
        projectTitle,
        aspectRatio,
        resolution,
        frameRate,
        scenes: cleanScenes,
      },
    });
    pendingQueue.push(id);
    pumpQueue();

    return { ...record };
  }

  function listJobs(videoProjectId?: string): ServerRenderJobRecord[] {
    sweepExpiredOutputs();
    const all = Array.from(jobs.values()).map((j) => ({ ...j.record }));
    const filtered = videoProjectId
      ? all.filter((j) => j.videoProjectId === videoProjectId)
      : all;
    return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  }

  function getJob(jobId: string): ServerRenderJobRecord {
    if (!VALID_JOB_ID_REGEX.test(jobId)) {
      throw new VideoRenderError(400, 'INVALID_JOB_ID', 'Invalid render job ID.');
    }
    sweepExpiredOutputs();
    const job = jobs.get(jobId);
    if (!job) {
      throw new VideoRenderError(404, 'JOB_NOT_FOUND', 'Render job not found.');
    }
    return { ...job.record };
  }

  function cancelJob(jobId: string): ServerRenderJobRecord {
    if (!VALID_JOB_ID_REGEX.test(jobId)) {
      throw new VideoRenderError(400, 'INVALID_JOB_ID', 'Invalid render job ID.');
    }
    const job = jobs.get(jobId);
    if (!job) {
      throw new VideoRenderError(404, 'JOB_NOT_FOUND', 'Render job not found.');
    }
    if (job.record.status === 'completed' || job.record.status === 'failed') {
      return { ...job.record };
    }
    job.cancelled = true;
    job.record.status = 'cancelled';
    job.record.errorMessage = 'Cancelled by user.';
    job.record.completedAt = new Date().toISOString();
    if (job.activeChild) {
      try {
        job.activeChild.kill('SIGTERM');
      } catch {
        // ignore
      }
    }
    return { ...job.record };
  }

  function retryJob(jobId: string): ServerRenderJobRecord {
    if (!VALID_JOB_ID_REGEX.test(jobId)) {
      throw new VideoRenderError(400, 'INVALID_JOB_ID', 'Invalid render job ID.');
    }
    const job = jobs.get(jobId);
    if (!job) {
      throw new VideoRenderError(404, 'JOB_NOT_FOUND', 'Render job not found.');
    }
    if (job.record.status === 'queued' || job.record.status === 'processing') {
      return { ...job.record };
    }
    job.cancelled = false;
    job.outputPath = undefined;
    job.record.status = 'queued';
    job.record.completedScenes = 0;
    job.record.errorMessage = undefined;
    job.record.startedAt = undefined;
    job.record.completedAt = undefined;
    job.record.expiresAt = undefined;
    job.record.outputFileName = undefined;
    job.record.outputSizeBytes = undefined;
    pendingQueue.push(jobId);
    pumpQueue();
    return { ...job.record };
  }

  function getDownloadableFile(jobId: string): { filePath: string; fileName: string; sizeBytes: number } {
    if (!VALID_JOB_ID_REGEX.test(jobId)) {
      throw new VideoRenderError(400, 'INVALID_JOB_ID', 'Invalid render job ID.');
    }
    sweepExpiredOutputs();
    const job = jobs.get(jobId);
    if (!job) {
      throw new VideoRenderError(404, 'JOB_NOT_FOUND', 'Render job not found.');
    }
    if (job.record.status !== 'completed' || !job.outputPath) {
      throw new VideoRenderError(
        409,
        'OUTPUT_NOT_READY',
        'Rendered MP4 file is not ready or has expired after retention window.'
      );
    }
    const safePath = assertConfinedPath(job.outputPath);
    if (!fs.existsSync(safePath)) {
      throw new VideoRenderError(410, 'OUTPUT_EXPIRED', 'Rendered MP4 file has expired and been cleaned up.');
    }
    const stats = fs.statSync(safePath);
    return {
      filePath: safePath,
      fileName: job.record.outputFileName || `creatorflow-animatic-${jobId.slice(0, 8)}.mp4`,
      sizeBytes: stats.size,
    };
  }

  return {
    getCapabilities: detectCapabilities,
    createJob,
    listJobs,
    getJob,
    cancelJob,
    retryJob,
    getDownloadableFile,
  };
}

export const serverVideoRenderService = createVideoRenderService();
