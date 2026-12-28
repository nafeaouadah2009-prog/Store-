import type {
  ContentFormat,
  ContentPlatform,
  IdeaCollection,
  IdeaEvaluation,
  IdeaItem,
  IdeaResearchData,
  IdeaStatus,
  PlannerItem,
  Project,
  ResearchClaimStatus,
  ResearchSourceType,
  VideoScene,
} from '../types/creatorflow';
import type { AiGeneratedIdeaDraft } from '../types/ai';
import { getTodayIsoDate } from './projectMetrics';

export const IDEA_ANALYTICAL_DISCLAIMER =
  'Analytical aid only — criterion scores reflect structural clarity and editorial alignment, not a prediction of future views, engagement, or algorithmic performance.';

export const IDEA_STATUS_META: Record<
  IdeaStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: 'Draft',
    badgeClass:
      'bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] border-[var(--cf-border-default)]',
  },
  developing: {
    label: 'Developing',
    badgeClass:
      'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border-[var(--cf-primary-border)]',
  },
  researched: {
    label: 'Researched',
    badgeClass:
      'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]',
  },
  ready: {
    label: 'Ready',
    badgeClass:
      'bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] border-[var(--cf-success-border)]',
  },
  converted: {
    label: 'Converted',
    badgeClass:
      'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border-[var(--cf-primary-border)]',
  },
  archived: {
    label: 'Archived',
    badgeClass:
      'bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] border-[var(--cf-border-subtle)]',
  },
};

export const RESEARCH_SOURCE_TYPE_LABELS: Record<ResearchSourceType, string> = {
  article: 'Article / Essay',
  video: 'Video / Talk',
  paper: 'Paper / Study',
  report: 'Industry Report',
  interview: 'Interview / Primary',
  dataset: 'Dataset / Benchmark',
  other: 'Other Reference',
};

export const RESEARCH_CLAIM_STATUS_META: Record<
  ResearchClaimStatus,
  { label: string; badgeClass: string }
> = {
  unverified: {
    label: 'Unverified',
    badgeClass:
      'bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border-[var(--cf-warning-border)]',
  },
  'needs-source': {
    label: 'Needs Source',
    badgeClass:
      'bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border-[var(--cf-warning-border)]',
  },
  verified: {
    label: 'Verified',
    badgeClass:
      'bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] border-[var(--cf-success-border)]',
  },
  disputed: {
    label: 'Disputed',
    badgeClass:
      'bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border-[var(--cf-danger-border)]',
  },
};

export const COLLECTION_COLOR_CLASSES: Record<
  IdeaCollection['color'],
  { dot: string; activeBg: string }
> = {
  cyan: {
    dot: 'bg-cyan-500',
    activeBg:
      'bg-[var(--cf-info-soft)] border-[var(--cf-info-border)] text-[var(--cf-info-text)]',
  },
  violet: {
    dot: 'bg-indigo-500',
    activeBg:
      'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]',
  },
  emerald: {
    dot: 'bg-emerald-500',
    activeBg:
      'bg-[var(--cf-success-soft)] border-[var(--cf-success-border)] text-[var(--cf-success-text)]',
  },
  amber: {
    dot: 'bg-amber-500',
    activeBg:
      'bg-[var(--cf-warning-soft)] border-[var(--cf-warning-border)] text-[var(--cf-warning-text)]',
  },
  rose: {
    dot: 'bg-rose-500',
    activeBg:
      'bg-[var(--cf-danger-soft)] border-[var(--cf-danger-border)] text-[var(--cf-danger-text)]',
  },
  slate: {
    dot: 'bg-slate-400',
    activeBg:
      'bg-[var(--cf-bg-hover)] border-[var(--cf-border-strong)] text-[var(--cf-text-primary)]',
  },
};

