import React, { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  CircleDot,
  Clapperboard,
  Copy,
  Edit3,
  FileText,
  Film,
  Image as ImageIcon,
  Lightbulb,
  Palette,
  Pin,
  PinOff,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  ProjectStatus,
  WorkflowStage,
} from '../../types/creatorflow';
import type { AiToolId } from '../../types/ai';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
  type SemanticTone,
} from '../../styles/designTokens';
import { MetadataRow, SectionPanel } from '../ui/WorkspacePrimitives';
import { ProgressBar, StatusBadge } from '../ui/DataDisplay';
import { STAGE_TO_PAGE } from '../ui/WorkflowProgressBar';
import {
  computeProjectCompletion,
  evaluateProjectWorkflow,
  formatDurationSec,
  getProjectAssociations,
  normalizeTags,
} from '../../utils/projectMetrics';

interface ProjectDetailViewProps {
  project: Project;
  isActiveProject: boolean;
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  onBack: () => void;
  onEdit: () => void;
  onTogglePin: () => void;
  onToggleArchive: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUpdateStatus: (status: ProjectStatus) => void;
  onOpenStageTool: (stage: WorkflowStage) => void;
  onNavigateTool: (page: PageId) => void;
  onOpenAiTool?: (toolId: AiToolId, projectId: string) => void;
}

const STATUSES: ProjectStatus[] = [
  'Draft',
  'In Progress',
  'Ready to Publish',
  'Published',
];

