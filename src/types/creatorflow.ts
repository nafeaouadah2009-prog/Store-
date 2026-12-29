import type { AiSettingsConfig } from './ai';

export type PageId =
  | 'dashboard'
  | 'projects'
  | 'ai-assistant'
  | 'idea-lab'
  | 'planner'
  | 'script-studio'
  | 'video-studio'
  | 'design-studio'
  | 'calendar'
  | 'publish-center'
  | 'analytics'
  | 'media-library'
  | 'templates'
  | 'productivity'
  | 'settings';

export type WorkflowStage =
  | 'Idea'
  | 'Planning'
  | 'Script'
  | 'Production'
  | 'Design'
  | 'Review'
  | 'Publish'
  | 'Analytics';

export const WORKFLOW_STAGES: WorkflowStage[] = [
  'Idea',
  'Planning',
  'Script',
  'Production',
  'Design',
  'Review',
  'Publish',
  'Analytics',
];

export type ContentPlatform =
  | 'YouTube'
  | 'TikTok'
  | 'Instagram'
  | 'LinkedIn'
  | 'X / Twitter'
  | 'Newsletter'
  | 'Podcast';

export type ContentFormat =
  | 'Long-form Video'
  | 'Short-form Vertical'
  | 'Carousel / Thread'
  | 'Editorial Article'
  | 'Audio Episode'
  | 'Social Visual';

export type ProjectType =
  | 'Shorts / Reels'
  | 'Explainer'
  | 'Faceless'
  | 'Long-form'
  | 'Promotional'
  | 'Social Post';

export type AspectRatioOption = '9:16' | '16:9' | '1:1' | '4:5';

export type ProjectStatus =
  | 'Draft'
  | 'In Progress'
  | 'Ready to Publish'
  | 'Published';

export type DraftStatus = 'Idea' | 'In Draft' | 'Ready for Review' | 'Scheduled';

export type ViewStateMode = 'populated' | 'loading' | 'empty' | 'error';

export type ContentLanguage = 'English' | 'Arabic';

export type ScriptShotType =
  | 'Talking Head'
  | 'Wide'
  | 'Medium'
  | 'Close-Up'
  | 'B-Roll'
  | 'Screen Recording'
  | 'Motion Graphic'
  | 'Overhead'
  | 'Cutaway';

export type SceneProductionStatus =
  | 'draft'
  | 'planned'
  | 'drafted'
  | 'ready'
  | 'filmed'
  | 'edited'
  | 'needs-revision';

export type ScriptSectionType =
  | 'opening'
  | 'hook'
  | 'introduction'
  | 'context'
  | 'main-content'
  | 'key-points'
  | 'demonstration'
  | 'story'
  | 'supporting-info'
  | 'conclusion'
  | 'cta'
  | 'custom';

export interface ScriptSection {
  id: string;
  type: ScriptSectionType;
  title: string;
  order: number;
  content: string;
  dialogue?: string;
  onScreenText?: string;
  visualDirections?: string;
  cameraNotes?: string;
  audioNotes?: string;
  transition?: string;
  ctaNote?: string;
  productionNotes?: string;
  estimatedSec?: number;
  isCollapsed?: boolean;
}

export interface ScriptVersionSnapshot {
  id: string;
  label: string;
  savedAt: string;
  hook: string;
  intro: string;
  mainBody: string;
  outro: string;
  // Stage 6 optional rich snapshot fields (100% backward-compatible)
  description?: string;
  isAutoBackup?: boolean;
  sections?: ScriptSection[];
  scenes?: VideoScene[];
  wordCount?: number;
}

export interface VideoScene {
  id: string;
  order: number;
  title: string;
  narration: string;
  visualDescription: string;
  durationSec: number;
  notes: string;
  assignedAssetId?: string;
  captionText: string;
  // Stage 6 integrated Scene Builder optional fields (100% backward-compatible)
  description?: string;
  dialogue?: string;
  cameraInstructions?: string;
  shotType?: ScriptShotType;
  audioNotes?: string;
  transition?: string;
  productionStatus?: SceneProductionStatus;
  groupLabel?: string;
  sectionId?: string;
  // Stage 7 Video Studio Storyboard optional fields (100% backward-compatible)
  cameraMovement?: string;
  cameraAngle?: string;
  lightingNotes?: string;
  soundEffects?: string;
  musicCues?: string;
  associatedImageId?: string;
  associatedVideoId?: string;
  mediaAssetIds?: string[];
  sceneChecklist?: Array<{ id: string; text: string; completed: boolean }>;
}

export interface DesignCanvasConfig {
  templateId: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  aspectRatio: AspectRatioOption;
  bgGradient: 'midnight' | 'violet-indigo' | 'cyan-deep' | 'emerald-slate';
  accentColor: '#22D3EE' | '#A78BFA' | '#F472B6' | '#34D399';
  textAlign: 'left' | 'center' | 'right';
  fontStyle: 'editorial' | 'sans' | 'mono';
  paddingScale: 'compact' | 'balanced' | 'spacious';
}

export interface PublishPreparationConfig {
  caption: string;
  hashtags: string[];
  scheduledDate: string;
  scheduledTime: string;
  isConfirmedDate: boolean;
  publicationStatus: 'Draft' | 'Ready to Publish' | 'Published (Local Log)';
  checklist: {
    hookVerified: boolean;
    captionsReviewed: boolean;
    aspectRatioChecked: boolean;
    thumbnailSelected: boolean;
    metadataComplete: boolean;
  };
  /** Stage 9: Media Library asset IDs attached for publication preparation */
  selectedMediaAssetIds?: string[];
}

export interface Project {
  id: string;
  title: string;
  description: string;
  projectType: ProjectType;
  targetAudience: string;
  objective: string;
  primaryPlatform: ContentPlatform;
  contentFormat: ContentFormat;
  language: ContentLanguage;
  tone: string;
  targetDuration: string;
  aspectRatio: AspectRatioOption;
  status: ProjectStatus;
  workflowStage: WorkflowStage;
  targetDate: string; // YYYY-MM-DD
  createdAt: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
  draftCount: number;
  completionPercent: number;
  thumbnailGradient: string;
  // Connected Studio Data
  script: {
    hook: string;
    intro: string;
    mainBody: string;
    outro: string;
    versions: ScriptVersionSnapshot[];
  };
  scenes: VideoScene[];
  captionStyle: {
    fontSize: 'sm' | 'md' | 'lg';
    position: 'bottom' | 'center' | 'top';
    highContrastBg: boolean;
    voiceoverFileName?: string;
  };
  design: DesignCanvasConfig;
  publish: PublishPreparationConfig;
  // Stage 2 Project Management optional fields (backward-compatible with creatorflow_workspace_v2)
  tags?: string[];
  isPinned?: boolean;
  isArchived?: boolean;
  lastAccessedAt?: string;
  coverAssetId?: string;
  isSampleData: boolean;
}

export type IdeaStatus =
  | 'draft'
  | 'developing'
  | 'researched'
  | 'ready'
  | 'converted'
  | 'archived';

export type ResearchSourceType =
  | 'article'
  | 'video'
  | 'paper'
  | 'report'
  | 'interview'
  | 'dataset'
  | 'other';

export type ResearchClaimStatus =
  | 'unverified'
  | 'needs-source'
  | 'verified'
  | 'disputed';

export interface ResearchQuestion {
  id: string;
  question: string;
  answered: boolean;
  answerNotes: string;
  createdAt: string;
}

export interface ResearchClaim {
  id: string;
  claim: string;
  status: ResearchClaimStatus;
  sourceId?: string;
  verificationNotes: string;
  updatedAt: string;
}

export interface ResearchSource {
  id: string;
  title: string;
  url: string;
  sourceType: ResearchSourceType;
  notes: string;
  researchDate: string; // YYYY-MM-DD
  groupLabel: string;
  linkedProjectId?: string;
}

