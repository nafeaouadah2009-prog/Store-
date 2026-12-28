import type {
  AccountGrowthSnapshot,
  AnalyticsDataSource,
  AnalyticsDatePreset,
  AnalyticsExperimentVariable,
  AnalyticsGoal,
  AnalyticsImportBatch,
  AnalyticsMetricFields,
  AnalyticsMetricKey,
  AnalyticsSavedReport,
  ContentAnalyticsSnapshot,
  ContentFormat,
  DesignProject,
  PlannerCampaign,
  PlannerItem,
  PlatformAccountProfile,
  Project,
  ProjectStatus,
  PublishingHistoryRecord,
  PublishingPlatformId,
  ReviewContentItem,
  ReviewWorkflowStatus,
  StudioScript,
  VideoProductionProject,
} from '../types/creatorflow';
import {
  PUBLISHING_PLATFORMS,
  PUBLISHING_PLATFORM_SPECS,
  mapContentPlatformToPublishingPlatform,
} from './reviewPublishUtils';

// ---------------------------------------------------------------------------
// 1. Metadata, Constants & Honest Platform Connection Notices
// ---------------------------------------------------------------------------

export const ANALYTICS_SOURCE_LABELS: Record<
  AnalyticsDataSource,
  { label: string; shortLabel: string; description: string }
> = {
  manual: {
    label: 'Manual Entry',
    shortLabel: 'Manual',
    description: 'Entered directly by the creator in Analytics Lab.',
  },
  'csv-import': {
    label: 'CSV Import',
    shortLabel: 'CSV',
    description: 'Imported from a validated CSV analytics export file.',
  },
  'json-import': {
    label: 'JSON Import',
    shortLabel: 'JSON',
    description: 'Imported from a structured JSON analytics dataset.',
  },
  'api-sync': {
    label: 'Official API Sync',
    shortLabel: 'API',
    description: 'Synchronized from a verified official platform API.',
  },
};

export interface AnalyticsMetricMetadata {
  key: AnalyticsMetricKey;
  label: string;
  shortLabel: string;
  unit: 'count' | 'minutes' | 'seconds' | 'percent';
  videoFocused?: boolean;
  description: string;
}

export const ANALYTICS_METRIC_META: Record<AnalyticsMetricKey, AnalyticsMetricMetadata> = {
  views: {
    key: 'views',
    label: 'Views',
    shortLabel: 'Views',
    unit: 'count',
    description: 'Recorded video or post views from your analytics source.',
  },
  reach: {
    key: 'reach',
    label: 'Reach',
    shortLabel: 'Reach',
    unit: 'count',
    description: 'Unique accounts reached during the measurement period.',
  },
  impressions: {
    key: 'impressions',
    label: 'Impressions',
    shortLabel: 'Impr.',
    unit: 'count',
    description: 'Total times the post or thumbnail was displayed.',
  },
  likes: {
    key: 'likes',
    label: 'Likes / Reactions',
    shortLabel: 'Likes',
    unit: 'count',
    description: 'Total likes or reactions recorded for this content.',
  },
  comments: {
    key: 'comments',
    label: 'Comments / Replies',
    shortLabel: 'Comments',
    unit: 'count',
    description: 'Total audience comments or replies.',
  },
  shares: {
    key: 'shares',
    label: 'Shares / Reposts',
    shortLabel: 'Shares',
    unit: 'count',
    description: 'Total shares, reposts, or forwards.',
  },
  saves: {
    key: 'saves',
    label: 'Saves / Bookmarks',
    shortLabel: 'Saves',
    unit: 'count',
    description: 'Total saves or bookmarks recorded.',
  },
  clicks: {
    key: 'clicks',
    label: 'Link / Profile Clicks',
    shortLabel: 'Clicks',
    unit: 'count',
    description: 'Recorded outbound link, card, or profile clicks.',
  },
  watchTimeMinutes: {
    key: 'watchTimeMinutes',
    label: 'Watch Time (min)',
    shortLabel: 'Watch Time',
    unit: 'minutes',
    videoFocused: true,
    description: 'Cumulative watch time in minutes (video formats only).',
  },
  avgViewDurationSec: {
    key: 'avgViewDurationSec',
    label: 'Avg. View Duration (s)',
    shortLabel: 'Avg Dur.',
    unit: 'seconds',
    videoFocused: true,
    description: 'Average view duration in seconds (video formats only).',
  },
  completionRatePct: {
    key: 'completionRatePct',
    label: 'Completion Rate (%)',
    shortLabel: 'Completion',
    unit: 'percent',
    videoFocused: true,
    description: 'Percentage of viewers completing the video or carousel.',
  },
};

export const ANALYTICS_EXPERIMENT_VARIABLES: AnalyticsExperimentVariable[] = [
  'Opening Hook',
  'Caption Structure',
  'Video Length',
  'Thumbnail / Design',
  'Publishing Schedule',
  'CTA Style',
  'Content Format',
  'Other',
];

export const PLATFORM_UNAVAILABLE_API_INSTRUCTIONS: Record<PublishingPlatformId, string> = {
  Instagram:
    'Official Instagram Graph API OAuth is not connected in this workspace. Export post insights from Meta Business Suite or log snapshots manually here. Live demographic splits and real-time story exits are unavailable without an approved Meta Business API connection.',
  Facebook:
    'Official Facebook Page Insights API is not connected. Export CSV reports from Meta Business Suite and import them here, or log snapshots manually. Automated follower polling and ad-spend attribution are unavailable.',
  TikTok:
    'Official TikTok Display / Analytics API is not connected. Export your overview or video CSV from TikTok Studio Web and import it here, or add snapshots manually. Real-time retention curves and traffic-source splits are unavailable without API access.',
  YouTube:
    'Official YouTube Analytics API is not connected. Export Table Data CSV from YouTube Studio Analytics and import it here, or log historical snapshots manually. Live CTR, traffic-source splits, and revenue metrics are unavailable until OAuth is integrated.',
  'YouTube Shorts':
    'Official YouTube Analytics API is not connected. Export Shorts performance CSV from YouTube Studio or enter manual snapshots here. Real-time Viewed-vs-Swiped-Away ratios are unavailable automatically.',
  X: 'Official X (Twitter) Analytics API is not connected. Export post analytics CSV from X Premium Analytics or log manual snapshots here. Live impression polling and follower demographics are unavailable.',
  LinkedIn:
    'Official LinkedIn Member/Organization Analytics API is not connected. Export post/page XLS/CSV data from LinkedIn Analytics (convert to CSV) or record manual snapshots here. Automated audience job-title demographics are unavailable.',
  Pinterest:
    'Official Pinterest Analytics API is not connected. Export Pin performance CSV from Pinterest Analytics and import it here, or add manual snapshots. Real-time outbound click attribution is unavailable automatically.',
};