function getStatusTone(status: ProjectStatus): SemanticTone {
  switch (status) {
    case 'Published':
      return 'success';
    case 'Ready to Publish':
      return 'primary';
    case 'In Progress':
      return 'info';
    case 'Draft':
    default:
      return 'neutral';
  }
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  project,
  isActiveProject,
  ideas,
  plannerItems,
  mediaAssets,
  onBack,
  onEdit,
  onTogglePin,
  onToggleArchive,
  onDuplicate,
  onDelete,
  onUpdateStatus,
  onOpenStageTool,
  onNavigateTool,
  onOpenAiTool,
}) => {
  const [coverFailed, setCoverFailed] = useState(false);
  const ctx = { ideas, plannerItems, mediaAssets };
  const assoc = getProjectAssociations(project, ctx);
  const stageEvaluations = evaluateProjectWorkflow(project, ctx);
  const realCompletion = computeProjectCompletion(project, ctx);
  const verifiedStageCount = stageEvaluations.filter(
    (s) => s.readiness === 'complete'
  ).length;
  const projectTags = normalizeTags(project.tags);

  const checklistEntries = [
    { key: 'hookVerified', label: 'Hook verified', done: project.publish.checklist.hookVerified },
    { key: 'captionsReviewed', label: 'Captions reviewed', done: project.publish.checklist.captionsReviewed },
    { key: 'aspectRatioChecked', label: 'Aspect ratio checked', done: project.publish.checklist.aspectRatioChecked },
    { key: 'thumbnailSelected', label: 'Cover / thumbnail selected', done: project.publish.checklist.thumbnailSelected },
    { key: 'metadataComplete', label: 'Metadata & tags complete', done: project.publish.checklist.metadataComplete },
  ];

  const hasCoverImage = Boolean(assoc.coverAsset?.previewUrl && !coverFailed);

  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      {/* Top Action & Return Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className={STUDIO_TOKENS.btnSecondary}
        >
          <ArrowLeft
            className="h-4 w-4 rtl:rotate-180"
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
          <span>Back to Projects</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <Edit3 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            <span>Edit Project</span>
          </button>

          <button
            type="button"
            onClick={onTogglePin}
            className={STUDIO_TOKENS.btnSecondary}
          >
            {project.isPinned ? (
              <>
                <PinOff
                  className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>Unpin</span>
              </>
            ) : (
              <>
                <Pin className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                <span>Pin</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleArchive}
            className={STUDIO_TOKENS.btnSecondary}
          >
            {project.isArchived ? (
              <>
                <ArchiveRestore
                  className="h-3.5 w-3.5 text-[var(--cf-success)]"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>Restore</span>
              </>
            ) : (
              <>
                <Archive className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                <span>Archive</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDuplicate}
            className={STUDIO_TOKENS.btnGhost}
            aria-label="Duplicate project"
            title="Duplicate project"
          >
            <Copy className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            <span className="hidden sm:inline">Duplicate</span>
          </button>

          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] px-3 py-2 text-xs font-semibold text-[var(--cf-danger-text)] bg-[var(--cf-danger-soft)] hover:opacity-90 border border-[var(--cf-danger-border)] transition-opacity whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Hero Project Summary Card */}
      <section className={`${SURFACE_TOKENS.card} overflow-hidden`}>
        {/* Optional resilient cover image strip or calm top identity bar */}
        {hasCoverImage && assoc.coverAsset?.previewUrl ? (
          <div className="relative h-40 sm:h-48 w-full overflow-hidden border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]">
            <img
              src={assoc.coverAsset.previewUrl}
              alt={`${project.title} cover preview`}
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            <div className="absolute bottom-3 start-5 end-5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/90">
              <span className="font-medium truncate">
                Cover: {assoc.coverAsset.name}
              </span>
              <span className="font-mono text-[11px] opacity-90">
                {project.aspectRatio}
              </span>
            </div>
          </div>
        ) : (
          <div
            className={`h-2 w-full bg-gradient-to-r ${project.thumbnailGradient}`}
            aria-hidden="true"
          />
        )}

        <div className="p-5 sm:p-6 border-b border-[var(--cf-border-subtle)] flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="space-y-2.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cf-text-muted)]">
              <Film
                className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              <span className="font-medium text-[var(--cf-text-secondary)]">
                {project.projectType}
              </span>
              <span aria-hidden="true">·</span>
              <span>{project.contentFormat}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{project.aspectRatio}</span>
              {isActiveProject && (
                <StatusBadge label="Active Workspace" tone="primary" showDefaultIcon={false} />
              )}
              {project.isArchived && (
                <StatusBadge label="Archived" tone="warning" showDefaultIcon={false} />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="cf-text-page-title text-[var(--cf-text-primary)]">
                {project.title}
              </h1>
              <StatusBadge
                label={project.status}
                tone={getStatusTone(project.status)}
                showDefaultIcon={false}
              />
            </div>

            <MetadataRow
              highlightFirst
              items={[
                project.primaryPlatform,
                project.language,
                project.targetDate ? `Deadline ${project.targetDate}` : 'No deadline set',
                `Updated ${project.updatedAt}`,
                `Created ${project.createdAt}`,
              ]}
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <label
                htmlFor="detail-project-status"
                className="text-xs font-medium text-[var(--cf-text-muted)] whitespace-nowrap"
              >
                Status
              </label>
              <select
                id="detail-project-status"
                value={project.status}
                onChange={(e) => onUpdateStatus(e.target.value as ProjectStatus)}
                className={STUDIO_TOKENS.selectField}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => onOpenStageTool(project.workflowStage)}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <span>Resume {project.workflowStage} Studio</span>
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Overview, Brief, Tags & Completion Progress */}
        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <p className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
                {project.description || 'No description added yet.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                  <div className="text-xs font-medium text-[var(--cf-text-muted)]">
                    Target Audience
                  </div>
                  <div className="mt-1 text-xs sm:text-sm text-[var(--cf-text-primary)] leading-relaxed">
                    {project.targetAudience || 'Not specified'}
                  </div>
                </div>
                <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                  <div className="text-xs font-medium text-[var(--cf-text-muted)]">
                    Core Objective
                  </div>
                  <div className="mt-1 text-xs sm:text-sm text-[var(--cf-text-primary)] leading-relaxed">
                    {project.objective || 'Not specified'}
                  </div>
                </div>
              </div>

              {projectTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-1 text-xs text-[var(--cf-text-muted)]">
                  <span className="font-medium">Tags:</span>
                  {projectTags.map((tag) => (
                    <span
                      key={tag}
                      className="font-mono text-xs text-[var(--cf-primary-text)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className={`lg:col-span-4 ${SURFACE_TOKENS.cardInset} p-4 flex flex-col justify-between gap-4`}>
              <div className="space-y-2">
                <ProgressBar
                  value={realCompletion}
                  label="Data-Verified Progress"
                  showValue
                  tone={realCompletion >= 80 ? 'success' : 'primary'}
                />
                <div className="text-xs text-[var(--cf-text-muted)] font-mono tabular-nums">
                  {verifiedStageCount} of 8 stages verified complete
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--cf-border-subtle)] text-xs">
                <div>
                  <div className="text-[11px] text-[var(--cf-text-muted)]">Script</div>
                  <div className="mt-0.5 font-mono font-semibold text-[var(--cf-text-primary)] tabular-nums">
                    {assoc.scriptWordCount} words
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--cf-text-muted)]">Storyboard</div>
                  <div className="mt-0.5 font-mono font-semibold text-[var(--cf-text-primary)] tabular-nums">
                    {assoc.sceneCount} scenes · {formatDurationSec(assoc.totalSceneDurationSec)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--cf-text-muted)]">Media Linked</div>
                  <div className="mt-0.5 font-mono font-semibold text-[var(--cf-text-primary)] tabular-nums">
                    {assoc.linkedMediaAssets.length} assets
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--cf-text-muted)]">Checklist</div>
                  <div className="mt-0.5 font-mono font-semibold text-[var(--cf-text-primary)] tabular-nums">
                    {assoc.checklistCompleted}/{assoc.checklistTotal} done
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8-Stage Project Workflow Visualization */}
      <SectionPanel
        title="Content Creation Workflow"
        subtitle="Each stage reflects actual saved records across CreatorFlow tools — select any stage to jump directly into its studio."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {stageEvaluations.map((ev, idx) => {
            const isComplete = ev.readiness === 'complete';
            const isInProgress = ev.readiness === 'in-progress';
            return (
              <button
                key={ev.stage}
                type="button"
                onClick={() => onOpenStageTool(ev.stage)}
                className={`text-start rounded-[var(--cf-radius-md)] border p-4 transition-colors cursor-pointer flex flex-col justify-between gap-2.5 focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  ev.isCurrent
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]'
                    : isComplete
                    ? 'border-[var(--cf-success-border)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-surface)]'
                    : isInProgress
                    ? 'border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-surface)]'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-default)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--cf-text-muted)] tabular-nums">
                    0{idx + 1} · {ev.stage}
                  </span>
                  {isComplete ? (
                    <CheckCircle2
                      className="h-4 w-4 text-[var(--cf-success)] shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-label="Complete"
                    />
                  ) : isInProgress ? (
                    <CircleDot
                      className="h-4 w-4 text-[var(--cf-primary)] shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-label="In progress"
                    />
                  ) : (
                    <Circle
                      className="h-4 w-4 text-[var(--cf-text-muted)] opacity-50 shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-label="Not started"
                    />
                  )}
                </div>

                <div>
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    {isComplete
                      ? 'Verified Ready'
                      : isInProgress
                      ? 'In Progress'
                      : 'Not Started'}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--cf-text-muted)] leading-relaxed">
                    {ev.evidence}
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cf-primary-text)] pt-1">
                  <span>Open {ev.stage}</span>
                  <ArrowRight
                    className="h-3 w-3 rtl:rotate-180"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      </SectionPanel>

      {/* Connected CreatorFlow Tools Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Script Studio Summary */}
        <SectionPanel
          title="Script Studio"
          subtitle={`${assoc.scriptWordCount} words · ~${formatDurationSec(assoc.estimatedSpeakingSec)} spoken · ${assoc.scriptVersionCount} saved version${assoc.scriptVersionCount === 1 ? '' : 's'}`}
          headerAction={
            <button
              type="button"
              onClick={() => onNavigateTool('script-studio')}
              className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>Open Script Studio</span>
            </button>
          }
        >
          {assoc.scriptWordCount === 0 ? (
            <div className="py-3 text-xs text-[var(--cf-text-muted)]">
              No script written yet. Open Script Studio to draft your hook, intro, body, and outro.
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              {project.script.hook && (
                <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                  <div className="text-[11px] font-medium text-[var(--cf-primary-text)] mb-1">
                    Opening Hook
                  </div>
                  <p className="text-[var(--cf-text-primary)] leading-relaxed line-clamp-3">
                    {project.script.hook}
                  </p>
                </div>
              )}
              {project.script.mainBody && (
                <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                  <div className="text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                    Main Body Excerpt
                  </div>
                  <p className="text-[var(--cf-text-secondary)] leading-relaxed line-clamp-3 whitespace-pre-line">
                    {project.script.mainBody}
                  </p>
                </div>
              )}
            </div>
          )}
        </SectionPanel>

        {/* Storyboard & Video Scenes */}
        <SectionPanel
          title="Video Storyboard & Scenes"
          subtitle={`${assoc.sceneCount} scene${assoc.sceneCount === 1 ? '' : 's'} · Total runtime ${formatDurationSec(assoc.totalSceneDurationSec)}`}
          headerAction={
            <button
              type="button"
              onClick={() => onNavigateTool('video-studio')}
              className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
            >
              <Clapperboard className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>Open Video Studio</span>
            </button>
          }
        >
          {project.scenes.length === 0 ? (
            <div className="py-3 text-xs text-[var(--cf-text-muted)]">
              No scenes added to this storyboard yet. Open Video Studio to structure shots and captions.
            </div>
          ) : (
            <div className="divide-y divide-[var(--cf-border-subtle)]">
              {project.scenes.slice(0, 4).map((scene) => (
                <div
                  key={scene.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                      <span className="font-mono text-[var(--cf-text-muted)] me-1.5">
                        #{scene.order}
                      </span>
                      {scene.title}
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--cf-text-muted)] truncate">
                      {scene.visualDescription || scene.narration || 'No visual notes'}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[var(--cf-primary-text)] shrink-0 tabular-nums">
                    {formatDurationSec(scene.durationSec)}
                  </span>
                </div>
              ))}
              {project.scenes.length > 4 && (
                <div className="pt-2.5 text-xs text-[var(--cf-text-muted)]">
                  +{project.scenes.length - 4} more scene
                  {project.scenes.length - 4 === 1 ? '' : 's'} in Video Studio
                </div>
              )}
            </div>
          )}
        </SectionPanel>

        {/* Linked Planner Items */}
        <SectionPanel
          title="Planner & Schedule"
          subtitle={`${assoc.linkedPlannerItems.length} linked planner item${assoc.linkedPlannerItems.length === 1 ? '' : 's'}`}
          headerAction={
            <button
              type="button"
              onClick={() => onNavigateTool('planner')}
              className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>Open Planner</span>
            </button>
          }
        >
          {assoc.linkedPlannerItems.length === 0 ? (
            <div className="py-3 text-xs text-[var(--cf-text-muted)]">
              No planner entries linked to this project yet. Schedule milestones in Content Planner.
            </div>
          ) : (
            <div className="divide-y divide-[var(--cf-border-subtle)]">
              {assoc.linkedPlannerItems.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                      {item.title}
                    </div>
                    <MetadataRow
                      className="mt-0.5"
                      items={[
                        item.platform,
                        item.status,
                        item.isConfirmedDate ? 'Confirmed' : 'Planned',
                      ]}
                    />
                  </div>
                  <span className="font-mono text-xs text-[var(--cf-primary-text)] shrink-0 tabular-nums">
                    {item.plannedDate}
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        {/* Associated Media Assets */}
        <SectionPanel
          title="Connected Media Assets"
          subtitle={`${assoc.linkedMediaAssets.length} media file${assoc.linkedMediaAssets.length === 1 ? '' : 's'} linked to this project`}
          headerAction={
            <button
              type="button"
              onClick={() => onNavigateTool('media-library')}
              className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
            >
              <ImageIcon className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>Open Media Library</span>
            </button>
          }
        >
          {assoc.linkedMediaAssets.length === 0 ? (
            <div className="py-3 text-xs text-[var(--cf-text-muted)]">
              No media assets assigned to this project yet. Upload or assign files in Media Library.
            </div>
          ) : (
            <div className="divide-y divide-[var(--cf-border-subtle)]">
              {assoc.linkedMediaAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                      {asset.name}
                    </div>
                    <MetadataRow
                      className="mt-0.5"
                      items={[
                        asset.category,
                        asset.formatLabel,
                        asset.sizeLabel,
                      ]}
                    />
                  </div>
                  <span className="font-mono text-xs text-[var(--cf-text-muted)] shrink-0">
                    {asset.id === project.coverAssetId
                      ? 'Cover'
                      : asset.durationOrDimensions || asset.createdAt}
                  </span>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        {/* Associated Ideas */}
        <SectionPanel
          title="Associated Ideas"
          subtitle={`${assoc.linkedIdeas.length} related idea${assoc.linkedIdeas.length === 1 ? '' : 's'} in Idea Lab`}
          headerAction={
            <button
              type="button"
              onClick={() => onNavigateTool('idea-lab')}
              className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
            >
              <Lightbulb className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>Open Idea Lab</span>
            </button>
          }
        >
          {assoc.linkedIdeas.length === 0 ? (
            <div className="py-3 text-xs text-[var(--cf-text-muted)]">
              No related ideas matched for this project. Capture hooks and spin-off concepts in Idea Lab.
            </div>
          ) : (
            <div className="divide-y divide-[var(--cf-border-subtle)]">
              {assoc.linkedIdeas.slice(0, 4).map((idea) => (
                <div key={idea.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                    {idea.title}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--cf-text-muted)] line-clamp-2">
                    {idea.hook || idea.topic}
                  </p>
                </div>
              ))}
            </div>
          )}
        </SectionPanel>

        {/* Design, Review Checklist, Publishing & Analytics Status */}
        <SectionPanel
          title="Design, Review & Publish Readiness"
          subtitle={`${assoc.checklistCompleted}/${assoc.checklistTotal} checklist verified · ${project.publish.publicationStatus}`}
          headerAction={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigateTool('design-studio')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
              >
                <Palette className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                <span>Design</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTool('publish-center')}
                className={`${STUDIO_TOKENS.btnGhost} min-h-[34px] px-2.5 py-1 text-[var(--cf-primary-text)]`}
              >
                <Send className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                <span>Publish</span>
              </button>
            </div>
          }
        >
          <div className="space-y-3.5 text-xs">
            <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--cf-text-muted)]">
                <span>Design Headline ({project.design.aspectRatio})</span>
                <span className="font-mono text-[var(--cf-primary-text)] truncate">
                  {project.design.bgGradient}
                </span>
              </div>
              <div className="mt-1 font-semibold text-[var(--cf-text-primary)]">
                {project.design.headline || 'No design headline configured'}
              </div>
              {project.design.subheadline && (
                <div className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                  {project.design.subheadline}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {checklistEntries.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-2 text-xs"
                >
                  {item.done ? (
                    <Check
                      className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="h-3.5 w-3.5 text-[var(--cf-text-muted)] opacity-50 shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      item.done
                        ? 'text-[var(--cf-text-primary)]'
                        : 'text-[var(--cf-text-muted)]'
                    }
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[var(--cf-text-muted)]">
                <BarChart3
                  className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>
                  {project.status === 'Published'
                    ? 'Logged as Published locally. Record snapshots manually in Analytics Lab.'
                    : 'Not yet published. Complete review checks before logging publication.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTool(STAGE_TO_PAGE.Analytics)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer whitespace-nowrap"
              >
                <span>Analytics Lab</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </SectionPanel>
      </div>

      {onOpenAiTool && (
        <SectionPanel
          title="AI Actions for This Project"
          subtitle="Run centralized Gemini tools with only this project's context attached."
        >
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['hook-generation', 'Generate Hooks'],
                ['script-generation', 'Draft Full Script'],
                ['scene-breakdown', 'Build Scene Breakdown'],
                ['content-review', 'Audit & Review'],
                ['caption-generation', 'Social Captions'],
                ['content-repurposing', 'Repurpose Across Channels'],
              ] as Array<[AiToolId, string]>
            ).map(([toolId, label]) => (
              <button
                key={toolId}
                type="button"
                onClick={() => onOpenAiTool(toolId, project.id)}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <Sparkles
                  className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </SectionPanel>
      )}
    </div>
  );
};
