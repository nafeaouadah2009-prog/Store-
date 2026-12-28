import React, { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckSquare,
  Link2,
  Plus,
  SlidersHorizontal,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  ContentFormat,
  IdeaItem,
  MediaAsset,
  PlannerCampaign,
  PlannerChecklistItem,
  PlannerItem,
  PlannerPlatformId,
  PlannerPriority,
  PlannerWorkflowStatus,
  Project,
} from '../../types/creatorflow';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import {
  COMMON_TIMEZONES,
  computeWeekLabelForDate,
  CONTENT_FORMAT_LIST,
  DEFAULT_SCHEDULING_PREFERENCES,
  mapPlannerStatusToProjectStatus,
  mapPlatformIdToBaseContentPlatform,
  normalizePlannerItem,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
  resolvePlannerPlatformId,
} from '../../utils/plannerUtils';
import { getTodayIsoDate } from '../../utils/projectMetrics';

interface PlannerItemModalProps {
  isOpen: boolean;
  editingItem: PlannerItem | null;
  defaultDate?: string;
  defaultTimezone?: string;
  defaultCampaignId?: string | null;
  projects: Project[];
  ideas: IdeaItem[];
  mediaAssets: MediaAsset[];
  campaigns: PlannerCampaign[];
  activeProject: Project;
  onClose: () => void;
  onSave: (item: PlannerItem, isNew: boolean) => void;
}

type ModalTab = 'core' | 'strategy' | 'platform';

