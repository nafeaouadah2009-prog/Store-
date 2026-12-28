import React, { useState } from 'react';
import { BookmarkPlus, Info, Link2, Plus, X } from 'lucide-react';
import type {
  AspectRatioOption,
  ContentLanguage,
  ContentPlatform,
  IdeaItem,
  PlannerItem,
  Project,
  StudioScript,
  VideoFormatType,
  VideoFrameRatePreference,
  VideoProductionMethod,
  VideoProductionProject,
  VideoProjectStatus,
  VideoResolutionPreference,
} from '../../types/creatorflow';
import {
  VIDEO_FORMAT_TYPES,
  VIDEO_FRAME_RATES,
  VIDEO_PRODUCTION_METHODS,
  VIDEO_PROJECT_STATUSES,
  VIDEO_RESOLUTIONS,
  VIDEO_SETUP_HONEST_NOTE,
} from '../../utils/videoStudioUtils';

interface VideoProjectSetupPanelProps {
  project: VideoProductionProject;
  studioProjects: Project[];
  ideas: IdeaItem[];
  scripts: StudioScript[];
  plannerItems: PlannerItem[];
  onChange: (patch: Partial<VideoProductionProject>) => void;
  onSaveAsTemplate: () => void;
  onOpenScriptModal: () => void;
}

const PLATFORMS: ContentPlatform[] = ['YouTube', 'TikTok', 'Instagram', 'X / Twitter', 'LinkedIn', 'Podcast'];
const ASPECT_RATIOS: AspectRatioOption[] = ['16:9', '9:16', '1:1', '4:5'];
const LANGUAGES: ContentLanguage[] = ['English', 'Arabic'];

