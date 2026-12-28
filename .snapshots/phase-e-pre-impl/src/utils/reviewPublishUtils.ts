import {
  ContentPlatform,
  DesignProject,
  MediaAsset,
  PlannerItem,
  PlatformPublishingPackage,
  Project,
  PublishingHistoryRecord,
  PublishingPlatformId,
  ReviewActivityEntry,
  ReviewChecklistCategory,
  ReviewChecklistItem,
  ReviewChecklistTemplate,
  ReviewContentItem,
  ReviewWorkflowStatus,
  StudioScript,
  VideoProject,
} from '../types/creatorflow';

// ---------------------------------------------------------------------------
// 1. Platform Specifications (8 Supported Target Platforms)
// ---------------------------------------------------------------------------

export interface PublishingPlatformSpec {
  id: PublishingPlatformId;
  label: string;
  shortLabel: string;
  recommendedAspectRatios: string[];
  maxTitleLength?: number;
  maxCaptionLength: number;
  recommendedCaptionFold: number;
  maxHashtags: number;
  recommendedHashtagRange: [number, number];
  supportsCarousel: boolean;
  supportsVideo: boolean;
  supportsImage: boolean;
  supportsLinkField: boolean;
  officialUploadUrl: string;
  officialUploadLabel: string;
  specHint: string;
}

export const PUBLISHING_PLATFORMS: PublishingPlatformId[] = [
  'Instagram',
  'Facebook',
  'TikTok',
  'YouTube',
  'YouTube Shorts',
  'X',
  'LinkedIn',
  'Pinterest',
];

export const PUBLISHING_PLATFORM_SPECS: Record<
  PublishingPlatformId,
  PublishingPlatformSpec
> = {
  Instagram: {
    id: 'Instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    recommendedAspectRatios: ['4:5', '1:1', '9:16'],
    maxCaptionLength: 2200,
    recommendedCaptionFold: 125,
    maxHashtags: 30,
    recommendedHashtagRange: [3, 8],
    supportsCarousel: true,
    supportsVideo: true,
    supportsImage: true,
    supportsLinkField: false,
    officialUploadUrl: 'https://www.instagram.com/',
    officialUploadLabel: 'Open Instagram Web',
    specHint: '4:5 feed (1080×1350) or 9:16 Reels; first 125 chars appear above the fold.',
  },
  Facebook: {
    id: 'Facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    recommendedAspectRatios: ['16:9', '4:5', '1:1', '9:16'],
    maxCaptionLength: 63206,
    recommendedCaptionFold: 140,
    maxHashtags: 15,
    recommendedHashtagRange: [2, 5],
    supportsCarousel: true,
    supportsVideo: true,
    supportsImage: true,
    supportsLinkField: true,
    officialUploadUrl: 'https://business.facebook.com/latest/composer',
    officialUploadLabel: 'Open Meta Business Suite',
    specHint: 'Front-load the hook in the first 2 lines; attach clean link or native video.',
  },
  TikTok: {
    id: 'TikTok',
    label: 'TikTok',
    shortLabel: 'TT',
    recommendedAspectRatios: ['9:16'],
    maxCaptionLength: 4000,
    recommendedCaptionFold: 100,
    maxHashtags: 20,
    recommendedHashtagRange: [3, 6],
    supportsCarousel: true,
    supportsVideo: true,
    supportsImage: true,
    supportsLinkField: false,
    officialUploadUrl: 'https://www.tiktok.com/tiktokstudio/upload',
    officialUploadLabel: 'Open TikTok Studio Upload',
    specHint: '9:16 vertical (1080×1920); keep safe zones clear of bottom captions and right buttons.',
  },
  YouTube: {
    id: 'YouTube',
    label: 'YouTube',
    shortLabel: 'YT',
    recommendedAspectRatios: ['16:9'],
    maxTitleLength: 100,
    maxCaptionLength: 5000,
    recommendedCaptionFold: 160,
    maxHashtags: 15,
    recommendedHashtagRange: [3, 5],
    supportsCarousel: false,
    supportsVideo: true,
    supportsImage: false,
    supportsLinkField: true,
    officialUploadUrl: 'https://studio.youtube.com/',
    officialUploadLabel: 'Open YouTube Studio',
    specHint: '16:9 (1920×1080+) with 1280×720 thumbnail; titles perform clearest under 70 chars.',
  },
  'YouTube Shorts': {
    id: 'YouTube Shorts',
    label: 'YouTube Shorts',
    shortLabel: 'Shorts',
    recommendedAspectRatios: ['9:16'],
    maxTitleLength: 100,
    maxCaptionLength: 5000,
    recommendedCaptionFold: 90,
    maxHashtags: 15,
    recommendedHashtagRange: [2, 4],
    supportsCarousel: false,
    supportsVideo: true,
    supportsImage: false,
    supportsLinkField: false,
    officialUploadUrl: 'https://studio.youtube.com/',
    officialUploadLabel: 'Open YouTube Studio',
    specHint: '9:16 vertical video up to 60–180s; punchy title under 65 chars + #Shorts.',
  },
  X: {
    id: 'X',
    label: 'X (Twitter)',
    shortLabel: 'X',
    recommendedAspectRatios: ['16:9', '1:1', '4:5'],
    maxCaptionLength: 280,
    recommendedCaptionFold: 240,
    maxHashtags: 5,
    recommendedHashtagRange: [0, 2],
    supportsCarousel: true,
    supportsVideo: true,
    supportsImage: true,
    supportsLinkField: true,
    officialUploadUrl: 'https://x.com/compose/post',
    officialUploadLabel: 'Open X Composer',
    specHint: 'Standard posts cap at 280 chars; 1–2 concise hashtags keep readability high.',
  },
  LinkedIn: {
    id: 'LinkedIn',
    label: 'LinkedIn',
    shortLabel: 'LI',
    recommendedAspectRatios: ['1:1', '4:5', '16:9'],
    maxCaptionLength: 3000,
    recommendedCaptionFold: 140,
    maxHashtags: 10,
    recommendedHashtagRange: [3, 5],
    supportsCarousel: true,
    supportsVideo: true,
    supportsImage: true,
    supportsLinkField: true,
    officialUploadUrl: 'https://www.linkedin.com/feed/',
    officialUploadLabel: 'Open LinkedIn Feed',
    specHint: 'First 140 chars appear before "see more"; short paragraphs improve scanability.',
  },
  Pinterest: {
    id: 'Pinterest',
    label: 'Pinterest',
    shortLabel: 'Pin',
    recommendedAspectRatios: ['4:5', '9:16', '1:1'],
    maxTitleLength: 100,
    maxCaptionLength: 500,
    recommendedCaptionFold: 100,
    maxHashtags: 10,
    recommendedHashtagRange: [2, 5],
    supportsCarousel: false,
    supportsVideo: true,
    supportsImage: true,
    supportsLinkField: true,
    officialUploadUrl: 'https://www.pinterest.com/pin-creation-tool/',
    officialUploadLabel: 'Open Pinterest Pin Builder',
    specHint: '2:3 or 4:5 vertical visual with descriptive title, alt text, and destination URL.',
  },
};