export const INITIAL_SAMPLE_IDEA_COLLECTIONS: IdeaCollection[] = [
  {
    id: 'col-flagship',
    name: 'Flagship Series',
    description: 'Deep-dive YouTube and newsletter pillar concepts.',
    color: 'cyan',
    createdAt: '2026-10-15',
    updatedAt: '2026-10-24',
  },
  {
    id: 'col-shortform',
    name: 'Short-Form Hooks',
    description: 'High-retention Reels, Shorts, and TikTok angles.',
    color: 'violet',
    createdAt: '2026-10-16',
    updatedAt: '2026-10-24',
  },
  {
    id: 'col-arabic',
    name: 'Arabic Strategy',
    description: 'Bilingual & Arabic creator workflow topics.',
    color: 'emerald',
    createdAt: '2026-10-18',
    updatedAt: '2026-10-24',
  },
];

export function createEmptyResearchData(): IdeaResearchData {
  return {
    notes: '',
    questions: [],
    claims: [],
    sources: [],
  };
}

export function getIdeaStatus(idea: IdeaItem): IdeaStatus {
  if (idea.status) return idea.status;
  if (idea.convertedProjectId) return 'converted';
  if (
    idea.research &&
    (idea.research.sources.length > 0 || idea.research.notes.trim().length > 0)
  ) {
    return 'researched';
  }
  if (idea.suggestedOutline.length > 0 && idea.hook.trim().length > 0) {
    return 'developing';
  }
  return 'draft';
}

