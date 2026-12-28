import type {
  ContentLanguage,
  ContentPlatform,
  WorkflowStage,
} from './creatorflow';

export type AiModelId = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';

export type AiToolId =
  | 'idea-generation'
  | 'topic-exploration'
  | 'hook-generation'
  | 'script-generation'
  | 'script-improvement'
  | 'title-generation'
  | 'description-generation'
  | 'caption-generation'
  | 'hashtag-suggestions'
  | 'content-repurposing'
  | 'audience-adaptation'
  | 'tone-transformation'
  | 'outline-generation'
  | 'scene-breakdown'
  | 'storyboard-assistance'
  | 'content-review'
  | 'cta-suggestions'
  | 'calendar-suggestions'
  | 'short-form-adaptation'
  | 'long-form-planning';

export type AiToolCategory =
  | 'Ideation & Strategy'
  | 'Scripting & Copy'
  | 'Production & Storyboard'
  | 'Distribution & Growth';

export type AiTransferTarget =
  | 'script-hook'
  | 'script-intro'
  | 'script-body'
  | 'script-outro'
  | 'script-full'
  | 'idea-lab'
  | 'planner'
  | 'video-scenes'
  | 'design-headline'
  | 'publish-caption'
  | 'publish-hashtags';

export interface AiContextScope {
  includeBrief: boolean;
  includeScript: boolean;
  includeScenes: boolean;
  includePlanner: boolean;
  includeIdeas: boolean;
  includeMediaMetadata: boolean;
}

export const DEFAULT_AI_CONTEXT_SCOPE: AiContextScope = {
  includeBrief: true,
  includeScript: true,
  includeScenes: true,
  includePlanner: true,
  includeIdeas: true,
  includeMediaMetadata: true,
};

export interface AiProjectContextPayload {
  projectId: string;
  title: string;
  description?: string;
  projectType: string;
  contentFormat: string;
  primaryPlatform: string;
  targetAudience?: string;
  objective?: string;
  language: string;
  tone?: string;
  aspectRatio?: string;
  status: string;
  workflowStage: string;
  targetDate?: string;
  tags?: string[];
  script?: {
    hook?: string;
    intro?: string;
    mainBody?: string;
    outro?: string;
    wordCount: number;
  };
  scenes?: Array<{
    order: number;
    title: string;
    durationSec: number;
    narration?: string;
    visualDescription?: string;
  }>;
  plannerItems?: Array<{
    title: string;
    plannedDate: string;
    platform: string;
    status: string;
    isConfirmedDate: boolean;
  }>;
  ideas?: Array<{
    title: string;
    topic: string;
    hook: string;
  }>;
  mediaMetadata?: Array<{
    name: string;
    category: string;
    formatLabel: string;
    durationOrDimensions: string;
  }>;
}

export interface AiTokenUsage {
  promptTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  source: 'provider' | 'estimated';
  estimatedPromptTokens: number;
  estimatedOutputTokens: number;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  createdAtIso?: string;
  stageTag?: WorkflowStage;
  modelUsed?: string;
  followUpSuggestions?: string[];
  transferableText?: string;
  transferTarget?: 'script-hook' | 'script-body' | 'idea-lab';
  usage?: AiTokenUsage;
  error?: {
    code: string;
    message: string;
    retryable: boolean;
  };
  isStreaming?: boolean;
}

export interface AiConversation {
  id: string;
  title: string;
  projectId: string | null;
  createdAt: string;
  updatedAt: string;
  messages: AiChatMessage[];
}

export interface AiChatRequest {
  conversationId?: string;
  model?: AiModelId;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
  projectContext?: AiProjectContextPayload | null;
  language?: ContentLanguage;
  tone?: string;
}