export function mapContentPlatformToPublishingPlatform(
  platform: ContentPlatform,
  contentFormat?: Project['contentFormat']
): PublishingPlatformId {
  switch (platform) {
    case 'YouTube':
      return contentFormat === 'Short-form Vertical' ? 'YouTube Shorts' : 'YouTube';
    case 'TikTok':
      return 'TikTok';
    case 'Instagram':
      return 'Instagram';
    case 'LinkedIn':
      return 'LinkedIn';
    case 'X / Twitter':
      return 'X';
    default:
      return 'LinkedIn';
  }
}

// ---------------------------------------------------------------------------
// 2. Safe URL Validation (blocks javascript:, data:, vbscript:, malformed URLs)
// ---------------------------------------------------------------------------

export interface UrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

export function validateSafeHttpUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalizedUrl: '' };
  }
  if (/[\r\n\t\x00-\x1f]/.test(trimmed)) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'URL cannot contain newline or control characters.',
    };
  }
  if (/^\s*(javascript|data|vbscript|file|blob):/i.test(trimmed)) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Only standard http:// or https:// web URLs are allowed.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'URL must start with https:// or http://.',
      };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return {
        valid: false,
        normalizedUrl: '',
        error: 'Please enter a valid web domain (e.g. https://youtube.com/...).',
      };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Enter a valid http:// or https:// URL.',
    };
  }
}

export function normalizeHashtag(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}_]/gu, '');
  return cleaned ? `#${cleaned}` : '';
}

export function dedupeHashtags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of tags) {
    const normalized = normalizeHashtag(tag);
    if (!normalized) continue;
    const key = normalized.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(normalized);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 3. Built-in Reusable Checklist Templates (7 Categories)
// ---------------------------------------------------------------------------

export const REVIEW_CHECKLIST_CATEGORIES: ReviewChecklistCategory[] = [
  'Content & Script',
  'Visuals & Design',
  'Audio & Video',
  'Captions & Hashtags',
  'Platform Specs',
  'Rights & Originality',
  'Final Publish Gate',
];

export const INITIAL_REVIEW_CHECKLIST_TEMPLATES: ReviewChecklistTemplate[] = [
  {
    id: 'rev-tpl-standard',
    name: 'Standard Creator Release Checklist',
    description: 'Balanced 7-category quality gate for video, visual, and multi-platform posts.',
    targetFormat: 'All',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    items: [
      {
        category: 'Content & Script',
        label: 'Opening hook and core message verified for clarity',
        description: 'Confirm the first 3 seconds or opening 2 lines clearly state the promise.',
        required: true,
      },
      {
        category: 'Content & Script',
        label: 'Spelling, grammar, and factual claims proofread manually',
        required: true,
      },
      {
        category: 'Visuals & Design',
        label: 'Cover image / thumbnail or design visual selected and legible at small sizes',
        required: true,
      },
      {
        category: 'Audio & Video',
        label: 'Video pacing, audio levels, and on-screen captions manually reviewed in playback',
        required: false,
      },
      {
        category: 'Captions & Hashtags',
        label: 'Caption, call-to-action (CTA), and platform hashtags finalized',
        required: true,
      },
      {
        category: 'Platform Specs',
        label: 'Aspect ratio, character limits, and safe zones checked for target platform',
        required: true,
      },
      {
        category: 'Rights & Originality',
        label: 'Self-review: music, footage, logos, and quotes are original or properly licensed',
        description: 'Creator self-attestation only — CreatorFlow does not run automated copyright scanning.',
        required: true,
      },
      {
        category: 'Final Publish Gate',
        label: 'Target publish date/time and handoff package verified',
        required: true,
      },
    ],
  },
  {
    id: 'rev-tpl-short-video',
    name: 'Short-Form Video (Reels / TikTok / Shorts)',
    description: 'Focused vertical video checklist for fast-paced 9:16 releases.',
    targetFormat: 'Short-form Vertical',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    items: [
      {
        category: 'Content & Script',
        label: 'First 2 seconds visual + spoken hook stops the scroll',
        required: true,
      },
      {
        category: 'Visuals & Design',
        label: '9:16 vertical cover frame avoids UI safe-zone overlap',
        required: true,
      },
      {
        category: 'Audio & Video',
        label: 'Voiceover clarity, music ducking, and burned-in captions checked manually',
        required: true,
      },
      {
        category: 'Captions & Hashtags',
        label: 'Short punchy caption + 3–5 relevant hashtags + clear CTA',
        required: true,
      },
      {
        category: 'Platform Specs',
        label: 'Duration and file format meet Reels/TikTok/Shorts limits',
        required: true,
      },
      {
        category: 'Rights & Originality',
        label: 'Audio track and b-roll clips cleared for commercial/creator posting',
        required: true,
      },
      {
        category: 'Final Publish Gate',
        label: 'Final vertical export and cover ready for manual upload',
        required: true,
      },
    ],
  },
  {
    id: 'rev-tpl-social-carousel',
    name: 'Social Visual / Carousel / Post',
    description: 'Checklist tailored for Instagram, LinkedIn, X, Facebook, and Pinterest visual posts.',
    targetFormat: 'Carousel / Thread',
    isBuiltIn: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    items: [
      {
        category: 'Content & Script',
        label: 'Slide 1 / headline clearly communicates the value proposition',
        required: true,
      },
      {
        category: 'Visuals & Design',
        label: 'Typography contrast, margins, and brand kit consistency verified',
        required: true,
      },
      {
        category: 'Captions & Hashtags',
        label: 'Caption formatted cleanly with clear CTA and platform-appropriate hashtags',
        required: true,
      },
      {
        category: 'Platform Specs',
        label: 'Alt text, link URL (if supported), and aspect ratio verified',
        required: false,
      },
      {
        category: 'Rights & Originality',
        label: 'All images, fonts, and quoted statistics properly attributed or licensed',
        required: true,
      },
      {
        category: 'Final Publish Gate',
        label: 'Exported visual assets and post copy ready for manual publishing',
        required: true,
      },
    ],
  },
];

export function instantiateChecklistFromTemplate(
  template: ReviewChecklistTemplate,
  prefix = 'chk'
): ReviewChecklistItem[] {
  return template.items.map((item, idx) => ({
    id: `${prefix}-${template.id}-${idx + 1}`,
    category: item.category,
    label: item.label,
    description: item.description,
    required: item.required,
    checked: false,
  }));
}

export function getChecklistProgress(checklist: ReviewChecklistItem[]): {
  total: number;
  completed: number;
  requiredTotal: number;
  requiredCompleted: number;
  percent: number;
  allRequiredComplete: boolean;
} {
  const total = checklist.length;
  const completed = checklist.filter((i) => i.checked).length;
  const requiredItems = checklist.filter((i) => i.required);
  const requiredTotal = requiredItems.length;
  const requiredCompleted = requiredItems.filter((i) => i.checked).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    total,
    completed,
    requiredTotal,
    requiredCompleted,
    percent,
    allRequiredComplete: requiredTotal === 0 || requiredCompleted === requiredTotal,
  };
}

