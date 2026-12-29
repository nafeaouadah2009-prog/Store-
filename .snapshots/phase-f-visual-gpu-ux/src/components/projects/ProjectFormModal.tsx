import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Tag, X } from 'lucide-react';
import {
  AspectRatioOption,
  ContentFormat,
  ContentLanguage,
  ContentPlatform,
  MediaAsset,
  Project,
  ProjectStatus,
  ProjectType,
} from '../../types/creatorflow';
import { ModalDialog } from '../ui/ModalDialog';
import { Alert } from '../ui/FeedbackPrimitives';
import { ICON_STROKE_WIDTH, STUDIO_TOKENS } from '../../styles/designTokens';
import { normalizeTags } from '../../utils/projectMetrics';

export interface ProjectFormValues {
  title: string;
  description: string;
  projectType: ProjectType;
  targetAudience: string;
  objective: string;
  primaryPlatform: ContentPlatform;
  contentFormat: ContentFormat;
  language: ContentLanguage;
  aspectRatio: AspectRatioOption;
  status: ProjectStatus;
  targetDate: string;
  tags: string[];
  thumbnailGradient: string;
  coverAssetId?: string;
}

interface ProjectFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialProject?: Project | null;
  imageAssets: MediaAsset[];
  defaultPlatform?: ContentPlatform;
  defaultAspectRatio?: AspectRatioOption;
  defaultLanguage?: ContentLanguage;
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => void;
}

const PROJECT_TYPES: ProjectType[] = [
  'Shorts / Reels',
  'Explainer',
  'Faceless',
  'Long-form',
  'Promotional',
  'Social Post',
];

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

const FORMATS: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

const STATUSES: ProjectStatus[] = [
  'Draft',
  'In Progress',
  'Ready to Publish',
  'Published',
];

export const COVER_GRADIENT_PRESETS: { id: string; label: string; value: string }[] = [
  {
    id: 'violet-cyan',
    label: 'Studio Indigo',
    value: 'from-violet-600/40 via-indigo-900/50 to-cyan-600/30',
  },
  {
    id: 'cyan-slate',
    label: 'Arctic Slate',
    value: 'from-cyan-600/40 via-slate-900/60 to-violet-600/30',
  },
  {
    id: 'indigo-purple',
    label: 'Midnight Indigo',
    value: 'from-indigo-600/40 via-purple-900/50 to-cyan-500/30',
  },
  {
    id: 'emerald-teal',
    label: 'Editorial Emerald',
    value: 'from-emerald-600/35 via-slate-900/60 to-cyan-600/30',
  },
  {
    id: 'amber-rose',
    label: 'Warm Copper',
    value: 'from-amber-600/30 via-slate-900/65 to-rose-600/30',
  },
];