export function normalizeIdeaItem(idea: IdeaItem): IdeaItem {
  const today = getTodayIsoDate();
  return {
    ...idea,
    description: idea.description ?? '',
    coreConcept: idea.coreConcept ?? idea.goal ?? '',
    problemOrValue: idea.problemOrValue ?? '',
    contentAngle: idea.contentAngle ?? '',
    cta: idea.cta ?? '',
    tone: idea.tone ?? '',
    tags: Array.isArray(idea.tags) ? idea.tags : [],
    nextSteps: Array.isArray(idea.nextSteps) ? idea.nextSteps : [],
    status: getIdeaStatus(idea),
    collectionId: idea.collectionId ?? null,
    linkedProjectId: idea.linkedProjectId ?? idea.convertedProjectId ?? null,
    notes: idea.notes ?? '',
    hooks: Array.isArray(idea.hooks) ? idea.hooks : [],
    variations: Array.isArray(idea.variations) ? idea.variations : [],
    aiSuggestions: Array.isArray(idea.aiSuggestions) ? idea.aiSuggestions : [],
    evaluation: idea.evaluation ?? null,
    research: idea.research
      ? {
          notes: idea.research.notes || '',
          questions: Array.isArray(idea.research.questions)
            ? idea.research.questions
            : [],
          claims: Array.isArray(idea.research.claims) ? idea.research.claims : [],
          sources: Array.isArray(idea.research.sources) ? idea.research.sources : [],
          lastUpdatedAt: idea.research.lastUpdatedAt,
        }
      : createEmptyResearchData(),
    conversionLog: Array.isArray(idea.conversionLog) ? idea.conversionLog : [],
    createdAt: idea.createdAt || today,
    updatedAt: idea.updatedAt || idea.createdAt || today,
  };
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function coerceContentFormat(raw?: string): ContentFormat {
  const v = (raw || '').toLowerCase();
  if (v.includes('short') || v.includes('vertical') || v.includes('reel') || v.includes('tiktok')) {
    return 'Short-form Vertical';
  }
  if (v.includes('carousel') || v.includes('thread')) return 'Carousel / Thread';
  if (v.includes('article') || v.includes('newsletter') || v.includes('blog') || v.includes('essay')) {
    return 'Editorial Article';
  }
  if (v.includes('audio') || v.includes('podcast')) return 'Audio Episode';
  if (v.includes('visual') || v.includes('graphic') || v.includes('infographic')) {
    return 'Social Visual';
  }
  return 'Long-form Video';
}

export function createIdeaFromAiDraft(params: {
  draft: AiGeneratedIdeaDraft;
  topic: string;
  platform: ContentPlatform;
  language: IdeaItem['language'];
  tone?: string;
  objective?: string;
  experienceLevel?: string;
  collectionId?: string | null;
  linkedProjectId?: string | null;
  isSaved?: boolean;
}): IdeaItem {
  const today = getTodayIsoDate();
  return normalizeIdeaItem({
    id: `idea-ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: params.draft.title,
    topic: params.topic || params.draft.tags[0] || 'Creator Strategy',
    targetAudience: params.draft.targetAudience,
    goal: params.objective || params.draft.problemOrValue,
    platform: params.platform,
    language: params.language,
    contentFormat: coerceContentFormat(params.draft.contentFormat),
    hook: params.draft.hook,
    suggestedOutline: params.draft.suggestedOutline,
    isSaved: Boolean(params.isSaved),
    isSampleData: false,
    description: params.draft.problemOrValue,
    coreConcept: params.draft.coreConcept,
    problemOrValue: params.draft.problemOrValue,
    contentAngle: params.draft.contentAngle,
    cta: params.draft.cta,
    tone: params.tone || '',
    experienceLevel: params.experienceLevel || '',
    tags: params.draft.tags,
    nextSteps: params.draft.nextSteps,
    status: 'draft',
    collectionId: params.collectionId ?? null,
    linkedProjectId: params.linkedProjectId ?? null,
    createdAt: today,
    updatedAt: today,
  });
}

export type IdeaWorkspaceView =
  | 'all'
  | 'saved'
  | 'recent'
  | 'draft'
  | 'archived'
  | 'collection';

export type IdeaSortOption = 'updated' | 'newest' | 'title' | 'score' | 'status';

export interface IdeaFilterParams {
  view: IdeaWorkspaceView;
  collectionId?: string | null;
  search?: string;
  platform?: ContentPlatform | 'all';
  status?: IdeaStatus | 'all';
  projectId?: string | 'all' | 'unlinked';
  tag?: string | 'all';
  sortBy?: IdeaSortOption;
}

export function filterAndSortIdeas(
  ideas: IdeaItem[],
  params: IdeaFilterParams
): IdeaItem[] {
  const normalized = ideas.map(normalizeIdeaItem);
  const query = (params.search || '').trim().toLowerCase();

  let list = normalized.filter((idea) => {
    const st = getIdeaStatus(idea);

    // View filter
    if (params.view === 'archived') {
      if (st !== 'archived') return false;
    } else {
      // Non-archived views hide archived ideas unless explicitly filtering status=archived
      if (st === 'archived' && params.status !== 'archived') return false;
    }

    if (params.view === 'saved' && !idea.isSaved) return false;
    if (params.view === 'draft' && st !== 'draft') return false;
    if (params.view === 'recent') {
      const hasDevelopment =
        st !== 'draft' ||
        Boolean(idea.evaluation) ||
        (idea.aiSuggestions && idea.aiSuggestions.length > 0) ||
        (idea.research &&
          (idea.research.sources.length > 0 ||
            idea.research.questions.length > 0 ||
            idea.research.notes.trim().length > 0));
      if (!hasDevelopment) return false;
    }
    if (params.view === 'collection' && params.collectionId) {
      if (idea.collectionId !== params.collectionId) return false;
    }

    if (params.platform && params.platform !== 'all' && idea.platform !== params.platform) {
      return false;
    }
    if (params.status && params.status !== 'all' && st !== params.status) {
      return false;
    }
    if (params.projectId && params.projectId !== 'all') {
      const linked = idea.linkedProjectId || idea.convertedProjectId || null;
      if (params.projectId === 'unlinked') {
        if (linked) return false;
      } else if (linked !== params.projectId) {
        return false;
      }
    }
    if (params.tag && params.tag !== 'all') {
      if (!(idea.tags || []).includes(params.tag)) return false;
    }

    if (query) {
      const haystack = [
        idea.title,
        idea.topic,
        idea.description,
        idea.coreConcept,
        idea.contentAngle,
        idea.problemOrValue,
        idea.hook,
        idea.targetAudience,
        idea.goal,
        idea.notes,
        idea.research?.notes,
        ...(idea.tags || []),
        ...(idea.suggestedOutline || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  const sortBy = params.sortBy || 'updated';
  const statusRank: Record<IdeaStatus, number> = {
    ready: 1,
    researched: 2,
    developing: 3,
    draft: 4,
    converted: 5,
    archived: 6,
  };

  list = [...list].sort((a, b) => {
    switch (sortBy) {
      case 'title':
        return a.title.localeCompare(b.title);
      case 'newest':
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      case 'score':
        return (b.evaluation?.overallScore ?? -1) - (a.evaluation?.overallScore ?? -1);
      case 'status':
        return statusRank[getIdeaStatus(a)] - statusRank[getIdeaStatus(b)];
      case 'updated':
      default:
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    }
  });

  return list;
}

/**
 * Safely deletes a collection WITHOUT ever deleting its associated ideas.
 * All ideas assigned to the removed collection are preserved with collectionId = null.
 */
export function removeCollectionSafely(
  collections: IdeaCollection[],
  ideas: IdeaItem[],
  collectionId: string
): {
  collections: IdeaCollection[];
  ideas: IdeaItem[];
  unassignedCount: number;
} {
  let unassignedCount = 0;
  const nextCollections = collections.filter((c) => c.id !== collectionId);
  const nextIdeas = ideas.map((idea) => {
    if (idea.collectionId === collectionId) {
      unassignedCount += 1;
      return { ...idea, collectionId: null };
    }
    return idea;
  });
  return {
    collections: nextCollections,
    ideas: nextIdeas,
    unassignedCount,
  };
}

export function buildIdeaResearchSummary(research?: IdeaResearchData): string {
  if (!research) return 'No recorded sources or research notes yet.';
  const verifiedClaims = research.claims.filter((c) => c.status === 'verified').length;
  const openClaims = research.claims.filter(
    (c) => c.status === 'unverified' || c.status === 'needs-source'
  ).length;
  const openQuestions = research.questions.filter((q) => !q.answered).length;
  return `${research.sources.length} recorded source(s), ${verifiedClaims} verified claim(s), ${openClaims} claim(s) still needing verification, ${openQuestions} open question(s).`;
}

export function createManualEvaluation(
  criteria: IdeaEvaluation['criteria'],
  summary: string
): IdeaEvaluation {
  const overallScore = Number(
    (criteria.reduce((sum, c) => sum + c.score, 0) / Math.max(1, criteria.length)).toFixed(1)
  );
  return {
    criteria,
    overallScore,
    summary: summary.trim() || 'Manual creator evaluation saved.',
    strengths: criteria
      .filter((c) => c.score >= 4)
      .map((c) => `${c.label} (${c.score}/5): ${c.rationale || 'Strong alignment.'}`),
    weaknesses: criteria
      .filter((c) => c.score <= 2)
      .map((c) => `${c.label} (${c.score}/5): ${c.rationale || 'Needs strengthening.'}`),
    risks: [],
    improvementSuggestions: criteria
      .filter((c) => c.score <= 3)
      .map((c) => `Strengthen ${c.label.toLowerCase()} before production.`),
    evaluatedAt: new Date().toISOString(),
    evaluatedBy: 'manual',
    disclaimer: IDEA_ANALYTICAL_DISCLAIMER,
  };
}

// ---------------- Conversion Builders (All 5 Workflows) ----------------

export function buildProjectFromIdea(idea: IdeaItem): Project {
  const norm = normalizeIdeaItem(idea);
  const today = getTodayIsoDate();
  const cleanTitle = norm.title.replace(/\s*\(Demo Idea\)\s*/gi, '').trim();
  const isShort = norm.contentFormat === 'Short-form Vertical';
  const outlineSteps =
    norm.suggestedOutline.length > 0
      ? norm.suggestedOutline
      : ['Setup & core problem', 'Key walkthrough', 'Practical takeaway & CTA'];

  const researchNoteBlock =
    norm.research && (norm.research.notes.trim() || norm.research.sources.length > 0)
      ? `\n\n[Research Context]\n${norm.research.notes.trim()}${
          norm.research.sources.length > 0
            ? `\nSources (${norm.research.sources.length}): ${norm.research.sources
                .map((s) => s.title)
                .join(', ')}`
            : ''
        }`
      : '';

  return {
    id: `proj-from-idea-${Date.now()}`,
    title: cleanTitle,
    description:
      (norm.description || norm.coreConcept || `Initialized from Idea Lab topic: ${norm.topic}`) +
      researchNoteBlock,
    projectType: isShort ? 'Shorts / Reels' : 'Explainer',
    targetAudience: norm.targetAudience || 'Digital creators',
    objective: norm.goal || norm.problemOrValue || 'Audience value & retention',
    primaryPlatform: norm.platform,
    contentFormat: norm.contentFormat,
    language: norm.language,
    tone: norm.tone || 'Structured, insightful, practical',
    targetDuration: isShort ? '01:00' : '08:30',
    aspectRatio: isShort ? '9:16' : '16:9',
    status: 'In Progress',
    workflowStage: 'Script',
    targetDate: '',
    createdAt: today,
    updatedAt: today,
    draftCount: 1,
    completionPercent: 35,
    thumbnailGradient: 'from-cyan-600/40 via-indigo-900/50 to-violet-600/30',
    script: buildScriptPayloadFromIdea(norm),
    scenes: buildScenesFromIdea(norm),
    captionStyle: {
      fontSize: 'md',
      position: 'bottom',
      highContrastBg: true,
    },
    design: {
      templateId: 'tpl-social-1',
      headline: cleanTitle,
      subheadline: norm.problemOrValue || norm.goal || norm.topic,
      ctaLabel: norm.cta || 'Watch Full Breakdown →',
      aspectRatio: isShort ? '9:16' : '16:9',
      bgGradient: 'violet-indigo',
      accentColor: '#22D3EE',
      textAlign: 'left',
      fontStyle: 'editorial',
      paddingScale: 'balanced',
    },
    publish: {
      caption: [norm.hook, norm.coreConcept, norm.cta].filter(Boolean).join('\n\n'),
      hashtags:
        norm.tags && norm.tags.length > 0
          ? norm.tags.map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`))
          : ['#CreatorFlow'],
      scheduledDate: '',
      scheduledTime: '14:00',
      isConfirmedDate: false,
      publicationStatus: 'Draft',
      checklist: {
        hookVerified: Boolean(norm.hook.trim()),
        captionsReviewed: false,
        aspectRatioChecked: true,
        thumbnailSelected: false,
        metadataComplete: true,
      },
    },
    tags: norm.tags || [],
    isSampleData: false,
    lastAccessedAt: new Date().toISOString(),
  };
}

