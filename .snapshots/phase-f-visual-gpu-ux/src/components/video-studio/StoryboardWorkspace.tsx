import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AiModelId,
  AiProjectContextPayload,
  AiVideoSceneActionId,
  AiVideoSceneActionResponse,
} from '../../types/ai';
import type {
  MediaAsset,
  SceneProductionStatus,
  ScriptShotType,
  VideoProductionProject,
  VideoScene,
} from '../../types/creatorflow';
import { runAiVideoSceneAction } from '../../services/aiClientService';
import { SCENE_TRANSITIONS, SCRIPT_SHOT_TYPES } from '../../utils/scriptStudioUtils';
import {
  computeSceneCompleteness,
  createVideoEntityId,
  formatVideoDuration,
  getTotalScenesDuration,
} from '../../utils/videoStudioUtils';
import { EmptyState } from '../ui/StateViews';

interface StoryboardWorkspaceProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  selectedSceneId: string | null;
  onSelectScene: (id: string | null) => void;
  onUpdateScenes: (scenes: VideoScene[]) => void;
  onOpenScriptModal: () => void;
  aiModel?: AiModelId;
  projectContext?: AiProjectContextPayload | null;
}

const SCENE_AI_ACTIONS: Array<{ id: AiVideoSceneActionId; label: string }> = [
  { id: 'improve-visuals', label: 'Improve Visuals' },
  { id: 'add-broll', label: 'Suggest B-Roll' },
  { id: 'camera-directions', label: 'Camera Directions' },
  { id: 'tighten-pacing', label: 'Tighten Pacing' },
  { id: 'rewrite-narration', label: 'Rewrite Narration' },
  { id: 'caption-punchup', label: 'Punch Up Captions' },
];

const PRODUCTION_STATUSES: Array<{ id: SceneProductionStatus; label: string }> = [
  { id: 'draft', label: 'Draft' },
  { id: 'planned', label: 'Planned' },
  { id: 'ready', label: 'Ready' },
  { id: 'filmed', label: 'Filmed / Captured' },
  { id: 'needs-revision', label: 'Needs Revision' },
];