// ---------------------------------------------------------------------------
// 4. Deriving Review Items from Existing Real Projects (Zero Fabricated Data)
// ---------------------------------------------------------------------------

export function createDefaultPlatformPackage(
  platform: PublishingPlatformId,
  seed: {
    title: string;
    caption?: string;
    cta?: string;
    hashtags?: string[];
    designId?: string | null;
    mediaAssetIds?: string[];
    nowIso: string;
  }
): PlatformPublishingPackage {
  return {
    platform,
    title: seed.title,
    caption: seed.caption ?? '',
    cta: seed.cta ?? '',
    hashtags: dedupeHashtags(seed.hashtags ?? []),
    designId: seed.designId ?? null,
    coverAssetId: seed.mediaAssetIds?.[0] ?? null,
    thumbnailAssetId: seed.mediaAssetIds?.[0] ?? null,
    mediaAssetIds: [...(seed.mediaAssetIds ?? [])],
    visibilityNote: '',
    altText: '',
    linkUrl: '',
    platformNotes: '',
    updatedAt: seed.nowIso,
  };
}

export function createReviewItemFromProject(
  project: Project,
  options?: {
    scripts?: StudioScript[];
    videoProjects?: VideoProject[];
    designs?: DesignProject[];
    plannerItems?: PlannerItem[];
    mediaAssets?: MediaAsset[];
    template?: ReviewChecklistTemplate;
  }
): ReviewContentItem {
  const nowIso = new Date().toISOString();
  const targetPlatform = mapContentPlatformToPublishingPlatform(
    project.primaryPlatform,
    project.contentFormat
  );

  const linkedScript = (options?.scripts || []).find((s) => s.projectId === project.id);
  const linkedVideo = (options?.videoProjects || []).find((v) => v.projectId === project.id);
  const linkedDesign = (options?.designs || []).find((d) => d.projectId === project.id);
  const linkedPlanner = (options?.plannerItems || []).find((p) => p.projectId === project.id);

  const projectMediaIds = new Set<string>(project.publish.selectedMediaAssetIds || []);
  for (const asset of options?.mediaAssets || []) {
    if (!asset.deletedAt && !asset.isArchived && asset.assignedProjectId === project.id) {
      projectMediaIds.add(asset.id);
    }
  }
  const mediaAssetIds = Array.from(projectMediaIds);

  const chosenTemplate =
    options?.template ||
    (project.contentFormat === 'Short-form Vertical'
      ? INITIAL_REVIEW_CHECKLIST_TEMPLATES[1]
      : project.contentFormat === 'Carousel / Thread' || project.contentFormat === 'Social Visual'
      ? INITIAL_REVIEW_CHECKLIST_TEMPLATES[2]
      : INITIAL_REVIEW_CHECKLIST_TEMPLATES[0]);

  const checklist = instantiateChecklistFromTemplate(chosenTemplate, `chk-${project.id}`);

  // Map existing honest project status without fabricating publication timestamps or URLs
  const initialStatus: ReviewWorkflowStatus =
    project.publish.publicationStatus === 'Published (Local Log)'
      ? 'Published'
      : project.publish.publicationStatus === 'Ready to Publish' ||
        project.status === 'Ready to Publish'
      ? 'Ready to Publish'
      : project.workflowStage === 'Review'
      ? 'In Review'
      : 'Draft';

  if (initialStatus === 'Ready to Publish' || initialStatus === 'Published') {
    for (const item of checklist) {
      if (item.required) {
        item.checked = true;
        item.checkedAt = nowIso;
      }
    }
  }

  const initialCaption = project.publish.caption || '';
  const initialCta = linkedScript?.cta || '';
  const initialHashtags = dedupeHashtags(project.publish.hashtags || []);

  const primaryPackage = createDefaultPlatformPackage(targetPlatform, {
    title: project.title,
    caption: initialCaption,
    cta: initialCta,
    hashtags: initialHashtags,
    designId: linkedDesign?.id ?? null,
    mediaAssetIds,
    nowIso,
  });

  return {
    id: `rev-${project.id}`,
    projectId: project.id,
    title: project.title,
    contentFormat: project.contentFormat,
    targetPlatform,
    activePackagePlatform: targetPlatform,
    status: initialStatus,
    language: project.language,
    scriptId: linkedScript?.id ?? null,
    videoProjectId: linkedVideo?.id ?? null,
    designId: linkedDesign?.id ?? null,
    plannerItemId: linkedPlanner?.id ?? null,
    mediaAssetIds,
    checklist,
    appliedTemplateId: chosenTemplate.id,
    packages: {
      [targetPlatform]: primaryPackage,
    },
    captionHistory: initialCaption
      ? [
          {
            id: `snap-init-${project.id}`,
            label: 'Initial project caption',
            platform: targetPlatform,
            caption: initialCaption,
            cta: initialCta,
            hashtags: initialHashtags,
            savedAt: nowIso,
          },
        ]
      : [],
    aiSuggestions: [],
    reviewNotes: '',
    plannedPublishDate: project.publish.scheduledDate || linkedPlanner?.plannedDate || project.targetDate || '',
    plannedPublishTime: project.publish.scheduledTime || linkedPlanner?.plannedTime || '10:00',
    // Never fabricate publishedAt or publishedUrl — only set when creator explicitly confirms manual publication
    publishedAt: undefined,
    publishedUrl: undefined,
    publishingNotes: undefined,
    activityLog: [
      {
        id: `act-init-${project.id}`,
        timestamp: nowIso,
        action: 'created',
        toStatus: initialStatus,
        note: `Review workspace initialized from project "${project.title}".`,
        actorLabel: 'Creator',
      },
    ],
    createdAt: project.createdAt || nowIso.slice(0, 10),
    updatedAt: project.updatedAt || nowIso,
    isSampleData: project.isSampleData,
  };
}

