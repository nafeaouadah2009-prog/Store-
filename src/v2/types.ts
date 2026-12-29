import type { AiModelId } from '../types/ai';

export type V2Language = 'ar' | 'en';

export type V2Platform = 'Reels' | 'TikTok' | 'YouTube Shorts' | 'YouTube';

export type V2Tone =
  | 'Casual / Darja'
  | 'Clean Arabic'
  | 'Energetic'
  | 'Storytelling';

export type V2TabId = 'spark' | 'flow' | 'profile';

export type V2IdeaStatus = 'Building' | 'Ready' | 'Posted';

export interface V2Idea {
  id: string;
  title: string;
  hook: string;
  notes?: string;
  niche: string;
  platform: V2Platform;
  tone: V2Tone;
  status: V2IdeaStatus;
  createdAt: string;
  updatedAt: string;
}

export interface V2CreatorProfile {
  onboardingCompleted: boolean;
  language: V2Language;
  niche: string;
  platform: V2Platform;
  tone: V2Tone;
  aiModel: AiModelId;
  dailyStreak: number;
  lastActiveDate: string | null;
}

export interface V2WorkspaceState {
  profile: V2CreatorProfile;
  ideas: V2Idea[];
}

export interface V2CopilotContext {
  screen: V2TabId | 'onboarding';
  screenTitle: string;
  niche: string;
  platform: V2Platform;
  tone: V2Tone;
  language: V2Language;
  activeIdea?: V2Idea | null;
}

export const V2_NICHE_PRESETS = [
  'Tech',
  'Lifestyle',
  'Business',
  'Gaming',
  'Education',
  'Comedy',
  'Cooking',
] as const;

export const V2_PLATFORM_OPTIONS: readonly V2Platform[] = [
  'Reels',
  'TikTok',
  'YouTube Shorts',
  'YouTube',
];

export const V2_TONE_OPTIONS: readonly V2Tone[] = [
  'Casual / Darja',
  'Clean Arabic',
  'Energetic',
  'Storytelling',
];
