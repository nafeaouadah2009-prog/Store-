import React, { useState } from 'react';
import { Check, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type {
  AiModelId,
  AiProjectContextPayload,
  AiVideoPlanResponse,
} from '../../types/ai';
import type {
  ContentLanguage,
  ContentPlatform,
  MediaAsset,
  ProductionChecklistCategory,
  VideoFormatType,
  VideoProductionProject,
  VideoProductionTask,
  VideoScene,
} from '../../types/creatorflow';
import { generateAiVideoPlan } from '../../services/aiClientService';
import {
  createVideoEntityId,
  formatVideoDuration,
  VIDEO_FORMAT_TYPES,
} from '../../utils/videoStudioUtils';
import { ModalDialog } from '../ui/ModalDialog';

interface AiVideoPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProject?: VideoProductionProject | null;
  availableMedia: MediaAsset[];
  aiModel?: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onApplyPlan: (params: {
    targetMode: 'update-active' | 'create-new';
    plan: AiVideoPlanResponse;
    selectedSceneIndices: number[];
    acceptOverview: boolean;
    acceptChecklist: boolean;
    acceptAssets: boolean;
    config: {
      platform: ContentPlatform;
      videoFormat: VideoFormatType;
      language: ContentLanguage;
      visualStyle: string;
      editingStyle: string;
      tone: string;
      targetAudience: string;
      targetDurationSec: number;
    };
  }) => void;
}

const PLATFORMS: ContentPlatform[] = ['YouTube', 'TikTok', 'Instagram', 'X / Twitter', 'LinkedIn', 'Podcast'];

