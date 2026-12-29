import React from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, CircleDot } from 'lucide-react';
import {
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  WORKFLOW_STAGES,
  WorkflowStage,
} from '../../types/creatorflow';
import {
  computeProjectCompletion,
  evaluateProjectWorkflow,
} from '../../utils/projectMetrics';
import { useI18n } from '../../i18n';
import {
  CREATIVE_ACCENT_TOKENS,
  ICON_STROKE_WIDTH,
  STAGE_ACCENT_MAP,
  STUDIO_TOKENS,
} from '../../styles/designTokens';
import { LottieMotionBadge } from '../visuals/LottieMotionBadge';

interface WorkflowProgressBarProps {
  projects: Project[];
  activeProject: Project;
  onSelectProject: (projectId: string) => void;
  onChangeStage: (stage: WorkflowStage) => void;
  onNavigateStagePage: (page: PageId) => void;
  plannerItems?: PlannerItem[];
  mediaAssets?: MediaAsset[];
  ideas?: IdeaItem[];
}

export const STAGE_TO_PAGE: Record<WorkflowStage, PageId> = {
  Idea: 'idea-lab',
  Planning: 'planner',
  Script: 'script-studio',
  Production: 'video-studio',
  Design: 'design-studio',
  Review: 'publish-center',
  Publish: 'publish-center',
  Analytics: 'analytics',
};

export const WorkflowProgressBar: React.FC<WorkflowProgressBarProps> = ({
  projects,
  activeProject,
  onSelectProject,
  onChangeStage,
  onNavigateStagePage,
  plannerItems,
  mediaAssets,
  ideas,
}) => {
  const { isRtl, dict, formatNumber, getStageLabel, getStatusLabel } = useI18n();
  const currentIdx = WORKFLOW_STAGES.indexOf(activeProject.workflowStage);
  const prevStage = currentIdx > 0 ? WORKFLOW_STAGES[currentIdx - 1] : null;
  const nextStage =
    currentIdx < WORKFLOW_STAGES.length - 1
      ? WORKFLOW_STAGES[currentIdx + 1]
      : null;

  const evalContext = { plannerItems, mediaAssets, ideas };
  const stageEvaluations = evaluateProjectWorkflow(activeProject, evalContext);
  const realCompletion = computeProjectCompletion(activeProject, evalContext);
  const completedCount = stageEvaluations.filter(
    (s) => s.readiness === 'complete'
  ).length;

  const selectableProjects = projects.filter(
    (p) => !p.isArchived || p.id === activeProject.id
  );

  const handleStageSelect = (stage: WorkflowStage) => {
    onChangeStage(stage);
    onNavigateStagePage(STAGE_TO_PAGE[stage]);
  };

  return (
    <section
      aria-label={isRtl ? 'شريط مراحل عمل المشروع' : 'Shared Project Workflow Progress'}
      data-cf-ui="true"
      className={`relative overflow-hidden ${STUDIO_TOKENS.surfacePrimary} p-4 sm:p-5 space-y-4 max-w-full min-w-0`}
    >
      {/* Animated Multi-Accent Top Pipeline Progress Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[3px] bg-[var(--cf-bg-surface)]"
      >
        <motion.div
          initial={false}
          animate={{ width: `${Math.max(8, realCompletion)}%` }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="h-full cf-brand-surface"
        />
      </div>

      {/* Top Row: Active Project Selector + Metadata + Prev/Next Stage Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-[var(--cf-border-subtle)] min-w-0">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-accent-text)] whitespace-nowrap shrink-0">
            <LottieMotionBadge
              preset="pipeline"
              accent={STAGE_ACCENT_MAP[activeProject.workflowStage]}
              size={22}
            />
            <span>{dict.workflowBar.activeProject}</span>
          </div>

          <select
            aria-label={isRtl ? 'اختر المشروع النشط' : 'Select active project'}
            value={activeProject.id}
            onChange={(e) => onSelectProject(e.target.value)}
            className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-text-primary)] focus:border-[var(--cf-border-focus)] focus:outline-none w-full sm:w-auto sm:max-w-xs min-h-[38px] min-w-0"
          >
            {selectableProjects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.title} ({proj.primaryPlatform})
              </option>
            ))}
          </select>

          <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-xs text-[var(--cf-text-muted)] min-w-0">
            <span>{activeProject.projectType}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{activeProject.aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[var(--cf-text-secondary)]">
              {getStatusLabel(activeProject.status)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-[var(--cf-primary-text)] font-medium">
              {formatNumber(realCompletion)}% ({formatNumber(completedCount)}/8{' '}
              {dict.workflowBar.verifiedStages})
            </span>
          </div>
        </div>

        {/* Contextual Earlier / Next Stage Navigation */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {prevStage && (
            <button
              type="button"
              onClick={() => handleStageSelect(prevStage)}
              className={`${STUDIO_TOKENS.btnSecondary} min-h-[36px] py-1.5 px-3`}
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              <span>
                {dict.workflowBar.returnTo} {getStageLabel(prevStage, true)}
              </span>
            </button>
          )}
          {nextStage && (
            <button
              type="button"
              onClick={() => handleStageSelect(nextStage)}
              className={`${STUDIO_TOKENS.btnPrimary} min-h-[36px] py-1.5 px-3.5`}
            >
              <span>
                {dict.workflowBar.advanceTo} {getStageLabel(nextStage, true)}
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 rtl:rotate-180"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {/* 8-Stage Connected Data-Backed Pipeline Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 min-w-0">
        {stageEvaluations.map((ev, idx) => {
          const isCurrent = ev.isCurrent;
          const isComplete = ev.readiness === 'complete';
          const isInProgress = ev.readiness === 'in-progress';
          const stageLabel = getStageLabel(ev.stage, true);
          const stageAccent = CREATIVE_ACCENT_TOKENS[STAGE_ACCENT_MAP[ev.stage]];
          return (
            <motion.button
              key={ev.stage}
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => handleStageSelect(ev.stage)}
              aria-current={isCurrent ? 'step' : undefined}
              title={`${stageLabel}: ${ev.evidence}`}
              className={`group flex items-center justify-between gap-1.5 rounded-[var(--cf-radius-md)] px-2.5 sm:px-3 py-2 text-start text-xs font-medium transition-colors border min-w-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                isCurrent
                  ? `${stageAccent.softSurface} font-semibold shadow-[var(--cf-shadow-xs)]`
                  : isComplete
                  ? 'bg-[var(--cf-bg-elevated)] border-[var(--cf-success-border)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                  : isInProgress
                  ? 'bg-[var(--cf-bg-elevated)] border-[var(--cf-border-default)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                  : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${stageAccent.dot}`}
                />
                <span className="font-mono text-[10px] opacity-65">
                  0{idx + 1}.
                </span>
                <span className="truncate">{stageLabel}</span>
              </span>
              {isComplete ? (
                <Check
                  className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-label={dict.workflowBar.completedLabel}
                />
              ) : isInProgress ? (
                <CircleDot
                  className={`h-3 w-3 shrink-0 ${stageAccent.icon}`}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-label={dict.workflowBar.inProgressLabel}
                />
              ) : null}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
};
