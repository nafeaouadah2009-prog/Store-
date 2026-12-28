import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  Info,
  Loader2,
  Play,
  Printer,
  RefreshCw,
  RotateCcw,
  Square,
  XCircle,
} from 'lucide-react';
import type {
  MediaAsset,
  ServerRendererCapabilities,
  ServerRenderJobRecord,
  StudioScript,
  VideoProductionProject,
} from '../../types/creatorflow';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import {
  cancelServerRenderJob,
  createServerRenderJob,
  fetchServerRenderCapabilities,
  getServerRenderDownloadUrl,
  listServerRenderJobs,
  retryServerRenderJob,
} from '../../services/aiClientService';
import {
  buildChecklistExport,
  buildEscapedVideoPrintableHtml,
  buildFullVideoProjectJsonExport,
  buildMediaManifestExport,
  buildNarrationDocumentExport,
  buildProductionBriefExport,
  buildSceneBreakdownExport,
  buildShotListCsvExport,
  buildShotListTxtExport,
  buildStoryboardJsonExport,
  DEFAULT_VIDEO_EXPORT_SELECTION,
  formatVideoDuration,
  getTotalScenesDuration,
  VideoExportSelection,
} from '../../utils/videoStudioUtils';

interface VideoExportAndRenderPanelProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  linkedScript: StudioScript | null;
  authUser?: AppwriteAuthUser | null;
  onTriggerCloudRenderSpec?: (params: {
    resolution: string;
    durationSec: number;
    spec: Record<string, unknown>;
  }) => Promise<string | null>;
  onToast?: (msg: string) => void;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function slugifyFile(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'video-project'
  );
}

