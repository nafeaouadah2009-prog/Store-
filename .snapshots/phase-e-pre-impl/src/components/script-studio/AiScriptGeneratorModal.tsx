import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Square,
} from 'lucide-react';
import type {
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  Project,
  ScriptFormatType,
  ScriptSection,
  ScriptSectionType,
  StudioScript,
  VideoScene,
} from '../../types/creatorflow';
import type {
  AiModelId,
  AiProjectContextPayload,
  AiScriptGenerateResponse,
} from '../../types/ai';
import { AiClientError, generateAiScript } from '../../services/aiClientService';
import {
  formatDurationLabel,
  SCRIPT_FORMAT_TYPES,
} from '../../utils/scriptStudioUtils';
import { ModalDialog } from '../ui/ModalDialog';

interface AiScriptGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  ideas: IdeaItem[];
  activeScript: StudioScript | null;
  preferredModel: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onSaveGeneratedAsNew: (script: StudioScript) => void;
  onApplyGeneratedToCurrent?: (
    sections: ScriptSection[],
    scenes: VideoScene[],
    meta: { title?: string; description?: string; cta?: string; productionNotes?: string; tags?: string[] }
  ) => void;
}

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

const CTA_TYPES = [
  'Comment / Question Prompt',
  'Save & Share',
  'Subscribe / Follow',
  'Download Free Resource / Link in Bio',
  'Watch Next Video',
  'Product Trial / Demo',
  'Soft Editorial Close (No Hard Sell)',
];