export const StoryboardWorkspace: React.FC<StoryboardWorkspaceProps> = ({
  project,
  mediaAssets,
  selectedSceneId,
  onSelectScene,
  onUpdateScenes,
  onOpenScriptModal,
  aiModel,
  projectContext,
}) => {
  const [groupFilter, setGroupFilter] = useState('all');
  const [newChecklistText, setNewChecklistText] = useState('');
  const [aiLoadingAction, setAiLoadingAction] = useState<AiVideoSceneActionId | null>(null);
  const [aiPreview, setAiPreview] = useState<AiVideoSceneActionResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [confirmDeleteSceneId, setConfirmDeleteSceneId] = useState<string | null>(null);

  const selectedScene = useMemo(
    () =>
      project.scenes.find((s) => s.id === selectedSceneId) ||
      project.scenes[0] ||
      null,
    [project.scenes, selectedSceneId]
  );

  const groups = useMemo(() => {
    const set = new Set<string>();
    project.scenes.forEach((s) => {
      if (s.groupLabel?.trim()) set.add(s.groupLabel.trim());
    });
    return Array.from(set);
  }, [project.scenes]);

  const visibleScenes = useMemo(() => {
    if (groupFilter === 'all') return project.scenes;
    return project.scenes.filter((s) => (s.groupLabel || '') === groupFilter);
  }, [project.scenes, groupFilter]);

  const totalSec = getTotalScenesDuration(project.scenes);

  const handleAddScene = () => {
    const nextOrder = project.scenes.length + 1;
    const created: VideoScene = {
      id: createVideoEntityId('scene'),
      order: nextOrder,
      title: `Scene ${nextOrder}`,
      description: '',
      narration: '',
      visualDescription: '',
      durationSec: 10,
      notes: '',
      captionText: '',
      shotType: 'Medium',
      cameraAngle: 'Eye-level',
      cameraMovement: 'Static',
      lightingNotes: '',
      transition: 'Cut',
      productionStatus: 'draft',
    };
    onUpdateScenes([...project.scenes, created]);
    onSelectScene(created.id);
    setAiPreview(null);
  };

  const updateScene = (sceneId: string, patch: Partial<VideoScene>) => {
    onUpdateScenes(
      project.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s))
    );
  };

  const duplicateScene = (scene: VideoScene) => {
    const idx = project.scenes.findIndex((s) => s.id === scene.id);
    const copy: VideoScene = {
      ...scene,
      id: createVideoEntityId('scene'),
      title: `${scene.title} (Copy)`,
      sectionId: undefined,
      mediaAssetIds: scene.mediaAssetIds ? [...scene.mediaAssetIds] : undefined,
      sceneChecklist: scene.sceneChecklist
        ? scene.sceneChecklist.map((c) => ({ ...c, id: createVideoEntityId('chk') }))
        : undefined,
    };
    const next = [...project.scenes];
    next.splice(idx + 1, 0, copy);
    onUpdateScenes(next.map((s, i) => ({ ...s, order: i + 1 })));
    onSelectScene(copy.id);
  };

  const moveScene = (sceneId: string, dir: -1 | 1) => {
    const idx = project.scenes.findIndex((s) => s.id === sceneId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= project.scenes.length) return;
    const next = [...project.scenes];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onUpdateScenes(next.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const deleteScene = (sceneId: string) => {
    const next = project.scenes
      .filter((s) => s.id !== sceneId)
      .map((s, i) => ({ ...s, order: i + 1 }));
    onUpdateScenes(next);
    if (selectedSceneId === sceneId) {
      onSelectScene(next[0]?.id || null);
    }
    setAiPreview(null);
    setConfirmDeleteSceneId(null);
  };

  const addSceneChecklistItem = () => {
    if (!selectedScene || !newChecklistText.trim()) return;
    const prev = selectedScene.sceneChecklist || [];
    updateScene(selectedScene.id, {
      sceneChecklist: [
        ...prev,
        { id: createVideoEntityId('schk'), text: newChecklistText.trim(), completed: false },
      ],
    });
    setNewChecklistText('');
  };

  const runSceneAi = async (action: AiVideoSceneActionId) => {
    if (!selectedScene) return;
    setAiLoadingAction(action);
    setAiError(null);
    setAiPreview(null);
    try {
      const res = await runAiVideoSceneAction({
        action,
        projectTitle: project.title,
        platform: project.platform,
        visualStyle: project.visualStyle,
        language: project.language,
        scene: {
          title: selectedScene.title,
          description: selectedScene.description,
          narration: selectedScene.narration,
          visualDescription: selectedScene.visualDescription,
          cameraInstructions: selectedScene.cameraInstructions,
          cameraAngle: selectedScene.cameraAngle,
          cameraMovement: selectedScene.cameraMovement,
          lightingNotes: selectedScene.lightingNotes,
          captionText: selectedScene.captionText,
          audioNotes: selectedScene.audioNotes,
          transition: selectedScene.transition,
          durationSec: selectedScene.durationSec,
        },
        projectContext,
        model: aiModel,
      });
      setAiPreview(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Scene AI action failed.');
    } finally {
      setAiLoadingAction(null);
    }
  };

  const applyAiPreview = () => {
    if (!selectedScene || !aiPreview?.updatedScene) return;
    const u = aiPreview.updatedScene;
    updateScene(selectedScene.id, {
      ...(u.title ? { title: u.title } : {}),
      ...(u.description ? { description: u.description } : {}),
      ...(u.narration ? { narration: u.narration } : {}),
      ...(u.visualDescription ? { visualDescription: u.visualDescription } : {}),
      ...(u.shotType ? { shotType: u.shotType as ScriptShotType } : {}),
      ...(u.cameraAngle ? { cameraAngle: u.cameraAngle } : {}),
      ...(u.cameraMovement ? { cameraMovement: u.cameraMovement } : {}),
      ...(u.lightingNotes ? { lightingNotes: u.lightingNotes } : {}),
      ...(u.onScreenText ? { captionText: u.onScreenText } : {}),
      ...(u.audioNotes ? { audioNotes: u.audioNotes } : {}),
      ...(u.soundEffects ? { soundEffects: u.soundEffects } : {}),
      ...(u.musicCues ? { musicCues: u.musicCues } : {}),
      ...(u.transition ? { transition: u.transition } : {}),
      ...(u.durationSec ? { durationSec: u.durationSec } : {}),
      ...(u.editingNotes ? { notes: u.editingNotes } : {}),
    });
    setAiPreview(null);
  };

  const imageAssets = mediaAssets.filter((m) => m.category === 'image');
  const videoAssets = mediaAssets.filter((m) => m.category === 'video');

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div>
          <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
            Storyboard System ({project.scenes.length} Scenes · {formatVideoDuration(totalSec)})
          </h3>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Organize visual beats, camera directions, lighting, audio cues, transitions, media links, and per-scene checklists.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {groups.length > 0 && (
            <select
              aria-label="Filter scenes by group"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
            >
              <option value="all">All Acts / Groups</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onOpenScriptModal}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-secondary)] hover:border-[var(--cf-primary)]/45 hover:text-[var(--cf-primary)] transition"
          >
            <FileText className="h-3.5 w-3.5" />
            Import from Script
          </button>
          <button
            type="button"
            onClick={handleAddScene}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Scene
          </button>
        </div>
      </div>

      {project.scenes.length === 0 ? (
        <EmptyState
          title="No storyboard scenes yet"
          description="Create scenes manually from scratch or import directly from Script Studio."
          actionLabel="Add First Scene"
          onAction={handleAddScene}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Scene Cards List */}
          <div className="space-y-2.5 xl:col-span-5">
            {visibleScenes.map((scene) => {
              const comp = computeSceneCompleteness(scene);
              const isSelected = selectedScene?.id === scene.id;
              const isConfirmingDelete = confirmDeleteSceneId === scene.id;
              const linkedMedia = mediaAssets.find(
                (m) =>
                  m.id === scene.assignedAssetId ||
                  m.id === scene.associatedImageId ||
                  m.id === scene.associatedVideoId
              );
              return (
                <div
                  key={scene.id}
                  onClick={() => {
                    onSelectScene(scene.id);
                    setAiPreview(null);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectScene(scene.id);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    isSelected
                      ? 'border-[var(--cf-primary)]/60 bg-[var(--cf-primary-soft)]'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--cf-primary)]">
                          #{scene.order}
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--cf-text-primary)]">
                          {scene.title}
                        </span>
                        {scene.groupLabel && (
                          <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:text-violet-300">
                            {scene.groupLabel}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--cf-text-muted)]">
                        {scene.visualDescription || scene.narration || 'No visual or narration details yet.'}
                      </p>
                    </div>
                    <div className="shrink-0 text-end">
                      <div className="text-xs font-semibold text-[var(--cf-primary)]">{scene.durationSec}s</div>
                      <div className="text-[10px] text-[var(--cf-text-muted)]">{comp.percent}% ready</div>
                    </div>
                  </div>

                  {linkedMedia && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-1 text-[10px] text-[var(--cf-text-secondary)]">
                      <ImageIcon className="h-3 w-3 text-[var(--cf-primary)]" />
                      <span className="truncate max-w-[200px]">{linkedMedia.name}</span>
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--cf-border-subtle)] pt-2">
                    <span className="text-[10px] text-[var(--cf-text-muted)]">
                      {scene.shotType || 'Medium'} · {scene.transition || 'Cut'} ·{' '}
                      {scene.productionStatus || 'draft'}
                    </span>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => moveScene(scene.id, -1)}
                        disabled={scene.order <= 1}
                        aria-label={`Move scene ${scene.order} up`}
                        className="rounded-md border border-[var(--cf-border-subtle)] p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] disabled:opacity-30 transition"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveScene(scene.id, 1)}
                        disabled={scene.order >= project.scenes.length}
                        aria-label={`Move scene ${scene.order} down`}
                        className="rounded-md border border-[var(--cf-border-subtle)] p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] disabled:opacity-30 transition"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateScene(scene)}
                        aria-label={`Duplicate scene ${scene.order}`}
                        className="rounded-md border border-[var(--cf-border-subtle)] p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] transition"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => deleteScene(scene.id)}
                            className="text-[10px] font-semibold text-rose-700 dark:text-rose-300"
                          >
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSceneId(null)}
                            className="text-[10px] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSceneId(scene.id)}
                          aria-label={`Delete scene ${scene.order}`}
                          className="rounded-md border border-rose-500/30 p-1 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full 23-Field Scene Inspector + 6 AI Actions */}
          {selectedScene && (
            <div className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 xl:col-span-7 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                    Scene #{selectedScene.order} Inspector
                  </h4>
                  <p className="text-[11px] text-[var(--cf-text-muted)]">
                    Completeness: {computeSceneCompleteness(selectedScene).percent}%
                    {computeSceneCompleteness(selectedScene).missingFields.length > 0 &&
                      ` · Missing: ${computeSceneCompleteness(selectedScene).missingFields.join(', ')}`}
                  </p>
                </div>
                <select
                  aria-label="Scene production status"
                  value={selectedScene.productionStatus || 'draft'}
                  onChange={(e) =>
                    updateScene(selectedScene.id, {
                      productionStatus: e.target.value as SceneProductionStatus,
                    })
                  }
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                >
                  {PRODUCTION_STATUSES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 6 Scene-Level AI Actions */}
              <div className="space-y-2 rounded-xl border border-violet-500/30 bg-violet-500/10 p-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-700 dark:text-violet-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Scene AI Assistant (Preview before applying)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SCENE_AI_ACTIONS.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      disabled={Boolean(aiLoadingAction)}
                      onClick={() => runSceneAi(act.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-500/35 bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-200 hover:bg-violet-500/20 disabled:opacity-50 transition"
                    >
                      {aiLoadingAction === act.id && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      {act.label}
                    </button>
                  ))}
                </div>
                {aiError && <p className="text-xs text-rose-700 dark:text-rose-300">{aiError}</p>}
                {aiPreview && (
                  <div className="mt-2 space-y-2 rounded-xl border border-[var(--cf-primary)]/35 bg-[var(--cf-bg-elevated)] p-3 text-xs">
                    <div className="font-semibold text-[var(--cf-primary)]">{aiPreview.summary}</div>
                    {aiPreview.updatedScene.visualDescription && (
                      <p className="text-[var(--cf-text-secondary)]">
                        <strong className="text-[var(--cf-text-primary)]">Visuals:</strong>{' '}
                        {aiPreview.updatedScene.visualDescription}
                      </p>
                    )}
                    {aiPreview.updatedScene.narration && (
                      <p className="text-[var(--cf-text-secondary)]">
                        <strong className="text-[var(--cf-text-primary)]">Narration:</strong>{' '}
                        {aiPreview.updatedScene.narration}
                      </p>
                    )}
                    {aiPreview.updatedScene.onScreenText && (
                      <p className="text-[var(--cf-text-secondary)]">
                        <strong className="text-[var(--cf-text-primary)]">On-Screen Text:</strong>{' '}
                        {aiPreview.updatedScene.onScreenText}
                      </p>
                    )}
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setAiPreview(null)}
                        className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-[11px] text-[var(--cf-text-secondary)]"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        onClick={applyAiPreview}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-primary)] px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        Apply to Scene
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Fields Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Scene Title</span>
                  <input
                    type="text"
                    value={selectedScene.title}
                    onChange={(e) => updateScene(selectedScene.id, { title: e.target.value })}
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Duration (sec)</span>
                    <input
                      type="number"
                      min={1}
                      max={600}
                      value={selectedScene.durationSec}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          durationSec: Math.max(1, Number(e.target.value) || 5),
                        })
                      }
                      className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Act / Group</span>
                    <input
                      type="text"
                      value={selectedScene.groupLabel || ''}
                      onChange={(e) =>
                        updateScene(selectedScene.id, { groupLabel: e.target.value })
                      }
                      placeholder="e.g., Act 1"
                      className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                    />
                  </label>
                </div>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Scene Summary / Description</span>
                  <input
                    type="text"
                    value={selectedScene.description || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { description: e.target.value })
                    }
                    placeholder="What happens in this beat?"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Visual Description</span>
                  <textarea
                    rows={2}
                    value={selectedScene.visualDescription}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { visualDescription: e.target.value })
                    }
                    placeholder="Describe foreground, background, action, B-roll, or UI state..."
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Spoken Narration</span>
                  <textarea
                    rows={3}
                    value={selectedScene.narration}
                    onChange={(e) => updateScene(selectedScene.id, { narration: e.target.value })}
                    placeholder="Exact spoken narration delivered during this scene..."
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Dialogue / Guest Line</span>
                  <input
                    type="text"
                    value={selectedScene.dialogue || ''}
                    onChange={(e) => updateScene(selectedScene.id, { dialogue: e.target.value })}
                    placeholder="Optional second speaker or quote"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">On-Screen Text / Caption</span>
                  <input
                    type="text"
                    value={selectedScene.captionText}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { captionText: e.target.value })
                    }
                    placeholder="Shown on screen & animatic card"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Shot Type</span>
                  <select
                    value={selectedScene.shotType || 'Medium'}
                    onChange={(e) =>
                      updateScene(selectedScene.id, {
                        shotType: e.target.value as ScriptShotType,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    {SCRIPT_SHOT_TYPES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Transition</span>
                  <select
                    value={selectedScene.transition || 'Cut'}
                    onChange={(e) => updateScene(selectedScene.id, { transition: e.target.value })}
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    {SCENE_TRANSITIONS.map((tr) => (
                      <option key={tr} value={tr}>
                        {tr}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Camera Angle</span>
                  <input
                    type="text"
                    value={selectedScene.cameraAngle || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { cameraAngle: e.target.value })
                    }
                    placeholder="e.g., Eye-level, High angle"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Camera Movement</span>
                  <input
                    type="text"
                    value={selectedScene.cameraMovement || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { cameraMovement: e.target.value })
                    }
                    placeholder="e.g., Static tripod, Slow push-in"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Lighting Notes</span>
                  <input
                    type="text"
                    value={selectedScene.lightingNotes || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { lightingNotes: e.target.value })
                    }
                    placeholder="e.g., Soft key 45° + subtle cool rim"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Camera Instructions</span>
                  <input
                    type="text"
                    value={selectedScene.cameraInstructions || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { cameraInstructions: e.target.value })
                    }
                    placeholder="Lens / framing / focus instructions"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Audio Notes</span>
                  <input
                    type="text"
                    value={selectedScene.audioNotes || ''}
                    onChange={(e) => updateScene(selectedScene.id, { audioNotes: e.target.value })}
                    placeholder="Voice energy, mic placement, room tone"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Sound Effects (SFX)</span>
                  <input
                    type="text"
                    value={selectedScene.soundEffects || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { soundEffects: e.target.value })
                    }
                    placeholder="e.g., Subtle whoosh on text reveal"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Music Cues</span>
                  <input
                    type="text"
                    value={selectedScene.musicCues || ''}
                    onChange={(e) => updateScene(selectedScene.id, { musicCues: e.target.value })}
                    placeholder="e.g., Lo-fi pulse enters at -18dB"
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Primary Linked Media</span>
                  <select
                    value={selectedScene.assignedAssetId || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, {
                        assignedAssetId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    <option value="">No primary asset linked</option>
                    {mediaAssets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.category})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Associated Reference Image</span>
                  <select
                    value={selectedScene.associatedImageId || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, {
                        associatedImageId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    <option value="">None</option>
                    {imageAssets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Associated Video Clip</span>
                  <select
                    value={selectedScene.associatedVideoId || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, {
                        associatedVideoId: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)]"
                  >
                    <option value="">None</option>
                    {videoAssets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">Production / Editing Notes</span>
                  <textarea
                    rows={2}
                    value={selectedScene.notes}
                    onChange={(e) => updateScene(selectedScene.id, { notes: e.target.value })}
                    placeholder="Props, continuity, graphic callouts, or cut timing notes..."
                    className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                </label>
              </div>

              {/* Per-Scene Checklist */}
              <div className="space-y-2 border-t border-[var(--cf-border-subtle)] pt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-text-primary)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-primary)]" />
                  Scene Checklist
                </div>
                <div className="space-y-1.5">
                  {(selectedScene.sceneChecklist || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs"
                    >
                      <label className="flex items-center gap-2 text-[var(--cf-text-primary)]">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() =>
                            updateScene(selectedScene.id, {
                              sceneChecklist: (selectedScene.sceneChecklist || []).map((c) =>
                                c.id === item.id ? { ...c, completed: !c.completed } : c
                              ),
                            })
                          }
                          className="accent-[var(--cf-primary)]"
                        />
                        <span className={item.completed ? 'line-through text-[var(--cf-text-muted)]' : ''}>
                          {item.text}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateScene(selectedScene.id, {
                            sceneChecklist: (selectedScene.sceneChecklist || []).filter(
                              (c) => c.id !== item.id
                            ),
                          })
                        }
                        aria-label={`Remove scene checklist item ${item.text}`}
                        className="text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newChecklistText}
                    onChange={(e) => setNewChecklistText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSceneChecklistItem();
                      }
                    }}
                    placeholder="Add scene-specific prep check..."
                    className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                  />
                  <button
                    type="button"
                    onClick={addSceneChecklistItem}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-primary)] transition"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
