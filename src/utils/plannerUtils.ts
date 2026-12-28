import type {
  ContentFormat,
  ContentPlatform,
  IdeaItem,
  PlannerCampaign,
  PlannerChecklistItem,
  PlannerDisplayStatus,
  PlannerItem,
  PlannerPlatformId,
  PlannerPriority,
  PlannerSchedulingPreferences,
  PlannerWorkflowStatus,
  Project,
  ProjectStatus,
} from '../types/creatorflow';
import type { AiScheduledSuggestion } from '../types/ai';
import { getTodayIsoDate } from './projectMetrics';

// ---------------- Platform Catalog (12+ Platforms + Custom) ----------------

export interface PlannerPlatformMeta {
  id: PlannerPlatformId;
  label: string;
  shortLabel: string;
  basePlatform: ContentPlatform; // Guaranteed valid Appwrite enum value
  defaultFormat: ContentFormat;
  recommendedFormats: ContentFormat[];
  defaultAspectRatio: string;
  badgeClass: string;
  dotClass: string;
  accentBorderClass: string;
  planningHint: string;
  specificFieldHints: string[];
}

export const PLANNER_PLATFORM_CATALOG: Record<PlannerPlatformId, PlannerPlatformMeta> = {
  YouTube: {
    id: 'YouTube',
    label: 'YouTube',
    shortLabel: 'YT',
    basePlatform: 'YouTube',
    defaultFormat: 'Long-form Video',
    recommendedFormats: ['Long-form Video', 'Short-form Vertical'],
    defaultAspectRatio: '16:9',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-500',
    accentBorderClass: 'border-s-rose-500',
    planningHint: 'Pair title & thumbnail concept early; include chapters and pinned comment CTA.',
    specificFieldHints: ['thumbnailConcept', 'targetDuration', 'firstComment'],
  },
  'YouTube Shorts': {
    id: 'YouTube Shorts',
    label: 'YouTube Shorts',
    shortLabel: 'YTS',
    basePlatform: 'YouTube',
    defaultFormat: 'Short-form Vertical',
    recommendedFormats: ['Short-form Vertical'],
    defaultAspectRatio: '9:16',
    badgeClass: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30',
    dotClass: 'bg-red-500',
    accentBorderClass: 'border-s-red-500',
    planningHint: '3-second visual hook, under 60s pacing, and bridge to flagship long-form video.',
    specificFieldHints: ['targetDuration', 'captionDraft', 'hashtags'],
  },
  Instagram: {
    id: 'Instagram',
    label: 'Instagram',
    shortLabel: 'IG',
    basePlatform: 'Instagram',
    defaultFormat: 'Carousel / Thread',
    recommendedFormats: ['Carousel / Thread', 'Social Visual', 'Short-form Vertical'],
    defaultAspectRatio: '4:5',
    badgeClass: 'bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/30',
    dotClass: 'bg-fuchsia-500',
    accentBorderClass: 'border-s-fuchsia-500',
    planningHint: 'Design cover slide hook at 4:5 portrait ratio with save-worthy takeaway.',
    specificFieldHints: ['captionDraft', 'hashtags', 'linkInBio'],
  },
  'Instagram Reels': {
    id: 'Instagram Reels',
    label: 'Instagram Reels',
    shortLabel: 'IGR',
    basePlatform: 'Instagram',
    defaultFormat: 'Short-form Vertical',
    recommendedFormats: ['Short-form Vertical'],
    defaultAspectRatio: '9:16',
    badgeClass: 'bg-pink-500/12 text-pink-700 dark:text-pink-300 border-pink-500/30',
    dotClass: 'bg-pink-500',
    accentBorderClass: 'border-s-pink-500',
    planningHint: 'Keep safe margins for captions, strong loop ending, and clean cover frame.',
    specificFieldHints: ['targetDuration', 'captionDraft', 'hashtags', 'firstComment'],
  },
  TikTok: {
    id: 'TikTok',
    label: 'TikTok',
    shortLabel: 'TT',
    basePlatform: 'TikTok',
    defaultFormat: 'Short-form Vertical',
    recommendedFormats: ['Short-form Vertical', 'Carousel / Thread'],
    defaultAspectRatio: '9:16',
    badgeClass: 'bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border-cyan-500/30',
    dotClass: 'bg-cyan-500',
    accentBorderClass: 'border-s-cyan-500',
    planningHint: 'Pattern interrupt in first 2 seconds, natural voice pacing, searchable keywords.',
    specificFieldHints: ['targetDuration', 'captionDraft', 'hashtags'],
  },
  Facebook: {
    id: 'Facebook',
    label: 'Facebook',
    shortLabel: 'FB',
    basePlatform: 'Instagram',
    defaultFormat: 'Social Visual',
    recommendedFormats: ['Social Visual', 'Long-form Video', 'Carousel / Thread'],
    defaultAspectRatio: '4:5',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30',
    dotClass: 'bg-blue-500',
    accentBorderClass: 'border-s-blue-500',
    planningHint: 'Lead with relatable discussion prompt; place external links in first comment.',
    specificFieldHints: ['captionDraft', 'firstComment', 'linkInBio'],
  },
  'Facebook Reels': {
    id: 'Facebook Reels',
    label: 'Facebook Reels',
    shortLabel: 'FBR',
    basePlatform: 'Instagram',
    defaultFormat: 'Short-form Vertical',
    recommendedFormats: ['Short-form Vertical'],
    defaultAspectRatio: '9:16',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-500',
    accentBorderClass: 'border-s-sky-500',
    planningHint: 'Cross-post native vertical edit without watermarks; add clear burned-in captions.',
    specificFieldHints: ['targetDuration', 'captionDraft', 'hashtags'],
  },
  X: {
    id: 'X',
    label: 'X (Twitter)',
    shortLabel: 'X',
    basePlatform: 'X / Twitter',
    defaultFormat: 'Carousel / Thread',
    recommendedFormats: ['Carousel / Thread', 'Social Visual', 'Short-form Vertical'],
    defaultAspectRatio: '16:9',
    badgeClass: 'bg-slate-500/12 text-slate-700 dark:text-slate-200 border-slate-500/35',
    dotClass: 'bg-slate-500 dark:bg-slate-300',
    accentBorderClass: 'border-s-slate-500',
    planningHint: 'Sharp single-sentence hook post + structured thread beats or concise diagram.',
    specificFieldHints: ['threadCount', 'captionDraft', 'firstComment'],
  },
  LinkedIn: {
    id: 'LinkedIn',
    label: 'LinkedIn',
    shortLabel: 'IN',
    basePlatform: 'LinkedIn',
    defaultFormat: 'Carousel / Thread',
    recommendedFormats: ['Carousel / Thread', 'Editorial Article', 'Social Visual'],
    defaultAspectRatio: '4:5',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-500',
    accentBorderClass: 'border-s-indigo-500',
    planningHint: 'Document/PDF carousel or sharp industry insight; put resource link in first comment.',
    specificFieldHints: ['captionDraft', 'firstComment', 'hashtags'],
  },
  Pinterest: {
    id: 'Pinterest',
    label: 'Pinterest',
    shortLabel: 'PIN',
    basePlatform: 'Instagram',
    defaultFormat: 'Social Visual',
    recommendedFormats: ['Social Visual', 'Short-form Vertical'],
    defaultAspectRatio: '2:3',
    badgeClass: 'bg-rose-600/12 text-rose-800 dark:text-rose-200 border-rose-500/35',
    dotClass: 'bg-rose-600',
    accentBorderClass: 'border-s-rose-600',
    planningHint: 'Evergreen search-focused vertical pin (2:3) with clear text overlay and destination link.',
    specificFieldHints: ['linkInBio', 'captionDraft', 'hashtags'],
  },
  Snapchat: {
    id: 'Snapchat',
    label: 'Snapchat',
    shortLabel: 'SNAP',
    basePlatform: 'TikTok',
    defaultFormat: 'Short-form Vertical',
    recommendedFormats: ['Short-form Vertical', 'Social Visual'],
    defaultAspectRatio: '9:16',
    badgeClass: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/35',
    dotClass: 'bg-amber-500',
    accentBorderClass: 'border-s-amber-500',
    planningHint: 'Raw behind-the-scenes stories or rapid Spotlight vertical clips.',
    specificFieldHints: ['targetDuration', 'captionDraft'],
  },
  Newsletter: {
    id: 'Newsletter',
    label: 'Newsletter',
    shortLabel: 'MAIL',
    basePlatform: 'Newsletter',
    defaultFormat: 'Editorial Article',
    recommendedFormats: ['Editorial Article'],
    defaultAspectRatio: '16:9',
    badgeClass: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-500',
    accentBorderClass: 'border-s-emerald-500',
    planningHint: 'Test subject line + preview text; end with one clear reply or link CTA.',
    specificFieldHints: ['episodeOrIssueNumber', 'linkInBio'],
  },
  Podcast: {
    id: 'Podcast',
    label: 'Podcast',
    shortLabel: 'POD',
    basePlatform: 'Podcast',
    defaultFormat: 'Audio Episode',
    recommendedFormats: ['Audio Episode', 'Long-form Video'],
    defaultAspectRatio: '1:1',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
    dotClass: 'bg-violet-500',
    accentBorderClass: 'border-s-violet-500',
    planningHint: 'Prepare show notes, chapter timestamps, and 2–3 video audiogram clips.',
    specificFieldHints: ['episodeOrIssueNumber', 'targetDuration', 'linkInBio'],
  },
  Custom: {
    id: 'Custom',
    label: 'Custom Platform',
    shortLabel: 'CUSTOM',
    basePlatform: 'LinkedIn',
    defaultFormat: 'Social Visual',
    recommendedFormats: [
      'Long-form Video',
      'Short-form Vertical',
      'Carousel / Thread',
      'Editorial Article',
      'Audio Episode',
      'Social Visual',
    ],
    defaultAspectRatio: '16:9',
    badgeClass: 'bg-teal-500/12 text-teal-800 dark:text-teal-300 border-teal-500/30',
    dotClass: 'bg-teal-500',
    accentBorderClass: 'border-s-teal-500',
    planningHint: 'Define a custom channel name (e.g., Substack, Threads, Discord, Blog, WhatsApp Channel).',
    specificFieldHints: ['captionDraft', 'linkInBio'],
  },
};

