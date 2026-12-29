import { appwriteAccount, type AppwriteAuthUser } from '../lib/appwriteClient';
import type { V2CreatorProfile, V2Idea, V2WorkspaceState } from './types';

export const V2_STORAGE_KEY = 'creatorflow_v2_workspace';
export const LEGACY_WORKSPACE_STORAGE_KEY = 'creatorflow_workspace_v2';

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

export function createDefaultV2State(): V2WorkspaceState {
  return {
    profile: createDefaultV2Profile(),
    ideas: [],
  };
}

export function computeUpdatedStreak(profile: V2CreatorProfile): V2CreatorProfile {
  const today = getTodayIsoDate();
  if (profile.lastActiveDate === today) {
    return profile;
  }
  if (!profile.lastActiveDate) {
    return {
      ...profile,
      dailyStreak: Math.max(1, profile.dailyStreak || 1),
      lastActiveDate: today,
    };
  }
  const prev = new Date(`${profile.lastActiveDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86_400_000);
  return {
    ...profile,
    dailyStreak: diffDays === 1 ? (profile.dailyStreak || 1) + 1 : 1,
    lastActiveDate: today,
  };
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
    const parsed = JSON.parse(raw) as Partial<V2WorkspaceState>;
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
    });
    const ideas = Array.isArray(parsed.ideas)
      ? parsed.ideas.filter(
          (item): item is V2Idea =>
            Boolean(item && typeof item.id === 'string' && typeof item.title === 'string')
        )
      : [];

    return {
      profile: mergedProfile,
      ideas,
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
      await accountWithPrefs.updatePrefs({
        prefs: {
          cfV2Profile: state.profile,
          cfV2IdeasCount: state.ideas.length,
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