export interface IdeaResearchData {
  notes: string;
  questions: ResearchQuestion[];
  claims: ResearchClaim[];
  sources: ResearchSource[];
  lastUpdatedAt?: string;
}

export interface IdeaEvaluationCriterion {
  key:
    | 'audienceRelevance'
    | 'originality'
    | 'clarity'
    | 'feasibility'
    | 'creatorFit'
    | 'potentialValue';
  label: string;
  score: number; // 1..5
  rationale: string;
}

export interface IdeaEvaluation {
  criteria: IdeaEvaluationCriterion[];
  overallScore: number; // 1.0..5.0 average
  summary: string;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  improvementSuggestions: string[];
  evaluatedAt: string;
  evaluatedBy: 'ai' | 'manual';
  modelUsed?: string;
  disclaimer: string;
}

export interface IdeaVariation {
  id: string;
  label: string;
  platform?: ContentPlatform;
  angle: string;
  content: string;
  source: 'user' | 'ai-model';
  createdAt: string;
}

export interface IdeaAiSuggestion {
  id: string;
  actionType: string;
  label: string;
  content: string;
  items?: string[];
  modelUsed?: string;
  createdAt: string;
  source: 'ai-model';
}

export interface IdeaCollection {
  id: string;
  name: string;
  description: string;
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';
  createdAt: string;
  updatedAt: string;
}

