import type {
  IdeaItem,
  MediaAsset,
  PlannerItem,
  Project,
} from '../types/creatorflow';
import type {
  AiContextScope,
  AiProjectContextPayload,
} from '../types/ai';
import { getProjectAssociations } from '../utils/projectMetrics';

export interface BuiltProjectContextResult {
  payload: AiProjectContextPayload | null;
  includedSections: string[];
  estimatedTokens: number;
  summaryLabel: string;
}

export function estimateClientTokens(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return Math.max(1, Math.ceil(clean.length / 4));
}

/**
 * Builds an explicit, owner-scoped single-project context payload.
 * Never includes unrelated projects or raw workspace state.
 */
export function buildScopedProjectContext(params: {
  project: Project | null;
  scope: AiContextScope;
  ideas?: IdeaItem[];
  plannerItems?: PlannerItem[];
  mediaAssets?: MediaAsset[];
}): BuiltProjectContextResult {
  const { project, scope, ideas = [], plannerItems = [], mediaAssets = [] } = params;

  if (!project) {
    return {
      payload: null,
      includedSections: [],
      estimatedTokens: 0,
      summaryLabel: 'No project context attached (general workspace mode)',
    };
  }

  const assoc = getProjectAssociations(project, {
    ideas,
    plannerItems,
    mediaAssets,
  });

  const includedSections: string[] = [];

  const payload: AiProjectContextPayload = {
    projectId: project.id,
    title: project.title,
    projectType: project.projectType,
    contentFormat: project.contentFormat,
    primaryPlatform: project.primaryPlatform,
    language: project.language,
    aspectRatio: project.aspectRatio,
    status: project.status,
    workflowStage: project.workflowStage,
  };

  if (scope.includeBrief) {
    payload.description = project.description;
    payload.targetAudience = project.targetAudience;
    payload.objective = project.objective;
    payload.tone = project.tone;
    payload.targetDate = project.targetDate || undefined;
    payload.tags = project.tags && project.tags.length > 0 ? project.tags.slice(0, 10) : undefined;
    includedSections.push('Brief & Audience');
  }

  if (scope.includeScript && assoc.scriptWordCount > 0) {
    payload.script = {
      hook: project.script.hook || undefined,
      intro: project.script.intro || undefined,
      mainBody: project.script.mainBody || undefined,
      outro: project.script.outro || undefined,
      wordCount: assoc.scriptWordCount,
    };
    includedSections.push(`Script (${assoc.scriptWordCount}w)`);
  }

  if (scope.includeScenes && project.scenes.length > 0) {
    payload.scenes = project.scenes.slice(0, 10).map((s) => ({
      order: s.order,
      title: s.title,
      durationSec: s.durationSec,
      narration: s.narration || undefined,
      visualDescription: s.visualDescription || undefined,
    }));
    includedSections.push(`${project.scenes.length} Scene${project.scenes.length === 1 ? '' : 's'}`);
  }

  if (scope.includePlanner && assoc.linkedPlannerItems.length > 0) {
    payload.plannerItems = assoc.linkedPlannerItems.slice(0, 8).map((p) => ({
      title: p.title,
      plannedDate: p.plannedDate,
      platform: p.platform,
      status: p.status,
      isConfirmedDate: p.isConfirmedDate,
    }));
    includedSections.push(
      `${assoc.linkedPlannerItems.length} Planner Item${assoc.linkedPlannerItems.length === 1 ? '' : 's'}`
    );
  }

  if (scope.includeIdeas && assoc.linkedIdeas.length > 0) {
    payload.ideas = assoc.linkedIdeas.slice(0, 6).map((i) => ({
      title: i.title,
      topic: i.topic,
      hook: i.hook,
    }));
    includedSections.push(
      `${assoc.linkedIdeas.length} Idea${assoc.linkedIdeas.length === 1 ? '' : 's'}`
    );
  }

  if (scope.includeMediaMetadata && assoc.linkedMediaAssets.length > 0) {
    payload.mediaMetadata = assoc.linkedMediaAssets.slice(0, 10).map((m) => ({
      name: m.name,
      category: m.category,
      formatLabel: m.formatLabel,
      durationOrDimensions: m.durationOrDimensions,
    }));
    includedSections.push(
      `${assoc.linkedMediaAssets.length} Media Asset${assoc.linkedMediaAssets.length === 1 ? '' : 's'}`
    );
  }

  if (includedSections.length === 0) {
    includedSections.push('Core Project Identity');
  }

  const estimatedTokens = estimateClientTokens(JSON.stringify(payload));
  const summaryLabel = `${project.title} · ${includedSections.join(', ')} · ~${estimatedTokens} est. tokens`;

  return {
    payload,
    includedSections,
    estimatedTokens,
    summaryLabel,
  };
}
