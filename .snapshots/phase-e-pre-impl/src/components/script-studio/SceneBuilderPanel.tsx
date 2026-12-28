import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Copy,
  Film,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import type {
  MediaAsset,
  SceneProductionStatus,
  ScriptShotType,
  StudioScript,
  VideoScene,
} from '../../types/creatorflow';
import {
  buildScenesFromScriptSections,
  computeSceneCompleteness,
  computeTotalSceneDurationSec,
  formatDurationLabel,
  formatDurationMMSS,
  SCENE_PRESET_TEMPLATES,
  SCENE_PRODUCTION_STATUSES,
  SCENE_TRANSITIONS,
  SCRIPT_SHOT_TYPES,
  type ScenePresetTemplate,
} from '../../utils/scriptStudioUtils';

interface SceneBuilderPanelProps {
  script: StudioScript;
  mediaAssets: MediaAsset[];
  onChangeScenes: (nextScenes: VideoScene[]) => void;
  onSyncToVideoStudio: () => void;
}

export const SceneBuilderPanel: React.FC<SceneBuilderPanelProps> = ({
  script,
  mediaAssets,
  onChangeScenes,
  onSyncToVideoStudio,
}) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    SCENE_PRESET_TEMPLATES[0].id
  );
  const [expandedSceneId, setExpandedSceneId] = useState<string | null>(
    script.scenes[0]?.id ?? null
  );
  const [confirmDeleteSceneId, setConfirmDeleteSceneId] = useState<string | null>(null);

  const dir = script.language === 'Arabic' ? 'rtl' : 'ltr';
  const orderedScenes = useMemo(
    () => [...script.scenes].sort((a, b) => a.order - b.order),
    [script.scenes]
  );

  const totalDurationSec = useMemo(
    () => computeTotalSceneDurationSec(orderedScenes),
    [orderedScenes]
  );

  const groups = useMemo(() => {
    const set = new Set<string>();
    orderedScenes.forEach((sc) => {
      if (sc.groupLabel?.trim()) set.add(sc.groupLabel.trim());
    });
    return Array.from(set);
  }, [orderedScenes]);

  const visibleScenes = useMemo(
    () =>
      selectedGroup === 'all'
        ? orderedScenes
        : orderedScenes.filter((s) => (s.groupLabel || 'Ungrouped') === selectedGroup),
    [orderedScenes, selectedGroup]
  );

  const updateScene = (sceneId: string, patch: Partial<VideoScene>) => {
    onChangeScenes(
      orderedScenes.map((sc) => (sc.id === sceneId ? { ...sc, ...patch } : sc))
    );
  };

  const addBlankScene = () => {
    const next: VideoScene = {
      id: `scene-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      order: orderedScenes.length + 1,
      title: `Scene ${orderedScenes.length + 1}`,
      description: '',
      narration: '',
      dialogue: '',
      visualDescription: '',
      cameraInstructions: '',
      shotType: 'Medium',
      captionText: '',
      audioNotes: '',
      transition: orderedScenes.length === 0 ? 'None' : 'Cut',
      durationSec: 12,
      productionStatus: 'planned',
      groupLabel: 'Body',
      notes: '',
    };
    onChangeScenes([...orderedScenes, next]);
    setExpandedSceneId(next.id);
  };

  const addFromPreset = (preset: ScenePresetTemplate) => {
    const next: VideoScene = {
      id: `scene-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      order: orderedScenes.length + 1,
      title: `${preset.name} (${orderedScenes.length + 1})`,
      description: `Created from "${preset.name}" scene template.`,
      narration: '',
      dialogue: '',
      visualDescription: preset.visualDescription,
      cameraInstructions: preset.cameraInstructions,
      shotType: preset.shotType,
      captionText: '',
      audioNotes: preset.audioNotes,
      transition: preset.transition,
      durationSec: preset.durationSec,
      productionStatus: 'drafted',
      groupLabel:
        preset.id === 'sp-hook-cam'
          ? 'Opening'
          : preset.id === 'sp-cta-close'
            ? 'Closing'
            : 'Body',
      notes: preset.notes,
    };
    onChangeScenes([...orderedScenes, next]);
    setExpandedSceneId(next.id);
  };

  const handleGenerateFromSections = () => {
    const generated = buildScenesFromScriptSections(script.sections, script.language);
    onChangeScenes(generated);
    setExpandedSceneId(generated[0]?.id ?? null);
  };

  const moveScene = (sceneId: string, delta: -1 | 1) => {
    const idx = orderedScenes.findIndex((s) => s.id === sceneId);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= orderedScenes.length) return;
    const next = [...orderedScenes];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChangeScenes(next.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const duplicateScene = (scene: VideoScene) => {
    const idx = orderedScenes.findIndex((s) => s.id === scene.id);
    const copy: VideoScene = {
      ...scene,
      id: `scene-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: `${scene.title} (Copy)`,
    };
    const next = [...orderedScenes];
    next.splice(idx + 1, 0, copy);
    onChangeScenes(next.map((s, i) => ({ ...s, order: i + 1 })));
    setExpandedSceneId(copy.id);
  };

  const deleteScene = (sceneId: string) => {
    const next = orderedScenes
      .filter((s) => s.id !== sceneId)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onChangeScenes(next);
    setConfirmDeleteSceneId(null);
  };

  const avgCompleteness = useMemo(() => {
    if (orderedScenes.length === 0) return 0;
    const sum = orderedScenes.reduce(
      (acc, sc) => acc + computeSceneCompleteness(sc).percent,
      0
    );
    return Math.round(sum / orderedScenes.length);
  }, [orderedScenes]);

  return (
    <div className="space-y-4 min-w-0">
      {/* Top Scene Metrics & Actions Bar */}
      <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-[var(--cf-text-primary)] flex items-center gap-2">
              <Film className="w-4 h-4 text-[var(--cf-primary)]" />
              Integrated Scene Builder
            </h2>
            <span className="text-xs px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 font-medium">
              {orderedScenes.length} Scene{orderedScenes.length === 1 ? '' : 's'}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30 inline-flex items-center gap-1 font-medium">
              <Clock className="w-3 h-3" />
              Total: {formatDurationMMSS(totalDurationSec)} ({formatDurationLabel(totalDurationSec)})
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3 h-3" />
              {avgCompleteness}% Complete
            </span>
          </div>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Organize shots, dialogue, camera &amp; audio cues, and sync directly to Video Studio without duplicate records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateFromSections}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-secondary)] transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--cf-primary)]" />
            Derive from Script Sections
          </button>
          <button
            type="button"
            onClick={addBlankScene}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--cf-primary-soft)] hover:opacity-90 border border-[var(--cf-primary)]/30 text-xs font-semibold text-[var(--cf-primary)] transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
          <button
            type="button"
            onClick={onSyncToVideoStudio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--cf-primary)] hover:opacity-95 text-xs font-semibold text-white transition shadow-sm"
          >
            <Video className="w-3.5 h-3.5" />
            Send to Video Studio
          </button>
        </div>
      </div>

      {/* Scene Template Quick-Add & Group Filter */}
      <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-[var(--cf-text-muted)]">Scene Preset:</span>
          <select
            aria-label="Scene preset template"
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
          >
            {SCENE_PRESET_TEMPLATES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.shotType} · {p.durationSec}s)
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const preset = SCENE_PRESET_TEMPLATES.find((p) => p.id === selectedPresetId);
              if (preset) addFromPreset(preset);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-xs font-medium text-violet-700 dark:text-violet-300 transition"
          >
            + Insert Preset
          </button>
        </div>

        {groups.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <Layers className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className={`px-2 py-1 rounded-lg text-[11px] border transition ${
                selectedGroup === 'all'
                  ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary)]/40 text-[var(--cf-primary)] font-semibold'
                  : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              All ({orderedScenes.length})
            </button>
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGroup(g)}
                className={`px-2 py-1 rounded-lg text-[11px] border transition ${
                  selectedGroup === g
                    ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary)]/40 text-[var(--cf-primary)] font-semibold'
                    : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Visual Timeline Strip */}
      {orderedScenes.length > 0 && (
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--cf-text-muted)]">
            <span className="font-medium">Visual Scene Timeline</span>
            <span className="font-mono text-[var(--cf-primary)] font-medium">
              00:00 → {formatDurationMMSS(totalDurationSec)}
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {orderedScenes.map((sc) => {
              const pct =
                totalDurationSec > 0
                  ? Math.max(12, Math.round((sc.durationSec / totalDurationSec) * 100))
                  : 20;
              const comp = computeSceneCompleteness(sc);
              const active = expandedSceneId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setExpandedSceneId(sc.id)}
                  style={{ minWidth: `${Math.min(220, Math.max(115, pct * 3))}px` }}
                  className={`text-start p-2 rounded-xl border transition shrink-0 ${
                    active
                      ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary)]/50'
                      : 'bg-[var(--cf-bg-elevated)] border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-[var(--cf-text-muted)]">
                    <span className="font-mono">#{sc.order}</span>
                    <span>{sc.durationSec}s</span>
                  </div>
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate mt-0.5">
                    {sc.title}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[var(--cf-text-muted)] mt-1">
                    <span className="truncate">{sc.shotType || 'Medium'}</span>
                    <span
                      className={
                        comp.percent >= 75
                          ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                          : 'text-amber-700 dark:text-amber-300 font-medium'
                      }
                    >
                      {comp.percent}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Scene Cards */}
      {visibleScenes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--cf-border-strong)] bg-[var(--cf-bg-elevated)] p-8 text-center space-y-3">
          <Film className="w-8 h-8 text-[var(--cf-text-muted)] mx-auto" />
          <div className="text-sm font-semibold text-[var(--cf-text-primary)]">No scenes built yet</div>
          <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
            Derive an instant scene breakdown from your script sections, insert a scene preset, or add a blank scene manually.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleGenerateFromSections}
              className="px-3.5 py-2 rounded-xl bg-[var(--cf-primary-soft)] border border-[var(--cf-primary)]/35 text-xs font-semibold text-[var(--cf-primary)] transition"
            >
              Derive from Script Sections
            </button>
            <button
              type="button"
              onClick={addBlankScene}
              className="px-3.5 py-2 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-semibold text-[var(--cf-text-primary)] transition"
            >
              Add Blank Scene
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleScenes.map((scene) => {
            const comp = computeSceneCompleteness(scene);
            const isExpanded = expandedSceneId === scene.id;
            const isConfirmingDelete = confirmDeleteSceneId === scene.id;
            const statusMeta =
              SCENE_PRODUCTION_STATUSES.find(
                (s) => s.id === (scene.productionStatus || 'planned')
              ) || SCENE_PRODUCTION_STATUSES[0];

            return (
              <div
                key={scene.id}
                className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] overflow-hidden"
              >
                <div className="px-4 py-3 bg-[var(--cf-bg-surface)] border-b border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSceneId(isExpanded ? null : scene.id)
                    }
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-start"
                  >
                    <span className="w-6 h-6 rounded-lg bg-[var(--cf-primary-soft)] border border-[var(--cf-primary)]/30 text-[var(--cf-primary)] text-xs font-bold flex items-center justify-center shrink-0">
                      {scene.order}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                        {scene.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--cf-text-muted)]">
                        <span>{scene.shotType || 'Medium'}</span>
                        <span>· {scene.durationSec}s</span>
                        {scene.groupLabel && <span>· {scene.groupLabel}</span>}
                        <span>· {comp.percent}% ready</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.toneClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => moveScene(scene.id, -1)}
                      disabled={scene.order <= 1}
                      title="Move scene up"
                      aria-label="Move scene up"
                      className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-30 transition"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveScene(scene.id, 1)}
                      disabled={scene.order >= orderedScenes.length}
                      title="Move scene down"
                      aria-label="Move scene down"
                      className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] disabled:opacity-30 transition"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateScene(scene)}
                      title="Duplicate scene"
                      aria-label="Duplicate scene"
                      className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1 bg-rose-500/10 border border-rose-500/30 rounded-lg px-1.5 py-0.5">
                        <button
                          type="button"
                          onClick={() => deleteScene(scene.id)}
                          className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 px-1.5 py-0.5 rounded hover:bg-rose-500/20"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSceneId(null)}
                          className="text-[11px] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] px-1 py-0.5"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSceneId(scene.id)}
                        title="Remove scene"
                        aria-label="Remove scene"
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-4 space-y-3">
                    {/* Completeness Indicator */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[var(--cf-bg-inset)] rounded-xl px-3 py-2 border border-[var(--cf-border-subtle)]">
                      <div className="flex items-center gap-2">
                        <span className="text-[var(--cf-text-muted)]">Scene Completeness:</span>
                        <span className="font-semibold text-[var(--cf-text-primary)]">
                          {comp.completedFields}/{comp.totalFields} fields ({comp.percent}%)
                        </span>
                      </div>
                      {comp.missingLabels.length > 0 && (
                        <span className="text-amber-700 dark:text-amber-300 font-medium">
                          Missing: {comp.missingLabels.join(', ')}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Scene Title
                        </label>
                        <input
                          type="text"
                          dir={dir}
                          value={scene.title}
                          onChange={(e) =>
                            updateScene(scene.id, { title: e.target.value })
                          }
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Duration (sec)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={3600}
                          value={scene.durationSec}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              durationSec: Math.max(1, Number(e.target.value) || 5),
                            })
                          }
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Shot Type
                        </label>
                        <select
                          value={scene.shotType || 'Medium'}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              shotType: e.target.value as ScriptShotType,
                            })
                          }
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                        >
                          {SCRIPT_SHOT_TYPES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Production Status
                        </label>
                        <select
                          value={scene.productionStatus || 'planned'}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              productionStatus: e.target.value as SceneProductionStatus,
                            })
                          }
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                        >
                          {SCENE_PRODUCTION_STATUSES.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Scene Description / Purpose
                        </label>
                        <input
                          type="text"
                          dir={dir}
                          value={scene.description || ''}
                          onChange={(e) =>
                            updateScene(scene.id, { description: e.target.value })
                          }
                          placeholder="What this scene accomplishes..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                            Scene Group
                          </label>
                          <input
                            type="text"
                            value={scene.groupLabel || ''}
                            onChange={(e) =>
                              updateScene(scene.id, { groupLabel: e.target.value })
                            }
                            placeholder="Opening / Act 1 / Closing"
                            className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                            Transition
                          </label>
                          <select
                            value={scene.transition || 'Cut'}
                            onChange={(e) =>
                              updateScene(scene.id, { transition: e.target.value })
                            }
                            className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                          >
                            {SCENE_TRANSITIONS.map((tr) => (
                              <option key={tr} value={tr}>
                                {tr}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Narration
                        </label>
                        <textarea
                          rows={3}
                          dir={dir}
                          value={scene.narration}
                          onChange={(e) =>
                            updateScene(scene.id, { narration: e.target.value })
                          }
                          placeholder="Spoken voiceover or host narration..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Dialogue (Optional)
                        </label>
                        <textarea
                          rows={3}
                          dir={dir}
                          value={scene.dialogue || ''}
                          onChange={(e) =>
                            updateScene(scene.id, { dialogue: e.target.value })
                          }
                          placeholder="Character / Interview dialogue..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] leading-relaxed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Visual Instructions
                        </label>
                        <textarea
                          rows={2}
                          dir={dir}
                          value={scene.visualDescription}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              visualDescription: e.target.value,
                            })
                          }
                          placeholder="Framing, B-roll subject, graphics, lighting..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] leading-relaxed"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Camera Instructions
                        </label>
                        <textarea
                          rows={2}
                          dir={dir}
                          value={scene.cameraInstructions || ''}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              cameraInstructions: e.target.value,
                            })
                          }
                          placeholder="Lens, movement, angle, tripod vs handheld..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] leading-relaxed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          On-Screen Text / Caption
                        </label>
                        <input
                          type="text"
                          dir={dir}
                          value={scene.captionText}
                          onChange={(e) =>
                            updateScene(scene.id, { captionText: e.target.value })
                          }
                          placeholder="Overlay text..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Audio / SFX / Music Notes
                        </label>
                        <input
                          type="text"
                          dir={dir}
                          value={scene.audioNotes || ''}
                          onChange={(e) =>
                            updateScene(scene.id, { audioNotes: e.target.value })
                          }
                          placeholder="Music mood, SFX cue..."
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                          Associated Media Asset
                        </label>
                        <select
                          value={scene.assignedAssetId || ''}
                          onChange={(e) =>
                            updateScene(scene.id, {
                              assignedAssetId: e.target.value || undefined,
                            })
                          }
                          className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                        >
                          <option value="">No media linked</option>
                          {mediaAssets.map((a) => (
                            <option key={a.id} value={a.id}>
                              [{a.category}] {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                        Scene Production Notes
                      </label>
                      <input
                        type="text"
                        dir={dir}
                        value={scene.notes}
                        onChange={(e) =>
                          updateScene(scene.id, { notes: e.target.value })
                        }
                        placeholder="Additional shoot/edit reminders..."
                        className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
