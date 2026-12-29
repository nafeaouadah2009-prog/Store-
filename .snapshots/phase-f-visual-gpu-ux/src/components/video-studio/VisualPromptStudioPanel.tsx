import React, { useState } from 'react';
import {
  Check,
  Copy,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AiModelId, AiProjectContextPayload } from '../../types/ai';
import type {
  VideoProductionProject,
  VisualPromptEntry,
} from '../../types/creatorflow';
import { generateAiVisualPrompt } from '../../services/aiClientService';
import {
  createVideoEntityId,
  VISUAL_PROMPT_HONEST_NOTE,
} from '../../utils/videoStudioUtils';
import { EmptyState } from '../ui/StateViews';

interface VisualPromptStudioPanelProps {
  project: VideoProductionProject;
  onUpdatePrompts: (prompts: VisualPromptEntry[]) => void;
  aiModel?: AiModelId;
  projectContext?: AiProjectContextPayload | null;
}

export const VisualPromptStudioPanel: React.FC<VisualPromptStudioPanelProps> = ({
  project,
  onUpdatePrompts,
  aiModel,
  projectContext,
}) => {
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    project.scenes[0]?.id || ''
  );
  const [promptKind, setPromptKind] = useState<'image' | 'video'>('image');
  const [variationInstruction, setVariationInstruction] = useState('');
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(
    project.visualPrompts[0]?.id || null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedPrompt =
    project.visualPrompts.find((p) => p.id === selectedPromptId) ||
    project.visualPrompts[0] ||
    null;

  const compileFields = (entry: VisualPromptEntry): string =>
    [
      entry.subject,
      entry.environment && `set in ${entry.environment}`,
      entry.composition && `composition: ${entry.composition}`,
      entry.cameraFraming && `framing: ${entry.cameraFraming}`,
      entry.lighting && `lighting: ${entry.lighting}`,
      entry.colorPalette && `palette: ${entry.colorPalette}`,
      entry.atmosphere && `atmosphere: ${entry.atmosphere}`,
      entry.artDirection && `art direction: ${entry.artDirection}`,
      entry.visualStyle && `style: ${entry.visualStyle}`,
      entry.background && `background: ${entry.background}`,
      entry.importantElements && `key elements: ${entry.importantElements}`,
    ]
      .filter(Boolean)
      .join(', ');

  const createManualPrompt = () => {
    const now = new Date().toISOString();
    const scene = project.scenes.find((s) => s.id === selectedSceneId);
    const created: VisualPromptEntry = {
      id: createVideoEntityId('vprm'),
      sceneId: scene?.id || null,
      promptKind,
      title: scene ? `${scene.title} (${promptKind} prompt)` : `Custom ${promptKind} prompt`,
      subject: scene?.title || '',
      environment: '',
      composition: 'Rule of thirds, balanced negative space for captions',
      cameraFraming: scene?.shotType || 'Medium shot',
      lighting: scene?.lightingNotes || 'Soft key light with cool rim separation',
      colorPalette: 'Deep navy, crisp slate, cyan highlights',
      atmosphere: 'Focused, modern, cinematic',
      artDirection: 'Editorial creator studio',
      visualStyle: project.visualStyle || 'Clean modern realism',
      background: 'Uncluttered shallow depth of field',
      importantElements: scene?.visualDescription || '',
      compiledPrompt: '',
      referenceBrief: scene?.visualDescription || '',
      createdAt: now,
      updatedAt: now,
    };
    created.compiledPrompt = compileFields(created);
    onUpdatePrompts([created, ...project.visualPrompts]);
    setSelectedPromptId(created.id);
  };

  const generateWithAi = async (variationNote?: string) => {
    const scene = project.scenes.find((s) => s.id === selectedSceneId) || project.scenes[0];
    if (!scene) {
      setErrorMsg('Add at least one storyboard scene or create a manual prompt.');
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await generateAiVisualPrompt({
        promptKind,
        projectTitle: project.title,
        visualStyle: project.visualStyle,
        aspectRatio: project.aspectRatio,
        language: project.language,
        scene: {
          id: scene.id,
          title: scene.title,
          description: scene.description,
          visualDescription: scene.visualDescription,
          narration: scene.narration,
          lightingNotes: scene.lightingNotes,
          cameraAngle: scene.cameraAngle,
          cameraMovement: scene.cameraMovement,
        },
        variationInstruction: (variationNote ?? variationInstruction).trim() || undefined,
        projectContext,
        model: aiModel,
      });

      const now = new Date().toISOString();
      const entry: VisualPromptEntry = {
        id: createVideoEntityId('vprm'),
        sceneId: scene.id,
        promptKind: res.promptKind,
        title: res.title,
        subject: res.subject,
        environment: res.environment,
        composition: res.composition,
        cameraFraming: res.cameraFraming,
        lighting: res.lighting,
        colorPalette: res.colorPalette,
        atmosphere: res.atmosphere,
        artDirection: res.artDirection,
        visualStyle: res.visualStyle,
        background: res.background,
        importantElements: res.importantElements,
        compiledPrompt: res.compiledPrompt,
        referenceBrief: res.referenceBrief,
        variationLabel: variationNote || undefined,
        createdAt: now,
        updatedAt: now,
      };
      onUpdatePrompts([entry, ...project.visualPrompts]);
      setSelectedPromptId(entry.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Visual prompt generation failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const updatePrompt = (id: string, patch: Partial<VisualPromptEntry>) => {
    onUpdatePrompts(
      project.visualPrompts.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, ...patch, updatedAt: new Date().toISOString() };
        if (!('compiledPrompt' in patch)) {
          next.compiledPrompt = compileFields(next);
        }
        return next;
      })
    );
  };

  const deletePrompt = (id: string) => {
    const next = project.visualPrompts.filter((p) => p.id !== id);
    onUpdatePrompts(next);
    setConfirmDeleteId(null);
    if (selectedPromptId === id) setSelectedPromptId(next[0]?.id || null);
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  return (
    <div className="space-y-4">
      {/* Honest Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
        <p>{VISUAL_PROMPT_HONEST_NOTE}</p>
      </div>

      {/* Generator Toolbar */}
      <div className="space-y-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
          <select
            aria-label="Target scene for visual prompt"
            value={selectedSceneId}
            onChange={(e) => setSelectedSceneId(e.target.value)}
            className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
          >
            {project.scenes.map((sc) => (
              <option key={sc.id} value={sc.id}>
                Scene #{sc.order}: {sc.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Visual prompt kind"
            value={promptKind}
            onChange={(e) => setPromptKind(e.target.value as 'image' | 'video')}
            className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
          >
            <option value="image">Image Text Prompt</option>
            <option value="video">Video Motion Text Prompt</option>
          </select>

          <input
            type="text"
            value={variationInstruction}
            onChange={(e) => setVariationInstruction(e.target.value)}
            placeholder="Optional variation (e.g., moody neon, minimal white)..."
            className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none md:col-span-2"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => generateWithAi()}
            disabled={isLoading || project.scenes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)] disabled:opacity-40"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Generate Structured Text Prompt
          </button>
          <button
            type="button"
            onClick={() => generateWithAi('Create a bold alternate visual interpretation')}
            disabled={isLoading || project.scenes.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/40 bg-violet-500/12 px-3 py-2 text-xs font-medium text-violet-700 transition hover:bg-violet-500/20 disabled:opacity-40 dark:text-violet-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Generate Variation
          </button>
          <button
            type="button"
            onClick={createManualPrompt}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
          >
            <Plus className="h-3.5 w-3.5" />
            New Manual Prompt
          </button>
        </div>

        {errorMsg && <p className="text-xs text-rose-700 dark:text-rose-300">{errorMsg}</p>}
      </div>

      {project.visualPrompts.length === 0 ? (
        <EmptyState
          title="No visual text prompts yet"
          description="Generate structured 11-field Image or Video text prompts for any storyboard scene to use in external creative tools or director reference briefs."
          actionLabel="Create Manual Prompt"
          onAction={createManualPrompt}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Prompt List */}
          <div className="space-y-2 xl:col-span-4">
            {project.visualPrompts.map((vp) => {
              const active = selectedPrompt?.id === vp.id;
              return (
                <div
                  key={vp.id}
                  onClick={() => setSelectedPromptId(vp.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedPromptId(vp.id);
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    active
                      ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)]'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-violet-700 dark:text-violet-200">
                        {vp.promptKind} prompt
                      </span>
                      <h4 className="mt-1 truncate text-xs font-semibold text-[var(--cf-text-primary)]">
                        {vp.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--cf-text-muted)]">
                        {vp.compiledPrompt}
                      </p>
                    </div>
                    {confirmDeleteId === vp.id ? (
                      <div
                        className="flex shrink-0 items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => deletePrompt(vp.id)}
                          className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-500"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-md border border-[var(--cf-border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--cf-text-secondary)]"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteId(vp.id);
                        }}
                        aria-label={`Delete prompt ${vp.title}`}
                        className="rounded p-1 text-[var(--cf-text-muted)] transition hover:text-rose-600 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 11-Field Structured Prompt Editor */}
          {selectedPrompt && (
            <div className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 xl:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
                <input
                  type="text"
                  value={selectedPrompt.title}
                  onChange={(e) => updatePrompt(selectedPrompt.id, { title: e.target.value })}
                  className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-sm font-semibold text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => copyText(selectedPrompt.id, selectedPrompt.compiledPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-500/20 dark:text-cyan-200"
                >
                  {copiedId === selectedPrompt.id ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === selectedPrompt.id ? 'Copied' : 'Copy Text Prompt'}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    ['subject', '1. Subject'],
                    ['environment', '2. Environment'],
                    ['composition', '3. Composition'],
                    ['cameraFraming', '4. Camera Framing'],
                    ['lighting', '5. Lighting'],
                    ['colorPalette', '6. Color Palette'],
                    ['atmosphere', '7. Atmosphere'],
                    ['artDirection', '8. Art Direction'],
                    ['visualStyle', '9. Visual Style'],
                    ['background', '10. Background'],
                    ['importantElements', '11. Important Elements'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className={`space-y-1 ${field === 'importantElements' ? 'sm:col-span-2' : ''}`}
                  >
                    <span className="text-[11px] font-medium text-[var(--cf-text-secondary)]">
                      {label}
                    </span>
                    <input
                      type="text"
                      value={selectedPrompt[field]}
                      onChange={(e) =>
                        updatePrompt(selectedPrompt.id, { [field]: e.target.value })
                      }
                      className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-cyan-800 dark:text-cyan-200">
                  Compiled Copy-Ready Text Prompt
                </span>
                <textarea
                  rows={3}
                  value={selectedPrompt.compiledPrompt}
                  onChange={(e) =>
                    updatePrompt(selectedPrompt.id, { compiledPrompt: e.target.value })
                  }
                  className="w-full rounded-xl border border-cyan-500/35 bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Creative Reference Brief (for editors / designers / cinematographers)
                </span>
                <textarea
                  rows={2}
                  value={selectedPrompt.referenceBrief}
                  onChange={(e) =>
                    updatePrompt(selectedPrompt.id, { referenceBrief: e.target.value })
                  }
                  className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-secondary)] focus:border-[var(--cf-primary)] focus:outline-none"
                />
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