export function deriveInitialReviewItems(
  projects: Project[],
  context?: {
    scripts?: StudioScript[];
    videoProjects?: VideoProject[];
    designs?: DesignProject[];
    plannerItems?: PlannerItem[];
    mediaAssets?: MediaAsset[];
  }
): ReviewContentItem[] {
  return projects
    .filter((p) => !p.isArchived)
    .map((project) => createReviewItemFromProject(project, context));
}

// ---------------------------------------------------------------------------
// 5. Deterministic Quality Inspection (Honest Scope — Clearly Separated from AI)
// ---------------------------------------------------------------------------

export type QualityCheckSeverity = 'pass' | 'warning' | 'error' | 'info';

export interface DeterministicQualityIssue {
  id: string;
  category:
    | 'Title'
    | 'Hook & Script'
    | 'Caption & CTA'
    | 'Hashtags'
    | 'Media & Design'
    | 'Platform Compatibility'
    | 'Checklist & Schedule';
  severity: QualityCheckSeverity;
  source: 'automated';
  title: string;
  detail: string;
  fixHint?: string;
}

export interface DeterministicInspectionReport {
  checkedAt: string;
  scopeDisclosure: string;
  issues: DeterministicQualityIssue[];
  errorCount: number;
  warningCount: number;
  passCount: number;
  scorePercent: number;
}

