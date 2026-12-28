import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Info,
  Loader2,
  Mic,
  Music,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import type {
  ContentPlatform,
  VideoProductionProject,
  VoiceoverSegment,
  VoiceoverSegmentStatus,
} from '../../types/creatorflow';
import type {
  AiModelId,
  AiUsageRecord,
  AiVoiceoverActionId,
  AiVoiceoverResponse,
} from '../../types/ai';
import { runAiVoiceoverAction } from '../../services/aiClientService';
import {
  buildNarrationDocumentExport,
  createVideoEntityId,
  estimateNarrationSeconds,
  formatVideoDuration,
  generateVoiceoverSegmentsFromScenes,
  VOICEOVER_HONEST_NOTE,
} from '../../utils/videoStudioUtils';

interface VoiceoverAudioPanelProps {
  project: VideoProductionProject;
  onChangeProject: (patch: Partial<VideoProductionProject>) => void;
  aiModel?: AiModelId;
  onRecordAiUsage?: (record: AiUsageRecord) => void;
  onToast?: (msg: string) => void;
}

const VOICEOVER_AI_ACTIONS: Array<{
  id: AiVoiceoverActionId;
  label: string;
  desc: string;
}> = [
  { id: 'generate', label: 'Generate Narration', desc: 'Draft spoken narration from current project scenes' },
  { id: 'improve', label: 'Improve Delivery', desc: 'Make lines smoother and more natural to speak aloud' },
  { id: 'shorten', label: 'Shorten Pacing', desc: 'Tighten word count without losing core points' },
  { id: 'expand', label: 'Expand Depth', desc: 'Add clarifying transitions and stronger verbal beats' },
  { id: 'adapt-platform', label: 'Adapt Platform', desc: 'Adjust tone and cadence for another platform' },
  { id: 'segment', label: 'Auto-Segment', desc: 'Split full narration into timed speaker segments' },
];

const SEGMENT_STATUSES: Array<{ id: VoiceoverSegmentStatus; label: string }> = [
  { id: 'draft', label: 'Draft' },
  { id: 'ready', label: 'Ready to Record' },
  { id: 'recorded', label: 'Recorded' },
  { id: 'edited', label: 'Edited / Final' },
];

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
];