export interface IdeaItem {
  id: string;
  title: string;
  topic: string;
  targetAudience: string;
  goal: string;
  platform: ContentPlatform;
  language: ContentLanguage;
  contentFormat: ContentFormat;
  hook: string;
  suggestedOutline: string[];
  isSaved: boolean;
  convertedProjectId?: string;
  isSampleData: boolean;
  // Stage 4 Idea Lab & Research optional fields (100% backward-compatible)
  description?: string;
  coreConcept?: string;
  problemOrValue?: string;
  contentAngle?: string;
  cta?: string;
  tone?: string;
  experienceLevel?: string;
  nextSteps?: string[];
  tags?: string[];
  status?: IdeaStatus;
  collectionId?: string | null;
  linkedProjectId?: string | null;
  notes?: string;
  hooks?: string[];
  variations?: IdeaVariation[];
  aiSuggestions?: IdeaAiSuggestion[];
  evaluation?: IdeaEvaluation | null;
  research?: IdeaResearchData;
  conversionLog?: Array<{
    target: 'project' | 'script' | 'planner' | 'storyboard' | 'brief';
    targetId: string;
    targetTitle: string;
    convertedAt: string;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

export type PlannerPlatformId =
  | 'YouTube'
  | 'YouTube Shorts'
  | 'Instagram'
  | 'Instagram Reels'
  | 'TikTok'
  | 'Facebook'
  | 'Facebook Reels'
  | 'X'
  | 'LinkedIn'
  | 'Pinterest'
  | 'Snapchat'
  | 'Newsletter'
  | 'Podcast'
  | 'Custom';

export type PlannerWorkflowStatus =
  | 'planned'
  | 'in-progress'
  | 'ready'
  | 'published'
  | 'cancelled';

export type PlannerDisplayStatus = PlannerWorkflowStatus | 'overdue';

export type PlannerPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface PlannerChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface PlannerReminderConfig {
  enabled: boolean;
  leadMinutes: number; // e.g., 60, 180, 1440 (local reminder preference only)
  note?: string;
}

export interface PlannerPlatformFields {
  aspectRatio?: string;
  thumbnailConcept?: string;
  captionDraft?: string;
  hashtags?: string[];
  firstComment?: string;
  linkInBio?: string;
  episodeOrIssueNumber?: string;
  threadCount?: number;
  targetDuration?: string;
}

export interface PlannerAiOutputRecord {
  id: string;
  action: string;
  label: string;
  summary: string;
  primaryText: string;
  items?: Array<{ title: string; body: string; meta?: string }>;
  createdAt: string;
  modelUsed?: string;
}

export interface PlannerCampaign {
  id: string;
  name: string;
  objective: string;
  description?: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  targetPlatforms: PlannerPlatformId[];
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'indigo';
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlannerSchedulingPreferences {
  timezone: string;
  preferredDays: string[];
  preferredTimeWindows: Record<string, string>;
  weeklyCapacityTarget: number;
  dailyMaxItems: number;
  defaultEstimatedMinutes: number;
}

export interface PlannerItem {
  id: string;
  projectId?: string;
  title: string;
  objective: string;
  platform: ContentPlatform;
  contentFormat: ContentFormat;
  status: ProjectStatus;
  plannedDate: string; // YYYY-MM-DD
  plannedTime: string; // HH:mm
  isConfirmedDate: boolean;
  weekLabel: string;
  notes: string;
  isSampleData: boolean;
  // Stage 5 Content Planner & Smart Scheduling optional fields (100% backward-compatible)
  description?: string;
  platformDetail?: PlannerPlatformId;
  customPlatformName?: string;
  category?: string;
  timezone?: string;
  plannerStatus?: PlannerWorkflowStatus;
  priority?: PlannerPriority;
  targetAudience?: string;
  campaignId?: string | null;
  cta?: string;
  tags?: string[];
  ideaId?: string | null;
  scriptProjectId?: string | null;
  mediaAssetIds?: string[];
  estimatedMinutes?: number;
  checklist?: PlannerChecklistItem[];
  reminder?: PlannerReminderConfig;
  platformFields?: PlannerPlatformFields;
  isArchived?: boolean;
  aiOutputs?: PlannerAiOutputRecord[];
  createdAt?: string;
  updatedAt?: string;
}

export type MediaAssetCategory = 'image' | 'video' | 'audio' | 'document' | 'other';

export type MediaStorageProvider =
  | 'appwrite'
  | 'local-indexeddb'
  | 'sample-placeholder'
  | 'catalog-only'
  | 'appwrite-cloud'
  | 'indexeddb-local'
  | 'sample-fixture'
  | 'metadata-only';

export interface MediaAsset {
  id: string;
  name: string;
  category: MediaAssetCategory;
  formatLabel: string;
  sizeLabel: string;
  durationOrDimensions: string;
  createdAt: string;
  assignedProjectId?: string;
  assignedSceneId?: string;
  previewTint: string;
  previewUrl?: string;
  isSampleData: boolean;
  // Stage 9 DAM optional fields (100% backward-compatible with creatorflow_workspace_v2)
  originalFileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  durationSec?: number;
  updatedAt?: string;
  lastUsedAt?: string;
  description?: string;
  notes?: string;
  tags?: string[];
  folderId?: string | null;
  collectionIds?: string[];
  isFavorite?: boolean;
  isArchived?: boolean;
  deletedAt?: string | null;
  sha256Hash?: string;
  storageProvider?: MediaStorageProvider;
  storageBucket?: string;
  storageFileId?: string;
  localBlobKey?: string;
  textExcerpt?: string;
  associatedProjectIds?: string[];
  associatedScriptIds?: string[];
  associatedSceneIds?: string[];
  associatedDesignIds?: string[];
  associatedPlannerItemIds?: string[];
}

export interface TemplateItem {
  id: string;
  title: string;
  category:
    | 'Short-form video'
    | 'Educational video'
    | 'Faceless video'
    | 'Long-form video'
    | 'Promotional video'
    | 'Social media post';
  projectType: ProjectType;
  platform: ContentPlatform;
  contentFormat: ContentFormat;
  aspectRatio: AspectRatioOption;
  targetDuration: string;
  description: string;
  intendedUse: string;
  sampleHook: string;
  sceneCount: number;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  stageTag?: WorkflowStage;
  transferableText?: string;
  transferTarget?: 'script-hook' | 'script-body' | 'idea-lab';
  conversationId?: string;
}

export interface ContentDraft {
  id: string;
  projectId?: string;
  title: string;
  targetAudience: string;
  platform: ContentPlatform;
  contentFormat: ContentFormat;
  draftText: string;
  status: DraftStatus;
  plannedPublishDate?: string;
  plannedPublishTime?: string;
  updatedAt: string;
  wordCount: number;
  isSampleData: boolean;
}

export interface AnalyticsOverviewMetric {
  id: string;
  label: string;
  value: string;
  changeLabel: string;
  trend: 'up' | 'down' | 'neutral';
  contextNote: string;
}

export interface PlatformAnalyticsBreakdown {
  platform: ContentPlatform;
  viewsOrImpressions: number;
  engagementRate: number;
  audienceDelta: number;
  publishedCount: number;
  topFormat: ContentFormat;
}

export interface ContentPerformanceItem {
  id: string;
  title: string;
  platform: ContentPlatform;
  format: ContentFormat;
  publishedDate: string;
  impressions: number;
  engagementRate: number;
  avgRetention: string;
}

export interface DailyMetricPoint {
  dateLabel: string;
  impressions: number;
  engagements: number;
}

export type InterfaceLanguage = 'en-US' | 'ar-SA';

export interface UserSettings {
  profile: {
    displayName: string;
    handle: string;
    roleTitle: string;
    primaryNiche: string;
    bio: string;
    contactEmail: string;
    avatarAssetId?: string | null;
    avatarStorageFileId?: string | null;
    avatarPreviewUrl?: string | null;
  };
  appearance: {
    glowIntensity: 'subtle' | 'balanced' | 'vibrant';
    density: 'comfortable' | 'compact';
    reducedMotion: boolean;
    theme?: 'dark' | 'light' | 'system';
    highContrastFocus?: boolean;
    largerText?: boolean;
  };
  defaults: {
    defaultPlatform: ContentPlatform;
    defaultAspectRatio: AspectRatioOption;
    defaultLanguage: ContentLanguage;
    defaultCalendarView?: 'month' | 'week' | 'list';
    defaultProjectView?: 'grid' | 'list';
    defaultWorkspaceBehavior?: 'resume-last' | 'open-dashboard' | 'open-projects';
    autoSaveDrafts?: boolean;
  };
  localization: {
    language: InterfaceLanguage;
    timezone: string;
    dateFormat: 'YYYY-MM-DD' | 'MMM DD, YYYY' | 'DD/MM/YYYY';
    timeFormat?: '12h' | '24h';
    startWeekOnMonday: boolean;
  };
  notifications: {
    emailDigest: boolean;
    publishingReminders: boolean;
    stageMilestoneAlerts: boolean;
    plannerReminders?: boolean;
    reviewRequests?: boolean;
    projectUpdates?: boolean;
    syncWarnings?: boolean;
    aiErrors?: boolean;
    browserNotificationsEnabled?: boolean;
  };
  privacy?: {
    includeProjectContextInAiByDefault: boolean;
    recordLocalAiUsageHistory: boolean;
    autoSyncWhenAuthenticated: boolean;
    maskIdentifiersInUi: boolean;
  };
  account: {
    workspaceName: string;
    planTier: string;
  };
  onboarding?: {
    completed: boolean;
    mode?: 'fresh' | 'sample';
    completedAt?: string;
  };
  ai?: AiSettingsConfig;
}

// ---------------- Stage 6: Script Studio Professional System Types ----------------

export type ScriptStatus =
  | 'draft'
  | 'in-progress'
  | 'review'
  | 'completed'
  | 'archived';

export type ScriptFormatType =
  | 'Short-form Video'
  | 'YouTube Video'
  | 'Tutorial'
  | 'Educational'
  | 'Storytelling'
  | 'Documentary'
  | 'Product Demo'
  | 'Promotional'
  | 'Explainer'
  | 'Interview'
  | 'Podcast'
  | 'Faceless Video'
  | 'Shorts'
  | 'Reels'
  | 'TikTok'
  | 'Custom';

export type HookStyleId =
  | 'curiosity'
  | 'question'
  | 'story'
  | 'unexpected-fact'
  | 'problem-focused'
  | 'educational'
  | 'demonstration'
  | 'contrast'
  | 'personal-experience'
  | 'challenge'
  | 'myth-correction';

export interface SavedHook {
  id: string;
  text: string;
  style: HookStyleId;
  platform: ContentPlatform;
  tone?: string;
  rationale?: string;
  scriptId?: string | null;
  isFavorite: boolean;
  createdAt: string;
}

export type ScriptAnalysisCriterionKey =
  | 'clarity'
  | 'structure'
  | 'audienceRelevance'
  | 'hookEffectiveness'
  | 'logicalProgression'
  | 'storytelling'
  | 'readability'
  | 'repetition'
  | 'pacing'
  | 'estimatedDuration'
  | 'ctaClarity'
  | 'platformSuitability'
  | 'productionFeasibility';

export interface ScriptAnalysisReport {
  analyzedAt: string;
  overallScore: number; // 1.0 - 5.0 qualitative score
  summary: string;
  criteria: Array<{
    key: ScriptAnalysisCriterionKey;
    label: string;
    score: number; // 1 - 5
    assessment: string;
  }>;
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  sectionsNeedingAttention: Array<{
    sectionTitle: string;
    issue: string;
    suggestedRewrite: string;
  }>;
  structuralSuggestions: string[];
  missingInformation: string[];
  productionConsiderations: string[];
  disclaimer: string;
  modelUsed?: string;
}

export interface ScriptCollection {
  id: string;
  name: string;
  description: string;
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'indigo';
  createdAt: string;
  updatedAt: string;
}

export interface ScriptTemplate {
  id: string;
  name: string;
  category: ScriptFormatType;
  description: string;
  platform: ContentPlatform;
  language: ContentLanguage;
  tone: string;
  estimatedDurationSec: number;
  isBuiltIn: boolean;
  tags: string[];
  sections: Array<Omit<ScriptSection, 'id'>>;
  sceneBlueprints?: Array<Omit<VideoScene, 'id'>>;
  createdAt: string;
  updatedAt: string;
}

export interface StudioScript {
  id: string;
  title: string;
  description: string;
  scriptType: ScriptFormatType;
  platform: ContentPlatform;
  targetAudience: string;
  language: ContentLanguage;
  tone: string;
  objective: string;
  status: ScriptStatus;
  estimatedDurationSec?: number;
  sections: ScriptSection[];
  scenes: VideoScene[];
  cta: string;
  productionNotes: string;
  tags: string[];
  collectionId?: string | null;
  projectId?: string | null;
  ideaId?: string | null;
  plannerItemId?: string | null;
  mediaAssetIds: string[];
  templateId?: string | null;
  versions: ScriptVersionSnapshot[];
  lastAnalysis?: ScriptAnalysisReport | null;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
  isSampleData?: boolean;
}

// ---------------- Stage 7: Video Studio Complete Video Production Types ----------------

export type VideoProjectStatus =
  | 'draft'
  | 'in-production'
  | 'ready-for-review'
  | 'completed'
  | 'archived';

export type VideoFormatType =
  | 'Short-form Vertical'
  | 'YouTube Shorts'
  | 'Reels'
  | 'TikTok'
  | 'Long-form YouTube'
  | 'Explainer'
  | 'Documentary'
  | 'Faceless Video'
  | 'Tutorial'
  | 'Promotional Video'
  | 'Interview'
  | 'Podcast Video'
  | 'Custom';

export type VideoResolutionPreference =
  | '720p HD'
  | '1080p Full HD'
  | '1440p QHD'
  | '4K UHD';

export type VideoFrameRatePreference = '24fps' | '25fps' | '30fps' | '60fps';

export type VideoProductionMethod =
  | 'Live Camera'
  | 'Screen Recording'
  | 'Faceless / Stock & Motion'
  | 'Hybrid'
  | 'Animation / Slides'
  | 'Podcast / Multi-Cam';

export type ShotListType =
  | 'Wide Shot'
  | 'Medium Shot'
  | 'Close-Up'
  | 'Extreme Close-Up'
  | 'Establishing Shot'
  | 'Over-the-Shoulder'
  | 'POV'
  | 'Tracking Shot'
  | 'Custom';

export type ShotStatus = 'planned' | 'ready' | 'filmed' | 'approved';

export interface VideoShotItem {
  id: string;
  shotNumber: number;
  sceneId?: string | null;
  description: string;
  shotType: ShotListType;
  cameraAngle: string;
  cameraMovement: string;
  framing: string;
  subject: string;
  environment: string;
  lighting: string;
  visualReferences: string;
  durationSec: number;
  requiredMedia: string;
  mediaAssetIds: string[];
  productionNotes: string;
  status: ShotStatus;
}

export interface VisualPromptEntry {
  id: string;
  sceneId?: string | null;
  promptKind: 'image' | 'video';
  title: string;
  subject: string;
  environment: string;
  composition: string;
  cameraFraming: string;
  lighting: string;
  colorPalette: string;
  atmosphere: string;
  artDirection: string;
  visualStyle: string;
  background: string;
  importantElements: string;
  compiledPrompt: string;
  referenceBrief: string;
  variationLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export type VoiceoverSegmentStatus = 'draft' | 'ready' | 'recorded' | 'edited';

export interface VoiceoverSegment {
  id: string;
  sceneId?: string | null;
  order: number;
  speakerLabel: string;
  narrationText: string;
  estimatedSec: number;
  audioNotes: string;
  musicNotes: string;
  sfxNotes: string;
  status: VoiceoverSegmentStatus;
}

export type ProductionChecklistCategory =
  | 'pre-production'
  | 'script'
  | 'storyboard'
  | 'shot-planning'
  | 'media-preparation'
  | 'filming'
  | 'recording'
  | 'editing'
  | 'audio'
  | 'design'
  | 'review'
  | 'export';

export interface VideoProductionTask {
  id: string;
  title: string;
  category: ProductionChecklistCategory;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  deadline?: string;
  completed: boolean;
  sceneId?: string | null;
  mediaAssetId?: string | null;
  notes?: string;
}

export interface VideoQualityIssue {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category:
    | 'missing-scenes'
    | 'incomplete-scenes'
    | 'missing-media'
    | 'visual-clarity'
    | 'missing-narration'
    | 'timing'
    | 'tasks'
    | 'transitions'
    | 'on-screen-text'
    | 'pacing'
    | 'dependencies'
    | 'export-settings';
  title: string;
  detail: string;
  sceneId?: string | null;
  recommendation: string;
}

export interface VideoQualityCheckReport {
  analyzedAt: string;
  source: 'deterministic' | 'ai-enhanced';
  overallReadinessScore: number; // 0 - 100
  summary: string;
  issues: VideoQualityIssue[];
  productionDependencies: string[];
  recommendations: string[];
  disclaimer: string;
  modelUsed?: string;
}

export interface VideoProductionProject {
  id: string;
  title: string;
  description: string;
  videoType: VideoFormatType;
  platform: ContentPlatform;
  aspectRatio: AspectRatioOption;
  resolutionPreference: VideoResolutionPreference;
  estimatedDurationSec: number;
  targetAudience: string;
  language: ContentLanguage;
  tone: string;
  objective: string;
  visualStyle: string;
  editingStyle: string;
  frameRatePreference: VideoFrameRatePreference;
  productionMethod: VideoProductionMethod;
  contentCategory: string;
  tags: string[];
  status: VideoProjectStatus;
  // Cross-workspace associations
  projectId?: string | null;
  ideaId?: string | null;
  scriptId?: string | null;
  plannerItemId?: string | null;
  templateId?: string | null;
  // Production data structures
  scenes: VideoScene[];
  shots: VideoShotItem[];
  visualPrompts: VisualPromptEntry[];
  voiceoverSegments: VoiceoverSegment[];
  recordingChecklist: Array<{ id: string; text: string; completed: boolean }>;
  checklistTasks: VideoProductionTask[];
  projectMediaAssetIds: string[];
  requiredMediaItems: Array<{
    id: string;
    label: string;
    category: 'image' | 'video' | 'audio';
    sceneId?: string | null;
    fulfilledAssetId?: string | null;
    notes?: string;
  }>;
  editingNotes: string;
  potentialChallenges: string[];
  lastQualityReport?: VideoQualityCheckReport | null;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
  isSampleData?: boolean;
}

export type VideoProject = VideoProductionProject;

export interface VideoProductionTemplate {
  id: string;
  name: string;
  category: VideoFormatType;
  description: string;
  platform: ContentPlatform;
  aspectRatio: AspectRatioOption;
  resolutionPreference: VideoResolutionPreference;
  frameRatePreference: VideoFrameRatePreference;
  productionMethod: VideoProductionMethod;
  visualStyle: string;
  editingStyle: string;
  language: ContentLanguage;
  estimatedDurationSec: number;
  isBuiltIn: boolean;
  tags: string[];
  sceneBlueprints: Array<Omit<VideoScene, 'id'>>;
  shotBlueprints: Array<Omit<VideoShotItem, 'id'>>;
  checklistBlueprints: Array<Omit<VideoProductionTask, 'id'>>;
  createdAt: string;
  updatedAt: string;
}

export type ServerRenderJobStatus =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ServerRenderJobRecord {
  id: string;
  videoProjectId: string;
  projectTitle: string;
  status: ServerRenderJobStatus;
  aspectRatio: AspectRatioOption;
  resolution: VideoResolutionPreference;
  frameRate: VideoFrameRatePreference;
  sceneCount: number;
  completedScenes: number;
  totalDurationSec: number;
  outputFileName?: string;
  outputSizeBytes?: number;
  errorMessage?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  expiresAt?: string;
}

export interface ServerRendererCapabilities {
  ffmpegAvailable: boolean;
  ffmpegVersion: string;
  supportedOutputFormat: 'mp4';
  codec: 'H.264 (libx264) + AAC (silent track)';
  maxScenes: number;
  maxTotalDurationSec: number;
  maxConcurrentJobs: number;
  retentionMinutes: number;
  honestScopeNote: string;
}

// ---------------- Stage 8: Design Studio Professional Visual Editor Types ----------------

export type DesignStatus = 'draft' | 'in-progress' | 'completed' | 'archived';

export type DesignCategory =
  | 'Social Media Post'
  | 'YouTube Thumbnail'
  | 'Instagram Story'
  | 'Reel Cover'
  | 'TikTok Cover'
  | 'Promotional Graphic'
  | 'Educational Post'
  | 'Quote Design'
  | 'Product Announcement'
  | 'Channel Banner'
  | 'Event Announcement'
  | 'Custom';

export type DesignDimensionPresetId =
  | 'ig-square'
  | 'ig-portrait'
  | 'ig-story'
  | 'ig-reel-cover'
  | 'fb-post'
  | 'fb-cover'
  | 'yt-thumbnail'
  | 'yt-banner'
  | 'yt-shorts-cover'
  | 'tiktok-cover'
  | 'pinterest-pin'
  | 'linkedin-post'
  | 'x-post'
  | 'custom';

export interface DesignDimensionPreset {
  id: DesignDimensionPresetId;
  label: string;
  platform: ContentPlatform;
  category: DesignCategory;
  width: number;
  height: number;
  aspectRatioLabel: string;
  orientation: 'square' | 'portrait' | 'landscape';
}

export type DesignFontFamily =
  | 'Plus Jakarta Sans'
  | 'Fraunces'
  | 'Outfit'
  | 'Oswald'
  | 'JetBrains Mono'
  | 'Cairo'
  | 'Tajawal';

export type DesignElementType = 'text' | 'shape' | 'image' | 'icon' | 'frame' | 'sticker';

export type DesignShapeKind =
  | 'rect'
  | 'rounded-rect'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'polygon'
  | 'star';

export type DesignIconId =
  | 'play'
  | 'spark'
  | 'bolt'
  | 'check-circle'
  | 'megaphone'
  | 'camera'
  | 'mic'
  | 'flame'
  | 'bookmark'
  | 'arrow-up-right'
  | 'star-solid'
  | 'heart';

export type DesignFrameStyle =
  | 'polaroid'
  | 'browser-window'
  | 'phone-bezel'
  | 'accent-border'
  | 'corner-brackets';

export interface DesignImageFilters {
  brightness: number; // 0..200 (default 100)
  contrast: number; // 0..200 (default 100)
  saturation: number; // 0..200 (default 100)
  grayscale: number; // 0..100 (default 0)
  blur: number; // 0..20 px (default 0)
}

export interface DesignElement {
  id: string;
  name: string;
  type: DesignElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees -360..360
  opacity: number; // 0..1
  visible: boolean;
  locked: boolean;
  groupId?: string | null;

  // Text properties
  text?: string;
  fontFamily?: DesignFontFamily;
  fontSize?: number;
  fontWeight?: 400 | 500 | 600 | 700 | 800;
  italic?: boolean;
  underline?: boolean;
  textAlign?: 'left' | 'center' | 'right';
  textDirection?: 'ltr' | 'rtl' | 'auto';
  color?: string;
  letterSpacing?: number; // px
  lineHeight?: number; // multiplier e.g. 1.25
  textBackgroundColor?: string; // '' or hex
  textBackgroundPadding?: number;
  textBackgroundRadius?: number;
  textStrokeColor?: string;
  textStrokeWidth?: number;
  textShadowEnabled?: boolean;
  textShadowColor?: string;
  textShadowBlur?: number;
  textShadowOffsetX?: number;
  textShadowOffsetY?: number;

  // Shape properties
  shapeKind?: DesignShapeKind;
  polygonSides?: number; // 3..12
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  cornerRadius?: number;

  // Image properties
  imageUrl?: string;
  mediaAssetId?: string | null;
  fitMode?: 'cover' | 'contain' | 'fill';
  flipX?: boolean;
  flipY?: boolean;
  cropX?: number; // 0..1 normalized
  cropY?: number; // 0..1 normalized
  cropWidth?: number; // 0.05..1 normalized
  cropHeight?: number; // 0.05..1 normalized
  aspectLocked?: boolean;
  filters?: DesignImageFilters;

  // Icon / Frame / Sticker properties
  iconId?: DesignIconId;
  frameStyle?: DesignFrameStyle;
  stickerText?: string;
  accentColor?: string;
}

export interface DesignCanvasBackground {
  kind: 'solid' | 'gradient' | 'image' | 'transparent';
  color: string;
  gradientFrom: string;
  gradientVia?: string;
  gradientTo: string;
  gradientAngle: number; // degrees
  imageUrl?: string;
  mediaAssetId?: string | null;
  imageFit: 'cover' | 'contain' | 'fill';
  imageScale: number; // 0.5..2.5
  imageOffsetX: number; // -50..50 percent
  imageOffsetY: number; // -50..50 percent
}

export interface DesignSnapshot {
  id: string;
  label: string;
  savedAt: string;
  width: number;
  height: number;
  background: DesignCanvasBackground;
  elements: DesignElement[];
}

export interface DesignProject {
  id: string;
  title: string;
  description: string;
  category: DesignCategory;
  presetId: DesignDimensionPresetId;
  platform: ContentPlatform;
  language: ContentLanguage;
  width: number;
  height: number;
  background: DesignCanvasBackground;
  elements: DesignElement[]; // index 0 = bottom layer, last index = top layer
  status: DesignStatus;
  isFavorite: boolean;
  collectionId?: string | null;
  tags: string[];
  // Cross-workspace associations
  projectId?: string | null;
  videoProjectId?: string | null;
  scriptId?: string | null;
  plannerItemId?: string | null;
  campaignId?: string | null;
  brandKitId?: string | null;
  templateId?: string | null;
  // Preview & history
  thumbnailDataUrl?: string;
  snapshots: DesignSnapshot[];
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
  isSampleData?: boolean;
}

export interface DesignTemplate {
  id: string;
  name: string;
  description: string;
  category: DesignCategory;
  presetId: DesignDimensionPresetId;
  platform: ContentPlatform;
  language: ContentLanguage;
  width: number;
  height: number;
  background: DesignCanvasBackground;
  elements: Array<Omit<DesignElement, 'id'>>;
  tags: string[];
  isBuiltIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DesignCollection {
  id: string;
  name: string;
  description: string;
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'indigo';
  createdAt: string;
  updatedAt: string;
}

export interface BrandKitColor {
  id: string;
  name: string;
  hex: string;
}

export interface BrandKitTypographyStyle {
  id: string;
  label: string;
  role: 'heading' | 'subheading' | 'body' | 'cta';
  fontFamily: DesignFontFamily;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700 | 800;
  color: string;
}

export interface BrandKit {
  id: string;
  name: string;
  description: string;
  colors: BrandKitColor[];
  primaryFont: DesignFontFamily;
  secondaryFont: DesignFontFamily;
  monoFont: DesignFontFamily;
  typographyStyles: BrandKitTypographyStyle[];
  logoUrl?: string;
  logoMediaAssetId?: string | null;
  logoLabel?: string;
  designPreferences?: string;
  reusableElements: Array<Omit<DesignElement, 'id'>>;
  createdAt: string;
  updatedAt: string;
}

export interface CustomColorPalette {
  id: string;
  name: string;
  colors: string[];
  createdAt: string;
}

// ---------------- Stage 9: Media Library DAM Organization Types ----------------

export interface MediaFolder {
  id: string;
  name: string;
  parentId: string | null;
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';
  createdAt: string;
  updatedAt: string;
}

export interface MediaCollection {
  id: string;
  name: string;
  description: string;
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'indigo';
  isArchived?: boolean;
  createdAt: string;
  updatedAt: string;
}

// ---------------- Stage 10: Review Center & Publishing Workspace Types ----------------

export type ReviewWorkflowStatus =
  | 'Draft'
  | 'In Review'
  | 'Changes Requested'
  | 'Approved'
  | 'Ready to Publish'
  | 'Published';

export type PublishingPlatformId =
  | 'Instagram'
  | 'Facebook'
  | 'TikTok'
  | 'YouTube'
  | 'YouTube Shorts'
  | 'X'
  | 'LinkedIn'
  | 'Pinterest';

export type ReviewChecklistCategory =
  | 'Content & Script'
  | 'Visuals & Design'
  | 'Audio & Video'
  | 'Captions & Hashtags'
  | 'Platform Specs'
  | 'Rights & Originality'
  | 'Final Publish Gate';

export interface ReviewChecklistItem {
  id: string;
  category: ReviewChecklistCategory;
  label: string;
  description?: string;
  required: boolean;
  checked: boolean;
  checkedAt?: string;
  isCustom?: boolean;
}

export interface ReviewChecklistTemplate {
  id: string;
  name: string;
  description: string;
  targetFormat?: ContentFormat | 'All';
  isBuiltIn?: boolean;
  items: Array<{
    category: ReviewChecklistCategory;
    label: string;
    description?: string;
    required: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewCaptionSnapshot {
  id: string;
  label: string;
  platform: PublishingPlatformId;
  caption: string;
  cta: string;
  hashtags: string[];
  savedAt: string;
}

export interface PlatformPublishingPackage {
  platform: PublishingPlatformId;
  title: string;
  caption: string;
  cta: string;
  hashtags: string[];
  thumbnailAssetId?: string | null;
  coverAssetId?: string | null;
  designId?: string | null;
  mediaAssetIds: string[];
  visibilityNote?: string;
  altText?: string;
  linkUrl?: string;
  platformNotes?: string;
  updatedAt: string;
}

export interface ReviewActivityEntry {
  id: string;
  timestamp: string;
  action:
    | 'created'
    | 'submitted_for_review'
    | 'changes_requested'
    | 'approved'
    | 'marked_ready'
    | 'returned_to_draft'
    | 'published_manually'
    | 'checklist_updated'
    | 'caption_updated'
    | 'package_updated'
    | 'ai_reviewed'
    | 'note_added';
  fromStatus?: ReviewWorkflowStatus;
  toStatus?: ReviewWorkflowStatus;
  note: string;
  actorLabel: string;
}

export interface ReviewAiSuggestionRecord {
  id: string;
  priority: 'high' | 'medium' | 'low';
  category: string;
  problem: string;
  whyItMatters: string;
  recommendedImprovement: string;
  targetField?: 'title' | 'caption' | 'cta' | 'hashtags' | 'script' | 'general';
  suggestedReplacement?: string;
  decision: 'pending' | 'accepted' | 'edited' | 'rejected';
  editedValue?: string;
  decidedAt?: string;
}

export interface ReviewContentItem {
  id: string;
  projectId: string;
  title: string;
  contentFormat: ContentFormat;
  targetPlatform: PublishingPlatformId;
  activePackagePlatform: PublishingPlatformId;
  status: ReviewWorkflowStatus;
  language: ContentLanguage;
  scriptId?: string | null;
  videoProjectId?: string | null;
  designId?: string | null;
  plannerItemId?: string | null;
  mediaAssetIds: string[];
  checklist: ReviewChecklistItem[];
  appliedTemplateId?: string;
  packages: Partial<Record<PublishingPlatformId, PlatformPublishingPackage>>;
  captionHistory: ReviewCaptionSnapshot[];
  aiSuggestions: ReviewAiSuggestionRecord[];
  aiReviewSummary?: string;
  aiReviewedAt?: string;
  reviewNotes: string;
  changeRequestReason?: string;
  plannedPublishDate?: string;
  plannedPublishTime?: string;
  publishedAt?: string;
  publishedUrl?: string;
  publishingNotes?: string;
  activityLog: ReviewActivityEntry[];
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
  isSampleData?: boolean;
}

export interface PublishingHistoryRecord {
  id: string;
  reviewItemId: string;
  projectId: string;
  projectTitle: string;
  contentTitle: string;
  platform: PublishingPlatformId;
  contentFormat: ContentFormat;
  status: ReviewWorkflowStatus;
  plannedDate?: string;
  plannedTime?: string;
  publishedAt?: string;
  publishedUrl?: string;
  notes?: string;
  captionSnapshot?: string;
  hashtagCount?: number;
  mediaCount?: number;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Stage 11: Analytics Lab & Performance Intelligence
// ---------------------------------------------------------------------------

export type AnalyticsDataSource = 'manual' | 'csv-import' | 'json-import' | 'api-sync';

export type AnalyticsDatePreset =
  | 'today'
  | '7d'
  | '30d'
  | '90d'
  | 'this-month'
  | 'prev-month'
  | 'custom';

export type AnalyticsMetricKey =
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
  | 'completionRatePct';

export interface AnalyticsMetricFields {
  views?: number;
  reach?: number;
  impressions?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  clicks?: number;
  watchTimeMinutes?: number;
  avgViewDurationSec?: number;
  completionRatePct?: number;
}

export interface ContentAnalyticsSnapshot {
  id: string;
  contentId: string;
  projectId?: string | null;
  reviewItemId?: string | null;
  contentTitle: string;
  platform: PublishingPlatformId;
  contentFormat: ContentFormat;
  campaignId?: string | null;
  contentStatus?: ReviewWorkflowStatus | ProjectStatus;
  publishedAt?: string;
  recordedAt: string;
  periodStart?: string;
  periodEnd?: string;
  source: AnalyticsDataSource;
  batchId?: string;
  notes?: string;
  metrics: AnalyticsMetricFields;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformAccountProfile {
  id: string;
  platform: PublishingPlatformId;
  handle: string;
  displayName: string;
  connectionStatus: 'manual-only' | 'not-connected';
  officialApiNotice: string;
  notes?: string;
  updatedAt: string;
}

export interface AccountGrowthSnapshot {
  id: string;
  platform: PublishingPlatformId;
  recordedAt: string;
  followers?: number;
  following?: number;
  totalPostsCount?: number;
  profileVisits?: number;
  source: AnalyticsDataSource;
  batchId?: string;
  notes?: string;
  createdAt: string;
}

export interface AnalyticsImportBatch {
  id: string;
  format: 'csv' | 'json';
  fileName: string;
  targetKind: 'content' | 'account-growth';
  importedAt: string;
  totalRows: number;
  importedCount: number;
  skippedDuplicates: number;
  errorCount: number;
  summary: string;
}

export type AnalyticsExperimentVariable =
  | 'Opening Hook'
  | 'Caption Structure'
  | 'Video Length'
  | 'Thumbnail / Design'
  | 'Publishing Schedule'
  | 'CTA Style'
  | 'Content Format'
  | 'Other';

export type AnalyticsExperimentStatus = 'planned' | 'running' | 'completed' | 'archived';

export interface AnalyticsExperiment {
  id: string;
  title: string;
  hypothesis: string;
  variableTested: AnalyticsExperimentVariable;
  platform: PublishingPlatformId | 'Multi-Platform';
  projectId?: string | null;
  contentIds: string[];
  startDate: string;
  endDate?: string;
  status: AnalyticsExperimentStatus;
  observations: string;
  conclusion: string;
  createdAt: string;
  updatedAt: string;
}

export type AnalyticsGoalMetricKind =
  | 'published-posts'
  | 'produced-videos'
  | 'total-views'
  | 'total-engagement'
  | 'engagement-rate'
  | 'followers-target'
  | 'campaign-completion'
  | 'publishing-consistency'
  | 'custom-manual';

export interface AnalyticsGoal {
  id: string;
  title: string;
  description: string;
  metricKind: AnalyticsGoalMetricKind;
  targetValue: number;
  manualCurrentValue?: number;
  useAutoTracking: boolean;
  unitLabel: string;
  startDate: string;
  endDate: string;
  platform: PublishingPlatformId | 'All';
  projectId?: string | null;
  campaignId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsAiReportRecord {
  id: string;
  createdAt: string;
  periodLabel: string;
  focusArea: string;
  linkedProjectId?: string | null;
  summary: string;
  observations: string[];
  hypotheses: string[];
  formatComparisons: string[];
  topPerformersNotes: string[];
  recommendedExperiments: Array<{
    title: string;
    variable: string;
    hypothesis: string;
    suggestedAction: string;
  }>;
  contentImprovements: Array<{
    area: string;
    suggestion: string;
    rationale: string;
  }>;
  dataLimitations: string[];
  disclaimer: string;
  model: string;
  promptVersion: string;
}

export interface AnalyticsSavedReport {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  dateRangeLabel: string;
  startDate: string;
  endDate: string;
  platforms: PublishingPlatformId[];
  projectId?: string | null;
  summaryNotes: string;
  metricsSnapshot: {
    trackedContentCount: number;
    confirmedPublishedCount: number;
    totalViews: number | null;
    totalReach: number | null;
    totalImpressions: number | null;
    totalEngagement: number | null;
    engagementRatePct: number | null;
    followerDelta: number | null;
  };
  topContentSummary: Array<{
    contentId: string;
    title: string;
    platform: PublishingPlatformId;
    metricLabel: string;
    value: number;
  }>;
  goalsSummary: Array<{
    title: string;
    currentValue: number | null;
    targetValue: number;
    unitLabel: string;
    status: string;
  }>;
  aiAnalysis?: AnalyticsAiReportRecord | null;
  dataSourceNotes: string[];
}

// ---------------- Phase 12: Account Management, Cloud Settings & Data Control ----------------

export type SettingsSectionId =
  | 'account-profile'
  | 'auth-security'
  | 'cloud-sync'
  | 'data-management'
  | 'privacy'
  | 'workspace-preferences'
  | 'ai-configuration'
  | 'storage-management'
  | 'notifications'
  | 'about';

export interface AppwriteSessionInfo {
  id: string;
  current: boolean;
  provider: string;
  osName: string;
  osVersion: string;
  clientName: string;
  clientType: string;
  deviceName: string;
  countryName: string;
  createdAt: string;
  expiresAt: string;
}

export interface AppwriteIdentityInfo {
  id: string;
  provider: string;
  providerEmail: string;
  createdAt: string;
}

export type ServiceProbeState = 'connected' | 'unconfigured' | 'unauthenticated' | 'error';

export interface CloudHealthReport {
  checkedAt: string;
  mode: 'authenticated' | 'guest';
  appwriteConfigured: boolean;
  endpoint: string | null;
  projectIdMasked: string | null;
  databaseId: string;
  bucketId: string;
  auth: {
    status: ServiceProbeState;
    detail: string;
    userEmail?: string;
    emailVerified?: boolean;
  };
  database: {
    status: ServiceProbeState;
    detail: string;
    latencyMs?: number;
    projectCount?: number;
  };
  storage: {
    status: ServiceProbeState;
    detail: string;
    latencyMs?: number;
    trackedCloudFileCount?: number;
  };
}

export type SyncConflictEntityType = 'project' | 'idea' | 'planner-item' | 'settings';

export type SyncConflictResolution = 'keep-cloud' | 'keep-local' | 'keep-both';

export interface SyncConflictItem {
  id: string;
  entityType: SyncConflictEntityType;
  entityId: string;
  title: string;
  localUpdatedAt: string;
  cloudUpdatedAt: string;
  localSummary: string;
  cloudSummary: string;
  diffFields: string[];
  recommendedResolution: SyncConflictResolution;
}

export interface SyncActivityEntry {
  id: string;
  timestamp: string;
  action: 'push-to-cloud' | 'pull-from-cloud' | 'merge-preview' | 'conflict-resolve' | 'health-check' | 'auto-sync';
  status: 'success' | 'error' | 'partial';
  summary: string;
  errorDetail?: string;
  counts?: {
    projects?: number;
    ideas?: number;
    plannerItems?: number;
    assets?: number;
    analyticsRecords?: number;
    reviewRecords?: number;
  };
}

export interface GuestCloudMergePreview {
  checkedAt: string;
  localCounts: Record<string, number>;
  cloudCounts: Record<string, number>;
  newFromCloud: number;
  newFromLocal: number;
  matchedDuplicatesPrevented: number;
  conflicts: SyncConflictItem[];
}

export interface WorkspaceBackupManifest {
  format: 'creatorflow-workspace-backup';
  schemaVersion: '2.0';
  appVersion: string;
  exportedAt: string;
  sourceMode: 'guest' | 'authenticated';
  accountLabel: string;
  includedCategories: Array<{
    key: string;
    label: string;
    count: number;
  }>;
  excludedItems: string[];
  externalReferences: Array<{
    assetId: string;
    name: string;
    storageProvider: string;
    storageFileId?: string;
    note: string;
  }>;
  workspace: Record<string, unknown>;
}

export interface WorkspaceBackupValidationResult {
  valid: boolean;
  compatible: boolean;
  schemaVersion: string | null;
  exportedAt: string | null;
  sourceMode: string | null;
  errors: string[];
  warnings: string[];
  categoryCounts: Record<string, number>;
  externalReferenceCount: number;
  parsedBackup: WorkspaceBackupManifest | null;
}

export interface BackupHistoryEntry {
  id: string;
  timestamp: string;
  action: 'export-json' | 'export-csv' | 'import-restore' | 'import-merge';
  fileName: string;
  summary: string;
  recordCount: number;
}

export interface AccountDeletionCapability {
  serverAccountDeletionConfigured: boolean;
  canDeleteOwnedCloudData: boolean;
  canDisableAccountClientSide: boolean;
  requiredEnvVars: string[];
  note: string;
}

export interface AccountDeletionResult {
  completedAt: string;
  scope: 'local-guest' | 'cloud-workspace-data' | 'full-account';
  deletedTablesSummary: Record<string, number>;
  deletedStorageFiles: number;
  authAccountDeleted: boolean;
  authAccountDisabled: boolean;
  localWorkspaceCleared: boolean;
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Stage 13: Advanced Productivity & Creator Intelligence
// ---------------------------------------------------------------------------

export type ProductivityTabId =
  | 'command-center'
  | 'tasks'
  | 'automations'
  | 'repurposing'
  | 'campaigns'
  | 'knowledge'
  | 'smart-assistant'
  | 'templates'
  | 'insights';

export type CreatorTaskStatus =
  | 'Backlog'
  | 'To Do'
  | 'In Progress'
  | 'Review'
  | 'Completed'
  | 'Blocked';

export type CreatorTaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type CreatorTaskCategory =
  | 'Ideation'
  | 'Planning'
  | 'Scripting'
  | 'Filming / Video'
  | 'Design'
  | 'Review'
  | 'Publishing'
  | 'Repurposing'
  | 'Campaign'
  | 'Analytics'
  | 'Admin / Operations';

export interface TaskChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export type TaskRecurrenceFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';

export interface TaskRecurrenceRule {
  enabled: boolean;
  frequency: TaskRecurrenceFrequency;
  interval: number; // >= 1
  endDate?: string; // YYYY-MM-DD
  lastGeneratedDate?: string; // YYYY-MM-DD
}

export interface CreatorTask {
  id: string;
  title: string;
  description: string;
  status: CreatorTaskStatus;
  priority: CreatorTaskPriority;
  category: CreatorTaskCategory;
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  projectId?: string | null;
  campaignId?: string | null;
  contentRefId?: string | null;
  contentRefType?: 'script' | 'video' | 'design' | 'review' | 'planner' | 'media' | 'repurposed' | null;
  tags: string[];
  checklist: TaskChecklistItem[];
  estimatedMinutes?: number;
  actualMinutes?: number;
  recurrence?: TaskRecurrenceRule;
  recurrenceParentId?: string | null;
  recurrenceOccurrenceKey?: string | null; // Deterministic key `${parentId}::${YYYY-MM-DD}` preventing duplicates
  workflowOriginId?: string | null;
  templateOriginId?: string | null;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type WorkflowTriggerType =
  | 'project_created'
  | 'idea_approved'
  | 'script_completed'
  | 'video_scene_completed'
  | 'design_approved'
  | 'content_submitted_for_review'
  | 'content_approved'
  | 'content_ready_to_publish'
  | 'content_published'
  | 'publish_date_approaching'
  | 'task_completed';

export type WorkflowConditionField =
  | 'content_type'
  | 'platform'
  | 'project_status'
  | 'review_status'
  | 'task_priority'
  | 'campaign_id'
  | 'tag';

export type WorkflowConditionOperator = 'equals' | 'not_equals' | 'contains';

export interface WorkflowCondition {
  id: string;
  field: WorkflowConditionField;
  operator: WorkflowConditionOperator;
  value: string;
}

export type WorkflowActionType =
  | 'create_task'
  | 'create_checklist_tasks'
  | 'update_task_status'
  | 'add_project_note'
  | 'create_planner_item'
  | 'change_project_status'
  | 'send_in_app_notification'
  | 'create_repurposing_task'
  | 'generate_ai_suggestion_prompt';

export interface WorkflowActionConfig {
  id: string;
  type: WorkflowActionType;
  label?: string;
  taskTitleTemplate?: string;
  taskCategory?: CreatorTaskCategory;
  taskPriority?: CreatorTaskPriority;
  dueOffsetDays?: number;
  checklistItems?: string[];
  targetTaskStatus?: CreatorTaskStatus;
  noteTemplate?: string;
  targetProjectStatus?: ProjectStatus;
  notificationMessage?: string;
  repurposeTargetFormat?: RepurposeTargetFormat;
  aiPromptTemplate?: string;
}

export interface WorkflowAutomation {
  id: string;
  name: string;
  description: string;
  trigger: WorkflowTriggerType;
  conditions: WorkflowCondition[];
  actions: WorkflowActionConfig[];
  enabled: boolean;
  requiresServerWorkerForBackground: boolean;
  executionCount: number;
  lastRunAt?: string;
  lastRunStatus?: 'success' | 'skipped' | 'error';
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowExecutionRecord {
  id: string;
  workflowId: string;
  workflowName: string;
  trigger: WorkflowTriggerType;
  mode: 'event' | 'manual';
  idempotencyKey: string;
  status: 'success' | 'skipped' | 'error';
  summary: string;
  actionsExecuted: number;
  createdEntityIds: string[];
  errorDetail?: string;
  executedAt: string;
}

export interface CreatorNotification {
  id: string;
  title: string;
  message: string;
  category: 'workflow' | 'task' | 'campaign' | 'review' | 'system';
  read: boolean;
  linkPage?: PageId;
  linkTab?: ProductivityTabId;
  relatedEntityId?: string;
  createdAt: string;
}

export type RepurposeSourceType =
  | 'script'
  | 'video'
  | 'design'
  | 'media'
  | 'published-content'
  | 'project';

export type RepurposeTargetFormat =
  | 'short-video-script'
  | 'reels-tiktok-hook-list'
  | 'instagram-carousel-outline'
  | 'social-media-captions'
  | 'linkedin-post'
  | 'x-thread'
  | 'youtube-description'
  | 'newsletter-draft'
  | 'blog-article-outline'
  | 'podcast-talking-points'
  | 'promotional-snippets';

export type CrossPlatformTarget =
  | 'Instagram'
  | 'Facebook'
  | 'TikTok'
  | 'YouTube'
  | 'YouTube Shorts'
  | 'X'
  | 'LinkedIn'
  | 'Pinterest'
  | 'Threads';

export interface PlatformAdaptationVariant {
  id: string;
  platform: CrossPlatformTarget;
  headline: string;
  body: string;
  hook: string;
  cta: string;
  hashtags: string[];
  tone: string;
  formatNote: string;
  mediaRecommendation: string;
  language: ContentLanguage;
  provenance: 'ai-draft' | 'user-edited' | 'verified-ready';
  warnings: string[];
  updatedAt: string;
}

export interface RepurposedContentVersion {
  id: string;
  label: string;
  content: string;
  createdAt: string;
  origin: 'ai-generated' | 'manual-edit';
}

export interface RepurposedContentItem {
  id: string;
  title: string;
  sourceType: RepurposeSourceType;
  sourceId: string;
  sourceTitle: string;
  sourceProjectId?: string | null;
  campaignId?: string | null;
  targetFormat: RepurposeTargetFormat;
  language: ContentLanguage;
  tone: string;
  content: string;
  hookSuggestions: string[];
  ctaSuggestions: string[];
  hashtags: string[];
  provenance: 'ai-draft' | 'user-edited' | 'verified-ready';
  aiModel?: string;
  versions: RepurposedContentVersion[];
  platformVariants: Partial<Record<CrossPlatformTarget, PlatformAdaptationVariant>>;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type CreatorCampaignStatus =
  | 'Planning'
  | 'Active'
  | 'Paused'
  | 'Completed'
  | 'Archived';

export interface CreatorCampaign {
  id: string;
  name: string;
  description: string;
  goal: string;
  targetAudience: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  platforms: CrossPlatformTarget[];
  status: CreatorCampaignStatus;
  projectIds: string[];
  reviewItemIds: string[];
  plannerItemIds: string[];
  mediaAssetIds: string[];
  designIds: string[];
  repurposedItemIds: string[];
  budgetPlanned?: number;
  budgetCurrency?: string;
  actualSpend?: number;
  verifiedRevenue?: number;
  notes: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type KnowledgeNoteCategory =
  | 'Notes'
  | 'Research Findings'
  | 'Content References'
  | 'Creative Concepts'
  | 'Brand Guidelines'
  | 'Writing Guidelines'
  | 'Reusable Hooks'
  | 'CTA Examples'
  | 'Hashtag Collections'
  | 'Content Templates'
  | 'Lessons Learned'
  | 'Campaign Observations';

export type KnowledgeVerificationStatus = 'personal-note' | 'externally-verified';

export interface KnowledgeFolder {
  id: string;
  name: string;
  color: 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeNote {
  id: string;
  title: string;
  category: KnowledgeNoteCategory;
  content: string;
  folderId?: string | null;
  tags: string[];
  isFavorite: boolean;
  isArchived: boolean;
  verificationStatus: KnowledgeVerificationStatus;
  sourceUrl?: string;
  sourceReferenceNote?: string;
  linkedProjectIds: string[];
  linkedCampaignIds: string[];
  linkedContentIds: string[];
  lastAccessedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type ProductivityTemplateCategory =
  | 'Video Production Workflow'
  | 'Short-Form Content Workflow'
  | 'Social Campaign Checklist'
  | 'Product Launch Content Plan'
  | 'Weekly Content Production Template'
  | 'Repurposing Workflow Template'
  | 'Podcast Episode Workflow'
  | 'Newsletter Workflow'
  | 'Review & Publishing Checklist';

export interface ProductivityTemplateTaskDef {
  id: string;
  title: string;
  category: CreatorTaskCategory;
  priority: CreatorTaskPriority;
  dueOffsetDays: number;
  estimatedMinutes?: number;
  checklist?: string[];
}

export interface ProductivityTemplate {
  id: string;
  name: string;
  description: string;
  category: ProductivityTemplateCategory;
  defaultPlatforms: CrossPlatformTarget[];
  tasks: ProductivityTemplateTaskDef[];
  suggestedWorkflowTrigger?: WorkflowTriggerType;
  isBuiltIn: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductivityInsightsFilter {
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string; // YYYY-MM-DD
  projectId?: string | 'all';
}

export interface ProductivityInsightsSummary {
  totalTasks: number;
  completedTasks: number;
  remainingTasks: number;
  overdueTasks: number;
  completionRatePct: number | null;
  projectsCompleted: number;
  projectsInProgress: number;
  projectsDraft: number;
  productionActivityCount: number;
  avgCompletionMinutesTracked: number | null;
  trackedCompletedTaskCount: number;
  estimatedTotalMinutes: number;
  actualTotalMinutes: number;
  campaignProgressList: Array<{
    campaignId: string;
    campaignName: string;
    status: CreatorCampaignStatus;
    totalTasks: number;
    completedTasks: number;
    progressPct: number | null;
  }>;
  workflowExecutionStats: {
    totalRuns: number;
    successRuns: number;
    skippedRuns: number;
    errorRuns: number;
    enabledWorkflows: number;
  };
  workloadByCategory: Array<{ category: CreatorTaskCategory; openCount: number; completedCount: number }>;
  workloadByPriority: Array<{ priority: CreatorTaskPriority; openCount: number }>;
  workloadByProject: Array<{ projectId: string; projectTitle: string; openCount: number; completedCount: number }>;
  dataBasisNotes: string[];
}