export function runDeterministicQualityInspection(params: {
  item: ReviewContentItem;
  project?: Project;
  script?: StudioScript;
  videoProject?: VideoProject;
  design?: DesignProject;
  mediaAssets: MediaAsset[];
}): DeterministicInspectionReport {
  const { item, project, script, videoProject, design, mediaAssets } = params;
  const activePlatform = item.activePackagePlatform || item.targetPlatform;
  const spec = PUBLISHING_PLATFORM_SPECS[activePlatform];
  const pkg = item.packages[activePlatform];
  const issues: DeterministicQualityIssue[] = [];

  const title = (pkg?.title || item.title || '').trim();
  const caption = (pkg?.caption || '').trim();
  const cta = (pkg?.cta || '').trim();
  const hashtags = pkg?.hashtags || [];

  // 1. Title check
  if (!title || title.length < 5) {
    issues.push({
      id: 'det-title-missing',
      category: 'Title',
      severity: 'error',
      source: 'automated',
      title: 'Title is missing or too short',
      detail: 'Add a clear descriptive title of at least 5 characters.',
      fixHint: 'Update the title in Platform Packaging or Overview.',
    });
  } else if (spec.maxTitleLength && title.length > spec.maxTitleLength) {
    issues.push({
      id: 'det-title-long',
      category: 'Title',
      severity: 'error',
      source: 'automated',
      title: `Title exceeds ${spec.label} limit (${title.length}/${spec.maxTitleLength} chars)`,
      detail: `${spec.label} caps titles at ${spec.maxTitleLength} characters.`,
      fixHint: 'Shorten the platform package title.',
    });
  } else {
    issues.push({
      id: 'det-title-ok',
      category: 'Title',
      severity: 'pass',
      source: 'automated',
      title: `Title length valid (${title.length} chars)`,
      detail: 'Title is present and fits platform character constraints.',
    });
  }

  // 2. Hook & Script availability
  const hookSection = script?.sections?.find((s) => s.type === 'hook' || s.type === 'opening');
  const hookText = (
    hookSection?.content ||
    hookSection?.dialogue ||
    project?.script?.hook ||
    ''
  ).trim();
  const scriptWordCount =
    script?.sections?.reduce(
      (sum, s) =>
        sum +
        `${s.content || ''} ${s.dialogue || ''}`
          .trim()
          .split(/\s+/)
          .filter(Boolean).length,
      0
    ) ||
    `${project?.script?.hook || ''} ${project?.script?.intro || ''} ${project?.script?.mainBody || ''} ${project?.script?.outro || ''}`
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

  if (!hookText) {
    issues.push({
      id: 'det-hook-missing',
      category: 'Hook & Script',
      severity: 'warning',
      source: 'automated',
      title: 'No linked opening hook detected',
      detail: 'No script hook was found in the linked Script Studio record or project brief.',
      fixHint: 'Add an opening hook in Script Studio or ensure the first caption line hooks the reader.',
    });
  } else {
    issues.push({
      id: 'det-hook-ok',
      category: 'Hook & Script',
      severity: 'pass',
      source: 'automated',
      title: `Opening hook present (${scriptWordCount} script words saved)`,
      detail: `Hook starts with: "${hookText.slice(0, 80)}${hookText.length > 80 ? '…' : ''}"`,
    });
  }

  // 3. Caption & CTA checks
  if (!caption) {
    issues.push({
      id: 'det-caption-missing',
      category: 'Caption & CTA',
      severity: 'error',
      source: 'automated',
      title: `Post caption is empty for ${spec.label}`,
      detail: 'Add post copy before preparing the final publishing package.',
      fixHint: 'Write or refine copy in Caption & Hashtag Studio.',
    });
  } else if (caption.length > spec.maxCaptionLength) {
    issues.push({
      id: 'det-caption-over-limit',
      category: 'Caption & CTA',
      severity: 'error',
      source: 'automated',
      title: `Caption exceeds ${spec.label} limit (${caption.length}/${spec.maxCaptionLength} chars)`,
      detail: `${spec.label} truncates or rejects captions longer than ${spec.maxCaptionLength} characters.`,
      fixHint: 'Shorten the caption in Caption & Hashtag Studio.',
    });
  } else {
    issues.push({
      id: 'det-caption-ok',
      category: 'Caption & CTA',
      severity: 'pass',
      source: 'automated',
      title: `Caption within ${spec.label} limit (${caption.length}/${spec.maxCaptionLength} chars)`,
      detail: `First ${spec.recommendedCaptionFold} chars preview above the fold.`,
    });
  }

  const hasCtaText = Boolean(
    cta ||
      /\b(subscribe|comment|save|share|follow|link|download|watch|join|reply|bookmark|click|read|اشترك|شارك|احفظ|علق|تابع)\b/i.test(
        caption
      )
  );
  if (!hasCtaText) {
    issues.push({
      id: 'det-cta-missing',
      category: 'Caption & CTA',
      severity: 'warning',
      source: 'automated',
      title: 'No explicit call-to-action (CTA) detected',
      detail: 'Neither the CTA field nor the caption contains an obvious action prompt.',
      fixHint: 'Add a clear CTA in Caption & Hashtag Studio.',
    });
  } else {
    issues.push({
      id: 'det-cta-ok',
      category: 'Caption & CTA',
      severity: 'pass',
      source: 'automated',
      title: 'Call-to-action (CTA) detected',
      detail: cta ? `Saved CTA: "${cta}"` : 'Action cue detected inside post caption.',
    });
  }

  // 4. Hashtags check
  if (hashtags.length > spec.maxHashtags) {
    issues.push({
      id: 'det-hashtags-too-many',
      category: 'Hashtags',
      severity: 'error',
      source: 'automated',
      title: `Too many hashtags for ${spec.label} (${hashtags.length}/${spec.maxHashtags} max)`,
      detail: `Reduce hashtags to ${spec.recommendedHashtagRange[0]}–${spec.recommendedHashtagRange[1]} focused tags.`,
    });
  } else if (hashtags.length === 0 && spec.recommendedHashtagRange[0] > 0) {
    issues.push({
      id: 'det-hashtags-empty',
      category: 'Hashtags',
      severity: 'warning',
      source: 'automated',
      title: 'No hashtags attached',
      detail: `${spec.label} typically benefits from ${spec.recommendedHashtagRange[0]}–${spec.recommendedHashtagRange[1]} relevant hashtags.`,
    });
  } else {
    issues.push({
      id: 'det-hashtags-ok',
      category: 'Hashtags',
      severity: 'pass',
      source: 'automated',
      title: `${hashtags.length} hashtag${hashtags.length === 1 ? '' : 's'} formatted`,
      detail: `Within ${spec.label} cap (${spec.maxHashtags} max).`,
    });
  }

  // 5. Media & Design availability (metadata inspection only — never claims frame/audio DSP analysis)
  const linkedMediaIds = Array.from(
    new Set([...(item.mediaAssetIds || []), ...(pkg?.mediaAssetIds || [])])
  );
  const resolvedMedia = linkedMediaIds
    .map((id) => mediaAssets.find((m) => m.id === id && !m.deletedAt))
    .filter((m): m is MediaAsset => Boolean(m));
  const missingMediaCount = linkedMediaIds.length - resolvedMedia.length;

  const hasVideoAsset = resolvedMedia.some((m) => m.category === 'video');
  const hasImageAsset = resolvedMedia.some((m) => m.category === 'image');
  const hasAudioAsset = resolvedMedia.some((m) => m.category === 'audio');
  const hasDesignAsset = Boolean(design);
  const hasVideoProject = Boolean(videoProject && videoProject.scenes.length > 0);

  if (missingMediaCount > 0) {
    issues.push({
      id: 'det-media-broken-ref',
      category: 'Media & Design',
      severity: 'error',
      source: 'automated',
      title: `${missingMediaCount} linked media reference${missingMediaCount === 1 ? '' : 's'} not found`,
      detail: 'One or more attached media IDs were deleted or moved to Trash in Media Library.',
      fixHint: 'Re-select active media assets in Platform Packaging.',
    });
  }

  const requiresVisualOrVideo =
    item.contentFormat === 'Long-form Video' ||
    item.contentFormat === 'Short-form Vertical' ||
    item.contentFormat === 'Social Visual' ||
    item.contentFormat === 'Carousel / Thread';

  if (requiresVisualOrVideo && resolvedMedia.length === 0 && !hasDesignAsset && !hasVideoProject) {
    issues.push({
      id: 'det-media-missing',
      category: 'Media & Design',
      severity: 'error',
      source: 'automated',
      title: `No media asset, design, or video project linked for ${item.contentFormat}`,
      detail: 'Attach a Media Library asset, Design Studio visual, or Video Studio storyboard.',
    });
  } else {
    const parts: string[] = [];
    if (resolvedMedia.length > 0) parts.push(`${resolvedMedia.length} media file(s)`);
    if (hasDesignAsset && design) {
      parts.push(`Design "${design.title}" (${design.width}×${design.height})`);
    }
    if (hasVideoProject && videoProject) {
      parts.push(`Video Studio "${videoProject.title}" (${videoProject.scenes.length} scenes)`);
    }
    issues.push({
      id: 'det-media-ok',
      category: 'Media & Design',
      severity: 'pass',
      source: 'automated',
      title: 'Linked creative assets found',
      detail:
        parts.length > 0
          ? `Verified metadata references: ${parts.join(' · ')}.`
          : 'Text-first content format with no mandatory visual asset required.',
    });
  }

  // Video/audio honesty check
  if (
    (item.contentFormat === 'Long-form Video' || item.contentFormat === 'Short-form Vertical') &&
    !hasVideoAsset &&
    !hasAudioAsset
  ) {
    issues.push({
      id: 'det-video-file-pending',
      category: 'Media & Design',
      severity: 'warning',
      source: 'automated',
      title: 'No final video/audio file attached from Media Library yet',
      detail:
        'Only storyboard/project metadata is linked. Attach your rendered MP4/WebM or audio asset before manual upload.',
    });
  }

  if (item.contentFormat === 'Audio Episode' && !hasAudioAsset) {
    issues.push({
      id: 'det-audio-missing',
      category: 'Media & Design',
      severity: 'warning',
      source: 'automated',
      title: 'No audio file attached for Audio Episode',
      detail: 'Upload or link an MP3/WAV/M4A file in Media Library.',
    });
  }

  // 6. Platform Compatibility & Link Validation
  if (pkg?.linkUrl) {
    const urlCheck = validateSafeHttpUrl(pkg.linkUrl);
    if (!urlCheck.valid) {
      issues.push({
        id: 'det-link-invalid',
        category: 'Platform Compatibility',
        severity: 'error',
        source: 'automated',
        title: 'Package destination URL is invalid or unsafe',
        detail: urlCheck.error || 'Only valid http:// or https:// links are allowed.',
      });
    }
  }

  if (project?.aspectRatio && !spec.recommendedAspectRatios.includes(project.aspectRatio)) {
    issues.push({
      id: 'det-aspect-ratio-mismatch',
      category: 'Platform Compatibility',
      severity: 'warning',
      source: 'automated',
      title: `Project aspect ratio (${project.aspectRatio}) differs from ${spec.label} norms`,
      detail: `${spec.label} typically expects ${spec.recommendedAspectRatios.join(', ')}. Verify your exported visual or video matches.`,
    });
  } else {
    issues.push({
      id: 'det-platform-fit-ok',
      category: 'Platform Compatibility',
      severity: 'pass',
      source: 'automated',
      title: `Compatible with ${spec.label} metadata specs`,
      detail: spec.specHint,
    });
  }

  // 7. Checklist & Schedule check
  const progress = getChecklistProgress(item.checklist);
  if (!progress.allRequiredComplete) {
    issues.push({
      id: 'det-checklist-incomplete',
      category: 'Checklist & Schedule',
      severity: 'warning',
      source: 'automated',
      title: `${progress.requiredTotal - progress.requiredCompleted} mandatory checklist item(s) still unchecked`,
      detail: 'All required review checklist items must be completed before marking Ready to Publish.',
    });
  } else {
    issues.push({
      id: 'det-checklist-ok',
      category: 'Checklist & Schedule',
      severity: 'pass',
      source: 'automated',
      title: `Mandatory checklist complete (${progress.requiredCompleted}/${progress.requiredTotal})`,
      detail: `Overall checklist completion: ${progress.completed}/${progress.total} (${progress.percent}%).`,
    });
  }

  if (resolvedMedia.length > 0 && (hasImageAsset || hasVideoAsset)) {
    issues.push({
      id: 'det-media-manual-note',
      category: 'Media & Design',
      severity: 'info',
      source: 'automated',
      title: 'Visual & audio fidelity requires manual playback verification',
      detail:
        'Automated inspection verifies saved metadata, dimensions, MIME types, and file existence only—it does not inspect video frames, audio loudness/waveforms, or copyright clearance.',
    });
  }

  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const passCount = issues.filter((i) => i.severity === 'pass').length;
  const scorable = errorCount + warningCount + passCount;
  const scorePercent =
    scorable > 0
      ? Math.max(0, Math.round(((passCount + warningCount * 0.45) / scorable) * 100))
      : 100;

  return {
    checkedAt: new Date().toISOString(),
    scopeDisclosure:
      'Automated checks validate saved text lengths, platform limits, URL safety, checklist completion, and linked asset metadata. They do not decode video frames, measure audio waveforms, or run legal/copyright scans.',
    issues,
    errorCount,
    warningCount,
    passCount,
    scorePercent,
  };
}