export const PLANNER_PLATFORM_LIST: PlannerPlatformId[] = Object.keys(
  PLANNER_PLATFORM_CATALOG
) as PlannerPlatformId[];

export const CONTENT_FORMAT_LIST: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

export const COMMON_TIMEZONES: string[] = [
  'UTC-08:00 (Pacific Standard)',
  'UTC-07:00 (Pacific Daylight / Mountain)',
  'UTC-05:00 (Eastern Time)',
  'UTC+00:00 (UTC / London)',
  'UTC+01:00 (Central European)',
  'UTC+02:00 (Cairo / Eastern European)',
  'UTC+03:00 (Riyadh / Amman / Istanbul)',
  'UTC+04:00 (Dubai / Gulf)',
  'UTC+05:30 (India Standard)',
  'UTC+08:00 (Singapore / Hong Kong)',
  'UTC+09:00 (Tokyo / Seoul)',
  'UTC+10:00 (Sydney)',
];

export const WEEKDAY_NAMES_MON_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEKDAY_NAMES_SUN_FIRST = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DEFAULT_SCHEDULING_PREFERENCES: PlannerSchedulingPreferences = {
  timezone: 'UTC+03:00 (Riyadh / Amman / Istanbul)',
  preferredDays: ['Mon', 'Wed', 'Fri'],
  preferredTimeWindows: {
    YouTube: '14:00',
    'YouTube Shorts': '17:00',
    Instagram: '12:00',
    'Instagram Reels': '18:00',
    TikTok: '19:00',
    LinkedIn: '09:30',
    X: '11:00',
    Newsletter: '08:00',
    Podcast: '07:30',
  },
  weeklyCapacityTarget: 4,
  dailyMaxItems: 2,
  defaultEstimatedMinutes: 90,
};