export function buildScriptPayloadFromIdea(idea: IdeaItem): Project['script'] {
  const norm = normalizeIdeaItem(idea);
  const outlineBody =
    norm.suggestedOutline.length > 0
      ? norm.suggestedOutline.map((step, i) => `${i + 1}. ${step}`).join('\n\n')
      : norm.coreConcept || norm.description || '';

  return {
    hook: norm.hook || `Opening hook for ${norm.title}`,
    intro: [
      norm.coreConcept,
      norm.targetAudience ? `Built for ${norm.targetAudience}.` : '',
      norm.problemOrValue ? `Core value: ${norm.problemOrValue}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    mainBody: outlineBody,
    outro: norm.cta || `Follow for more on ${norm.topic || norm.title}.`,
    versions: [],
  };
}

export function buildScenesFromIdea(idea: IdeaItem): VideoScene[] {
  const norm = normalizeIdeaItem(idea);
  const steps =
    norm.suggestedOutline.length > 0
      ? norm.suggestedOutline
      : [norm.hook || norm.title, norm.coreConcept || 'Main breakdown', norm.cta || 'Closing CTA'];
  const isShort = norm.contentFormat === 'Short-form Vertical';
  const baseDur = isShort ? 10 : 25;

  return steps.map((step, idx) => ({
    id: `scene-idea-${Date.now()}-${idx + 1}`,
    order: idx + 1,
    title: `Scene ${idx + 1}: ${step.slice(0, 64)}`,
    narration: idx === 0 && norm.hook ? norm.hook : step,
    visualDescription:
      idx === 0
        ? `Opening frame (${norm.platform}) introducing the hook with crisp kinetic text.`
        : `Visual beat illustrating: ${step}`,
    durationSec: baseDur,
    notes: norm.contentAngle ? `Angle: ${norm.contentAngle}` : 'From Idea Lab outline',
    captionText: step.slice(0, 80),
  }));
}

export function buildPlannerItemFromIdea(
  idea: IdeaItem,
  targetProjectId?: string
): Omit<PlannerItem, 'id'> {
  const norm = normalizeIdeaItem(idea);
  const today = getTodayIsoDate();
  const cleanTitle = norm.title.replace(/\s*\(Demo Idea\)\s*/gi, '').trim();
  const researchCount = norm.research?.sources.length || 0;
  return {
    projectId: targetProjectId || norm.linkedProjectId || norm.convertedProjectId || undefined,
    title: cleanTitle,
    objective: norm.goal || norm.problemOrValue || norm.coreConcept || '',
    platform: norm.platform,
    contentFormat: norm.contentFormat,
    status: 'Draft',
    plannedDate: today,
    plannedTime: '14:00',
    isConfirmedDate: false,
    weekLabel: 'Upcoming',
    notes: [
      norm.hook ? `Hook: ${norm.hook}` : '',
      norm.cta ? `CTA: ${norm.cta}` : '',
      researchCount > 0 ? `Research: ${researchCount} recorded source(s)` : '',
    ]
      .filter(Boolean)
      .join(' · '),
    isSampleData: false,
  };
}

export function buildContentBriefMarkdown(idea: IdeaItem): string {
  const norm = normalizeIdeaItem(idea);
  const lines: string[] = [
    `# Content Brief: ${norm.title}`,
    `- Platform: ${norm.platform} · Format: ${norm.contentFormat} · Language: ${norm.language}`,
    norm.targetAudience ? `- Target Audience: ${norm.targetAudience}` : '',
    norm.goal ? `- Objective: ${norm.goal}` : '',
    norm.contentAngle ? `- Editorial Angle: ${norm.contentAngle}` : '',
    norm.coreConcept ? `\n## Core Concept\n${norm.coreConcept}` : '',
    norm.hook ? `\n## Primary Hook\n${norm.hook}` : '',
    norm.suggestedOutline.length > 0
      ? `\n## Outline\n${norm.suggestedOutline.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
      : '',
    norm.cta ? `\n## Call to Action\n${norm.cta}` : '',
  ];

  if (norm.research && (norm.research.notes.trim() || norm.research.sources.length > 0)) {
    lines.push('\n## Recorded Research & Sources');
    if (norm.research.notes.trim()) lines.push(norm.research.notes.trim());
    for (const src of norm.research.sources) {
      lines.push(`- [${src.sourceType}] ${src.title}${src.url ? ` (${src.url})` : ''}`);
    }
  }

  return lines.filter(Boolean).join('\n');
}