// ---------------------------------------------------------------------------
// 6. Single-User Approval Workflow State Machine & Mandatory Gate Enforcement
// ---------------------------------------------------------------------------

export interface WorkflowTransitionResult {
  ok: boolean;
  error?: string;
  item?: ReviewContentItem;
}

export function transitionReviewItemStatus(
  item: ReviewContentItem,
  nextStatus: ReviewWorkflowStatus,
  options?: {
    note?: string;
    changeRequestReason?: string;
    publishedUrl?: string;
    publishedAt?: string;
    publishingNotes?: string;
    actorLabel?: string;
  }
): WorkflowTransitionResult {
  const nowIso = new Date().toISOString();
  const actorLabel = options?.actorLabel || 'Creator';

  if (nextStatus === 'Changes Requested') {
    const reason = (options?.changeRequestReason || options?.note || '').trim();
    if (!reason) {
      return {
        ok: false,
        error: 'Please enter a reason or note describing the requested changes.',
      };
    }
  }

  if (nextStatus === 'Ready to Publish') {
    const progress = getChecklistProgress(item.checklist);
    if (!progress.allRequiredComplete) {
      return {
        ok: false,
        error: `Complete all ${progress.requiredTotal} required checklist items (${progress.requiredCompleted}/${progress.requiredTotal} done) before marking Ready to Publish.`,
      };
    }
  }

  let validatedUrl = item.publishedUrl;
  if (nextStatus === 'Published') {
    const progress = getChecklistProgress(item.checklist);
    if (!progress.allRequiredComplete) {
      return {
        ok: false,
        error: 'Complete all mandatory checklist items before confirming manual publication.',
      };
    }
    const rawUrl = (options?.publishedUrl ?? '').trim();
    if (rawUrl) {
      const check = validateSafeHttpUrl(rawUrl);
      if (!check.valid) {
        return { ok: false, error: check.error };
      }
      validatedUrl = check.normalizedUrl;
    } else {
      validatedUrl = undefined;
    }
  }

  const actionMap: Record<ReviewWorkflowStatus, ReviewActivityEntry['action']> = {
    Draft: 'returned_to_draft',
    'In Review': 'submitted_for_review',
    'Changes Requested': 'changes_requested',
    Approved: 'approved',
    'Ready to Publish': 'marked_ready',
    Published: 'published_manually',
  };

  const defaultNoteMap: Record<ReviewWorkflowStatus, string> = {
    Draft: 'Returned content item to Draft for further editing.',
    'In Review': 'Submitted content item to Review Center.',
    'Changes Requested': options?.changeRequestReason?.trim() || 'Requested revisions.',
    Approved: 'Approved content in Review Workspace.',
    'Ready to Publish': 'Passed mandatory checklist gate and marked Ready to Publish.',
    Published: 'Confirmed manual external publication and logged record.',
  };

  const entry: ReviewActivityEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: nowIso,
    action: actionMap[nextStatus],
    fromStatus: item.status,
    toStatus: nextStatus,
    note: (options?.note || defaultNoteMap[nextStatus]).trim(),
    actorLabel,
  };

  const updated: ReviewContentItem = {
    ...item,
    status: nextStatus,
    reviewedAt:
      nextStatus === 'Approved' ||
      nextStatus === 'Changes Requested' ||
      nextStatus === 'Ready to Publish'
        ? nowIso
        : item.reviewedAt,
    changeRequestReason:
      nextStatus === 'Changes Requested'
        ? (options?.changeRequestReason || options?.note || '').trim()
        : nextStatus === 'Approved' || nextStatus === 'Ready to Publish' || nextStatus === 'Published'
        ? undefined
        : item.changeRequestReason,
    publishedAt:
      nextStatus === 'Published' ? options?.publishedAt || nowIso : item.publishedAt,
    publishedUrl: nextStatus === 'Published' ? validatedUrl : item.publishedUrl,
    publishingNotes:
      nextStatus === 'Published'
        ? (options?.publishingNotes ?? options?.note ?? item.publishingNotes ?? '').trim() || undefined
        : item.publishingNotes,
    activityLog: [entry, ...(item.activityLog || [])].slice(0, 60),
    updatedAt: nowIso,
  };

  return { ok: true, item: updated };
}

