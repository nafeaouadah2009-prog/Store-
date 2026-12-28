import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Film,
  Info,
  Minus,
  Music,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Trash2,
  Type as TypeIcon,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  MediaAsset,
  VideoProductionProject,
  VideoScene,
} from '../../types/creatorflow';
import {
  formatVideoDuration,
  getTotalScenesDuration,
  splitSceneAtBoundary,
  TIMELINE_HONEST_NOTE,
} from '../../utils/videoStudioUtils';
import { EmptyState } from '../ui/StateViews';

interface VideoTimelineWorkspaceProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  onUpdateScenes: (scenes: VideoScene[]) => void;
  onJumpToRender: () => void;
}

export const VideoTimelineWorkspace: React.FC<VideoTimelineWorkspaceProps> = ({
  project,
  mediaAssets,
  onUpdateScenes,
  onJumpToRender,
}) => {
  const [zoomPxPerSec, setZoomPxPerSec] = useState<number>(12);
  const [playheadSec, setPlayheadSec] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    project.scenes[0]?.id || null
  );
  const [confirmDeleteSceneId, setConfirmDeleteSceneId] = useState<string | null>(null);

  const totalSec = getTotalScenesDuration(project.scenes);

  const sceneRanges = useMemo(() => {
    let cursor = 0;
    return project.scenes.map((scene) => {
      const start = cursor;
      const end = cursor + Math.max(1, scene.durationSec || 1);
      cursor = end;
      return { scene, start, end };
    });
  }, [project.scenes]);

  const activeRange = useMemo(() => {
    if (sceneRanges.length === 0) return null;
    return (
      sceneRanges.find((r) => playheadSec >= r.start && playheadSec < r.end) ||
      sceneRanges[sceneRanges.length - 1]
    );
  }, [sceneRanges, playheadSec]);

  useEffect(() => {
    if (!isPlaying || totalSec <= 0) return;
    const interval = window.setInterval(() => {
      setPlayheadSec((prev) => {
        const next = Number((prev + 0.25).toFixed(2));
        if (next >= totalSec) {
          setIsPlaying(false);
          return totalSec;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(interval);
  }, [isPlaying, totalSec]);

  const adjustDuration = (sceneId: string, delta: number) => {
    onUpdateScenes(
      project.scenes.map((s) =>
        s.id === sceneId ? { ...s, durationSec: Math.max(1, Math.min(600, s.durationSec + delta)) } : s
      )
    );
  };

  const reorderScene = (sceneId: string, dir: -1 | 1) => {
    const idx = project.scenes.findIndex((s) => s.id === sceneId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= project.scenes.length) return;
    const next = [...project.scenes];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onUpdateScenes(next.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const handleSplit = (sceneId: string) => {
    onUpdateScenes(splitSceneAtBoundary(project.scenes, sceneId));
  };

  const handleRemove = (sceneId: string) => {
    const next = project.scenes
      .filter((s) => s.id !== sceneId)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onUpdateScenes(next);
    setConfirmDeleteSceneId(null);
    if (selectedSceneId === sceneId) setSelectedSceneId(next[0]?.id || null);
  };

  if (project.scenes.length === 0) {
    return (
      <EmptyState
        title="Timeline has no scenes yet"
        description="Add scenes in Storyboard or import a script to assemble multi-track timing, preview playback, and render an FFmpeg animatic."
      />
    );
  }

  const activeScene = activeRange?.scene || project.scenes[0];
  const activeIdx = project.scenes.findIndex((s) => s.id === activeScene.id);
  const activeAsset = mediaAssets.find(
    (m) =>
      m.id === activeScene.assignedAssetId ||
      m.id === activeScene.associatedImageId ||
      m.id === activeScene.associatedVideoId
  );

  const aspectBoxClass =
    project.aspectRatio === '9:16'
      ? 'aspect-[9/16] max-h-72 mx-auto'
      : project.aspectRatio === '1:1'
      ? 'aspect-square max-h-64 mx-auto'
      : project.aspectRatio === '4:5'
      ? 'aspect-[4/5] max-h-72 mx-auto'
      : 'aspect-video max-h-64 mx-auto';

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-xs text-cyan-900 dark:text-cyan-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
        <p>{TIMELINE_HONEST_NOTE}</p>
      </div>

      {/* Live Timed Storyboard Preview Monitor */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div
            data-design-canvas-stage="true"
            className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-[#0a162d] via-[#0e1f3d] to-[#081020] p-4 shadow-md ${aspectBoxClass}`}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              <span>
                Scene {activeScene.order}/{project.scenes.length}
              </span>
              <span>
                {project.aspectRatio} · {activeScene.durationSec}s
              </span>
            </div>

            <div className="my-auto space-y-2 text-center">
              <div className="text-sm font-bold text-white">{activeScene.title}</div>
              <p className="line-clamp-3 text-xs text-slate-300">
                {activeScene.visualDescription || 'No visual description yet'}
              </p>
              {activeAsset && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-200">
                  <Film className="h-3 w-3" />
                  {activeAsset.name}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-slate-950/85 px-3 py-1.5 text-center text-xs font-medium text-cyan-100">
              {activeScene.captionText || activeScene.narration.slice(0, 80) || 'On-screen caption preview'}
            </div>
          </div>
        </div>

        {/* Transport Controls & Selected Scene Quick Editor */}
        <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  Timed Storyboard Monitor
                </h3>
                <p className="text-xs text-[var(--cf-text-muted)]">
                  Playhead:{' '}
                  <strong className="font-mono text-cyan-700 dark:text-cyan-200">
                    {formatVideoDuration(playheadSec)}
                  </strong>{' '}
                  / {formatVideoDuration(totalSec)} · Transition: {activeScene.transition || 'Cut'}
                </p>
              </div>
              <button
                type="button"
                onClick={onJumpToRender}
                className="rounded-xl bg-[var(--cf-primary)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)]"
              >
                Render Real MP4 Animatic
              </button>
            </div>

            <input
              type="range"
              min={0}
              max={Math.max(1, totalSec)}
              step={0.25}
              value={Math.min(playheadSec, totalSec)}
              onChange={(e) => {
                setIsPlaying(false);
                setPlayheadSec(Number(e.target.value));
              }}
              aria-label="Timeline playhead scrubber"
              className="w-full accent-[var(--cf-primary)]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (playheadSec >= totalSec) setPlayheadSec(0);
                    setIsPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/12 px-3.5 py-1.5 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-500/20 dark:text-cyan-200"
                >
                  {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isPlaying ? 'Pause Preview' : 'Play Timed Preview'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setPlayheadSec(0);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomPxPerSec((z) => Math.max(6, z - 3))}
                  aria-label="Zoom out timeline"
                  className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-1.5 text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
                  {zoomPxPerSec}px/s
                </span>
                <button
                  type="button"
                  onClick={() => setZoomPxPerSec((z) => Math.min(28, z + 3))}
                  aria-label="Zoom in timeline"
                  className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-1.5 text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Scene Actions */}
          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                Selected: Scene #{activeScene.order} — {activeScene.title}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => adjustDuration(activeScene.id, -2)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2 py-1 text-[11px] text-[var(--cf-text-secondary)] transition hover:text-[var(--cf-text-primary)]"
                >
                  <Minus className="h-3 w-3" /> 2s
                </button>
                <button
                  type="button"
                  onClick={() => adjustDuration(activeScene.id, 2)}
                  className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2 py-1 text-[11px] text-[var(--cf-text-secondary)] transition hover:text-[var(--cf-text-primary)]"
                >
                  +2s
                </button>
                <button
                  type="button"
                  disabled={activeIdx <= 0}
                  onClick={() => reorderScene(activeScene.id, -1)}
                  aria-label="Move scene earlier"
                  className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-1 text-[var(--cf-text-secondary)] transition hover:text-[var(--cf-text-primary)] disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  disabled={activeIdx < 0 || activeIdx >= project.scenes.length - 1}
                  onClick={() => reorderScene(activeScene.id, 1)}
                  aria-label="Move scene later"
                  className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-1 text-[var(--cf-text-secondary)] transition hover:text-[var(--cf-text-primary)] disabled:opacity-35"
                >
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSplit(activeScene.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-violet-500/40 bg-violet-500/12 px-2.5 py-1 text-[11px] font-medium text-violet-700 transition hover:bg-violet-500/20 dark:text-violet-200"
                >
                  <Scissors className="h-3 w-3" />
                  Split Scene
                </button>
                {confirmDeleteSceneId === activeScene.id ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRemove(activeScene.id)}
                      className="rounded-lg bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-rose-500"
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSceneId(null)}
                      className="rounded-lg border border-[var(--cf-border-subtle)] px-2 py-1 text-[10px] text-[var(--cf-text-secondary)]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteSceneId(activeScene.id)}
                    aria-label="Remove scene from timeline"
                    className="rounded-lg border border-rose-500/35 bg-rose-500/10 p-1 text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            {activeScene.narration && (
              <p className="mt-2 line-clamp-2 text-xs text-[var(--cf-text-muted)]">
                <strong className="text-[var(--cf-text-secondary)]">Narration:</strong>{' '}
                {activeScene.narration}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Track Horizontal Timeline */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4">
        <div
          className="space-y-2.5"
          style={{ minWidth: `${Math.max(640, totalSec * zoomPxPerSec + 140)}px` }}
        >
          {/* Track 1: Visual Scenes & Transitions */}
          <div className="flex items-stretch gap-2">
            <div className="flex w-28 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">
              <Film className="h-3.5 w-3.5" />
              Visuals
            </div>
            <div className="flex flex-1 items-stretch gap-1">
              {sceneRanges.map(({ scene, start }) => {
                const widthPx = Math.max(84, scene.durationSec * zoomPxPerSec);
                const active = activeScene.id === scene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayheadSec(start);
                      setSelectedSceneId(scene.id);
                    }}
                    style={{ width: `${widthPx}px` }}
                    className={`shrink-0 rounded-xl border p-2 text-start transition ${
                      active
                        ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-cyan-700 dark:text-cyan-200">
                      <span>#{scene.order}</span>
                      <span>{scene.durationSec}s</span>
                    </div>
                    <div className="truncate text-xs font-semibold text-[var(--cf-text-primary)]">
                      {scene.title}
                    </div>
                    <div className="truncate text-[10px] text-[var(--cf-text-muted)]">
                      {scene.transition || 'Cut'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 2: Narration / Voiceover */}
          <div className="flex items-stretch gap-2">
            <div className="flex w-28 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
              <Volume2 className="h-3.5 w-3.5" />
              Narration
            </div>
            <div className="flex flex-1 items-stretch gap-1">
              {sceneRanges.map(({ scene, start }) => {
                const widthPx = Math.max(84, scene.durationSec * zoomPxPerSec);
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayheadSec(start);
                      setSelectedSceneId(scene.id);
                    }}
                    style={{ width: `${widthPx}px` }}
                    className="shrink-0 rounded-xl border border-violet-500/30 bg-violet-500/10 p-2 text-start transition hover:bg-violet-500/15"
                  >
                    <div className="truncate text-[11px] text-violet-900 dark:text-violet-100">
                      {scene.narration || '(No narration)'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 3: Captions / On-Screen Text */}
          <div className="flex items-stretch gap-2">
            <div className="flex w-28 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <TypeIcon className="h-3.5 w-3.5" />
              Captions
            </div>
            <div className="flex flex-1 items-stretch gap-1">
              {sceneRanges.map(({ scene, start }) => {
                const widthPx = Math.max(84, scene.durationSec * zoomPxPerSec);
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayheadSec(start);
                      setSelectedSceneId(scene.id);
                    }}
                    style={{ width: `${widthPx}px` }}
                    className="shrink-0 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2 text-start transition hover:bg-amber-500/15"
                  >
                    <div className="truncate text-[11px] text-amber-900 dark:text-amber-100">
                      {scene.captionText || '—'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Track 4: Audio / Music / SFX */}
          <div className="flex items-stretch gap-2">
            <div className="flex w-28 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <Music className="h-3.5 w-3.5" />
              Audio / SFX
            </div>
            <div className="flex flex-1 items-stretch gap-1">
              {sceneRanges.map(({ scene, start }) => {
                const widthPx = Math.max(84, scene.durationSec * zoomPxPerSec);
                const audioLabel = [scene.musicCues, scene.soundEffects, scene.audioNotes]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setPlayheadSec(start);
                      setSelectedSceneId(scene.id);
                    }}
                    style={{ width: `${widthPx}px` }}
                    className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2 text-start transition hover:bg-emerald-500/15"
                  >
                    <div className="truncate text-[11px] text-emerald-900 dark:text-emerald-100">
                      {audioLabel || 'Standard room / studio audio'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