export function createDefaultPlatformAccounts(nowIso = '2026-01-01T00:00:00.000Z'): PlatformAccountProfile[] {
  return PUBLISHING_PLATFORMS.map((platform) => ({
    id: `acct-${platform.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    platform,
    handle: '',
    displayName: `${PUBLISHING_PLATFORM_SPECS[platform].label} Channel`,
    connectionStatus: 'manual-only',
    officialApiNotice: PLATFORM_UNAVAILABLE_API_INSTRUCTIONS[platform],
    notes: '',
    updatedAt: nowIso,
  }));
}

export function mergePlatformAccounts(
  saved?: PlatformAccountProfile[]
): PlatformAccountProfile[] {
  const defaults = createDefaultPlatformAccounts();
  if (!Array.isArray(saved) || saved.length === 0) return defaults;
  const byPlatform = new Map(saved.map((a) => [a.platform, a]));
  return defaults.map((def) => {
    const existing = byPlatform.get(def.platform);
    if (!existing) return def;
    return {
      ...def,
      ...existing,
      // Never fabricate an active API connection state
      connectionStatus: existing.connectionStatus === 'not-connected' ? 'not-connected' : 'manual-only',
      officialApiNotice: existing.officialApiNotice || def.officialApiNotice,
    };
  });
}

// ---------------------------------------------------------------------------
// 2. Real Calendar Date Validation & Date Range Presets (7 Presets + Custom)
// ---------------------------------------------------------------------------

export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || '').trim());
  if (!match) return false;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function extractIsoDatePart(isoOrDate?: string | null): string {
  if (!isoOrDate) return '';
  const trimmed = String(isoOrDate).trim();
  const datePart = trimmed.slice(0, 10);
  return isValidIsoDate(datePart) ? datePart : '';
}

function formatUtcIsoDate(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addUtcDays(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return formatUtcIsoDate(dt);
}

export interface ResolvedAnalyticsDateRange {
  preset: AnalyticsDatePreset;
  label: string;
  startDate: string; // YYYY-MM-DD inclusive
  endDate: string; // YYYY-MM-DD inclusive
  previousStartDate: string;
  previousEndDate: string;
  dayCount: number;
}

export function resolveAnalyticsDateRange(
  preset: AnalyticsDatePreset,
  customStart?: string,
  customEnd?: string,
  referenceDateIso?: string
): ResolvedAnalyticsDateRange {
  const todayIso =
    referenceDateIso && isValidIsoDate(referenceDateIso.slice(0, 10))
      ? referenceDateIso.slice(0, 10)
      : formatUtcIsoDate(new Date());

  const [ty, tm] = todayIso.split('-').map(Number);

  let startDate = todayIso;
  let endDate = todayIso;
  let label = 'Today';

  switch (preset) {
    case 'today':
      startDate = todayIso;
      endDate = todayIso;
      label = 'Today';
      break;
    case '7d':
      startDate = addUtcDays(todayIso, -6);
      endDate = todayIso;
      label = 'Last 7 days';
      break;
    case '30d':
      startDate = addUtcDays(todayIso, -29);
      endDate = todayIso;
      label = 'Last 30 days';
      break;
    case '90d':
      startDate = addUtcDays(todayIso, -89);
      endDate = todayIso;
      label = 'Last 90 days';
      break;
    case 'this-month': {
      startDate = `${ty}-${String(tm).padStart(2, '0')}-01`;
      endDate = todayIso;
      label = 'This month';
      break;
    }
    case 'prev-month': {
      const firstOfThisMonth = new Date(Date.UTC(ty, tm - 1, 1));
      const lastOfPrevMonth = new Date(firstOfThisMonth.getTime() - 86400000);
      const py = lastOfPrevMonth.getUTCFullYear();
      const pm = lastOfPrevMonth.getUTCMonth() + 1;
      startDate = `${py}-${String(pm).padStart(2, '0')}-01`;
      endDate = formatUtcIsoDate(lastOfPrevMonth);
      label = 'Previous month';
      break;
    }
    case 'custom': {
      const validStart = customStart && isValidIsoDate(customStart) ? customStart : addUtcDays(todayIso, -29);
      const validEnd = customEnd && isValidIsoDate(customEnd) ? customEnd : todayIso;
      if (validStart <= validEnd) {
        startDate = validStart;
        endDate = validEnd;
      } else {
        startDate = validEnd;
        endDate = validStart;
      }
      label = `${startDate} to ${endDate}`;
      break;
    }
  }

  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  const dayCount = Math.max(1, Math.round((endMs - startMs) / 86400000) + 1);
  const previousEndDate = addUtcDays(startDate, -1);
  const previousStartDate = addUtcDays(previousEndDate, -(dayCount - 1));

  return {
    preset,
    label,
    startDate,
    endDate,
    previousStartDate,
    previousEndDate,
    dayCount,
  };
}

export function isDateInRange(dateStr: string | undefined, startDate: string, endDate: string): boolean {
  const iso = extractIsoDatePart(dateStr);
  if (!iso) return false;
  return iso >= startDate && iso <= endDate;
}

// ---------------------------------------------------------------------------
// 3. Metric Math & Missing-Data Integrity (Never Substitute 0 for Unknown)
// ---------------------------------------------------------------------------

export function isFiniteNonNeg(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

export function computeSnapshotEngagement(metrics: AnalyticsMetricFields): number | null {
  const parts = [metrics.likes, metrics.comments, metrics.shares, metrics.saves, metrics.clicks].filter(
    isFiniteNonNeg
  );
  if (parts.length === 0) return null;
  return parts.reduce((sum, v) => sum + v, 0);
}

export interface ComputedEngagementRate {
  ratePct: number;
  denominator: 'views' | 'reach' | 'impressions';
  engagementTotal: number;
  denominatorValue: number;
}

export function computeEngagementRate(
  metrics: AnalyticsMetricFields
): ComputedEngagementRate | null {
  const engagementTotal = computeSnapshotEngagement(metrics);
  if (engagementTotal === null) return null;

  if (isFiniteNonNeg(metrics.views) && metrics.views > 0) {
    return {
      ratePct: Number(((engagementTotal / metrics.views) * 100).toFixed(2)),
      denominator: 'views',
      engagementTotal,
      denominatorValue: metrics.views,
    };
  }
  if (isFiniteNonNeg(metrics.reach) && metrics.reach > 0) {
    return {
      ratePct: Number(((engagementTotal / metrics.reach) * 100).toFixed(2)),
      denominator: 'reach',
      engagementTotal,
      denominatorValue: metrics.reach,
    };
  }
  if (isFiniteNonNeg(metrics.impressions) && metrics.impressions > 0) {
    return {
      ratePct: Number(((engagementTotal / metrics.impressions) * 100).toFixed(2)),
      denominator: 'impressions',
      engagementTotal,
      denominatorValue: metrics.impressions,
    };
  }
  return null;
}

export function getAvailableMetricKeysForSnapshot(
  metrics: AnalyticsMetricFields
): AnalyticsMetricKey[] {
  return (Object.keys(ANALYTICS_METRIC_META) as AnalyticsMetricKey[]).filter((k) =>
    isFiniteNonNeg(metrics[k])
  );
}

export function formatAnalyticsNumber(val: number | null | undefined, unit: AnalyticsMetricMetadata['unit'] = 'count'): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return 'No data';
  if (unit === 'percent') return `${val.toFixed(1)}%`;
  if (unit === 'seconds') {
    const mins = Math.floor(val / 60);
    const secs = Math.round(val % 60);
    return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
  }
  if (unit === 'minutes') {
    if (val >= 60) {
      return `${(val / 60).toFixed(1)}h`;
    }
    return `${val.toLocaleString(undefined, { maximumFractionDigits: 1 })} min`;
  }
  return Math.round(val).toLocaleString();
}

// ---------------------------------------------------------------------------
// 4. Unified Trackable Content Catalog & Confirmed Publication Integrity
// ---------------------------------------------------------------------------

export interface TrackableContentRecord {
  contentId: string;
  title: string;
  platform: PublishingPlatformId;
  contentFormat: ContentFormat;
  projectId: string | null;
  projectTitle: string;
  reviewItemId: string | null;
  scriptId: string | null;
  designId: string | null;
  videoProjectId: string | null;
  campaignId: string | null;
  status: ReviewWorkflowStatus | ProjectStatus;
  /** Strictly populated ONLY from confirmed publishing history / published review item */
  isConfirmedPublished: boolean;
  publishedAt?: string;
  publishedUrl?: string;
  plannedDate?: string;
  latestSnapshot?: ContentAnalyticsSnapshot;
  snapshotCount: number;
  allSnapshots: ContentAnalyticsSnapshot[];
}

export interface AnalyticsFilterState {
  datePreset: AnalyticsDatePreset;
  customStartDate?: string;
  customEndDate?: string;
  platform: 'All' | PublishingPlatformId;
  projectId: 'All' | string;
  contentFormat: 'All' | ContentFormat;
  contentStatus: 'All' | ReviewWorkflowStatus | ProjectStatus;
  campaignId: 'All' | string;
  publishedDateFilter?: string; // optional exact YYYY-MM-DD filter
  searchQuery?: string;
}

export function buildTrackableContentCatalog(params: {
  projects: Project[];
  reviewItems: ReviewContentItem[];
  publishingHistory: PublishingHistoryRecord[];
  plannerItems: PlannerItem[];
  scripts: StudioScript[];
  designs: DesignProject[];
  videoProjects: VideoProductionProject[];
  snapshots: ContentAnalyticsSnapshot[];
}): TrackableContentRecord[] {
  const {
    projects,
    reviewItems,
    publishingHistory,
    plannerItems,
    scripts,
    designs,
    videoProjects,
    snapshots,
  } = params;

  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const historyByReviewId = new Map(publishingHistory.map((h) => [h.reviewItemId, h]));
  const map = new Map<string, TrackableContentRecord>();

  // 1. Seed from Review Items (primary link to Review Center & Publish Center)
  for (const ri of reviewItems) {
    const proj = projectMap.get(ri.projectId);
    const hist = historyByReviewId.get(ri.id);
    const planner = plannerItems.find(
      (pi) => pi.id === ri.plannerItemId || pi.projectId === ri.projectId
    );
    const script = scripts.find((s) => s.id === ri.scriptId || s.projectId === ri.projectId);
    const design = designs.find((d) => d.id === ri.designId || d.projectId === ri.projectId);
    const video = videoProjects.find(
      (v) => v.id === ri.videoProjectId || v.projectId === ri.projectId
    );

    const confirmedPublishedAt =
      (hist?.status === 'Published' && hist.publishedAt) ||
      (ri.status === 'Published' && ri.publishedAt) ||
      undefined;

    map.set(ri.id, {
      contentId: ri.id,
      title: ri.title,
      platform: ri.activePackagePlatform || ri.targetPlatform,
      contentFormat: ri.contentFormat,
      projectId: ri.projectId || null,
      projectTitle: proj?.title || ri.title,
      reviewItemId: ri.id,
      scriptId: script?.id ?? ri.scriptId ?? null,
      designId: design?.id ?? ri.designId ?? null,
      videoProjectId: video?.id ?? ri.videoProjectId ?? null,
      campaignId: planner?.campaignId ?? null,
      status: ri.status,
      isConfirmedPublished: Boolean(confirmedPublishedAt),
      publishedAt: confirmedPublishedAt,
      publishedUrl: hist?.publishedUrl || ri.publishedUrl || undefined,
      plannedDate: ri.plannedPublishDate || planner?.plannedDate || proj?.targetDate || undefined,
      snapshotCount: 0,
      allSnapshots: [],
    });
  }

  // 1b. Register confirmed Publishing History entries not directly covered by an existing Review Item
  for (const hist of publishingHistory) {
    const key = hist.reviewItemId || hist.id;
    if (map.has(key)) continue;
    const isConfirmed = hist.status === 'Published' && Boolean(hist.publishedAt);
    if (!isConfirmed) continue;
    const proj = hist.projectId ? projectMap.get(hist.projectId) : undefined;
    map.set(key, {
      contentId: key,
      title: hist.contentTitle || proj?.title || 'Published Content',
      platform: hist.platform,
      contentFormat: hist.contentFormat,
      projectId: hist.projectId || null,
      projectTitle: hist.projectTitle || proj?.title || 'Unlinked Content',
      reviewItemId: hist.reviewItemId || null,
      scriptId: null,
      designId: null,
      videoProjectId: null,
      campaignId: null,
      status: hist.status,
      isConfirmedPublished: true,
      publishedAt: hist.publishedAt,
      publishedUrl: hist.publishedUrl,
      plannedDate: hist.plannedDate,
      snapshotCount: 0,
      allSnapshots: [],
    });
  }

  // 2. Include any Projects that don't yet have a Review Item
  for (const proj of projects) {
    if (proj.isArchived) continue;
    const alreadyCovered = Array.from(map.values()).some((c) => c.projectId === proj.id);
    if (alreadyCovered) continue;
    const planner = plannerItems.find((pi) => pi.projectId === proj.id);
    const script = scripts.find((s) => s.projectId === proj.id);
    const design = designs.find((d) => d.projectId === proj.id);
    const video = videoProjects.find((v) => v.projectId === proj.id);
    const hist = publishingHistory.find(
      (h) => h.projectId === proj.id && h.status === 'Published' && h.publishedAt
    );

    map.set(proj.id, {
      contentId: proj.id,
      title: proj.title,
      platform: mapContentPlatformToPublishingPlatform(proj.primaryPlatform, proj.contentFormat),
      contentFormat: proj.contentFormat,
      projectId: proj.id,
      projectTitle: proj.title,
      reviewItemId: null,
      scriptId: script?.id ?? null,
      designId: design?.id ?? null,
      videoProjectId: video?.id ?? null,
      campaignId: planner?.campaignId ?? null,
      status: proj.status,
      isConfirmedPublished: Boolean(hist?.publishedAt),
      publishedAt: hist?.publishedAt,
      publishedUrl: hist?.publishedUrl,
      plannedDate: planner?.plannedDate || proj.targetDate || undefined,
      snapshotCount: 0,
      allSnapshots: [],
    });
  }

  // 3. Attach historical snapshots & register any imported standalone content items
  for (const snap of snapshots) {
    let record =
      map.get(snap.contentId) ||
      (snap.reviewItemId ? map.get(snap.reviewItemId) : undefined) ||
      (snap.projectId
        ? Array.from(map.values()).find(
            (r) => r.projectId === snap.projectId && r.platform === snap.platform
          )
        : undefined);

    if (!record) {
      const proj = snap.projectId ? projectMap.get(snap.projectId) : undefined;
      record = {
        contentId: snap.contentId,
        title: snap.contentTitle,
        platform: snap.platform,
        contentFormat: snap.contentFormat,
        projectId: snap.projectId ?? null,
        projectTitle: proj?.title || 'Unlinked Content',
        reviewItemId: snap.reviewItemId ?? null,
        scriptId: null,
        designId: null,
        videoProjectId: null,
        campaignId: snap.campaignId ?? null,
        status: snap.contentStatus || (snap.publishedAt ? 'Published' : 'Draft'),
        isConfirmedPublished: Boolean(snap.publishedAt && isValidIsoDate(snap.publishedAt.slice(0, 10))),
        publishedAt: snap.publishedAt,
        snapshotCount: 0,
        allSnapshots: [],
      };
      map.set(record.contentId, record);
    }

    record.allSnapshots.push(snap);
  }

  // Sort each record's snapshots chronologically (oldest -> newest) & expose latestSnapshot
  const out = Array.from(map.values());
  for (const rec of out) {
    rec.allSnapshots.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
    rec.snapshotCount = rec.allSnapshots.length;
    rec.latestSnapshot =
      rec.allSnapshots.length > 0 ? rec.allSnapshots[rec.allSnapshots.length - 1] : undefined;
  }

  return out;
}

export function filterAnalyticsSnapshots(
  snapshots: ContentAnalyticsSnapshot[],
  filters: AnalyticsFilterState,
  range: ResolvedAnalyticsDateRange,
  catalogMap?: Map<string, TrackableContentRecord>
): ContentAnalyticsSnapshot[] {
  const q = (filters.searchQuery || '').trim().toLowerCase();
  return snapshots.filter((snap) => {
    const rec = catalogMap?.get(snap.contentId);
    if (!isDateInRange(snap.recordedAt, range.startDate, range.endDate)) return false;
    if (filters.platform !== 'All' && snap.platform !== filters.platform) return false;
    if (filters.projectId !== 'All' && (snap.projectId || rec?.projectId) !== filters.projectId) {
      return false;
    }
    if (filters.contentFormat !== 'All' && snap.contentFormat !== filters.contentFormat) {
      return false;
    }
    const status = rec?.status || snap.contentStatus;
    if (filters.contentStatus !== 'All' && status !== filters.contentStatus) return false;
    const campId = rec?.campaignId || snap.campaignId;
    if (filters.campaignId !== 'All' && campId !== filters.campaignId) return false;
    if (filters.publishedDateFilter && isValidIsoDate(filters.publishedDateFilter)) {
      const pubIso = extractIsoDatePart(rec?.publishedAt || snap.publishedAt);
      if (pubIso !== filters.publishedDateFilter) return false;
    }
    if (q) {
      const hay = `${snap.contentTitle} ${snap.platform} ${snap.contentFormat} ${rec?.projectTitle || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function filterTrackableCatalog(
  catalog: TrackableContentRecord[],
  filters: AnalyticsFilterState
): TrackableContentRecord[] {
  const q = (filters.searchQuery || '').trim().toLowerCase();
  return catalog.filter((rec) => {
    if (filters.platform !== 'All' && rec.platform !== filters.platform) return false;
    if (filters.projectId !== 'All' && rec.projectId !== filters.projectId) return false;
    if (filters.contentFormat !== 'All' && rec.contentFormat !== filters.contentFormat) {
      return false;
    }
    if (filters.contentStatus !== 'All' && rec.status !== filters.contentStatus) return false;
    if (filters.campaignId !== 'All' && rec.campaignId !== filters.campaignId) return false;
    if (filters.publishedDateFilter && isValidIsoDate(filters.publishedDateFilter)) {
      const pubIso = extractIsoDatePart(rec.publishedAt);
      if (pubIso !== filters.publishedDateFilter) return false;
    }
    if (q) {
      const hay = `${rec.title} ${rec.platform} ${rec.contentFormat} ${rec.projectTitle}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getLatestSnapshotsByContent(
  snapshots: ContentAnalyticsSnapshot[]
): ContentAnalyticsSnapshot[] {
  const latestMap = new Map<string, ContentAnalyticsSnapshot>();
  for (const snap of snapshots) {
    const key = `${snap.contentId}::${snap.platform}`;
    const existing = latestMap.get(key);
    if (!existing || snap.recordedAt >= existing.recordedAt) {
      latestMap.set(key, snap);
    }
  }
  return Array.from(latestMap.values());
}

// ---------------------------------------------------------------------------
// 5. Dashboard Summary & Trend Aggregator (Honest Missing Data Handling)
// ---------------------------------------------------------------------------

export interface MetricAggregateCard {
  value: number | null;
  availableCount: number;
  missingCount: number;
  previousValue: number | null;
  deltaPct: number | null;
  sources: AnalyticsDataSource[];
  lastUpdatedAt: string | null;
  periodLabel: string;
}

export interface TrendDataPoint {
  date: string;
  views: number | null;
  reach: number | null;
  impressions: number | null;
  engagement: number | null;
  publishedCount: number;
  snapshotCount: number;
}

export interface RecentPerformanceChange {
  contentId: string;
  contentTitle: string;
  platform: PublishingPlatformId;
  metricLabel: string;
  previousValue: number;
  currentValue: number;
  delta: number;
  deltaPct: number | null;
  previousDate: string;
  currentDate: string;
  source: AnalyticsDataSource;
}

export interface AnalyticsDashboardSummary {
  range: ResolvedAnalyticsDateRange;
  trackedContentCount: number;
  confirmedPublishedCount: number;
  snapshotCountInRange: number;
  sourcesUsed: AnalyticsDataSource[];
  lastUpdatedAt: string | null;
  views: MetricAggregateCard;
  reach: MetricAggregateCard;
  impressions: MetricAggregateCard;
  engagement: MetricAggregateCard;
  engagementRate: {
    value: number | null;
    denominatorUsed: string | null;
    validContentCount: number;
    sources: AnalyticsDataSource[];
    lastUpdatedAt: string | null;
    periodLabel: string;
  };
  audienceGrowth: {
    followerDelta: number | null;
    latestFollowers: number | null;
    earliestFollowers: number | null;
    snapshotCount: number;
    sources: AnalyticsDataSource[];
    lastUpdatedAt: string | null;
    periodLabel: string;
  };
  trends: TrendDataPoint[];
  recentChanges: RecentPerformanceChange[];
}

function aggregateNumericMetric(
  latestCurrent: ContentAnalyticsSnapshot[],
  latestPrevious: ContentAnalyticsSnapshot[],
  extractor: (snap: ContentAnalyticsSnapshot) => number | null,
  periodLabel: string
): MetricAggregateCard {
  let sum = 0;
  let availableCount = 0;
  let missingCount = 0;
  const sources = new Set<AnalyticsDataSource>();
  let lastUpdatedAt: string | null = null;

  for (const snap of latestCurrent) {
    const v = extractor(snap);
    if (v !== null && Number.isFinite(v)) {
      sum += v;
      availableCount += 1;
      sources.add(snap.source);
      if (!lastUpdatedAt || snap.updatedAt > lastUpdatedAt) {
        lastUpdatedAt = snap.updatedAt;
      }
    } else {
      missingCount += 1;
    }
  }

  let prevSum = 0;
  let prevAvail = 0;
  for (const snap of latestPrevious) {
    const v = extractor(snap);
    if (v !== null && Number.isFinite(v)) {
      prevSum += v;
      prevAvail += 1;
    }
  }

  const value = availableCount > 0 ? sum : null;
  const previousValue = prevAvail > 0 ? prevSum : null;
  const deltaPct =
    value !== null && previousValue !== null && previousValue > 0
      ? Number((((value - previousValue) / previousValue) * 100).toFixed(1))
      : null;

  return {
    value,
    availableCount,
    missingCount,
    previousValue,
    deltaPct,
    sources: Array.from(sources),
    lastUpdatedAt,
    periodLabel,
  };
}

export function computeAnalyticsDashboardSummary(params: {
  catalog: TrackableContentRecord[];
  allSnapshots: ContentAnalyticsSnapshot[];
  growthSnapshots: AccountGrowthSnapshot[];
  filters: AnalyticsFilterState;
  referenceDateIso?: string;
}): AnalyticsDashboardSummary {
  const { catalog, allSnapshots, growthSnapshots, filters, referenceDateIso } = params;
  const range = resolveAnalyticsDateRange(
    filters.datePreset,
    filters.customStartDate,
    filters.customEndDate,
    referenceDateIso
  );

  const catalogMap = new Map(catalog.map((c) => [c.contentId, c]));
  const filteredCatalog = filterTrackableCatalog(catalog, filters);
  const currentRangeSnapshots = filterAnalyticsSnapshots(allSnapshots, filters, range, catalogMap);

  const prevRange: ResolvedAnalyticsDateRange = {
    ...range,
    startDate: range.previousStartDate,
    endDate: range.previousEndDate,
  };
  const previousRangeSnapshots = filterAnalyticsSnapshots(
    allSnapshots,
    filters,
    prevRange,
    catalogMap
  );

  const latestCurrent = getLatestSnapshotsByContent(currentRangeSnapshots);
  const latestPrevious = getLatestSnapshotsByContent(previousRangeSnapshots);

  // Confirmed published posts strictly from items with verified publishedAt within selected date range
  const confirmedPublishedInRange = filteredCatalog.filter(
    (c) => c.isConfirmedPublished && isDateInRange(c.publishedAt, range.startDate, range.endDate)
  );

  const views = aggregateNumericMetric(
    latestCurrent,
    latestPrevious,
    (s) => (isFiniteNonNeg(s.metrics.views) ? s.metrics.views : null),
    range.label
  );
  const reach = aggregateNumericMetric(
    latestCurrent,
    latestPrevious,
    (s) => (isFiniteNonNeg(s.metrics.reach) ? s.metrics.reach : null),
    range.label
  );
  const impressions = aggregateNumericMetric(
    latestCurrent,
    latestPrevious,
    (s) => (isFiniteNonNeg(s.metrics.impressions) ? s.metrics.impressions : null),
    range.label
  );
  const engagement = aggregateNumericMetric(
    latestCurrent,
    latestPrevious,
    (s) => computeSnapshotEngagement(s.metrics),
    range.label
  );

  // Valid engagement rate only from snapshots with BOTH engagement AND a positive denominator
  const rateRecords = latestCurrent
    .map((s) => ({ snap: s, calc: computeEngagementRate(s.metrics) }))
    .filter((r): r is { snap: ContentAnalyticsSnapshot; calc: ComputedEngagementRate } => Boolean(r.calc));

  const rateSources = Array.from(new Set(rateRecords.map((r) => r.snap.source)));
  let rateLastUpdated: string | null = null;
  let totalValidEng = 0;
  let totalValidDenom = 0;
  const denomTypes = new Set<string>();
  for (const r of rateRecords) {
    totalValidEng += r.calc.engagementTotal;
    totalValidDenom += r.calc.denominatorValue;
    denomTypes.add(r.calc.denominator);
    if (!rateLastUpdated || r.snap.updatedAt > rateLastUpdated) {
      rateLastUpdated = r.snap.updatedAt;
    }
  }

  // Account growth strictly from historical follower snapshots (NEVER inferred from engagement)
  const filteredGrowth = growthSnapshots
    .filter((g) => {
      if (filters.platform !== 'All' && g.platform !== filters.platform) return false;
      if (!isDateInRange(g.recordedAt, range.startDate, range.endDate)) return false;
      return isFiniteNonNeg(g.followers);
    })
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));

  // Compute per-platform follower delta so multiple platforms don't corrupt each other
  const growthByPlatform = new Map<PublishingPlatformId, AccountGrowthSnapshot[]>();
  for (const g of filteredGrowth) {
    const arr = growthByPlatform.get(g.platform) || [];
    arr.push(g);
    growthByPlatform.set(g.platform, arr);
  }
  let hasGrowthDelta = false;
  let summedDelta = 0;
  let summedLatestFollowers = 0;
  let summedEarliestFollowers = 0;
  let hasAnyFollowers = false;
  for (const arr of growthByPlatform.values()) {
    const first = arr[0];
    const last = arr[arr.length - 1];
    if (isFiniteNonNeg(last.followers)) {
      summedLatestFollowers += last.followers;
      hasAnyFollowers = true;
    }
    if (isFiniteNonNeg(first.followers)) {
      summedEarliestFollowers += first.followers;
    }
    if (arr.length >= 2 && isFiniteNonNeg(first.followers) && isFiniteNonNeg(last.followers)) {
      summedDelta += last.followers - first.followers;
      hasGrowthDelta = true;
    }
  }

  const growthSources = Array.from(new Set(filteredGrowth.map((g) => g.source)));
  const growthLastUpdated =
    filteredGrowth.length > 0 ? filteredGrowth[filteredGrowth.length - 1].recordedAt : null;

  // Daily trend points across dates that have actual snapshots or confirmed publications
  const dateBuckets = new Map<
    string,
    {
      views: number;
      hasViews: boolean;
      reach: number;
      hasReach: boolean;
      impressions: number;
      hasImpr: boolean;
      engagement: number;
      hasEng: boolean;
      publishedCount: number;
      snapshotCount: number;
    }
  >();

  const ensureBucket = (dateKey: string) => {
    let b = dateBuckets.get(dateKey);
    if (!b) {
      b = {
        views: 0,
        hasViews: false,
        reach: 0,
        hasReach: false,
        impressions: 0,
        hasImpr: false,
        engagement: 0,
        hasEng: false,
        publishedCount: 0,
        snapshotCount: 0,
      };
      dateBuckets.set(dateKey, b);
    }
    return b;
  };

  for (const snap of currentRangeSnapshots) {
    const dk = extractIsoDatePart(snap.recordedAt);
    if (!dk) continue;
    const b = ensureBucket(dk);
    b.snapshotCount += 1;
    if (isFiniteNonNeg(snap.metrics.views)) {
      b.views += snap.metrics.views;
      b.hasViews = true;
    }
    if (isFiniteNonNeg(snap.metrics.reach)) {
      b.reach += snap.metrics.reach;
      b.hasReach = true;
    }
    if (isFiniteNonNeg(snap.metrics.impressions)) {
      b.impressions += snap.metrics.impressions;
      b.hasImpr = true;
    }
    const eng = computeSnapshotEngagement(snap.metrics);
    if (eng !== null) {
      b.engagement += eng;
      b.hasEng = true;
    }
  }

  for (const pub of confirmedPublishedInRange) {
    const dk = extractIsoDatePart(pub.publishedAt);
    if (!dk) continue;
    ensureBucket(dk).publishedCount += 1;
  }

  const trends: TrendDataPoint[] = Array.from(dateBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, b]) => ({
      date,
      views: b.hasViews ? b.views : null,
      reach: b.hasReach ? b.reach : null,
      impressions: b.hasImpr ? b.impressions : null,
      engagement: b.hasEng ? b.engagement : null,
      publishedCount: b.publishedCount,
      snapshotCount: b.snapshotCount,
    }));

  // Recent performance changes (comparing last two historical snapshots of the same content item)
  const recentChanges: RecentPerformanceChange[] = [];
  for (const rec of filteredCatalog) {
    if (rec.allSnapshots.length < 2) continue;
    const prevSnap = rec.allSnapshots[rec.allSnapshots.length - 2];
    const currSnap = rec.allSnapshots[rec.allSnapshots.length - 1];
    if (!isDateInRange(currSnap.recordedAt, range.startDate, range.endDate)) continue;

    const pairs: Array<{
      label: string;
      prev: number | null;
      curr: number | null;
    }> = [
      {
        label: 'Views',
        prev: isFiniteNonNeg(prevSnap.metrics.views) ? prevSnap.metrics.views : null,
        curr: isFiniteNonNeg(currSnap.metrics.views) ? currSnap.metrics.views : null,
      },
      {
        label: 'Engagement',
        prev: computeSnapshotEngagement(prevSnap.metrics),
        curr: computeSnapshotEngagement(currSnap.metrics),
      },
      {
        label: 'Reach',
        prev: isFiniteNonNeg(prevSnap.metrics.reach) ? prevSnap.metrics.reach : null,
        curr: isFiniteNonNeg(currSnap.metrics.reach) ? currSnap.metrics.reach : null,
      },
    ];

    const bestPair = pairs.find((p) => p.prev !== null && p.curr !== null);
    if (bestPair && bestPair.prev !== null && bestPair.curr !== null) {
      const delta = bestPair.curr - bestPair.prev;
      recentChanges.push({
        contentId: rec.contentId,
        contentTitle: rec.title,
        platform: rec.platform,
        metricLabel: bestPair.label,
        previousValue: bestPair.prev,
        currentValue: bestPair.curr,
        delta,
        deltaPct:
          bestPair.prev > 0 ? Number(((delta / bestPair.prev) * 100).toFixed(1)) : null,
        previousDate: prevSnap.recordedAt,
        currentDate: currSnap.recordedAt,
        source: currSnap.source,
      });
    }
  }
  recentChanges.sort((a, b) => b.currentDate.localeCompare(a.currentDate));

  const allSources = Array.from(
    new Set([...currentRangeSnapshots.map((s) => s.source), ...growthSources])
  );
  const lastUpdatedCandidates = [
    ...currentRangeSnapshots.map((s) => s.updatedAt),
    ...filteredGrowth.map((g) => g.createdAt),
  ].sort();

  return {
    range,
    trackedContentCount: filteredCatalog.length,
    confirmedPublishedCount: confirmedPublishedInRange.length,
    snapshotCountInRange: currentRangeSnapshots.length,
    sourcesUsed: allSources,
    lastUpdatedAt:
      lastUpdatedCandidates.length > 0
        ? lastUpdatedCandidates[lastUpdatedCandidates.length - 1]
        : null,
    views,
    reach,
    impressions,
    engagement,
    engagementRate: {
      value:
        totalValidDenom > 0 && rateRecords.length > 0
          ? Number(((totalValidEng / totalValidDenom) * 100).toFixed(2))
          : null,
      denominatorUsed:
        denomTypes.size === 1
          ? Array.from(denomTypes)[0]
          : denomTypes.size > 1
          ? 'mixed (views/reach/impressions)'
          : null,
      validContentCount: rateRecords.length,
      sources: rateSources,
      lastUpdatedAt: rateLastUpdated,
      periodLabel: range.label,
    },
    audienceGrowth: {
      followerDelta: hasGrowthDelta ? summedDelta : null,
      latestFollowers: hasAnyFollowers ? summedLatestFollowers : null,
      earliestFollowers: hasAnyFollowers ? summedEarliestFollowers : null,
      snapshotCount: filteredGrowth.length,
      sources: growthSources,
      lastUpdatedAt: growthLastUpdated,
      periodLabel: range.label,
    },
    trends,
    recentChanges: recentChanges.slice(0, 8),
  };
}

// ---------------------------------------------------------------------------
// 6. Non-Destructive Historical Snapshot Preservation
// ---------------------------------------------------------------------------

export function computeSnapshotFingerprint(snap: {
  contentId: string;
  platform: PublishingPlatformId;
  recordedAt: string;
  metrics: AnalyticsMetricFields;
}): string {
  const recDate = extractIsoDatePart(snap.recordedAt) || snap.recordedAt.trim();
  const metricSig = (Object.keys(ANALYTICS_METRIC_META) as AnalyticsMetricKey[])
    .map((k) => `${k}:${snap.metrics[k] ?? ''}`)
    .join('|');
  return `${snap.contentId.toLowerCase()}::${snap.platform.toLowerCase()}::${recDate}::${metricSig}`;
}

export function computeGrowthFingerprint(snap: {
  platform: PublishingPlatformId;
  recordedAt: string;
  followers?: number;
  following?: number;
  totalPostsCount?: number;
}): string {
  const recDate = extractIsoDatePart(snap.recordedAt) || snap.recordedAt.trim();
  return `${snap.platform.toLowerCase()}::${recDate}::f:${snap.followers ?? ''}::fo:${snap.following ?? ''}::p:${snap.totalPostsCount ?? ''}`;
}

export function appendHistoricalSnapshot(
  existing: ContentAnalyticsSnapshot[],
  next: ContentAnalyticsSnapshot
): ContentAnalyticsSnapshot[] {
  // Always append a new historical measurement rather than silently overwriting prior timestamps
  return [...existing, next].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
}

// ---------------------------------------------------------------------------
// 7. CSV & JSON Import Layer (Templates, Mapping, Validation, Duplicate Check)
// ---------------------------------------------------------------------------

export const SAMPLE_CONTENT_CSV_TEMPLATE = [
  'content_title,platform,content_format,recorded_at,published_at,views,reach,impressions,likes,comments,shares,saves,clicks,watch_time_minutes,avg_view_duration_sec,completion_rate_pct,notes',
  '"Creator Studio Workflow Guide",YouTube,"Long-form Video",2026-11-10,2026-11-05,4820,3950,18400,312,48,62,95,140,940,342,54.5,"Exported from YouTube Studio"',
  '"60s Script Hook Breakdown",TikTok,"Short-form Vertical",2026-11-11,2026-11-09,9150,8420,10200,740,56,118,210,,41,68.2,"Exported from TikTok Studio"',
].join('\n');

export const SAMPLE_GROWTH_CSV_TEMPLATE = [
  'platform,recorded_at,followers,following,total_posts_count,profile_visits,notes',
  'YouTube,2026-11-01,1240,12,48,310,"Start of November check-in"',
  'YouTube,2026-11-15,1315,12,51,425,"Mid-month snapshot"',
].join('\n');

export type ContentCsvFieldKey =
  | 'contentTitle'
  | 'platform'
  | 'contentFormat'
  | 'recordedAt'
  | 'publishedAt'
  | 'views'
  | 'reach'
  | 'impressions'
  | 'likes'
  | 'comments'
  | 'shares'
  | 'saves'
  | 'clicks'
  | 'watchTimeMinutes'
  | 'avgViewDurationSec'
  | 'completionRatePct'
  | 'notes';

export type GrowthCsvFieldKey =
  | 'platform'
  | 'recordedAt'
  | 'followers'
  | 'following'
  | 'totalPostsCount'
  | 'profileVisits'
  | 'notes';

export interface CsvImportValidationError {
  rowNumber: number; // 1-indexed spreadsheet row (header = row 1, first data row = row 2)
  field: string;
  message: string;
  rawValue: string;
}

export interface CsvContentImportPreview {
  totalRows: number;
  validSnapshots: ContentAnalyticsSnapshot[];
  duplicateRows: Array<{ rowNumber: number; contentTitle: string; recordedAt: string; reason: string }>;
  errors: CsvImportValidationError[];
}

export interface CsvGrowthImportPreview {
  totalRows: number;
  validSnapshots: AccountGrowthSnapshot[];
  duplicateRows: Array<{ rowNumber: number; platform: string; recordedAt: string; reason: string }>;
  errors: CsvImportValidationError[];
}

/** RFC-4180 compliant CSV parser handling quoted fields, embedded commas, and escaped quotes */
export function parseCsvText(rawText: string): { headers: string[]; rows: string[][] } {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) return { headers: [], rows: [] };

  const parsedRows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      parsedRows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim());
      parsedRows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    parsedRows.push(currentRow);
  }

  if (parsedRows.length === 0) return { headers: [], rows: [] };
  const [headers, ...rows] = parsedRows;
  return { headers, rows };
}

export function autoDetectContentCsvMapping(
  headers: string[]
): Partial<Record<ContentCsvFieldKey, string>> {
  const mapping: Partial<Record<ContentCsvFieldKey, string>> = {};
  const patterns: Array<[ContentCsvFieldKey, RegExp]> = [
    ['contentTitle', /^(content[_\s-]?title|title|post[_\s-]?title|video[_\s-]?title|name)$/i],
    ['platform', /^(platform|channel|network|social[_\s-]?platform)$/i],
    ['contentFormat', /^(content[_\s-]?format|format|type|post[_\s-]?type)$/i],
    ['recordedAt', /^(recorded[_\s-]?(at|date)|date|snapshot[_\s-]?date|metric[_\s-]?date|period[_\s-]?end)$/i],
    ['publishedAt', /^(published[_\s-]?at|publish[_\s-]?date|published)$/i],
    ['views', /^(views|video[_\s-]?views|plays)$/i],
    ['reach', /^(reach|accounts[_\s-]?reached|unique[_\s-]?viewers)$/i],
    ['impressions', /^(impressions|impr)$/i],
    ['likes', /^(likes|reactions)$/i],
    ['comments', /^(comments|replies)$/i],
    ['shares', /^(shares|reposts|retweets)$/i],
    ['saves', /^(saves|bookmarks)$/i],
    ['clicks', /^(clicks|link[_\s-]?clicks|outbound[_\s-]?clicks)$/i],
    ['watchTimeMinutes', /^(watch[_\s-]?time[_\s-]?(min|minutes)?|watch[_\s-]?minutes)$/i],
    ['avgViewDurationSec', /^(avg[_\s-]?view[_\s-]?duration([_\s-]?sec)?|average[_\s-]?duration)$/i],
    ['completionRatePct', /^(completion[_\s-]?rate([_\s-]?pct)?|completion|retention)$/i],
    ['notes', /^(notes|note|comments[_\s-]?note|memo)$/i],
  ];

  for (const header of headers) {
    const cleanH = header.trim();
    for (const [key, rx] of patterns) {
      if (!mapping[key] && rx.test(cleanH)) {
        mapping[key] = header;
      }
    }
  }
  return mapping;
}

export function autoDetectGrowthCsvMapping(
  headers: string[]
): Partial<Record<GrowthCsvFieldKey, string>> {
  const mapping: Partial<Record<GrowthCsvFieldKey, string>> = {};
  const patterns: Array<[GrowthCsvFieldKey, RegExp]> = [
    ['platform', /^(platform|channel|network)$/i],
    ['recordedAt', /^(recorded[_\s-]?(at|date)|date|snapshot[_\s-]?date)$/i],
    ['followers', /^(followers|subscribers|audience|follower[_\s-]?count)$/i],
    ['following', /^(following)$/i],
    ['totalPostsCount', /^(total[_\s-]?posts([_\s-]?count)?|posts|videos)$/i],
    ['profileVisits', /^(profile[_\s-]?visits|profile[_\s-]?views)$/i],
    ['notes', /^(notes|note|memo)$/i],
  ];
  for (const header of headers) {
    const cleanH = header.trim();
    for (const [key, rx] of patterns) {
      if (!mapping[key] && rx.test(cleanH)) {
        mapping[key] = header;
      }
    }
  }
  return mapping;
}

function normalizeImportedPlatform(raw: string): PublishingPlatformId | null {
  const cleaned = raw.trim().toLowerCase();
  const lookup: Record<string, PublishingPlatformId> = {
    instagram: 'Instagram',
    ig: 'Instagram',
    facebook: 'Facebook',
    fb: 'Facebook',
    tiktok: 'TikTok',
    tt: 'TikTok',
    youtube: 'YouTube',
    yt: 'YouTube',
    'youtube shorts': 'YouTube Shorts',
    shorts: 'YouTube Shorts',
    'yt shorts': 'YouTube Shorts',
    x: 'X',
    twitter: 'X',
    'x / twitter': 'X',
    'x (twitter)': 'X',
    linkedin: 'LinkedIn',
    pinterest: 'Pinterest',
  };
  return lookup[cleaned] ?? null;
}

function normalizeImportedFormat(raw: string): ContentFormat {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned.includes('short') || cleaned.includes('reel') || cleaned.includes('vertical')) {
    return 'Short-form Vertical';
  }
  if (cleaned.includes('carousel') || cleaned.includes('thread')) return 'Carousel / Thread';
  if (cleaned.includes('article') || cleaned.includes('newsletter') || cleaned.includes('blog')) {
    return 'Editorial Article';
  }
  if (cleaned.includes('audio') || cleaned.includes('podcast')) return 'Audio Episode';
  if (cleaned.includes('image') || cleaned.includes('visual') || cleaned.includes('graphic') || cleaned.includes('pin')) {
    return 'Social Visual';
  }
  return 'Long-form Video';
}

function parseOptionalMetricNumber(
  raw: string,
  rowNumber: number,
  field: string,
  errors: CsvImportValidationError[],
  maxBound?: number
): number | undefined {
  const trimmed = raw.trim().replace(/,/g, '').replace(/%$/, '');
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) {
    errors.push({
      rowNumber,
      field,
      rawValue: raw,
      message: `Expected a non-negative number for "${field}", received "${raw}".`,
    });
    return undefined;
  }
  if (maxBound !== undefined && num > maxBound) {
    errors.push({
      rowNumber,
      field,
      rawValue: raw,
      message: `"${field}" must be between 0 and ${maxBound}, received ${num}.`,
    });
    return undefined;
  }
  return num;
}

export function validateAndPreviewContentCsv(params: {
  headers: string[];
  rows: string[][];
  mapping: Partial<Record<ContentCsvFieldKey, string>>;
  existingSnapshots: ContentAnalyticsSnapshot[];
  catalog: TrackableContentRecord[];
  batchId: string;
}): CsvContentImportPreview {
  const { headers, rows, mapping, existingSnapshots, catalog, batchId } = params;
  const headerIndex = new Map(headers.map((h, idx) => [h, idx]));

  const readCell = (row: string[], field: ContentCsvFieldKey): string => {
    const colName = mapping[field];
    if (!colName) return '';
    const idx = headerIndex.get(colName);
    if (idx === undefined) return '';
    return (row[idx] ?? '').trim();
  };

  const existingFingerprints = new Set(existingSnapshots.map(computeSnapshotFingerprint));
  const seenInBatch = new Set<string>();
  const validSnapshots: ContentAnalyticsSnapshot[] = [];
  const duplicateRows: CsvContentImportPreview['duplicateRows'] = [];
  const errors: CsvImportValidationError[] = [];
  const nowIso = new Date().toISOString();

  rows.forEach((row, idx) => {
    const rowNumber = idx + 2; // 1-based including header row
    const rowErrors: CsvImportValidationError[] = [];

    const title = readCell(row, 'contentTitle');
    if (!title) {
      rowErrors.push({
        rowNumber,
        field: 'contentTitle',
        rawValue: '',
        message: 'Missing required content title.',
      });
    }

    const platformRaw = readCell(row, 'platform');
    const platform = normalizeImportedPlatform(platformRaw);
    if (!platform) {
      rowErrors.push({
        rowNumber,
        field: 'platform',
        rawValue: platformRaw,
        message: `Unsupported or missing platform "${platformRaw}". Expected one of: ${PUBLISHING_PLATFORMS.join(', ')}.`,
      });
    }

    const recordedRaw = readCell(row, 'recordedAt');
    const recordedIso = extractIsoDatePart(recordedRaw);
    if (!recordedIso) {
      rowErrors.push({
        rowNumber,
        field: 'recordedAt',
        rawValue: recordedRaw,
        message: `Invalid or missing snapshot date "${recordedRaw}". Use YYYY-MM-DD format.`,
      });
    }

    const publishedRaw = readCell(row, 'publishedAt');
    let publishedAt: string | undefined;
    if (publishedRaw) {
      const pubIso = extractIsoDatePart(publishedRaw);
      if (!pubIso) {
        rowErrors.push({
          rowNumber,
          field: 'publishedAt',
          rawValue: publishedRaw,
          message: `Invalid publication date "${publishedRaw}". Use YYYY-MM-DD format or leave blank.`,
        });
      } else {
        publishedAt = pubIso;
      }
    }

    const metrics: AnalyticsMetricFields = {
      views: parseOptionalMetricNumber(readCell(row, 'views'), rowNumber, 'views', rowErrors),
      reach: parseOptionalMetricNumber(readCell(row, 'reach'), rowNumber, 'reach', rowErrors),
      impressions: parseOptionalMetricNumber(
        readCell(row, 'impressions'),
        rowNumber,
        'impressions',
        rowErrors
      ),
      likes: parseOptionalMetricNumber(readCell(row, 'likes'), rowNumber, 'likes', rowErrors),
      comments: parseOptionalMetricNumber(
        readCell(row, 'comments'),
        rowNumber,
        'comments',
        rowErrors
      ),
      shares: parseOptionalMetricNumber(readCell(row, 'shares'), rowNumber, 'shares', rowErrors),
      saves: parseOptionalMetricNumber(readCell(row, 'saves'), rowNumber, 'saves', rowErrors),
      clicks: parseOptionalMetricNumber(readCell(row, 'clicks'), rowNumber, 'clicks', rowErrors),
      watchTimeMinutes: parseOptionalMetricNumber(
        readCell(row, 'watchTimeMinutes'),
        rowNumber,
        'watchTimeMinutes',
        rowErrors
      ),
      avgViewDurationSec: parseOptionalMetricNumber(
        readCell(row, 'avgViewDurationSec'),
        rowNumber,
        'avgViewDurationSec',
        rowErrors
      ),
      completionRatePct: parseOptionalMetricNumber(
        readCell(row, 'completionRatePct'),
        rowNumber,
        'completionRatePct',
        rowErrors,
        100
      ),
    };

    if (getAvailableMetricKeysForSnapshot(metrics).length === 0) {
      rowErrors.push({
        rowNumber,
        field: 'metrics',
        rawValue: '',
        message: 'Row contains no valid numeric performance metrics (views, reach, impressions, likes, etc.).',
      });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    const matchedContent = catalog.find(
      (c) =>
        c.title.toLowerCase() === title.toLowerCase() &&
        c.platform === platform
    );

    const contentId =
      matchedContent?.contentId ||
      `imp-${platform!.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 48)}`;

    const snapshot: ContentAnalyticsSnapshot = {
      id: `asnap-${batchId}-${rowNumber}`,
      contentId,
      projectId: matchedContent?.projectId ?? null,
      reviewItemId: matchedContent?.reviewItemId ?? null,
      contentTitle: matchedContent?.title || title,
      platform: platform!,
      contentFormat:
        matchedContent?.contentFormat ||
        normalizeImportedFormat(readCell(row, 'contentFormat') || 'Long-form Video'),
      campaignId: matchedContent?.campaignId ?? null,
      contentStatus: matchedContent?.status || (publishedAt ? 'Published' : 'Draft'),
      publishedAt: publishedAt || matchedContent?.publishedAt,
      recordedAt: recordedIso,
      source: 'csv-import',
      batchId,
      notes: readCell(row, 'notes') || undefined,
      metrics,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const fp = computeSnapshotFingerprint(snapshot);
    if (existingFingerprints.has(fp)) {
      duplicateRows.push({
        rowNumber,
        contentTitle: snapshot.contentTitle,
        recordedAt: snapshot.recordedAt,
        reason: 'Matches an existing saved analytics snapshot.',
      });
      return;
    }
    if (seenInBatch.has(fp)) {
      duplicateRows.push({
        rowNumber,
        contentTitle: snapshot.contentTitle,
        recordedAt: snapshot.recordedAt,
        reason: 'Duplicate row within this CSV file.',
      });
      return;
    }

    seenInBatch.add(fp);
    validSnapshots.push(snapshot);
  });

  return {
    totalRows: rows.length,
    validSnapshots,
    duplicateRows,
    errors,
  };
}

export function validateAndPreviewGrowthCsv(params: {
  headers: string[];
  rows: string[][];
  mapping: Partial<Record<GrowthCsvFieldKey, string>>;
  existingGrowth: AccountGrowthSnapshot[];
  batchId: string;
}): CsvGrowthImportPreview {
  const { headers, rows, mapping, existingGrowth, batchId } = params;
  const headerIndex = new Map(headers.map((h, idx) => [h, idx]));
  const readCell = (row: string[], field: GrowthCsvFieldKey): string => {
    const colName = mapping[field];
    if (!colName) return '';
    const idx = headerIndex.get(colName);
    if (idx === undefined) return '';
    return (row[idx] ?? '').trim();
  };

  const existingFp = new Set(existingGrowth.map(computeGrowthFingerprint));
  const seenBatch = new Set<string>();
  const validSnapshots: AccountGrowthSnapshot[] = [];
  const duplicateRows: CsvGrowthImportPreview['duplicateRows'] = [];
  const errors: CsvImportValidationError[] = [];
  const nowIso = new Date().toISOString();

  rows.forEach((row, idx) => {
    const rowNumber = idx + 2;
    const rowErrors: CsvImportValidationError[] = [];

    const platformRaw = readCell(row, 'platform');
    const platform = normalizeImportedPlatform(platformRaw);
    if (!platform) {
      rowErrors.push({
        rowNumber,
        field: 'platform',
        rawValue: platformRaw,
        message: `Invalid or missing platform "${platformRaw}".`,
      });
    }

    const recordedRaw = readCell(row, 'recordedAt');
    const recordedIso = extractIsoDatePart(recordedRaw);
    if (!recordedIso) {
      rowErrors.push({
        rowNumber,
        field: 'recordedAt',
        rawValue: recordedRaw,
        message: `Invalid or missing date "${recordedRaw}". Use YYYY-MM-DD.`,
      });
    }

    const followers = parseOptionalMetricNumber(
      readCell(row, 'followers'),
      rowNumber,
      'followers',
      rowErrors
    );
    const following = parseOptionalMetricNumber(
      readCell(row, 'following'),
      rowNumber,
      'following',
      rowErrors
    );
    const totalPostsCount = parseOptionalMetricNumber(
      readCell(row, 'totalPostsCount'),
      rowNumber,
      'totalPostsCount',
      rowErrors
    );
    const profileVisits = parseOptionalMetricNumber(
      readCell(row, 'profileVisits'),
      rowNumber,
      'profileVisits',
      rowErrors
    );

    if (
      followers === undefined &&
      following === undefined &&
      totalPostsCount === undefined &&
      profileVisits === undefined
    ) {
      rowErrors.push({
        rowNumber,
        field: 'followers',
        rawValue: '',
        message: 'Provide at least one account metric (followers, following, totalPostsCount, or profileVisits).',
      });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    const snap: AccountGrowthSnapshot = {
      id: `agrowth-${batchId}-${rowNumber}`,
      platform: platform!,
      recordedAt: recordedIso,
      followers,
      following,
      totalPostsCount,
      profileVisits,
      source: 'csv-import',
      batchId,
      notes: readCell(row, 'notes') || undefined,
      createdAt: nowIso,
    };

    const fp = computeGrowthFingerprint(snap);
    if (existingFp.has(fp) || seenBatch.has(fp)) {
      duplicateRows.push({
        rowNumber,
        platform: snap.platform,
        recordedAt: snap.recordedAt,
        reason: existingFp.has(fp)
          ? 'Matches an existing saved growth snapshot.'
          : 'Duplicate growth row in this file.',
      });
      return;
    }

    seenBatch.add(fp);
    validSnapshots.push(snap);
  });

  return {
    totalRows: rows.length,
    validSnapshots,
    duplicateRows,
    errors,
  };
}

export function validateAndPreviewJsonImport(params: {
  rawJson: string;
  existingSnapshots: ContentAnalyticsSnapshot[];
  catalog: TrackableContentRecord[];
  batchId: string;
}): CsvContentImportPreview {
  const { rawJson, existingSnapshots, catalog, batchId } = params;
  const errors: CsvImportValidationError[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      totalRows: 0,
      validSnapshots: [],
      duplicateRows: [],
      errors: [
        {
          rowNumber: 1,
          field: 'json',
          rawValue: rawJson.slice(0, 80),
          message: 'Invalid JSON syntax. Provide a JSON array or an object with a "records" or "snapshots" array.',
        },
      ],
    };
  }

  const rawRecords = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { records?: unknown[] }).records)
    ? (parsed as { records: unknown[] }).records
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { snapshots?: unknown[] }).snapshots)
    ? (parsed as { snapshots: unknown[] }).snapshots
    : null;

  if (!rawRecords) {
    return {
      totalRows: 0,
      validSnapshots: [],
      duplicateRows: [],
      errors: [
        {
          rowNumber: 1,
          field: 'root',
          rawValue: typeof parsed,
          message: 'JSON must be an array of records or contain a "records" / "snapshots" array.',
        },
      ],
    };
  }

  const existingFp = new Set(existingSnapshots.map(computeSnapshotFingerprint));
  const seenBatch = new Set<string>();
  const validSnapshots: ContentAnalyticsSnapshot[] = [];
  const duplicateRows: CsvContentImportPreview['duplicateRows'] = [];
  const nowIso = new Date().toISOString();

  rawRecords.forEach((item, idx) => {
    const rowNumber = idx + 1;
    if (!item || typeof item !== 'object') {
      errors.push({
        rowNumber,
        field: 'record',
        rawValue: String(item),
        message: 'Record must be a JSON object.',
      });
      return;
    }

    const rec = item as Record<string, unknown>;
    const rowErrors: CsvImportValidationError[] = [];
    const title = String(rec.contentTitle || rec.title || '').trim();
    if (!title) {
      rowErrors.push({
        rowNumber,
        field: 'contentTitle',
        rawValue: '',
        message: 'Missing required "contentTitle" (or "title").',
      });
    }
    const platformRaw = String(rec.platform || '').trim();
    const platform = normalizeImportedPlatform(platformRaw);
    if (!platform) {
      rowErrors.push({
        rowNumber,
        field: 'platform',
        rawValue: platformRaw,
        message: `Unsupported platform "${platformRaw}".`,
      });
    }
    const recordedRaw = String(rec.recordedAt || rec.date || '').trim();
    const recordedIso = extractIsoDatePart(recordedRaw);
    if (!recordedIso) {
      rowErrors.push({
        rowNumber,
        field: 'recordedAt',
        rawValue: recordedRaw,
        message: `Invalid date "${recordedRaw}". Use YYYY-MM-DD.`,
      });
    }

    const srcMetrics =
      rec.metrics && typeof rec.metrics === 'object'
        ? (rec.metrics as Record<string, unknown>)
        : rec;

    const readMetric = (k: AnalyticsMetricKey, max?: number) =>
      srcMetrics[k] !== undefined && srcMetrics[k] !== null && srcMetrics[k] !== ''
        ? parseOptionalMetricNumber(String(srcMetrics[k]), rowNumber, k, rowErrors, max)
        : undefined;

    const metrics: AnalyticsMetricFields = {
      views: readMetric('views'),
      reach: readMetric('reach'),
      impressions: readMetric('impressions'),
      likes: readMetric('likes'),
      comments: readMetric('comments'),
      shares: readMetric('shares'),
      saves: readMetric('saves'),
      clicks: readMetric('clicks'),
      watchTimeMinutes: readMetric('watchTimeMinutes'),
      avgViewDurationSec: readMetric('avgViewDurationSec'),
      completionRatePct: readMetric('completionRatePct', 100),
    };

    if (getAvailableMetricKeysForSnapshot(metrics).length === 0) {
      rowErrors.push({
        rowNumber,
        field: 'metrics',
        rawValue: '',
        message: 'Record contains no valid numeric metrics.',
      });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    const matched = catalog.find(
      (c) => c.title.toLowerCase() === title.toLowerCase() && c.platform === platform
    );
    const contentId =
      matched?.contentId ||
      String(rec.contentId || '').trim() ||
      `imp-${platform!.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 48)}`;

    const pubIso = rec.publishedAt ? extractIsoDatePart(String(rec.publishedAt)) : '';
    const snap: ContentAnalyticsSnapshot = {
      id: `asnap-${batchId}-${rowNumber}`,
      contentId,
      projectId: matched?.projectId ?? null,
      reviewItemId: matched?.reviewItemId ?? null,
      contentTitle: matched?.title || title,
      platform: platform!,
      contentFormat:
        matched?.contentFormat ||
        normalizeImportedFormat(String(rec.contentFormat || 'Long-form Video')),
      campaignId: matched?.campaignId ?? null,
      contentStatus: matched?.status || (pubIso ? 'Published' : 'Draft'),
      publishedAt: pubIso || matched?.publishedAt,
      recordedAt: recordedIso,
      source: 'json-import',
      batchId,
      notes: rec.notes ? String(rec.notes) : undefined,
      metrics,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const fp = computeSnapshotFingerprint(snap);
    if (existingFp.has(fp) || seenBatch.has(fp)) {
      duplicateRows.push({
        rowNumber,
        contentTitle: snap.contentTitle,
        recordedAt: snap.recordedAt,
        reason: existingFp.has(fp)
          ? 'Matches an existing saved analytics snapshot.'
          : 'Duplicate record inside this JSON payload.',
      });
      return;
    }

    seenBatch.add(fp);
    validSnapshots.push(snap);
  });

  return {
    totalRows: rawRecords.length,
    validSnapshots,
    duplicateRows,
    errors,
  };
}

// ---------------------------------------------------------------------------
// 8. Performance Comparison & Top-Performing Ranking (Strict Metric Honesty)
// ---------------------------------------------------------------------------

export interface ComparisonResult {
  items: Array<{
    contentId: string;
    title: string;
    platform: PublishingPlatformId;
    contentFormat: ContentFormat;
    publishedAt?: string;
    snapshotDate?: string;
    source?: AnalyticsDataSource;
    metrics: AnalyticsMetricFields;
    engagement: number | null;
    engagementRate: ComputedEngagementRate | null;
  }>;
  sharedMetricKeys: AnalyticsMetricKey[];
  partialMetricKeys: AnalyticsMetricKey[];
  compatibilityNotes: string[];
}

export function compareSelectedContent(
  selectedRecords: TrackableContentRecord[]
): ComparisonResult {
  const items = selectedRecords.map((rec) => {
    const snap = rec.latestSnapshot;
    const metrics = snap?.metrics || {};
    return {
      contentId: rec.contentId,
      title: rec.title,
      platform: rec.platform,
      contentFormat: rec.contentFormat,
      publishedAt: rec.publishedAt,
      snapshotDate: snap?.recordedAt,
      source: snap?.source,
      metrics,
      engagement: snap ? computeSnapshotEngagement(metrics) : null,
      engagementRate: snap ? computeEngagementRate(metrics) : null,
    };
  });

  const allKeys = Object.keys(ANALYTICS_METRIC_META) as AnalyticsMetricKey[];
  const sharedMetricKeys: AnalyticsMetricKey[] = [];
  const partialMetricKeys: AnalyticsMetricKey[] = [];

  for (const key of allKeys) {
    const countWithVal = items.filter((i) => isFiniteNonNeg(i.metrics[key])).length;
    if (items.length > 0 && countWithVal === items.length) {
      sharedMetricKeys.push(key);
    } else if (countWithVal > 0) {
      partialMetricKeys.push(key);
    }
  }

  const compatibilityNotes: string[] = [];
  const distinctPlatforms = new Set(items.map((i) => i.platform));
  const distinctFormats = new Set(items.map((i) => i.contentFormat));

  if (distinctPlatforms.size > 1) {
    compatibilityNotes.push(
      `Cross-platform comparison (${Array.from(distinctPlatforms).join(' vs ')}): view and impression definitions differ across platforms (e.g. autoplay short-form views vs long-form views).`
    );
  }
  if (distinctFormats.size > 1) {
    compatibilityNotes.push(
      `Mixed content formats (${Array.from(distinctFormats).join(' vs ')}): video-specific metrics such as Watch Time and Avg. View Duration do not apply to static or text formats.`
    );
  }
  if (partialMetricKeys.length > 0) {
    compatibilityNotes.push(
      `Some metrics are only available for a subset of selected items (${partialMetricKeys
        .map((k) => ANALYTICS_METRIC_META[k].label)
        .join(', ')}). Missing values are shown as "No data" rather than 0.`
    );
  }
  compatibilityNotes.push(
    'Higher view volume alone does not indicate stronger overall content performance—evaluate engagement rate, saves, comments, and watch completion alongside reach.'
  );

  return {
    items,
    sharedMetricKeys,
    partialMetricKeys,
    compatibilityNotes,
  };
}

export type RankingMetricOption =
  | 'views'
  | 'engagement'
  | 'reach'
  | 'impressions'
  | 'watchTimeMinutes'
  | 'engagementRate'
  | 'completionRatePct'
  | 'clicks'
  | 'saves';

export const RANKING_METRIC_LABELS: Record<RankingMetricOption, string> = {
  views: 'Views',
  engagement: 'Total Engagement',
  reach: 'Reach',
  impressions: 'Impressions',
  watchTimeMinutes: 'Watch Time (min)',
  engagementRate: 'Engagement Rate (%)',
  completionRatePct: 'Completion Rate (%)',
  clicks: 'Clicks',
  saves: 'Saves / Bookmarks',
};

export interface RankedContentEntry {
  rank: number;
  contentId: string;
  title: string;
  platform: PublishingPlatformId;
  contentFormat: ContentFormat;
  projectId: string | null;
  projectTitle: string;
  metricKey: RankingMetricOption;
  metricLabel: string;
  value: number;
  recordedAt: string;
  source: AnalyticsDataSource;
}

export function rankTopPerformingContent(params: {
  catalog: TrackableContentRecord[];
  snapshotsInRange: ContentAnalyticsSnapshot[];
  metric: RankingMetricOption;
}): {
  ranked: RankedContentEntry[];
  excludedMissingCount: number;
} {
  const { catalog, snapshotsInRange, metric } = params;
  const latestInRange = getLatestSnapshotsByContent(snapshotsInRange);
  const catalogById = new Map(catalog.map((c) => [c.contentId, c]));

  const eligible: Array<Omit<RankedContentEntry, 'rank'>> = [];
  let excludedMissingCount = 0;

  for (const snap of latestInRange) {
    let val: number | null = null;
    if (metric === 'engagement') {
      val = computeSnapshotEngagement(snap.metrics);
    } else if (metric === 'engagementRate') {
      val = computeEngagementRate(snap.metrics)?.ratePct ?? null;
    } else {
      const raw = snap.metrics[metric];
      val = isFiniteNonNeg(raw) ? raw : null;
    }

    if (val === null) {
      excludedMissingCount += 1;
      continue;
    }

    const rec = catalogById.get(snap.contentId);
    eligible.push({
      contentId: snap.contentId,
      title: rec?.title || snap.contentTitle,
      platform: snap.platform,
      contentFormat: snap.contentFormat,
      projectId: rec?.projectId ?? snap.projectId ?? null,
      projectTitle: rec?.projectTitle || 'Unlinked Content',
      metricKey: metric,
      metricLabel: RANKING_METRIC_LABELS[metric],
      value: val,
      recordedAt: snap.recordedAt,
      source: snap.source,
    });
  }

  eligible.sort((a, b) => b.value - a.value);
  return {
    ranked: eligible.map((entry, idx) => ({ ...entry, rank: idx + 1 })),
    excludedMissingCount,
  };
}

// ---------------------------------------------------------------------------
// 9. Goals & Targets Progress Evaluation (Strict Valid Data Only)
// ---------------------------------------------------------------------------

export interface EvaluatedGoalProgress {
  goal: AnalyticsGoal;
  currentValue: number | null;
  progressPct: number | null;
  status: 'completed' | 'active' | 'overdue' | 'insufficient-data';
  trackingSourceNote: string;
}

export function evaluateAnalyticsGoal(
  goal: AnalyticsGoal,
  context: {
    catalog: TrackableContentRecord[];
    snapshots: ContentAnalyticsSnapshot[];
    growthSnapshots: AccountGrowthSnapshot[];
    videoProjects: VideoProductionProject[];
    plannerItems: PlannerItem[];
    campaigns: PlannerCampaign[];
    todayIso?: string;
  }
): EvaluatedGoalProgress {
  const todayIso =
    context.todayIso && isValidIsoDate(context.todayIso)
      ? context.todayIso
      : formatUtcIsoDate(new Date());

  let currentValue: number | null = null;
  let trackingSourceNote = 'Manual progress entry';

  if (!goal.useAutoTracking) {
    currentValue = isFiniteNonNeg(goal.manualCurrentValue) ? goal.manualCurrentValue : null;
    trackingSourceNote = 'Manual progress tracking';
  } else {
    const matchPlatform = (p: PublishingPlatformId) =>
      goal.platform === 'All' || goal.platform === p;

    switch (goal.metricKind) {
      case 'published-posts': {
        const count = context.catalog.filter(
          (c) =>
            c.isConfirmedPublished &&
            matchPlatform(c.platform) &&
            (!goal.projectId || c.projectId === goal.projectId) &&
            (!goal.campaignId || c.campaignId === goal.campaignId) &&
            isDateInRange(c.publishedAt, goal.startDate, goal.endDate)
        ).length;
        currentValue = count;
        trackingSourceNote = 'Confirmed Publishing History records in goal period';
        break;
      }
      case 'produced-videos': {
        const count = context.videoProjects.filter(
          (v) =>
            (v.status === 'completed' || v.status === 'ready-for-review') &&
            (!goal.projectId || v.projectId === goal.projectId) &&
            isDateInRange(v.updatedAt, goal.startDate, goal.endDate)
        ).length;
        currentValue = count;
        trackingSourceNote = 'Video Studio ready/completed productions';
        break;
      }
      case 'total-views': {
        const latest = getLatestSnapshotsByContent(
          context.snapshots.filter(
            (s) =>
              matchPlatform(s.platform) &&
              (!goal.projectId || s.projectId === goal.projectId) &&
              isDateInRange(s.recordedAt, goal.startDate, goal.endDate)
          )
        );
        const vals = latest.map((s) => s.metrics.views).filter(isFiniteNonNeg);
        currentValue = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) : null;
        trackingSourceNote =
          vals.length > 0
            ? `Aggregated from ${vals.length} content snapshot(s) with recorded views`
            : 'No content snapshots with views recorded in goal period yet';
        break;
      }
      case 'total-engagement': {
        const latest = getLatestSnapshotsByContent(
          context.snapshots.filter(
            (s) =>
              matchPlatform(s.platform) &&
              (!goal.projectId || s.projectId === goal.projectId) &&
              isDateInRange(s.recordedAt, goal.startDate, goal.endDate)
          )
        );
        const vals = latest
          .map((s) => computeSnapshotEngagement(s.metrics))
          .filter((v): v is number => v !== null);
        currentValue = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) : null;
        trackingSourceNote =
          vals.length > 0
            ? `Aggregated from ${vals.length} content snapshot(s) with engagement`
            : 'No engagement metrics recorded in goal period yet';
        break;
      }
      case 'engagement-rate': {
        const latest = getLatestSnapshotsByContent(
          context.snapshots.filter(
            (s) =>
              matchPlatform(s.platform) &&
              (!goal.projectId || s.projectId === goal.projectId) &&
              isDateInRange(s.recordedAt, goal.startDate, goal.endDate)
          )
        );
        const rates = latest
          .map((s) => computeEngagementRate(s.metrics))
          .filter((r): r is ComputedEngagementRate => Boolean(r));
        if (rates.length > 0) {
          const eng = rates.reduce((sum, r) => sum + r.engagementTotal, 0);
          const denom = rates.reduce((sum, r) => sum + r.denominatorValue, 0);
          currentValue = denom > 0 ? Number(((eng / denom) * 100).toFixed(2)) : null;
          trackingSourceNote = `Computed across ${rates.length} valid snapshot(s)`;
        } else {
          currentValue = null;
          trackingSourceNote = 'Requires engagement + views/reach/impressions snapshots';
        }
        break;
      }
      case 'followers-target': {
        const matchingGrowth = context.growthSnapshots
          .filter(
            (g) =>
              matchPlatform(g.platform) &&
              isFiniteNonNeg(g.followers) &&
              g.recordedAt.slice(0, 10) <= goal.endDate
          )
          .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
        if (matchingGrowth.length > 0) {
          const latestPerPlatform = new Map<PublishingPlatformId, number>();
          for (const g of matchingGrowth) {
            latestPerPlatform.set(g.platform, g.followers!);
          }
          currentValue = Array.from(latestPerPlatform.values()).reduce((a, b) => a + b, 0);
          trackingSourceNote = `Latest manually/imported follower count (${latestPerPlatform.size} platform(s))`;
        } else {
          currentValue = null;
          trackingSourceNote = 'No follower count snapshot logged yet';
        }
        break;
      }
      case 'campaign-completion': {
        const campItems = context.plannerItems.filter(
          (pi) => !goal.campaignId || pi.campaignId === goal.campaignId
        );
        if (campItems.length > 0) {
          const done = campItems.filter((pi) => pi.status === 'Published').length;
          currentValue = Math.round((done / campItems.length) * 100);
          trackingSourceNote = `${done}/${campItems.length} campaign planner item(s) published`;
        } else {
          currentValue = null;
          trackingSourceNote = 'No planner items linked to campaign yet';
        }
        break;
      }
      case 'publishing-consistency': {
        const weeks = new Set<string>();
        for (const c of context.catalog) {
          if (
            c.isConfirmedPublished &&
            matchPlatform(c.platform) &&
            isDateInRange(c.publishedAt, goal.startDate, goal.endDate)
          ) {
            const iso = extractIsoDatePart(c.publishedAt);
            if (!iso) continue;
            const dt = new Date(`${iso}T00:00:00.000Z`);
            const jan1 = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
            const weekNum = Math.ceil(((dt.getTime() - jan1.getTime()) / 86400000 + jan1.getUTCDay() + 1) / 7);
            weeks.add(`${dt.getUTCFullYear()}-W${weekNum}`);
          }
        }
        currentValue = weeks.size;
        trackingSourceNote = 'Distinct weeks with at least 1 confirmed publication';
        break;
      }
      default: {
        currentValue = isFiniteNonNeg(goal.manualCurrentValue) ? goal.manualCurrentValue : null;
        trackingSourceNote = 'Manual goal tracking';
      }
    }
  }

  const progressPct =
    currentValue !== null && goal.targetValue > 0
      ? Math.min(100, Math.max(0, Math.round((currentValue / goal.targetValue) * 100)))
      : null;

  let status: EvaluatedGoalProgress['status'] = 'active';
  if (currentValue === null) {
    status = todayIso > goal.endDate ? 'overdue' : 'insufficient-data';
  } else if (currentValue >= goal.targetValue) {
    status = 'completed';
  } else if (todayIso > goal.endDate) {
    status = 'overdue';
  } else {
    status = 'active';
  }

  return {
    goal,
    currentValue,
    progressPct,
    status,
    trackingSourceNote,
  };
}

// ---------------------------------------------------------------------------
// 10. Real Export Generators: CSV, JSON, and Standards-Compliant PDF 1.4
// ---------------------------------------------------------------------------

function sanitizeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  // Prevent spreadsheet CSV formula injection
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildAnalyticsCsvExport(snapshots: ContentAnalyticsSnapshot[]): string {
  const headers = [
    'content_id',
    'content_title',
    'platform',
    'content_format',
    'recorded_at',
    'published_at',
    'source',
    'views',
    'reach',
    'impressions',
    'likes',
    'comments',
    'shares',
    'saves',
    'clicks',
    'total_engagement',
    'engagement_rate_pct',
    'watch_time_minutes',
    'avg_view_duration_sec',
    'completion_rate_pct',
    'notes',
  ];

  const lines = [headers.join(',')];
  for (const s of snapshots) {
    const eng = computeSnapshotEngagement(s.metrics);
    const rate = computeEngagementRate(s.metrics);
    const row = [
      s.contentId,
      s.contentTitle,
      s.platform,
      s.contentFormat,
      s.recordedAt,
      s.publishedAt || '',
      s.source,
      s.metrics.views ?? '',
      s.metrics.reach ?? '',
      s.metrics.impressions ?? '',
      s.metrics.likes ?? '',
      s.metrics.comments ?? '',
      s.metrics.shares ?? '',
      s.metrics.saves ?? '',
      s.metrics.clicks ?? '',
      eng ?? '',
      rate?.ratePct ?? '',
      s.metrics.watchTimeMinutes ?? '',
      s.metrics.avgViewDurationSec ?? '',
      s.metrics.completionRatePct ?? '',
      s.notes || '',
    ];
    lines.push(row.map(sanitizeCsvCell).join(','));
  }

  return lines.join('\n');
}

export function buildAnalyticsReportJsonExport(params: {
  report: AnalyticsSavedReport;
  snapshots: ContentAnalyticsSnapshot[];
  growthSnapshots: AccountGrowthSnapshot[];
}): string {
  return JSON.stringify(
    {
      schema: 'creatorflow.analytics-report.v1',
      exportedAt: new Date().toISOString(),
      report: params.report,
      includedContentSnapshots: params.snapshots,
      includedGrowthSnapshots: params.growthSnapshots,
    },
    null,
    2
  );
}

/**
 * Escapes text for PDF 1.4 Type1 Helvetica literal strings (Latin-1 safe).
 * Strips unsupported non-ASCII characters gracefully with clean fallback text so PDF viewers never render garbage.
 */
function pdfEscapeAscii(input: string): string {
  const ascii = input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u00B7/g, '|')
    .replace(/[^\x20-\x7E]/g, '?');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapPdfLine(text: string, maxChars: number): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [''];
  const words = cleaned.split(' ');
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    if (!line) {
      line = w;
    } else if (line.length + 1 + w.length <= maxChars) {
      line += ` ${w}`;
    } else {
      out.push(line);
      line = w;
    }
  }
  if (line) out.push(line);
  return out;
}

/**
 * Generates a real, self-contained, standards-compliant PDF 1.4 binary document
 * using built-in Type1 Helvetica & Helvetica-Bold fonts, exact xref byte offsets, and %%EOF.
 */
export function buildAnalyticsReportPdfBytes(report: AnalyticsSavedReport): Uint8Array {
  type PdfRow = { text: string; bold?: boolean; size: number; spacingAfter?: number };
  const rows: PdfRow[] = [];

  rows.push({ text: 'CREATORFLOW - ANALYTICS LAB PERFORMANCE REPORT', bold: true, size: 15, spacingAfter: 6 });
  rows.push({ text: report.title, bold: true, size: 12, spacingAfter: 4 });
  rows.push({
    text: `Period: ${report.dateRangeLabel} (${report.startDate} to ${report.endDate}) | Platforms: ${
      report.platforms.length > 0 ? report.platforms.join(', ') : 'All'
    }`,
    size: 9,
    spacingAfter: 4,
  });
  rows.push({ text: `Generated: ${report.createdAt}`, size: 8, spacingAfter: 10 });

  rows.push({ text: '1. KEY PERFORMANCE METRICS', bold: true, size: 11, spacingAfter: 4 });
  const m = report.metricsSnapshot;
  const kpiLines = [
    `Tracked Content Items: ${m.trackedContentCount} | Confirmed Published Posts: ${m.confirmedPublishedCount}`,
    `Total Views: ${formatAnalyticsNumber(m.totalViews)} | Total Reach: ${formatAnalyticsNumber(m.totalReach)} | Total Impressions: ${formatAnalyticsNumber(m.totalImpressions)}`,
    `Total Engagement: ${formatAnalyticsNumber(m.totalEngagement)} | Engagement Rate: ${formatAnalyticsNumber(m.engagementRatePct, 'percent')}`,
    `Tracked Follower Delta: ${
      m.followerDelta !== null ? `${m.followerDelta >= 0 ? '+' : ''}${m.followerDelta.toLocaleString()}` : 'No historical follower snapshots'
    }`,
  ];
  for (const line of kpiLines) {
    for (const wrapped of wrapPdfLine(line, 92)) {
      rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
    }
  }
  rows.push({ text: '', size: 8, spacingAfter: 6 });

  if (report.summaryNotes) {
    rows.push({ text: '2. EXECUTIVE SUMMARY NOTES', bold: true, size: 11, spacingAfter: 4 });
    for (const wrapped of wrapPdfLine(report.summaryNotes, 92)) {
      rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
    }
    rows.push({ text: '', size: 8, spacingAfter: 6 });
  }

  rows.push({ text: '3. TOP-PERFORMING CONTENT (VALID DATA ONLY)', bold: true, size: 11, spacingAfter: 4 });
  if (report.topContentSummary.length === 0) {
    rows.push({ text: 'No content items with recorded metrics in this period.', size: 9, spacingAfter: 4 });
  } else {
    report.topContentSummary.slice(0, 10).forEach((item, idx) => {
      const line = `${idx + 1}. ${item.title} [${item.platform}] - ${item.metricLabel}: ${item.value.toLocaleString()}`;
      for (const wrapped of wrapPdfLine(line, 92)) {
        rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
      }
    });
  }
  rows.push({ text: '', size: 8, spacingAfter: 6 });

  if (report.goalsSummary.length > 0) {
    rows.push({ text: '4. GOALS & TARGETS PROGRESS', bold: true, size: 11, spacingAfter: 4 });
    for (const g of report.goalsSummary.slice(0, 10)) {
      const currStr = g.currentValue === null ? 'No valid data' : `${g.currentValue}`;
      const line = `* ${g.title}: ${currStr} / ${g.targetValue} ${g.unitLabel} [${g.status.toUpperCase()}]`;
      for (const wrapped of wrapPdfLine(line, 92)) {
        rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
      }
    }
    rows.push({ text: '', size: 8, spacingAfter: 6 });
  }

  if (report.aiAnalysis) {
    rows.push({ text: '5. AI PERFORMANCE ANALYST SUMMARY (ADVISORY)', bold: true, size: 11, spacingAfter: 4 });
    for (const wrapped of wrapPdfLine(report.aiAnalysis.summary, 92)) {
      rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
    }
    if (report.aiAnalysis.observations.length > 0) {
      rows.push({ text: 'Observed Data Patterns:', bold: true, size: 9, spacingAfter: 2 });
      for (const obs of report.aiAnalysis.observations.slice(0, 5)) {
        for (const wrapped of wrapPdfLine(`- ${obs}`, 90)) {
          rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
        }
      }
    }
    if (report.aiAnalysis.hypotheses.length > 0) {
      rows.push({ text: 'Hypotheses & Recommendations (Not Guaranteed Outcomes):', bold: true, size: 9, spacingAfter: 2 });
      for (const hyp of report.aiAnalysis.hypotheses.slice(0, 5)) {
        for (const wrapped of wrapPdfLine(`- ${hyp}`, 90)) {
          rows.push({ text: wrapped, size: 9, spacingAfter: 2 });
        }
      }
    }
    rows.push({ text: '', size: 8, spacingAfter: 6 });
  }

  rows.push({ text: 'DATA SOURCE & INTEGRITY NOTES', bold: true, size: 10, spacingAfter: 4 });
  const notes =
    report.dataSourceNotes.length > 0
      ? report.dataSourceNotes
      : [
          'Metrics reflect only saved manual entries and validated CSV/JSON imports.',
          'Missing values are reported as "No data" rather than 0. No official social APIs are connected.',
        ];
  for (const n of notes) {
    for (const wrapped of wrapPdfLine(`* ${n}`, 92)) {
      rows.push({ text: wrapped, size: 8, spacingAfter: 2 });
    }
  }

  // Paginate rows cleanly across US Letter pages (612 x 792 pt)
  const pageHeight = 792;
  const pageWidth = 612;
  const marginX = 48;
  const startY = pageHeight - 54;
  const minY = 54;

  const pagesContent: string[] = [];
  let currentCmds: string[] = [];
  let cursorY = startY;

  for (const row of rows) {
    const lineHeight = row.size + 4 + (row.spacingAfter ?? 0);
    if (cursorY - lineHeight < minY && currentCmds.length > 0) {
      pagesContent.push(currentCmds.join('\n'));
      currentCmds = [];
      cursorY = startY;
    }
    if (row.text) {
      const fontKey = row.bold ? 'F2' : 'F1';
      currentCmds.push(
        `BT /${fontKey} ${row.size} Tf ${marginX} ${cursorY.toFixed(1)} Td (${pdfEscapeAscii(row.text)}) Tj ET`
      );
    }
    cursorY -= lineHeight;
  }
  if (currentCmds.length > 0 || pagesContent.length === 0) {
    pagesContent.push(currentCmds.join('\n'));
  }

  // Assemble PDF 1.4 objects
  // Object 1: Catalog
  // Object 2: Pages
  // Object 3: Font F1 (Helvetica)
  // Object 4: Font F2 (Helvetica-Bold)
  // For each page i:
  //   pageObjId = 5 + i*2
  //   contentObjId = 6 + i*2
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // index 0 is free object 0
  let bytePos = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    bytePos += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  const addObj = (id: number, body: string) => {
    offsets[id] = bytePos;
    pushStr(`${id} 0 obj\n${body}\nendobj\n`);
  };

  const pageIds = pagesContent.map((_, idx) => 5 + idx * 2);

  addObj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  addObj(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`
  );
  addObj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  addObj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  pagesContent.forEach((streamStr, idx) => {
    const pageObjId = 5 + idx * 2;
    const contentObjId = 6 + idx * 2;
    const streamLen = encoder.encode(streamStr).length;

    addObj(
      pageObjId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    addObj(
      contentObjId,
      `<< /Length ${streamLen} >>\nstream\n${streamStr}\nendstream`
    );
  });

  const totalObjs = 4 + pagesContent.length * 2;
  const xrefPos = bytePos;
  pushStr(`xref\n0 ${totalObjs + 1}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjs; id += 1) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`
  );

  const totalBytes = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const c of chunks) {
    out.set(c, cursor);
    cursor += c.length;
  }
  return out;
}

export function buildSavedAnalyticsReport(params: {
  title: string;
  summaryNotes: string;
  summary: AnalyticsDashboardSummary;
  rankedTop: RankedContentEntry[];
  evaluatedGoals: EvaluatedGoalProgress[];
  platforms: PublishingPlatformId[];
  projectId?: string | null;
  aiAnalysis?: AnalyticsSavedReport['aiAnalysis'];
}): AnalyticsSavedReport {
  const nowIso = new Date().toISOString();
  const sourcesLabel =
    params.summary.sourcesUsed.length > 0
      ? params.summary.sourcesUsed.map((s) => ANALYTICS_SOURCE_LABELS[s].label).join(', ')
      : 'No metric snapshots recorded in this period';

  const dataSourceNotes = [
    `Data sources represented: ${sourcesLabel}.`,
    `Confirmed published count (${params.summary.confirmedPublishedCount}) is derived strictly from Publishing History records marked Published with a confirmed date—planned posts and manual handoff drafts are excluded.`,
    'Missing metrics are explicitly displayed as "No data" and never substituted with 0.',
    'Official social platform OAuth/API synchronization is not connected; metrics come from manual creator snapshots or validated CSV/JSON imports.',
  ];

  return {
    id: `arep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.title.trim() || `Performance Report (${params.summary.range.label})`,
    createdAt: nowIso,
    updatedAt: nowIso,
    dateRangeLabel: params.summary.range.label,
    startDate: params.summary.range.startDate,
    endDate: params.summary.range.endDate,
    platforms: params.platforms,
    projectId: params.projectId ?? null,
    summaryNotes: params.summaryNotes.trim(),
    metricsSnapshot: {
      trackedContentCount: params.summary.trackedContentCount,
      confirmedPublishedCount: params.summary.confirmedPublishedCount,
      totalViews: params.summary.views.value,
      totalReach: params.summary.reach.value,
      totalImpressions: params.summary.impressions.value,
      totalEngagement: params.summary.engagement.value,
      engagementRatePct: params.summary.engagementRate.value,
      followerDelta: params.summary.audienceGrowth.followerDelta,
    },
    topContentSummary: params.rankedTop.slice(0, 10).map((r) => ({
      contentId: r.contentId,
      title: r.title,
      platform: r.platform,
      metricLabel: r.metricLabel,
      value: r.value,
    })),
    goalsSummary: params.evaluatedGoals.map((g) => ({
      title: g.goal.title,
      currentValue: g.currentValue,
      targetValue: g.goal.targetValue,
      unitLabel: g.goal.unitLabel,
      status: g.status,
    })),
    aiAnalysis: params.aiAnalysis ?? null,
    dataSourceNotes,
  };
}