export const INITIAL_SAMPLE_CAMPAIGNS: PlannerCampaign[] = [
  {
    id: 'camp-creator-ops',
    name: 'Creator Systems Q4 Launch',
    objective: 'Publish flagship multi-platform creator workflow series & grow newsletter signups',
    description:
      'Coordinated rollout connecting YouTube documentaries, LinkedIn carousels, and vertical teardown clips.',
    startDate: '2026-10-15',
    endDate: '2026-11-30',
    targetPlatforms: ['YouTube', 'LinkedIn', 'TikTok', 'Newsletter'],
    color: 'violet',
    isArchived: false,
    createdAt: '2026-10-10',
    updatedAt: '2026-10-24',
  },
  {
    id: 'camp-shorts-sprint',
    name: 'Studio Craft Shorts Sprint',
    objective: 'Consistent 3x/week vertical lighting, audio, and pacing breakdowns',
    description: 'High-signal under-60s production tips repurposed across TikTok, Shorts, and Reels.',
    startDate: '2026-10-20',
    endDate: '2026-11-25',
    targetPlatforms: ['TikTok', 'YouTube Shorts', 'Instagram Reels'],
    color: 'cyan',
    isArchived: false,
    createdAt: '2026-10-18',
    updatedAt: '2026-10-24',
  },
];

// ---------------- Status & Platform Mapping ----------------

export function resolvePlannerPlatformId(item: Pick<PlannerItem, 'platform' | 'platformDetail'>): PlannerPlatformId {
  if (item.platformDetail && PLANNER_PLATFORM_CATALOG[item.platformDetail]) {
    return item.platformDetail;
  }
  if (item.platform === 'X / Twitter') return 'X';
  if (item.platform in PLANNER_PLATFORM_CATALOG) {
    return item.platform as PlannerPlatformId;
  }
  return 'YouTube';
}

export function getDisplayPlatformLabel(
  item: Pick<PlannerItem, 'platform' | 'platformDetail' | 'customPlatformName'>
): string {
  const id = resolvePlannerPlatformId(item);
  if (id === 'Custom' && item.customPlatformName?.trim()) {
    return item.customPlatformName.trim();
  }
  return PLANNER_PLATFORM_CATALOG[id].label;
}

export function mapPlatformIdToBaseContentPlatform(
  platformId: PlannerPlatformId
): ContentPlatform {
  return PLANNER_PLATFORM_CATALOG[platformId]?.basePlatform || 'YouTube';
}

export function resolvePlatformIdFromFreeText(raw: string): PlannerPlatformId {
  const norm = String(raw || '').trim().toLowerCase();
  if (!norm) return 'YouTube';
  if (norm.includes('youtube short') || norm === 'shorts') return 'YouTube Shorts';
  if (norm.includes('youtube')) return 'YouTube';
  if (norm.includes('instagram reel') || norm === 'reels') return 'Instagram Reels';
  if (norm.includes('instagram')) return 'Instagram';
  if (norm.includes('tiktok')) return 'TikTok';
  if (norm.includes('facebook reel')) return 'Facebook Reels';
  if (norm.includes('facebook')) return 'Facebook';
  if (norm === 'x' || norm.includes('twitter') || norm.includes('x (')) return 'X';
  if (norm.includes('linkedin')) return 'LinkedIn';
  if (norm.includes('pinterest')) return 'Pinterest';
  if (norm.includes('snapchat')) return 'Snapchat';
  if (norm.includes('newsletter') || norm.includes('email') || norm.includes('substack')) {
    return 'Newsletter';
  }
  if (norm.includes('podcast') || norm.includes('audio')) return 'Podcast';
  return 'Custom';
}

export function mapProjectStatusToPlannerStatus(
  status: ProjectStatus
): PlannerWorkflowStatus {
  switch (status) {
    case 'In Progress':
      return 'in-progress';
    case 'Ready to Publish':
      return 'ready';
    case 'Published':
      return 'published';
    case 'Draft':
    default:
      return 'planned';
  }
}

export function mapPlannerStatusToProjectStatus(
  status: PlannerWorkflowStatus
): ProjectStatus {
  switch (status) {
    case 'in-progress':
      return 'In Progress';
    case 'ready':
      return 'Ready to Publish';
    case 'published':
      return 'Published';
    case 'cancelled':
    case 'planned':
    default:
      return 'Draft';
  }
}

export function getStoredPlannerStatus(
  item: Pick<PlannerItem, 'status' | 'plannerStatus'>
): PlannerWorkflowStatus {
  if (item.plannerStatus) return item.plannerStatus;
  return mapProjectStatusToPlannerStatus(item.status);
}

/**
 * Computes effective display status including dynamically derived 'overdue' state
 * when scheduled date is strictly before today and item is neither published nor cancelled.
 */
export function getEffectivePlannerStatus(
  item: Pick<PlannerItem, 'status' | 'plannerStatus' | 'plannedDate'>,
  todayIso: string = getTodayIsoDate()
): PlannerDisplayStatus {
  const stored = getStoredPlannerStatus(item);
  if (stored === 'published' || stored === 'cancelled') return stored;
  if (item.plannedDate && /^\d{4}-\d{2}-\d{2}$/.test(item.plannedDate) && item.plannedDate < todayIso) {
    return 'overdue';
  }
  return stored;
}

