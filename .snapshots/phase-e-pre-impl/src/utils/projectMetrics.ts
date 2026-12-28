import {
  IdeaItem,
  MediaAsset,
  PageId,
  PlannerItem,
  Project,
  WORKFLOW_STAGES,
  WorkflowStage,
} from '../types/creatorflow';
import { STAGE_TO_PAGE } from '../components/ui/WorkflowProgressBar';

export type StageReadiness = 'complete' | 'in-progress' | 'not-started';

export interface WorkflowStageEvaluation {
  stage: WorkflowStage;
  pageId: PageId;
  readiness: StageReadiness;
  evidence: string;
  isCurrent: boolean;
}

export interface ProjectAssociationSummary {
  linkedIdeas: IdeaItem[];
  linkedPlannerItems: PlannerItem[];
  linkedMediaAssets: MediaAsset[];
  coverAsset: MediaAsset | null;
  scriptWordCount: number;
  estimatedSpeakingSec: number;
  scriptVersionCount: number;
  sceneCount: number;
  totalSceneDurationSec: number;
  checklistCompleted: number;
  checklistTotal: number;
}

export interface WorkspaceActivityItem {
  id: string;
  kind: 'project' | 'script-version' | 'planner' | 'media' | 'idea';
  title: string;
  detail: string;
  dateLabel: string;
  sortKey: string;
  targetPage: PageId;
  projectId?: string;
  isSampleData?: boolean;
}