export const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  isOpen,
  mode,
  initialProject,
  imageAssets,
  defaultPlatform = 'YouTube',
  defaultAspectRatio = '16:9',
  defaultLanguage = 'English',
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('Long-form');
  const [targetAudience, setTargetAudience] = useState('');
  const [objective, setObjective] = useState('');
  const [primaryPlatform, setPrimaryPlatform] =
    useState<ContentPlatform>(defaultPlatform);
  const [contentFormat, setContentFormat] =
    useState<ContentFormat>('Long-form Video');
  const [language, setLanguage] = useState<ContentLanguage>(defaultLanguage);
  const [aspectRatio, setAspectRatio] =
    useState<AspectRatioOption>(defaultAspectRatio);
  const [status, setStatus] = useState<ProjectStatus>('Draft');
  const [targetDate, setTargetDate] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [thumbnailGradient, setThumbnailGradient] = useState(
    COVER_GRADIENT_PRESETS[0].value
  );
  const [coverAssetId, setCoverAssetId] = useState<string>('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (mode === 'edit' && initialProject) {
      setTitle(initialProject.title);
      setDescription(initialProject.description);
      setProjectType(initialProject.projectType);
      setTargetAudience(initialProject.targetAudience);
      setObjective(initialProject.objective);
      setPrimaryPlatform(initialProject.primaryPlatform);
      setContentFormat(initialProject.contentFormat);
      setLanguage(initialProject.language);
      setAspectRatio(initialProject.aspectRatio);
      setStatus(initialProject.status);
      setTargetDate(initialProject.targetDate || '');
      setTags(normalizeTags(initialProject.tags));
      setTagDraft('');
      setThumbnailGradient(
        initialProject.thumbnailGradient || COVER_GRADIENT_PRESETS[0].value
      );
      setCoverAssetId(initialProject.coverAssetId || '');
      setFormError('');
    } else {
      setTitle('');
      setDescription('');
      setProjectType('Long-form');
      setTargetAudience('');
      setObjective('');
      setPrimaryPlatform(defaultPlatform);
      setContentFormat('Long-form Video');
      setLanguage(defaultLanguage);
      setAspectRatio(defaultAspectRatio);
      setStatus('Draft');
      setTargetDate('');
      setTags([]);
      setTagDraft('');
      setThumbnailGradient(COVER_GRADIENT_PRESETS[0].value);
      setCoverAssetId('');
      setFormError('');
    }
  }, [
    isOpen,
    mode,
    initialProject,
    defaultPlatform,
    defaultAspectRatio,
    defaultLanguage,
  ]);

  const addTagsFromDraft = (raw: string) => {
    const incoming = raw
      .split(/[,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    setTags((prev) => normalizeTags([...prev, ...incoming]).slice(0, 10));
    setTagDraft('');
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTagsFromDraft(tagDraft);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Project title is required.');
      return;
    }

    const finalTags = tagDraft.trim()
      ? normalizeTags([...tags, ...tagDraft.split(/[,;]+/)]).slice(0, 10)
      : tags;

    onSubmit({
      title: cleanTitle,
      description:
        description.trim() ||
        'Multi-stage content project managed in CreatorFlow.',
      projectType,
      targetAudience: targetAudience.trim() || 'Creator target audience',
      objective: objective.trim() || 'Audience growth and engagement',
      primaryPlatform,
      contentFormat,
      language,
      aspectRatio,
      status,
      targetDate: targetDate.trim(),
      tags: finalTags,
      thumbnailGradient,
      coverAssetId: coverAssetId || undefined,
    });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      size="lg"
      title={mode === 'edit' ? 'Edit Project Details' : 'Create New Project'}
      subtitle={
        mode === 'edit'
          ? 'Update metadata, target platform, tags, schedule deadline, and cover identity across connected studios.'
          : 'Initialize a connected workspace across Idea Lab, Planner, Script Studio, Video Studio, Design Studio, and Publish Center.'
      }
      onClose={onClose}
    >
      <form onSubmit={handleFormSubmit} data-cf-ui="true" className="space-y-4">
        {formError && <Alert tone="danger" description={formError} />}

        <div>
          <label htmlFor="proj-form-title" className={STUDIO_TOKENS.labelField}>
            Project Title <span className="text-[var(--cf-danger-text)]">*</span>
          </label>
          <input
            id="proj-form-title"
            type="text"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="e.g., 60-Second Studio Audio Engineering Guide"
            className={STUDIO_TOKENS.inputField}
          />
        </div>

        <div>
          <label htmlFor="proj-form-desc" className={STUDIO_TOKENS.labelField}>
            Description
          </label>
          <textarea
            id="proj-form-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Summarize the angle, key thesis, and audience value..."
            className={STUDIO_TOKENS.inputField}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="proj-form-type" className={STUDIO_TOKENS.labelField}>
              Project Type
            </label>
            <select
              id="proj-form-type"
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as ProjectType)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              {PROJECT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="proj-form-format"
              className={STUDIO_TOKENS.labelField}
            >
              Content Format
            </label>
            <select
              id="proj-form-format"
              value={contentFormat}
              onChange={(e) => setContentFormat(e.target.value as ContentFormat)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="proj-form-platform"
              className={STUDIO_TOKENS.labelField}
            >
              Target Platform
            </label>
            <select
              id="proj-form-platform"
              value={primaryPlatform}
              onChange={(e) =>
                setPrimaryPlatform(e.target.value as ContentPlatform)
              }
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label
              htmlFor="proj-form-ratio"
              className={STUDIO_TOKENS.labelField}
            >
              Aspect Ratio
            </label>
            <select
              id="proj-form-ratio"
              value={aspectRatio}
              onChange={(e) =>
                setAspectRatio(e.target.value as AspectRatioOption)
              }
              className={`w-full ${STUDIO_TOKENS.selectField} font-mono`}
            >
              <option value="9:16">9:16 (Vertical)</option>
              <option value="16:9">16:9 (Widescreen)</option>
              <option value="1:1">1:1 (Square)</option>
              <option value="4:5">4:5 (Portrait)</option>
            </select>
          </div>

          <div>
            <label htmlFor="proj-form-lang" className={STUDIO_TOKENS.labelField}>
              Language
            </label>
            <select
              id="proj-form-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="English">English</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="proj-form-status"
              className={STUDIO_TOKENS.labelField}
            >
              Project Status
            </label>
            <select
              id="proj-form-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="proj-form-date" className={STUDIO_TOKENS.labelField}>
              Deadline (Optional)
            </label>
            <input
              id="proj-form-date"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={`${STUDIO_TOKENS.inputField} font-mono text-xs`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="proj-form-audience"
              className={STUDIO_TOKENS.labelField}
            >
              Target Audience
            </label>
            <input
              id="proj-form-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., Independent creators & media founders"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label
              htmlFor="proj-form-objective"
              className={STUDIO_TOKENS.labelField}
            >
              Core Objective
            </label>
            <input
              id="proj-form-objective"
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="e.g., Drive newsletter signups & high retention"
              className={STUDIO_TOKENS.inputField}
            />
          </div>
        </div>

        {/* Tags Input */}
        <div>
          <label htmlFor="proj-form-tags" className={STUDIO_TOKENS.labelField}>
            Tags (Optional · press Enter or comma to add)
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1 min-w-0">
              <Tag
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              <input
                id="proj-form-tags"
                type="text"
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={handleTagKeyDown}
                placeholder="e.g., documentary, q4-launch, evergreen"
                className={`${STUDIO_TOKENS.inputField} ps-9`}
              />
            </div>
            <button
              type="button"
              onClick={() => addTagsFromDraft(tagDraft)}
              disabled={!tagDraft.trim()}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
          {tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-2.5 py-1 text-xs font-mono text-[var(--cf-text-secondary)]"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                    className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer transition-colors"
                  >
                    <X className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Visual Identity: Cover Tone + Optional Linked Image Asset */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <span className={STUDIO_TOKENS.labelField}>
              Cover Visual Accent
            </span>
            <div className="grid grid-cols-5 gap-2">
              {COVER_GRADIENT_PRESETS.map((preset) => {
                const selected = thumbnailGradient === preset.value;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setThumbnailGradient(preset.value)}
                    title={preset.label}
                    aria-label={`Select ${preset.label} cover gradient`}
                    aria-pressed={selected}
                    className={`h-10 rounded-[var(--cf-radius-md)] bg-gradient-to-r ${preset.value} bg-slate-900 border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                      selected
                        ? 'border-[var(--cf-primary)] ring-2 ring-[var(--cf-primary)]/30'
                        : 'border-[var(--cf-border-default)] hover:border-[var(--cf-border-strong)]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="proj-form-cover-asset"
              className={STUDIO_TOKENS.labelField}
            >
              Cover Media Asset (Optional)
            </label>
            <div className="relative">
              <ImageIcon
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--cf-text-muted)]"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              <select
                id="proj-form-cover-asset"
                value={coverAssetId}
                onChange={(e) => setCoverAssetId(e.target.value)}
                className={`w-full ${STUDIO_TOKENS.selectField} ps-9`}
              >
                <option value="">Use subtle accent strip only</option>
                {imageAssets.map((asset) => (
                  <option key={asset.id} value={asset.id}>
                    {asset.name} ({asset.formatLabel || 'Image'})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-[var(--cf-border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className={STUDIO_TOKENS.btnSecondary}
          >
            Cancel
          </button>
          <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
            {mode === 'edit' ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};