export const AiScriptGeneratorModal: React.FC<AiScriptGeneratorModalProps> = ({
  isOpen,
  onClose,
  projects,
  ideas,
  activeScript,
  preferredModel,
  projectContext,
  onSaveGeneratedAsNew,
  onApplyGeneratedToCurrent,
}) => {
  const [topic, setTopic] = useState(activeScript?.title || '');
  const [selectedIdeaId, setSelectedIdeaId] = useState<string>(activeScript?.ideaId || '');
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    activeScript?.projectId || ''
  );
  const [platform, setPlatform] = useState<ContentPlatform>(
    activeScript?.platform || 'YouTube'
  );
  const [scriptFormat, setScriptFormat] = useState<ScriptFormatType>(
    activeScript?.scriptType || 'YouTube Video'
  );
  const [language, setLanguage] = useState<ContentLanguage>(
    activeScript?.language || 'English'
  );
  const [targetAudience, setTargetAudience] = useState(
    activeScript?.targetAudience || ''
  );
  const [tone, setTone] = useState(activeScript?.tone || 'Clear, engaging, practical');
  const [targetDurationSec, setTargetDurationSec] = useState<number>(
    activeScript?.estimatedDurationSec || 90
  );
  const [objective, setObjective] = useState(activeScript?.objective || '');
  const [style, setStyle] = useState('Conversational studio narration');
  const [ctaType, setCtaType] = useState(CTA_TYPES[0]);
  const [keywords, setKeywords] = useState('');
  const [requiredPoints, setRequiredPoints] = useState('');
  const [forbiddenTopics, setForbiddenTopics] = useState('');
  const [referenceMaterial, setReferenceMaterial] = useState('');
  const [includeScenes, setIncludeScenes] = useState(true);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<AiScriptGenerateResponse | null>(null);
  const [editableTitle, setEditableTitle] = useState('');
  const [editableSections, setEditableSections] = useState<ScriptSection[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const selectedIdea = useMemo(
    () => ideas.find((i) => i.id === selectedIdeaId) || null,
    [ideas, selectedIdeaId]
  );

  const handleSelectIdea = (ideaId: string) => {
    setSelectedIdeaId(ideaId);
    const idea = ideas.find((i) => i.id === ideaId);
    if (idea) {
      setTopic(idea.title);
      setPlatform(idea.platform);
      setLanguage(idea.language);
      if (idea.targetAudience) setTargetAudience(idea.targetAudience);
      if (idea.goal) setObjective(idea.goal);
      if (idea.tone) setTone(idea.tone);
    }
  };

  const handleGenerate = async () => {
    if (!topic.trim()) {
      setErrorMsg('Enter a topic or premise before generating.');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const res = await generateAiScript(
        {
          topic: topic.trim(),
          ideaTitle: selectedIdea?.title,
          ideaHook: selectedIdea?.hook,
          ideaOutline: selectedIdea?.suggestedOutline,
          platform,
          scriptFormat,
          targetAudience: targetAudience.trim() || undefined,
          language,
          tone: tone.trim() || undefined,
          targetDurationSec,
          objective: objective.trim() || undefined,
          style: style.trim() || undefined,
          ctaType,
          keywords: keywords.trim() || undefined,
          requiredPoints: requiredPoints.trim() || undefined,
          forbiddenTopics: forbiddenTopics.trim() || undefined,
          referenceMaterial: referenceMaterial.trim() || undefined,
          includeScenes,
          projectContext,
          model: preferredModel,
        },
        controller.signal
      );

      setPreview(res);
      setEditableTitle(res.title);
      const now = Date.now();
      setEditableSections(
        res.sections.map((s, idx) => ({
          id: `sec-ai-${now}-${idx + 1}`,
          type: (s.type as ScriptSectionType) || 'main-content',
          title: s.title,
          order: idx + 1,
          content: s.content,
          dialogue: s.dialogue,
          onScreenText: s.onScreenText,
          visualDirections: s.visualDirections,
          cameraNotes: s.cameraNotes,
          audioNotes: s.audioNotes,
          transition: s.transition,
          ctaNote: s.ctaNote,
          productionNotes: s.productionNotes,
          estimatedSec: s.estimatedSec,
        }))
      );
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setErrorMsg('Generation cancelled.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Failed to generate script. Verify server Gemini configuration and retry.'
        );
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const buildMappedScenes = (): VideoScene[] => {
    if (!preview) return [];
    const now = Date.now();
    return preview.scenes.map((sc, idx) => ({
      id: `scene-ai-${now}-${idx + 1}`,
      order: idx + 1,
      title: sc.title,
      description: sc.description || '',
      narration: sc.narration,
      dialogue: sc.dialogue || '',
      visualDescription: sc.visualDescription,
      cameraInstructions: sc.cameraInstructions || '',
      shotType: (sc.shotType as VideoScene['shotType']) || 'Medium',
      captionText: sc.captionText,
      audioNotes: sc.audioNotes || '',
      transition: sc.transition || (idx === 0 ? 'None' : 'Cut'),
      durationSec: sc.durationSec,
      productionStatus: 'drafted',
      notes: sc.notes || '',
    }));
  };

  const handleSaveAsNew = () => {
    if (!preview) return;
    const today = new Date().toISOString().slice(0, 10);
    const nextScript: StudioScript = {
      id: `script-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: editableTitle.trim() || preview.title,
      description: preview.description,
      scriptType: scriptFormat,
      platform,
      targetAudience: targetAudience.trim(),
      language,
      tone: tone.trim(),
      objective: objective.trim(),
      status: 'draft',
      estimatedDurationSec: preview.estimatedDurationSec,
      sections: editableSections.map((s, idx) => ({ ...s, order: idx + 1 })),
      scenes: buildMappedScenes(),
      cta: preview.cta,
      productionNotes: preview.productionNotes,
      tags: preview.tags,
      collectionId: null,
      projectId: selectedProjectId || null,
      ideaId: selectedIdeaId || null,
      plannerItemId: null,
      mediaAssetIds: [],
      templateId: null,
      versions: [],
      lastAnalysis: null,
      createdAt: today,
      updatedAt: today,
      lastOpenedAt: new Date().toISOString(),
      isSampleData: false,
    };
    onSaveGeneratedAsNew(nextScript);
    onClose();
  };

  const handleApplyToCurrent = () => {
    if (!preview || !onApplyGeneratedToCurrent) return;
    onApplyGeneratedToCurrent(editableSections, buildMappedScenes(), {
      title: editableTitle.trim() || preview.title,
      description: preview.description,
      cta: preview.cta,
      productionNotes: preview.productionNotes,
      tags: preview.tags,
    });
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={() => {
        abortRef.current?.abort();
        onClose();
      }}
      title="AI Script Generator"
      subtitle="Generate a complete, structured, production-ready script via CreatorFlow's centralized Gemini AI and preview before saving."
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        {!preview ? (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  Topic or Core Premise *
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., How solo creators batch-produce 4 weekly videos in one studio afternoon"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-sm text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                  Import Context from Idea Lab (Optional)
                </label>
                <select
                  value={selectedIdeaId}
                  onChange={(e) => handleSelectIdea(e.target.value)}
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                >
                  <option value="">None — write from topic</option>
                  {ideas.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.title} ({i.platform})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                  Link to Project (Optional)
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                >
                  <option value="">Standalone Script</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Platform</label>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Script Format</label>
                <select
                  value={scriptFormat}
                  onChange={(e) =>
                    setScriptFormat(e.target.value as ScriptFormatType)
                  }
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                >
                  {SCRIPT_FORMAT_TYPES.map((ft) => (
                    <option key={ft} value={ft}>
                      {ft}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) =>
                    setLanguage(e.target.value as ContentLanguage)
                  }
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                >
                  <option value="English">English</option>
                  <option value="Arabic">Arabic (العربية)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                  Target Duration (sec)
                </label>
                <input
                  type="number"
                  min={15}
                  max={3600}
                  value={targetDurationSec}
                  onChange={(e) =>
                    setTargetDurationSec(Math.max(15, Number(e.target.value) || 60))
                  }
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Target Audience</label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g., Independent video creators"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Tone</label>
                <input
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  placeholder="e.g., Practical, witty, clear"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">CTA Type</label>
                <select
                  value={ctaType}
                  onChange={(e) => setCtaType(e.target.value)}
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                >
                  {CTA_TYPES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Content Objective</label>
                <input
                  type="text"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="Teach, inspire, demonstrate..."
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Creative Style</label>
                <input
                  type="text"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  placeholder="e.g., Fast-cut commentary, mini-doc"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Keywords</label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="Comma-separated keywords"
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                  Required Points (Must Include)
                </label>
                <textarea
                  rows={2}
                  value={requiredPoints}
                  onChange={(e) => setRequiredPoints(e.target.value)}
                  placeholder="Bullet points, facts, or steps to include..."
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                  Forbidden Topics / Phrases (Avoid)
                </label>
                <textarea
                  rows={2}
                  value={forbiddenTopics}
                  onChange={(e) => setForbiddenTopics(e.target.value)}
                  placeholder="Phrases, clichés, or topics to exclude..."
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Reference Material / Rough Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={referenceMaterial}
                onChange={(e) => setReferenceMaterial(e.target.value)}
                placeholder="Paste research notes, transcript snippets, or product details..."
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[var(--cf-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeScenes}
                onChange={(e) => setIncludeScenes(e.target.checked)}
                className="rounded accent-[var(--cf-primary)]"
              />
              Also generate matching Scene Breakdown for Scene Builder &amp; Video Studio
            </label>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
              {isGenerating && (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-700 dark:text-rose-200 transition"
                >
                  <Square className="w-3.5 h-3.5" />
                  Stop
                </button>
              )}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:opacity-95 text-xs font-semibold text-white disabled:opacity-60 transition shadow-sm"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Generating Script...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Script Preview
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* Preview Generated Script BEFORE Saving */
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
                <span>
                  Preview ready ({editableSections.length} sections · {preview.scenes.length} scenes · ~
                  {formatDurationLabel(preview.estimatedDurationSec)} · {preview.model}). Review or edit below before saving.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="text-xs underline font-medium text-emerald-900 dark:text-emerald-100"
              >
                Edit Parameters
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Script Title</label>
              <input
                type="text"
                dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                value={editableTitle}
                onChange={(e) => setEditableTitle(e.target.value)}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-sm font-semibold text-[var(--cf-text-primary)]"
              />
            </div>

            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pe-1">
              {editableSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--cf-primary)]">
                      {idx + 1}. {sec.title}{' '}
                      <span className="text-[10px] text-[var(--cf-text-muted)] uppercase">[{sec.type}]</span>
                    </span>
                    {sec.estimatedSec && (
                      <span className="text-[11px] text-[var(--cf-text-muted)]">~{sec.estimatedSec}s</span>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    dir={language === 'Arabic' ? 'rtl' : 'ltr'}
                    value={sec.content}
                    onChange={(e) =>
                      setEditableSections((prev) =>
                        prev.map((item) =>
                          item.id === sec.id ? { ...item, content: e.target.value } : item
                        )
                      )
                    }
                    className="w-full rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] leading-relaxed"
                  />
                  {sec.visualDirections && (
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      <strong className="text-[var(--cf-text-secondary)]">Visual:</strong> {sec.visualDirections}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cf-border-subtle)]">
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-primary)] transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                Regenerate
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {activeScript && onApplyGeneratedToCurrent && (
                  <button
                    type="button"
                    onClick={handleApplyToCurrent}
                    className="px-3.5 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/35 text-xs font-semibold text-violet-700 dark:text-violet-200 transition"
                  >
                    Apply to Current Script (Auto-Backup)
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveAsNew}
                  className="px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:opacity-95 text-xs font-semibold text-white transition shadow-sm"
                >
                  Save as New Script
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
