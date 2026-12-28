import React, { useEffect, useState } from 'react';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  ContentFormat,
  ContentLanguage,
  ContentPlatform,
  IdeaCollection,
  IdeaItem,
  IdeaStatus,
  Project,
} from '../../types/creatorflow';
import { getTodayIsoDate, parseTagsInput } from '../../utils/projectMetrics';
import { normalizeIdeaItem } from '../../utils/ideaLabUtils';

interface IdeaManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialIdea?: IdeaItem | null;
  projects: Project[];
  collections: IdeaCollection[];
  defaultCollectionId?: string | null;
  defaultProjectId?: string | null;
  onSave: (idea: IdeaItem, isNew: boolean) => void;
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

const FORMATS: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

const STATUSES: Array<{ value: IdeaStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'developing', label: 'Developing' },
  { value: 'researched', label: 'Researched' },
  { value: 'ready', label: 'Ready' },
  { value: 'converted', label: 'Converted' },
  { value: 'archived', label: 'Archived' },
];

const LABEL_CLASS =
  'block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5';

export const IdeaManualModal: React.FC<IdeaManualModalProps> = ({
  isOpen,
  onClose,
  initialIdea,
  projects,
  collections,
  defaultCollectionId,
  defaultProjectId,
  onSave,
}) => {
  const isEditing = Boolean(initialIdea);
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [coreConcept, setCoreConcept] = useState('');
  const [description, setDescription] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [goal, setGoal] = useState('');
  const [platform, setPlatform] = useState<ContentPlatform>('YouTube');
  const [contentFormat, setContentFormat] = useState<ContentFormat>('Long-form Video');
  const [language, setLanguage] = useState<ContentLanguage>('English');
  const [tone, setTone] = useState('');
  const [hook, setHook] = useState('');
  const [cta, setCta] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [status, setStatus] = useState<IdeaStatus>('draft');
  const [collectionId, setCollectionId] = useState<string>('');
  const [linkedProjectId, setLinkedProjectId] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialIdea) {
      const norm = normalizeIdeaItem(initialIdea);
      setTitle(norm.title);
      setTopic(norm.topic);
      setCoreConcept(norm.coreConcept || '');
      setDescription(norm.description || '');
      setTargetAudience(norm.targetAudience);
      setGoal(norm.goal);
      setPlatform(norm.platform);
      setContentFormat(norm.contentFormat);
      setLanguage(norm.language);
      setTone(norm.tone || '');
      setHook(norm.hook);
      setCta(norm.cta || '');
      setTagsText((norm.tags || []).join(', '));
      setStatus(norm.status || 'draft');
      setCollectionId(norm.collectionId || '');
      setLinkedProjectId(norm.linkedProjectId || norm.convertedProjectId || '');
    } else {
      setTitle('');
      setTopic('');
      setCoreConcept('');
      setDescription('');
      setTargetAudience('');
      setGoal('');
      setPlatform('YouTube');
      setContentFormat('Long-form Video');
      setLanguage('English');
      setTone('');
      setHook('');
      setCta('');
      setTagsText('');
      setStatus('draft');
      setCollectionId(defaultCollectionId || '');
      setLinkedProjectId(defaultProjectId || '');
    }
  }, [isOpen, initialIdea, defaultCollectionId, defaultProjectId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const today = getTodayIsoDate();

    const base: IdeaItem = initialIdea
      ? {
          ...normalizeIdeaItem(initialIdea),
          title: cleanTitle,
          topic: topic.trim() || 'General',
          coreConcept: coreConcept.trim(),
          description: description.trim(),
          targetAudience: targetAudience.trim(),
          goal: goal.trim(),
          platform,
          contentFormat,
          language,
          tone: tone.trim(),
          hook: hook.trim(),
          cta: cta.trim(),
          tags: parseTagsInput(tagsText),
          status,
          collectionId: collectionId || null,
          linkedProjectId: linkedProjectId || null,
          updatedAt: today,
        }
      : normalizeIdeaItem({
          id: `idea-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          topic: topic.trim() || 'General',
          coreConcept: coreConcept.trim(),
          description: description.trim(),
          targetAudience: targetAudience.trim() || 'Target audience',
          goal: goal.trim() || 'Deliver practical audience value',
          platform,
          contentFormat,
          language,
          tone: tone.trim(),
          hook: hook.trim(),
          cta: cta.trim(),
          suggestedOutline: [],
          tags: parseTagsInput(tagsText),
          status,
          collectionId: collectionId || null,
          linkedProjectId: linkedProjectId || null,
          isSaved: true,
          isSampleData: false,
          createdAt: today,
          updatedAt: today,
        });

    onSave(base, !isEditing);
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Idea' : 'Create New Idea'}
      subtitle="Capture a concept manually and organize it with tags, collections, and project context."
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label htmlFor="manual-idea-title" className={LABEL_CLASS}>
              Idea Title <span className="text-[var(--cf-danger-text)]">*</span>
            </label>
            <input
              id="manual-idea-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., How to structure a 10-minute technical teardown"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-topic" className={LABEL_CLASS}>
              Topic / Niche
            </label>
            <input
              id="manual-idea-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Video Editing, Creator Systems"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-audience" className={LABEL_CLASS}>
              Target Audience
            </label>
            <input
              id="manual-idea-audience"
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., Solo YouTubers & educators"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-platform" className={LABEL_CLASS}>
              Platform
            </label>
            <select
              id="manual-idea-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="manual-idea-format" className={LABEL_CLASS}>
              Content Format
            </label>
            <select
              id="manual-idea-format"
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
            <label htmlFor="manual-idea-language" className={LABEL_CLASS}>
              Language
            </label>
            <select
              id="manual-idea-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="English">English</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>

          <div>
            <label htmlFor="manual-idea-status" className={LABEL_CLASS}>
              Status
            </label>
            <select
              id="manual-idea-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as IdeaStatus)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="manual-idea-collection" className={LABEL_CLASS}>
              Collection
            </label>
            <select
              id="manual-idea-collection"
              value={collectionId}
              onChange={(e) => setCollectionId(e.target.value)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="">Unassigned</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="manual-idea-project" className={LABEL_CLASS}>
              Linked Project
            </label>
            <select
              id="manual-idea-project"
              value={linkedProjectId}
              onChange={(e) => setLinkedProjectId(e.target.value)}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="">No project linked</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="manual-idea-concept" className={LABEL_CLASS}>
              Core Concept &amp; Angle
            </label>
            <textarea
              id="manual-idea-concept"
              rows={2}
              value={coreConcept}
              onChange={(e) => setCoreConcept(e.target.value)}
              placeholder="What is the central insight or thesis?"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="manual-idea-hook" className={LABEL_CLASS}>
              Opening Hook
            </label>
            <textarea
              id="manual-idea-hook"
              rows={2}
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              placeholder="First 3–5 seconds opening line..."
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-goal" className={LABEL_CLASS}>
              Objective / Value Offered
            </label>
            <input
              id="manual-idea-goal"
              type="text"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g., Help viewers cut editing time in half"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-cta" className={LABEL_CLASS}>
              Call to Action (CTA)
            </label>
            <input
              id="manual-idea-cta"
              type="text"
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              placeholder="e.g., Comment your workflow bottleneck below"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-tone" className={LABEL_CLASS}>
              Tone
            </label>
            <input
              id="manual-idea-tone"
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="e.g., Practical, editorial, energetic"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div>
            <label htmlFor="manual-idea-tags" className={LABEL_CLASS}>
              Tags (comma-separated)
            </label>
            <input
              id="manual-idea-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="youtube, workflow, scripting"
              className={STUDIO_TOKENS.inputField}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--cf-border-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className={STUDIO_TOKENS.btnSecondary}
          >
            Cancel
          </button>
          <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
            {isEditing ? 'Save Changes' : 'Create Idea'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
};