export const PLANNER_STATUS_META: Record<
  PlannerDisplayStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotClass: string;
    columnAccent: string;
  }
> = {
  planned: {
    label: 'Planned',
    shortLabel: 'Planned',
    badgeClass: 'bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] border-[var(--cf-border-default)]',
    dotClass: 'bg-slate-400',
    columnAccent: 'border-t-slate-400',
  },
  'in-progress': {
    label: 'In Progress',
    shortLabel: 'In Progress',
    badgeClass: 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border-[var(--cf-primary-border)]',
    dotClass: 'bg-[var(--cf-primary)]',
    columnAccent: 'border-t-indigo-500',
  },
  ready: {
    label: 'Ready',
    shortLabel: 'Ready',
    badgeClass: 'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]',
    dotClass: 'bg-[var(--cf-info)]',
    columnAccent: 'border-t-sky-500',
  },
  published: {
    label: 'Published',
    shortLabel: 'Published',
    badgeClass: 'bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] border-[var(--cf-success-border)]',
    dotClass: 'bg-[var(--cf-success)]',
    columnAccent: 'border-t-emerald-500',
  },
  cancelled: {
    label: 'Cancelled',
    shortLabel: 'Cancelled',
    badgeClass: 'bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] border-[var(--cf-border-subtle)] line-through',
    dotClass: 'bg-slate-400',
    columnAccent: 'border-t-slate-400',
  },
  overdue: {
    label: 'Overdue',
    shortLabel: 'Overdue',
    badgeClass: 'bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border-[var(--cf-danger-border)]',
    dotClass: 'bg-[var(--cf-danger)]',
    columnAccent: 'border-t-rose-500',
  },
};

export const PLANNER_PRIORITY_META: Record<
  PlannerPriority,
  { label: string; badgeClass: string }
> = {
  low: {
    label: 'Low',
    badgeClass: 'bg-[var(--cf-bg-surface)] text-[var(--cf-text-muted)] border-[var(--cf-border-subtle)]',
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]',
  },
  high: {
    label: 'High',
    badgeClass: 'bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border-[var(--cf-warning-border)]',
  },
  urgent: {
    label: 'Urgent',
    badgeClass: 'bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border-[var(--cf-danger-border)]',
  },
};

export const CAMPAIGN_COLOR_CLASSES: Record<
  PlannerCampaign['color'],
  { badge: string; bar: string; dot: string; border: string }
> = {
  cyan: {
    badge: 'bg-cyan-500/12 text-cyan-800 dark:text-cyan-300 border-cyan-500/30',
    bar: 'bg-cyan-500',
    dot: 'bg-cyan-500',
    border: 'border-cyan-500/35',
  },
  violet: {
    badge: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
    bar: 'bg-violet-500',
    dot: 'bg-violet-500',
    border: 'border-violet-500/35',
  },
  emerald: {
    badge: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
    border: 'border-emerald-500/35',
  },
  amber: {
    badge: 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30',
    bar: 'bg-amber-500',
    dot: 'bg-amber-500',
    border: 'border-amber-500/35',
  },
  rose: {
    badge: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    bar: 'bg-rose-500',
    dot: 'bg-rose-500',
    border: 'border-rose-500/35',
  },
  indigo: {
    badge: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    bar: 'bg-indigo-500',
    dot: 'bg-indigo-500',
    border: 'border-indigo-500/35',
  },
};

// ---------------- Date & Calendar Math (Pure, Timezone-Safe Local Dates) ----------------

export function parseIsoDateParts(iso: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!match) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function formatIsoDateParts(year: number, month: number, day: number): string {
  const d = new Date(Date.UTC(year, month - 1, day));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const { year, month, day } = parseIsoDateParts(iso);
  return formatIsoDateParts(year, month, day + deltaDays);
}

export function addMonthsIso(iso: string, deltaMonths: number): string {
  const { year, month, day } = parseIsoDateParts(iso);
  const firstOfTarget = new Date(Date.UTC(year, month - 1 + deltaMonths, 1));
  const lastDayOfTarget = new Date(
    Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth() + 1, 0)
  ).getUTCDate();
  return formatIsoDateParts(
    firstOfTarget.getUTCFullYear(),
    firstOfTarget.getUTCMonth() + 1,
    Math.min(day, lastDayOfTarget)
  );
}

export function getDayOfWeekIndex(iso: string): number {
  // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const { year, month, day } = parseIsoDateParts(iso);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function getStartOfWeekIso(iso: string, startWeekOnMonday = true): string {
  const dow = getDayOfWeekIndex(iso);
  const offset = startWeekOnMonday ? (dow === 0 ? -6 : 1 - dow) : -dow;
  return addDaysIso(iso, offset);
}

export function computeWeekLabelForDate(iso: string): string {
  const { year, month, day } = parseIsoDateParts(iso);
  const weekOfMonth = Math.ceil(day / 7);
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `Week ${weekOfMonth} · ${monthNames[Math.max(0, Math.min(11, month - 1))]} ${year}`;
}

export function formatHumanMonthYear(iso: string): string {
  const { year, month } = parseIsoDateParts(iso);
  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return `${monthNames[Math.max(0, Math.min(11, month - 1))]} ${year}`;
}