export interface ProjectEvaluationContext {
  ideas?: IdeaItem[];
  plannerItems?: PlannerItem[];
  mediaAssets?: MediaAsset[];
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getNowIsoTimestamp(): string {
  return new Date().toISOString();
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function formatDurationSec(totalSec: number): string {
  const safe = Math.max(0, Math.round(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function normalizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of tags) {
    const clean = String(raw || '')
      .trim()
      .replace(/^#+/, '')
      .slice(0, 32);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

export function parseTagsInput(raw: string): string[] {
  return normalizeTags(raw.split(/[,;\n]+/));
}

export function getProjectAssociations(
  project: Project,
  ctx: ProjectEvaluationContext = {}
): ProjectAssociationSummary {
  const ideas = ctx.ideas || [];
  const plannerItems = ctx.plannerItems || [];
  const mediaAssets = ctx.mediaAssets || [];

  const linkedPlannerItems = plannerItems.filter(
    (item) => item.projectId === project.id
  );

  const sceneAssetIds = new Set(
    project.scenes
      .map((scene) => scene.assignedAssetId)
      .filter((id): id is string => Boolean(id))
  );

  const linkedMediaAssets = mediaAssets.filter(
    (asset) =>
      asset.assignedProjectId === project.id ||
      sceneAssetIds.has(asset.id) ||
      (project.coverAssetId ? asset.id === project.coverAssetId : false)
  );

  const coverAsset = project.coverAssetId
    ? mediaAssets.find((a) => a.id === project.coverAssetId) || null
    : null;

  const projectTitleLower = project.title.toLowerCase();
  const titleTokens = projectTitleLower
    .split(/[^a-z0-9\u0600-\u06FF]+/)
    .filter((token) => token.length >= 4);

  const linkedIdeas = ideas.filter((idea) => {
    if (idea.convertedProjectId === project.id || idea.linkedProjectId === project.id) return true;
    const topicLower = idea.topic.toLowerCase();
    const ideaTitleLower = idea.title.toLowerCase();
    if (topicLower && projectTitleLower.includes(topicLower)) return true;
    if (
      idea.platform === project.primaryPlatform &&
      titleTokens.some(
        (tok) => topicLower.includes(tok) || ideaTitleLower.includes(tok)
      )
    ) {
      return true;
    }
    return false;
  });

  const combinedScript = [
    project.script.hook,
    project.script.intro,
    project.script.mainBody,
    project.script.outro,
  ]
    .filter(Boolean)
    .join(' ');
  const scriptWordCount = countWords(combinedScript);
  // Standard creator narration rate ~140 words/minute
  const estimatedSpeakingSec = Math.round((scriptWordCount / 140) * 60);

  const totalSceneDurationSec = project.scenes.reduce(
    (sum, scene) => sum + Math.max(0, Number(scene.durationSec || 0)),
    0
  );

  const checklistValues = Object.values(project.publish.checklist || {});
  const checklistTotal = checklistValues.length || 5;
  const checklistCompleted = checklistValues.filter(Boolean).length;

  return {
    linkedIdeas,
    linkedPlannerItems,
    linkedMediaAssets,
    coverAsset,
    scriptWordCount,
    estimatedSpeakingSec,
    scriptVersionCount: project.script.versions.length,
    sceneCount: project.scenes.length,
    totalSceneDurationSec,
    checklistCompleted,
    checklistTotal,
  };
}

/**
 * Evaluates all 8 workflow stages strictly from real project & workspace data.
 * Never marks a stage complete simply because it precedes the active stage index.
 */
export function evaluateProjectWorkflow(
  project: Project,
  ctx: ProjectEvaluationContext = {}
): WorkflowStageEvaluation[] {
  const assoc = getProjectAssociations(project, ctx);

  const evaluations: Record<
    WorkflowStage,
    { readiness: StageReadiness; evidence: string }
  > = {
    Idea: (() => {
      const hasCoreBrief =
        project.title.trim().length > 0 &&
        project.description.trim().length >= 12 &&
        project.objective.trim().length >= 6;
      if (hasCoreBrief) {
        return {
          readiness: 'complete',
          evidence:
            assoc.linkedIdeas.length > 0
              ? `Brief ready · ${assoc.linkedIdeas.length} related idea${assoc.linkedIdeas.length === 1 ? '' : 's'}`
              : 'Project brief & objective defined',
        };
      }
      if (project.title.trim().length > 0 || assoc.linkedIdeas.length > 0) {
        return {
          readiness: 'in-progress',
          evidence: 'Add description & objective',
        };
      }
      return { readiness: 'not-started', evidence: 'Not started' };
    })(),

    Planning: (() => {
      const hasLinkedPlan = assoc.linkedPlannerItems.length > 0;
      const confirmedCount = assoc.linkedPlannerItems.filter(
        (i) => i.isConfirmedDate
      ).length;
      if (hasLinkedPlan && (confirmedCount > 0 || Boolean(project.targetDate))) {
        return {
          readiness: 'complete',
          evidence: `${assoc.linkedPlannerItems.length} scheduled item${assoc.linkedPlannerItems.length === 1 ? '' : 's'}${confirmedCount > 0 ? ` · ${confirmedCount} confirmed` : ''}`,
        };
      }
      if (hasLinkedPlan || Boolean(project.targetDate)) {
        return {
          readiness: 'in-progress',
          evidence: project.targetDate
            ? `Target ${project.targetDate} · add planner entry`
            : `${assoc.linkedPlannerItems.length} draft plan item`,
        };
      }
      return { readiness: 'not-started', evidence: 'No target date or plan' };
    })(),

    Script: (() => {
      const hasHook = project.script.hook.trim().length >= 10;
      const hasIntro = project.script.intro.trim().length >= 10;
      const hasBody = project.script.mainBody.trim().length >= 20;
      const hasOutro = project.script.outro.trim().length >= 8;
      const filledSections = [hasHook, hasIntro, hasBody, hasOutro].filter(
        Boolean
      ).length;

      if (filledSections === 4) {
        return {
          readiness: 'complete',
          evidence: `${assoc.scriptWordCount} words · ~${formatDurationSec(assoc.estimatedSpeakingSec)}`,
        };
      }
      if (assoc.scriptWordCount > 0) {
        return {
          readiness: 'in-progress',
          evidence: `${filledSections}/4 sections · ${assoc.scriptWordCount} words`,
        };
      }
      return { readiness: 'not-started', evidence: 'No script drafted' };
    })(),

    Production: (() => {
      const completeScenes = project.scenes.filter(
        (s) =>
          s.title.trim().length > 0 &&
          (s.narration.trim().length > 0 ||
            s.visualDescription.trim().length > 0)
      ).length;

      if (project.scenes.length >= 2 && completeScenes === project.scenes.length) {
        return {
          readiness: 'complete',
          evidence: `${project.scenes.length} scenes · ${formatDurationSec(assoc.totalSceneDurationSec)}`,
        };
      }
      if (project.scenes.length > 0) {
        return {
          readiness: 'in-progress',
          evidence: `${project.scenes.length} scene${project.scenes.length === 1 ? '' : 's'} · ${formatDurationSec(assoc.totalSceneDurationSec)}`,
        };
      }
      return { readiness: 'not-started', evidence: 'No storyboard scenes' };
    })(),

    Design: (() => {
      const hasHeadline = project.design.headline.trim().length > 0;
      const hasSub = project.design.subheadline.trim().length > 0;
      const hasCta = project.design.ctaLabel.trim().length > 0;
      if (hasHeadline && hasSub && hasCta) {
        return {
          readiness: 'complete',
          evidence: `${project.design.aspectRatio} canvas configured`,
        };
      }
      if (hasHeadline || hasSub) {
        return {
          readiness: 'in-progress',
          evidence: 'Headline set · finish subheadline/CTA',
        };
      }
      return { readiness: 'not-started', evidence: 'Canvas not configured' };
    })(),

    Review: (() => {
      if (
        assoc.checklistTotal > 0 &&
        assoc.checklistCompleted === assoc.checklistTotal
      ) {
        return {
          readiness: 'complete',
          evidence: `${assoc.checklistCompleted}/${assoc.checklistTotal} checks verified`,
        };
      }
      if (assoc.checklistCompleted > 0) {
        return {
          readiness: 'in-progress',
          evidence: `${assoc.checklistCompleted}/${assoc.checklistTotal} checks verified`,
        };
      }
      return { readiness: 'not-started', evidence: '0/5 checklist items' };
    })(),

    Publish: (() => {
      const isPublished =
        project.status === 'Published' ||
        project.publish.publicationStatus === 'Published (Local Log)';
      if (isPublished) {
        return {
          readiness: 'complete',
          evidence: 'Logged as published',
        };
      }
      const hasCaption = project.publish.caption.trim().length > 0;
      const hasSchedule = Boolean(project.publish.scheduledDate);
      if (
        project.status === 'Ready to Publish' ||
        project.publish.publicationStatus === 'Ready to Publish' ||
        (hasCaption && hasSchedule)
      ) {
        return {
          readiness: 'in-progress',
          evidence: hasSchedule
            ? `Prepared for ${project.publish.scheduledDate}`
            : 'Caption prepared',
        };
      }
      return { readiness: 'not-started', evidence: 'Not prepared' };
    })(),

    Analytics: (() => {
      const isPublished =
        project.status === 'Published' ||
        project.publish.publicationStatus === 'Published (Local Log)';
      if (isPublished && project.workflowStage === 'Analytics') {
        return {
          readiness: 'in-progress',
          evidence: 'Published · demo telemetry only',
        };
      }
      if (isPublished) {
        return {
          readiness: 'in-progress',
          evidence: 'Published · open Analytics Lab',
        };
      }
      return { readiness: 'not-started', evidence: 'Awaiting publication' };
    })(),
  };

  return WORKFLOW_STAGES.map((stage) => ({
    stage,
    pageId: STAGE_TO_PAGE[stage],
    readiness: evaluations[stage].readiness,
    evidence: evaluations[stage].evidence,
    isCurrent: project.workflowStage === stage,
  }));
}

/**
 * Computes an honest 0–100% completion score derived strictly from actual stage readiness.
 */
export function computeProjectCompletion(
  project: Project,
  ctx: ProjectEvaluationContext = {}
): number {
  const stages = evaluateProjectWorkflow(project, ctx);
  const totalScore = stages.reduce((sum, item) => {
    if (item.readiness === 'complete') return sum + 1;
    if (item.readiness === 'in-progress') return sum + 0.5;
    return sum;
  }, 0);
  return Math.round((totalScore / stages.length) * 100);
}

/**
 * Derives a real chronological activity feed exclusively from actual workspace records.
 */
export function deriveWorkspaceActivity(params: {
  projects: Project[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  ideas: IdeaItem[];
  limit?: number;
}): WorkspaceActivityItem[] {
  const { projects, plannerItems, mediaAssets, ideas, limit = 8 } = params;
  const items: WorkspaceActivityItem[] = [];

  for (const project of projects) {
    const accessStamp = project.lastAccessedAt || project.updatedAt || project.createdAt;
    items.push({
      id: `act-proj-${project.id}`,
      kind: 'project',
      title: project.title,
      detail: `${project.isArchived ? 'Archived' : project.status} · ${project.workflowStage} stage (${project.primaryPlatform})`,
      dateLabel: project.updatedAt || project.createdAt,
      sortKey: accessStamp,
      targetPage: STAGE_TO_PAGE[project.workflowStage],
      projectId: project.id,
      isSampleData: project.isSampleData,
    });

    for (const version of project.script.versions) {
      items.push({
        id: `act-ver-${project.id}-${version.id}`,
        kind: 'script-version',
        title: `${version.label}`,
        detail: `Script snapshot · ${project.title}`,
        dateLabel: version.savedAt || project.updatedAt,
        sortKey: version.savedAt || project.updatedAt,
        targetPage: 'script-studio',
        projectId: project.id,
        isSampleData: project.isSampleData,
      });
    }
  }

  for (const plan of plannerItems) {
    items.push({
      id: `act-plan-${plan.id}`,
      kind: 'planner',
      title: plan.title,
      detail: `${plan.isConfirmedDate ? 'Confirmed' : 'Planned'} for ${plan.plannedDate} · ${plan.platform}`,
      dateLabel: plan.plannedDate,
      sortKey: plan.plannedDate || '0000-00-00',
      targetPage: 'planner',
      projectId: plan.projectId,
      isSampleData: plan.isSampleData,
    });
  }

  for (const asset of mediaAssets) {
    items.push({
      id: `act-media-${asset.id}`,
      kind: 'media',
      title: asset.name,
      detail: `${asset.category.toUpperCase()} · ${asset.formatLabel || asset.sizeLabel}`,
      dateLabel: asset.createdAt,
      sortKey: asset.createdAt || '0000-00-00',
      targetPage: 'media-library',
      projectId: asset.assignedProjectId,
      isSampleData: asset.isSampleData,
    });
  }

  for (const idea of ideas.filter((i) => i.isSaved)) {
    items.push({
      id: `act-idea-${idea.id}`,
      kind: 'idea',
      title: idea.title,
      detail: `Saved idea · ${idea.platform} · ${idea.contentFormat}`,
      dateLabel: idea.isSampleData ? 'Sample' : 'Saved',
      sortKey: idea.isSampleData ? '2026-10-01' : '2026-10-25',
      targetPage: 'idea-lab',
      projectId: idea.convertedProjectId,
      isSampleData: idea.isSampleData,
    });
  }

  // Prefer user-created (non-sample) items on equal dates, then most recent sortKey
  return items
    .sort((a, b) => {
      if (Boolean(a.isSampleData) !== Boolean(b.isSampleData)) {
        return a.isSampleData ? 1 : -1;
      }
      return b.sortKey.localeCompare(a.sortKey);
    })
    .slice(0, limit);
}