export const AiVideoPlannerModal: React.FC<AiVideoPlannerModalProps> = ({
  isOpen,
  onClose,
  activeProject,
  availableMedia,
  aiModel,
  projectContext,
  onApplyPlan,
}) => {
  const [concept, setConcept] = useState(activeProject?.title || '');
  const [topic, setTopic] = useState(activeProject?.contentCategory || '');
  const [scriptText, setScriptText] = useState('');
  const [targetAudience, setTargetAudience] = useState(activeProject?.targetAudience || '');
  const [platform, setPlatform] = useState<ContentPlatform>(activeProject?.platform || 'YouTube');
  const [videoFormat, setVideoFormat] = useState<VideoFormatType>(
    activeProject?.videoType || 'Long-form YouTube'
  );
  const [targetDurationSec, setTargetDurationSec] = useState<number>(
    activeProject?.estimatedDurationSec || 90
  );
  const [visualStyle, setVisualStyle] = useState(
    activeProject?.visualStyle || 'Clean studio framing + crisp B-roll & lower-thirds'
  );
  const [editingStyle, setEditingStyle] = useState(
    activeProject?.editingStyle || 'Rhythmic cuts with clear captions'
  );
  const [language, setLanguage] = useState<ContentLanguage>(activeProject?.language || 'English');
  const [tone, setTone] = useState(activeProject?.tone || 'Clear, engaging, practical');
  const [productionConstraints, setProductionConstraints] = useState('');
  const [budgetConstraints, setBudgetConstraints] = useState('');
  const [creativeReferences, setCreativeReferences] = useState('');
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [includeLibraryMedia, setIncludeLibraryMedia] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [plan, setPlan] = useState<AiVideoPlanResponse | null>(null);
  const [selectedSceneIndices, setSelectedSceneIndices] = useState<number[]>([]);
  const [acceptOverview, setAcceptOverview] = useState(true);
  const [acceptChecklist, setAcceptChecklist] = useState(true);
  const [acceptAssets, setAcceptAssets] = useState(true);
  const [targetMode, setTargetMode] = useState<'update-active' | 'create-new'>(
    activeProject ? 'update-active' : 'create-new'
  );

  const runGenerate = async () => {
    if (!concept.trim()) {
      setErrorMsg('Enter a video concept or premise first.');
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await generateAiVideoPlan({
        concept: concept.trim(),
        topic: topic.trim() || undefined,
        scriptText: scriptText.trim() || undefined,
        targetAudience: targetAudience.trim() || undefined,
        platform,
        videoFormat,
        targetDurationSec,
        visualStyle: visualStyle.trim() || undefined,
        editingStyle: editingStyle.trim() || undefined,
        language,
        tone: tone.trim() || undefined,
        availableMedia: includeLibraryMedia
          ? availableMedia.slice(0, 12).map((m) => `${m.name} (${m.category})`)
          : undefined,
        productionConstraints: productionConstraints.trim() || undefined,
        budgetConstraints: budgetConstraints.trim() || undefined,
        creativeReferences: creativeReferences.trim() || undefined,
        additionalRequirements: additionalRequirements.trim() || undefined,
        projectContext,
        model: aiModel,
      });
      setPlan(res);
      setSelectedSceneIndices(res.scenes.map((_, idx) => idx));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate video plan.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSceneIndex = (idx: number) => {
    setSelectedSceneIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const handleConfirmApply = () => {
    if (!plan) return;
    onApplyPlan({
      targetMode,
      plan,
      selectedSceneIndices,
      acceptOverview,
      acceptChecklist,
      acceptAssets,
      config: {
        platform,
        videoFormat,
        language,
        visualStyle,
        editingStyle,
        tone,
        targetAudience,
        targetDurationSec,
      },
    });
    onClose();
  };

  const fieldCls =
    'w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none';

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="AI Video Production Planner"
      subtitle="Generate a structured video plan, storyboard scenes, checklist, required assets, and risk notes via centralized Gemini AI. Preview and approve selectively before saving."
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-4">
        {!plan ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="space-y-1 sm:col-span-2 lg:col-span-3">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Video Concept / Working Title *
                </span>
                <input
                  type="text"
                  value={concept}
                  onChange={(e) => setConcept(e.target.value)}
                  placeholder="e.g., How to shoot crisp studio YouTube videos with a single softbox light"
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Topic / Niche
                </span>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Creator Production"
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Platform</span>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
                  className={fieldCls}
                >
                  {PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Video Format
                </span>
                <select
                  value={videoFormat}
                  onChange={(e) => setVideoFormat(e.target.value as VideoFormatType)}
                  className={fieldCls}
                >
                  {VIDEO_FORMAT_TYPES.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Target Audience
                </span>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g., Beginner creators & solo educators"
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Target Duration (sec)
                </span>
                <input
                  type="number"
                  min={15}
                  max={3600}
                  value={targetDurationSec}
                  onChange={(e) => setTargetDurationSec(Math.max(15, Number(e.target.value) || 90))}
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Language</span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
                  className={fieldCls}
                >
                  <option value="English">English</option>
                  <option value="Arabic">Arabic</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Visual Style
                </span>
                <input
                  type="text"
                  value={visualStyle}
                  onChange={(e) => setVisualStyle(e.target.value)}
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Editing Style
                </span>
                <input
                  type="text"
                  value={editingStyle}
                  onChange={(e) => setEditingStyle(e.target.value)}
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Tone</span>
                <input
                  type="text"
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Production Constraints
                </span>
                <input
                  type="text"
                  value={productionConstraints}
                  onChange={(e) => setProductionConstraints(e.target.value)}
                  placeholder="e.g., Solo shoot in small office, 2 hours max"
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Budget Constraints
                </span>
                <input
                  type="text"
                  value={budgetConstraints}
                  onChange={(e) => setBudgetConstraints(e.target.value)}
                  placeholder="e.g., Zero extra gear budget, existing mic & phone"
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Creative References
                </span>
                <input
                  type="text"
                  value={creativeReferences}
                  onChange={(e) => setCreativeReferences(e.target.value)}
                  placeholder="e.g., Minimal tech documentary pacing"
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1 sm:col-span-2 lg:col-span-3">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Optional Script / Rough Notes
                </span>
                <textarea
                  rows={2}
                  value={scriptText}
                  onChange={(e) => setScriptText(e.target.value)}
                  placeholder="Paste script excerpt or bullet beats to incorporate..."
                  className={fieldCls}
                />
              </label>

              <label className="space-y-1 sm:col-span-2 lg:col-span-3">
                <span className="text-xs font-medium text-[var(--cf-text-secondary)]">
                  Additional Requirements
                </span>
                <input
                  type="text"
                  value={additionalRequirements}
                  onChange={(e) => setAdditionalRequirements(e.target.value)}
                  placeholder="e.g., Must include product callout and downloadable checklist CTA"
                  className={fieldCls}
                />
              </label>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[var(--cf-text-secondary)]">
              <input
                type="checkbox"
                checked={includeLibraryMedia}
                onChange={(e) => setIncludeLibraryMedia(e.target.checked)}
                className="rounded border-[var(--cf-border-strong)] accent-[var(--cf-primary)]"
              />
              Reference my {availableMedia.length} existing Media Library asset names when planning
            </label>

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                {errorMsg}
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
                onClick={runGenerate}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)] disabled:opacity-50"
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Generate Production Plan
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-violet-500/35 bg-violet-500/10 p-3.5 text-xs text-[var(--cf-text-secondary)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-violet-800 dark:text-violet-200">
                  Production Plan Preview
                </strong>
                <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
                  {plan.scenes.length} scenes · Est. {formatVideoDuration(plan.estimatedTotalDurationSec)} ·{' '}
                  {plan.model}
                </span>
              </div>
              <p className="mt-1.5 text-[var(--cf-text-primary)]">{plan.conceptSummary}</p>
              {plan.productionOverview && (
                <p className="mt-1 text-[var(--cf-text-muted)]">{plan.productionOverview}</p>
              )}
            </div>

            {/* Individual acceptance controls */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <label className="flex items-center gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs text-[var(--cf-text-secondary)]">
                <input
                  type="checkbox"
                  checked={acceptOverview}
                  onChange={(e) => setAcceptOverview(e.target.checked)}
                  className="accent-[var(--cf-primary)]"
                />
                Apply overview &amp; editing notes
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs text-[var(--cf-text-secondary)]">
                <input
                  type="checkbox"
                  checked={acceptChecklist}
                  onChange={(e) => setAcceptChecklist(e.target.checked)}
                  className="accent-[var(--cf-primary)]"
                />
                Import {plan.productionChecklist.length} checklist tasks
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs text-[var(--cf-text-secondary)]">
                <input
                  type="checkbox"
                  checked={acceptAssets}
                  onChange={(e) => setAcceptAssets(e.target.checked)}
                  className="accent-[var(--cf-primary)]"
                />
                Import {plan.requiredAssets.length} required media items
              </label>
            </div>

            {/* Selectable Scenes */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Select Scenes to Accept ({selectedSceneIndices.length}/{plan.scenes.length})
                </h4>
                {activeProject && (
                  <select
                    value={targetMode}
                    onChange={(e) => setTargetMode(e.target.value as 'update-active' | 'create-new')}
                    aria-label="Apply destination"
                    className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                  >
                    <option value="update-active">Append to &ldquo;{activeProject.title}&rdquo;</option>
                    <option value="create-new">Create New Video Project</option>
                  </select>
                )}
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto pe-1">
                {plan.scenes.map((sc, idx) => {
                  const checked = selectedSceneIndices.includes(idx);
                  return (
                    <label
                      key={idx}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                        checked
                          ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)]/50'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] opacity-65'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSceneIndex(idx)}
                        className="mt-0.5 accent-[var(--cf-primary)]"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--cf-text-primary)]">
                            {idx + 1}. {sc.title}
                          </span>
                          <span className="font-mono text-[11px] text-cyan-700 dark:text-cyan-300">
                            {sc.durationSec}s · {sc.shotType || 'Medium'}
                          </span>
                        </div>
                        <p className="text-[var(--cf-text-secondary)]">{sc.visualDescription}</p>
                        {sc.narration && (
                          <p className="text-[11px] italic text-[var(--cf-text-muted)]">
                            &ldquo;{sc.narration}&rdquo;
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {plan.potentialChallenges.length > 0 && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-100">
                <div className="font-semibold">Potential Production Challenges</div>
                <ul className="mt-1 list-disc space-y-0.5 ps-4 text-[11px]">
                  {plan.potentialChallenges.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cf-border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => setPlan(null)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Edit Brief / Regenerate
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--cf-border-subtle)] px-3.5 py-2 text-xs text-[var(--cf-text-secondary)] transition hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApply}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Apply Approved Plan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalDialog>
  );
};

export function mapAiPlanScenesToVideoScenes(
  plan: AiVideoPlanResponse,
  indices: number[],
  startOrder = 1
): VideoScene[] {
  return indices
    .map((i) => plan.scenes[i])
    .filter(Boolean)
    .map((sc, idx) => ({
      id: createVideoEntityId('scene'),
      order: startOrder + idx,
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
}

export function mapAiPlanChecklistTasks(plan: AiVideoPlanResponse): VideoProductionTask[] {
  return plan.productionChecklist.map((t) => ({
    id: createVideoEntityId('task'),
    title: t.title,
    category: (t.category as ProductionChecklistCategory) || 'pre-production',
    priority: t.priority || 'medium',
    completed: false,
  }));
}
