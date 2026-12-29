import React, { useMemo, useState } from 'react';
import { Check, FileText, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type { AiModelId, AiProjectContextPayload } from '../../types/ai';
import type {
  StudioScript,
  VideoProductionProject,
  VideoScene,
} from '../../types/creatorflow';
import { generateAiScenesFromScript } from '../../services/aiClientService';
import {
  convertScriptToVideoScenes,
  createVideoEntityId,
} from '../../utils/videoStudioUtils';
import { ModalDialog } from '../ui/ModalDialog';

interface ScriptToVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  scripts: StudioScript[];
  videoProject: VideoProductionProject;
  aiModel?: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onApplyScenes: (params: {
    scriptId: string;
    scenes: VideoScene[];
    mode: 'merge' | 'replace';
  }) => void;
}

export const ScriptToVideoModal: React.FC<ScriptToVideoModalProps> = ({
  isOpen,
  onClose,
  scripts,
  videoProject,
  aiModel,
  projectContext,
  onApplyScenes,
}) => {
  const [selectedScriptId, setSelectedScriptId] = useState<string>(
    videoProject.scriptId || scripts[0]?.id || ''
  );
  const [applyMode, setApplyMode] = useState<'merge' | 'replace'>('merge');
  const [previewScenes, setPreviewScenes] = useState<VideoScene[]>([]);
  const [aiSummary, setAiSummary] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedScript = useMemo(
    () => scripts.find((s) => s.id === selectedScriptId) || scripts[0] || null,
    [scripts, selectedScriptId]
  );

  const handleDirectPreview = () => {
    if (!selectedScript) return;
    setErrorMsg(null);
    const derived = convertScriptToVideoScenes(selectedScript, [], 'replace');
    setPreviewScenes(derived);
    setAiSummary(
      `Prepared ${derived.length} scenes directly from "${selectedScript.title}". Deduplication by sectionId keeps repeated merges clean.`
    );
  };

  const handleAiConvert = async (alternativeStyle: boolean) => {
    if (!selectedScript) return;
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const res = await generateAiScenesFromScript({
        scriptTitle: selectedScript.title,
        scriptSections: selectedScript.sections.map((s) => ({
          id: s.id,
          title: s.title,
          type: s.type,
          content: s.content,
          visualDirections: s.visualDirections,
          onScreenText: s.onScreenText,
        })),
        platform: videoProject.platform,
        videoFormat: videoProject.videoType,
        aspectRatio: videoProject.aspectRatio,
        visualStyle: videoProject.visualStyle,
        language: videoProject.language,
        alternativeStyle,
        projectContext,
        model: aiModel,
      });

      const mapped: VideoScene[] = res.scenes.map((sc, idx) => ({
        id: createVideoEntityId('scene'),
        order: idx + 1,
        sectionId: sc.sectionId || selectedScript.sections[idx]?.id,
        title: sc.title,
        description: sc.description,
        narration: sc.narration,
        dialogue: sc.dialogue,
        visualDescription: sc.visualDescription,
        shotType: (sc.shotType as VideoScene['shotType']) || 'Medium',
        cameraAngle: sc.cameraAngle,
        cameraMovement: sc.cameraMovement,
        lightingNotes: sc.lightingNotes,
        captionText: sc.onScreenText,
        audioNotes: sc.audioNotes,
        soundEffects: sc.soundEffects,
        musicCues: sc.musicCues,
        transition: sc.transition || 'Cut',
        durationSec: sc.durationSec,
        notes: sc.editingNotes || '',
        productionStatus: 'draft',
      }));
      setPreviewScenes(mapped);
      setAiSummary(res.summary);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate scenes from script.');
    } finally {
      setIsGenerating(false);
    }
  };

  const updatePreviewScene = (index: number, patch: Partial<VideoScene>) => {
    setPreviewScenes((prev) =>
      prev.map((sc, idx) => (idx === index ? { ...sc, ...patch } : sc))
    );
  };

  const handleSave = () => {
    if (!selectedScript || previewScenes.length === 0) return;
    onApplyScenes({
      scriptId: selectedScript.id,
      scenes: previewScenes,
      mode: applyMode,
    });
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Script-to-Video Conversion"
      subtitle="Import sections or scenes from Script Studio, preview/edit every beat, and merge safely without duplicates."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {scripts.length === 0 ? (
          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 text-xs text-[var(--cf-text-secondary)]">
            No Script Studio documents exist yet. You can still build storyboard scenes manually in Storyboard without a script.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Select Script Studio Document
                </span>
                <select
                  value={selectedScript?.id || ''}
                  onChange={(e) => {
                    setSelectedScriptId(e.target.value);
                    setPreviewScenes([]);
                    setAiSummary('');
                  }}
                  className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                >
                  {scripts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.sections.length} sections · {s.scenes.length} scenes)
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Apply Mode
                </span>
                <select
                  value={applyMode}
                  onChange={(e) => setApplyMode(e.target.value as 'merge' | 'replace')}
                  className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                >
                  <option value="merge">Smart Merge (update linked sections, no duplicates)</option>
                  <option value="replace">Replace Current Storyboard Scenes</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDirectPreview}
                disabled={!selectedScript || isGenerating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/12 px-3 py-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-500/20 disabled:opacity-50 dark:text-cyan-200"
              >
                <FileText className="h-3.5 w-3.5" />
                Direct Section Import
              </button>
              <button
                type="button"
                onClick={() => handleAiConvert(false)}
                disabled={!selectedScript || isGenerating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/12 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-50 dark:text-violet-200"
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                AI Scene Breakdown
              </button>
              <button
                type="button"
                onClick={() => handleAiConvert(true)}
                disabled={!selectedScript || isGenerating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition hover:border-[var(--cf-primary)] hover:text-[var(--cf-text-primary)] disabled:opacity-50"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                AI Alternative Pacing
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                {errorMsg}
              </div>
            )}

            {aiSummary && (
              <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-xs text-[var(--cf-text-secondary)]">
                {aiSummary}
              </div>
            )}

            {previewScenes.length > 0 && (
              <div className="max-h-80 space-y-2.5 overflow-y-auto pe-1">
                {previewScenes.map((scene, idx) => (
                  <div
                    key={scene.id}
                    className="space-y-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={scene.title}
                        onChange={(e) => updatePreviewScene(idx, { title: e.target.value })}
                        className="flex-1 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-xs font-semibold text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={1}
                        max={300}
                        value={scene.durationSec}
                        onChange={(e) =>
                          updatePreviewScene(idx, {
                            durationSec: Math.max(1, Number(e.target.value) || 5),
                          })
                        }
                        aria-label={`Scene ${idx + 1} duration seconds`}
                        className="w-20 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2 py-1 font-mono text-xs text-cyan-700 focus:border-[var(--cf-primary)] focus:outline-none dark:text-cyan-200"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={scene.visualDescription}
                      onChange={(e) =>
                        updatePreviewScene(idx, { visualDescription: e.target.value })
                      }
                      placeholder="Visual description..."
                      className="w-full rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={scene.narration}
                      onChange={(e) => updatePreviewScene(idx, { narration: e.target.value })}
                      placeholder="Narration..."
                      className="w-full rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--cf-text-secondary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-[var(--cf-border-subtle)] pt-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[var(--cf-border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={previewScenes.length === 0}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)] disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                Apply {previewScenes.length} Scene{previewScenes.length === 1 ? '' : 's'}
              </button>
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
};