// ---------------------------------------------------------------------------
// 7. Publishing Readiness Verification (7-Point Check for Manual Handoff)
// ---------------------------------------------------------------------------

export interface PublishingReadinessCheck {
  id: string;
  label: string;
  passed: boolean;
  blocking: boolean;
  detail: string;
}

export interface PublishingReadinessSummary {
  isReady: boolean;
  passedCount: number;
  totalCount: number;
  checks: PublishingReadinessCheck[];
  blockingIssues: PublishingReadinessCheck[];
}

export function evaluatePublishingReadiness(params: {
  item: ReviewContentItem;
  design?: DesignProject;
  videoProject?: VideoProject;
  mediaAssets: MediaAsset[];
}): PublishingReadinessSummary {
  const { item, design, videoProject, mediaAssets } = params;
  const platform = item.activePackagePlatform || item.targetPlatform;
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const pkg = item.packages[platform];
  const checklistProgress = getChecklistProgress(item.checklist);

  const attachedIds = Array.from(
    new Set([...(item.mediaAssetIds || []), ...(pkg?.mediaAssetIds || [])])
  );
  const activeAssets = attachedIds
    .map((id) => mediaAssets.find((m) => m.id === id && !m.deletedAt))
    .filter((m): m is MediaAsset => Boolean(m));

  const title = (pkg?.title || item.title || '').trim();
  const caption = (pkg?.caption || '').trim();
  const hashtags = pkg?.hashtags || [];
  const hasValidDate = (() => {
    if (!item.plannedPublishDate) return true;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(item.plannedPublishDate);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const d = new Date(Date.UTC(year, month - 1, day));
    return (
      d.getUTCFullYear() === year &&
      d.getUTCMonth() === month - 1 &&
      d.getUTCDate() === day
    );
  })();

  const linkValid = pkg?.linkUrl ? validateSafeHttpUrl(pkg.linkUrl).valid : true;

  const checks: PublishingReadinessCheck[] = [
    {
      id: 'pub-chk-title',
      label: 'Title & platform headline present',
      passed:
        title.length >= 5 && (!spec.maxTitleLength || title.length <= spec.maxTitleLength),
      blocking: true,
      detail:
        title.length >= 5
          ? `${title.length} chars ready for ${spec.label}.`
          : 'Add a title of at least 5 characters.',
    },
    {
      id: 'pub-chk-caption',
      label: `Caption within ${spec.label} character cap`,
      passed: caption.length > 0 && caption.length <= spec.maxCaptionLength,
      blocking: true,
      detail:
        caption.length === 0
          ? 'Caption is empty.'
          : caption.length > spec.maxCaptionLength
          ? `${caption.length}/${spec.maxCaptionLength} chars (exceeds limit).`
          : `${caption.length}/${spec.maxCaptionLength} chars valid.`,
    },
    {
      id: 'pub-chk-hashtags',
      label: `Hashtags within ${spec.label} limit`,
      passed: hashtags.length <= spec.maxHashtags,
      blocking: true,
      detail: `${hashtags.length}/${spec.maxHashtags} hashtags configured.`,
    },
    {
      id: 'pub-chk-assets',
      label: 'Media asset, Design Studio visual, or Video Studio link attached',
      passed:
        activeAssets.length > 0 ||
        Boolean(design) ||
        Boolean(videoProject && videoProject.scenes.length > 0) ||
        item.contentFormat === 'Editorial Article',
      blocking: false,
      detail:
        activeAssets.length > 0
          ? `${activeAssets.length} active Media Library file(s) linked.`
          : design
          ? `Design "${design.title}" linked.`
          : videoProject
          ? `Video project "${videoProject.title}" linked.`
          : 'No visual/media file linked yet (recommended before upload).',
    },
    {
      id: 'pub-chk-checklist',
      label: 'Mandatory review checklist items completed',
      passed: checklistProgress.allRequiredComplete,
      blocking: true,
      detail: `${checklistProgress.requiredCompleted}/${checklistProgress.requiredTotal} mandatory items checked.`,
    },
    {
      id: 'pub-chk-status',
      label: 'Content approved or marked Ready to Publish',
      passed:
        item.status === 'Approved' ||
        item.status === 'Ready to Publish' ||
        item.status === 'Published',
      blocking: true,
      detail: `Current workflow status: ${item.status}.`,
    },
    {
      id: 'pub-chk-date',
      label: 'Planned publish date & link metadata valid',
      passed: hasValidDate && linkValid,
      blocking: true,
      detail: !hasValidDate
        ? 'Planned date must use YYYY-MM-DD format.'
        : !linkValid
        ? 'Package URL is invalid.'
        : item.plannedPublishDate
        ? `Target handoff: ${item.plannedPublishDate}${item.plannedPublishTime ? ` at ${item.plannedPublishTime}` : ''}.`
        : 'No scheduled date constraint blocking manual publish.',
    },
  ];

  const blockingIssues = checks.filter((c) => c.blocking && !c.passed);
  return {
    isReady: blockingIssues.length === 0,
    passedCount: checks.filter((c) => c.passed).length,
    totalCount: checks.length,
    checks,
    blockingIssues,
  };
}

// ---------------------------------------------------------------------------
// 8. Publishing History Derivation & Real Export Formatters (.txt & .json)
// ---------------------------------------------------------------------------

export function upsertPublishingHistoryForItem(
  history: PublishingHistoryRecord[],
  item: ReviewContentItem,
  projectTitle: string
): PublishingHistoryRecord[] {
  const platform = item.activePackagePlatform || item.targetPlatform;
  const pkg = item.packages[platform];
  const record: PublishingHistoryRecord = {
    id: `pubhist-${item.id}`,
    reviewItemId: item.id,
    projectId: item.projectId,
    projectTitle,
    contentTitle: pkg?.title || item.title,
    platform,
    contentFormat: item.contentFormat,
    status: item.status,
    plannedDate: item.plannedPublishDate || undefined,
    plannedTime: item.plannedPublishTime || undefined,
    publishedAt: item.publishedAt,
    publishedUrl: item.publishedUrl,
    notes: item.publishingNotes || item.reviewNotes || undefined,
    captionSnapshot: pkg?.caption ? pkg.caption.slice(0, 280) : undefined,
    hashtagCount: pkg?.hashtags?.length ?? 0,
    mediaCount: Array.from(
      new Set([...(item.mediaAssetIds || []), ...(pkg?.mediaAssetIds || [])])
    ).length,
    updatedAt: item.updatedAt,
  };

  const exists = history.some((h) => h.reviewItemId === item.id);
  if (exists) {
    return history.map((h) => (h.reviewItemId === item.id ? record : h));
  }
  return [record, ...history];
}

