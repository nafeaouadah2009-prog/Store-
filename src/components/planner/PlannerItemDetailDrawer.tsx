import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Copy,
  Edit3,
  FileText,
  Film,
  FolderKanban,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  StopCircle,
  Trash2,
} from 'lucide-react';
import type {
  ContentLanguage,
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerCampaign,
  PlannerItem,
  PlannerPlatformId,
  PlannerWorkflowStatus,
  Project,
} from '../../types/creatorflow';
import type {
  AiModelId,
  AiPlannerActionId,
  AiPlannerActionResponse,
  AiProviderStatus,
  AiUsageRecord,
} from '../../types/ai';
import { ModalDialog } from '../ui/ModalDialog';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import {
  CAMPAIGN_COLOR_CLASSES,
  computeWeekLabelForDate,
  CONTENT_FORMAT_LIST,
  formatHumanDateShort,
  getDisplayPlatformLabel,
  getEffectivePlannerStatus,
  getStoredPlannerStatus,
  mapPlannerStatusToProjectStatus,
  mapPlatformIdToBaseContentPlatform,
  normalizePlannerItem,
  PLANNER_PLATFORM_CATALOG,
  PLANNER_PLATFORM_LIST,
  PLANNER_PRIORITY_META,
  PLANNER_STATUS_META,
  resolvePlatformIdFromFreeText,
  resolvePlannerPlatformId,
} from '../../utils/plannerUtils';
import { AiClientError, runAiPlannerAction } from '../../services/aiClientService';
import { getTodayIsoDate } from '../../utils/projectMetrics';

interface PlannerItemDetailDrawerProps {
  item: PlannerItem | null;
  allItems: PlannerItem[];
  projects: Project[];
  ideas: IdeaItem[];
  mediaAssets: MediaAsset[];
  campaigns: PlannerCampaign[];
  providerStatus: AiProviderStatus | null;
  preferredModel: AiModelId;
  defaultLanguage: ContentLanguage;
  onClose: () => void;
  onEdit: (item: PlannerItem) => void;
  onUpdate: (item: PlannerItem, syncLinkedProjectStatus?: boolean) => void;
  onDuplicate: (item: PlannerItem) => void;
  onCreateRepurposedItem: (item: PlannerItem) => void;
  onDelete: (id: string) => void;
  onOpenProject: (projectId: string) => void;
  onOpenPageForProject: (projectId: string | undefined, page: PageId) => void;
  onRecordAiUsage: (record: AiUsageRecord) => void;
}

const CONTEXTUAL_AI_ACTIONS: Array<{
  id: AiPlannerActionId;
  label: string;
  group: 'Copy & Metadata' | 'Production & Prep' | 'Scheduling & Repurpose';
}> = [
  { id: 'generate-brief', label: 'Generate content brief', group: 'Copy & Metadata' },
  { id: 'generate-caption', label: 'Generate caption', group: 'Copy & Metadata' },
  { id: 'platform-captions', label: 'Platform-specific captions', group: 'Copy & Metadata' },
  { id: 'suggest-hashtags', label: 'Suggest hashtags', group: 'Copy & Metadata' },
  { id: 'generate-cta', label: 'Generate CTA', group: 'Copy & Metadata' },
  { id: 'improve-title', label: 'Improve content title', group: 'Copy & Metadata' },
  { id: 'generate-outline', label: 'Generate outline', group: 'Production & Prep' },
  { id: 'generate-checklist', label: 'Generate checklist', group: 'Production & Prep' },
  { id: 'suggest-production-tasks', label: 'Suggest production tasks', group: 'Production & Prep' },
  { id: 'missing-prep-tasks', label: 'Identify missing prep tasks', group: 'Production & Prep' },
  { id: 'repurpose-platform', label: 'Repurpose for another platform', group: 'Scheduling & Repurpose' },
  { id: 'alternative-dates', label: 'Suggest alternative dates', group: 'Scheduling & Repurpose' },
  { id: 'improve-schedule', label: 'Improve content schedule', group: 'Scheduling & Repurpose' },
];

