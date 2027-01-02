import { appwriteAccount, type AppwriteAuthUser } from '../lib/appwriteClient';
import type {
  SparkEstimatedSeconds,
  SparkFormat,
  SparkIdea,
  SparkIdeaStatus,
  SparkShot,
  SparkSource,
  SparkStats,
  V2CreatorProfile,
  V2Idea,
  V2WorkspaceState,
} from './types';

export const V2_STORAGE_KEY = 'creatorflow_v2_workspace';
export const LEGACY_WORKSPACE_STORAGE_KEY = 'creatorflow_workspace_v2';
export const MAX_SEEN_IDEA_TITLES = 60;

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultV2Profile(): V2CreatorProfile {
  return {
    onboardingCompleted: false,
    language: 'ar',
    niche: 'Tech',
    platform: 'Reels',
    tone: 'Clean Arabic',
    aiModel: 'gemini-3.1-flash-lite',
    dailyStreak: 1,
    lastActiveDate: getTodayIsoDate(),
  };
}

export function createDefaultSparkStats(): SparkStats {
  return {
    streakCount: 1,
    lastActiveDate: getTodayIsoDate(),
    totalSparked: 0,
    totalSaved: 0,
  };
}

export function createDefaultV2State(): V2WorkspaceState {
  return {
    profile: createDefaultV2Profile(),
    savedIdeas: [],
    sparkQueue: [],
    seenIdeaTitles: [],
    sparkStats: createDefaultSparkStats(),
  };
}