export const VoiceoverAudioPanel: React.FC<VoiceoverAudioPanelProps> = ({
  project,
  onChangeProject,
  aiModel,
  onRecordAiUsage,
  onToast,
}) => {
  const [selectedSegmentId, setSelectedSegmentId] = useState<string>(
    project.voiceoverSegments[0]?.id || ''
  );
  const [newCheckText, setNewCheckText] = useState('');
  const [aiAction, setAiAction] = useState<AiVoiceoverActionId>('improve');
  const [targetPlatform, setTargetPlatform] = useState<ContentPlatform>(project.platform);
  const [extraInstruction, setExtraInstruction] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPreview, setAiPreview] = useState<AiVoiceoverResponse | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const segments = project.voiceoverSegments;
  const activeSegment = segments.find((s) => s.id === selectedSegmentId) || segments[0] || null;

  const stats = useMemo(() => {
    const totalSec = segments.reduce((sum, s) => sum + (Number(s.estimatedSec) || 0), 0);
    const totalWords = segments.reduce(
      (sum, s) => sum + (s.narrationText.trim() ? s.narrationText.trim().split(/\s+/).length : 0),
      0
    );
    const recordedCount = segments.filter(
      (s) => s.status === 'recorded' || s.status === 'edited'
    ).length;
    const checkDone = project.recordingChecklist.filter((c) => c.completed).length;
    return { totalSec, totalWords, recordedCount, checkDone };
  }, [segments, project.recordingChecklist]);

  const updateSegments = (next: VoiceoverSegment[]) => {
    onChangeProject({
      voiceoverSegments: next.map((seg, idx) => ({ ...seg, order: idx + 1 })),
    });
  };

  const handleSyncFromScenes = () => {
    const generated = generateVoiceoverSegmentsFromScenes(project.scenes, project.language);
    if (generated.length === 0) {
      onToast?.('Add storyboard scenes first before syncing narration segments.');
      return;
    }
    updateSegments(generated);
    setSelectedSegmentId(generated[0]?.id || '');
    onToast?.(`Synced ${generated.length} narration segment(s) from storyboard scenes.`);
  };

  const handleAddSegment = () => {
    const nextSeg: VoiceoverSegment = {
      id: createVideoEntityId('vo'),
      sceneId: project.scenes[segments.length]?.id || null,
      order: segments.length + 1,
      speakerLabel: 'Host / Narrator',
      narrationText: '',
      estimatedSec: 8,
      audioNotes: 'Clear studio vocal delivery',
      musicNotes: '',
      sfxNotes: '',
      status: 'draft',
    };
    updateSegments([...segments, nextSeg]);
    setSelectedSegmentId(nextSeg.id);
  };

  const handleUpdateSegment = (id: string, patch: Partial<VoiceoverSegment>) => {
    const next = segments.map((seg) => {
      if (seg.id !== id) return seg;
      const merged = { ...seg, ...patch };
      if (patch.narrationText !== undefined && patch.estimatedSec === undefined) {
        const est = estimateNarrationSeconds(patch.narrationText, project.language);
        if (est > 0) merged.estimatedSec = est;
      }
      return merged;
    });
    updateSegments(next);
  };

  const handleMoveSegment = (index: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= segments.length) return;
    const copy = [...segments];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    updateSegments(copy);
  };

  const handleDuplicateSegment = (seg: VoiceoverSegment) => {
    const copy: VoiceoverSegment = {
      ...seg,
      id: createVideoEntityId('vo'),
      order: segments.length + 1,
      status: 'draft',
    };
    updateSegments([...segments, copy]);
    setSelectedSegmentId(copy.id);
  };

  const handleDeleteSegment = (id: string) => {
    const remaining = segments.filter((s) => s.id !== id);
    updateSegments(remaining);
    setConfirmDeleteId(null);
    if (selectedSegmentId === id) {
      setSelectedSegmentId(remaining[0]?.id || '');
    }
  };

  const handleExportNarration = () => {
    const text = buildNarrationDocumentExport(project);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-narration.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onToast?.('Downloaded Voiceover & Narration script (.txt).');
  };

  const handleRunAiVoiceover = async () => {
    const combinedNarration =
      segments
        .map((s) => `[${s.speakerLabel}]: ${s.narrationText}`)
        .filter((line) => line.trim().length > 4)
        .join('\n\n') ||
      project.scenes.map((sc) => `${sc.title}: ${sc.narration || sc.visualDescription}`).join('\n');

    if (!combinedNarration.trim()) {
      setAiError('Add at least one narration segment or storyboard scene before running AI voiceover tools.');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setAiPreview(null);
    try {
      const res = await runAiVoiceoverAction({
        action: aiAction,
        projectTitle: project.title,
        platform: project.platform,
        targetPlatform: aiAction === 'adapt-platform' ? targetPlatform : undefined,
        tone: project.tone,
        language: project.language,
        narrationText: combinedNarration,
        sceneTitles: project.scenes.map((s) => s.title),
        extraInstruction: extraInstruction.trim() || undefined,
        model: aiModel,
      });
      setAiPreview(res);
      onRecordAiUsage?.({
        id: createVideoEntityId('aiu'),
        kind: 'tool',
        toolId: 'script-improvement',
        model: res.model,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI voiceover request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAiSegments = (mode: 'replace' | 'append') => {
    if (!aiPreview) return;
    const incoming: VoiceoverSegment[] = (aiPreview.segments || []).map((s, idx) => ({
      id: createVideoEntityId('vo'),
      sceneId: project.scenes[idx]?.id || null,
      order: idx + 1,
      speakerLabel: s.speakerLabel || 'Host / Narrator',
      narrationText: s.narrationText || '',
      estimatedSec:
        Number(s.estimatedSec) ||
        estimateNarrationSeconds(s.narrationText || '', project.language) ||
        8,
      audioNotes: s.audioNotes || '',
      musicNotes: s.musicNotes || '',
      sfxNotes: s.sfxNotes || '',
      status: 'ready',
    }));

    if (incoming.length === 0 && aiPreview.refinedNarration) {
      incoming.push({
        id: createVideoEntityId('vo'),
        sceneId: activeSegment?.sceneId || project.scenes[0]?.id || null,
        order: 1,
        speakerLabel: activeSegment?.speakerLabel || 'Host / Narrator',
        narrationText: aiPreview.refinedNarration,
        estimatedSec: estimateNarrationSeconds(aiPreview.refinedNarration, project.language) || 10,
        audioNotes: 'AI-refined spoken draft',
        musicNotes: '',
        sfxNotes: '',
        status: 'ready',
      });
    }

    const next = mode === 'replace' ? incoming : [...segments, ...incoming];
    updateSegments(next);
    setSelectedSegmentId(incoming[0]?.id || next[0]?.id || '');
    setAiPreview(null);
    onToast?.(
      mode === 'replace'
        ? `Replaced voiceover script with ${incoming.length} AI segment(s).`
        : `Appended ${incoming.length} AI narration segment(s).`
    );
  };

  const handleToggleChecklistItem = (id: string) => {
    onChangeProject({
      recordingChecklist: project.recordingChecklist.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    });
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckText.trim()) return;
    onChangeProject({
      recordingChecklist: [
        ...project.recordingChecklist,
        { id: createVideoEntityId('rec'), text: newCheckText.trim(), completed: false },
      ],
    });
    setNewCheckText('');
  };

  const handleDeleteChecklistItem = (id: string) => {
    onChangeProject({
      recordingChecklist: project.recordingChecklist.filter((item) => item.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Honest Planning-Only Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
        <div className="text-xs leading-relaxed text-[var(--cf-text-secondary)]">
          <span className="font-semibold text-amber-800 dark:text-amber-200">
            Voiceover &amp; Audio Planning Scope:{' '}
          </span>
          {VOICEOVER_HONEST_NOTE}
        </div>
      </div>

      {/* Header & Summary Actions */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h2 className="flex items-center gap-2 font-editorial text-lg font-medium text-[var(--cf-text-primary)]">
              <Mic className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Voiceover &amp; Audio Planning</span>
            </h2>
            <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
              Prepare spoken segments, speaker labels, WPM pacing estimates, music &amp; SFX cues, and recording prep.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--cf-text-secondary)]">
            <span className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1">
              {segments.length} segments
            </span>
            <span className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-cyan-700 dark:text-cyan-300">
              ~{formatVideoDuration(stats.totalSec)} spoken ({stats.totalWords} words)
            </span>
            <span className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
              {stats.recordedCount}/{segments.length} recorded
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncFromScenes}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs font-medium text-[var(--cf-text-secondary)] transition-colors hover:bg-[var(--cf-bg-hover)] hover:text-[var(--cf-text-primary)]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" aria-hidden="true" />
            <span>Sync from Scenes</span>
          </button>
          <button
            type="button"
            onClick={handleAddSegment}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--cf-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Segment</span>
          </button>
          <button
            type="button"
            onClick={handleExportNarration}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/12 px-3 py-2 text-xs font-semibold text-cyan-800 transition-colors hover:bg-cyan-500/20 dark:text-cyan-200"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Narration TXT</span>
          </button>
        </div>
      </div>

      {/* AI Voiceover Studio Bar */}
      <section className="space-y-4 rounded-2xl border border-violet-500/30 bg-[var(--cf-bg-elevated)] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
              <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" aria-hidden="true" />
              <span>AI Narration &amp; Pacing Assistant</span>
            </h3>
            <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
              Preview AI suggestions before replacing or appending segments — your current narration is never overwritten automatically.
            </p>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleRunAiVoiceover}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[var(--cf-primary-hover)] disabled:opacity-50"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{aiLoading ? 'Generating...' : 'Run AI Voiceover Action'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {VOICEOVER_AI_ACTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => setAiAction(act.id)}
              title={act.desc}
              className={`rounded-xl border px-3 py-2 text-start transition-all ${
                aiAction === act.id
                  ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)] text-[var(--cf-text-primary)]'
                  : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)]'
              }`}
            >
              <div className="truncate text-xs font-semibold">{act.label}</div>
              <div className="mt-0.5 line-clamp-1 text-[10px] text-[var(--cf-text-muted)]">
                {act.desc}
              </div>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {aiAction === 'adapt-platform' && (
            <div>
              <label
                htmlFor="vo-target-platform"
                className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
              >
                Target Platform
              </label>
              <select
                id="vo-target-platform"
                value={targetPlatform}
                onChange={(e) => setTargetPlatform(e.target.value as ContentPlatform)}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className={aiAction === 'adapt-platform' ? 'sm:col-span-2' : 'sm:col-span-3'}>
            <label
              htmlFor="vo-extra-inst"
              className="mb-1 block text-[11px] text-[var(--cf-text-secondary)]"
            >
              Optional Direction (tone, speaker style, pacing focus)
            </label>
            <input
              id="vo-extra-inst"
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder="e.g., Warm conversational studio pacing, short punchy sentences for captions..."
              className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>
        </div>

        {aiError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
            {aiError}
          </div>
        )}

        {aiPreview && (
          <div className="space-y-3 rounded-xl border border-cyan-500/40 bg-[var(--cf-bg-inset)] p-4">
            <div className="flex flex-col justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3 sm:flex-row sm:items-center">
              <div>
                <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                  AI Preview Ready ({aiPreview.segments.length} segment
                  {aiPreview.segments.length === 1 ? '' : 's'})
                </div>
                <p className="mt-0.5 text-xs text-[var(--cf-text-secondary)]">
                  {aiPreview.summary}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyAiSegments('replace')}
                  className="rounded-lg bg-[var(--cf-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--cf-primary-hover)]"
                >
                  Replace All Segments
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyAiSegments('append')}
                  className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]"
                >
                  Append Segments
                </button>
                <button
                  type="button"
                  onClick={() => setAiPreview(null)}
                  className="rounded-lg border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]"
                >
                  Dismiss
                </button>
              </div>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto pe-1">
              {aiPreview.segments.map((seg, idx) => (
                <div
                  key={`${seg.speakerLabel}-${idx}`}
                  className="space-y-1 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-mono text-[11px] text-cyan-700 dark:text-cyan-300">
                    <span>
                      #{idx + 1} · {seg.speakerLabel}
                    </span>
                    <span>~{seg.estimatedSec}s</span>
                  </div>
                  <p className="whitespace-pre-wrap text-[var(--cf-text-primary)]">
                    {seg.narrationText}
                  </p>
                  {(seg.audioNotes || seg.musicNotes || seg.sfxNotes) && (
                    <div className="pt-1 text-[11px] text-[var(--cf-text-muted)]">
                      {[
                        seg.audioNotes ? `Audio: ${seg.audioNotes}` : '',
                        seg.musicNotes ? `Music: ${seg.musicNotes}` : '',
                        seg.sfxNotes ? `SFX: ${seg.sfxNotes}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-200/80">
              {aiPreview.disclaimer}
            </p>
          </div>
        )}
      </section>

      {/* Main Split Workspace: Segments + Recording Prep */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Narration Segments */}
        <div className="space-y-3 lg:col-span-8">
          {segments.length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-8 text-center">
              <p className="text-sm font-medium text-[var(--cf-text-primary)]">
                No voiceover segments planned yet
              </p>
              <p className="mx-auto max-w-md text-xs text-[var(--cf-text-muted)]">
                Sync narration directly from your Storyboard scenes or add a custom speaker segment manually.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSyncFromScenes}
                  className="rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--cf-primary-hover)]"
                >
                  Sync from Scenes
                </button>
                <button
                  type="button"
                  onClick={handleAddSegment}
                  className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-4 py-2 text-xs font-semibold text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]"
                >
                  Add Blank Segment
                </button>
              </div>
            </div>
          ) : (
            segments.map((seg, idx) => {
              const linkedScene = project.scenes.find((s) => s.id === seg.sceneId);
              const isSelected = activeSegment?.id === seg.id;
              return (
                <article
                  key={seg.id}
                  onClick={() => setSelectedSegmentId(seg.id)}
                  className={`space-y-3 rounded-2xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)]/40'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300">
                        VO #{seg.order}
                      </span>
                      <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
                        ~{seg.estimatedSec}s
                      </span>
                      {linkedScene && (
                        <span className="rounded-md border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-0.5 text-[10px] text-[var(--cf-text-secondary)]">
                          Scene {linkedScene.order}: {linkedScene.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <select
                        aria-label={`Segment ${seg.order} recording status`}
                        value={seg.status}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, {
                            status: e.target.value as VoiceoverSegmentStatus,
                          })
                        }
                        className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-1 text-[11px] text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      >
                        {SEGMENT_STATUSES.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSegment(idx, 'up')}
                        aria-label="Move segment up"
                        className="rounded-lg p-1.5 text-[var(--cf-text-muted)] transition hover:text-[var(--cf-text-primary)] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === segments.length - 1}
                        onClick={() => handleMoveSegment(idx, 'down')}
                        aria-label="Move segment down"
                        className="rounded-lg p-1.5 text-[var(--cf-text-muted)] transition hover:text-[var(--cf-text-primary)] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicateSegment(seg)}
                        aria-label="Duplicate segment"
                        className="rounded-lg p-1.5 text-[var(--cf-text-muted)] transition hover:text-[var(--cf-text-primary)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {confirmDeleteId === seg.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteSegment(seg.id)}
                            className="rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-rose-500"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-[var(--cf-border-subtle)] px-1.5 py-0.5 text-[10px] text-[var(--cf-text-secondary)]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(seg.id)}
                          aria-label="Delete segment"
                          className="rounded-lg p-1.5 text-[var(--cf-text-muted)] transition hover:text-rose-600 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor={`vo-speaker-${seg.id}`}
                        className="mb-1 block text-[11px] text-[var(--cf-text-muted)]"
                      >
                        Speaker Label
                      </label>
                      <input
                        id={`vo-speaker-${seg.id}`}
                        type="text"
                        value={seg.speakerLabel}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, { speakerLabel: e.target.value })
                        }
                        className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`vo-scene-${seg.id}`}
                        className="mb-1 block text-[11px] text-[var(--cf-text-muted)]"
                      >
                        Linked Scene
                      </label>
                      <select
                        id={`vo-scene-${seg.id}`}
                        value={seg.sceneId || ''}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, { sceneId: e.target.value || null })
                        }
                        className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      >
                        <option value="">Unlinked</option>
                        {project.scenes.map((sc) => (
                          <option key={sc.id} value={sc.id}>
                            Scene {sc.order}: {sc.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor={`vo-sec-${seg.id}`}
                        className="mb-1 block text-[11px] text-[var(--cf-text-muted)]"
                      >
                        Est. Duration (sec)
                      </label>
                      <input
                        id={`vo-sec-${seg.id}`}
                        type="number"
                        min={1}
                        max={600}
                        value={seg.estimatedSec}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, {
                            estimatedSec: Math.max(1, Number(e.target.value) || 5),
                          })
                        }
                        className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 font-mono text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`vo-text-${seg.id}`}
                      className="mb-1 block text-[11px] text-[var(--cf-text-muted)]"
                    >
                      Spoken Narration Text
                    </label>
                    <textarea
                      id={`vo-text-${seg.id}`}
                      rows={3}
                      value={seg.narrationText}
                      onChange={(e) =>
                        handleUpdateSegment(seg.id, { narrationText: e.target.value })
                      }
                      placeholder="Write the exact words to be spoken aloud..."
                      className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label
                        htmlFor={`vo-audio-${seg.id}`}
                        className="mb-1 flex items-center gap-1 text-[11px] text-[var(--cf-text-muted)]"
                      >
                        <Volume2 className="h-3 w-3 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                        <span>Vocal / Delivery Notes</span>
                      </label>
                      <input
                        id={`vo-audio-${seg.id}`}
                        type="text"
                        value={seg.audioNotes}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, { audioNotes: e.target.value })
                        }
                        placeholder="Tone, pause beats, emphasis..."
                        className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`vo-music-${seg.id}`}
                        className="mb-1 flex items-center gap-1 text-[11px] text-[var(--cf-text-muted)]"
                      >
                        <Music className="h-3 w-3 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                        <span>Music Cue</span>
                      </label>
                      <input
                        id={`vo-music-${seg.id}`}
                        type="text"
                        value={seg.musicNotes}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, { musicNotes: e.target.value })
                        }
                        placeholder="e.g., Lo-fi pulse -18dB"
                        className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`vo-sfx-${seg.id}`}
                        className="mb-1 block text-[11px] text-[var(--cf-text-muted)]"
                      >
                        SFX Cue
                      </label>
                      <input
                        id={`vo-sfx-${seg.id}`}
                        type="text"
                        value={seg.sfxNotes}
                        onChange={(e) =>
                          handleUpdateSegment(seg.id, { sfxNotes: e.target.value })
                        }
                        placeholder="e.g., Subtle whoosh on reveal"
                        className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                      />
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Right 4 cols: Recording Checklist & Audio Prep */}
        <aside className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[var(--cf-border-subtle)] pb-3">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>Recording Prep Checklist</span>
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)]">
                {stats.checkDone} of {project.recordingChecklist.length} completed
              </p>
            </div>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-[var(--cf-bg-inset)]">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 transition-all"
              style={{
                width: `${
                  project.recordingChecklist.length > 0
                    ? Math.round((stats.checkDone / project.recordingChecklist.length) * 100)
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="space-y-2">
            {project.recordingChecklist.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5"
              >
                <label className="flex flex-1 cursor-pointer items-start gap-2.5 text-xs">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={() => handleToggleChecklistItem(item.id)}
                    className="mt-0.5 rounded border-[var(--cf-border-strong)] accent-[var(--cf-primary)]"
                  />
                  <span
                    className={
                      item.completed
                        ? 'text-[var(--cf-text-muted)] line-through'
                        : 'text-[var(--cf-text-primary)]'
                    }
                  >
                    {item.text}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => handleDeleteChecklistItem(item.id)}
                  aria-label="Remove recording check item"
                  className="p-1 text-[var(--cf-text-muted)] transition hover:text-rose-600 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddChecklistItem}
            className="flex items-center gap-2 border-t border-[var(--cf-border-subtle)] pt-2"
          >
            <input
              type="text"
              value={newCheckText}
              onChange={(e) => setNewCheckText(e.target.value)}
              placeholder="Add recording check..."
              className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--cf-text-primary)] transition hover:bg-[var(--cf-bg-hover)]"
            >
              Add
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
};