function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const VideoExportAndRenderPanel: React.FC<VideoExportAndRenderPanelProps> = ({
  project,
  mediaAssets,
  linkedScript,
  authUser,
  onTriggerCloudRenderSpec,
  onToast,
}) => {
  const [capabilities, setCapabilities] = useState<ServerRendererCapabilities | null>(null);
  const [jobs, setJobs] = useState<ServerRenderJobRecord[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(true);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [previewJobId, setPreviewJobId] = useState<string | null>(null);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [selection, setSelection] = useState<VideoExportSelection>(DEFAULT_VIDEO_EXPORT_SELECTION);
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  const totalDurationSec = getTotalScenesDuration(project.scenes);
  const slug = slugifyFile(project.title);

  const refreshQueue = useCallback(async () => {
    try {
      const [caps, jobList] = await Promise.all([
        fetchServerRenderCapabilities(),
        listServerRenderJobs(project.id),
      ]);
      setCapabilities(caps);
      setJobs(jobList);
      setQueueError(null);
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : 'Unable to reach server render queue.');
    } finally {
      setLoadingQueue(false);
    }
  }, [project.id]);

  useEffect(() => {
    setLoadingQueue(true);
    void refreshQueue();
  }, [refreshQueue]);

  // Poll while any render job is actively queued or processing
  const hasActiveJob = jobs.some((j) => j.status === 'queued' || j.status === 'processing');
  useEffect(() => {
    if (!hasActiveJob) return;
    const timer = window.setInterval(() => {
      void listServerRenderJobs(project.id)
        .then((nextJobs) => setJobs(nextJobs))
        .catch(() => {
          // Keep last known state on transient poll error
        });
    }, 1200);
    return () => window.clearInterval(timer);
  }, [hasActiveJob, project.id]);

  const handleStartAnimaticRender = async () => {
    if (project.scenes.length === 0) {
      setQueueError('Add at least one storyboard scene before rendering an animatic MP4.');
      return;
    }
    setSubmitting(true);
    setQueueError(null);
    try {
      const created = await createServerRenderJob({
        videoProjectId: project.id,
        projectTitle: project.title,
        aspectRatio: project.aspectRatio,
        resolution: project.resolutionPreference,
        frameRate: project.frameRatePreference,
        scenes: project.scenes.map((s) => ({
          id: s.id,
          order: s.order,
          title: s.title,
          captionText: s.captionText,
          narration: s.narration,
          visualDescription: s.visualDescription,
          durationSec: Math.max(1, Number(s.durationSec) || 4),
        })),
      });
      setJobs((prev) => [created, ...prev.filter((j) => j.id !== created.id)]);
      onToast?.('Queued real FFmpeg H.264 storyboard animatic render.');
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : 'Failed to submit animatic render job.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelJob = async (jobId: string) => {
    try {
      const updated = await cancelServerRenderJob(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? updated : j)));
      onToast?.('Render job cancelled.');
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : 'Failed to cancel job.');
    }
  };

  const handleRetryJob = async (jobId: string) => {
    try {
      const updated = await retryServerRenderJob(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? updated : j)));
      onToast?.('Retried FFmpeg render job.');
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : 'Failed to retry job.');
    }
  };

  const handleArchiveCloudManifest = async () => {
    if (!onTriggerCloudRenderSpec) return;
    setCloudBusy(true);
    try {
      const msg = await onTriggerCloudRenderSpec({
        resolution: project.resolutionPreference,
        durationSec: totalDurationSec,
        spec: JSON.parse(buildStoryboardJsonExport(project)),
      });
      if (msg) onToast?.(msg);
    } catch (err) {
      onToast?.(
        err instanceof Error ? err.message : 'Could not archive manifest to Appwrite Cloud.'
      );
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePrintFriendlyPack = () => {
    const html = buildEscapedVideoPrintableHtml(project, mediaAssets, selection);
    const frame = printFrameRef.current;
    if (!frame) return;
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        onToast?.('Unable to open browser print dialog in this iframe context.');
      }
    };
    frame.srcdoc = html;
    onToast?.('Prepared escaped print-friendly video production pack.');
  };

  const buildLinkedScriptTxt = (): string => {
    if (!linkedScript) return '';
    return [
      `LINKED SCRIPT — ${linkedScript.title}`,
      `Platform: ${linkedScript.platform} | Format: ${linkedScript.scriptType} | Language: ${linkedScript.language}`,
      `==================================================`,
      '',
      ...linkedScript.sections.map(
        (sec, idx) =>
          `[${idx + 1}. ${sec.type.toUpperCase()} — ${sec.title}]\n${sec.content}\n${
            sec.visualDirections ? `Visuals: ${sec.visualDirections}\n` : ''
          }${sec.onScreenText ? `On-Screen: ${sec.onScreenText}\n` : ''}`
      ),
    ].join('\n');
  };

  const toggleSelection = (key: keyof VideoExportSelection) => {
    setSelection((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      {/* Hidden iframe for safe XSS-escaped printing without window.open or document.write */}
      <iframe
        ref={printFrameRef}
        title="Printable Video Production Pack"
        className="hidden"
        sandbox="allow-modals allow-same-origin"
      />

      {/* SECTION A: Real Server-Side FFmpeg Storyboard Animatic Renderer */}
      <section className="space-y-5 rounded-2xl border border-cyan-500/35 bg-[var(--cf-bg-elevated)] p-5">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--cf-border-subtle)] pb-4 lg:flex-row lg:items-start">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="flex items-center gap-2 font-editorial text-lg font-medium text-[var(--cf-text-primary)]">
                <Film className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <span>Real FFmpeg Storyboard Animatic Renderer (.mp4)</span>
              </h2>
              {capabilities && (
                <span
                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] ${
                    capabilities.ffmpegAvailable
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200'
                      : 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  {capabilities.ffmpegAvailable
                    ? `FFmpeg Ready · ${capabilities.codec}`
                    : 'FFmpeg Unavailable'}
                </span>
              )}
            </div>
            <p className="max-w-3xl text-xs leading-relaxed text-[var(--cf-text-secondary)]">
              {capabilities?.honestScopeNote ||
                'Server-side FFmpeg encodes a genuinely playable H.264 + silent AAC storyboard timing animatic MP4 from your scene titles, captions, and durations. It does not composite raw camera footage or synthesize AI voices.'}
            </p>
            {capabilities && (
              <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px] text-[var(--cf-text-muted)]">
                <span>Max {capabilities.maxScenes} scenes</span>
                <span>·</span>
                <span>Max {capabilities.maxTotalDurationSec}s total</span>
                <span>·</span>
                <span>Temp retention {capabilities.retentionMinutes}m</span>
                <span>·</span>
                <span>
                  Current plan: {project.scenes.length} scenes ({formatVideoDuration(totalDurationSec)}) ·{' '}
                  {project.aspectRatio}
                </span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshQueue()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh Queue</span>
            </button>
            <button
              type="button"
              disabled={submitting || !capabilities?.ffmpegAvailable || project.scenes.length === 0}
              onClick={handleStartAnimaticRender}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[var(--cf-primary-hover)] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Film className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{submitting ? 'Queuing...' : 'Render Real MP4 Animatic'}</span>
            </button>
          </div>
        </div>

        {queueError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
            {queueError}
          </div>
        )}

        {/* Active & Recent Server Render Jobs */}
        {loadingQueue ? (
          <div className="flex items-center justify-center gap-2 py-6 text-center text-xs text-[var(--cf-text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-600 dark:text-cyan-400" />
            <span>Checking FFmpeg render queue...</span>
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-6 text-center text-xs text-[var(--cf-text-muted)]">
            No FFmpeg animatic renders queued for this project yet. Click &ldquo;Render Real MP4 Animatic&rdquo; to compile a playable H.264 storyboard timing video.
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => {
              const pct =
                job.status === 'completed'
                  ? 100
                  : job.sceneCount > 0
                  ? Math.min(99, Math.round((job.completedScenes / job.sceneCount) * 100))
                  : 0;
              const downloadUrl = getServerRenderDownloadUrl(job.id);
              const isPreviewOpen = previewJobId === job.id;

              return (
                <div
                  key={job.id}
                  className="space-y-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                          {job.projectTitle} — Storyboard Animatic
                        </span>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase ${
                            job.status === 'completed'
                              ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200'
                              : job.status === 'failed'
                              ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-200'
                              : job.status === 'cancelled'
                              ? 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[var(--cf-text-secondary)]'
                              : 'border-cyan-500/40 bg-cyan-500/12 text-cyan-800 dark:text-cyan-200'
                          }`}
                        >
                          {job.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--cf-text-muted)]">
                        <span>
                          {job.completedScenes}/{job.sceneCount} scenes
                        </span>
                        <span>·</span>
                        <span>{formatVideoDuration(job.totalDurationSec)}</span>
                        <span>·</span>
                        <span>
                          {job.aspectRatio} ({job.resolution})
                        </span>
                        {job.outputSizeBytes ? (
                          <>
                            <span>·</span>
                            <span className="text-emerald-700 dark:text-emerald-300">
                              {formatBytes(job.outputSizeBytes)}
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(job.status === 'queued' || job.status === 'processing') && (
                        <button
                          type="button"
                          onClick={() => void handleCancelJob(job.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-200"
                        >
                          <Square className="h-3 w-3" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      )}
                      {(job.status === 'failed' || job.status === 'cancelled') && (
                        <button
                          type="button"
                          onClick={() => void handleRetryJob(job.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-200"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      )}
                      {job.status === 'completed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewJobId(isPreviewOpen ? null : job.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-primary)] transition hover:bg-[var(--cf-bg-hover)]"
                          >
                            <Play className="h-3 w-3 text-cyan-600 dark:text-cyan-300" aria-hidden="true" />
                            <span>{isPreviewOpen ? 'Hide Player' : 'Preview MP4'}</span>
                          </button>
                          <a
                            href={downloadUrl}
                            download={job.outputFileName || `${slug}-animatic.mp4`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Download MP4</span>
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--cf-bg-elevated)]">
                    <div
                      className={`h-full transition-all ${
                        job.status === 'completed'
                          ? 'bg-emerald-500'
                          : job.status === 'failed'
                          ? 'bg-rose-500'
                          : 'bg-gradient-to-r from-cyan-500 to-violet-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  {job.errorMessage && (
                    <div className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{job.errorMessage}</span>
                    </div>
                  )}

                  {job.status === 'completed' && isPreviewOpen && (
                    <div className="pt-2">
                      <video
                        controls
                        playsInline
                        src={downloadUrl}
                        className="max-h-80 w-full rounded-xl border border-[var(--cf-border-subtle)] bg-black"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Optional Appwrite Cloud Manifest Archive (Preserved from prior stages, honestly labeled) */}
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs">
            <CloudUpload
              className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400"
              aria-hidden="true"
            />
            <div>
              <div className="font-semibold text-[var(--cf-text-primary)]">
                Appwrite Cloud Production Spec Archive (JSON Manifest)
              </div>
              <p className="mt-0.5 text-[var(--cf-text-muted)]">
                {authUser
                  ? 'Archive this project’s storyboard specification record to your Appwrite Cloud render_jobs collection.'
                  : 'Sign in with Appwrite Cloud to archive JSON production manifests across devices (Guest Mode saves locally).'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={!authUser || !onTriggerCloudRenderSpec || cloudBusy}
            onClick={() => void handleArchiveCloudManifest()}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/12 px-3.5 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-45 dark:text-violet-200"
          >
            {cloudBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CloudUpload className="h-3.5 w-3.5" />
            )}
            <span>Archive Cloud Spec</span>
          </button>
        </div>
      </section>

      {/* SECTION B: Video Project Export Center (10 Deliverables + Escaped Print View) */}
      <section className="space-y-5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 font-editorial text-lg font-medium text-[var(--cf-text-primary)]">
              <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Video Project Export Center</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
              Download honest, structured production documents in TXT, CSV, JSON, or an escaped Print-Friendly view.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrintFriendlyPack}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/12 px-4 py-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-500/20 dark:text-cyan-200"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print-Friendly Production Pack</span>
          </button>
        </div>

        {/* Selectable Sections for Production Brief & Print View */}
        <div className="space-y-2.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
            <Info className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>Sections Included in Production Brief &amp; Print Pack</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ['includeOverview', 'Project Overview'],
                ['includeStoryboard', 'Storyboard Scenes'],
                ['includeShotList', 'Shot List'],
                ['includeVisualPrompts', 'Visual Prompts'],
                ['includeVoiceover', 'Voiceover Plan'],
                ['includeChecklist', 'Checklist Tasks'],
                ['includeMediaManifest', 'Media Manifest'],
                ['includeQualityReport', 'Quality Check'],
              ] as Array<[keyof VideoExportSelection, string]>
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 text-xs text-[var(--cf-text-secondary)]"
              >
                <input
                  type="checkbox"
                  checked={selection[key]}
                  onChange={() => toggleSelection(key)}
                  className="rounded border-[var(--cf-border-strong)] accent-[var(--cf-primary)]"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 10 Valid Deliverable Downloads */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              label: '1. Production Brief (.txt)',
              desc: 'Selected sections formatted for crew or client handoff.',
              icon: FileText,
              onClick: () => {
                triggerDownload(
                  buildProductionBriefExport(project, mediaAssets, selection),
                  `${slug}-production-brief.txt`,
                  'text/plain;charset=utf-8'
                );
                onToast?.('Downloaded Production Brief (.txt).');
              },
            },
            {
              label: '2. Storyboard Specification (.json)',
              desc: `${project.scenes.length} scene(s) with durations, visuals, and transitions.`,
              icon: FileCode2,
              onClick: () => {
                triggerDownload(
                  buildStoryboardJsonExport(project),
                  `${slug}-storyboard.json`,
                  'application/json;charset=utf-8'
                );
                onToast?.('Downloaded Storyboard JSON.');
              },
            },
            {
              label: '3. Shot List Document (.txt)',
              desc: `${project.shots.length} shot(s) with framing, angles, and lighting.`,
              icon: FileText,
              onClick: () => {
                triggerDownload(
                  buildShotListTxtExport(project),
                  `${slug}-shot-list.txt`,
                  'text/plain;charset=utf-8'
                );
                onToast?.('Downloaded Shot List (.txt).');
              },
            },
            {
              label: '4. Shot List Spreadsheet (.csv)',
              desc: 'RFC-escaped CSV ready for Excel, Numbers, or Sheets.',
              icon: FileSpreadsheet,
              onClick: () => {
                triggerDownload(
                  buildShotListCsvExport(project),
                  `${slug}-shot-list.csv`,
                  'text/csv;charset=utf-8'
                );
                onToast?.('Downloaded Shot List (.csv).');
              },
            },
            {
              label: '5. Scene-by-Scene Breakdown (.txt)',
              desc: 'Timestamped scene timeline with narration and audio cues.',
              icon: FileText,
              onClick: () => {
                triggerDownload(
                  buildSceneBreakdownExport(project),
                  `${slug}-scene-breakdown.txt`,
                  'text/plain;charset=utf-8'
                );
                onToast?.('Downloaded Scene Breakdown (.txt).');
              },
            },
            {
              label: '6. Voiceover Narration Script (.txt)',
              desc: `${project.voiceoverSegments.length} timed segment(s) with music & SFX cues.`,
              icon: FileText,
              onClick: () => {
                triggerDownload(
                  buildNarrationDocumentExport(project),
                  `${slug}-narration-script.txt`,
                  'text/plain;charset=utf-8'
                );
                onToast?.('Downloaded Narration Script (.txt).');
              },
            },
            {
              label: '7. Production Checklist (.txt)',
              desc: `${project.checklistTasks.filter((t) => t.completed).length}/${project.checklistTasks.length} tasks grouped across 12 categories.`,
              icon: CheckCircle2,
              onClick: () => {
                triggerDownload(
                  buildChecklistExport(project),
                  `${slug}-production-checklist.txt`,
                  'text/plain;charset=utf-8'
                );
                onToast?.('Downloaded Production Checklist (.txt).');
              },
            },
            {
              label: '8. Media Asset Manifest (.json)',
              desc: 'Linked assets, scene assignments, and missing media audit.',
              icon: FileCode2,
              onClick: () => {
                triggerDownload(
                  buildMediaManifestExport(project, mediaAssets),
                  `${slug}-media-manifest.json`,
                  'application/json;charset=utf-8'
                );
                onToast?.('Downloaded Media Asset Manifest (.json).');
              },
            },
            {
              label: '9. Linked Script Export (.txt)',
              desc: linkedScript
                ? `Export linked script "${linkedScript.title}".`
                : 'Link a Script Studio document in Setup to enable.',
              icon: FileText,
              disabled: !linkedScript,
              onClick: () => {
                if (!linkedScript) return;
                triggerDownload(
                  buildLinkedScriptTxt(),
                  `${slug}-linked-script.txt`,
                  'text/plain;charset=utf-8'
                );
                onToast?.('Downloaded Linked Script (.txt).');
              },
            },
            {
              label: '10. Full Video Project Archive (.json)',
              desc: 'Complete structured backup of this video production project.',
              icon: FileCode2,
              onClick: () => {
                triggerDownload(
                  buildFullVideoProjectJsonExport(project, mediaAssets),
                  `${slug}-full-project.json`,
                  'application/json;charset=utf-8'
                );
                onToast?.('Downloaded Full Video Project Archive (.json).');
              },
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                disabled={item.disabled}
                onClick={item.onClick}
                className="space-y-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 text-start transition-all hover:border-[var(--cf-primary)] hover:bg-[var(--cf-bg-hover)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    {item.label}
                  </span>
                  <Icon
                    className="h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400"
                    aria-hidden="true"
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--cf-text-muted)]">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