export const PlannerItemDetailDrawer: React.FC<PlannerItemDetailDrawerProps> = ({
  item,
  allItems,
  projects,
  ideas,
  mediaAssets,
  campaigns,
  providerStatus,
  preferredModel,
  defaultLanguage,
  onClose,
  onEdit,
  onUpdate,
  onDuplicate,
  onCreateRepurposedItem,
  onDelete,
  onOpenProject,
  onOpenPageForProject,
  onRecordAiUsage,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'ai'>('overview');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [repurposeTarget, setRepurposeTarget] = useState<PlannerPlatformId>('LinkedIn');
  const [aiLoadingAction, setAiLoadingAction] = useState<AiPlannerActionId | null>(null);
  const [aiResult, setAiResult] = useState<AiPlannerActionResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [appliedNotice, setAppliedNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const normalized = useMemo(() => (item ? normalizePlannerItem(item) : null), [item]);

  if (!normalized) return null;

  const platformId = resolvePlannerPlatformId(normalized);
  const platformMeta = PLANNER_PLATFORM_CATALOG[platformId];
  const storedStatus = getStoredPlannerStatus(normalized);
  const effectiveStatus = getEffectivePlannerStatus(normalized);
  const statusMeta = PLANNER_STATUS_META[effectiveStatus];
  const priorityMeta = PLANNER_PRIORITY_META[normalized.priority || 'medium'];

  const linkedProject = normalized.projectId
    ? projects.find((p) => p.id === normalized.projectId)
    : undefined;
  const linkedIdea = normalized.ideaId
    ? ideas.find((i) => i.id === normalized.ideaId)
    : undefined;
  const linkedCampaign = normalized.campaignId
    ? campaigns.find((c) => c.id === normalized.campaignId)
    : undefined;
  const linkedAssets = mediaAssets.filter((m) =>
    (normalized.mediaAssetIds || []).includes(m.id)
  );

  const handleQuickStatusChange = (
    nextStatus: PlannerWorkflowStatus,
    syncProject = false
  ) => {
    onUpdate(
      {
        ...normalized,
        plannerStatus: nextStatus,
        status: mapPlannerStatusToProjectStatus(nextStatus),
        isConfirmedDate:
          nextStatus === 'ready' || nextStatus === 'published'
            ? true
            : normalized.isConfirmedDate,
        updatedAt: getTodayIsoDate(),
      },
      syncProject
    );
  };

  const handleQuickReschedule = (nextDate: string, nextTime?: string) => {
    if (!nextDate) return;
    onUpdate({
      ...normalized,
      plannedDate: nextDate,
      plannedTime: nextTime || normalized.plannedTime,
      weekLabel: computeWeekLabelForDate(nextDate),
      updatedAt: getTodayIsoDate(),
    });
  };

  const handleAddChecklistTask = () => {
    const clean = newTaskText.trim();
    if (!clean) return;
    onUpdate({
      ...normalized,
      checklist: [
        ...(normalized.checklist || []),
        { id: `chk-${Date.now()}`, text: clean, completed: false },
      ],
      updatedAt: getTodayIsoDate(),
    });
    setNewTaskText('');
  };

  const handleRunAiAction = async (actionId: AiPlannerActionId) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setActiveTab('ai');
    setAiLoadingAction(actionId);
    setAiError(null);
    setAppliedNotice(null);

    const surroundingSchedule = allItems
      .filter((other) => other.id !== normalized.id && !other.isArchived)
      .slice(0, 12)
      .map(
        (other) =>
          `${other.plannedDate} ${other.plannedTime} | ${getDisplayPlatformLabel(other)} | ${other.title}`
      )
      .join('\n');

    try {
      const res = await runAiPlannerAction(
        {
          action: actionId,
          item: {
            title: normalized.title,
            description: normalized.description,
            objective: normalized.objective,
            platform: getDisplayPlatformLabel(normalized),
            contentFormat: normalized.contentFormat,
            category: normalized.category,
            targetAudience: normalized.targetAudience,
            plannedDate: normalized.plannedDate,
            plannedTime: normalized.plannedTime,
            timezone: normalized.timezone,
            status: effectiveStatus,
            priority: normalized.priority,
            cta: normalized.cta,
            tags: normalized.tags,
            notes: normalized.notes,
            checklist: (normalized.checklist || []).map((c) => ({
              text: c.text,
              completed: c.completed,
            })),
            campaignName: linkedCampaign?.name,
          },
          targetRepurposePlatform:
            actionId === 'repurpose-platform' ? repurposeTarget : undefined,
          existingScheduleSummary: surroundingSchedule || undefined,
          language: defaultLanguage,
          model: preferredModel,
        },
        controller.signal
      );

      setAiResult(res);
      onRecordAiUsage({
        id: `usage-plan-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        model: res.model,
        projectId: normalized.projectId ?? null,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
      });
    } catch (err) {
      if (err instanceof AiClientError && err.code === 'AI_CANCELLED') {
        setAiError('AI generation cancelled.');
      } else {
        setAiError(
          err instanceof Error
            ? err.message
            : 'Unable to run planner AI action right now.'
        );
      }
      onRecordAiUsage({
        id: `usage-plan-err-${Date.now()}`,
        timestamp: new Date().toISOString(),
        kind: 'tool',
        model: preferredModel,
        projectId: normalized.projectId ?? null,
        status:
          err instanceof AiClientError && err.code === 'AI_CANCELLED'
            ? 'cancelled'
            : 'error',
      });
    } finally {
      setAiLoadingAction(null);
    }
  };

  const applyAiTextToNotes = (label: string, text: string) => {
    const mergedNotes = [normalized.notes, `[AI ${label}]\n${text}`]
      .filter(Boolean)
      .join('\n\n');
    onUpdate({
      ...normalized,
      notes: mergedNotes,
      updatedAt: getTodayIsoDate(),
    });
    setAppliedNotice(`Saved ${label} into schedule notes.`);
  };

  const applyAiChecklist = (itemsToAdd: string[]) => {
    const existingLower = new Set(
      (normalized.checklist || []).map((c) => c.text.toLowerCase())
    );
    const fresh = itemsToAdd
      .filter((t) => !existingLower.has(t.toLowerCase()))
      .map((text, idx) => ({
        id: `chk-ai-${Date.now()}-${idx}`,
        text,
        completed: false,
      }));
    if (fresh.length === 0) {
      setAppliedNotice('All suggested checklist tasks are already present.');
      return;
    }
    onUpdate({
      ...normalized,
      checklist: [...(normalized.checklist || []), ...fresh],
      updatedAt: getTodayIsoDate(),
    });
    setAppliedNotice(`Added ${fresh.length} checklist task(s) to this schedule item.`);
  };

  const handleSaveRepurposedItem = () => {
    if (!aiResult?.repurposedDraft) return;
    const draft = aiResult.repurposedDraft;
    const targetPid = resolvePlatformIdFromFreeText(draft.platform);
    const validFmt = CONTENT_FORMAT_LIST.includes(draft.contentFormat as any)
      ? (draft.contentFormat as PlannerItem['contentFormat'])
      : PLANNER_PLATFORM_CATALOG[targetPid].defaultFormat;

    const repurposed = normalizePlannerItem({
      ...normalized,
      id: `plan-rep-${Date.now()}`,
      title: draft.title || `${normalized.title} (${draft.platform})`,
      description: draft.description || normalized.description,
      platform: mapPlatformIdToBaseContentPlatform(targetPid),
      platformDetail: targetPid,
      customPlatformName: targetPid === 'Custom' ? draft.platform : undefined,
      contentFormat: validFmt,
      status: 'Draft',
      plannerStatus: 'planned',
      isConfirmedDate: false,
      notes: `Repurposed from "${normalized.title}".\n\n${draft.caption || ''}`,
      platformFields: {
        ...normalized.platformFields,
        aspectRatio: PLANNER_PLATFORM_CATALOG[targetPid].defaultAspectRatio,
        captionDraft: draft.caption || normalized.platformFields?.captionDraft,
      },
      isSampleData: false,
      createdAt: getTodayIsoDate(),
      updatedAt: getTodayIsoDate(),
    });

    onCreateRepurposedItem(repurposed);
    setAppliedNotice(`Created repurposed schedule item for ${draft.platform}.`);
  };

  return (
    <ModalDialog
      isOpen={Boolean(item)}
      title={normalized.title}
      subtitle={`${getDisplayPlatformLabel(normalized)} · ${normalized.contentFormat} · ${formatHumanDateShort(normalized.plannedDate)} at ${normalized.plannedTime}`}
      onClose={() => {
        abortRef.current?.abort();
        onClose();
      }}
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-5">
        {/* Status, Platform, Priority & Campaign Badges */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${platformMeta.badgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${platformMeta.dotClass}`} />
              {getDisplayPlatformLabel(normalized)}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${statusMeta.badgeClass}`}
            >
              {effectiveStatus === 'overdue' && (
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              )}
              {statusMeta.label}
            </span>
            <span
              className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-[11px] font-medium ${priorityMeta.badgeClass}`}
            >
              Priority: {priorityMeta.label}
            </span>
            {linkedCampaign && (
              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${CAMPAIGN_COLOR_CLASSES[linkedCampaign.color].badge}`}
              >
                {linkedCampaign.name}
              </span>
            )}
            {normalized.isArchived && (
              <span className="inline-flex items-center rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-2.5 py-1 text-[11px] text-[var(--cf-text-secondary)]">
                Archived
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(normalized)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Full Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(normalized)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Duplicate</span>
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-1.5 rounded-xl bg-[var(--cf-bg-inset)] p-1 border border-[var(--cf-border-subtle)]">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'overview'
                ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)]'
                : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            Schedule Details, Pipeline & Checklist
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              activeTab === 'ai'
                ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)]'
                : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Contextual AI Actions (13)</span>
          </button>
        </div>

        {activeTab === 'overview' ? (
          <div className="space-y-4">
            {/* Quick Reschedule & Workflow Action Strip (Mobile-Friendly Alternative to Drag-and-Drop) */}
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--cf-accent-text)] flex items-center gap-1.5">
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  Quick Reschedule & Workflow Progression
                </span>
                <span className="text-[11px] text-[var(--cf-text-muted)]">
                  Est. {normalized.estimatedMinutes || 60} min · {normalized.timezone}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="det-date"
                    className="block text-[11px] text-[var(--cf-text-muted)] mb-1"
                  >
                    Move Date
                  </label>
                  <input
                    id="det-date"
                    type="date"
                    value={normalized.plannedDate}
                    onChange={(e) => handleQuickReschedule(e.target.value)}
                    className={`${STUDIO_TOKENS.inputField} font-mono text-xs`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="det-time"
                    className="block text-[11px] text-[var(--cf-text-muted)] mb-1"
                  >
                    Time
                  </label>
                  <input
                    id="det-time"
                    type="time"
                    value={normalized.plannedTime}
                    onChange={(e) =>
                      handleQuickReschedule(normalized.plannedDate, e.target.value)
                    }
                    className={`${STUDIO_TOKENS.inputField} font-mono text-xs`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="det-status"
                    className="block text-[11px] text-[var(--cf-text-muted)] mb-1"
                  >
                    Status
                  </label>
                  <select
                    id="det-status"
                    value={storedStatus}
                    onChange={(e) =>
                      handleQuickStatusChange(e.target.value as PlannerWorkflowStatus, true)
                    }
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    <option value="planned">Planned</option>
                    <option value="in-progress">In Progress</option>
                    <option value="ready">Ready to Publish</option>
                    <option value="published">Published (Manual)</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="det-platform"
                    className="block text-[11px] text-[var(--cf-text-muted)] mb-1"
                  >
                    Platform
                  </label>
                  <select
                    id="det-platform"
                    value={platformId}
                    onChange={(e) => {
                      const nextPid = e.target.value as PlannerPlatformId;
                      onUpdate({
                        ...normalized,
                        platformDetail: nextPid,
                        platform: mapPlatformIdToBaseContentPlatform(nextPid),
                        updatedAt: getTodayIsoDate(),
                      });
                    }}
                    className={`w-full ${STUDIO_TOKENS.selectField}`}
                  >
                    {PLANNER_PLATFORM_LIST.map((p) => (
                      <option key={p} value={p}>
                        {PLANNER_PLATFORM_CATALOG[p].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {storedStatus !== 'in-progress' && (
                  <button
                    type="button"
                    onClick={() => handleQuickStatusChange('in-progress', true)}
                    className="rounded-lg border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-[var(--cf-primary-foreground)] px-3 py-1.5 text-xs font-medium text-[var(--cf-primary-text)] transition-colors"
                  >
                    Move into Production
                  </button>
                )}
                {storedStatus !== 'ready' && (
                  <button
                    type="button"
                    onClick={() => handleQuickStatusChange('ready', true)}
                    className="rounded-lg border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] hover:opacity-90 px-3 py-1.5 text-xs font-medium text-[var(--cf-info-text)] transition-colors"
                  >
                    Mark Ready to Publish
                  </button>
                )}
                {storedStatus !== 'published' && (
                  <button
                    type="button"
                    onClick={() => handleQuickStatusChange('published', true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] hover:opacity-90 px-3 py-1.5 text-xs font-medium text-[var(--cf-success-text)] transition-colors"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mark Published (Manual Log)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Content Details + Pipeline Links */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3 text-xs">
                <div className="font-semibold text-[var(--cf-text-primary)]">
                  Content Brief & Strategy
                </div>
                {normalized.description && (
                  <p className="text-[var(--cf-text-secondary)] leading-relaxed">
                    {normalized.description}
                  </p>
                )}
                <div className="space-y-1.5 text-[var(--cf-text-secondary)]">
                  <div>
                    <span className="text-[var(--cf-text-muted)]">Objective:</span>{' '}
                    {normalized.objective || '—'}
                  </div>
                  <div>
                    <span className="text-[var(--cf-text-muted)]">Audience:</span>{' '}
                    {normalized.targetAudience || '—'}
                  </div>
                  <div>
                    <span className="text-[var(--cf-text-muted)]">Category:</span>{' '}
                    {normalized.category || '—'}
                  </div>
                  <div>
                    <span className="text-[var(--cf-text-muted)]">CTA:</span>{' '}
                    {normalized.cta || '—'}
                  </div>
                </div>
                {normalized.tags && normalized.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {normalized.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] px-2 py-0.5 text-[11px] text-[var(--cf-text-secondary)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
                {normalized.notes && (
                  <div className="pt-2 border-t border-[var(--cf-border-subtle)]">
                    <div className="text-[11px] text-[var(--cf-text-muted)] mb-1">Notes</div>
                    <p className="text-[var(--cf-text-secondary)] whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto">
                      {normalized.notes}
                    </p>
                  </div>
                )}
              </div>

              {/* Connected Pipeline Entities */}
              <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3 text-xs">
                <div className="font-semibold text-[var(--cf-text-primary)]">
                  Connected Pipeline Workspace
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-[var(--cf-text-muted)]">Linked Project</div>
                      <div className="font-medium text-[var(--cf-text-primary)] truncate">
                        {linkedProject ? linkedProject.title : 'Not linked to a project'}
                      </div>
                    </div>
                    {linkedProject && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenProject(linkedProject.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-[var(--cf-primary-foreground)] border border-[var(--cf-primary-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cf-primary-text)] shrink-0 transition-colors"
                      >
                        <FolderKanban className="h-3.5 w-3.5" />
                        <span>Open</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-[var(--cf-text-muted)]">Linked Idea</div>
                      <div className="font-medium text-[var(--cf-text-primary)] truncate">
                        {linkedIdea ? linkedIdea.title : 'No linked Idea Lab card'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPageForProject(normalized.projectId, 'idea-lab');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-interactive)] border border-[var(--cf-border-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--cf-text-primary)] shrink-0 transition-colors"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-[var(--cf-warning-text)]" />
                      <span>Idea Lab</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPageForProject(
                          normalized.scriptProjectId || normalized.projectId,
                          'script-studio'
                        );
                      }}
                      className="flex items-center justify-between rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-accent-border)] px-3 py-2 text-[var(--cf-text-primary)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                        Script Studio
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--cf-text-muted)] rtl:-scale-x-100" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPageForProject(normalized.projectId, 'video-studio');
                      }}
                      className="flex items-center justify-between rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-accent-border)] px-3 py-2 text-[var(--cf-text-primary)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Film className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
                        Video Studio
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--cf-text-muted)] rtl:-scale-x-100" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPageForProject(normalized.projectId, 'media-library');
                      }}
                      className="flex items-center justify-between rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-accent-border)] px-3 py-2 text-[var(--cf-text-primary)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ImageIcon className="h-3.5 w-3.5 text-[var(--cf-success-text)]" />
                        Media ({linkedAssets.length})
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--cf-text-muted)] rtl:-scale-x-100" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPageForProject(normalized.projectId, 'publish-center');
                      }}
                      className="flex items-center justify-between rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-accent-border)] px-3 py-2 text-[var(--cf-text-primary)] transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Send className="h-3.5 w-3.5 text-[var(--cf-warning-text)]" />
                        Publish Center
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-[var(--cf-text-muted)] rtl:-scale-x-100" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Preparation Checklist */}
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  Preparation Checklist (
                  {(normalized.checklist || []).filter((c) => c.completed).length}/
                  {(normalized.checklist || []).length})
                </div>
                <button
                  type="button"
                  onClick={() => handleRunAiAction('missing-prep-tasks')}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cf-accent-text)] hover:underline"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>AI: Find Missing Prep Tasks</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {(normalized.checklist || []).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() =>
                      onUpdate({
                        ...normalized,
                        checklist: (normalized.checklist || []).map((c) =>
                          c.id === task.id ? { ...c, completed: !c.completed } : c
                        ),
                        updatedAt: getTodayIsoDate(),
                      })
                    }
                    className="w-full flex items-center gap-2.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 text-xs text-start hover:border-[var(--cf-border-default)] transition-colors"
                  >
                    {task.completed ? (
                      <CheckSquare className="h-4 w-4 text-[var(--cf-success-text)] shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 text-[var(--cf-text-muted)] shrink-0" />
                    )}
                    <span
                      className={
                        task.completed
                          ? 'line-through text-[var(--cf-text-muted)]'
                          : 'text-[var(--cf-text-primary)]'
                      }
                    >
                      {task.text}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistTask();
                    }
                  }}
                  placeholder="Add quick checklist task..."
                  className={STUDIO_TOKENS.inputField}
                />
                <button
                  type="button"
                  onClick={handleAddChecklistTask}
                  className={STUDIO_TOKENS.btnSecondary}
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* CONTEXTUAL AI ACTIONS TAB (13 REAL ACTIONS) */
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    13 Contextual AI Planning Actions
                  </div>
                  <div className="text-[11px] text-[var(--cf-text-muted)]">
                    Powered by CreatorFlow centralized Gemini AI ({preferredModel}) ·{' '}
                    {providerStatus?.configured
                      ? 'Live AI connected'
                      : 'Check server GEMINI_API_KEY'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="repurpose-target"
                    className="text-[11px] text-[var(--cf-text-muted)]"
                  >
                    Repurpose target:
                  </label>
                  <select
                    id="repurpose-target"
                    value={repurposeTarget}
                    onChange={(e) =>
                      setRepurposeTarget(e.target.value as PlannerPlatformId)
                    }
                    className={STUDIO_TOKENS.selectField}
                  >
                    {PLANNER_PLATFORM_LIST.map((p) => (
                      <option key={p} value={p}>
                        {PLANNER_PLATFORM_CATALOG[p].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {CONTEXTUAL_AI_ACTIONS.map((act) => {
                  const isRunning = aiLoadingAction === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      disabled={Boolean(aiLoadingAction)}
                      onClick={() => handleRunAiAction(act.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium text-start transition-colors ${
                        isRunning
                          ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] hover:border-[var(--cf-primary-border)] hover:bg-[var(--cf-bg-surface)] disabled:opacity-50'
                      }`}
                    >
                      <span className="truncate">{act.label}</span>
                      {isRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--cf-accent-text)] shrink-0" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[var(--cf-primary-text)] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {aiLoadingAction && (
                <div className="flex items-center justify-between rounded-xl border border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-accent-text)]">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Running AI action…
                  </span>
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-danger-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)]"
                  >
                    <StopCircle className="h-3.5 w-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              )}

              {aiError && (
                <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3.5 flex items-center justify-between gap-3 text-xs text-[var(--cf-danger-text)]">
                  <span>{aiError}</span>
                  {aiResult?.action && (
                    <button
                      type="button"
                      onClick={() => handleRunAiAction(aiResult.action)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-danger-border)] px-2.5 py-1 text-[11px] font-semibold"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                </div>
              )}

              {appliedNotice && (
                <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2 text-xs text-[var(--cf-success-text)]">
                  {appliedNotice}
                </div>
              )}
            </div>

            {aiResult && (
              <div className="rounded-xl border border-[var(--cf-primary-border)] bg-[var(--cf-bg-elevated)] p-4 space-y-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
                  <div>
                    <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                      {aiResult.actionLabel}
                    </div>
                    <p className="text-[var(--cf-text-muted)] mt-0.5">{aiResult.summary}</p>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
                    {aiResult.model} · {aiResult.latencyMs}ms
                  </span>
                </div>

                {/* Primary Deliverable Text */}
                <div className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-[var(--cf-text-primary)] whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                  {aiResult.primaryText}
                </div>

                {/* One-Click Apply Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      applyAiTextToNotes(aiResult.actionLabel, aiResult.primaryText)
                    }
                    className={STUDIO_TOKENS.btnSecondary}
                  >
                    Save to Notes
                  </button>

                  {aiResult.suggestedTitle && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({
                          ...normalized,
                          title: aiResult.suggestedTitle!,
                          updatedAt: getTodayIsoDate(),
                        });
                        setAppliedNotice(`Updated title to "${aiResult.suggestedTitle}".`);
                      }}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Apply Improved Title
                    </button>
                  )}

                  {aiResult.suggestedCta && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({
                          ...normalized,
                          cta: aiResult.suggestedCta!,
                          updatedAt: getTodayIsoDate(),
                        });
                        setAppliedNotice('Applied AI-generated CTA.');
                      }}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Apply CTA
                    </button>
                  )}

                  {aiResult.action === 'generate-caption' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({
                          ...normalized,
                          platformFields: {
                            ...normalized.platformFields,
                            captionDraft: aiResult.primaryText,
                          },
                          updatedAt: getTodayIsoDate(),
                        });
                        setAppliedNotice('Saved caption draft to platform specs.');
                      }}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Save as Caption Draft
                    </button>
                  )}

                  {aiResult.hashtags && aiResult.hashtags.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdate({
                          ...normalized,
                          platformFields: {
                            ...normalized.platformFields,
                            hashtags: aiResult.hashtags,
                          },
                          updatedAt: getTodayIsoDate(),
                        });
                        setAppliedNotice(`Applied ${aiResult.hashtags!.length} hashtags.`);
                      }}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Apply {aiResult.hashtags.length} Hashtags
                    </button>
                  )}

                  {aiResult.checklistItems && aiResult.checklistItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => applyAiChecklist(aiResult.checklistItems!)}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Add {aiResult.checklistItems.length} Tasks to Checklist
                    </button>
                  )}

                  {aiResult.repurposedDraft && (
                    <button
                      type="button"
                      onClick={handleSaveRepurposedItem}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      Create Repurposed Item ({aiResult.repurposedDraft.platform})
                    </button>
                  )}
                </div>

                {/* Suggested Alternative Dates */}
                {aiResult.suggestedDates && aiResult.suggestedDates.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[var(--cf-border-subtle)]">
                    <div className="text-[11px] font-semibold text-[var(--cf-accent-text)]">
                      Suggested Alternative Publication Slots
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {aiResult.suggestedDates.map((slot, idx) => (
                        <div
                          key={`${slot.date}-${idx}`}
                          className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-mono font-semibold text-[var(--cf-text-primary)]">
                              {slot.date} · {slot.time}
                            </div>
                            <div className="text-[11px] text-[var(--cf-text-muted)]">
                              {slot.reason}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              handleQuickReschedule(slot.date, slot.time);
                              setAppliedNotice(
                                `Rescheduled to ${slot.date} at ${slot.time}.`
                              );
                            }}
                            className="rounded-lg border border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--cf-accent-text)] shrink-0 hover:opacity-90"
                          >
                            Apply
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Structured Items */}
                {aiResult.items.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
                    {aiResult.items.map((card, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--cf-text-primary)]">
                            {card.title}
                          </span>
                          {card.meta && (
                            <span className="text-[10px] font-mono text-[var(--cf-accent-text)]">
                              {card.meta}
                            </span>
                          )}
                        </div>
                        <p className="text-[var(--cf-text-secondary)] leading-relaxed">
                          {card.body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer Actions: Archive & Safe Delete */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--cf-border-subtle)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdate({
                  ...normalized,
                  isArchived: !normalized.isArchived,
                  updatedAt: getTodayIsoDate(),
                });
                onClose();
              }}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{normalized.isArchived ? 'Restore from Archive' : 'Archive'}</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 px-3.5 py-2 text-xs font-semibold text-[var(--cf-danger-text)] min-h-[40px]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(normalized.id);
                    onClose();
                  }}
                  className={STUDIO_TOKENS.btnDanger}
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <button type="button" onClick={onClose} className={STUDIO_TOKENS.btnSecondary}>
            Close
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