const WORKFLOW_STATUS_OPTIONS: Array<{ value: PlannerWorkflowStatus; label: string }> = [
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'ready', label: 'Ready to Publish' },
  { value: 'published', label: 'Published (Manual)' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PRIORITY_OPTIONS: Array<{ value: PlannerPriority; label: string }> = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const PlannerItemModal: React.FC<PlannerItemModalProps> = ({
  isOpen,
  editingItem,
  defaultDate,
  defaultTimezone,
  defaultCampaignId,
  projects,
  ideas,
  mediaAssets,
  campaigns,
  activeProject,
  onClose,
  onSave,
}) => {
  const [tab, setTab] = useState<ModalTab>('core');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [platformDetail, setPlatformDetail] = useState<PlannerPlatformId>('YouTube');
  const [customPlatformName, setCustomPlatformName] = useState('');
  const [contentFormat, setContentFormat] = useState<ContentFormat>('Long-form Video');
  const [category, setCategory] = useState('');
  const [plannedDate, setPlannedDate] = useState(defaultDate || getTodayIsoDate());
  const [plannedTime, setPlannedTime] = useState('14:00');
  const [timezone, setTimezone] = useState(
    defaultTimezone || DEFAULT_SCHEDULING_PREFERENCES.timezone
  );
  const [isConfirmedDate, setIsConfirmedDate] = useState(false);
  const [plannerStatus, setPlannerStatus] = useState<PlannerWorkflowStatus>('planned');
  const [priority, setPriority] = useState<PlannerPriority>('medium');
  const [targetAudience, setTargetAudience] = useState('');
  const [campaignId, setCampaignId] = useState<string>('');
  const [objective, setObjective] = useState('');
  const [cta, setCta] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [notes, setNotes] = useState('');
  const [projectId, setProjectId] = useState<string>('');
  const [ideaId, setIdeaId] = useState<string>('');
  const [scriptProjectId, setScriptProjectId] = useState<string>('');
  const [mediaAssetIds, setMediaAssetIds] = useState<string[]>([]);
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(90);
  const [checklist, setChecklist] = useState<PlannerChecklistItem[]>([]);
  const [newChecklistText, setNewChecklistText] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState(180);
  const [reminderNote, setReminderNote] = useState('');

  // Platform-specific planning fields
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [thumbnailConcept, setThumbnailConcept] = useState('');
  const [captionDraft, setCaptionDraft] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [firstComment, setFirstComment] = useState('');
  const [linkInBio, setLinkInBio] = useState('');
  const [episodeOrIssueNumber, setEpisodeOrIssueNumber] = useState('');
  const [targetDuration, setTargetDuration] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTab('core');
    if (editingItem) {
      const norm = normalizePlannerItem(editingItem);
      const pId = resolvePlannerPlatformId(norm);
      setTitle(norm.title);
      setDescription(norm.description || '');
      setPlatformDetail(pId);
      setCustomPlatformName(norm.customPlatformName || '');
      setContentFormat(norm.contentFormat);
      setCategory(norm.category || '');
      setPlannedDate(norm.plannedDate || getTodayIsoDate());
      setPlannedTime(norm.plannedTime || '14:00');
      setTimezone(norm.timezone || defaultTimezone || DEFAULT_SCHEDULING_PREFERENCES.timezone);
      setIsConfirmedDate(norm.isConfirmedDate);
      setPlannerStatus(norm.plannerStatus || 'planned');
      setPriority(norm.priority || 'medium');
      setTargetAudience(norm.targetAudience || '');
      setCampaignId(norm.campaignId || '');
      setObjective(norm.objective || '');
      setCta(norm.cta || '');
      setTagsText((norm.tags || []).join(', '));
      setNotes(norm.notes || '');
      setProjectId(norm.projectId || '');
      setIdeaId(norm.ideaId || '');
      setScriptProjectId(norm.scriptProjectId || norm.projectId || '');
      setMediaAssetIds(norm.mediaAssetIds || []);
      setEstimatedMinutes(norm.estimatedMinutes ?? 90);
      setChecklist(norm.checklist || []);
      setReminderEnabled(Boolean(norm.reminder?.enabled));
      setReminderLeadMinutes(norm.reminder?.leadMinutes ?? 180);
      setReminderNote(norm.reminder?.note || '');
      setAspectRatio(
        norm.platformFields?.aspectRatio || PLANNER_PLATFORM_CATALOG[pId].defaultAspectRatio
      );
      setThumbnailConcept(norm.platformFields?.thumbnailConcept || '');
      setCaptionDraft(norm.platformFields?.captionDraft || '');
      setHashtagsText((norm.platformFields?.hashtags || []).join(' '));
      setFirstComment(norm.platformFields?.firstComment || '');
      setLinkInBio(norm.platformFields?.linkInBio || '');
      setEpisodeOrIssueNumber(norm.platformFields?.episodeOrIssueNumber || '');
      setTargetDuration(norm.platformFields?.targetDuration || '');
    } else {
      const defaultPlatformId = resolvePlannerPlatformId({
        platform: activeProject.primaryPlatform,
      });
      const meta = PLANNER_PLATFORM_CATALOG[defaultPlatformId];
      setTitle('');
      setDescription('');
      setPlatformDetail(defaultPlatformId);
      setCustomPlatformName('');
      setContentFormat(activeProject.contentFormat || meta.defaultFormat);
      setCategory(activeProject.projectType || '');
      setPlannedDate(defaultDate || getTodayIsoDate());
      setPlannedTime('14:00');
      setTimezone(defaultTimezone || DEFAULT_SCHEDULING_PREFERENCES.timezone);
      setIsConfirmedDate(false);
      setPlannerStatus('planned');
      setPriority('medium');
      setTargetAudience(activeProject.targetAudience || '');
      setCampaignId(defaultCampaignId || '');
      setObjective(activeProject.objective || '');
      setCta('');
      setTagsText((activeProject.tags || []).join(', '));
      setNotes('');
      setProjectId(activeProject.id || '');
      setIdeaId('');
      setScriptProjectId(activeProject.id || '');
      setMediaAssetIds([]);
      setEstimatedMinutes(90);
      setChecklist([]);
      setReminderEnabled(false);
      setReminderLeadMinutes(180);
      setReminderNote('');
      setAspectRatio(meta.defaultAspectRatio);
      setThumbnailConcept('');
      setCaptionDraft('');
      setHashtagsText('');
      setFirstComment('');
      setLinkInBio('');
      setEpisodeOrIssueNumber('');
      setTargetDuration('');
    }
    setNewChecklistText('');
  }, [isOpen, editingItem, defaultDate, defaultTimezone, defaultCampaignId, activeProject]);

  const platformMeta = PLANNER_PLATFORM_CATALOG[platformDetail];

  const handlePlatformChange = (nextPlatform: PlannerPlatformId) => {
    setPlatformDetail(nextPlatform);
    const meta = PLANNER_PLATFORM_CATALOG[nextPlatform];
    if (!meta.recommendedFormats.includes(contentFormat)) {
      setContentFormat(meta.defaultFormat);
    }
    setAspectRatio(meta.defaultAspectRatio);
  };

  const handleAddChecklistItem = () => {
    const clean = newChecklistText.trim();
    if (!clean) return;
    setChecklist((prev) => [
      ...prev,
      { id: `chk-${Date.now()}-${prev.length}`, text: clean, completed: false },
    ]);
    setNewChecklistText('');
  };

  const handleToggleMedia = (id: string) => {
    setMediaAssetIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const today = getTodayIsoDate();
    const cleanTags = tagsText
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);
    const cleanHashtags = hashtagsText
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

    const assembled: PlannerItem = normalizePlannerItem({
      ...(editingItem || {
        id: `plan-${Date.now()}`,
        isSampleData: false,
        createdAt: today,
      }),
      title: cleanTitle,
      description: description.trim(),
      objective: objective.trim() || 'Scheduled creator content deliverable',
      platform: mapPlatformIdToBaseContentPlatform(platformDetail),
      platformDetail,
      customPlatformName:
        platformDetail === 'Custom' ? customPlatformName.trim() || 'Custom Channel' : undefined,
      contentFormat,
      category: category.trim(),
      plannedDate: plannedDate || today,
      plannedTime: plannedTime || '14:00',
      timezone,
      isConfirmedDate,
      status: mapPlannerStatusToProjectStatus(plannerStatus),
      plannerStatus,
      priority,
      targetAudience: targetAudience.trim(),
      campaignId: campaignId || null,
      cta: cta.trim(),
      tags: cleanTags,
      notes: notes.trim(),
      projectId: projectId || undefined,
      ideaId: ideaId || null,
      scriptProjectId: scriptProjectId || projectId || null,
      mediaAssetIds,
      estimatedMinutes: Math.max(5, Math.min(1200, Number(estimatedMinutes) || 60)),
      checklist,
      reminder: {
        enabled: reminderEnabled,
        leadMinutes: reminderLeadMinutes,
        note: reminderNote.trim() || undefined,
      },
      platformFields: {
        aspectRatio: aspectRatio.trim() || platformMeta.defaultAspectRatio,
        thumbnailConcept: thumbnailConcept.trim() || undefined,
        captionDraft: captionDraft.trim() || undefined,
        hashtags: cleanHashtags.length > 0 ? cleanHashtags : undefined,
        firstComment: firstComment.trim() || undefined,
        linkInBio: linkInBio.trim() || undefined,
        episodeOrIssueNumber: episodeOrIssueNumber.trim() || undefined,
        targetDuration: targetDuration.trim() || undefined,
      },
      weekLabel: computeWeekLabelForDate(plannedDate || today),
      updatedAt: today,
    });

    onSave(assembled, !editingItem);
    onClose();
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      title={editingItem ? 'Edit Content Schedule' : 'Schedule New Content'}
      subtitle="Plan platform deliverables, deadlines, campaign alignment, pipeline links, and pre-publish tasks."
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Tab Selector */}
        <div
          className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--cf-bg-inset)] p-1 border border-[var(--cf-border-subtle)]"
          role="tablist"
          aria-label="Schedule form sections"
        >
          {(
            [
              { id: 'core', label: '1. Schedule & Platform', icon: Calendar },
              { id: 'strategy', label: '2. Strategy & Pipeline Links', icon: Link2 },
              { id: 'platform', label: '3. Platform Specs & Checklist', icon: SlidersHorizontal },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-sm'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Core & Timing */}
        {tab === 'core' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="pl-title" className={STUDIO_TOKENS.labelField}>
                Content Title *
              </label>
              <input
                id="pl-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., How to Build a Sustainable Weekly Creator Engine"
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div>
              <label htmlFor="pl-desc" className={STUDIO_TOKENS.labelField}>
                Description & Premise
              </label>
              <textarea
                id="pl-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize the angle, key talking points, or deliverable scope..."
                className={STUDIO_TOKENS.inputField}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pl-platform" className={STUDIO_TOKENS.labelField}>
                  Platform *
                </label>
                <select
                  id="pl-platform"
                  value={platformDetail}
                  onChange={(e) => handlePlatformChange(e.target.value as PlannerPlatformId)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  {PLANNER_PLATFORM_LIST.map((p) => (
                    <option key={p} value={p}>
                      {PLANNER_PLATFORM_CATALOG[p].label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-[var(--cf-text-muted)]">
                  {platformMeta.planningHint}
                </p>
              </div>

              <div>
                <label htmlFor="pl-format" className={STUDIO_TOKENS.labelField}>
                  Content Format
                </label>
                <select
                  id="pl-format"
                  value={contentFormat}
                  onChange={(e) => setContentFormat(e.target.value as ContentFormat)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  {CONTENT_FORMAT_LIST.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {fmt}
                      {platformMeta.recommendedFormats.includes(fmt) ? ' (Recommended)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {platformDetail === 'Custom' && (
              <div>
                <label htmlFor="pl-custom-plat" className={STUDIO_TOKENS.labelField}>
                  Custom Platform Name *
                </label>
                <input
                  id="pl-custom-plat"
                  type="text"
                  required
                  value={customPlatformName}
                  onChange={(e) => setCustomPlatformName(e.target.value)}
                  placeholder="e.g., Threads, Substack Notes, WhatsApp Channel, Discord"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="pl-date" className={STUDIO_TOKENS.labelField}>
                  Scheduled Date *
                </label>
                <input
                  id="pl-date"
                  type="date"
                  required
                  value={plannedDate}
                  onChange={(e) => setPlannedDate(e.target.value)}
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="pl-time" className={STUDIO_TOKENS.labelField}>
                  Scheduled Time
                </label>
                <input
                  id="pl-time"
                  type="time"
                  value={plannedTime}
                  onChange={(e) => setPlannedTime(e.target.value)}
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="pl-timezone" className={STUDIO_TOKENS.labelField}>
                  Timezone
                </label>
                <select
                  id="pl-timezone"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  {COMMON_TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="pl-status" className={STUDIO_TOKENS.labelField}>
                  Publishing Status
                </label>
                <select
                  id="pl-status"
                  value={plannerStatus}
                  onChange={(e) => setPlannerStatus(e.target.value as PlannerWorkflowStatus)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  {WORKFLOW_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pl-priority" className={STUDIO_TOKENS.labelField}>
                  Priority
                </label>
                <select
                  id="pl-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as PlannerPriority)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pl-minutes" className={STUDIO_TOKENS.labelField}>
                  Est. Production (min)
                </label>
                <input
                  id="pl-minutes"
                  type="number"
                  min={5}
                  max={1200}
                  step={5}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 60)}
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5">
              <div>
                <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Confirmed Publication Slot
                </div>
                <div className="text-[11px] text-[var(--cf-text-muted)]">
                  Distinguishes locked release slots from tentative planned dates (manual publishing
                  only).
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Confirmed publication slot"
                checked={isConfirmedDate}
                onChange={(e) => setIsConfirmedDate(e.target.checked)}
                className="h-4 w-4 accent-[var(--cf-success)] rounded cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* TAB 2: Strategy & Pipeline Links */}
        {tab === 'strategy' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pl-category" className={STUDIO_TOKENS.labelField}>
                  Category / Niche
                </label>
                <input
                  id="pl-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g., Creator Systems, Filmmaking, AI Workflows"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>

              <div>
                <label htmlFor="pl-campaign" className={STUDIO_TOKENS.labelField}>
                  Campaign
                </label>
                <select
                  id="pl-campaign"
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  className={`w-full ${STUDIO_TOKENS.selectField}`}
                >
                  <option value="">No Campaign (Standalone)</option>
                  {campaigns
                    .filter((c) => !c.isArchived || c.id === campaignId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pl-audience" className={STUDIO_TOKENS.labelField}>
                  Target Audience
                </label>
                <input
                  id="pl-audience"
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="e.g., Independent creators & solo founders"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>

              <div>
                <label htmlFor="pl-objective" className={STUDIO_TOKENS.labelField}>
                  Content Objective
                </label>
                <input
                  id="pl-objective"
                  type="text"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="e.g., Drive newsletter signups & deep watch time"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pl-cta" className={STUDIO_TOKENS.labelField}>
                  Call to Action (CTA)
                </label>
                <input
                  id="pl-cta"
                  type="text"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
                  placeholder="e.g., Comment WORKFLOW for the checklist template"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>

              <div>
                <label htmlFor="pl-tags" className={STUDIO_TOKENS.labelField}>
                  Tags (comma-separated)
                </label>
                <input
                  id="pl-tags"
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="workflow, youtube, batching"
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>

            {/* Pipeline Associations */}
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="text-xs font-semibold text-[var(--cf-accent-text)]">
                Pipeline Connections (Idea → Project → Script → Media)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="pl-project" className={STUDIO_TOKENS.labelField}>
                    Associated Project
                  </label>
                  <select
                    id="pl-project"
                    value={projectId}
                    onChange={(e) => {
                      setProjectId(e.target.value);
                      if (!scriptProjectId && e.target.value) {
                        setScriptProjectId(e.target.value);
                      }
                    }}
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.workflowStage})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-idea" className={STUDIO_TOKENS.labelField}>
                    Associated Idea
                  </label>
                  <select
                    id="pl-idea"
                    value={ideaId}
                    onChange={(e) => setIdeaId(e.target.value)}
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    <option value="">None</option>
                    {ideas.map((idea) => (
                      <option key={idea.id} value={idea.id}>
                        {idea.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-script" className={STUDIO_TOKENS.labelField}>
                    Associated Script
                  </label>
                  <select
                    id="pl-script"
                    value={scriptProjectId}
                    onChange={(e) => setScriptProjectId(e.target.value)}
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    <option value="">None</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} {p.script.hook ? '✓ Script' : '(Empty)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {mediaAssets.length > 0 && (
                <div>
                  <div className="text-[11px] font-medium text-[var(--cf-text-muted)] mb-2">
                    Linked Media Assets ({mediaAssetIds.length} selected)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pe-1">
                    {mediaAssets.map((asset) => {
                      const checked = mediaAssetIds.includes(asset.id);
                      return (
                        <label
                          key={asset.id}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                            checked
                              ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]'
                              : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-default)]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleToggleMedia(asset.id)}
                            className="h-3.5 w-3.5 accent-[var(--cf-primary)]"
                          />
                          <span className="truncate">{asset.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="pl-notes" className={STUDIO_TOKENS.labelField}>
                Production & Publishing Notes
              </label>
              <textarea
                id="pl-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="B-roll reminders, sponsor notes, review feedback, or posting checklist details..."
                className={STUDIO_TOKENS.inputField}
              />
            </div>
          </div>
        )}

        {/* TAB 3: Platform Specs, Checklist & Local Reminder */}
        {tab === 'platform' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Platform-Specific Planning Fields ({platformMeta.label})
                </div>
                <span className="text-[11px] text-[var(--cf-text-muted)]">
                  Planning metadata only · Manual publishing
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="pl-aspect" className={STUDIO_TOKENS.labelField}>
                    Aspect Ratio
                  </label>
                  <input
                    id="pl-aspect"
                    type="text"
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value)}
                    placeholder="16:9, 9:16, 4:5, 1:1"
                    className={`${STUDIO_TOKENS.inputField} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="pl-duration" className={STUDIO_TOKENS.labelField}>
                    Target Duration / Length
                  </label>
                  <input
                    id="pl-duration"
                    type="text"
                    value={targetDuration}
                    onChange={(e) => setTargetDuration(e.target.value)}
                    placeholder="e.g., 00:55 or 10:00"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
                <div>
                  <label htmlFor="pl-issue" className={STUDIO_TOKENS.labelField}>
                    Episode / Issue #
                  </label>
                  <input
                    id="pl-issue"
                    type="text"
                    value={episodeOrIssueNumber}
                    onChange={(e) => setEpisodeOrIssueNumber(e.target.value)}
                    placeholder="e.g., Ep. 14 or Issue #19"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pl-thumb" className={STUDIO_TOKENS.labelField}>
                    Thumbnail / Cover Visual Concept
                  </label>
                  <input
                    id="pl-thumb"
                    type="text"
                    value={thumbnailConcept}
                    onChange={(e) => setThumbnailConcept(e.target.value)}
                    placeholder="Visual hook or cover slide headline"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
                <div>
                  <label htmlFor="pl-link" className={STUDIO_TOKENS.labelField}>
                    Destination Link / Link-in-Bio Note
                  </label>
                  <input
                    id="pl-link"
                    type="text"
                    value={linkInBio}
                    onChange={(e) => setLinkInBio(e.target.value)}
                    placeholder="Resource page or newsletter signup note"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pl-caption" className={STUDIO_TOKENS.labelField}>
                  Caption / Post Copy Draft
                </label>
                <textarea
                  id="pl-caption"
                  rows={2}
                  value={captionDraft}
                  onChange={(e) => setCaptionDraft(e.target.value)}
                  placeholder="Draft your platform caption or post opening lines..."
                  className={STUDIO_TOKENS.inputField}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pl-hashtags" className={STUDIO_TOKENS.labelField}>
                    Hashtags
                  </label>
                  <input
                    id="pl-hashtags"
                    type="text"
                    value={hashtagsText}
                    onChange={(e) => setHashtagsText(e.target.value)}
                    placeholder="#CreatorEconomy #ContentStrategy"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
                <div>
                  <label htmlFor="pl-first-comment" className={STUDIO_TOKENS.labelField}>
                    First / Pinned Comment Draft
                  </label>
                  <input
                    id="pl-first-comment"
                    type="text"
                    value={firstComment}
                    onChange={(e) => setFirstComment(e.target.value)}
                    placeholder="Follow-up prompt or resource link"
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
              </div>
            </div>

            {/* Interactive Checklist */}
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                Pre-Publish Preparation Checklist ({checklist.filter((c) => c.completed).length}/
                {checklist.length})
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newChecklistText}
                  onChange={(e) => setNewChecklistText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistItem();
                    }
                  }}
                  placeholder="Add task (e.g., Export 9:16 captions, Final audio check)"
                  className={STUDIO_TOKENS.inputField}
                />
                <button
                  type="button"
                  onClick={handleAddChecklistItem}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
              {checklist.length > 0 && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pe-1">
                  {checklist.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setChecklist((prev) =>
                            prev.map((c) =>
                              c.id === item.id ? { ...c, completed: !c.completed } : c
                            )
                          )
                        }
                        className="flex items-center gap-2 text-start flex-1 text-[var(--cf-text-primary)]"
                      >
                        {item.completed ? (
                          <CheckSquare className="h-4 w-4 text-[var(--cf-success-text)] shrink-0" />
                        ) : (
                          <Square className="h-4 w-4 text-[var(--cf-text-muted)] shrink-0" />
                        )}
                        <span
                          className={
                            item.completed ? 'line-through text-[var(--cf-text-muted)]' : ''
                          }
                        >
                          {item.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChecklist((prev) => prev.filter((c) => c.id !== item.id))
                        }
                        aria-label={`Remove task ${item.text}`}
                        className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] p-1 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Local Reminder Metadata */}
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[var(--cf-warning-text)]" aria-hidden="true" />
                  <div>
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                      Local Schedule Reminder
                    </div>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      Saved in workspace metadata (in-app indicator only; no SMS/push server).
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  aria-label="Enable local schedule reminder"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[var(--cf-warning)] cursor-pointer"
                />
              </div>

              {reminderEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label htmlFor="pl-rem-lead" className={STUDIO_TOKENS.labelField}>
                      Lead Time Before Slot
                    </label>
                    <select
                      id="pl-rem-lead"
                      value={reminderLeadMinutes}
                      onChange={(e) => setReminderLeadMinutes(Number(e.target.value))}
                      className={`w-full ${STUDIO_TOKENS.selectField}`}
                    >
                      <option value={30}>30 minutes before</option>
                      <option value={60}>1 hour before</option>
                      <option value={180}>3 hours before</option>
                      <option value={1440}>1 day before</option>
                      <option value={2880}>2 days before</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pl-rem-note" className={STUDIO_TOKENS.labelField}>
                      Reminder Note
                    </label>
                    <input
                      id="pl-rem-note"
                      type="text"
                      value={reminderNote}
                      onChange={(e) => setReminderNote(e.target.value)}
                      placeholder="e.g., Double check caption links"
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Metadata + Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-[var(--cf-border-subtle)]">
          <div className="text-[11px] text-[var(--cf-text-muted)] font-mono">
            {editingItem
              ? `Created ${editingItem.createdAt || '—'} · Updated ${editingItem.updatedAt || '—'}`
              : 'Persists in Guest Mode & Appwrite Cloud when signed in'}
          </div>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={STUDIO_TOKENS.btnSecondary}
            >
              Cancel
            </button>
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              {editingItem ? 'Save Schedule Changes' : 'Save Content Schedule'}
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
};
