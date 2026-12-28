import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { AiModelId, AiProjectContextPayload } from '../../types/ai';
import type {
  MediaAsset,
  ShotListType,
  ShotStatus,
  VideoProductionProject,
  VideoShotItem,
} from '../../types/creatorflow';
import { generateAiShotList } from '../../services/aiClientService';
import {
  buildShotListCsvExport,
  buildShotListTxtExport,
  createVideoEntityId,
  generateShotsFromScenes,
  SHOT_LIST_TYPES,
} from '../../utils/videoStudioUtils';
import { EmptyState } from '../ui/StateViews';

interface ShotListPanelProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  onUpdateShots: (shots: VideoShotItem[]) => void;
  aiModel?: AiModelId;
  projectContext?: AiProjectContextPayload | null;
}

const SHOT_STATUSES: Array<{ id: ShotStatus; label: string }> = [
  { id: 'planned', label: 'Planned' },
  { id: 'ready', label: 'Ready' },
  { id: 'filmed', label: 'Filmed' },
  { id: 'approved', label: 'Approved' },
];

export const ShotListPanel: React.FC<ShotListPanelProps> = ({
  project,
  mediaAssets,
  onUpdateShots,
  aiModel,
  projectContext,
}) => {
  const [selectedShotId, setSelectedShotId] = useState<string | null>(
    project.shots[0]?.id || null
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [safetyNote, setSafetyNote] = useState<string>(
    'Shot plans exclude hazardous stunts, unsafe electrical setups, illegal aerial maneuvers, or dangerous traffic filming.'
  );
  const [aiDraftShots, setAiDraftShots] = useState<VideoShotItem[] | null>(null);
  const [confirmDeleteShotId, setConfirmDeleteShotId] = useState<string | null>(null);

  const selectedShot =
    project.shots.find((s) => s.id === selectedShotId) || project.shots[0] || null;

  const triggerDownload = (content: string, fileName: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addManualShot = () => {
    const nextNum = project.shots.length + 1;
    const created: VideoShotItem = {
      id: createVideoEntityId('shot'),
      shotNumber: nextNum,
      sceneId: project.scenes[0]?.id || null,
      description: `Shot ${nextNum} coverage`,
      shotType: 'Medium Shot',
      cameraAngle: 'Eye-level',
      cameraMovement: 'Static / Tripod',
      framing: 'Rule of thirds',
      subject: '',
      environment: '',
      lighting: 'Soft key light',
      visualReferences: '',
      durationSec: 6,
      requiredMedia: '',
      mediaAssetIds: [],
      productionNotes: '',
      status: 'planned',
    };
    onUpdateShots([...project.shots, created]);
    setSelectedShotId(created.id);
  };

  const deriveFromScenes = () => {
    if (project.scenes.length === 0) return;
    const derived = generateShotsFromScenes(project.scenes);
    const merged = [...project.shots, ...derived].map((s, idx) => ({
      ...s,
      shotNumber: idx + 1,
    }));
    onUpdateShots(merged);
    if (!selectedShotId && merged[0]) setSelectedShotId(merged[0].id);
  };

  const runAiShots = async () => {
    if (project.scenes.length === 0) {
      setAiError('Add at least one storyboard scene before generating an AI shot list.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    setAiDraftShots(null);
    try {
      const res = await generateAiShotList({
        projectTitle: project.title,
        platform: project.platform,
        videoFormat: project.videoType,
        visualStyle: project.visualStyle,
        productionMethod: project.productionMethod,
        language: project.language,
        scenes: project.scenes.map((s) => ({
          id: s.id,
          order: s.order,
          title: s.title,
          visualDescription: s.visualDescription,
          narration: s.narration,
          durationSec: s.durationSec,
        })),
        projectContext,
        model: aiModel,
      });
      if (res.safetyNote) setSafetyNote(res.safetyNote);
      const validTypes = new Set<string>(SHOT_LIST_TYPES);
      const mapped: VideoShotItem[] = res.shots.map((sh, idx) => ({
        id: createVideoEntityId('shot'),
        shotNumber: idx + 1,
        sceneId: sh.sceneId || null,
        description: sh.description,
        shotType: (validTypes.has(sh.shotType) ? sh.shotType : 'Custom') as ShotListType,
        cameraAngle: sh.cameraAngle,
        cameraMovement: sh.cameraMovement,
        framing: sh.framing,
        subject: sh.subject,
        environment: sh.environment,
        lighting: sh.lighting,
        visualReferences: sh.visualReferences,
        durationSec: sh.durationSec,
        requiredMedia: sh.requiredMedia,
        mediaAssetIds: [],
        productionNotes: sh.productionNotes,
        status: 'planned',
      }));
      setAiDraftShots(mapped);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI shot list.');
    } finally {
      setAiLoading(false);
    }
  };

  const applyAiShots = (mode: 'append' | 'replace') => {
    if (!aiDraftShots) return;
    const next =
      mode === 'replace'
        ? aiDraftShots.map((s, idx) => ({ ...s, shotNumber: idx + 1 }))
        : [...project.shots, ...aiDraftShots].map((s, idx) => ({ ...s, shotNumber: idx + 1 }));
    onUpdateShots(next);
    if (next[0]) setSelectedShotId(next[0].id);
    setAiDraftShots(null);
  };

  const updateShot = (shotId: string, patch: Partial<VideoShotItem>) => {
    onUpdateShots(project.shots.map((s) => (s.id === shotId ? { ...s, ...patch } : s)));
  };

  const moveShot = (shotId: string, dir: -1 | 1) => {
    const idx = project.shots.findIndex((s) => s.id === shotId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= project.shots.length) return;
    const next = [...project.shots];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onUpdateShots(next.map((s, i) => ({ ...s, shotNumber: i + 1 })));
  };

  const deleteShot = (shotId: string) => {
    const next = project.shots
      .filter((s) => s.id !== shotId)
      .map((s, i) => ({ ...s, shotNumber: i + 1 }));
    onUpdateShots(next);
    if (selectedShotId === shotId) setSelectedShotId(next[0]?.id || null);
    setConfirmDeleteShotId(null);
  };

  const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'shot-list';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div>
          <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
            Visual Planning &amp; Shot List ({project.shots.length} Shots)
          </h3>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Plan framing, angles, movement, lighting, media links, and filming completion status.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={deriveFromScenes}
            disabled={project.scenes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-secondary)] hover:border-[var(--cf-primary)]/45 hover:text-[var(--cf-primary)] disabled:opacity-40 transition"
          >
            <Wand2 className="h-3.5 w-3.5" />
            Derive from Scenes
          </button>
          <button
            type="button"
            onClick={runAiShots}
            disabled={aiLoading || project.scenes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-200 hover:bg-violet-500/25 disabled:opacity-40 transition"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            AI Shot List
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(buildShotListTxtExport(project), `${slug}-shot-list.txt`, 'text/plain;charset=utf-8')
            }
            disabled={project.shots.length === 0}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] disabled:opacity-40 transition"
          >
            <Download className="h-3.5 w-3.5" />
            TXT
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(buildShotListCsvExport(project), `${slug}-shot-list.csv`, 'text/csv;charset=utf-8')
            }
            disabled={project.shots.length === 0}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] disabled:opacity-40 transition"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={addManualShot}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Shot
          </button>
        </div>
      </div>

      {/* Safety Guardrail Note */}
      <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-800 dark:text-emerald-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
        <p>{safetyNote}</p>
      </div>

      {aiError && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
          {aiError}
        </div>
      )}

      {aiDraftShots && (
        <div className="space-y-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-xs text-violet-800 dark:text-violet-100">
              AI Shot List Preview ({aiDraftShots.length} shots ready)
            </strong>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAiDraftShots(null)}
                className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-xs text-[var(--cf-text-secondary)]"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={() => applyAiShots('append')}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--cf-primary)]/40 bg-[var(--cf-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--cf-primary)]"
              >
                <Check className="h-3 w-3" />
                Append Shots
              </button>
              <button
                type="button"
                onClick={() => applyAiShots('replace')}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-primary)] px-3 py-1 text-xs font-semibold text-white"
              >
                Replace List
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {aiDraftShots.slice(0, 6).map((sh) => (
              <div
                key={sh.id}
                className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-2.5 text-xs"
              >
                <div className="font-semibold text-[var(--cf-text-primary)]">
                  #{sh.shotNumber} · {sh.shotType} ({sh.durationSec}s)
                </div>
                <p className="mt-0.5 text-[var(--cf-text-secondary)]">{sh.description}</p>
                <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)]">
                  {sh.cameraAngle} · {sh.cameraMovement} · {sh.lighting}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {project.shots.length === 0 ? (
        <EmptyState
          title="No shots planned yet"
          description="Derive shots automatically from your storyboard scenes, generate an AI shot list, or add shots manually."
          actionLabel="Add First Shot"
          onAction={addManualShot}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Shot Queue */}
          <div className="space-y-2 xl:col-span-5">
            {project.shots.map((shot) => {
              const active = selectedShot?.id === shot.id;
              const isConfirmingDelete = confirmDeleteShotId === shot.id;
              const linkedScene = project.scenes.find((s) => s.id === shot.sceneId);
              return (
                <div
                  key={shot.id}
                  onClick={() => setSelectedShotId(shot.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedShotId(shot.id);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    active
                      ? 'border-[var(--cf-primary)]/60 bg-[var(--cf-primary-soft)]'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--cf-primary)]">
                          Shot #{shot.shotNumber}
                        </span>
                        <span className="text-xs font-semibold text-[var(--cf-text-primary)]">{shot.shotType}</span>
                        <span className="rounded border border-[var(--cf-border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--cf-text-secondary)]">
                          {shot.status}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--cf-text-secondary)]">
                        {shot.description}
                      </p>
                      <p className="mt-1 text-[11px] text-[var(--cf-text-muted)]">
                        {linkedScene ? `Scene #${linkedScene.order}: ${linkedScene.title}` : 'Unlinked'} ·{' '}
                        {shot.durationSec}s
                      </p>
                    </div>
                    <div
                      className="flex flex-col items-end gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveShot(shot.id, -1)}
                          disabled={shot.shotNumber <= 1}
                          aria-label={`Move shot ${shot.shotNumber} up`}
                          className="rounded border border-[var(--cf-border-subtle)] p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] disabled:opacity-30 transition"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveShot(shot.id, 1)}
                          disabled={shot.shotNumber >= project.shots.length}
                          aria-label={`Move shot ${shot.shotNumber} down`}
                          className="rounded border border-[var(--cf-border-subtle)] p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] disabled:opacity-30 transition"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1 rounded border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => deleteShot(shot.id)}
                              className="text-[10px] font-semibold text-rose-700 dark:text-rose-300"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteShotId(null)}
                              className="text-[10px] text-[var(--cf-text-muted)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteShotId(shot.id)}
                            aria-label={`Delete shot ${shot.shotNumber}`}
                            className="rounded border border-rose-500/30 p-1 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateShot(shot.id, {
                            status: shot.status === 'approved' ? 'planned' : 'approved',
                          })
                        }
                        className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                      >
                        {shot.status === 'approved' ? 'Mark Planned' : 'Mark Approved'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 15-Field Shot Editor */}
          {selectedShot && (
            <div className="space-y-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 xl:col-span-7 shadow-xs">
              <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
                <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                  Shot #{selectedShot.shotNumber} Details
                </h4>
                <select
                  aria-label="Shot status"
                  value={selectedShot.status}
                  onChange={(e) =>
                    updateShot(selectedShot.id, { status: e.target.value as ShotStatus })
                  }
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                >
                  {SHOT_STATUSES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Shot Description</span>
                  <textarea
                    rows={2}
                    value={selectedShot.description}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { description: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Shot Type (9 Types)</span>
                  <select
                    value={selectedShot.shotType}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { shotType: e.target.value as ShotListType })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    {SHOT_LIST_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Linked Scene</span>
                  <select
                    value={selectedShot.sceneId || ''}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { sceneId: e.target.value || null })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    <option value="">Standalone Shot</option>
                    {project.scenes.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        Scene #{sc.order}: {sc.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Camera Angle</span>
                  <input
                    type="text"
                    value={selectedShot.cameraAngle}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { cameraAngle: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Camera Movement</span>
                  <input
                    type="text"
                    value={selectedShot.cameraMovement}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { cameraMovement: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Framing &amp; Composition</span>
                  <input
                    type="text"
                    value={selectedShot.framing}
                    onChange={(e) => updateShot(selectedShot.id, { framing: e.target.value })}
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Duration (sec)</span>
                  <input
                    type="number"
                    min={1}
                    max={300}
                    value={selectedShot.durationSec}
                    onChange={(e) =>
                      updateShot(selectedShot.id, {
                        durationSec: Math.max(1, Number(e.target.value) || 4),
                      })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Subject</span>
                  <input
                    type="text"
                    value={selectedShot.subject}
                    onChange={(e) => updateShot(selectedShot.id, { subject: e.target.value })}
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Environment / Location</span>
                  <input
                    type="text"
                    value={selectedShot.environment}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { environment: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Lighting Setup</span>
                  <input
                    type="text"
                    value={selectedShot.lighting}
                    onChange={(e) => updateShot(selectedShot.id, { lighting: e.target.value })}
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Visual References</span>
                  <input
                    type="text"
                    value={selectedShot.visualReferences}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { visualReferences: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Required Media / Props</span>
                  <input
                    type="text"
                    value={selectedShot.requiredMedia}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { requiredMedia: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Link Media Asset</span>
                  <select
                    value={selectedShot.mediaAssetIds[0] || ''}
                    onChange={(e) =>
                      updateShot(selectedShot.id, {
                        mediaAssetIds: e.target.value ? [e.target.value] : [],
                      })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    <option value="">None linked</option>
                    {mediaAssets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.category})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Production Notes</span>
                  <textarea
                    rows={2}
                    value={selectedShot.productionNotes}
                    onChange={(e) =>
                      updateShot(selectedShot.id, { productionNotes: e.target.value })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