function computeNextStreakValues(
  currentStreak: number,
  lastActiveDate: string | null
): { streakCount: number; lastActiveDate: string } {
  const today = getTodayIsoDate();
  if (lastActiveDate === today) {
    return {
      streakCount: Math.max(1, currentStreak || 1),
      lastActiveDate: today,
    };
  }
  if (!lastActiveDate) {
    return {
      streakCount: Math.max(1, currentStreak || 1),
      lastActiveDate: today,
    };
  }
  const prev = new Date(`${lastActiveDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
  return {
    streakCount: diffDays === 1 ? Math.max(1, currentStreak || 1) + 1 : 1,
    lastActiveDate: today,
  };
}

export function computeUpdatedStreak(profile: V2CreatorProfile): V2CreatorProfile {
  const next = computeNextStreakValues(profile.dailyStreak, profile.lastActiveDate);
  if (
    next.streakCount === profile.dailyStreak &&
    next.lastActiveDate === profile.lastActiveDate
  ) {
    return profile;
  }
  return {
    ...profile,
    dailyStreak: next.streakCount,
    lastActiveDate: next.lastActiveDate,
  };
}

export function applySparkActivityStats(
  stats: SparkStats,
  delta: { sparked?: number; saved?: number }
): SparkStats {
  const nextStreak = computeNextStreakValues(stats.streakCount, stats.lastActiveDate);
  return {
    streakCount: nextStreak.streakCount,
    lastActiveDate: nextStreak.lastActiveDate,
    totalSparked: Math.max(0, (stats.totalSparked || 0) + (delta.sparked || 0)),
    totalSaved: Math.max(0, (stats.totalSaved || 0) + (delta.saved || 0)),
  };
}

export function appendSeenTitles(existing: string[], additions: string[]): string[] {
  const merged: string[] = [];
  const seenLower = new Set<string>();

  const pushClean = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seenLower.has(key)) return;
    seenLower.add(key);
    merged.push(trimmed);
  };

  for (const title of additions) {
    pushClean(title);
  }
  for (const title of existing) {
    pushClean(title);
  }

  return merged.slice(0, MAX_SEEN_IDEA_TITLES);
}

const VALID_FORMATS: readonly SparkFormat[] = [
  'story',
  'tip',
  'myth',
  'list',
  'challenge',
  'comparison',
];

const VALID_SECONDS: readonly SparkEstimatedSeconds[] = [30, 45, 60, 90];

const VALID_SOURCES: readonly SparkSource[] = ['ai', 'remix', 'starter'];

const VALID_STATUSES: readonly SparkIdeaStatus[] = ['building', 'ready', 'posted'];

function normalizeStatus(raw: unknown): SparkIdeaStatus {
  if (typeof raw === 'string') {
    const lower = raw.toLowerCase();
    if ((VALID_STATUSES as readonly string[]).includes(lower)) {
      return lower as SparkIdeaStatus;
    }
  }
  return 'building';
}

function normalizeSeconds(raw: unknown): SparkEstimatedSeconds {
  if (typeof raw === 'number' && (VALID_SECONDS as readonly number[]).includes(raw)) {
    return raw as SparkEstimatedSeconds;
  }
  return 45;
}

function normalizeShots(raw: unknown): SparkShot[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const list: SparkShot[] = [];
  raw.forEach((entry, idx) => {
    if (typeof entry === 'string') {
      const clean = entry.trim();
      if (clean) {
        list.push({ id: `shot-${idx + 1}`, text: clean, done: false });
      }
      return;
    }
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      const text = typeof rec.text === 'string' ? rec.text : '';
      if (!text.trim() && typeof rec.id !== 'string') return;
      list.push({
        id:
          typeof rec.id === 'string' && rec.id.trim()
            ? rec.id
            : `shot-${idx + 1}-${Date.now().toString(36)}`,
        text,
        done: Boolean(rec.done),
      });
    }
  });
  return list;
}

function normalizeBuilderStep(raw: unknown): 1 | 2 | 3 | undefined {
  if (raw === 1 || raw === 2 || raw === 3) return raw;
  return undefined;
}

function normalizeSparkIdea(
  raw: unknown,
  fallbackProfile: V2CreatorProfile
): SparkIdea | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.title !== 'string' || !obj.title.trim()) {
    return null;
  }

  const now = new Date().toISOString();
  const format =
    typeof obj.format === 'string' && (VALID_FORMATS as readonly string[]).includes(obj.format)
      ? (obj.format as SparkFormat)
      : 'tip';
  const source =
    typeof obj.source === 'string' && (VALID_SOURCES as readonly string[]).includes(obj.source)
      ? (obj.source as SparkSource)
      : 'starter';

  const hookPreview =
    typeof obj.hookPreview === 'string'
      ? obj.hookPreview
      : typeof obj.hook === 'string'
      ? obj.hook
      : '';

  return {
    id: obj.id,
    title: obj.title.trim(),
    hookPreview: hookPreview.trim(),
    angle: typeof obj.angle === 'string' ? obj.angle.trim() : '',
    format,
    estimatedSeconds: normalizeSeconds(obj.estimatedSeconds),
    niche:
      typeof obj.niche === 'string' && obj.niche.trim()
        ? obj.niche.trim()
        : fallbackProfile.niche,
    platform:
      typeof obj.platform === 'string'
        ? (obj.platform as V2CreatorProfile['platform'])
        : fallbackProfile.platform,
    tone:
      typeof obj.tone === 'string'
        ? (obj.tone as V2CreatorProfile['tone'])
        : fallbackProfile.tone,
    source,
    status: normalizeStatus(obj.status),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : now,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
    selectedHook: typeof obj.selectedHook === 'string' ? obj.selectedHook : undefined,
    hookOptions: Array.isArray(obj.hookOptions)
      ? obj.hookOptions.filter((h): h is string => typeof h === 'string' && Boolean(h.trim()))
      : undefined,
    scriptBody: typeof obj.scriptBody === 'string' ? obj.scriptBody : undefined,
    scriptCta: typeof obj.scriptCta === 'string' ? obj.scriptCta : undefined,
    shots: normalizeShots(obj.shots),
    caption: typeof obj.caption === 'string' ? obj.caption : undefined,
    hashtags: Array.isArray(obj.hashtags)
      ? obj.hashtags.filter((h): h is string => typeof h === 'string' && Boolean(h.trim()))
      : undefined,
    builderStep: normalizeBuilderStep(obj.builderStep),
    notes: typeof obj.notes === 'string' ? obj.notes : undefined,
  };
}

interface LegacyWorkspaceShape {
  profile?: Partial<V2CreatorProfile>;
  ideas?: V2Idea[];
  savedIdeas?: unknown[];
  sparkQueue?: unknown[];
  seenIdeaTitles?: unknown[];
  sparkStats?: Partial<SparkStats>;
}

export function loadV2WorkspaceState(): V2WorkspaceState {
  if (typeof window === 'undefined') {
    return createDefaultV2State();
  }
  try {
    const raw = window.localStorage.getItem(V2_STORAGE_KEY);
    if (!raw) {
      return createDefaultV2State();
    }
    const parsed = JSON.parse(raw) as LegacyWorkspaceShape;
    const defaults = createDefaultV2Profile();

    const mergedProfile: V2CreatorProfile = computeUpdatedStreak({
      ...defaults,
      ...(parsed.profile || {}),
      language: parsed.profile?.language === 'en' ? 'en' : 'ar',
      niche:
        typeof parsed.profile?.niche === 'string' && parsed.profile.niche.trim()
          ? parsed.profile.niche.trim()
          : defaults.niche,
      dailyStreak:
        typeof parsed.profile?.dailyStreak === 'number' && parsed.profile.dailyStreak > 0
          ? parsed.profile.dailyStreak
          : 1,
      creatorDna:
        typeof parsed.profile?.creatorDna === 'string'
          ? parsed.profile.creatorDna
          : undefined,
      personalGeminiApiKey:
        typeof parsed.profile?.personalGeminiApiKey === 'string' &&
        parsed.profile.personalGeminiApiKey.trim()
          ? parsed.profile.personalGeminiApiKey.trim()
          : undefined,
    });

    const rawSavedList = Array.isArray(parsed.savedIdeas)
      ? parsed.savedIdeas
      : Array.isArray(parsed.ideas)
      ? parsed.ideas
      : [];

    const savedIdeas: SparkIdea[] = rawSavedList
      .map((item) => normalizeSparkIdea(item, mergedProfile))
      .filter((item): item is SparkIdea => item !== null);

    const sparkQueue: SparkIdea[] = Array.isArray(parsed.sparkQueue)
      ? parsed.sparkQueue
          .map((item) => normalizeSparkIdea(item, mergedProfile))
          .filter((item): item is SparkIdea => item !== null)
      : [];

    const seenIdeaTitles: string[] = Array.isArray(parsed.seenIdeaTitles)
      ? parsed.seenIdeaTitles
          .filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
          .slice(0, MAX_SEEN_IDEA_TITLES)
      : [];

    const rawStats = parsed.sparkStats || {};
    const baseStreak =
      typeof rawStats.streakCount === 'number' && rawStats.streakCount > 0
        ? rawStats.streakCount
        : mergedProfile.dailyStreak;
    const nextStatsStreak = computeNextStreakValues(
      baseStreak,
      typeof rawStats.lastActiveDate === 'string'
        ? rawStats.lastActiveDate
        : mergedProfile.lastActiveDate
    );

    const sparkStats: SparkStats = {
      streakCount: nextStatsStreak.streakCount,
      lastActiveDate: nextStatsStreak.lastActiveDate,
      totalSparked:
        typeof rawStats.totalSparked === 'number' && rawStats.totalSparked >= 0
          ? rawStats.totalSparked
          : 0,
      totalSaved:
        typeof rawStats.totalSaved === 'number' && rawStats.totalSaved >= 0
          ? rawStats.totalSaved
          : savedIdeas.length,
    };

    return {
      profile: {
        ...mergedProfile,
        dailyStreak: sparkStats.streakCount,
        lastActiveDate: sparkStats.lastActiveDate,
      },
      savedIdeas,
      sparkQueue,
      seenIdeaTitles,
      sparkStats,
    };
  } catch {
    return createDefaultV2State();
  }
}

export function saveV2WorkspaceState(state: V2WorkspaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(V2_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export interface V2CloudSyncHookResult {
  synced: boolean;
  message: string;
}

/**
 * Clean hook prepared for Appwrite Cloud synchronization of creator preferences & flow.
 * Persists safely when an authenticated Appwrite session exists without inventing fake cloud state.
 */
export async function syncV2PreferencesHook(
  state: V2WorkspaceState,
  user: AppwriteAuthUser | null
): Promise<V2CloudSyncHookResult> {
  saveV2WorkspaceState(state);
  if (!user || !appwriteAccount) {
    return {
      synced: false,
      message:
        state.profile.language === 'ar'
          ? 'محفوظ محلياً على جهازك. سجّل الدخول للمزامنة السحابية.'
          : 'Saved locally on device. Sign in to enable cloud sync.',
    };
  }

  try {
    const accountWithPrefs = appwriteAccount as unknown as {
      updatePrefs?: (params: { prefs: Record<string, unknown> }) => Promise<unknown>;
    };
    if (typeof accountWithPrefs.updatePrefs === 'function') {
      const { personalGeminiApiKey: _omittedKey, ...safeCloudProfile } = state.profile;
      await accountWithPrefs.updatePrefs({
        prefs: {
          cfV2Profile: safeCloudProfile,
          cfV2SavedIdeasCount: state.savedIdeas.length,
          cfV2Streak: state.sparkStats.streakCount,
          cfV2UpdatedAt: new Date().toISOString(),
        },
      });
      return {
        synced: true,
        message:
          state.profile.language === 'ar'
            ? 'تمت مزامنة تفضيلاتك مع Appwrite.'
            : 'Preferences synced to Appwrite Cloud.',
      };
    }
  } catch {
    // Fall through cleanly if Appwrite prefs update fails offline
  }

  return {
    synced: false,
    message:
      state.profile.language === 'ar'
        ? 'محفوظ محلياً. تعذر الوصول للسحابة حالياً.'
        : 'Saved locally. Cloud sync is currently unreachable.',
  };
}