export const VideoProjectSetupPanel: React.FC<VideoProjectSetupPanelProps> = ({
  project,
  studioProjects,
  ideas,
  scripts,
  plannerItems,
  onChange,
  onSaveAsTemplate,
  onOpenScriptModal,
}) => {
  const [tagInput, setTagInput] = useState('');

  const addTag = () => {
    const clean = tagInput.trim().replace(/^#/, '');
    if (!clean) return;
    if (!project.tags.includes(clean)) {
      onChange({ tags: [...project.tags, clean] });
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    onChange({ tags: project.tags.filter((t) => t !== tag) });
  };

  return (
    <div className="space-y-5">
      {/* Honest Metadata Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-xs text-cyan-800 dark:text-cyan-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-300" />
        <p>{VIDEO_SETUP_HONEST_NOTE}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Core Identity & Creative Direction */}
        <div className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 xl:col-span-2 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">Project Identity &amp; Creative Brief</h3>
            <button
              type="button"
              onClick={onSaveAsTemplate}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-secondary)] hover:border-[var(--cf-primary)]/45 hover:text-[var(--cf-primary)] transition"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save as Custom Template
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Video Title</span>
              <input
                type="text"
                value={project.title}
                onChange={(e) => onChange({ title: e.target.value })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-sm text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Description / Premise</span>
              <textarea
                rows={3}
                value={project.description}
                onChange={(e) => onChange({ description: e.target.value })}
                placeholder="What is this video about and why should viewers watch to the end?"
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Video Format (13 Types)</span>
              <select
                value={project.videoType}
                onChange={(e) => onChange({ videoType: e.target.value as VideoFormatType })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {VIDEO_FORMAT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Production Status</span>
              <select
                value={project.status}
                onChange={(e) => onChange({ status: e.target.value as VideoProjectStatus })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {VIDEO_PROJECT_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Target Platform</span>
              <select
                value={project.platform}
                onChange={(e) => onChange({ platform: e.target.value as ContentPlatform })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Language</span>
              <select
                value={project.language}
                onChange={(e) => onChange({ language: e.target.value as ContentLanguage })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Target Audience</span>
              <input
                type="text"
                value={project.targetAudience}
                onChange={(e) => onChange({ targetAudience: e.target.value })}
                placeholder="e.g., Solo YouTube educators, B2B founders..."
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Tone / Voice</span>
              <input
                type="text"
                value={project.tone}
                onChange={(e) => onChange({ tone: e.target.value })}
                placeholder="e.g., Direct, encouraging, analytical..."
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Objective</span>
              <input
                type="text"
                value={project.objective}
                onChange={(e) => onChange({ objective: e.target.value })}
                placeholder="e.g., Teach a 3-step workflow & drive template saves"
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Content Category</span>
              <input
                type="text"
                value={project.contentCategory}
                onChange={(e) => onChange({ contentCategory: e.target.value })}
                placeholder="e.g., Creator Systems, Tech Review..."
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Visual Style</span>
              <input
                type="text"
                value={project.visualStyle}
                onChange={(e) => onChange({ visualStyle: e.target.value })}
                placeholder="e.g., Moody studio A-roll + minimal cyan UI callouts"
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Editing Style</span>
              <input
                type="text"
                value={project.editingStyle}
                onChange={(e) => onChange({ editingStyle: e.target.value })}
                placeholder="e.g., Fast J-cuts, chapter cards, burnt-in captions"
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Editing Notes &amp; Post-Production Direction</span>
              <textarea
                rows={3}
                value={project.editingNotes}
                onChange={(e) => onChange({ editingNotes: e.target.value })}
                placeholder="Color grade notes, caption font, music ducking levels, end-screen safe area..."
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>

            {/* Tags */}
            <div className="space-y-2 sm:col-span-2">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Production Tags</span>
              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] px-2 py-1 text-xs text-[var(--cf-text-secondary)]"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove tag ${tag}`}
                      className="text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Add tag and press Enter..."
                  className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addTag}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] px-3 py-1.5 text-xs font-medium text-[var(--cf-text-primary)] transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Technical Specs & Cross-Workspace Links */}
        <div className="space-y-5">
          <div className="space-y-3.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">Technical &amp; Delivery Specs</h3>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Aspect Ratio</span>
              <select
                value={project.aspectRatio}
                onChange={(e) => onChange({ aspectRatio: e.target.value as AspectRatioOption })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {ASPECT_RATIOS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Resolution Preference</span>
              <select
                value={project.resolutionPreference}
                onChange={(e) =>
                  onChange({ resolutionPreference: e.target.value as VideoResolutionPreference })
                }
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {VIDEO_RESOLUTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Frame Rate Preference</span>
              <select
                value={project.frameRatePreference}
                onChange={(e) =>
                  onChange({ frameRatePreference: e.target.value as VideoFrameRatePreference })
                }
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {VIDEO_FRAME_RATES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Production Method</span>
              <select
                value={project.productionMethod}
                onChange={(e) =>
                  onChange({ productionMethod: e.target.value as VideoProductionMethod })
                }
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {VIDEO_PRODUCTION_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Target Duration (seconds)</span>
              <input
                type="number"
                min={5}
                max={7200}
                value={project.estimatedDurationSec}
                onChange={(e) =>
                  onChange({
                    estimatedDurationSec: Math.max(5, Math.min(7200, Number(e.target.value) || 60)),
                  })
                }
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </label>
          </div>

          <div className="space-y-3.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Link2 className="h-4 w-4 text-[var(--cf-primary)]" />
              <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">CreatorFlow Connections</h3>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Linked Studio Project</span>
              <select
                value={project.projectId || ''}
                onChange={(e) => onChange({ projectId: e.target.value || null })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="">Standalone Video Project</option>
                {studioProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} ({p.primaryPlatform})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Linked Script Studio Document</span>
              <div className="flex gap-2">
                <select
                  value={project.scriptId || ''}
                  onChange={(e) => onChange({ scriptId: e.target.value || null })}
                  className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                >
                  <option value="">No linked script</option>
                  {scripts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.sections.length} sections)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onOpenScriptModal}
                  className="shrink-0 rounded-xl border border-[var(--cf-primary)]/35 bg-[var(--cf-primary-soft)] px-2.5 py-2 text-xs font-semibold text-[var(--cf-primary)] hover:opacity-90 transition"
                >
                  Import
                </button>
              </div>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Linked Idea Lab Concept</span>
              <select
                value={project.ideaId || ''}
                onChange={(e) => onChange({ ideaId: e.target.value || null })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="">No linked idea</option>
                {ideas.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--cf-text-secondary)]">Linked Content Planner Slot</span>
              <select
                value={project.plannerItemId || ''}
                onChange={(e) => onChange({ plannerItemId: e.target.value || null })}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="">No linked planner slot</option>
                {plannerItems.map((pi) => (
                  <option key={pi.id} value={pi.id}>
                    {pi.plannedDate} · {pi.title}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