export function formatHumanDateShort(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Unscheduled';
  const { year, month, day } = parseIsoDateParts(iso);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${weekdays[dow]}, ${months[month - 1]} ${day}`;
}

export interface CalendarGridCell {
  dateStr: string;
  dayNum: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  weekdayLabel: string;
}

export function buildMonthGridCells(
  anchorDateIso: string,
  startWeekOnMonday = true,
  todayIso: string = getTodayIsoDate()
): CalendarGridCell[] {
  const { year, month } = parseIsoDateParts(anchorDateIso);
  const firstOfMonthIso = formatIsoDateParts(year, month, 1);
  const gridStartIso = getStartOfWeekIso(firstOfMonthIso, startWeekOnMonday);
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Always 42 cells (6 weeks) or 35 cells if month fits cleanly in 5 rows
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstDow = getDayOfWeekIndex(firstOfMonthIso);
  const leading = startWeekOnMonday ? (firstDow === 0 ? 6 : firstDow - 1) : firstDow;
  const totalCells = leading + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dateStr = addDaysIso(gridStartIso, i);
    const parts = parseIsoDateParts(dateStr);
    const dow = getDayOfWeekIndex(dateStr);
    cells.push({
      dateStr,
      dayNum: parts.day,
      inCurrentMonth: parts.month === month && parts.year === year,
      isToday: dateStr === todayIso,
      weekdayLabel: weekdays[dow],
    });
  }
  return cells;
}

export function buildWeekGridCells(
  anchorDateIso: string,
  startWeekOnMonday = true,
  todayIso: string = getTodayIsoDate()
): CalendarGridCell[] {
  const startIso = getStartOfWeekIso(anchorDateIso, startWeekOnMonday);
  const anchorParts = parseIsoDateParts(anchorDateIso);
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const dateStr = addDaysIso(startIso, i);
    const parts = parseIsoDateParts(dateStr);
    const dow = getDayOfWeekIndex(dateStr);
    cells.push({
      dateStr,
      dayNum: parts.day,
      inCurrentMonth: parts.month === anchorParts.month,
      isToday: dateStr === todayIso,
      weekdayLabel: weekdays[dow],
    });
  }
  return cells;
}

// ---------------- Normalization, Filtering & Workload Analytics ----------------

export function normalizePlannerItem(item: PlannerItem): PlannerItem {
  const today = getTodayIsoDate();
  const platformDetail = resolvePlannerPlatformId(item);
  const plannerStatus = getStoredPlannerStatus(item);
  const baseStatus = mapPlannerStatusToProjectStatus(plannerStatus);
  const basePlatform = mapPlatformIdToBaseContentPlatform(platformDetail);
  const cleanDate = item.plannedDate || today;

  return {
    ...item,
    platform: basePlatform,
    platformDetail,
    status: baseStatus,
    plannerStatus,
    plannedDate: cleanDate,
    plannedTime: item.plannedTime || '10:00',
    weekLabel: item.weekLabel || computeWeekLabelForDate(cleanDate),
    priority: item.priority || 'medium',
    timezone: item.timezone || DEFAULT_SCHEDULING_PREFERENCES.timezone,
    tags: Array.isArray(item.tags) ? item.tags : [],
    checklist: Array.isArray(item.checklist) ? item.checklist : [],
    mediaAssetIds: Array.isArray(item.mediaAssetIds) ? item.mediaAssetIds : [],
    estimatedMinutes:
      typeof item.estimatedMinutes === 'number' && item.estimatedMinutes >= 0
        ? item.estimatedMinutes
        : 60,
    isArchived: Boolean(item.isArchived),
    createdAt: item.createdAt || today,
    updatedAt: item.updatedAt || today,
  };
}

export interface PlannerFilterCriteria {
  searchQuery?: string;
  platform?: 'All' | PlannerPlatformId;
  format?: 'All' | ContentFormat;
  status?: 'All' | PlannerDisplayStatus;
  priority?: 'All' | PlannerPriority;
  campaignId?: 'All' | 'unassigned' | string;
  projectId?: 'All' | string;
  showArchived?: boolean;
  todayIso?: string;
}

export function filterPlannerItems(
  items: PlannerItem[],
  criteria: PlannerFilterCriteria
): PlannerItem[] {
  const q = (criteria.searchQuery || '').trim().toLowerCase();
  const today = criteria.todayIso || getTodayIsoDate();

  return items.filter((raw) => {
    const item = normalizePlannerItem(raw);
    if (!criteria.showArchived && item.isArchived) return false;
    if (criteria.showArchived && !item.isArchived) return false;

    if (criteria.platform && criteria.platform !== 'All') {
      if (resolvePlannerPlatformId(item) !== criteria.platform) return false;
    }

    if (criteria.format && criteria.format !== 'All') {
      if (item.contentFormat !== criteria.format) return false;
    }

    if (criteria.status && criteria.status !== 'All') {
      const effective = getEffectivePlannerStatus(item, today);
      if (effective !== criteria.status) return false;
    }

    if (criteria.priority && criteria.priority !== 'All') {
      if ((item.priority || 'medium') !== criteria.priority) return false;
    }

    if (criteria.campaignId && criteria.campaignId !== 'All') {
      if (criteria.campaignId === 'unassigned') {
        if (item.campaignId) return false;
      } else if (item.campaignId !== criteria.campaignId) {
        return false;
      }
    }

    if (criteria.projectId && criteria.projectId !== 'All') {
      if (item.projectId !== criteria.projectId) return false;
    }

    if (q) {
      const haystack = [
        item.title,
        item.description || '',
        item.objective,
        item.category || '',
        item.targetAudience || '',
        item.notes || '',
        item.cta || '',
        getDisplayPlatformLabel(item),
        ...(item.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export type WorkloadLevel = 'light' | 'balanced' | 'heavy' | 'overloaded';

export interface PlannerWorkloadSummary {
  plannedThisWeek: number;
  plannedThisMonth: number;
  upcomingDeadlines: PlannerItem[];
  overdueItems: PlannerItem[];
  needsScriptItems: PlannerItem[];
  needsProductionItems: PlannerItem[];
  awaitingReviewItems: PlannerItem[];
  readyToPublishItems: PlannerItem[];
  publishedCount: number;
  estimatedHoursThisWeek: number;
  weeklyLoadLevel: WorkloadLevel;
  weeklyCapacityTarget: number;
  dailyCounts: Record<string, number>;
  overloadedDates: Array<{ date: string; count: number; estimatedMinutes: number }>;
  platformDistribution: Array<{ platform: PlannerPlatformId; count: number }>;
  statusDistribution: Record<PlannerDisplayStatus, number>;
}

export function getDayWorkloadLevel(
  count: number,
  dailyMax = DEFAULT_SCHEDULING_PREFERENCES.dailyMaxItems
): WorkloadLevel {
  if (count === 0) return 'light';
  if (count <= Math.max(1, dailyMax - 1)) return 'balanced';
  if (count === dailyMax) return 'heavy';
  return 'overloaded';
}

export function computeWorkloadSummary(params: {
  plannerItems: PlannerItem[];
  projects: Project[];
  anchorDateIso?: string;
  todayIso?: string;
  startWeekOnMonday?: boolean;
  preferences?: PlannerSchedulingPreferences;
}): PlannerWorkloadSummary {
  const todayIso = params.todayIso || getTodayIsoDate();
  const anchorIso = params.anchorDateIso || todayIso;
  const prefs = params.preferences || DEFAULT_SCHEDULING_PREFERENCES;
  const activeItems = params.plannerItems
    .map(normalizePlannerItem)
    .filter((i) => !i.isArchived);

  const weekStart = getStartOfWeekIso(anchorIso, params.startWeekOnMonday ?? true);
  const weekEnd = addDaysIso(weekStart, 6);
  const anchorParts = parseIsoDateParts(anchorIso);
  const monthPrefix = `${anchorParts.year}-${String(anchorParts.month).padStart(2, '0')}`;
  const upcomingCutoff = addDaysIso(todayIso, 7);

  const projectMap = new Map(params.projects.map((p) => [p.id, p]));

  let plannedThisWeek = 0;
  let plannedThisMonth = 0;
  let estimatedMinutesThisWeek = 0;
  let publishedCount = 0;
  const dailyCounts: Record<string, number> = {};
  const dailyMinutes: Record<string, number> = {};
  const platformCounts = new Map<PlannerPlatformId, number>();
  const statusDistribution: Record<PlannerDisplayStatus, number> = {
    planned: 0,
    'in-progress': 0,
    ready: 0,
    published: 0,
    cancelled: 0,
    overdue: 0,
  };

  const upcomingDeadlines: PlannerItem[] = [];
  const overdueItems: PlannerItem[] = [];
  const needsScriptItems: PlannerItem[] = [];
  const needsProductionItems: PlannerItem[] = [];
  const awaitingReviewItems: PlannerItem[] = [];
  const readyToPublishItems: PlannerItem[] = [];

  for (const item of activeItems) {
    const effectiveStatus = getEffectivePlannerStatus(item, todayIso);
    statusDistribution[effectiveStatus] += 1;

    const pId = resolvePlannerPlatformId(item);
    platformCounts.set(pId, (platformCounts.get(pId) || 0) + 1);

    if (effectiveStatus === 'published') {
      publishedCount += 1;
    }

    if (effectiveStatus !== 'cancelled') {
      dailyCounts[item.plannedDate] = (dailyCounts[item.plannedDate] || 0) + 1;
      dailyMinutes[item.plannedDate] =
        (dailyMinutes[item.plannedDate] || 0) + (item.estimatedMinutes || 60);

      if (item.plannedDate >= weekStart && item.plannedDate <= weekEnd) {
        plannedThisWeek += 1;
        estimatedMinutesThisWeek += item.estimatedMinutes || 60;
      }
      if (item.plannedDate.startsWith(monthPrefix)) {
        plannedThisMonth += 1;
      }
    }

    if (effectiveStatus === 'overdue') {
      overdueItems.push(item);
    }

    if (
      effectiveStatus !== 'published' &&
      effectiveStatus !== 'cancelled' &&
      item.plannedDate >= todayIso &&
      item.plannedDate <= upcomingCutoff
    ) {
      upcomingDeadlines.push(item);
    }

    if (effectiveStatus === 'ready') {
      readyToPublishItems.push(item);
    }

    // Pipeline readiness classification based on linked project + item state
    if (effectiveStatus !== 'published' && effectiveStatus !== 'cancelled') {
      const linkedProj = item.projectId ? projectMap.get(item.projectId) : undefined;
      const hasScript = Boolean(
        linkedProj &&
          (linkedProj.script.hook.trim() || linkedProj.script.mainBody.trim())
      );
      const hasScenes = Boolean(linkedProj && linkedProj.scenes.length > 0);

      if (!hasScript && (effectiveStatus === 'planned' || effectiveStatus === 'overdue')) {
        needsScriptItems.push(item);
      } else if (
        effectiveStatus === 'in-progress' ||
        (linkedProj &&
          (linkedProj.workflowStage === 'Production' ||
            linkedProj.workflowStage === 'Design' ||
            !hasScenes))
      ) {
        needsProductionItems.push(item);
      }

      if (
        (linkedProj && linkedProj.workflowStage === 'Review') ||
        (effectiveStatus === 'ready' && !item.isConfirmedDate)
      ) {
        awaitingReviewItems.push(item);
      }
    }
  }

  upcomingDeadlines.sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  overdueItems.sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));

  const overloadedDates = Object.entries(dailyCounts)
    .filter(([, count]) => count > prefs.dailyMaxItems)
    .map(([date, count]) => ({
      date,
      count,
      estimatedMinutes: dailyMinutes[date] || 0,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const target = Math.max(1, prefs.weeklyCapacityTarget || 4);
  let weeklyLoadLevel: WorkloadLevel = 'balanced';
  if (plannedThisWeek === 0 || plannedThisWeek < Math.ceil(target * 0.5)) {
    weeklyLoadLevel = 'light';
  } else if (plannedThisWeek <= target) {
    weeklyLoadLevel = 'balanced';
  } else if (plannedThisWeek <= target + 2) {
    weeklyLoadLevel = 'heavy';
  } else {
    weeklyLoadLevel = 'overloaded';
  }

  const platformDistribution = Array.from(platformCounts.entries())
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count);

  return {
    plannedThisWeek,
    plannedThisMonth,
    upcomingDeadlines,
    overdueItems,
    needsScriptItems,
    needsProductionItems,
    awaitingReviewItems,
    readyToPublishItems,
    publishedCount,
    estimatedHoursThisWeek: Number((estimatedMinutesThisWeek / 60).toFixed(1)),
    weeklyLoadLevel,
    weeklyCapacityTarget: target,
    dailyCounts,
    overloadedDates,
    platformDistribution,
    statusDistribution,
  };
}

// ---------------- Safe Campaign Management & Builders ----------------

/**
 * Safely deletes a campaign WITHOUT ever deleting associated planner items.
 * All planner items linked to the deleted campaign are preserved with `campaignId: null`.
 */
export function removeCampaignSafely(
  campaigns: PlannerCampaign[],
  plannerItems: PlannerItem[],
  campaignId: string
): {
  campaigns: PlannerCampaign[];
  plannerItems: PlannerItem[];
  unassignedCount: number;
} {
  let unassignedCount = 0;
  const nextItems = plannerItems.map((item) => {
    if (item.campaignId === campaignId) {
      unassignedCount += 1;
      return { ...item, campaignId: null, updatedAt: getTodayIsoDate() };
    }
    return item;
  });
  return {
    campaigns: campaigns.filter((c) => c.id !== campaignId),
    plannerItems: nextItems,
    unassignedCount,
  };
}

export function computeCampaignProgress(
  campaign: PlannerCampaign,
  plannerItems: PlannerItem[]
): {
  total: number;
  published: number;
  ready: number;
  inProgress: number;
  planned: number;
  percentComplete: number;
} {
  const linked = plannerItems.filter(
    (i) => !i.isArchived && i.campaignId === campaign.id && getStoredPlannerStatus(i) !== 'cancelled'
  );
  const total = linked.length;
  let published = 0;
  let ready = 0;
  let inProgress = 0;
  let planned = 0;

  for (const item of linked) {
    const st = getStoredPlannerStatus(item);
    if (st === 'published') published += 1;
    else if (st === 'ready') ready += 1;
    else if (st === 'in-progress') inProgress += 1;
    else planned += 1;
  }

  const weightedDone = published + ready * 0.75 + inProgress * 0.35;
  const percentComplete = total === 0 ? 0 : Math.min(100, Math.round((weightedDone / total) * 100));

  return { total, published, ready, inProgress, planned, percentComplete };
}

export function duplicatePlannerItem(source: PlannerItem): PlannerItem {
  const today = getTodayIsoDate();
  const nextDate = addDaysIso(source.plannedDate || today, 2);
  const now = Date.now();
  return normalizePlannerItem({
    ...source,
    id: `plan-copy-${now}`,
    title: `${source.title} (Copy)`,
    plannedDate: nextDate,
    weekLabel: computeWeekLabelForDate(nextDate),
    status: 'Draft',
    plannerStatus: 'planned',
    isConfirmedDate: false,
    isArchived: false,
    isSampleData: false,
    checklist: (source.checklist || []).map((c, idx) => ({
      ...c,
      id: `chk-${now}-${idx}`,
      completed: false,
    })),
    createdAt: today,
    updatedAt: today,
  });
}

export function buildPlannerItemFromProject(
  project: Project,
  options?: { plannedDate?: string; mode?: 'project' | 'script' | 'storyboard'; campaignId?: string | null }
): PlannerItem {
  const today = getTodayIsoDate();
  const date = options?.plannedDate || project.publish.scheduledDate || project.targetDate || addDaysIso(today, 3);
  const platformDetail = resolvePlannerPlatformId({ platform: project.primaryPlatform });
  const checklist: PlannerChecklistItem[] = [
    { id: `chk-${Date.now()}-1`, text: 'Finalize script & hook', completed: Boolean(project.script.hook.trim()) },
    { id: `chk-${Date.now()}-2`, text: 'Complete visual scenes / storyboard', completed: project.scenes.length > 0 },
    { id: `chk-${Date.now()}-3`, text: 'Prepare thumbnail & design assets', completed: project.publish.checklist.thumbnailSelected },
    { id: `chk-${Date.now()}-4`, text: 'Review captions, CTA & hashtags', completed: project.publish.checklist.captionsReviewed },
  ];

  const modeNote =
    options?.mode === 'script'
      ? `Scheduled from Script Studio (${project.script.hook.slice(0, 100) || 'draft script'}).`
      : options?.mode === 'storyboard'
        ? `Scheduled from Video Studio Storyboard (${project.scenes.length} scenes).`
        : `Linked to project "${project.title}" (${project.workflowStage}).`;

  return normalizePlannerItem({
    id: `plan-proj-${Date.now()}`,
    projectId: project.id,
    scriptProjectId: project.id,
    title: project.title,
    description: project.description,
    objective: project.objective || `Deliver ${project.contentFormat} for ${project.primaryPlatform}`,
    platform: project.primaryPlatform,
    platformDetail,
    contentFormat: project.contentFormat,
    category: project.projectType,
    status: project.status,
    plannerStatus: mapProjectStatusToPlannerStatus(project.status),
    priority: 'high',
    targetAudience: project.targetAudience,
    campaignId: options?.campaignId ?? null,
    plannedDate: date,
    plannedTime: project.publish.scheduledTime || '14:00',
    timezone: DEFAULT_SCHEDULING_PREFERENCES.timezone,
    isConfirmedDate: project.publish.isConfirmedDate,
    weekLabel: computeWeekLabelForDate(date),
    notes: modeNote,
    tags: project.tags || [],
    estimatedMinutes: project.contentFormat === 'Long-form Video' ? 180 : 60,
    checklist,
    platformFields: {
      aspectRatio: project.aspectRatio,
      captionDraft: project.publish.caption,
      hashtags: project.publish.hashtags,
      targetDuration: project.targetDuration,
    },
    isSampleData: false,
    createdAt: today,
    updatedAt: today,
  });
}

export function buildPlannerItemFromIdeaStage5(
  idea: IdeaItem,
  options?: { plannedDate?: string; campaignId?: string | null }
): PlannerItem {
  const today = getTodayIsoDate();
  const date = options?.plannedDate || addDaysIso(today, 4);
  const platformDetail = resolvePlannerPlatformId({ platform: idea.platform });
  return normalizePlannerItem({
    id: `plan-idea-${Date.now()}`,
    projectId: idea.linkedProjectId || idea.convertedProjectId || undefined,
    ideaId: idea.id,
    title: idea.title,
    description: idea.description || idea.coreConcept || '',
    objective: idea.goal || idea.problemOrValue || `Develop idea for ${idea.platform}`,
    platform: idea.platform,
    platformDetail,
    contentFormat: idea.contentFormat,
    category: idea.topic,
    status: 'Draft',
    plannerStatus: 'planned',
    priority: 'medium',
    targetAudience: idea.targetAudience,
    campaignId: options?.campaignId ?? null,
    cta: idea.cta || '',
    tags: idea.tags || [],
    plannedDate: date,
    plannedTime: '14:00',
    timezone: DEFAULT_SCHEDULING_PREFERENCES.timezone,
    isConfirmedDate: false,
    weekLabel: computeWeekLabelForDate(date),
    notes: idea.hook ? `Opening hook: ${idea.hook}` : idea.notes || '',
    estimatedMinutes: 90,
    checklist: (idea.nextSteps && idea.nextSteps.length > 0
      ? idea.nextSteps
      : ['Draft outline & hook', 'Write script', 'Record / design asset', 'Final QA before publishing']
    ).map((step, idx) => ({
      id: `chk-idea-${Date.now()}-${idx}`,
      text: step,
      completed: false,
    })),
    isSampleData: false,
    createdAt: today,
    updatedAt: today,
  });
}

export function buildPlannerItemFromAiSuggestion(
  suggestion: AiScheduledSuggestion,
  options: {
    timezone: string;
    campaignId?: string | null;
    ideas?: IdeaItem[];
    projects?: Project[];
    index?: number;
  }
): PlannerItem {
  const today = getTodayIsoDate();
  const platformDetail = resolvePlatformIdFromFreeText(suggestion.platform);
  const basePlatform = mapPlatformIdToBaseContentPlatform(platformDetail);
  const validFormat = CONTENT_FORMAT_LIST.includes(suggestion.contentFormat as ContentFormat)
    ? (suggestion.contentFormat as ContentFormat)
    : PLANNER_PLATFORM_CATALOG[platformDetail].defaultFormat;

  const matchedProject = suggestion.sourceProjectTitle
    ? options.projects?.find(
        (p) => p.title.toLowerCase() === suggestion.sourceProjectTitle?.toLowerCase()
      )
    : undefined;
  const matchedIdea = suggestion.sourceIdeaTitle
    ? options.ideas?.find(
        (i) => i.title.toLowerCase() === suggestion.sourceIdeaTitle?.toLowerCase()
      )
    : undefined;

  const plannedDate = /^\d{4}-\d{2}-\d{2}$/.test(suggestion.plannedDate)
    ? suggestion.plannedDate
    : addDaysIso(today, (options.index ?? 0) + 1);
  const plannedTime = /^\d{2}:\d{2}$/.test(suggestion.plannedTime)
    ? suggestion.plannedTime
    : '14:00';

  return normalizePlannerItem({
    id: `plan-ai-${Date.now()}-${options.index ?? 0}`,
    projectId: matchedProject?.id,
    ideaId: matchedIdea?.id ?? null,
    scriptProjectId: matchedProject?.id ?? null,
    title: suggestion.title.trim() || 'AI Scheduled Content',
    description: suggestion.description || '',
    objective: suggestion.objective || 'Smart AI Scheduled Deliverable',
    platform: basePlatform,
    platformDetail,
    customPlatformName: platformDetail === 'Custom' ? suggestion.platform : undefined,
    contentFormat: validFormat,
    status: 'Draft',
    plannerStatus: 'planned',
    priority: suggestion.priority || 'medium',
    campaignId: options.campaignId ?? null,
    cta: suggestion.cta || '',
    tags: Array.isArray(suggestion.tags) ? suggestion.tags : [],
    plannedDate,
    plannedTime,
    timezone: options.timezone || DEFAULT_SCHEDULING_PREFERENCES.timezone,
    isConfirmedDate: false,
    weekLabel: computeWeekLabelForDate(plannedDate),
    notes: [
      suggestion.rationale ? `AI Rationale: ${suggestion.rationale}` : '',
      suggestion.repurposedFrom ? `Repurposed from: ${suggestion.repurposedFrom}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    estimatedMinutes: Math.max(15, Math.min(600, Number(suggestion.estimatedMinutes) || 75)),
    checklist: Array.isArray(suggestion.checklist)
      ? suggestion.checklist.map((text, idx) => ({
          id: `chk-ai-${Date.now()}-${options.index ?? 0}-${idx}`,
          text,
          completed: false,
        }))
      : [],
    isSampleData: false,
    createdAt: today,
    updatedAt: today,
  });
}
