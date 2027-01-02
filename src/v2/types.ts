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

export type SparkFormat =
  | 'story'
  | 'tip'
  | 'myth'
  | 'list'
  | 'challenge'
  | 'comparison';

export type SparkSource = 'ai' | 'remix' | 'starter';

export type SparkIdeaStatus = 'building' | 'ready' | 'posted';

export type TwistType = 'bolder' | 'shorter' | 'story' | 'curiosity';

export type SparkEstimatedSeconds = 30 | 45 | 60 | 90;

export interface SparkShot {
  id: string;
  text: string;
  done: boolean;
}

export type HookStyle = 'default' | 'bolder' | 'shorter' | 'curiosity';

export type ScriptRewriteMode = 'draft' | 'shorten30s' | 'punchier';

export interface SparkIdea {
  id: string;
  title: string;
  hookPreview: string;
  angle: string;
  format: SparkFormat;
  estimatedSeconds: SparkEstimatedSeconds;
  niche: string;
  platform: V2Platform;
  tone: V2Tone;
  source: SparkSource;
  status: SparkIdeaStatus;
  createdAt: string;
  updatedAt: string;
  // Phase 3 Studio Builder fields
  selectedHook?: string;
  hookOptions?: string[];
  scriptBody?: string;
  scriptCta?: string;
  shots?: SparkShot[];
  caption?: string;
  hashtags?: string[];
  builderStep?: 1 | 2 | 3;
  notes?: string;
}

export interface SparkStats {
  streakCount: number;
  lastActiveDate: string | null;
  totalSparked: number;
  totalSaved: number;
}

/** Legacy Phase 1 interface retained for clean storage migration. */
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

export interface HookDoctorMetrics {
  curiosity: number;
  clarity: number;
  pacing: number;
}

export interface HookDoctorResult {
  score: number;
  metrics: HookDoctorMetrics;
  diagnosis: string;
  strongerRewrite: string;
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
  creatorDna?: string;
  personalGeminiApiKey?: string;
}

export interface V2WorkspaceState {
  profile: V2CreatorProfile;
  savedIdeas: SparkIdea[];
  sparkQueue: SparkIdea[];
  seenIdeaTitles: string[];
  sparkStats: SparkStats;
}

export interface V2CopilotContext {
  screen: V2TabId | 'onboarding' | 'builder';
  screenTitle: string;
  niche: string;
  platform: V2Platform;
  tone: V2Tone;
  language: V2Language;
  creatorDna?: string;
  personalGeminiApiKey?: string;
  activeIdea?: SparkIdea | null;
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

export const SPARK_FORMAT_OPTIONS: readonly SparkFormat[] = [
  'tip',
  'story',
  'myth',
  'list',
  'challenge',
  'comparison',
];

export const TWIST_TYPE_OPTIONS: readonly TwistType[] = [
  'bolder',
  'shorter',
  'story',
  'curiosity',
];