export interface AiChatResponse {
  content: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  followUpSuggestions: string[];
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiToolPreset {
  id: string;
  label: string;
  prompt: string;
  tone?: string;
  outputFormat?: string;
}

export interface AiToolDefinition {
  id: AiToolId;
  code: string; // A..T
  name: string;
  shortName: string;
  category: AiToolCategory;
  description: string;
  inputLabel: string;
  inputPlaceholder: string;
  defaultOutputFormat: string;
  outputFormats: string[];
  supportsLanguage: boolean;
  supportsTone: boolean;
  recommendedTargets: AiTransferTarget[];
  relatedPages: string[];
  presets: AiToolPreset[];
}

export interface AiToolRequest {
  toolId: AiToolId;
  input: string;
  model?: AiModelId;
  language?: ContentLanguage;
  tone?: string;
  outputFormat?: string;
  targetPlatform?: ContentPlatform;
  projectContext?: AiProjectContextPayload | null;
}

export interface AiToolStructuredItem {
  title: string;
  body: string;
  meta?: string;
  tags?: string[];
}

export interface AiToolResponse {
  toolId: AiToolId;
  toolName: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  summary: string;
  primaryText: string;
  items: AiToolStructuredItem[];
  scriptSections?: {
    hook?: string;
    intro?: string;
    mainBody?: string;
    outro?: string;
  };
  scenes?: Array<{
    title: string;
    narration: string;
    visualDescription: string;
    durationSec: number;
    captionText: string;
  }>;
  hashtags?: string[];
  followUpPrompts: string[];
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiErrorResponse {
  error: {
    code:
      | 'AI_PROVIDER_NOT_CONFIGURED'
      | 'AI_RATE_LIMITED'
      | 'AI_INVALID_REQUEST'
      | 'AI_AUTH_ERROR'
      | 'AI_QUOTA_EXHAUSTED'
      | 'AI_MODEL_NOT_FOUND'
      | 'AI_CANCELLED'
      | 'AI_UPSTREAM_ERROR';
    message: string;
    retryable: boolean;
    retryAfterSec?: number;
  };
}

export interface AiProviderStatus {
  configured: boolean;
  provider: 'Google Gemini';
  activeModel: AiModelId;
  availableModels: Array<{
    id: AiModelId;
    label: string;
    description: string;
    tier: 'standard' | 'lightweight';
  }>;
  promptRegistryVersion: string;
  registeredToolCount: number;
  streamingSupported: boolean;
  rateLimit: {
    maxRequestsPerMinute: number;
    remainingThisMinute: number;
  };
  sessionUsage: {
    totalRequests: number;
    chatRequests: number;
    toolRequests: number;
    failedRequests: number;
    verifiedPromptTokens: number;
    verifiedOutputTokens: number;
    verifiedTotalTokens: number;
    estimatedTotalTokens: number;
  };
  configurationNote: string;
}

export interface AiUsageRecord {
  id: string;
  timestamp: string;
  kind: 'chat' | 'tool';
  toolId?: AiToolId;
  model: string;
  projectId?: string | null;
  status: 'success' | 'error' | 'cancelled';
  usage?: AiTokenUsage;
  latencyMs?: number;
}

export interface AiSettingsConfig {
  preferredModel: AiModelId;
  autoAttachActiveProject: boolean;
  defaultContextScope: AiContextScope;
  defaultTone: string;
  responseLength?: 'concise' | 'balanced' | 'detailed';
  showUsageBadges: boolean;
}

export const DEFAULT_AI_SETTINGS: AiSettingsConfig = {
  preferredModel: 'gemini-3.1-flash-lite',
  autoAttachActiveProject: true,
  defaultContextScope: { ...DEFAULT_AI_CONTEXT_SCOPE },
  defaultTone: 'Clear, engaging, and practical',
  responseLength: 'balanced',
  showUsageBadges: true,
};

// ---------------- Stage 4: Idea Lab Centralized AI Contracts ----------------

export interface AiIdeaGenerationRequest {
  niche?: string;
  topic?: string;
  targetAudience?: string;
  platform?: ContentPlatform;
  contentFormat?: string;
  language?: ContentLanguage;
  tone?: string;
  objective?: string;
  experienceLevel?: string;
  keywords?: string;
  constraints?: string;
  count?: number;
  refinementPrompt?: string;
  previousTitles?: string[];
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiGeneratedIdeaDraft {
  title: string;
  coreConcept: string;
  targetAudience: string;
  problemOrValue: string;
  contentAngle: string;
  contentFormat: string;
  hook: string;
  suggestedOutline: string[];
  cta: string;
  tags: string[];
  nextSteps: string[];
}

export interface AiIdeaGenerationResponse {
  ideas: AiGeneratedIdeaDraft[];
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export type AiIdeaDevelopAction =
  | 'expand'
  | 'improve-clarity'
  | 'alternative-angles'
  | 'generate-hooks'
  | 'create-outline'
  | 'audience-questions'
  | 'suggest-format'
  | 'suggest-cta'
  | 'repurpose-platforms';

export interface AiIdeaDevelopRequest {
  action: AiIdeaDevelopAction;
  idea: {
    title: string;
    description?: string;
    coreConcept?: string;
    topic?: string;
    targetAudience?: string;
    goal?: string;
    platform: ContentPlatform;
    contentFormat: string;
    language: ContentLanguage;
    tone?: string;
    hook?: string;
    suggestedOutline?: string[];
    cta?: string;
    notes?: string;
  };
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiIdeaDevelopResponse {
  action: AiIdeaDevelopAction;
  actionLabel: string;
  summary: string;
  primaryText: string;
  items: Array<{
    title: string;
    body: string;
    meta?: string;
  }>;
  hooks?: string[];
  outlineSteps?: string[];
  questions?: string[];
  suggestedCta?: string;
  suggestedFormat?: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiIdeaEvaluateRequest {
  idea: {
    title: string;
    description?: string;
    coreConcept?: string;
    topic?: string;
    targetAudience?: string;
    goal?: string;
    platform: ContentPlatform;
    contentFormat: string;
    language: ContentLanguage;
    hook?: string;
    suggestedOutline?: string[];
    cta?: string;
    notes?: string;
    researchSummary?: string;
  };
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiIdeaEvaluateResponse {
  criteria: Array<{
    key:
      | 'audienceRelevance'
      | 'originality'
      | 'clarity'
      | 'feasibility'
      | 'creatorFit'
      | 'potentialValue';
    label: string;
    score: number;
    rationale: string;
  }>;
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  risks: string[];
  improvementSuggestions: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 5: Content Planner & Smart Scheduling AI Contracts ----------------

export interface AiSmartScheduleRequest {
  niche: string;
  targetAudience: string;
  platforms: string[];
  postsPerWeek: number;
  weeksCount?: number;
  startDate: string; // YYYY-MM-DD
  timezone: string;
  goals: string;
  preferredDays?: string[];
  preferredTimeRange?: string;
  formats?: string[];
  campaignName?: string;
  campaignPriority?: string;
  creatorAvailability?: string;
  language?: ContentLanguage;
  existingScheduledItems?: Array<{
    title: string;
    platform: string;
    plannedDate: string;
    plannedTime: string;
    status: string;
  }>;
  availableIdeas?: Array<{
    id: string;
    title: string;
    platform: string;
    topic: string;
    hook?: string;
  }>;
  availableProjects?: Array<{
    id: string;
    title: string;
    platform: string;
    workflowStage: string;
    status: string;
    hasScript: boolean;
  }>;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiScheduledSuggestion {
  title: string;
  description: string;
  platform: string;
  contentFormat: string;
  plannedDate: string; // YYYY-MM-DD
  plannedTime: string; // HH:mm
  objective: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  estimatedMinutes: number;
  rationale: string;
  cta?: string;
  tags?: string[];
  checklist?: string[];
  repurposedFrom?: string;
  sourceIdeaTitle?: string;
  sourceProjectTitle?: string;
}

export interface AiSmartScheduleResponse {
  summary: string;
  strategyNotes: string[];
  gapFindings: string[];
  repurposingOpportunities: string[];
  workloadAssessment: string;
  suggestions: AiScheduledSuggestion[];
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiBestTimeRequest {
  platforms: string[];
  timezone: string;
  niche?: string;
  targetAudience?: string;
  goals?: string;
  contentFormat?: string;
  language?: ContentLanguage;
  model?: AiModelId;
}

export interface AiBestTimeWindow {
  platform: string;
  recommendedDays: string[];
  primaryTimeRange: string;
  suggestedTime24h: string; // HH:mm
  secondaryTimeRange?: string;
  rationale: string;
  cadenceTip: string;
}

export interface AiBestTimeResponse {
  summary: string;
  timezone: string;
  dataSource: 'ai-general-guidance';
  disclaimer: string;
  recommendations: AiBestTimeWindow[];
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export type AiPlannerActionId =
  | 'generate-brief'
  | 'generate-caption'
  | 'platform-captions'
  | 'suggest-hashtags'
  | 'generate-cta'
  | 'improve-title'
  | 'generate-checklist'
  | 'suggest-production-tasks'
  | 'repurpose-platform'
  | 'alternative-dates'
  | 'improve-schedule'
  | 'generate-outline'
  | 'missing-prep-tasks';

export interface AiPlannerActionRequest {
  action: AiPlannerActionId;
  item: {
    title: string;
    description?: string;
    objective?: string;
    platform: string;
    contentFormat: string;
    category?: string;
    targetAudience?: string;
    plannedDate: string;
    plannedTime: string;
    timezone?: string;
    status: string;
    priority?: string;
    cta?: string;
    tags?: string[];
    notes?: string;
    checklist?: Array<{ text: string; completed: boolean }>;
    campaignName?: string;
  };
  targetRepurposePlatform?: string;
  existingScheduleSummary?: string;
  language?: ContentLanguage;
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiPlannerActionResponse {
  action: AiPlannerActionId;
  actionLabel: string;
  summary: string;
  primaryText: string;
  items: Array<{
    title: string;
    body: string;
    meta?: string;
  }>;
  suggestedTitle?: string;
  suggestedCta?: string;
  hashtags?: string[];
  checklistItems?: string[];
  suggestedDates?: Array<{
    date: string;
    time: string;
    reason: string;
  }>;
  repurposedDraft?: {
    platform: string;
    contentFormat: string;
    title: string;
    description: string;
    caption: string;
  };
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 6: Script Studio Centralized AI Contracts ----------------

export interface AiScriptGenerateRequest {
  topic: string;
  ideaTitle?: string;
  ideaHook?: string;
  ideaOutline?: string[];
  platform: ContentPlatform;
  scriptFormat: string;
  targetAudience?: string;
  language?: ContentLanguage;
  tone?: string;
  targetDurationSec?: number;
  objective?: string;
  style?: string;
  ctaType?: string;
  keywords?: string;
  requiredPoints?: string;
  forbiddenTopics?: string;
  referenceMaterial?: string;
  includeScenes?: boolean;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiGeneratedScriptSection {
  type: string;
  title: string;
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
}

export interface AiGeneratedScriptScene {
  title: string;
  description?: string;
  narration: string;
  dialogue?: string;
  visualDescription: string;
  cameraInstructions?: string;
  shotType?: string;
  captionText: string;
  audioNotes?: string;
  transition?: string;
  durationSec: number;
  notes?: string;
}

export interface AiScriptGenerateResponse {
  title: string;
  description: string;
  hook: string;
  cta: string;
  productionNotes: string;
  estimatedDurationSec: number;
  tags: string[];
  sections: AiGeneratedScriptSection[];
  scenes: AiGeneratedScriptScene[];
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export type AiHookLabMode =
  | 'generate'
  | 'variations'
  | 'rewrite'
  | 'change-tone'
  | 'shorten'
  | 'expand'
  | 'adapt-platform';

export interface AiHookLabRequest {
  mode: AiHookLabMode;
  topic: string;
  existingHook?: string;
  styles: string[];
  platform: ContentPlatform;
  targetPlatform?: ContentPlatform;
  targetAudience?: string;
  tone?: string;
  language?: ContentLanguage;
  count?: number;
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiHookCandidate {
  text: string;
  style: string;
  rationale: string;
  deliveryTip?: string;
  estimatedSec?: number;
}

export interface AiHookLabResponse {
  hooks: AiHookCandidate[];
  summary: string;
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export type AiScriptRefineActionId =
  | 'improve-clarity'
  | 'improve-structure'
  | 'rewrite-section'
  | 'simplify-language'
  | 'expand-section'
  | 'shorten-section'
  | 'change-tone'
  | 'improve-storytelling'
  | 'improve-transitions'
  | 'add-examples'
  | 'improve-opening'
  | 'improve-ending'
  | 'alternative-versions'
  | 'natural-narration'
  | 'adapt-platform'
  | 'adapt-audience'
  | 'remove-repetition'
  | 'generate-cta'
  | 'convert-to-scene-directions'
  | 'convert-notes-to-script'
  | 'convert-outline-to-script';

export interface AiScriptRefineRequest {
  action: AiScriptRefineActionId;
  scriptTitle: string;
  platform: ContentPlatform;
  scriptFormat?: string;
  language?: ContentLanguage;
  targetTone?: string;
  targetPlatform?: ContentPlatform;
  targetAudience?: string;
  sectionTitle?: string;
  sectionType?: string;
  targetText: string;
  fullScriptContext?: string;
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiScriptRefineResponse {
  action: AiScriptRefineActionId;
  actionLabel: string;
  summary: string;
  refinedText: string;
  changesExplanation: string[];
  alternatives?: Array<{
    label: string;
    text: string;
  }>;
  generatedSections?: AiGeneratedScriptSection[];
  generatedScenes?: AiGeneratedScriptScene[];
  suggestedCta?: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiScriptAnalyzeRequest {
  scriptTitle: string;
  scriptFormat: string;
  platform: ContentPlatform;
  targetAudience?: string;
  objective?: string;
  tone?: string;
  language?: ContentLanguage;
  targetDurationSec?: number;
  sections: Array<{
    title: string;
    type: string;
    content: string;
    onScreenText?: string;
    visualDirections?: string;
  }>;
  scenesCount?: number;
  totalSceneDurationSec?: number;
  cta?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiScriptAnalyzeResponse {
  overallScore: number;
  summary: string;
  criteria: Array<{
    key:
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
    label: string;
    score: number;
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
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 7: Video Studio Centralized AI Contracts ----------------

export interface AiVideoPlanRequest {
  concept: string;
  topic?: string;
  scriptText?: string;
  targetAudience?: string;
  platform: ContentPlatform;
  videoFormat: string;
  targetDurationSec?: number;
  visualStyle?: string;
  editingStyle?: string;
  language?: ContentLanguage;
  tone?: string;
  availableMedia?: string[];
  productionConstraints?: string;
  budgetConstraints?: string;
  creativeReferences?: string;
  additionalRequirements?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVideoPlanSceneSuggestion {
  title: string;
  description: string;
  narration: string;
  dialogue?: string;
  visualDescription: string;
  shotType?: string;
  cameraAngle?: string;
  cameraMovement?: string;
  lightingNotes?: string;
  onScreenText: string;
  audioNotes?: string;
  soundEffects?: string;
  musicCues?: string;
  transition?: string;
  durationSec: number;
  editingNotes?: string;
}

export interface AiVideoPlanResponse {
  conceptSummary: string;
  productionOverview: string;
  suggestedVisualApproach: string;
  scenes: AiVideoPlanSceneSuggestion[];
  editingNotes: string;
  productionChecklist: Array<{
    title: string;
    category: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
  }>;
  requiredAssets: Array<{
    label: string;
    category: 'image' | 'video' | 'audio';
    notes?: string;
  }>;
  potentialChallenges: string[];
  estimatedTotalDurationSec: number;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiVideoScenesFromScriptRequest {
  scriptTitle: string;
  scriptSections: Array<{
    id?: string;
    title: string;
    type: string;
    content: string;
    visualDirections?: string;
    onScreenText?: string;
  }>;
  platform: ContentPlatform;
  videoFormat: string;
  aspectRatio?: string;
  visualStyle?: string;
  language?: ContentLanguage;
  alternativeStyle?: boolean;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVideoScenesFromScriptResponse {
  summary: string;
  scenes: Array<AiVideoPlanSceneSuggestion & { sectionId?: string }>;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export type AiVideoSceneActionId =
  | 'improve-visuals'
  | 'add-broll'
  | 'camera-directions'
  | 'tighten-pacing'
  | 'rewrite-narration'
  | 'caption-punchup';

export interface AiVideoSceneActionRequest {
  action: AiVideoSceneActionId;
  projectTitle: string;
  platform: ContentPlatform;
  visualStyle?: string;
  language?: ContentLanguage;
  scene: {
    title: string;
    description?: string;
    narration: string;
    visualDescription: string;
    cameraInstructions?: string;
    cameraAngle?: string;
    cameraMovement?: string;
    lightingNotes?: string;
    captionText: string;
    audioNotes?: string;
    transition?: string;
    durationSec: number;
  };
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVideoSceneActionResponse {
  action: AiVideoSceneActionId;
  summary: string;
  updatedScene: Partial<AiVideoPlanSceneSuggestion>;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiVideoShotListRequest {
  projectTitle: string;
  platform: ContentPlatform;
  videoFormat: string;
  visualStyle?: string;
  productionMethod?: string;
  language?: ContentLanguage;
  scenes: Array<{
    id: string;
    order: number;
    title: string;
    visualDescription: string;
    narration: string;
    durationSec: number;
  }>;
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVideoShotListResponse {
  summary: string;
  safetyNote: string;
  shots: Array<{
    sceneId?: string;
    description: string;
    shotType: string;
    cameraAngle: string;
    cameraMovement: string;
    framing: string;
    subject: string;
    environment: string;
    lighting: string;
    visualReferences: string;
    durationSec: number;
    requiredMedia: string;
    productionNotes: string;
  }>;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiVisualPromptRequest {
  promptKind: 'image' | 'video';
  projectTitle: string;
  visualStyle?: string;
  aspectRatio?: string;
  language?: ContentLanguage;
  scene: {
    id?: string;
    title: string;
    description?: string;
    visualDescription: string;
    narration?: string;
    lightingNotes?: string;
    cameraAngle?: string;
    cameraMovement?: string;
  };
  variationInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVisualPromptResponse {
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
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export type AiVoiceoverActionId =
  | 'generate'
  | 'improve'
  | 'shorten'
  | 'expand'
  | 'adapt-platform'
  | 'segment';

export interface AiVoiceoverRequest {
  action: AiVoiceoverActionId;
  projectTitle: string;
  platform: ContentPlatform;
  targetPlatform?: ContentPlatform;
  tone?: string;
  language?: ContentLanguage;
  narrationText: string;
  sceneTitles?: string[];
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVoiceoverResponse {
  action: AiVoiceoverActionId;
  summary: string;
  refinedNarration: string;
  segments: Array<{
    speakerLabel: string;
    narrationText: string;
    estimatedSec: number;
    audioNotes: string;
    musicNotes: string;
    sfxNotes: string;
  }>;
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiVideoChecklistRequest {
  projectTitle: string;
  videoFormat: string;
  platform: ContentPlatform;
  productionMethod?: string;
  language?: ContentLanguage;
  sceneCount: number;
  hasScript: boolean;
  hasMediaCount: number;
  productionConstraints?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVideoChecklistResponse {
  summary: string;
  tasks: Array<{
    title: string;
    category: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    notes?: string;
  }>;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiVideoQualityReviewRequest {
  projectTitle: string;
  videoFormat: string;
  platform: ContentPlatform;
  aspectRatio: string;
  resolutionPreference: string;
  targetDurationSec: number;
  language?: ContentLanguage;
  scenes: Array<{
    id: string;
    order: number;
    title: string;
    narration: string;
    visualDescription: string;
    captionText: string;
    transition?: string;
    durationSec: number;
    hasMedia: boolean;
  }>;
  shotsCount: number;
  incompleteTaskCount: number;
  totalTaskCount: number;
  missingMediaCount: number;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiVideoQualityReviewResponse {
  overallReadinessScore: number;
  summary: string;
  issues: Array<{
    severity: 'critical' | 'warning' | 'info';
    category: string;
    title: string;
    detail: string;
    sceneId?: string;
    recommendation: string;
  }>;
  productionDependencies: string[];
  recommendations: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 8: Design Studio Centralized AI Contracts ----------------

export type AiDesignActionId =
  | 'suggest-layout'
  | 'improve-hierarchy'
  | 'suggest-colors'
  | 'improve-text'
  | 'headline-alternatives'
  | 'suggest-typography'
  | 'adapt-platform'
  | 'alternative-compositions'
  | 'review-consistency';

export interface AiDesignPaletteSuggestion {
  name: string;
  backgroundHex: string;
  surfaceHex: string;
  primaryTextHex: string;
  secondaryTextHex: string;
  accentHex: string;
  rationale: string;
}

export interface AiDesignTypographySuggestion {
  headingFont: string;
  bodyFont: string;
  accentFont?: string;
  headingWeight: number;
  scaleNotes: string;
  rationale: string;
}

export interface AiDesignCanvasSummary {
  title: string;
  category: string;
  platform: string;
  width: number;
  height: number;
  language: ContentLanguage;
  backgroundKind: string;
  backgroundColor: string;
  textElements: Array<{
    id: string;
    name: string;
    text: string;
    fontFamily: string;
    fontSize: number;
    color: string;
  }>;
  elementCount: number;
}

export interface AiDesignConceptRequest {
  brief: string;
  designCategory: string;
  platform: ContentPlatform;
  width: number;
  height: number;
  targetAudience?: string;
  tone?: string;
  language?: ContentLanguage;
  brandColors?: string[];
  brandFonts?: string[];
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiDesignConceptResponse {
  conceptTitle: string;
  visualDirection: string;
  backgroundConcept: string;
  compositionNotes: string;
  headlineOptions: string[];
  subheadline: string;
  ctaLabel: string;
  palette: AiDesignPaletteSuggestion;
  typography: AiDesignTypographySuggestion;
  layoutZones: Array<{
    zone: string;
    placement: string;
    purpose: string;
  }>;
  improvementTips: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiDesignActionRequest {
  action: AiDesignActionId;
  canvas: AiDesignCanvasSummary;
  targetPlatform?: ContentPlatform;
  targetWidth?: number;
  targetHeight?: number;
  brandColors?: string[];
  brandFonts?: string[];
  extraInstruction?: string;
  projectContext?: AiProjectContextPayload | null;
  model?: AiModelId;
}

export interface AiDesignActionResponse {
  action: AiDesignActionId;
  actionLabel: string;
  summary: string;
  recommendations: Array<{
    title: string;
    detail: string;
    impact: 'high' | 'medium' | 'low';
  }>;
  suggestedPalette?: AiDesignPaletteSuggestion;
  suggestedTypography?: AiDesignTypographySuggestion;
  headlineAlternatives?: string[];
  improvedTexts?: Array<{
    elementId?: string;
    label: string;
    suggestedText: string;
  }>;
  platformAdaptationNotes?: {
    targetPlatform: string;
    recommendedWidth: number;
    recommendedHeight: number;
    layoutAdjustments: string[];
  };
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 9: Media Library AI Assistant Contracts ----------------

export interface AiMediaAssetSummary {
  id: string;
  name: string;
  originalFileName?: string;
  category: 'image' | 'video' | 'audio' | 'document' | 'other';
  mimeType?: string;
  formatLabel: string;
  sizeLabel: string;
  durationOrDimensions?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  description?: string;
  notes?: string;
  tags?: string[];
  folderName?: string;
  textExcerpt?: string;
}

export interface AiMediaAnalyzeAssetRequest {
  asset: AiMediaAssetSummary;
  projects?: Array<{
    id: string;
    title: string;
    primaryPlatform: string;
    description?: string;
  }>;
  folders?: Array<{ id: string; name: string }>;
  collections?: Array<{ id: string; name: string }>;
  /** Optional safe raster image inlineData when user explicitly submits a locally available image */
  imageInlineData?: {
    mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';
    base64Data: string;
  };
  language?: ContentLanguage;
  model?: AiModelId;
}

export interface AiMediaAnalyzeAssetResponse {
  analysisMode: 'multimodal-image' | 'metadata-only';
  disclaimer: string;
  suggestedDescription: string;
  suggestedTags: string[];
  suggestedKeywords: string[];
  suggestedCategory: 'image' | 'video' | 'audio' | 'document' | 'other';
  suggestedFolderName: string;
  suggestedProjectId: string | null;
  suggestedProjectReason: string;
  confidenceNote: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiMediaProductionMatchRequest {
  assets: AiMediaAssetSummary[];
  projectContext: {
    id: string;
    title: string;
    primaryPlatform: string;
    description?: string;
    contentFormat?: string;
  };
  scenes: Array<{
    id: string;
    order: number;
    title: string;
    visualDescription: string;
    narration?: string;
    assignedAssetId?: string;
  }>;
  language?: ContentLanguage;
  model?: AiModelId;
}

export interface AiMediaProductionMatchResponse {
  summary: string;
  missingAssets: Array<{
    label: string;
    category: 'image' | 'video' | 'audio' | 'document' | 'other';
    reason: string;
    targetSceneTitle?: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  sceneMatches: Array<{
    sceneId: string;
    sceneTitle: string;
    recommendedAssetId: string;
    recommendedAssetName: string;
    rationale: string;
  }>;
  organizationTips: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 10: Review Center & Caption Studio AI Contracts ----------------

export type ReviewAiFocusArea =
  | 'full-report'
  | 'title'
  | 'hook'
  | 'structure'
  | 'clarity'
  | 'grammar'
  | 'caption'
  | 'cta'
  | 'hashtags'
  | 'platform-fit';

export type CaptionAiAction =
  | 'improve-hook'
  | 'rewrite-clarity'
  | 'shorten'
  | 'expand'
  | 'strengthen-cta'
  | 'suggest-hashtags'
  | 'adapt-platform';

export interface AiReviewAnalyzeRequest {
  focusArea: ReviewAiFocusArea;
  contentTitle: string;
  projectTitle: string;
  targetPlatform: string;
  contentFormat: string;
  caption?: string;
  cta?: string;
  hashtags?: string[];
  scriptHook?: string;
  scriptExcerpt?: string;
  mediaSummary?: string[];
  checklistIncomplete?: string[];
  creatorNotes?: string;
  language?: ContentLanguage;
  model?: AiModelId;
}

export interface AiReviewAnalyzeResponse {
  summary: string;
  strengths: string[];
  suggestions: Array<{
    id: string;
    priority: 'high' | 'medium' | 'low';
    category: string;
    problem: string;
    whyItMatters: string;
    recommendedImprovement: string;
    targetField?: 'title' | 'caption' | 'cta' | 'hashtags' | 'script' | 'general';
    suggestedReplacement?: string;
  }>;
  platformFitNotes: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiReviewCaptionAssistRequest {
  action: CaptionAiAction;
  targetPlatform: string;
  contentTitle: string;
  caption: string;
  cta?: string;
  hashtags?: string[];
  tone?: string;
  targetAudience?: string;
  language?: ContentLanguage;
  model?: AiModelId;
}

export interface AiReviewCaptionAssistResponse {
  summary: string;
  suggestedCaption: string;
  suggestedCta: string;
  suggestedHashtags: string[];
  rationale: string;
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 11: Analytics Lab AI Performance Analyst Contracts ----------------

export type AnalyticsAiFocusArea =
  | 'comprehensive'
  | 'format-comparison'
  | 'top-performers'
  | 'growth-trends'
  | 'experiments'
  | 'content-improvements';

export interface AiAnalyticsAnalyzeRequest {
  focusArea: AnalyticsAiFocusArea;
  periodLabel: string;
  startDate: string;
  endDate: string;
  platformsFilter?: string[];
  projectTitle?: string;
  summaryStats: {
    trackedContentCount: number;
    confirmedPublishedCount: number;
    snapshotCount: number;
    totalViews: number | null;
    totalReach: number | null;
    totalImpressions: number | null;
    totalEngagement: number | null;
    engagementRatePct: number | null;
    followerDelta: number | null;
    sourcesUsed: string[];
  };
  contentRecords: Array<{
    title: string;
    platform: string;
    format: string;
    publishedAt?: string;
    recordedAt: string;
    source: string;
    views?: number;
    reach?: number;
    impressions?: number;
    engagement?: number | null;
    engagementRatePct?: number | null;
    watchTimeMinutes?: number;
    completionRatePct?: number;
  }>;
  growthRecords?: Array<{
    platform: string;
    recordedAt: string;
    followers?: number;
    source: string;
  }>;
  activeGoals?: Array<{
    title: string;
    currentValue: number | null;
    targetValue: number;
    unitLabel: string;
    status: string;
  }>;
  missingDataNotes: string[];
  creatorQuestion?: string;
  language?: ContentLanguage;
  model?: AiModelId;
}

export interface AiAnalyticsAnalyzeResponse {
  summary: string;
  periodAnalyzed: string;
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
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

// ---------------- Stage 13: Productivity, Repurposing & Cross-Platform Adaptation AI Contracts ----------------

export interface AiRepurposeRequest {
  sourceType: 'script' | 'video' | 'design' | 'media' | 'published-content' | 'project';
  sourceTitle: string;
  sourceContent: string;
  targetFormat:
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
  tone?: string;
  audience?: string;
  language?: ContentLanguage;
  additionalInstructions?: string;
  model?: AiModelId;
}

export interface AiRepurposeResponse {
  title: string;
  repurposedContent: string;
  hookSuggestions: string[];
  ctaSuggestions: string[];
  hashtags: string[];
  adaptationNotes: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiPlatformAdaptRequest {
  sourceTitle: string;
  sourceContent: string;
  platforms: Array<
    | 'Instagram'
    | 'Facebook'
    | 'TikTok'
    | 'YouTube'
    | 'YouTube Shorts'
    | 'X'
    | 'LinkedIn'
    | 'Pinterest'
    | 'Threads'
  >;
  tone?: string;
  audience?: string;
  language?: ContentLanguage;
  brandGuidelines?: string;
  model?: AiModelId;
}

export interface AiPlatformAdaptVariantOutput {
  platform:
    | 'Instagram'
    | 'Facebook'
    | 'TikTok'
    | 'YouTube'
    | 'YouTube Shorts'
    | 'X'
    | 'LinkedIn'
    | 'Pinterest'
    | 'Threads';
  headline: string;
  hook: string;
  body: string;
  cta: string;
  hashtags: string[];
  formatNote: string;
  mediaRecommendation: string;
  warnings: string[];
}

export interface AiPlatformAdaptResponse {
  variants: AiPlatformAdaptVariantOutput[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}

export interface AiProductivityAssistRequest {
  question: string;
  presetIntent?:
    | 'focus-today'
    | 'overdue-tasks'
    | 'stalled-projects'
    | 'weekly-schedule'
    | 'repurpose-candidates'
    | 'break-down-project'
    | 'review-readiness'
    | 'campaign-progress'
    | 'workflow-suggestions'
    | 'custom';
  language?: ContentLanguage;
  contextIncluded: boolean;
  contextSummary: {
    todayIso: string;
    tasksSummary: Array<{
      id: string;
      title: string;
      status: string;
      priority: string;
      category: string;
      dueDate?: string;
      projectId?: string | null;
      estimatedMinutes?: number;
    }>;
    projectsSummary: Array<{
      id: string;
      title: string;
      status: string;
      stage: string;
      platform: string;
      updatedAt: string;
    }>;
    reviewSummary: Array<{
      id: string;
      title: string;
      status: string;
      platform: string;
      plannedPublishDate?: string;
    }>;
    campaignsSummary: Array<{
      id: string;
      name: string;
      status: string;
      startDate: string;
      endDate: string;
      linkedProjectsCount: number;
    }>;
    repurposeCandidateTitles: string[];
    activeWorkflowCount: number;
    knowledgeNotesCount: number;
  };
  model?: AiModelId;
}

export interface AiProductivityAssistResponse {
  answer: string;
  priorities: Array<{
    title: string;
    reason: string;
    relatedEntityType?: 'task' | 'project' | 'review' | 'campaign' | 'general';
    relatedEntityId?: string;
    effortEstimate?: string;
  }>;
  suggestedActions: Array<{
    id: string;
    actionType: 'create-task' | 'create-planner-item' | 'review-content' | 'repurpose-content';
    title: string;
    description: string;
    priority?: 'Low' | 'Medium' | 'High' | 'Urgent';
    dueDate?: string;
    relatedProjectId?: string;
  }>;
  assumptionsAndLimits: string[];
  disclaimer: string;
  model: AiModelId;
  provider: 'Google Gemini';
  promptVersion: string;
  usage: AiTokenUsage;
  latencyMs: number;
}