export function formatPublishingPackageText(params: {
  item: ReviewContentItem;
  projectTitle: string;
  platform: PublishingPlatformId;
  mediaAssets: MediaAsset[];
  design?: DesignProject;
  scriptHook?: string;
}): string {
  const { item, projectTitle, platform, mediaAssets, design, scriptHook } = params;
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const pkg = item.packages[platform];
  const linkedIds = Array.from(
    new Set([...(item.mediaAssetIds || []), ...(pkg?.mediaAssetIds || [])])
  );
  const resolvedMedia = linkedIds
    .map((id) => mediaAssets.find((m) => m.id === id && !m.deletedAt))
    .filter((m): m is MediaAsset => Boolean(m));

  const mediaLines =
    resolvedMedia.length > 0
      ? resolvedMedia
          .map(
            (a) =>
              `- ${a.name} [${a.category.toUpperCase()} | ${a.formatLabel} | ${a.sizeLabel}${
                a.durationOrDimensions ? ` | ${a.durationOrDimensions}` : ''
              }]`
          )
          .join('\n')
      : '(No Media Library assets attached)';

  const checklistLines = item.checklist
    .map(
      (c) =>
        `[${c.checked ? 'x' : ' '}] (${c.category}${c.required ? ' · REQUIRED' : ''}) ${c.label}`
    )
    .join('\n');

  return [
    '============================================================',
    'CREATORFLOW — MANUAL PUBLISHING HANDOFF PACKAGE',
    '============================================================',
    `Project:          ${projectTitle}`,
    `Content Title:    ${pkg?.title || item.title}`,
    `Target Platform:  ${spec.label} (${spec.officialUploadUrl})`,
    `Content Format:   ${item.contentFormat}`,
    `Workflow Status:  ${item.status}`,
    `Planned Publish:  ${item.plannedPublishDate || 'Unscheduled'} ${item.plannedPublishTime || ''}`.trimEnd(),
    item.publishedAt ? `Published At:     ${item.publishedAt}` : null,
    item.publishedUrl ? `Published URL:    ${item.publishedUrl}` : null,
    '',
    '--- CAPTION / POST COPY ---',
    pkg?.caption || '(No caption saved)',
    '',
    '--- CALL TO ACTION (CTA) ---',
    pkg?.cta || '(No separate CTA saved)',
    '',
    '--- HASHTAGS ---',
    pkg?.hashtags?.length ? pkg.hashtags.join(' ') : '(No hashtags)',
    '',
    pkg?.linkUrl ? `--- DESTINATION LINK ---\n${pkg.linkUrl}\n` : null,
    pkg?.altText ? `--- ALT TEXT ---\n${pkg.altText}\n` : null,
    pkg?.visibilityNote ? `--- VISIBILITY / AUDIENCE NOTE ---\n${pkg.visibilityNote}\n` : null,
    pkg?.platformNotes ? `--- PLATFORM NOTES ---\n${pkg.platformNotes}\n` : null,
    '--- LINKED MEDIA LIBRARY ASSETS ---',
    mediaLines,
    '',
    design ? `--- LINKED DESIGN STUDIO ASSET ---\n${design.title} (${design.width}x${design.height})\n` : null,
    scriptHook ? `--- OPENING SCRIPT HOOK ---\n${scriptHook}\n` : null,
    '--- REVIEW CHECKLIST ---',
    checklistLines,
    '',
    'NOTE: CreatorFlow prepares and exports your verified publishing package for manual',
    'upload on the official platform. Direct social API auto-publishing is not enabled.',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export function formatPublishingPackageJson(params: {
  item: ReviewContentItem;
  projectTitle: string;
  platform: PublishingPlatformId;
  mediaAssets: MediaAsset[];
  design?: DesignProject;
}): string {
  const { item, projectTitle, platform, mediaAssets, design } = params;
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const pkg = item.packages[platform];
  const linkedIds = Array.from(
    new Set([...(item.mediaAssetIds || []), ...(pkg?.mediaAssetIds || [])])
  );
  const resolvedMedia = linkedIds
    .map((id) => mediaAssets.find((m) => m.id === id && !m.deletedAt))
    .filter((m): m is MediaAsset => Boolean(m))
    .map((a) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      mimeType: a.mimeType,
      sizeLabel: a.sizeLabel,
      durationOrDimensions: a.durationOrDimensions,
      width: a.width,
      height: a.height,
      durationSec: a.durationSec,
      storageProvider: a.storageProvider,
    }));

  return JSON.stringify(
    {
      schema: 'creatorflow.publishing-package.v1',
      exportedAt: new Date().toISOString(),
      manualPublishingNotice:
        'Prepared for manual external upload. Direct social platform OAuth auto-publishing is not connected.',
      project: {
        id: item.projectId,
        title: projectTitle,
      },
      reviewItem: {
        id: item.id,
        title: item.title,
        status: item.status,
        contentFormat: item.contentFormat,
        language: item.language,
        plannedPublishDate: item.plannedPublishDate || null,
        plannedPublishTime: item.plannedPublishTime || null,
        publishedAt: item.publishedAt || null,
        publishedUrl: item.publishedUrl || null,
      },
      platformPackage: {
        platform: spec.id,
        officialUploadUrl: spec.officialUploadUrl,
        title: pkg?.title || item.title,
        caption: pkg?.caption || '',
        cta: pkg?.cta || '',
        hashtags: pkg?.hashtags || [],
        linkUrl: pkg?.linkUrl || '',
        altText: pkg?.altText || '',
        visibilityNote: pkg?.visibilityNote || '',
        platformNotes: pkg?.platformNotes || '',
      },
      linkedAssets: {
        mediaLibrary: resolvedMedia,
        designStudio: design
          ? {
              id: design.id,
              title: design.title,
              dimensions: `${design.width}x${design.height}`,
            }
          : null,
      },
      checklistProgress: getChecklistProgress(item.checklist),
      checklist: item.checklist,
    },
    null,
    2
  );
}
