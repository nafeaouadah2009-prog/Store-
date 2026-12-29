import React, { useState, useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import {
  AccountDeletionResult,
  AccountGrowthSnapshot,
  AnalyticsAiReportRecord,
  AnalyticsExperiment,
  AnalyticsGoal,
  AnalyticsImportBatch,
  AnalyticsSavedReport,
  AspectRatioOption,
  AssistantMessage,
  BackupHistoryEntry,
  BrandKit,
  CloudHealthReport,
  ContentAnalyticsSnapshot,
  ContentFormat,
  ContentLanguage,
  ContentPlatform,
  CreatorCampaign,
  CreatorNotification,
  CreatorTask,
  CreatorTaskCategory,
  CreatorTaskPriority,
  CreatorTaskStatus,
  CustomColorPalette,
  DesignCollection,
  DesignProject,
  DesignTemplate,
  GuestCloudMergePreview,
  IdeaCollection,
  IdeaItem,
  KnowledgeFolder,
  KnowledgeNote,
  MediaAsset,
  MediaCollection,
  MediaFolder,
  PageId,
  PlannerCampaign,
  PlannerItem,
  PlannerSchedulingPreferences,
  PlatformAccountProfile,
  ProductivityTemplate,
  Project,
  ProjectStatus,
  ProjectType,
  PublishingHistoryRecord,
  RepurposedContentItem,
  ReviewChecklistTemplate,
  ReviewContentItem,
  SavedHook,
  ScriptCollection,
  ScriptTemplate,
  SettingsSectionId,
  StudioScript,
  SyncActivityEntry,
  SyncConflictResolution,
  TemplateItem,
  UserSettings,
  VideoProductionProject,
  VideoProductionTemplate,
  ViewStateMode,
  WorkflowAutomation,
  WorkflowExecutionRecord,
  WorkflowStage,
  WorkspaceBackupManifest,
} from './types/creatorflow';
import {
  INITIAL_ASSISTANT_MESSAGES,
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_TEMPLATES,
  INITIAL_USER_SETTINGS,
} from './data/demoData';
import { Sidebar } from './components/layout/Sidebar';
import type {
  InterfaceLanguage,
} from './types/creatorflow';
import { LocaleProvider } from './i18n';
import {
  WelcomeOnboardingView,
  type OnboardingResult,
} from './components/onboarding/WelcomeOnboardingView';
import { TopHeader, type QuickCreateAction } from './components/layout/TopHeader';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import {
  buildPageHistoryUrl,
  getInitialPageFromWindow,
  getLocalizedPageTitle,
  getPageFromHash,
  isValidPageId,
} from './config/navigation';
import { STAGE_TO_PAGE } from './components/ui/WorkflowProgressBar';
import { useToast } from './components/ui/ToastProvider';
import { DashboardPage } from './pages/DashboardPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { IdeaLabPage } from './pages/IdeaLabPage';
import { ContentPlannerPage } from './pages/ContentPlannerPage';
import { ScriptStudioPage } from './pages/ScriptStudioPage';
import { VideoStudioPage } from './pages/VideoStudioPage';
import { DesignStudioPage } from './pages/DesignStudioPage';
import { CalendarPage } from './pages/CalendarPage';
import { PublishCenterPage, type PublishCenterMainTab } from './pages/PublishCenterPage';
import {
  INITIAL_REVIEW_CHECKLIST_TEMPLATES,
  createReviewItemFromProject,
  deriveInitialReviewItems,
  upsertPublishingHistoryForItem,
} from './utils/reviewPublishUtils';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { MediaLibraryPage, type CloudUploadExtraMetadata } from './pages/MediaLibraryPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { SettingsPage } from './pages/SettingsPage';
import { ProductivityHubPage } from './pages/ProductivityHubPage';
import { AuthModal } from './components/auth/AuthModal';
import {
  getAppwriteConfigStatus,
  type AppwriteAuthUser,
} from './lib/appwriteClient';
import {
  HTML_FALLBACK_API_ERROR_MESSAGE,
  STANDALONE_BACKEND_UNCONFIGURED_MESSAGE,
  isHtmlFallbackResponse,
  isNativeBackendUnconfigured,
  resolveApiUrl,
} from './lib/apiUrl';
import { useNetworkStatus } from './lib/networkStatus';
import { attachCapacitorBackButtonListener } from './lib/androidBackHandler';
import {
  createTransientAccountJwt,
  disableOwnAppwriteAccount,
  isSessionExpiredError,
  restoreAuthSession,
  signOutCurrentSession,
  updateAppwriteProfileName,
} from './services/appwriteAuthService';
import {
  appwriteDatabaseService,
  extractStoredMediaMeta,
  type ExtendedMediaAsset,
  type ProductivityRecordKind,
  type StoredMediaAssetMeta,
} from './services/appwriteDatabaseService';
import { appwriteStorageService } from './services/appwriteStorageService';
import {
  deleteLocalMediaBlob,
  getLocalMediaBlob,
  saveLocalMediaBlob,
} from './services/localMediaBlobStore';
import { appwriteFunctionsService } from './services/appwriteFunctionsService';
import {
  workspaceSyncService,
  type SyncReport,
} from './services/workspaceSyncService';
import type { ProjectFormValues } from './components/projects/ProjectFormModal';
import {
  computeProjectCompletion,
  getNowIsoTimestamp,
  getTodayIsoDate,
  normalizeTags,
} from './utils/projectMetrics';
import {
  DEFAULT_AI_SETTINGS,
  type AiChatMessage,
  type AiConversation,
  type AiModelId,
  type AiProductivityAssistResponse,
  type AiProviderStatus,
  type AiToolId,
  type AiUsageRecord,
} from './types/ai';
import { fetchAiProviderStatus } from './services/aiClientService';
import { AiToolDrawer } from './components/ai/AiToolDrawer';
import type { AiToolkitTransferPayload } from './components/ai/AiToolkitPanel';
import {
  buildPlannerItemFromIdea,
  buildProjectFromIdea,
  buildScenesFromIdea,
  buildScriptPayloadFromIdea,
  INITIAL_SAMPLE_IDEA_COLLECTIONS,
  normalizeIdeaItem,
  removeCollectionSafely,
} from './utils/ideaLabUtils';
import {
  DEFAULT_SCHEDULING_PREFERENCES,
  getStoredPlannerStatus,
  INITIAL_SAMPLE_CAMPAIGNS,
  mapPlannerStatusToProjectStatus,
  normalizePlannerItem,
  removeCampaignSafely,
} from './utils/plannerUtils';
import { buildScopedProjectContext } from './services/aiContextBuilder';
import {
  buildScriptFromIdeaItem,
  deriveInitialScriptsFromProjects,
  INITIAL_SCRIPT_COLLECTIONS,
  INITIAL_SCRIPT_TEMPLATES,
  normalizeStudioScript,
  removeScriptCollectionSafely,
  removeScriptTemplateSafely,
  syncScriptToProject,
} from './utils/scriptStudioUtils';
import {
  deriveInitialVideoProjectsFromProjects,
  INITIAL_VIDEO_TEMPLATES,
  normalizeVideoProject,
  removeVideoTemplateSafely,
  syncVideoProjectToStudioProject,
} from './utils/videoStudioUtils';
import {
  deriveInitialDesignsFromProjects,
  INITIAL_BRAND_KITS,
  INITIAL_COLOR_PALETTES,
  INITIAL_DESIGN_COLLECTIONS,
  INITIAL_DESIGN_TEMPLATES,
  normalizeDesignProject,
  removeBrandKitSafely,
  removeDesignCollectionSafely,
  removeDesignTemplateSafely,
  syncDesignToStudioProject,
} from './utils/designStudioUtils';
import {
  computeFileSha256,
  createMediaId,
  INITIAL_MEDIA_COLLECTIONS,
  INITIAL_MEDIA_FOLDERS,
  removeMediaCollectionSafely,
  removeMediaFolderSafely,
} from './utils/mediaLibraryUtils';
import {
  appendHistoricalSnapshot,
  createDefaultPlatformAccounts,
  mergePlatformAccounts,
} from './utils/analyticsLabUtils';
import {
  createBackupHistoryEntry,
  normalizeUserSettings,
  resolveEffectiveTheme,
  restoreWorkspaceFromBackup,
  validateAvatarImageFile,
} from './utils/settingsDataControlUtils';
import {
  INITIAL_KNOWLEDGE_FOLDERS,
  INITIAL_PRODUCTIVITY_TEMPLATES,
  addDaysToIsoDate,
  convertNoteToIdea,
  convertNoteToPlannerItem,
  convertNoteToProject,
  convertNoteToScriptBrief,
  convertNoteToTask,
  createCreatorTask,
  createProductivityId,
  executeWorkflowsForEvent,
  generateDeterministicRecurringTasks,
  type WorkflowEventPayload,
} from './utils/productivityUtils';

const STORAGE_KEY = 'creatorflow_workspace_v2';

const PAGE_DEFAULT_AI_TOOL: Record<PageId, AiToolId> = {
  dashboard: 'idea-generation',
  projects: 'content-review',
  productivity: 'idea-generation',
  'ai-assistant': 'idea-generation',
  'idea-lab': 'idea-generation',
  planner: 'calendar-suggestions',
  'script-studio': 'script-generation',
  'video-studio': 'scene-breakdown',
  'design-studio': 'title-generation',
  calendar: 'calendar-suggestions',
  'publish-center': 'caption-generation',
  analytics: 'content-review',
  'media-library': 'storyboard-assistance',
  templates: 'outline-generation',
  settings: 'idea-generation',
};

interface PersistedWorkspace {
  projects: Project[];
  activeProjectId: string;
  ideas: IdeaItem[];
  ideaCollections?: IdeaCollection[];
  plannerItems: PlannerItem[];
  campaigns?: PlannerCampaign[];
  schedulingPreferences?: PlannerSchedulingPreferences;
  scripts?: StudioScript[];
  scriptCollections?: ScriptCollection[];
  scriptTemplates?: ScriptTemplate[];
  savedHooks?: SavedHook[];
  videoProjects?: VideoProductionProject[];
  videoTemplates?: VideoProductionTemplate[];
  designs?: DesignProject[];
  designTemplates?: DesignTemplate[];
  designCollections?: DesignCollection[];
  brandKits?: BrandKit[];
  colorPalettes?: CustomColorPalette[];
  mediaAssets: ExtendedMediaAsset[];
  mediaFolders?: MediaFolder[];
  mediaCollections?: MediaCollection[];
  reviewItems?: ReviewContentItem[];
  reviewChecklistTemplates?: ReviewChecklistTemplate[];
  publishingHistory?: PublishingHistoryRecord[];
  analyticsSnapshots?: ContentAnalyticsSnapshot[];
  platformAccounts?: PlatformAccountProfile[];
  accountGrowthSnapshots?: AccountGrowthSnapshot[];
  analyticsImportBatches?: AnalyticsImportBatch[];
  analyticsExperiments?: AnalyticsExperiment[];
  analyticsGoals?: AnalyticsGoal[];
  analyticsAiReports?: AnalyticsAiReportRecord[];
  analyticsSavedReports?: AnalyticsSavedReport[];
  assistantMessages: AssistantMessage[];
  aiConversations?: AiConversation[];
  activeConversationId?: string;
  aiUsageRecords?: AiUsageRecord[];
  syncActivity?: SyncActivityEntry[];
  backupHistory?: BackupHistoryEntry[];
  creatorTasks?: CreatorTask[];
  workflowAutomations?: WorkflowAutomation[];
  workflowExecutions?: WorkflowExecutionRecord[];
  creatorCampaigns?: CreatorCampaign[];
  knowledgeNotes?: KnowledgeNote[];
  knowledgeFolders?: KnowledgeFolder[];
  repurposedItems?: RepurposedContentItem[];
  productivityTemplates?: ProductivityTemplate[];
  creatorNotifications?: CreatorNotification[];
  settings: UserSettings;
}

function mergeBuiltInProductivityTemplates(
  saved?: ProductivityTemplate[]
): ProductivityTemplate[] {
  const savedList = Array.isArray(saved) ? saved : [];
  const byId = new Map<string, ProductivityTemplate>();
  for (const tpl of INITIAL_PRODUCTIVITY_TEMPLATES) {
    byId.set(tpl.id, tpl);
  }
  for (const tpl of savedList) {
    if (tpl && typeof tpl.id === 'string') {
      byId.set(tpl.id, tpl);
    }
  }
  return Array.from(byId.values());
}

function mergeBuiltInScriptTemplates(saved?: ScriptTemplate[]): ScriptTemplate[] {
  const savedList = Array.isArray(saved) ? saved : [];
  const byId = new Map<string, ScriptTemplate>();
  for (const tpl of INITIAL_SCRIPT_TEMPLATES) {
    byId.set(tpl.id, tpl);
  }
  for (const tpl of savedList) {
    if (tpl && typeof tpl.id === 'string') {
      byId.set(tpl.id, tpl);
    }
  }
  return Array.from(byId.values());
}

function mergeBuiltInVideoTemplates(
  saved?: VideoProductionTemplate[]
): VideoProductionTemplate[] {
  const savedList = Array.isArray(saved) ? saved : [];
  const byId = new Map<string, VideoProductionTemplate>();
  for (const tpl of INITIAL_VIDEO_TEMPLATES) {
    byId.set(tpl.id, tpl);
  }
  for (const tpl of savedList) {
    if (tpl && typeof tpl.id === 'string') {
      byId.set(tpl.id, tpl);
    }
  }
  return Array.from(byId.values());
}

function mergeBuiltInDesignTemplates(saved?: DesignTemplate[]): DesignTemplate[] {
  const savedList = Array.isArray(saved) ? saved : [];
  const byId = new Map<string, DesignTemplate>();
  for (const tpl of INITIAL_DESIGN_TEMPLATES) {
    byId.set(tpl.id, tpl);
  }
  for (const tpl of savedList) {
    if (tpl && typeof tpl.id === 'string') {
      byId.set(tpl.id, tpl);
    }
  }
  return Array.from(byId.values());
}

function buildInitialConversations(
  legacyMessages: AssistantMessage[],
  defaultProjectId: string
): { conversations: AiConversation[]; activeId: string } {
  const nowIso = new Date().toISOString();
  const initialConv: AiConversation = {
    id: 'conv-default-1',
    title: 'Studio Strategy Thread',
    projectId: defaultProjectId,
    createdAt: nowIso,
    updatedAt: nowIso,
    messages: legacyMessages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      timestamp: m.timestamp,
      stageTag: m.stageTag,
      transferableText: m.transferableText,
      transferTarget: m.transferTarget,
    })),
  };
  return { conversations: [initialConv], activeId: initialConv.id };
}

function loadInitialWorkspace(): PersistedWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>;
      if (
        Array.isArray(parsed.projects) &&
        parsed.projects.length > 0 &&
        parsed.projects[0].script &&
        Array.isArray(parsed.projects[0].scenes)
      ) {
        const resolvedActiveId = parsed.activeProjectId || parsed.projects[0].id;
        const resolvedMessages = Array.isArray(parsed.assistantMessages)
          ? parsed.assistantMessages
          : INITIAL_ASSISTANT_MESSAGES;
        const fallbackConvs = buildInitialConversations(resolvedMessages, resolvedActiveId);
        const resolvedConversations =
          Array.isArray(parsed.aiConversations) && parsed.aiConversations.length > 0
            ? parsed.aiConversations
            : fallbackConvs.conversations;
        const resolvedActiveConvId =
          parsed.activeConversationId &&
          resolvedConversations.some((c) => c.id === parsed.activeConversationId)
            ? parsed.activeConversationId
            : resolvedConversations[0].id;

        return {
          projects: parsed.projects,
          activeProjectId: resolvedActiveId,
          ideas: Array.isArray(parsed.ideas) ? parsed.ideas : INITIAL_SAMPLE_IDEAS,
          ideaCollections: Array.isArray(parsed.ideaCollections)
            ? parsed.ideaCollections
            : INITIAL_SAMPLE_IDEA_COLLECTIONS,
          plannerItems: Array.isArray(parsed.plannerItems)
            ? parsed.plannerItems
            : INITIAL_SAMPLE_PLANNER_ITEMS,
          campaigns: Array.isArray(parsed.campaigns)
            ? parsed.campaigns
            : INITIAL_SAMPLE_CAMPAIGNS,
          schedulingPreferences: parsed.schedulingPreferences
            ? {
                ...DEFAULT_SCHEDULING_PREFERENCES,
                ...parsed.schedulingPreferences,
                preferredTimeWindows: {
                  ...DEFAULT_SCHEDULING_PREFERENCES.preferredTimeWindows,
                  ...(parsed.schedulingPreferences.preferredTimeWindows || {}),
                },
              }
            : DEFAULT_SCHEDULING_PREFERENCES,
          scripts:
            Array.isArray(parsed.scripts) && parsed.scripts.length > 0
              ? parsed.scripts.map((s) => normalizeStudioScript(s))
              : deriveInitialScriptsFromProjects(parsed.projects),
          scriptCollections: Array.isArray(parsed.scriptCollections)
            ? parsed.scriptCollections
            : INITIAL_SCRIPT_COLLECTIONS,
          scriptTemplates: mergeBuiltInScriptTemplates(parsed.scriptTemplates),
          savedHooks: Array.isArray(parsed.savedHooks) ? parsed.savedHooks : [],
          videoProjects:
            Array.isArray(parsed.videoProjects) && parsed.videoProjects.length > 0
              ? parsed.videoProjects.map((vp) => normalizeVideoProject(vp))
              : deriveInitialVideoProjectsFromProjects(
                  parsed.projects,
                  Array.isArray(parsed.scripts)
                    ? parsed.scripts.map((s) => normalizeStudioScript(s))
                    : []
                ),
          videoTemplates: mergeBuiltInVideoTemplates(parsed.videoTemplates),
          designs:
            Array.isArray(parsed.designs) && parsed.designs.length > 0
              ? parsed.designs.map((d) => normalizeDesignProject(d))
              : deriveInitialDesignsFromProjects(parsed.projects),
          designTemplates: mergeBuiltInDesignTemplates(parsed.designTemplates),
          designCollections: Array.isArray(parsed.designCollections)
            ? parsed.designCollections
            : INITIAL_DESIGN_COLLECTIONS,
          brandKits:
            Array.isArray(parsed.brandKits) && parsed.brandKits.length > 0
              ? parsed.brandKits
              : INITIAL_BRAND_KITS,
          colorPalettes:
            Array.isArray(parsed.colorPalettes) && parsed.colorPalettes.length > 0
              ? parsed.colorPalettes
              : INITIAL_COLOR_PALETTES,
          mediaAssets: Array.isArray(parsed.mediaAssets)
            ? parsed.mediaAssets
            : INITIAL_SAMPLE_MEDIA_ASSETS,
          mediaFolders:
            Array.isArray(parsed.mediaFolders) && parsed.mediaFolders.length > 0
              ? parsed.mediaFolders
              : INITIAL_MEDIA_FOLDERS,
          mediaCollections:
            Array.isArray(parsed.mediaCollections) && parsed.mediaCollections.length > 0
              ? parsed.mediaCollections
              : INITIAL_MEDIA_COLLECTIONS,
          reviewItems: Array.isArray(parsed.reviewItems) ? parsed.reviewItems : undefined,
          reviewChecklistTemplates:
            Array.isArray(parsed.reviewChecklistTemplates) &&
            parsed.reviewChecklistTemplates.length > 0
              ? parsed.reviewChecklistTemplates
              : INITIAL_REVIEW_CHECKLIST_TEMPLATES,
          publishingHistory: Array.isArray(parsed.publishingHistory)
            ? parsed.publishingHistory
            : [],
          analyticsSnapshots: Array.isArray(parsed.analyticsSnapshots)
            ? parsed.analyticsSnapshots
            : [],
          platformAccounts: Array.isArray(parsed.platformAccounts)
            ? mergePlatformAccounts(parsed.platformAccounts)
            : createDefaultPlatformAccounts(),
          accountGrowthSnapshots: Array.isArray(parsed.accountGrowthSnapshots)
            ? parsed.accountGrowthSnapshots
            : [],
          analyticsImportBatches: Array.isArray(parsed.analyticsImportBatches)
            ? parsed.analyticsImportBatches
            : [],
          analyticsExperiments: Array.isArray(parsed.analyticsExperiments)
            ? parsed.analyticsExperiments
            : [],
          analyticsGoals: Array.isArray(parsed.analyticsGoals)
            ? parsed.analyticsGoals
            : [],
          analyticsAiReports: Array.isArray(parsed.analyticsAiReports)
            ? parsed.analyticsAiReports
            : [],
          analyticsSavedReports: Array.isArray(parsed.analyticsSavedReports)
            ? parsed.analyticsSavedReports
            : [],
          assistantMessages: resolvedMessages,
          aiConversations: resolvedConversations,
          activeConversationId: resolvedActiveConvId,
          aiUsageRecords: Array.isArray(parsed.aiUsageRecords)
            ? parsed.aiUsageRecords.slice(0, 200)
            : [],
          syncActivity: Array.isArray(parsed.syncActivity)
            ? parsed.syncActivity.slice(0, 30)
            : [],
          backupHistory: Array.isArray(parsed.backupHistory)
            ? parsed.backupHistory.slice(0, 30)
            : [],
          creatorTasks: Array.isArray(parsed.creatorTasks) ? parsed.creatorTasks : [],
          workflowAutomations: Array.isArray(parsed.workflowAutomations)
            ? parsed.workflowAutomations
            : [],
          workflowExecutions: Array.isArray(parsed.workflowExecutions)
            ? parsed.workflowExecutions.slice(0, 120)
            : [],
          creatorCampaigns: Array.isArray(parsed.creatorCampaigns)
            ? parsed.creatorCampaigns
            : [],
          knowledgeNotes: Array.isArray(parsed.knowledgeNotes)
            ? parsed.knowledgeNotes
            : [],
          knowledgeFolders:
            Array.isArray(parsed.knowledgeFolders) && parsed.knowledgeFolders.length > 0
              ? parsed.knowledgeFolders
              : INITIAL_KNOWLEDGE_FOLDERS,
          repurposedItems: Array.isArray(parsed.repurposedItems)
            ? parsed.repurposedItems
            : [],
          productivityTemplates: mergeBuiltInProductivityTemplates(
            parsed.productivityTemplates
          ),
          creatorNotifications: Array.isArray(parsed.creatorNotifications)
            ? parsed.creatorNotifications.slice(0, 80)
            : [],
          settings: normalizeUserSettings(parsed.settings || INITIAL_USER_SETTINGS),
        };
      }
    }
  } catch {
    // Fallback to initial sample workspace if storage is unavailable or corrupted
  }
  const initialConvs = buildInitialConversations(
    INITIAL_ASSISTANT_MESSAGES,
    INITIAL_SAMPLE_PROJECTS[0].id
  );
  const initialScripts = deriveInitialScriptsFromProjects(INITIAL_SAMPLE_PROJECTS);
  const initialVideos = deriveInitialVideoProjectsFromProjects(
    INITIAL_SAMPLE_PROJECTS,
    initialScripts
  );
  const initialDesigns = deriveInitialDesignsFromProjects(INITIAL_SAMPLE_PROJECTS);
  const initialReviewItems = deriveInitialReviewItems(INITIAL_SAMPLE_PROJECTS, {
    scripts: initialScripts,
    videoProjects: initialVideos,
    designs: initialDesigns,
    plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
    mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
  });
  let initialHistory: PublishingHistoryRecord[] = [];
  for (const ri of initialReviewItems) {
    const p = INITIAL_SAMPLE_PROJECTS.find((proj) => proj.id === ri.projectId);
    initialHistory = upsertPublishingHistoryForItem(initialHistory, ri, p?.title || ri.title);
  }
  return {
    projects: INITIAL_SAMPLE_PROJECTS,
    activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
    ideas: INITIAL_SAMPLE_IDEAS,
    ideaCollections: INITIAL_SAMPLE_IDEA_COLLECTIONS,
    plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
    campaigns: INITIAL_SAMPLE_CAMPAIGNS,
    schedulingPreferences: DEFAULT_SCHEDULING_PREFERENCES,
    scripts: initialScripts,
    scriptCollections: INITIAL_SCRIPT_COLLECTIONS,
    scriptTemplates: INITIAL_SCRIPT_TEMPLATES,
    savedHooks: [],
    videoProjects: initialVideos,
    videoTemplates: INITIAL_VIDEO_TEMPLATES,
    designs: initialDesigns,
    designTemplates: INITIAL_DESIGN_TEMPLATES,
    designCollections: INITIAL_DESIGN_COLLECTIONS,
    brandKits: INITIAL_BRAND_KITS,
    colorPalettes: INITIAL_COLOR_PALETTES,
    mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
    mediaFolders: INITIAL_MEDIA_FOLDERS,
    mediaCollections: INITIAL_MEDIA_COLLECTIONS,
    reviewItems: initialReviewItems,
    reviewChecklistTemplates: INITIAL_REVIEW_CHECKLIST_TEMPLATES,
    publishingHistory: initialHistory,
    analyticsSnapshots: [],
    platformAccounts: createDefaultPlatformAccounts(),
    accountGrowthSnapshots: [],
    analyticsImportBatches: [],
    analyticsExperiments: [],
    analyticsGoals: [],
    analyticsAiReports: [],
    analyticsSavedReports: [],
    assistantMessages: INITIAL_ASSISTANT_MESSAGES,
    aiConversations: initialConvs.conversations,
    activeConversationId: initialConvs.activeId,
    aiUsageRecords: [],
    creatorTasks: [],
    workflowAutomations: [],
    workflowExecutions: [],
    creatorCampaigns: [],
    knowledgeNotes: [],
    knowledgeFolders: INITIAL_KNOWLEDGE_FOLDERS,
    repurposedItems: [],
    productivityTemplates: INITIAL_PRODUCTIVITY_TEMPLATES,
    creatorNotifications: [],
    settings: INITIAL_USER_SETTINGS,
  };
}

export default function App() {
  const [workspace, setWorkspace] = useState<PersistedWorkspace>(loadInitialWorkspace);
  const [activePage, setActivePage] = useState<PageId>(getInitialPageFromWindow);
  const activePageRef = useRef<PageId>(activePage);
  activePageRef.current = activePage;
  const navDepthRef = useRef<number>(0);
  const [publishCenterInitialTab, setPublishCenterInitialTab] =
    useState<PublishCenterMainTab>('review-center');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openCreateProjectModal, setOpenCreateProjectModal] = useState(false);
  const [inspectProjectId, setInspectProjectId] = useState<string | null>(null);
  const [ideaLabProjectFilterId, setIdeaLabProjectFilterId] = useState<string | null>(null);
  const [openScheduleModal, setOpenScheduleModal] = useState(false);
  const [viewState, setViewState] = useState<ViewStateMode>('populated');
  const [authUser, setAuthUser] = useState<AppwriteAuthUser | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | 'recovery'>('signin');
  const [settingsInitialSection, setSettingsInitialSection] =
    useState<SettingsSectionId | undefined>(undefined);
  const [cloudHealth, setCloudHealth] = useState<CloudHealthReport | null>(null);
  const [mergePreview, setMergePreview] = useState<GuestCloudMergePreview | null>(null);
  const [lastSuccessfulSyncAt, setLastSuccessfulSyncAt] = useState<string | null>(null);
  const [lastSyncAttemptAt, setLastSyncAttemptAt] = useState<string | null>(null);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [pendingSyncOpsCount, setPendingSyncOpsCount] = useState<number>(0);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [aiProviderStatus, setAiProviderStatus] = useState<AiProviderStatus | null>(null);
  const [aiDrawerState, setAiDrawerState] = useState<{
    isOpen: boolean;
    toolId: AiToolId;
    projectId: string | null;
  }>({
    isOpen: false,
    toolId: 'idea-generation',
    projectId: null,
  });

  const {
    projects,
    activeProjectId,
    ideas,
    plannerItems,
    mediaAssets,
    assistantMessages,
    settings,
  } = workspace;
  const ideaCollections = workspace.ideaCollections ?? INITIAL_SAMPLE_IDEA_COLLECTIONS;
  const campaigns = workspace.campaigns ?? INITIAL_SAMPLE_CAMPAIGNS;
  const schedulingPreferences =
    workspace.schedulingPreferences ?? DEFAULT_SCHEDULING_PREFERENCES;
  const scripts = workspace.scripts ?? deriveInitialScriptsFromProjects(projects);
  const scriptCollections =
    workspace.scriptCollections ?? INITIAL_SCRIPT_COLLECTIONS;
  const scriptTemplates =
    workspace.scriptTemplates && workspace.scriptTemplates.length > 0
      ? workspace.scriptTemplates
      : INITIAL_SCRIPT_TEMPLATES;
  const savedHooks = workspace.savedHooks ?? [];
  const videoProjects =
    workspace.videoProjects ??
    deriveInitialVideoProjectsFromProjects(projects, scripts);
  const videoTemplates =
    workspace.videoTemplates && workspace.videoTemplates.length > 0
      ? workspace.videoTemplates
      : INITIAL_VIDEO_TEMPLATES;
  const designs =
    workspace.designs ?? deriveInitialDesignsFromProjects(projects);
  const designTemplates =
    workspace.designTemplates && workspace.designTemplates.length > 0
      ? workspace.designTemplates
      : INITIAL_DESIGN_TEMPLATES;
  const designCollections =
    workspace.designCollections ?? INITIAL_DESIGN_COLLECTIONS;
  const brandKits =
    workspace.brandKits && workspace.brandKits.length > 0
      ? workspace.brandKits
      : INITIAL_BRAND_KITS;
  const colorPalettes =
    workspace.colorPalettes && workspace.colorPalettes.length > 0
      ? workspace.colorPalettes
      : INITIAL_COLOR_PALETTES;
  const mediaFolders = workspace.mediaFolders ?? INITIAL_MEDIA_FOLDERS;
  const mediaCollections = workspace.mediaCollections ?? INITIAL_MEDIA_COLLECTIONS;
  const reviewItems =
    workspace.reviewItems ??
    deriveInitialReviewItems(projects, {
      scripts,
      videoProjects,
      designs,
      plannerItems,
      mediaAssets,
    });
  const reviewChecklistTemplates =
    workspace.reviewChecklistTemplates && workspace.reviewChecklistTemplates.length > 0
      ? workspace.reviewChecklistTemplates
      : INITIAL_REVIEW_CHECKLIST_TEMPLATES;
  const publishingHistory = workspace.publishingHistory ?? [];
  const analyticsSnapshots = workspace.analyticsSnapshots ?? [];
  const platformAccounts = workspace.platformAccounts
    ? mergePlatformAccounts(workspace.platformAccounts)
    : createDefaultPlatformAccounts();
  const accountGrowthSnapshots = workspace.accountGrowthSnapshots ?? [];
  const analyticsImportBatches = workspace.analyticsImportBatches ?? [];
  const analyticsExperiments = workspace.analyticsExperiments ?? [];
  const analyticsGoals = workspace.analyticsGoals ?? [];
  const analyticsAiReports = workspace.analyticsAiReports ?? [];
  const analyticsSavedReports = workspace.analyticsSavedReports ?? [];
  const creatorTasks = workspace.creatorTasks ?? [];
  const workflowAutomations = workspace.workflowAutomations ?? [];
  const workflowExecutions = workspace.workflowExecutions ?? [];
  const creatorCampaigns = workspace.creatorCampaigns ?? [];
  const knowledgeNotes = workspace.knowledgeNotes ?? [];
  const knowledgeFolders =
    workspace.knowledgeFolders && workspace.knowledgeFolders.length > 0
      ? workspace.knowledgeFolders
      : INITIAL_KNOWLEDGE_FOLDERS;
  const repurposedItems = workspace.repurposedItems ?? [];
  const productivityTemplates =
    workspace.productivityTemplates && workspace.productivityTemplates.length > 0
      ? workspace.productivityTemplates
      : INITIAL_PRODUCTIVITY_TEMPLATES;
  const creatorNotifications = workspace.creatorNotifications ?? [];

  const aiSettings = settings.ai || DEFAULT_AI_SETTINGS;
  const aiConversations =
    workspace.aiConversations && workspace.aiConversations.length > 0
      ? workspace.aiConversations
      : buildInitialConversations(assistantMessages, activeProjectId).conversations;
  const activeConversationId =
    workspace.activeConversationId &&
    aiConversations.some((c) => c.id === workspace.activeConversationId)
      ? workspace.activeConversationId
      : aiConversations[0].id;
  const aiUsageRecords = workspace.aiUsageRecords || [];

  const activeProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || INITIAL_SAMPLE_PROJECTS[0];

  const isRtl = settings.localization.language === 'ar-SA';
  const effectiveTheme = resolveEffectiveTheme(
    settings.appearance.theme,
    systemPrefersDark
  );
  const syncActivity = workspace.syncActivity ?? [];
  const backupHistory = workspace.backupHistory ?? [];
  const toast = useToast();

  const appendSyncActivity = (
    action: SyncActivityEntry['action'],
    status: SyncActivityEntry['status'],
    summary: string
  ) => {
    const entry: SyncActivityEntry = {
      id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: getNowIsoTimestamp(),
      action,
      status,
      summary,
    };
    setWorkspace((prev) => ({
      ...prev,
      syncActivity: [entry, ...(prev.syncActivity || [])].slice(0, 30),
    }));
  };

  const { online: isOnline } = useNetworkStatus();

  const refreshAiProviderStatus = () => {
    fetchAiProviderStatus()
      .then((status) => setAiProviderStatus(status))
      .catch(() => {
        setAiProviderStatus(null);
      });
  };

  useEffect(() => {
    refreshAiProviderStatus();
  }, [isOnline]);

  // Track OS color scheme for 'system' theme preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    const legacyMq = mq as MediaQueryList & {
      addListener?: (cb: (e: MediaQueryListEvent) => void) => void;
      removeListener?: (cb: (e: MediaQueryListEvent) => void) => void;
    };
    legacyMq.addListener?.(handler);
    return () => legacyMq.removeListener?.(handler);
  }, []);

  // Sync root <html> dark/light classes, dir, and lang for Tailwind dark: utilities, portals, and RTL
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', effectiveTheme === 'dark');
    document.documentElement.classList.toggle('cf-theme-light', effectiveTheme === 'light');
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = isRtl ? 'ar' : 'en';
  }, [effectiveTheme, isRtl]);

  // Browser back/forward navigation synchronization (preserves query parameters like ?auth_action=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Seed current history state so back navigation always resolves cleanly
    const initialPage = getInitialPageFromWindow();
    const initialDepth =
      window.history.state && typeof window.history.state.cfDepth === 'number'
        ? Math.max(0, window.history.state.cfDepth)
        : 0;
    navDepthRef.current = initialDepth;
    try {
      window.history.replaceState(
        { ...(window.history.state || {}), page: initialPage, cfDepth: initialDepth },
        '',
        buildPageHistoryUrl(initialPage)
      );
    } catch {
      // Ignore history API restrictions in sandboxed frames
    }

    const syncFromBrowserLocation = (event?: PopStateEvent) => {
      const statePage =
        event?.state && typeof event.state.page === 'string'
          ? event.state.page
          : window.history.state && typeof window.history.state.page === 'string'
          ? window.history.state.page
          : null;
      const resolvedPage = isValidPageId(statePage)
        ? statePage
        : getPageFromHash(window.location.hash) || 'dashboard';
      const nextDepth =
        event?.state && typeof event.state.cfDepth === 'number'
          ? Math.max(0, event.state.cfDepth)
          : window.history.state && typeof window.history.state.cfDepth === 'number'
          ? Math.max(0, window.history.state.cfDepth)
          : Math.max(0, navDepthRef.current - 1);
      navDepthRef.current = nextDepth;
      setActivePage(resolvedPage);
      setMobileMenuOpen(false);
      setViewState('populated');
    };

    const handleHashChange = () => syncFromBrowserLocation();

    window.addEventListener('popstate', syncFromBrowserLocation);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', syncFromBrowserLocation);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  // Single native Capacitor hardware back button listener (survives re-renders cleanly via refs)
  useEffect(() => {
    return attachCapacitorBackButtonListener(() => ({
      canNavigateBack: navDepthRef.current > 0,
      isAtRootScreen:
        activePageRef.current === 'dashboard' && navDepthRef.current === 0,
      navigateBack: () => {
        if (typeof window !== 'undefined') {
          window.history.back();
        }
      },
      navigateToRoot: () => {
        navDepthRef.current = 0;
        if (typeof window !== 'undefined') {
          try {
            window.history.replaceState(
              { ...(window.history.state || {}), page: 'dashboard', cfDepth: 0 },
              '',
              buildPageHistoryUrl('dashboard')
            );
          } catch {
            // Ignore history API restrictions
          }
        }
        setActivePage('dashboard');
        setMobileMenuOpen(false);
        setViewState('populated');
      },
      exitApp: () => CapacitorApp.exitApp(),
    }));
  }, []);

  // Auto-open AuthModal if landing from an Appwrite email verification or password recovery link
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('auth_action');
    if (
      (action === 'recovery' || action === 'verify') &&
      params.get('userId') &&
      params.get('secret')
    ) {
      setIsAuthModalOpen(true);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota warnings
    }
  }, [workspace]);

  // Appwrite Auth session restoration on app load (never clears creatorflow_workspace_v2)
  useEffect(() => {
    let isMounted = true;
    restoreAuthSession()
      .then((user) => {
        if (isMounted) {
          setAuthUser(user);
        }
      })
      .catch(() => {
        // Guest Mode remains active when unauthenticated or offline
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefreshSession = async () => {
    const user = await restoreAuthSession();
    setAuthUser(user);
  };

  const handleSignOut = async () => {
    await signOutCurrentSession();
    setAuthUser(null);
    setMergePreview(null);
  };

  const handleUpdateAppwriteName = async (newName: string) => {
    const updatedUser = await updateAppwriteProfileName(newName);
    setAuthUser(updatedUser);
  };

  const handleUploadAvatarFile = async (
    file: File
  ): Promise<{ assetId?: string; storageFileId?: string; previewUrl: string }> => {
    const validation = validateAvatarImageFile(file);
    if (!validation.ok) {
      throw new Error(validation.error || 'Invalid avatar image file.');
    }
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      const uploaded = await appwriteStorageService.uploadAssetFile({
        file,
        assetPurpose: 'media',
        tags: ['profile-avatar'],
        description: 'Creator profile avatar image',
      });
      const previewUrl =
        (uploaded.storageFileId
          ? await appwriteStorageService.getOwnedFileViewUrl(uploaded.storageFileId)
          : null) || '';
      setWorkspace((prev) => ({
        ...prev,
        mediaAssets: [uploaded, ...prev.mediaAssets],
      }));
      return {
        assetId: uploaded.id,
        storageFileId: uploaded.storageFileId,
        previewUrl,
      };
    }
    // Guest Mode local raster Data URL (validated PNG/JPEG/WebP <= 5 MB)
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Could not read avatar file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read avatar file.'));
      reader.readAsDataURL(file);
    });
    return { previewUrl: dataUrl };
  };

  const handleCheckCloudHealth = async (): Promise<CloudHealthReport> => {
    const sampleFileId = mediaAssets.find((a) => a.storageFileId)?.storageFileId;
    const report = await appwriteDatabaseService.checkCloudHealth({
      storageProbe: () => appwriteStorageService.probeBucketAccess(sampleFileId),
    });
    setCloudHealth(report);
    const hasError =
      report.auth.status === 'error' ||
      report.database.status === 'error' ||
      report.storage.status === 'error';
    const allConnected =
      report.auth.status === 'connected' &&
      report.database.status === 'connected' &&
      report.storage.status === 'connected';
    appendSyncActivity(
      'health-check',
      allConnected ? 'success' : hasError ? 'error' : 'partial',
      `Health check (${report.mode}): Auth=${report.auth.status}, DB=${report.database.status}, Storage=${report.storage.status}`
    );
    return report;
  };

  const handleSyncWorkspaceToCloud = async (): Promise<SyncReport | null> => {
    if (!authUser) return null;
    setLastSyncAttemptAt(getNowIsoTimestamp());
    setLastSyncError(null);
    try {
      const report = await workspaceSyncService.syncGuestWorkspaceToCloud(authUser, workspace);
      setLastSuccessfulSyncAt(getNowIsoTimestamp());
      setPendingSyncOpsCount(0);
      appendSyncActivity(
        'push-to-cloud',
        'success',
        `Pushed ${report.projectsSynced} projects, ${report.ideasSynced} ideas, ${report.plannerItemsSynced} planner items, ${report.analyticsRecordsSynced ?? 0} analytics records, ${report.productivityRecordsSynced ?? 0} productivity records.`
      );
      return report;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Cloud synchronization failed.';
      setLastSyncError(msg);
      if (isSessionExpiredError(err)) {
        setAuthUser(null);
      }
      appendSyncActivity('push-to-cloud', 'error', msg);
      throw err;
    }
  };

  const handleLoadCloudWorkspace = async (): Promise<boolean> => {
    if (!authUser) return false;
    setLastSyncAttemptAt(getNowIsoTimestamp());
    setLastSyncError(null);
    try {
      const mergeResult = await workspaceSyncService.loadAndMergeCloudWorkspaceForUser(
        authUser,
        workspace
      );
      if (!mergeResult) return false;
      setWorkspace((prev) => ({
        ...prev,
        ...mergeResult.merged,
        settings: normalizeUserSettings(mergeResult.merged.settings),
      }));
      setLastSuccessfulSyncAt(getNowIsoTimestamp());
      setPendingSyncOpsCount(0);
      appendSyncActivity(
        'pull-from-cloud',
        'success',
        `Loaded and merged cloud workspace (${mergeResult.cloudProjectCount} cloud project(s), ${mergeResult.preservedGuestProjects} local-only preserved).`
      );
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to load cloud workspace.';
      setLastSyncError(msg);
      if (isSessionExpiredError(err)) {
        setAuthUser(null);
      }
      appendSyncActivity('pull-from-cloud', 'error', msg);
      throw err;
    }
  };

  const handlePreviewCloudMerge = async (): Promise<GuestCloudMergePreview | null> => {
    if (!authUser) return null;
    try {
      const res = await workspaceSyncService.previewCloudMergeForUser(authUser, workspace);
      setMergePreview(res.preview);
      appendSyncActivity(
        'merge-preview',
        res.preview.conflicts.length > 0 ? 'partial' : 'success',
        `Merge preview: ${res.preview.newFromLocal} local-only, ${res.preview.newFromCloud} cloud-only, ${res.preview.conflicts.length} conflict(s).`
      );
      return res.preview;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not inspect cloud merge preview.';
      setLastSyncError(msg);
      if (isSessionExpiredError(err)) {
        setAuthUser(null);
      }
      appendSyncActivity('merge-preview', 'error', msg);
      throw err;
    }
  };

  const handleApplyMergeWithResolutions = async (
    resolutions: Record<string, SyncConflictResolution>
  ): Promise<void> => {
    if (!authUser) return;
    setLastSyncAttemptAt(getNowIsoTimestamp());
    setLastSyncError(null);
    try {
      const result = await workspaceSyncService.resolveAndApplyCloudMergeForUser(
        authUser,
        workspace,
        resolutions
      );
      if (!result) return;
      setWorkspace((prev) => ({
        ...prev,
        ...result.merged,
        settings: normalizeUserSettings(result.merged.settings),
      }));
      setMergePreview(null);
      setLastSuccessfulSyncAt(getNowIsoTimestamp());
      setPendingSyncOpsCount(0);
      appendSyncActivity(
        'conflict-resolve',
        'success',
        `Applied conflict resolutions across ${Object.keys(resolutions).length} item(s).`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to apply conflict resolutions.';
      setLastSyncError(msg);
      appendSyncActivity('conflict-resolve', 'error', msg);
      throw err;
    }
  };

  const handleUpdateSettings = (updatedSettings: UserSettings) => {
    const normalized = normalizeUserSettings(updatedSettings);
    setWorkspace((prev) => ({
      ...prev,
      settings: normalized,
    }));
    const shouldAutoSync = normalized.privacy?.autoSyncWhenAuthenticated !== false;
    if (authUser && getAppwriteConfigStatus().isConfigured && shouldAutoSync) {
      appwriteDatabaseService.upsertUserSettings(normalized).catch(() => {
        setPendingSyncOpsCount((n) => n + 1);
      });
    } else if (authUser) {
      setPendingSyncOpsCount((n) => n + 1);
    }
  };

  const handleRecordBackupHistory = (entry: {
    action: BackupHistoryEntry['action'];
    fileName: string;
    summary: string;
    recordCount: number;
  }) => {
    const record = createBackupHistoryEntry(
      entry.action,
      entry.fileName,
      entry.summary,
      entry.recordCount
    );
    setWorkspace((prev) => ({
      ...prev,
      backupHistory: [record, ...(prev.backupHistory || [])].slice(0, 30),
    }));
  };

  const handleRestoreBackup = (
    manifest: WorkspaceBackupManifest,
    mode: 'replace' | 'merge'
  ) => {
    const restored = restoreWorkspaceFromBackup(workspace, manifest, mode);
    setWorkspace((prev) => ({
      ...prev,
      ...restored,
      settings: normalizeUserSettings(restored.settings),
    }));
    setPendingSyncOpsCount((n) => n + 1);
    toast.notify({
      title: mode === 'replace' ? 'Backup Restored (Replaced)' : 'Backup Merged',
      message:
        mode === 'replace'
          ? 'Your local workspace has been restored from the validated JSON backup.'
          : 'Backup records were merged into your existing workspace without overwriting existing IDs.',
      tone: 'success',
    });
  };

  const handleDownloadStorageMediaAsset = async (
    asset: ExtendedMediaAsset
  ): Promise<void> => {
    if (asset.localBlobKey) {
      const blob = await getLocalMediaBlob(asset.localBlobKey);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = asset.originalFileName || asset.name || 'media-file';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return;
      }
    }
    if (asset.storageFileId && authUser && getAppwriteConfigStatus().isConfigured) {
      const downloadUrl = await appwriteStorageService.getOwnedFileDownloadUrl(
        asset.storageFileId
      );
      if (downloadUrl) {
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = asset.originalFileName || asset.name || 'media-file';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }
    }
    throw new Error(
      'No local binary blob or accessible Appwrite Storage file is available for this asset.'
    );
  };

  const handleDeleteOwnedCloudWorkspaceData = async (opts: {
    alsoDeleteStorageFiles: boolean;
    alsoClearLocal: boolean;
  }): Promise<AccountDeletionResult> => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) {
      return {
        completedAt: getNowIsoTimestamp(),
        scope: 'cloud-workspace-data',
        deletedTablesSummary: {},
        deletedStorageFiles: 0,
        authAccountDeleted: false,
        authAccountDisabled: false,
        localWorkspaceCleared: false,
        warnings: ['Sign in to an Appwrite account before deleting cloud workspace data.'],
      };
    }

    const warnings: string[] = [];
    let deletedStorageFiles = 0;

    const dbRes = await appwriteDatabaseService.deleteAllOwnedWorkspaceData();
    warnings.push(...dbRes.warnings);

    if (opts.alsoDeleteStorageFiles) {
      const allFileIds = Array.from(
        new Set([
          ...dbRes.ownedStorageFileIds,
          ...mediaAssets
            .map((m) => m.storageFileId)
            .filter((id): id is string => Boolean(id)),
          ...(settings.profile.avatarStorageFileId
            ? [settings.profile.avatarStorageFileId]
            : []),
        ])
      );
      if (allFileIds.length > 0) {
        const storageRes = await appwriteStorageService.deleteOwnedStorageFilesByIds(
          allFileIds
        );
        deletedStorageFiles = storageRes.deletedCount;
        warnings.push(...storageRes.warnings);
      }
    }

    let localWorkspaceCleared = false;
    if (opts.alsoClearLocal) {
      for (const m of mediaAssets) {
        if (m.localBlobKey) {
          await deleteLocalMediaBlob(m.localBlobKey).catch(() => undefined);
        }
      }
      window.localStorage.removeItem(STORAGE_KEY);
      handleRestoreSampleData();
      localWorkspaceCleared = true;
    }

    return {
      completedAt: getNowIsoTimestamp(),
      scope: 'cloud-workspace-data',
      deletedTablesSummary: dbRes.deletedByTable,
      deletedStorageFiles,
      authAccountDeleted: false,
      authAccountDisabled: false,
      localWorkspaceCleared,
      warnings,
    };
  };

  const handleDeleteFullAccount = async (opts: {
    confirmEmail: string;
    confirmPhrase: string;
    alsoDeleteCloudData: boolean;
    alsoClearLocal: boolean;
    fallbackDisableIfServerUnconfigured: boolean;
  }): Promise<AccountDeletionResult> => {
    if (!authUser) {
      return {
        completedAt: getNowIsoTimestamp(),
        scope: 'full-account',
        deletedTablesSummary: {},
        deletedStorageFiles: 0,
        authAccountDeleted: false,
        authAccountDisabled: false,
        localWorkspaceCleared: false,
        warnings: ['You must be signed in to delete your account.'],
      };
    }

    const warnings: string[] = [];
    let deletedTablesSummary: Record<string, number> = {};
    let deletedStorageFiles = 0;
    let authAccountDeleted = false;
    let authAccountDisabled = false;
    let localWorkspaceCleared = false;

    if (opts.alsoDeleteCloudData && getAppwriteConfigStatus().isConfigured) {
      const dataResult = await handleDeleteOwnedCloudWorkspaceData({
        alsoDeleteStorageFiles: true,
        alsoClearLocal: false,
      });
      deletedTablesSummary = dataResult.deletedTablesSummary;
      deletedStorageFiles = dataResult.deletedStorageFiles;
      warnings.push(...dataResult.warnings);
    }

    // Attempt verified server-side permanent Appwrite account deletion first
    try {
      const jwt = await createTransientAccountJwt();
      if (isNativeBackendUnconfigured()) {
        if (opts.fallbackDisableIfServerUnconfigured) {
          await disableOwnAppwriteAccount();
          authAccountDisabled = true;
        } else {
          warnings.push(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE);
        }
      } else if (!jwt) {
        if (opts.fallbackDisableIfServerUnconfigured) {
          await disableOwnAppwriteAccount();
          authAccountDisabled = true;
        } else {
          warnings.push(
            'Could not issue a verified Appwrite session JWT. Please sign in again and retry.'
          );
        }
      } else {
        const response = await fetch(resolveApiUrl('/api/account/delete'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jwt}`,
          },
          body: JSON.stringify({
            confirmEmail: opts.confirmEmail,
            confirmPhrase: opts.confirmPhrase,
          }),
        });
        if (isHtmlFallbackResponse(response)) {
          if (opts.fallbackDisableIfServerUnconfigured) {
            await disableOwnAppwriteAccount();
            authAccountDisabled = true;
          } else {
            warnings.push(HTML_FALLBACK_API_ERROR_MESSAGE);
          }
        } else {
          const data = await response.json().catch(() => ({}));
          if (response.ok && (data.ok || data.deleted || data.deletedUserId)) {
            authAccountDeleted = true;
          } else if (
            (response.status === 503 || response.status === 501) &&
            opts.fallbackDisableIfServerUnconfigured
          ) {
            await disableOwnAppwriteAccount();
            authAccountDisabled = true;
          } else {
            const errMessage =
              typeof data.error === 'string'
                ? data.error
                : typeof data.error?.message === 'string'
                ? data.error.message
                : 'Server-side account deletion is not configured. Set APPWRITE_API_KEY on the server or enable the disable-account fallback.';
            warnings.push(errMessage);
          }
        }
      }
    } catch (err) {
      if (opts.fallbackDisableIfServerUnconfigured) {
        try {
          await disableOwnAppwriteAccount();
          authAccountDisabled = true;
        } catch (disableErr) {
          warnings.push(
            disableErr instanceof Error
              ? disableErr.message
              : 'Failed to disable Appwrite account.'
          );
        }
      } else {
        warnings.push(
          err instanceof Error
            ? err.message
            : 'Account deletion request failed.'
        );
      }
    }

    if (authAccountDeleted || authAccountDisabled) {
      await signOutCurrentSession().catch(() => undefined);
      setAuthUser(null);
      setMergePreview(null);
    }

    if (opts.alsoClearLocal && (authAccountDeleted || authAccountDisabled || warnings.length === 0)) {
      for (const m of mediaAssets) {
        if (m.localBlobKey) {
          await deleteLocalMediaBlob(m.localBlobKey).catch(() => undefined);
        }
      }
      window.localStorage.removeItem(STORAGE_KEY);
      handleRestoreSampleData();
      localWorkspaceCleared = true;
    }

    return {
      completedAt: getNowIsoTimestamp(),
      scope: 'full-account',
      deletedTablesSummary,
      deletedStorageFiles,
      authAccountDeleted,
      authAccountDisabled,
      localWorkspaceCleared,
      warnings,
    };
  };

  const syncMediaDamMetaToCloudBestEffort = (overrides?: {
    assets?: ExtendedMediaAsset[];
    folders?: MediaFolder[];
    collections?: MediaCollection[];
  }) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    const effectiveAssets = overrides?.assets ?? mediaAssets;
    const mediaMetadataMap: Record<string, StoredMediaAssetMeta> = {};
    for (const a of effectiveAssets) {
      mediaMetadataMap[a.id] = extractStoredMediaMeta(a);
    }
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        mediaFolders: overrides?.folders ?? mediaFolders,
        mediaCollections: overrides?.collections ?? mediaCollections,
        mediaMetadataMap,
      })
      .catch(() => {
        // Non-fatal cloud metadata sync failure; local workspace remains intact
      });
  };

  const handleUploadCloudAsset = async (
    file: File,
    assignedProjectId?: string,
    extra?: CloudUploadExtraMetadata
  ): Promise<ExtendedMediaAsset | null> => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return null;
    const uploaded = await appwriteStorageService.uploadAssetFile({
      file,
      assetPurpose: 'media',
      assignedProjectId,
      folderId: extra?.folderId,
      sha256Hash: extra?.sha256Hash,
      width: extra?.width,
      height: extra?.height,
      durationSec: extra?.durationSec,
      durationOrDimensions: extra?.durationOrDimensions,
      textExcerpt: extra?.textExcerpt,
      onProgress: extra?.onProgress,
      signal: extra?.signal,
    });
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      nextAssets = [uploaded, ...prev.mediaAssets];
      return {
        ...prev,
        mediaAssets: nextAssets,
      };
    });
    syncMediaDamMetaToCloudBestEffort({ assets: nextAssets });
    return uploaded;
  };

  const handleUploadLocalAssetToCloud = async (
    asset: ExtendedMediaAsset
  ): Promise<ExtendedMediaAsset | null> => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured || !asset.localBlobKey) {
      return null;
    }
    const blob = await getLocalMediaBlob(asset.localBlobKey);
    if (!blob) {
      throw new Error('Local binary file not found in browser IndexedDB.');
    }
    const file = new File([blob], asset.originalFileName || asset.name, {
      type: asset.mimeType || blob.type || 'application/octet-stream',
    });
    const uploaded = await appwriteStorageService.uploadAssetFile({
      file,
      assetPurpose: asset.assetPurpose === 'thumbnail' ? 'thumbnail' : 'media',
      assignedProjectId: asset.assignedProjectId,
      assignedSceneId: asset.assignedSceneId,
      folderId: asset.folderId,
      description: asset.description,
      tags: asset.tags,
      sha256Hash: asset.sha256Hash,
      width: asset.width,
      height: asset.height,
      durationSec: asset.durationSec,
      durationOrDimensions: asset.durationOrDimensions,
      textExcerpt: asset.textExcerpt,
    });
    const mergedUploaded: ExtendedMediaAsset = {
      ...asset,
      ...uploaded,
      id: uploaded.id,
      localBlobKey: asset.localBlobKey,
      storageProvider: 'appwrite',
    };
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      nextAssets = prev.mediaAssets.map((a) =>
        a.id === asset.id ? mergedUploaded : a
      );
      return {
        ...prev,
        mediaAssets: nextAssets,
      };
    });
    syncMediaDamMetaToCloudBestEffort({ assets: nextAssets });
    return mergedUploaded;
  };

  const handleGetCloudViewUrl = async (fileId: string): Promise<string | null> => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return null;
    return await appwriteStorageService.getOwnedFileViewUrl(fileId);
  };

  const handleGetCloudDownloadUrl = async (fileId: string): Promise<string | null> => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return null;
    return await appwriteStorageService.getOwnedFileDownloadUrl(fileId);
  };

  const handleUpdateMediaAsset = (
    assetId: string,
    patch: Partial<ExtendedMediaAsset>
  ) => {
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      nextAssets = prev.mediaAssets.map((a) =>
        a.id === assetId
          ? { ...a, ...patch, updatedAt: patch.updatedAt || getNowIsoTimestamp() }
          : a
      );
      return { ...prev, mediaAssets: nextAssets };
    });
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      if (!assetId.startsWith('media-')) {
        appwriteDatabaseService.updateMediaAsset(assetId, patch).catch(() => {
          // Local update already preserved
        });
      }
      syncMediaDamMetaToCloudBestEffort({ assets: nextAssets });
    }
  };

  const handleBulkUpdateMediaAssets = (
    assetIds: string[],
    patch: Partial<ExtendedMediaAsset>
  ) => {
    const idSet = new Set(assetIds);
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      nextAssets = prev.mediaAssets.map((a) =>
        idSet.has(a.id)
          ? { ...a, ...patch, updatedAt: patch.updatedAt || getNowIsoTimestamp() }
          : a
      );
      return { ...prev, mediaAssets: nextAssets };
    });
    syncMediaDamMetaToCloudBestEffort({ assets: nextAssets });
  };

  const handleTrashMediaAssets = (assetIds: string[]) => {
    handleBulkUpdateMediaAssets(assetIds, {
      deletedAt: getNowIsoTimestamp(),
    });
  };

  const handleRestoreMediaAssets = (assetIds: string[]) => {
    handleBulkUpdateMediaAssets(assetIds, {
      deletedAt: null,
    });
  };

  const handlePermanentlyDeleteMediaAsset = async (
    asset: ExtendedMediaAsset
  ): Promise<void> => {
    // 1. Delete from Appwrite private Storage & TablesDB if cloud-backed
    if (authUser && getAppwriteConfigStatus().isConfigured && (asset.storageFileId || !asset.id.startsWith('media-'))) {
      await appwriteStorageService.deleteOwnedAssetAndFile(asset);
    }
    // 2. Delete local IndexedDB binary blob if present
    if (asset.localBlobKey) {
      await deleteLocalMediaBlob(asset.localBlobKey);
    }
    // 3. Remove asset and cleanly unlink every cross-module reference so no broken links remain
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      nextAssets = prev.mediaAssets.filter((a) => a.id !== asset.id);
      return {
        ...prev,
        mediaAssets: nextAssets,
        projects: prev.projects.map((p) => ({
          ...p,
          coverAssetId: p.coverAssetId === asset.id ? undefined : p.coverAssetId,
          publish: {
            ...p.publish,
            selectedMediaAssetIds: p.publish.selectedMediaAssetIds?.filter(
              (id) => id !== asset.id
            ),
          },
          scenes: p.scenes.map((s) => ({
            ...s,
            assignedAssetId:
              s.assignedAssetId === asset.id ? undefined : s.assignedAssetId,
            associatedImageId:
              s.associatedImageId === asset.id ? undefined : s.associatedImageId,
            associatedVideoId:
              s.associatedVideoId === asset.id ? undefined : s.associatedVideoId,
            mediaAssetIds: s.mediaAssetIds?.filter((id) => id !== asset.id),
          })),
        })),
        scripts: prev.scripts?.map((sc) => ({
          ...sc,
          mediaAssetIds: sc.mediaAssetIds?.filter((id) => id !== asset.id),
        })),
        videoProjects: prev.videoProjects?.map((vp) => ({
          ...vp,
          projectMediaAssetIds: vp.projectMediaAssetIds?.filter(
            (id) => id !== asset.id
          ),
          scenes: vp.scenes.map((s) => ({
            ...s,
            assignedAssetId:
              s.assignedAssetId === asset.id ? undefined : s.assignedAssetId,
            associatedImageId:
              s.associatedImageId === asset.id ? undefined : s.associatedImageId,
            associatedVideoId:
              s.associatedVideoId === asset.id ? undefined : s.associatedVideoId,
            mediaAssetIds: s.mediaAssetIds?.filter((id) => id !== asset.id),
          })),
        })),
        designs: prev.designs?.map((d) => ({
          ...d,
          background:
            d.background?.mediaAssetId === asset.id
              ? { ...d.background, mediaAssetId: undefined }
              : d.background,
          elements: d.elements.map((el) =>
            el.mediaAssetId === asset.id ? { ...el, mediaAssetId: undefined } : el
          ),
        })),
        plannerItems: prev.plannerItems.map((pi) => ({
          ...pi,
          mediaAssetIds: pi.mediaAssetIds?.filter((id) => id !== asset.id),
        })),
        reviewItems: prev.reviewItems?.map((ri) => ({
          ...ri,
          mediaAssetIds: ri.mediaAssetIds?.filter(
            (id: string) => id !== asset.id
          ),
        })),
        settings:
          prev.settings.profile.avatarAssetId === asset.id
            ? {
                ...prev.settings,
                profile: {
                  ...prev.settings.profile,
                  avatarAssetId: undefined,
                  avatarStorageFileId: undefined,
                  avatarPreviewUrl: undefined,
                },
              }
            : prev.settings,
      };
    });
    syncMediaDamMetaToCloudBestEffort({ assets: nextAssets });
  };

  const handleCreateMediaFolder = (
    name: string,
    parentId: string | null = null
  ): MediaFolder => {
    const today = getTodayIsoDate();
    const created: MediaFolder = {
      id: createMediaId('mfolder'),
      name: name.trim(),
      parentId,
      color: 'cyan',
      createdAt: today,
      updatedAt: today,
    };
    let nextFolders: MediaFolder[] = [];
    setWorkspace((prev) => {
      nextFolders = [...(prev.mediaFolders ?? INITIAL_MEDIA_FOLDERS), created];
      return { ...prev, mediaFolders: nextFolders };
    });
    syncMediaDamMetaToCloudBestEffort({ folders: nextFolders });
    return created;
  };

  const handleRenameMediaFolder = (folderId: string, name: string) => {
    let nextFolders: MediaFolder[] = [];
    setWorkspace((prev) => {
      nextFolders = (prev.mediaFolders ?? INITIAL_MEDIA_FOLDERS).map((f) =>
        f.id === folderId
          ? { ...f, name: name.trim(), updatedAt: getTodayIsoDate() }
          : f
      );
      return { ...prev, mediaFolders: nextFolders };
    });
    syncMediaDamMetaToCloudBestEffort({ folders: nextFolders });
  };

  const handleDeleteMediaFolder = (folderId: string) => {
    let nextFolders: MediaFolder[] = [];
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      const safe = removeMediaFolderSafely(
        prev.mediaFolders ?? INITIAL_MEDIA_FOLDERS,
        prev.mediaAssets,
        folderId
      );
      nextFolders = safe.folders;
      nextAssets = safe.assets;
      return {
        ...prev,
        mediaFolders: nextFolders,
        mediaAssets: nextAssets,
      };
    });
    syncMediaDamMetaToCloudBestEffort({
      folders: nextFolders,
      assets: nextAssets,
    });
  };

  const handleCreateMediaCollection = (
    name: string,
    description = ''
  ): MediaCollection => {
    const today = getTodayIsoDate();
    const created: MediaCollection = {
      id: createMediaId('mcol'),
      name: name.trim(),
      description,
      color: 'violet',
      isArchived: false,
      createdAt: today,
      updatedAt: today,
    };
    let nextCols: MediaCollection[] = [];
    setWorkspace((prev) => {
      nextCols = [...(prev.mediaCollections ?? INITIAL_MEDIA_COLLECTIONS), created];
      return { ...prev, mediaCollections: nextCols };
    });
    syncMediaDamMetaToCloudBestEffort({ collections: nextCols });
    return created;
  };

  const handleUpdateMediaCollection = (
    collectionId: string,
    patch: Partial<MediaCollection>
  ) => {
    let nextCols: MediaCollection[] = [];
    setWorkspace((prev) => {
      nextCols = (prev.mediaCollections ?? INITIAL_MEDIA_COLLECTIONS).map((c) =>
        c.id === collectionId
          ? { ...c, ...patch, updatedAt: getTodayIsoDate() }
          : c
      );
      return { ...prev, mediaCollections: nextCols };
    });
    syncMediaDamMetaToCloudBestEffort({ collections: nextCols });
  };

  const handleDeleteMediaCollection = (collectionId: string) => {
    let nextCols: MediaCollection[] = [];
    let nextAssets: ExtendedMediaAsset[] = [];
    setWorkspace((prev) => {
      const safe = removeMediaCollectionSafely(
        prev.mediaCollections ?? INITIAL_MEDIA_COLLECTIONS,
        prev.mediaAssets,
        collectionId
      );
      nextCols = safe.collections;
      nextAssets = safe.assets;
      return {
        ...prev,
        mediaCollections: nextCols,
        mediaAssets: nextAssets,
      };
    });
    syncMediaDamMetaToCloudBestEffort({
      collections: nextCols,
      assets: nextAssets,
    });
  };

  const handleTriggerCloudRenderSpec = async (params: {
    resolution: string;
    durationSec: number;
    spec: Record<string, unknown>;
  }): Promise<string | null> => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return null;
    // Sync or ensure the active project exists in Appwrite before creating render job
    const projectRows = await appwriteDatabaseService.listProjectRows();
    let cloudProjectId = projectRows.find(
      (r) => r.$id === activeProject.id || r.client_legacy_id === activeProject.id
    )?.$id;

    if (!cloudProjectId) {
      const createdProj = await appwriteDatabaseService.createProjectRow(
        activeProject,
        activeProject.id
      );
      cloudProjectId = createdProj.$id;
    }

    const job = await appwriteDatabaseService.createRenderJob({
      projectId: cloudProjectId,
      durationSec: params.durationSec,
      specSnapshot: params.spec,
    });

    if (!getAppwriteConfigStatus().renderFunctionId) {
      return `Queued render job "${job.id}" in Appwrite TablesDB. Configure VITE_APPWRITE_RENDER_FUNCTION_ID to run the server worker.`;
    }

    const res = await appwriteFunctionsService.executeRenderWorker({
      projectId: cloudProjectId,
      renderJobId: job.id,
      action: 'prepare-manifest',
      resolution: params.resolution,
      durationSec: params.durationSec,
      specSnapshot: params.spec,
    });

    return `Archived storyboard render manifest (${res.manifestFileId || job.id}) in private Appwrite Storage.`;
  };

  const handleNavigate = (page: PageId) => {
    if (typeof window !== 'undefined' && page !== activePage) {
      const nextDepth = navDepthRef.current + 1;
      navDepthRef.current = nextDepth;
      try {
        window.history.pushState(
          { page, cfDepth: nextDepth },
          '',
          buildPageHistoryUrl(page)
        );
      } catch {
        // Ignore history API restrictions in sandboxed frames
      }
    }
    setActivePage(page);
    setMobileMenuOpen(false);
    setViewState('populated');
    const prefersReduced =
      settings.appearance.reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const handleSelectActiveProject = (projectId: string, navigateToStage?: boolean) => {
    const target = projects.find((p) => p.id === projectId);
    const nowStamp = getNowIsoTimestamp();
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: projectId,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, lastAccessedAt: nowStamp } : p
      ),
    }));
    if (navigateToStage && target) {
      handleNavigate(STAGE_TO_PAGE[target.workflowStage]);
    }
  };

  const handleInspectProject = (projectId: string) => {
    handleSelectActiveProject(projectId, false);
    setInspectProjectId(projectId);
    handleNavigate('projects');
  };

  const handleUpdateProject = (updated: Project) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => {
      const nextCompletion = computeProjectCompletion(updated, {
        ideas: prev.ideas,
        plannerItems: prev.plannerItems,
        mediaAssets: prev.mediaAssets,
      });
      const enriched: Project = {
        ...updated,
        completionPercent: nextCompletion,
        updatedAt: today,
      };
      return {
        ...prev,
        projects: prev.projects.map((p) => (p.id === updated.id ? enriched : p)),
      };
    });
  };

  const handleAdvanceProjectStage = (projectId: string, stage: WorkflowStage) => {
    const today = getTodayIsoDate();
    const nowStamp = getNowIsoTimestamp();

    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: projectId,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const candidate: Project = {
          ...p,
          workflowStage: stage,
          updatedAt: today,
          lastAccessedAt: nowStamp,
        };
        return {
          ...candidate,
          completionPercent: computeProjectCompletion(candidate, {
            ideas: prev.ideas,
            plannerItems: prev.plannerItems,
            mediaAssets: prev.mediaAssets,
          }),
        };
      }),
    }));
  };

  const handleCreateProject = (newProjInput: ProjectFormValues) => {
    const newId = `proj-${Date.now()}`;
    const today = getTodayIsoDate();
    const nowStamp = getNowIsoTimestamp();
    const cleanTags = normalizeTags(newProjInput.tags);

    const draftProject: Project = {
      id: newId,
      title: newProjInput.title,
      description: newProjInput.description,
      projectType: newProjInput.projectType,
      targetAudience: newProjInput.targetAudience,
      objective: newProjInput.objective,
      primaryPlatform: newProjInput.primaryPlatform,
      contentFormat: newProjInput.contentFormat,
      language: newProjInput.language,
      tone: 'Clear, structured, engaging',
      targetDuration: newProjInput.aspectRatio === '9:16' ? '01:00' : '08:00',
      aspectRatio: newProjInput.aspectRatio,
      status: newProjInput.status,
      workflowStage: 'Idea',
      targetDate: newProjInput.targetDate,
      createdAt: today,
      updatedAt: today,
      lastAccessedAt: nowStamp,
      draftCount: 1,
      completionPercent: 0,
      thumbnailGradient:
        newProjInput.thumbnailGradient ||
        'from-violet-600/40 via-indigo-900/50 to-cyan-600/30',
      coverAssetId: newProjInput.coverAssetId,
      tags: cleanTags,
      isPinned: false,
      isArchived: false,
      script: {
        hook: '',
        intro: '',
        mainBody: '',
        outro: '',
        versions: [],
      },
      scenes: [],
      captionStyle: {
        fontSize: 'md',
        position: 'bottom',
        highContrastBg: true,
      },
      design: {
        templateId: 'tpl-social-1',
        headline: newProjInput.title,
        subheadline: '',
        ctaLabel: '',
        aspectRatio: newProjInput.aspectRatio,
        bgGradient: 'violet-indigo',
        accentColor: '#22D3EE',
        textAlign: 'left',
        fontStyle: 'editorial',
        paddingScale: 'balanced',
      },
      publish: {
        caption: '',
        hashtags:
          cleanTags.length > 0
            ? cleanTags.map((t) => `#${t.replace(/\s+/g, '')}`)
            : ['#CreatorFlow'],
        scheduledDate: newProjInput.targetDate,
        scheduledTime: '10:00',
        isConfirmedDate: false,
        publicationStatus:
          newProjInput.status === 'Published'
            ? 'Published (Local Log)'
            : newProjInput.status === 'Ready to Publish'
            ? 'Ready to Publish'
            : 'Draft',
        checklist: {
          hookVerified: false,
          captionsReviewed: false,
          aspectRatioChecked: true,
          thumbnailSelected: Boolean(newProjInput.coverAssetId),
          metadataComplete: true,
        },
      },
      isSampleData: false,
    };

    setWorkspace((prev) => {
      const created: Project = {
        ...draftProject,
        completionPercent: computeProjectCompletion(draftProject, {
          ideas: prev.ideas,
          plannerItems: prev.plannerItems,
          mediaAssets: prev.mediaAssets,
        }),
      };
      return {
        ...prev,
        activeProjectId: created.id,
        projects: [created, ...prev.projects],
      };
    });

    dispatchWorkflowEvent({
      trigger: 'project_created',
      entityId: newId,
      entityTitle: newProjInput.title,
      projectId: newId,
      platform: newProjInput.primaryPlatform,
      contentType: newProjInput.contentFormat,
      projectStatus: newProjInput.status,
      tags: cleanTags,
    });
  };

  const handleEditProject = (projectId: string, values: ProjectFormValues) => {
    const today = getTodayIsoDate();
    const cleanTags = normalizeTags(values.tags);
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const updated: Project = {
          ...p,
          title: values.title,
          description: values.description,
          projectType: values.projectType,
          targetAudience: values.targetAudience,
          objective: values.objective,
          primaryPlatform: values.primaryPlatform,
          contentFormat: values.contentFormat,
          language: values.language,
          aspectRatio: values.aspectRatio,
          status: values.status,
          targetDate: values.targetDate,
          tags: cleanTags,
          thumbnailGradient: values.thumbnailGradient || p.thumbnailGradient,
          coverAssetId: values.coverAssetId,
          design: {
            ...p.design,
            aspectRatio: values.aspectRatio,
          },
          publish: {
            ...p.publish,
            scheduledDate: values.targetDate || p.publish.scheduledDate,
            checklist: {
              ...p.publish.checklist,
              thumbnailSelected:
                Boolean(values.coverAssetId) ||
                p.publish.checklist.thumbnailSelected,
            },
          },
          updatedAt: today,
        };
        return {
          ...updated,
          completionPercent: computeProjectCompletion(updated, {
            ideas: prev.ideas,
            plannerItems: prev.plannerItems,
            mediaAssets: prev.mediaAssets,
          }),
        };
      }),
    }));
  };

  const handleDuplicateProject = (projectId: string) => {
    const source = projects.find((p) => p.id === projectId);
    if (!source) return;
    const today = getTodayIsoDate();
    const nowStamp = getNowIsoTimestamp();
    const copy: Project = {
      ...source,
      id: `proj-copy-${Date.now()}`,
      title: `${source.title} (Copy)`,
      createdAt: today,
      updatedAt: today,
      lastAccessedAt: nowStamp,
      isPinned: false,
      isArchived: false,
      isSampleData: false,
    };
    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: copy.id,
      projects: [copy, ...prev.projects],
    }));
  };

  const handleUpdateProjectStatus = (projectId: string, status: ProjectStatus) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const next: Project = {
          ...p,
          status,
          publish: {
            ...p.publish,
            publicationStatus:
              status === 'Published'
                ? 'Published (Local Log)'
                : status === 'Ready to Publish'
                ? 'Ready to Publish'
                : 'Draft',
          },
          updatedAt: today,
        };
        return {
          ...next,
          completionPercent: computeProjectCompletion(next, {
            ideas: prev.ideas,
            plannerItems: prev.plannerItems,
            mediaAssets: prev.mediaAssets,
          }),
        };
      }),
    }));
  };

  const handleTogglePinProject = (projectId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, isPinned: !p.isPinned } : p
      ),
    }));
  };

  const handleToggleArchiveProject = (projectId: string) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => {
      const nextProjects = prev.projects.map((p) =>
        p.id === projectId
          ? {
              ...p,
              isArchived: !p.isArchived,
              isPinned: p.isArchived ? p.isPinned : false,
              updatedAt: today,
            }
          : p
      );
      const targetNowArchived = nextProjects.find(
        (p) => p.id === projectId
      )?.isArchived;
      const nextActive =
        targetNowArchived && prev.activeProjectId === projectId
          ? nextProjects.find((p) => !p.isArchived)?.id || prev.activeProjectId
          : prev.activeProjectId;
      return {
        ...prev,
        activeProjectId: nextActive,
        projects: nextProjects,
      };
    });
  };

  const handleDeleteProject = async (projectId: string) => {
    // 1. Safe cloud deletion when signed in (deletes ONLY owned project + its script/scenes; unlinks media/planner)
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      try {
        await appwriteDatabaseService.deleteProjectCascadeSafe(projectId);
      } catch {
        // Never block local deletion if offline or project was local-only
      }
    }

    // 2. Local state update: remove targeted project & safely unlink (never delete) planner/media/ideas
    setWorkspace((prev) => {
      const remaining = prev.projects.filter((p) => p.id !== projectId);
      const nextActive =
        prev.activeProjectId === projectId
          ? remaining.find((p) => !p.isArchived)?.id || remaining[0]?.id || ''
          : prev.activeProjectId;
      return {
        ...prev,
        projects: remaining,
        activeProjectId: nextActive,
        plannerItems: prev.plannerItems.map((item) =>
          item.projectId === projectId
            ? { ...item, projectId: undefined }
            : item
        ),
        mediaAssets: prev.mediaAssets.map((asset) =>
          asset.assignedProjectId === projectId
            ? {
                ...asset,
                assignedProjectId: undefined,
                assignedSceneId: undefined,
              }
            : asset
        ),
        ideas: prev.ideas.map((idea) =>
          idea.convertedProjectId === projectId || idea.linkedProjectId === projectId
            ? {
                ...idea,
                convertedProjectId:
                  idea.convertedProjectId === projectId ? undefined : idea.convertedProjectId,
                linkedProjectId:
                  idea.linkedProjectId === projectId ? null : idea.linkedProjectId,
              }
            : idea
        ),
        scripts: (prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects)).map((s) =>
          s.projectId === projectId ? { ...s, projectId: null } : s
        ),
        videoProjects: (
          prev.videoProjects ?? deriveInitialVideoProjectsFromProjects(prev.projects)
        ).map((vp) => (vp.projectId === projectId ? { ...vp, projectId: null } : vp)),
        designs: (
          prev.designs ?? deriveInitialDesignsFromProjects(prev.projects)
        ).map((d) => (d.projectId === projectId ? { ...d, projectId: null } : d)),
      };
    });
  };

  // Centralized AI Assistant & Toolkit Handlers
  const handleCreateConversation = (
    projectId: string | null,
    initialTitle?: string
  ): string => {
    const newId = `conv-${Date.now()}`;
    const nowIso = getNowIsoTimestamp();
    const newConv: AiConversation = {
      id: newId,
      title: initialTitle?.trim() || 'New Studio Chat',
      projectId,
      createdAt: nowIso,
      updatedAt: nowIso,
      messages: [],
    };
    setWorkspace((prev) => ({
      ...prev,
      aiConversations: [newConv, ...(prev.aiConversations || aiConversations)],
      activeConversationId: newId,
    }));
    return newId;
  };

  const handleRenameConversation = (conversationId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setWorkspace((prev) => ({
      ...prev,
      aiConversations: (prev.aiConversations || aiConversations).map((c) =>
        c.id === conversationId
          ? { ...c, title: clean, updatedAt: getNowIsoTimestamp() }
          : c
      ),
    }));
  };

  const handleDeleteConversation = (conversationId: string) => {
    setWorkspace((prev) => {
      const currentList = prev.aiConversations || aiConversations;
      const remaining = currentList.filter((c) => c.id !== conversationId);
      if (remaining.length === 0) {
        const freshId = `conv-${Date.now()}`;
        const nowIso = getNowIsoTimestamp();
        const freshConv: AiConversation = {
          id: freshId,
          title: 'New Studio Chat',
          projectId: aiSettings.autoAttachActiveProject ? prev.activeProjectId : null,
          createdAt: nowIso,
          updatedAt: nowIso,
          messages: [],
        };
        return {
          ...prev,
          aiConversations: [freshConv],
          activeConversationId: freshId,
          assistantMessages: [],
        };
      }
      const nextActiveId =
        prev.activeConversationId === conversationId
          ? remaining[0].id
          : prev.activeConversationId || remaining[0].id;
      const activeConv = remaining.find((c) => c.id === nextActiveId) || remaining[0];
      return {
        ...prev,
        aiConversations: remaining,
        activeConversationId: nextActiveId,
        assistantMessages: activeConv.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
          stageTag: m.stageTag,
          transferableText: m.transferableText,
          transferTarget: m.transferTarget,
          conversationId: activeConv.id,
        })),
      };
    });
  };

  const handleUpdateConversationMessages = (
    conversationId: string,
    updater: (prev: AiChatMessage[]) => AiChatMessage[],
    projectIdOverride?: string | null
  ) => {
    setWorkspace((prev) => {
      const list = prev.aiConversations || aiConversations;
      const nowIso = getNowIsoTimestamp();
      let updatedActiveMsgs: AssistantMessage[] | null = null;

      const nextConversations = list.map((conv) => {
        if (conv.id !== conversationId) return conv;
        const nextMessages = updater(conv.messages);
        const firstUserMsg = nextMessages.find((m) => m.role === 'user');
        const autoTitle =
          conv.title === 'New Studio Chat' && firstUserMsg
            ? firstUserMsg.content.slice(0, 48)
            : conv.title;
        const nextProjId =
          projectIdOverride !== undefined ? projectIdOverride : conv.projectId;
        if (conv.id === (prev.activeConversationId || activeConversationId)) {
          updatedActiveMsgs = nextMessages
            .filter((m) => !m.isStreaming && !m.error)
            .map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              timestamp: m.timestamp,
              stageTag: m.stageTag,
              transferableText: m.transferableText,
              transferTarget: m.transferTarget,
              conversationId: conv.id,
            }));
        }
        return {
          ...conv,
          title: autoTitle,
          projectId: nextProjId,
          updatedAt: nowIso,
          messages: nextMessages,
        };
      });

      return {
        ...prev,
        aiConversations: nextConversations,
        ...(updatedActiveMsgs ? { assistantMessages: updatedActiveMsgs } : {}),
      };
    });
  };

  const handleRecordAiUsage = (record: AiUsageRecord) => {
    setWorkspace((prev) => {
      if (prev.settings.privacy?.recordLocalAiUsageHistory === false) {
        return prev;
      }
      return {
        ...prev,
        aiUsageRecords: [record, ...(prev.aiUsageRecords || [])].slice(0, 200),
      };
    });
  };

  const handleChangePreferredAiModel = (model: AiModelId) => {
    setWorkspace((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ai: {
          ...(prev.settings.ai || DEFAULT_AI_SETTINGS),
          preferredModel: model,
        },
      },
    }));
  };

  const handleOpenAiTool = (toolId: AiToolId, projectId?: string | null) => {
    setAiDrawerState({
      isOpen: true,
      toolId,
      projectId:
        projectId !== undefined
          ? projectId
          : aiSettings.autoAttachActiveProject
            ? activeProject.id
            : null,
    });
  };

  const handleTransferFromAi = (payload: AiToolkitTransferPayload) => {
    const targetProject =
      (payload.projectId
        ? projects.find((p) => p.id === payload.projectId)
        : null) || activeProject;
    const today = getTodayIsoDate();

    if (payload.target === 'idea-lab') {
      const items = payload.toolResponse?.items || [];
      const newIdeas: IdeaItem[] =
        items.length > 0
          ? items.slice(0, 5).map((item, idx) => ({
              id: `idea-${Date.now()}-${idx}`,
              title: item.title.slice(0, 90),
              topic: targetProject.title,
              targetAudience: targetProject.targetAudience,
              goal: targetProject.objective,
              platform: targetProject.primaryPlatform,
              language: targetProject.language,
              contentFormat: targetProject.contentFormat,
              hook: item.meta || item.body.slice(0, 220),
              suggestedOutline: [item.body.slice(0, 180)],
              isSaved: true,
              convertedProjectId: targetProject.id,
              isSampleData: false,
            }))
          : [
              {
                id: `idea-${Date.now()}`,
                title: payload.text.slice(0, 72),
                topic: targetProject.title,
                targetAudience: targetProject.targetAudience,
                goal: targetProject.objective,
                platform: targetProject.primaryPlatform,
                language: targetProject.language,
                contentFormat: targetProject.contentFormat,
                hook: payload.text.slice(0, 260),
                suggestedOutline: ['Hook & Problem Setup', 'Core Walkthrough', 'Actionable Takeaway'],
                isSaved: true,
                convertedProjectId: targetProject.id,
                isSampleData: false,
              },
            ];
      setWorkspace((prev) => ({
        ...prev,
        ideas: [...newIdeas, ...prev.ideas],
      }));
      return;
    }

    if (payload.target === 'planner') {
      const items = payload.toolResponse?.items || [];
      const createdPlans: PlannerItem[] =
        items.length > 0
          ? items.slice(0, 5).map((item, idx) => {
              const d = new Date();
              d.setDate(d.getDate() + (idx + 1) * 2);
              return {
                id: `plan-${Date.now()}-${idx}`,
                projectId: targetProject.id,
                title: item.title.slice(0, 100),
                objective: item.meta || targetProject.objective,
                platform: targetProject.primaryPlatform,
                contentFormat: targetProject.contentFormat,
                status: 'Draft',
                plannedDate: d.toISOString().slice(0, 10),
                plannedTime: '10:00',
                isConfirmedDate: false,
                weekLabel: `Week ${idx < 3 ? 1 : 2}`,
                notes: item.body.slice(0, 400),
                isSampleData: false,
              };
            })
          : [
              {
                id: `plan-${Date.now()}`,
                projectId: targetProject.id,
                title: `${targetProject.title} — AI Plan`,
                objective: targetProject.objective,
                platform: targetProject.primaryPlatform,
                contentFormat: targetProject.contentFormat,
                status: 'Draft',
                plannedDate: targetProject.targetDate || today,
                plannedTime: '10:00',
                isConfirmedDate: false,
                weekLabel: 'Week 1',
                notes: payload.text.slice(0, 600),
                isSampleData: false,
              },
            ];
      setWorkspace((prev) => ({
        ...prev,
        plannerItems: [...createdPlans, ...prev.plannerItems],
      }));
      return;
    }

    if (payload.target === 'video-scenes' && payload.toolResponse?.scenes?.length) {
      const newScenes = payload.toolResponse.scenes.map((sc, idx) => ({
        id: `scene-${Date.now()}-${idx}`,
        order: targetProject.scenes.length + idx + 1,
        title: sc.title,
        narration: sc.narration,
        visualDescription: sc.visualDescription,
        durationSec: sc.durationSec,
        notes: 'Generated via CreatorFlow AI Toolkit',
        captionText: sc.captionText,
      }));
      handleUpdateProject({
        ...targetProject,
        updatedAt: today,
        scenes: [...targetProject.scenes, ...newScenes],
      });
      return;
    }

    if (payload.target === 'design-headline') {
      const firstLine = payload.text.split('\n')[0]?.replace(/^[#*\-\d.\s]+/, '').trim() || payload.text;
      handleUpdateProject({
        ...targetProject,
        updatedAt: today,
        design: {
          ...targetProject.design,
          headline: firstLine.slice(0, 80),
        },
      });
      return;
    }

    if (payload.target === 'publish-caption') {
      handleUpdateProject({
        ...targetProject,
        updatedAt: today,
        publish: {
          ...targetProject.publish,
          caption: payload.text,
          ...(payload.toolResponse?.hashtags?.length
            ? { hashtags: payload.toolResponse.hashtags }
            : {}),
        },
      });
      return;
    }

    if (payload.target === 'publish-hashtags') {
      const tags =
        payload.toolResponse?.hashtags && payload.toolResponse.hashtags.length > 0
          ? payload.toolResponse.hashtags
          : payload.text
              .split(/[\s,]+/)
              .filter((t) => t.startsWith('#'))
              .slice(0, 20);
      handleUpdateProject({
        ...targetProject,
        updatedAt: today,
        publish: {
          ...targetProject.publish,
          hashtags: tags.length > 0 ? tags : targetProject.publish.hashtags,
        },
      });
      return;
    }

    // Script targets: script-hook, script-intro, script-body, script-outro, script-full
    const sections = payload.toolResponse?.scriptSections;
    const updatedProject: Project = {
      ...targetProject,
      updatedAt: today,
      script: {
        ...targetProject.script,
        hook:
          payload.target === 'script-full' && sections?.hook
            ? sections.hook
            : payload.target === 'script-hook'
              ? payload.text
              : targetProject.script.hook,
        intro:
          payload.target === 'script-full' && sections?.intro
            ? sections.intro
            : payload.target === 'script-intro'
              ? payload.text
              : targetProject.script.intro,
        mainBody:
          payload.target === 'script-full' && sections?.mainBody
            ? sections.mainBody
            : payload.target === 'script-body'
              ? targetProject.script.mainBody
                ? `${targetProject.script.mainBody}\n\n${payload.text}`
                : payload.text
              : targetProject.script.mainBody,
        outro:
          payload.target === 'script-full' && sections?.outro
            ? sections.outro
            : payload.target === 'script-outro'
              ? payload.text
              : targetProject.script.outro,
      },
    };
    handleUpdateProject(updatedProject);
  };

  // Stage 4: Idea Lab & Content Research Handlers
  const syncIdeasToCloudBestEffort = (items: IdeaItem[]) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    for (const item of items) {
      appwriteDatabaseService.upsertIdea(item, item.id).catch(() => {
        // Local persistence already succeeded; cloud retry happens on manual sync
      });
    }
  };

  const syncCollectionsToCloudBestEffort = (nextCollections: IdeaCollection[]) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        ideaCollections: nextCollections,
        plannerCampaigns: campaigns,
        plannerPrefs: schedulingPreferences,
        studioScripts: scripts,
        scriptCollections,
        scriptTemplates,
        savedHooks,
        videoProjects,
        videoTemplates,
      })
      .catch(() => {
        // Non-fatal cloud sync error; local workspace_v2 remains intact
      });
  };

  // Stage 5: Content Planner, Campaigns & Scheduling Preferences Handlers
  const syncPlannerItemsToCloudBestEffort = (items: PlannerItem[]) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    for (const item of items) {
      appwriteDatabaseService.upsertPlannerItem(item, item.id).catch(() => {
        // Local persistence already succeeded; cloud retry happens on manual sync
      });
    }
  };

  const syncPlannerMetaToCloudBestEffort = (
    nextCampaigns: PlannerCampaign[],
    nextPrefs: PlannerSchedulingPreferences
  ) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        ideaCollections,
        plannerCampaigns: nextCampaigns,
        plannerPrefs: nextPrefs,
        studioScripts: scripts,
        scriptCollections,
        scriptTemplates,
        savedHooks,
        videoProjects,
        videoTemplates,
      })
      .catch(() => {
        // Non-fatal cloud sync error; local workspace_v2 remains intact
      });
  };

  // Stage 6: Script Studio Cloud Best-Effort & Local Handlers
  const syncScriptMetaToCloudBestEffort = (overrides: {
    studioScripts?: StudioScript[];
    scriptCollections?: ScriptCollection[];
    scriptTemplates?: ScriptTemplate[];
    savedHooks?: SavedHook[];
  }) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        ideaCollections,
        plannerCampaigns: campaigns,
        plannerPrefs: schedulingPreferences,
        studioScripts: overrides.studioScripts ?? scripts,
        scriptCollections: overrides.scriptCollections ?? scriptCollections,
        scriptTemplates: overrides.scriptTemplates ?? scriptTemplates,
        savedHooks: overrides.savedHooks ?? savedHooks,
        videoProjects,
        videoTemplates,
      })
      .catch(() => {
        // Non-fatal cloud sync error; local workspace_v2 remains intact
      });
  };

  // Stage 7: Video Studio Cloud Best-Effort & Local Handlers
  const syncVideoMetaToCloudBestEffort = (overrides: {
    videoProjects?: VideoProductionProject[];
    videoTemplates?: VideoProductionTemplate[];
  }) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        ideaCollections,
        plannerCampaigns: campaigns,
        plannerPrefs: schedulingPreferences,
        studioScripts: scripts,
        scriptCollections,
        scriptTemplates,
        savedHooks,
        videoProjects: overrides.videoProjects ?? videoProjects,
        videoTemplates: overrides.videoTemplates ?? videoTemplates,
      })
      .catch(() => {
        // Non-fatal cloud sync error; local workspace_v2 remains intact
      });
  };

  const handleCreateVideoProject = (created: VideoProductionProject) => {
    const normalized = normalizeVideoProject(created);
    let nextForCloud: VideoProductionProject[] = [];
    setWorkspace((prev) => {
      const current = prev.videoProjects ?? deriveInitialVideoProjectsFromProjects(prev.projects);
      nextForCloud = [normalized, ...current];
      return {
        ...prev,
        videoProjects: nextForCloud,
      };
    });
    syncVideoMetaToCloudBestEffort({ videoProjects: nextForCloud });
  };

  const handleUpdateVideoProject = (updated: VideoProductionProject) => {
    const normalized = normalizeVideoProject(updated);
    let nextForCloud: VideoProductionProject[] = [];
    let syncedStudioProject: Project | null = null;
    setWorkspace((prev) => {
      const current = prev.videoProjects ?? deriveInitialVideoProjectsFromProjects(prev.projects);
      nextForCloud = current.map((vp) => (vp.id === normalized.id ? normalized : vp));
      const nextProjects = normalized.projectId
        ? prev.projects.map((proj) => {
            if (proj.id !== normalized.projectId) return proj;
            const synced = syncVideoProjectToStudioProject(normalized, proj);
            syncedStudioProject = synced;
            return synced;
          })
        : prev.projects;
      return {
        ...prev,
        projects: nextProjects,
        videoProjects: nextForCloud,
      };
    });
    syncVideoMetaToCloudBestEffort({ videoProjects: nextForCloud });
    if (syncedStudioProject && authUser && getAppwriteConfigStatus().isConfigured) {
      const cloudProj: Project = syncedStudioProject;
      for (const scene of cloudProj.scenes) {
        appwriteDatabaseService
          .upsertVideoScene(cloudProj.id, scene, scene.id)
          .catch(() => {
            // Non-fatal cloud sync error
          });
      }
    }
    if (normalized.status === 'completed' || normalized.status === 'ready-for-review') {
      dispatchWorkflowEvent({
        trigger: 'video_scene_completed',
        entityId: normalized.id,
        entityTitle: normalized.title,
        projectId: normalized.projectId ?? null,
        platform: normalized.platform,
        contentType: normalized.videoType,
      });
    }
  };

  const handleDeleteVideoProject = (videoProjectId: string) => {
    let nextForCloud: VideoProductionProject[] = [];
    setWorkspace((prev) => {
      const current = prev.videoProjects ?? deriveInitialVideoProjectsFromProjects(prev.projects);
      nextForCloud = current.filter((vp) => vp.id !== videoProjectId);
      return {
        ...prev,
        videoProjects: nextForCloud,
      };
    });
    syncVideoMetaToCloudBestEffort({ videoProjects: nextForCloud });
  };

  const handleCreateVideoTemplate = (template: VideoProductionTemplate) => {
    let nextTemplates: VideoProductionTemplate[] = [];
    setWorkspace((prev) => {
      const current = prev.videoTemplates ?? INITIAL_VIDEO_TEMPLATES;
      nextTemplates = [template, ...current.filter((t) => t.id !== template.id)];
      return {
        ...prev,
        videoTemplates: nextTemplates,
      };
    });
    syncVideoMetaToCloudBestEffort({ videoTemplates: nextTemplates });
  };

  const handleDeleteVideoTemplate = (templateId: string) => {
    let nextTemplates: VideoProductionTemplate[] = [];
    let nextProjects: VideoProductionProject[] = [];
    setWorkspace((prev) => {
      const safe = removeVideoTemplateSafely(
        prev.videoTemplates ?? INITIAL_VIDEO_TEMPLATES,
        prev.videoProjects ?? deriveInitialVideoProjectsFromProjects(prev.projects),
        templateId
      );
      nextTemplates = safe.templates;
      nextProjects = safe.videoProjects;
      return {
        ...prev,
        videoTemplates: nextTemplates,
        videoProjects: nextProjects,
      };
    });
    syncVideoMetaToCloudBestEffort({
      videoTemplates: nextTemplates,
      videoProjects: nextProjects,
    });
  };

  const handleToggleWorkspaceTheme = () => {
    setWorkspace((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        appearance: {
          ...prev.settings.appearance,
          theme: prev.settings.appearance.theme === 'light' ? 'dark' : 'light',
        },
      },
    }));
  };

  const handleChangeLocale = (nextLocale: InterfaceLanguage) => {
    setWorkspace((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        localization: {
          ...prev.settings.localization,
          language: nextLocale,
          dateFormat: nextLocale === 'ar-SA' ? 'DD/MM/YYYY' : 'MMM DD, YYYY',
        },
        defaults: {
          ...prev.settings.defaults,
          defaultLanguage: nextLocale === 'ar-SA' ? 'Arabic' : 'English',
        },
      },
    }));
  };

  const handleCompleteOnboarding = (result: OnboardingResult) => {
    const nowStamp = getNowIsoTimestamp();
    const todayDate = getTodayIsoDate();
    setWorkspace((prev) => {
      const currentIsRtl = prev.settings.localization.language === 'ar-SA';
      const nextSettings: UserSettings = {
        ...prev.settings,
        profile: {
          ...prev.settings.profile,
          displayName: result.creatorName.trim() || prev.settings.profile.displayName,
        },
        defaults: {
          ...prev.settings.defaults,
          defaultPlatform: result.primaryPlatform,
        },
        onboarding: {
          completed: true,
          mode: result.mode,
          completedAt: nowStamp,
        },
      };

      if (result.mode === 'sample') {
        return {
          ...prev,
          settings: nextSettings,
        };
      }

      const customProjects = prev.projects.filter((p) => !p.isSampleData);
      if (customProjects.length > 0) {
        return {
          ...prev,
          projects: customProjects,
          activeProjectId: customProjects[0].id,
          ideas: prev.ideas.filter((i) => !i.isSampleData),
          plannerItems: prev.plannerItems.filter((p) => !p.isSampleData),
          mediaAssets: prev.mediaAssets.filter((m) => !m.isSampleData),
          settings: nextSettings,
        };
      }

      const starterProject: Project = {
        id: `proj-starter-${Date.now()}`,
        title: currentIsRtl
          ? `أول محتوى على ${result.primaryPlatform}`
          : `First ${result.primaryPlatform} Production`,
        description: currentIsRtl
          ? 'مشروع بداية نظيف لمسار عملك الإبداعي عبر مراحل CreatorFlow الثماني.'
          : 'Clean starter project ready for your 8-stage creative production workflow.',
        projectType:
          result.primaryPlatform === 'TikTok'
            ? 'Shorts / Reels'
            : result.primaryPlatform === 'LinkedIn' || result.primaryPlatform === 'X / Twitter'
            ? 'Social Post'
            : 'Long-form',
        targetAudience: currentIsRtl ? 'الجمهور المستهدف' : 'Target audience',
        objective: currentIsRtl
          ? 'بناء خط إنتاج محتوى متكامل من الفكرة حتى النشر'
          : 'Ship a complete piece of content from Idea to Publish',
        primaryPlatform: result.primaryPlatform,
        contentFormat:
          result.primaryPlatform === 'TikTok'
            ? 'Short-form Vertical'
            : result.primaryPlatform === 'Podcast'
            ? 'Audio Episode'
            : result.primaryPlatform === 'Newsletter'
            ? 'Editorial Article'
            : 'Long-form Video',
        language: currentIsRtl ? 'Arabic' : 'English',
        tone: currentIsRtl ? 'واضح وعملي' : 'Clear, engaging',
        targetDuration: result.primaryPlatform === 'TikTok' ? '00:60' : '08:00',
        aspectRatio:
          result.primaryPlatform === 'TikTok'
            ? '9:16'
            : result.primaryPlatform === 'Instagram'
            ? '1:1'
            : '16:9',
        status: 'Draft',
        workflowStage: 'Idea',
        targetDate: addDaysToIsoDate(todayDate, 5),
        createdAt: todayDate,
        updatedAt: todayDate,
        draftCount: 0,
        completionPercent: 15,
        thumbnailGradient: 'from-indigo-600/35 via-slate-900/50 to-cyan-600/25',
        tags: [],
        lastAccessedAt: nowStamp,
        isPinned: true,
        isArchived: false,
        isSampleData: false,
        script: {
          hook: '',
          intro: '',
          mainBody: '',
          outro: '',
          versions: [],
        },
        scenes: [],
        captionStyle: {
          fontSize: 'md',
          position: 'bottom',
          highContrastBg: true,
        },
        design: {
          templateId: 'tpl-social-1',
          headline: currentIsRtl ? 'عنوان التصميم الرئيسي' : 'Main Design Headline',
          subheadline: currentIsRtl ? 'وصف بصري مختصر' : 'Supporting visual subtitle',
          ctaLabel: currentIsRtl ? 'شاهد الآن' : 'Watch Now',
          aspectRatio: result.primaryPlatform === 'TikTok' ? '9:16' : '16:9',
          bgGradient: 'midnight',
          accentColor: '#22D3EE',
          textAlign: 'center',
          fontStyle: 'sans',
          paddingScale: 'balanced',
        },
        publish: {
          caption: '',
          hashtags: [],
          scheduledDate: addDaysToIsoDate(todayDate, 5),
          scheduledTime: '18:00',
          isConfirmedDate: false,
          publicationStatus: 'Draft',
          checklist: {
            hookVerified: false,
            captionsReviewed: false,
            aspectRatioChecked: false,
            thumbnailSelected: false,
            metadataComplete: false,
          },
        },
      };

      const derivedScripts = deriveInitialScriptsFromProjects([starterProject]);
      const derivedVideos = deriveInitialVideoProjectsFromProjects([starterProject], derivedScripts);
      const derivedDesigns = deriveInitialDesignsFromProjects([starterProject]);
      const derivedReviews = deriveInitialReviewItems([starterProject], {
        scripts: derivedScripts,
        videoProjects: derivedVideos,
        designs: derivedDesigns,
        plannerItems: [],
        mediaAssets: [],
      });

      return {
        ...prev,
        projects: [starterProject],
        activeProjectId: starterProject.id,
        ideas: [],
        plannerItems: [],
        mediaAssets: [],
        scripts: derivedScripts,
        videoProjects: derivedVideos,
        designs: derivedDesigns,
        reviewItems: derivedReviews,
        publishingHistory: [],
        settings: nextSettings,
      };
    });
  };

  const syncLinkedProjectScriptToCloudBestEffort = (
    updatedProject: Project | null,
    syncScenes?: boolean
  ) => {
    if (!updatedProject || !authUser || !getAppwriteConfigStatus().isConfigured) return;
    appwriteDatabaseService
      .upsertProjectScript(updatedProject.id, updatedProject.script)
      .catch(() => {
        // Local-only projects sync on full cloud sync
      });
    if (syncScenes && updatedProject.scenes.length > 0) {
      for (const scene of updatedProject.scenes) {
        appwriteDatabaseService
          .upsertVideoScene(updatedProject.id, scene, scene.id)
          .catch(() => {
            // Non-fatal
          });
      }
    }
  };

  const handleCreateStudioScript = (script: StudioScript) => {
    const normalized = normalizeStudioScript(script);
    let nextScriptsForCloud: StudioScript[] = [];
    let updatedLinkedProject: Project | null = null;
    setWorkspace((prev) => {
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      const nextScripts = [normalized, ...currentScripts];
      nextScriptsForCloud = nextScripts;
      const nextProjects = normalized.projectId
        ? prev.projects.map((proj) => {
            if (proj.id !== normalized.projectId) return proj;
            const synced = syncScriptToProject(proj, normalized, {
              syncScenes: normalized.scenes.length > 0,
            });
            const enriched: Project = {
              ...synced,
              completionPercent: computeProjectCompletion(synced, {
                ideas: prev.ideas,
                plannerItems: prev.plannerItems,
                mediaAssets: prev.mediaAssets,
              }),
            };
            updatedLinkedProject = enriched;
            return enriched;
          })
        : prev.projects;
      return {
        ...prev,
        scripts: nextScripts,
        projects: nextProjects,
      };
    });
    syncScriptMetaToCloudBestEffort({ studioScripts: nextScriptsForCloud });
    syncLinkedProjectScriptToCloudBestEffort(updatedLinkedProject, normalized.scenes.length > 0);
  };

  const handleUpdateStudioScript = (
    script: StudioScript,
    options?: { syncScenes?: boolean; markWorkflowStage?: Project['workflowStage'] }
  ) => {
    const normalized = normalizeStudioScript(script);
    let nextScriptsForCloud: StudioScript[] = [];
    let updatedLinkedProject: Project | null = null;
    setWorkspace((prev) => {
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      const exists = currentScripts.some((s) => s.id === normalized.id);
      const nextScripts = exists
        ? currentScripts.map((s) => (s.id === normalized.id ? normalized : s))
        : [normalized, ...currentScripts];
      nextScriptsForCloud = nextScripts;
      const nextProjects = normalized.projectId
        ? prev.projects.map((proj) => {
            if (proj.id !== normalized.projectId) return proj;
            const synced = syncScriptToProject(proj, normalized, options);
            const enriched: Project = {
              ...synced,
              completionPercent: computeProjectCompletion(synced, {
                ideas: prev.ideas,
                plannerItems: prev.plannerItems,
                mediaAssets: prev.mediaAssets,
              }),
            };
            updatedLinkedProject = enriched;
            return enriched;
          })
        : prev.projects;
      return {
        ...prev,
        scripts: nextScripts,
        projects: nextProjects,
      };
    });
    syncScriptMetaToCloudBestEffort({ studioScripts: nextScriptsForCloud });
    syncLinkedProjectScriptToCloudBestEffort(updatedLinkedProject, options?.syncScenes);
    if (normalized.status === 'completed') {
      dispatchWorkflowEvent({
        trigger: 'script_completed',
        entityId: normalized.id,
        entityTitle: normalized.title,
        projectId: normalized.projectId ?? null,
        platform: normalized.platform,
        contentType: normalized.scriptType,
        tags: normalized.tags,
      });
    }
  };

  const handleDeleteStudioScript = (scriptId: string) => {
    let nextScriptsForCloud: StudioScript[] = [];
    setWorkspace((prev) => {
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      const nextScripts = currentScripts.filter((s) => s.id !== scriptId);
      nextScriptsForCloud = nextScripts;
      return {
        ...prev,
        scripts: nextScripts,
      };
    });
    syncScriptMetaToCloudBestEffort({ studioScripts: nextScriptsForCloud });
  };

  const handleCreateScriptCollection = (col: ScriptCollection) => {
    const nextCols = [col, ...scriptCollections];
    setWorkspace((prev) => ({
      ...prev,
      scriptCollections: nextCols,
    }));
    syncScriptMetaToCloudBestEffort({ scriptCollections: nextCols });
  };

  const handleDeleteScriptCollection = (colId: string) => {
    let nextCols: ScriptCollection[] = [];
    let nextScripts: StudioScript[] = [];
    setWorkspace((prev) => {
      const currentCols = prev.scriptCollections ?? INITIAL_SCRIPT_COLLECTIONS;
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      const safe = removeScriptCollectionSafely(currentCols, currentScripts, colId);
      nextCols = safe.collections;
      nextScripts = safe.scripts;
      return {
        ...prev,
        scriptCollections: safe.collections,
        scripts: safe.scripts,
      };
    });
    syncScriptMetaToCloudBestEffort({
      scriptCollections: nextCols,
      studioScripts: nextScripts,
    });
  };

  const handleCreateScriptTemplate = (tpl: ScriptTemplate) => {
    const nextTemplates = [tpl, ...scriptTemplates];
    setWorkspace((prev) => ({
      ...prev,
      scriptTemplates: nextTemplates,
    }));
    syncScriptMetaToCloudBestEffort({ scriptTemplates: nextTemplates });
  };

  const handleUpdateScriptTemplate = (tpl: ScriptTemplate) => {
    const nextTemplates = scriptTemplates.map((t) => (t.id === tpl.id ? tpl : t));
    setWorkspace((prev) => ({
      ...prev,
      scriptTemplates: nextTemplates,
    }));
    syncScriptMetaToCloudBestEffort({ scriptTemplates: nextTemplates });
  };

  const handleDeleteScriptTemplate = (tplId: string) => {
    let nextTemplates: ScriptTemplate[] = [];
    let nextScripts: StudioScript[] = [];
    setWorkspace((prev) => {
      const currentTemplates = prev.scriptTemplates ?? INITIAL_SCRIPT_TEMPLATES;
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      const safe = removeScriptTemplateSafely(currentTemplates, currentScripts, tplId);
      nextTemplates = safe.templates;
      nextScripts = safe.scripts;
      return {
        ...prev,
        scriptTemplates: safe.templates,
        scripts: safe.scripts,
      };
    });
    syncScriptMetaToCloudBestEffort({
      scriptTemplates: nextTemplates,
      studioScripts: nextScripts,
    });
  };

  const handleSaveFavoriteHook = (hook: SavedHook) => {
    const nextHooks = [hook, ...savedHooks.filter((h) => h.id !== hook.id)];
    setWorkspace((prev) => ({
      ...prev,
      savedHooks: nextHooks,
    }));
    syncScriptMetaToCloudBestEffort({ savedHooks: nextHooks });
  };

  const handleDeleteFavoriteHook = (hookId: string) => {
    const nextHooks = savedHooks.filter((h) => h.id !== hookId);
    setWorkspace((prev) => ({
      ...prev,
      savedHooks: nextHooks,
    }));
    syncScriptMetaToCloudBestEffort({ savedHooks: nextHooks });
  };

  const handleCreatePlannerItems = (newItems: PlannerItem[]) => {
    const normalized = newItems.map(normalizePlannerItem);
    setWorkspace((prev) => ({
      ...prev,
      plannerItems: [...normalized, ...prev.plannerItems],
    }));
    syncPlannerItemsToCloudBestEffort(normalized);
  };

  const handleUpdatePlannerItem = (
    updated: PlannerItem,
    syncLinkedProjectStatus = false
  ) => {
    const normalized = normalizePlannerItem(updated);
    const today = getTodayIsoDate();
    setWorkspace((prev) => {
      const nextPlannerItems = prev.plannerItems.map((item) =>
        item.id === normalized.id ? normalized : item
      );
      let nextProjects = prev.projects;

      if (syncLinkedProjectStatus && normalized.projectId) {
        const storedStatus = getStoredPlannerStatus(normalized);
        const mappedProjStatus = mapPlannerStatusToProjectStatus(storedStatus);
        nextProjects = prev.projects.map((proj) => {
          if (proj.id !== normalized.projectId) return proj;
          const nextStage: WorkflowStage =
            storedStatus === 'published'
              ? 'Analytics'
              : storedStatus === 'ready'
                ? 'Publish'
                : storedStatus === 'in-progress' &&
                    (proj.workflowStage === 'Idea' || proj.workflowStage === 'Planning')
                  ? 'Production'
                  : proj.workflowStage;

          const candidate: Project = {
            ...proj,
            status: storedStatus === 'cancelled' ? proj.status : mappedProjStatus,
            workflowStage: nextStage,
            targetDate: normalized.plannedDate || proj.targetDate,
            publish: {
              ...proj.publish,
              scheduledDate: normalized.plannedDate || proj.publish.scheduledDate,
              scheduledTime: normalized.plannedTime || proj.publish.scheduledTime,
              isConfirmedDate: normalized.isConfirmedDate,
              publicationStatus:
                storedStatus === 'published'
                  ? 'Published (Local Log)'
                  : storedStatus === 'ready'
                    ? 'Ready to Publish'
                    : proj.publish.publicationStatus,
            },
            updatedAt: today,
          };
          return {
            ...candidate,
            completionPercent: computeProjectCompletion(candidate, {
              ideas: prev.ideas,
              plannerItems: nextPlannerItems,
              mediaAssets: prev.mediaAssets,
            }),
          };
        });
      }

      return {
        ...prev,
        plannerItems: nextPlannerItems,
        projects: nextProjects,
      };
    });
    syncPlannerItemsToCloudBestEffort([normalized]);
  };

  const handleDeletePlannerItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      plannerItems: prev.plannerItems.filter((item) => item.id !== id),
    }));
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      appwriteDatabaseService.deletePlannerItem(id).catch(() => {
        // Local deletion already applied; local-only items may not exist in Appwrite
      });
    }
  };

  const handleCreateCampaign = (campaign: PlannerCampaign) => {
    const nextCampaigns = [campaign, ...campaigns];
    setWorkspace((prev) => ({
      ...prev,
      campaigns: nextCampaigns,
    }));
    syncPlannerMetaToCloudBestEffort(nextCampaigns, schedulingPreferences);
  };

  const handleUpdateCampaign = (campaign: PlannerCampaign) => {
    const nextCampaigns = campaigns.map((c) => (c.id === campaign.id ? campaign : c));
    setWorkspace((prev) => ({
      ...prev,
      campaigns: nextCampaigns,
    }));
    syncPlannerMetaToCloudBestEffort(nextCampaigns, schedulingPreferences);
  };

  const handleDeleteCampaign = (campaignId: string) => {
    let nextCampaignsForCloud: PlannerCampaign[] = [];
    let unassignedItemsForCloud: PlannerItem[] = [];
    setWorkspace((prev) => {
      const currentCampaigns = prev.campaigns ?? INITIAL_SAMPLE_CAMPAIGNS;
      const safe = removeCampaignSafely(
        currentCampaigns,
        prev.plannerItems,
        campaignId
      );
      nextCampaignsForCloud = safe.campaigns;
      unassignedItemsForCloud = safe.plannerItems.filter(
        (item) =>
          prev.plannerItems.find((orig) => orig.id === item.id)?.campaignId ===
          campaignId
      );
      return {
        ...prev,
        campaigns: safe.campaigns,
        plannerItems: safe.plannerItems,
      };
    });
    syncPlannerMetaToCloudBestEffort(nextCampaignsForCloud, schedulingPreferences);
    syncPlannerItemsToCloudBestEffort(unassignedItemsForCloud);
  };

  const handleUpdateSchedulingPreferences = (
    nextPrefs: PlannerSchedulingPreferences
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      schedulingPreferences: nextPrefs,
    }));
    syncPlannerMetaToCloudBestEffort(campaigns, nextPrefs);
  };

  const handleOpenPageForProject = (
    projectId: string | undefined,
    page: PageId
  ) => {
    if (projectId) {
      handleSelectActiveProject(projectId, false);
    }
    handleNavigate(page);
  };

  const handleCreateIdeas = (newIdeas: IdeaItem[]) => {
    const normalized = newIdeas.map(normalizeIdeaItem);
    setWorkspace((prev) => ({
      ...prev,
      ideas: [...normalized, ...prev.ideas],
    }));
    syncIdeasToCloudBestEffort(normalized);
  };

  const handleUpdateIdea = (updated: IdeaItem) => {
    const normalized = normalizeIdeaItem(updated);
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.map((item) => (item.id === normalized.id ? normalized : item)),
    }));
    syncIdeasToCloudBestEffort([normalized]);
    if (normalized.status === 'ready' || normalized.status === 'converted') {
      dispatchWorkflowEvent({
        trigger: 'idea_approved',
        entityId: normalized.id,
        entityTitle: normalized.title,
        projectId: normalized.linkedProjectId ?? null,
        platform: normalized.platform,
        contentType: normalized.contentFormat,
        tags: normalized.tags,
      });
    }
  };

  const handleToggleSaveIdea = (ideaId: string) => {
    let toggled: IdeaItem | null = null;
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.map((item) => {
        if (item.id !== ideaId) return item;
        toggled = normalizeIdeaItem({
          ...item,
          isSaved: !item.isSaved,
          updatedAt: getTodayIsoDate(),
        });
        return toggled;
      }),
    }));
    if (toggled) syncIdeasToCloudBestEffort([toggled]);
  };

  const handleBulkUpdateIdeas = (ideaIds: string[], patch: Partial<IdeaItem>) => {
    const idSet = new Set(ideaIds);
    const today = getTodayIsoDate();
    const updatedList: IdeaItem[] = [];
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.map((item) => {
        if (!idSet.has(item.id)) return item;
        const next = normalizeIdeaItem({ ...item, ...patch, updatedAt: today });
        updatedList.push(next);
        return next;
      }),
    }));
    syncIdeasToCloudBestEffort(updatedList);
  };

  const handleDeleteIdeas = (ideaIds: string[]) => {
    const idSet = new Set(ideaIds);
    setWorkspace((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((item) => !idSet.has(item.id)),
    }));
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      for (const id of ideaIds) {
        appwriteDatabaseService.deleteIdea(id).catch(() => {
          // Local deletion already applied; local-only rows may not exist in Appwrite
        });
      }
    }
  };

  const handleCreateCollection = (col: IdeaCollection) => {
    const next = [col, ...ideaCollections];
    setWorkspace((prev) => ({ ...prev, ideaCollections: next }));
    syncCollectionsToCloudBestEffort(next);
  };

  const handleUpdateCollection = (col: IdeaCollection) => {
    const next = ideaCollections.map((c) => (c.id === col.id ? col : c));
    setWorkspace((prev) => ({ ...prev, ideaCollections: next }));
    syncCollectionsToCloudBestEffort(next);
  };

  const handleDeleteCollection = (collectionId: string) => {
    let updatedIdeasForCloud: IdeaItem[] = [];
    let nextCollectionsForCloud: IdeaCollection[] = [];
    setWorkspace((prev) => {
      const currentCols = prev.ideaCollections ?? INITIAL_SAMPLE_IDEA_COLLECTIONS;
      const safe = removeCollectionSafely(currentCols, prev.ideas, collectionId);
      nextCollectionsForCloud = safe.collections;
      updatedIdeasForCloud = safe.ideas.filter(
        (item) =>
          prev.ideas.find((orig) => orig.id === item.id)?.collectionId === collectionId
      );
      return {
        ...prev,
        ideaCollections: safe.collections,
        ideas: safe.ideas,
      };
    });
    syncCollectionsToCloudBestEffort(nextCollectionsForCloud);
    syncIdeasToCloudBestEffort(updatedIdeasForCloud);
  };

  const recordIdeaConversion = (
    idea: IdeaItem,
    target: 'project' | 'script' | 'planner' | 'storyboard' | 'brief',
    targetId: string,
    targetTitle: string,
    extraPatch?: Partial<IdeaItem>
  ): IdeaItem => {
    const norm = normalizeIdeaItem(idea);
    return {
      ...norm,
      ...extraPatch,
      conversionLog: [
        {
          target,
          targetId,
          targetTitle,
          convertedAt: new Date().toISOString(),
        },
        ...(norm.conversionLog || []),
      ],
      updatedAt: getTodayIsoDate(),
    };
  };

  // Conversion 1: IDEA -> PROJECT (with duplicate guard)
  const handleTurnIdeaIntoProject = (idea: IdeaItem, allowDuplicate = false) => {
    if (!allowDuplicate && idea.convertedProjectId) {
      const existing = projects.find((p) => p.id === idea.convertedProjectId);
      if (existing) {
        handleSelectActiveProject(existing.id, false);
        toast.notify({
          title: 'Project Already Linked',
          message: `Opened existing project "${existing.title}" created from this idea.`,
          tone: 'info',
        });
        handleNavigate('script-studio');
        return;
      }
    }

    const newProj = buildProjectFromIdea(idea);
    const updatedIdea = recordIdeaConversion(idea, 'project', newProj.id, newProj.title, {
      convertedProjectId: newProj.id,
      linkedProjectId: newProj.id,
      status: 'converted',
    });

    setWorkspace((prev) => {
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      const derivedScript = buildScriptFromIdeaItem(idea, newProj.id);
      return {
        ...prev,
        activeProjectId: newProj.id,
        projects: [newProj, ...prev.projects],
        ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
        scripts: [derivedScript, ...currentScripts],
      };
    });
    syncIdeasToCloudBestEffort([updatedIdea]);

    toast.notify({
      title: 'Project Created from Idea',
      message: `"${newProj.title}" is ready in Script Studio with outline, hook, and scenes.`,
      tone: 'success',
    });
    handleNavigate('script-studio');
  };

  // Conversion 2: IDEA -> SCRIPT
  const handleConvertIdeaToScript = (idea: IdeaItem, targetProjectId?: string) => {
    const targetProj = targetProjectId
      ? projects.find((p) => p.id === targetProjectId)
      : null;

    if (!targetProj) {
      handleTurnIdeaIntoProject(idea, false);
      return;
    }

    const scriptPayload = buildScriptPayloadFromIdea(idea);
    const today = getTodayIsoDate();
    const hasExistingScript =
      targetProj.script.hook.trim().length > 0 ||
      targetProj.script.mainBody.trim().length > 0;
    const preservedVersions = hasExistingScript
      ? [
          {
            id: `ver-backup-${Date.now()}`,
            label: `Pre-Idea Backup (${today})`,
            savedAt: today,
            hook: targetProj.script.hook,
            intro: targetProj.script.intro,
            mainBody: targetProj.script.mainBody,
            outro: targetProj.script.outro,
          },
          ...targetProj.script.versions,
        ]
      : targetProj.script.versions;

    const updatedProj: Project = {
      ...targetProj,
      workflowStage: 'Script',
      script: {
        ...scriptPayload,
        versions: preservedVersions,
      },
      updatedAt: today,
      lastAccessedAt: getNowIsoTimestamp(),
    };

    const updatedIdea = recordIdeaConversion(idea, 'script', targetProj.id, targetProj.title, {
      linkedProjectId: targetProj.id,
      status: idea.status === 'draft' ? 'developing' : idea.status,
    });

    const newStudioScript = buildScriptFromIdeaItem(idea, targetProj.id);

    setWorkspace((prev) => {
      const currentScripts = prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects);
      return {
        ...prev,
        activeProjectId: targetProj.id,
        projects: prev.projects.map((p) => (p.id === targetProj.id ? updatedProj : p)),
        ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
        scripts: [newStudioScript, ...currentScripts],
      };
    });
    syncIdeasToCloudBestEffort([updatedIdea]);

    toast.notify({
      title: 'Sent to Script Studio',
      message: `Loaded hook, intro, outline, and CTA into "${targetProj.title}".`,
      tone: 'success',
    });
    handleNavigate('script-studio');
  };

  // Conversion 3: IDEA -> PLANNER
  const handleConvertIdeaToPlanner = (idea: IdeaItem, targetProjectId?: string) => {
    const plannerDraft = buildPlannerItemFromIdea(idea, targetProjectId);
    const newItem: PlannerItem = {
      ...plannerDraft,
      id: `plan-idea-${Date.now()}`,
    };
    const updatedIdea = recordIdeaConversion(idea, 'planner', newItem.id, newItem.title, {
      linkedProjectId: targetProjectId || idea.linkedProjectId || null,
    });

    setWorkspace((prev) => ({
      ...prev,
      plannerItems: [newItem, ...prev.plannerItems],
      ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
    }));
    syncIdeasToCloudBestEffort([updatedIdea]);
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      appwriteDatabaseService.upsertPlannerItem(newItem, newItem.id).catch(() => {
        // Non-fatal
      });
    }

    toast.notify({
      title: 'Added to Content Planner',
      message: `"${newItem.title}" is now scheduled as a Draft milestone.`,
      tone: 'success',
    });
  };

  // Conversion 4: IDEA -> VIDEO STORYBOARD
  const handleConvertIdeaToStoryboard = (idea: IdeaItem, targetProjectId?: string) => {
    const targetProj = targetProjectId
      ? projects.find((p) => p.id === targetProjectId)
      : null;

    if (!targetProj) {
      const newProj = buildProjectFromIdea(idea);
      newProj.workflowStage = 'Production';
      const updatedIdea = recordIdeaConversion(idea, 'storyboard', newProj.id, newProj.title, {
        convertedProjectId: newProj.id,
        linkedProjectId: newProj.id,
        status: 'converted',
      });
      setWorkspace((prev) => ({
        ...prev,
        activeProjectId: newProj.id,
        projects: [newProj, ...prev.projects],
        ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
      }));
      syncIdeasToCloudBestEffort([updatedIdea]);
      toast.notify({
        title: 'Storyboard Created',
        message: `Created "${newProj.title}" with ${newProj.scenes.length} storyboard scenes.`,
        tone: 'success',
      });
      handleNavigate('video-studio');
      return;
    }

    const generatedScenes = buildScenesFromIdea(idea);
    const updatedProj: Project = {
      ...targetProj,
      workflowStage: 'Production',
      scenes: generatedScenes,
      updatedAt: getTodayIsoDate(),
      lastAccessedAt: getNowIsoTimestamp(),
    };
    const updatedIdea = recordIdeaConversion(idea, 'storyboard', targetProj.id, targetProj.title, {
      linkedProjectId: targetProj.id,
    });

    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: targetProj.id,
      projects: prev.projects.map((p) => (p.id === targetProj.id ? updatedProj : p)),
      ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
    }));
    syncIdeasToCloudBestEffort([updatedIdea]);

    toast.notify({
      title: 'Storyboard Ready in Video Studio',
      message: `Built ${generatedScenes.length} scenes inside "${targetProj.title}".`,
      tone: 'success',
    });
    handleNavigate('video-studio');
  };

  // Conversion 5: IDEA -> CONTENT BRIEF
  const handleSaveBriefToProject = (
    idea: IdeaItem,
    briefMarkdown: string,
    targetProjectId?: string
  ) => {
    const targetProj = targetProjectId
      ? projects.find((p) => p.id === targetProjectId)
      : null;

    if (!targetProj) {
      const newProj = buildProjectFromIdea(idea);
      newProj.description = briefMarkdown;
      const updatedIdea = recordIdeaConversion(idea, 'brief', newProj.id, newProj.title, {
        convertedProjectId: newProj.id,
        linkedProjectId: newProj.id,
        status: 'converted',
      });
      setWorkspace((prev) => ({
        ...prev,
        activeProjectId: newProj.id,
        projects: [newProj, ...prev.projects],
        ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
      }));
      syncIdeasToCloudBestEffort([updatedIdea]);
      toast.notify({
        title: 'Content Brief Saved as Project',
        message: `Created project "${newProj.title}" with your structured Content Brief.`,
        tone: 'success',
      });
      return;
    }

    const updatedProj: Project = {
      ...targetProj,
      description: briefMarkdown,
      updatedAt: getTodayIsoDate(),
      lastAccessedAt: getNowIsoTimestamp(),
    };
    const updatedIdea = recordIdeaConversion(idea, 'brief', targetProj.id, targetProj.title, {
      linkedProjectId: targetProj.id,
    });

    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === targetProj.id ? updatedProj : p)),
      ideas: prev.ideas.map((item) => (item.id === idea.id ? updatedIdea : item)),
    }));
    syncIdeasToCloudBestEffort([updatedIdea]);
    toast.notify({
      title: 'Content Brief Attached',
      message: `Updated "${targetProj.title}" description with the generated Content Brief.`,
      tone: 'success',
    });
  };

  // Templates Handler
  const handleUseTemplate = (tpl: TemplateItem) => {
    const newId = `proj-tpl-${Date.now()}`;
    const scenes = Array.from({ length: tpl.sceneCount }, (_, idx) => ({
      id: `scene-tpl-${Date.now()}-${idx + 1}`,
      order: idx + 1,
      title:
        idx === 0
          ? 'Scene 1: High-Retention Hook'
          : idx === tpl.sceneCount - 1
          ? `Scene ${idx + 1}: Call to Action & Wrap`
          : `Scene ${idx + 1}: Core Narrative Beat`,
      narration:
        idx === 0
          ? tpl.sampleHook
          : `Structured narration segment ${idx + 1} for ${tpl.title}.`,
      visualDescription: `${tpl.aspectRatio} composition · ${tpl.intendedUse}`,
      durationSec: 20,
      notes: `Blueprint: ${tpl.category}`,
      captionText: idx === 0 ? tpl.sampleHook : `Key point ${idx + 1}`,
    }));

    const newProj: Project = {
      id: newId,
      title: `${tpl.title} Project`,
      description: tpl.description,
      projectType: tpl.projectType,
      targetAudience: 'Creators & digital professionals',
      objective: tpl.intendedUse,
      primaryPlatform: tpl.platform,
      contentFormat: tpl.contentFormat,
      language: settings.defaults.defaultLanguage,
      tone: 'Polished, authoritative, engaging',
      targetDuration: tpl.targetDuration,
      aspectRatio: tpl.aspectRatio,
      status: 'In Progress',
      workflowStage: 'Script',
      targetDate: '2026-11-20',
      createdAt: '2026-10-24',
      updatedAt: '2026-10-24',
      draftCount: 1,
      completionPercent: 30,
      thumbnailGradient: 'from-violet-600/40 via-indigo-900/50 to-cyan-600/30',
      script: {
        hook: tpl.sampleHook,
        intro: `Blueprint initialized from "${tpl.title}" (${tpl.category}).`,
        mainBody: `1. Core Premise\n2. Visual Proof & Breakdown\n3. Summary & Takeaway`,
        outro: 'Subscribe and explore the linked resource below.',
        versions: [],
      },
      scenes,
      captionStyle: {
        fontSize: 'md',
        position: 'bottom',
        highContrastBg: true,
      },
      design: {
        templateId: tpl.id,
        headline: tpl.title,
        subheadline: tpl.intendedUse,
        ctaLabel: 'Watch Now →',
        aspectRatio: tpl.aspectRatio,
        bgGradient: 'violet-indigo',
        accentColor: '#22D3EE',
        textAlign: 'left',
        fontStyle: 'editorial',
        paddingScale: 'balanced',
      },
      publish: {
        caption: `${tpl.sampleHook} — Created with ${tpl.title} blueprint.`,
        hashtags: ['#CreatorFlow', '#ContentBlueprint'],
        scheduledDate: '2026-11-20',
        scheduledTime: '11:00',
        isConfirmedDate: false,
        publicationStatus: 'Draft',
        checklist: {
          hookVerified: true,
          captionsReviewed: false,
          aspectRatioChecked: true,
          thumbnailSelected: false,
          metadataComplete: true,
        },
      },
      isSampleData: false,
    };

    setWorkspace((prev) => ({
      ...prev,
      activeProjectId: newProj.id,
      projects: [newProj, ...prev.projects],
    }));
    handleNavigate('script-studio');
  };

  // Restore Sample Workspace
  const handleRestoreSampleData = () => {
    const initialConvs = buildInitialConversations(
      INITIAL_ASSISTANT_MESSAGES,
      INITIAL_SAMPLE_PROJECTS[0].id
    );
    const fresh: PersistedWorkspace = {
      projects: INITIAL_SAMPLE_PROJECTS,
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: INITIAL_SAMPLE_IDEAS,
      ideaCollections: INITIAL_SAMPLE_IDEA_COLLECTIONS,
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      campaigns: INITIAL_SAMPLE_CAMPAIGNS,
      schedulingPreferences: DEFAULT_SCHEDULING_PREFERENCES,
      scripts: deriveInitialScriptsFromProjects(INITIAL_SAMPLE_PROJECTS),
      scriptCollections: INITIAL_SCRIPT_COLLECTIONS,
      scriptTemplates: INITIAL_SCRIPT_TEMPLATES,
      savedHooks: [],
      videoProjects: deriveInitialVideoProjectsFromProjects(
        INITIAL_SAMPLE_PROJECTS,
        deriveInitialScriptsFromProjects(INITIAL_SAMPLE_PROJECTS)
      ),
      videoTemplates: INITIAL_VIDEO_TEMPLATES,
      designs: deriveInitialDesignsFromProjects(INITIAL_SAMPLE_PROJECTS),
      designTemplates: INITIAL_DESIGN_TEMPLATES,
      designCollections: INITIAL_DESIGN_COLLECTIONS,
      brandKits: INITIAL_BRAND_KITS,
      colorPalettes: INITIAL_COLOR_PALETTES,
      mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
      mediaFolders: INITIAL_MEDIA_FOLDERS,
      mediaCollections: INITIAL_MEDIA_COLLECTIONS,
      reviewItems: deriveInitialReviewItems(INITIAL_SAMPLE_PROJECTS, {
        plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
        mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
      }),
      reviewChecklistTemplates: INITIAL_REVIEW_CHECKLIST_TEMPLATES,
      publishingHistory: [],
      analyticsSnapshots: [],
      platformAccounts: createDefaultPlatformAccounts(),
      accountGrowthSnapshots: [],
      analyticsImportBatches: [],
      analyticsExperiments: [],
      analyticsGoals: [],
      analyticsAiReports: [],
      analyticsSavedReports: [],
      assistantMessages: INITIAL_ASSISTANT_MESSAGES,
      aiConversations: initialConvs.conversations,
      activeConversationId: initialConvs.activeId,
      aiUsageRecords: [],
      settings: {
        ...INITIAL_USER_SETTINGS,
        localization: {
          ...INITIAL_USER_SETTINGS.localization,
          language: settings.localization.language,
          dateFormat: settings.localization.language === 'ar-SA' ? 'DD/MM/YYYY' : 'MMM DD, YYYY',
        },
        defaults: {
          ...INITIAL_USER_SETTINGS.defaults,
          defaultLanguage: settings.localization.language === 'ar-SA' ? 'Arabic' : 'English',
        },
        onboarding: {
          completed: true,
          mode: 'sample',
          completedAt: getNowIsoTimestamp(),
        },
      },
    };
    setWorkspace(fresh);
    setViewState('populated');
    toast.notify({
      title: isRtl ? 'تمت استعادة البيانات التجريبية' : 'Sample Workspace Restored',
      message: 'Default sample projects, scripts, and studio fixtures are ready.',
      tone: 'info',
    });
  };

  // Stage 10: Review Center & Publishing Workspace Handlers & Best-Effort Cloud Sync
  const syncReviewWorkspaceToCloudBestEffort = (opts: {
    updatedItem?: ReviewContentItem;
    deletedItemId?: string;
    nextReviewItems?: ReviewContentItem[];
    nextTemplates?: ReviewChecklistTemplate[];
    nextHistory?: PublishingHistoryRecord[];
  }) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    if (opts.updatedItem && appwriteDatabaseService.upsertReviewRecord) {
      appwriteDatabaseService
        .upsertReviewRecord(opts.updatedItem, opts.updatedItem.id)
        .catch(() => {
          // Best-effort dedicated table sync; user_settings mirror also persists below
        });
    }
    if (opts.deletedItemId && appwriteDatabaseService.deleteReviewRecord) {
      appwriteDatabaseService.deleteReviewRecord(opts.deletedItemId).catch(() => {});
    }
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        reviewItems: opts.nextReviewItems ?? reviewItems,
        reviewChecklistTemplates: opts.nextTemplates ?? reviewChecklistTemplates,
        publishingHistory: opts.nextHistory ?? publishingHistory,
      })
      .catch(() => {});
  };

  // Stage 11: Analytics Lab Handlers & Best-Effort Cloud Sync
  const syncAnalyticsWorkspaceToCloudBestEffort = (opts: {
    upsertRecord?: {
      id: string;
      recordKind:
        | 'content-snapshot'
        | 'platform-account'
        | 'growth-snapshot'
        | 'experiment'
        | 'goal'
        | 'ai-report'
        | 'saved-report';
      platform: string;
      projectId: string;
      contentId: string;
      title: string;
      source: string;
      recordedAt: string;
      createdAt: string;
      updatedAt: string;
      payload: unknown;
    };
    deleteRecordId?: string;
    nextSnapshots?: ContentAnalyticsSnapshot[];
    nextPlatformAccounts?: PlatformAccountProfile[];
    nextGrowthSnapshots?: AccountGrowthSnapshot[];
    nextImportBatches?: AnalyticsImportBatch[];
    nextExperiments?: AnalyticsExperiment[];
    nextGoals?: AnalyticsGoal[];
    nextAiReports?: AnalyticsAiReportRecord[];
    nextSavedReports?: AnalyticsSavedReport[];
  }) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    if (opts.upsertRecord && appwriteDatabaseService.upsertAnalyticsRecord) {
      appwriteDatabaseService
        .upsertAnalyticsRecord(opts.upsertRecord, opts.upsertRecord.id)
        .catch(() => {});
    }
    if (opts.deleteRecordId && appwriteDatabaseService.deleteAnalyticsRecord) {
      appwriteDatabaseService.deleteAnalyticsRecord(opts.deleteRecordId).catch(() => {});
    }
    appwriteDatabaseService
      .upsertUserSettings(settings, {
        analyticsSnapshots: opts.nextSnapshots ?? analyticsSnapshots,
        platformAccounts: opts.nextPlatformAccounts ?? platformAccounts,
        accountGrowthSnapshots: opts.nextGrowthSnapshots ?? accountGrowthSnapshots,
        analyticsImportBatches: opts.nextImportBatches ?? analyticsImportBatches,
        analyticsExperiments: opts.nextExperiments ?? analyticsExperiments,
        analyticsGoals: opts.nextGoals ?? analyticsGoals,
        analyticsAiReports: opts.nextAiReports ?? analyticsAiReports,
        analyticsSavedReports: opts.nextSavedReports ?? analyticsSavedReports,
      })
      .catch(() => {});
  };

  const handleAddAnalyticsSnapshot = (snapshot: ContentAnalyticsSnapshot) => {
    const nextSnapshots = appendHistoricalSnapshot(analyticsSnapshots, snapshot);
    setWorkspace((prev) => ({
      ...prev,
      analyticsSnapshots: appendHistoricalSnapshot(prev.analyticsSnapshots ?? [], snapshot),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: snapshot.id,
        recordKind: 'content-snapshot',
        platform: snapshot.platform,
        projectId: snapshot.projectId || '',
        contentId: snapshot.contentId,
        title: snapshot.contentTitle,
        source: snapshot.source,
        recordedAt: snapshot.recordedAt,
        createdAt: snapshot.createdAt,
        updatedAt: snapshot.updatedAt,
        payload: snapshot,
      },
      nextSnapshots,
    });
  };

  const handleDeleteAnalyticsSnapshot = (snapshotId: string) => {
    const nextSnapshots = analyticsSnapshots.filter((s) => s.id !== snapshotId);
    setWorkspace((prev) => ({
      ...prev,
      analyticsSnapshots: (prev.analyticsSnapshots ?? []).filter((s) => s.id !== snapshotId),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      deleteRecordId: snapshotId,
      nextSnapshots,
    });
  };

  const handleCommitContentImport = (
    importedSnapshots: ContentAnalyticsSnapshot[],
    batch: AnalyticsImportBatch
  ) => {
    let nextSnapshots = analyticsSnapshots;
    for (const snap of importedSnapshots) {
      nextSnapshots = appendHistoricalSnapshot(nextSnapshots, snap);
    }
    const nextBatches = [batch, ...analyticsImportBatches].slice(0, 50);
    setWorkspace((prev) => {
      let updated = prev.analyticsSnapshots ?? [];
      for (const snap of importedSnapshots) {
        updated = appendHistoricalSnapshot(updated, snap);
      }
      return {
        ...prev,
        analyticsSnapshots: updated,
        analyticsImportBatches: [batch, ...(prev.analyticsImportBatches ?? [])].slice(0, 50),
      };
    });
    if (authUser && getAppwriteConfigStatus().isConfigured && appwriteDatabaseService.upsertAnalyticsRecord) {
      for (const snap of importedSnapshots.slice(0, 100)) {
        appwriteDatabaseService
          .upsertAnalyticsRecord(
            {
              id: snap.id,
              recordKind: 'content-snapshot',
              platform: snap.platform,
              projectId: snap.projectId || '',
              contentId: snap.contentId,
              title: snap.contentTitle,
              source: snap.source,
              recordedAt: snap.recordedAt,
              createdAt: snap.createdAt,
              updatedAt: snap.updatedAt,
              payload: snap,
            },
            snap.id
          )
          .catch(() => {});
      }
    }
    syncAnalyticsWorkspaceToCloudBestEffort({
      nextSnapshots,
      nextImportBatches: nextBatches,
    });
  };

  const handleCommitGrowthImport = (
    importedGrowth: AccountGrowthSnapshot[],
    batch: AnalyticsImportBatch
  ) => {
    const nextGrowth = [...importedGrowth, ...accountGrowthSnapshots];
    const nextBatches = [batch, ...analyticsImportBatches].slice(0, 50);
    setWorkspace((prev) => ({
      ...prev,
      accountGrowthSnapshots: [...importedGrowth, ...(prev.accountGrowthSnapshots ?? [])],
      analyticsImportBatches: [batch, ...(prev.analyticsImportBatches ?? [])].slice(0, 50),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      nextGrowthSnapshots: nextGrowth,
      nextImportBatches: nextBatches,
    });
  };

  const handleUpdatePlatformAccount = (account: PlatformAccountProfile) => {
    const nextAccounts = mergePlatformAccounts([
      ...platformAccounts.filter((p) => p.platform !== account.platform),
      account,
    ]);
    setWorkspace((prev) => ({
      ...prev,
      platformAccounts: mergePlatformAccounts([
        ...(prev.platformAccounts ?? []).filter((p) => p.platform !== account.platform),
        account,
      ]),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: account.id,
        recordKind: 'platform-account',
        platform: account.platform,
        projectId: '',
        contentId: '',
        title: account.displayName || account.handle || account.platform,
        source: 'manual',
        recordedAt: account.updatedAt,
        createdAt: account.updatedAt,
        updatedAt: account.updatedAt,
        payload: account,
      },
      nextPlatformAccounts: nextAccounts,
    });
  };

  const handleAddGrowthSnapshot = (snapshot: AccountGrowthSnapshot) => {
    const nextGrowth = [snapshot, ...accountGrowthSnapshots];
    setWorkspace((prev) => ({
      ...prev,
      accountGrowthSnapshots: [snapshot, ...(prev.accountGrowthSnapshots ?? [])],
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: snapshot.id,
        recordKind: 'growth-snapshot',
        platform: snapshot.platform,
        projectId: '',
        contentId: '',
        title: `${snapshot.platform} followers (${snapshot.recordedAt})`,
        source: snapshot.source,
        recordedAt: snapshot.recordedAt,
        createdAt: snapshot.createdAt,
        updatedAt: snapshot.createdAt,
        payload: snapshot,
      },
      nextGrowthSnapshots: nextGrowth,
    });
  };

  const handleDeleteGrowthSnapshot = (snapshotId: string) => {
    const nextGrowth = accountGrowthSnapshots.filter((g) => g.id !== snapshotId);
    setWorkspace((prev) => ({
      ...prev,
      accountGrowthSnapshots: (prev.accountGrowthSnapshots ?? []).filter(
        (g) => g.id !== snapshotId
      ),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      deleteRecordId: snapshotId,
      nextGrowthSnapshots: nextGrowth,
    });
  };

  const handleSaveAnalyticsExperiment = (experiment: AnalyticsExperiment) => {
    const exists = analyticsExperiments.some((e) => e.id === experiment.id);
    const nextExperiments = exists
      ? analyticsExperiments.map((e) => (e.id === experiment.id ? experiment : e))
      : [experiment, ...analyticsExperiments];
    setWorkspace((prev) => {
      const list = prev.analyticsExperiments ?? [];
      return {
        ...prev,
        analyticsExperiments: list.some((e) => e.id === experiment.id)
          ? list.map((e) => (e.id === experiment.id ? experiment : e))
          : [experiment, ...list],
      };
    });
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: experiment.id,
        recordKind: 'experiment',
        platform: experiment.platform,
        projectId: experiment.projectId || '',
        contentId: '',
        title: experiment.title,
        source: 'manual',
        recordedAt: experiment.startDate,
        createdAt: experiment.createdAt,
        updatedAt: experiment.updatedAt,
        payload: experiment,
      },
      nextExperiments,
    });
  };

  const handleDeleteAnalyticsExperiment = (experimentId: string) => {
    const nextExperiments = analyticsExperiments.filter((e) => e.id !== experimentId);
    setWorkspace((prev) => ({
      ...prev,
      analyticsExperiments: (prev.analyticsExperiments ?? []).filter(
        (e) => e.id !== experimentId
      ),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      deleteRecordId: experimentId,
      nextExperiments,
    });
  };

  const handleSaveAnalyticsGoal = (goal: AnalyticsGoal) => {
    const exists = analyticsGoals.some((g) => g.id === goal.id);
    const nextGoals = exists
      ? analyticsGoals.map((g) => (g.id === goal.id ? goal : g))
      : [goal, ...analyticsGoals];
    setWorkspace((prev) => {
      const list = prev.analyticsGoals ?? [];
      return {
        ...prev,
        analyticsGoals: list.some((g) => g.id === goal.id)
          ? list.map((g) => (g.id === goal.id ? goal : g))
          : [goal, ...list],
      };
    });
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: goal.id,
        recordKind: 'goal',
        platform: goal.platform,
        projectId: goal.projectId || '',
        contentId: '',
        title: goal.title,
        source: goal.useAutoTracking ? 'derived' : 'manual',
        recordedAt: goal.endDate,
        createdAt: goal.createdAt,
        updatedAt: goal.updatedAt,
        payload: goal,
      },
      nextGoals,
    });
  };

  const handleDeleteAnalyticsGoal = (goalId: string) => {
    const nextGoals = analyticsGoals.filter((g) => g.id !== goalId);
    setWorkspace((prev) => ({
      ...prev,
      analyticsGoals: (prev.analyticsGoals ?? []).filter((g) => g.id !== goalId),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      deleteRecordId: goalId,
      nextGoals,
    });
  };

  const handleSaveAnalyticsAiReport = (report: AnalyticsAiReportRecord) => {
    const nextAiReports = [report, ...analyticsAiReports.filter((r) => r.id !== report.id)];
    setWorkspace((prev) => ({
      ...prev,
      analyticsAiReports: [
        report,
        ...(prev.analyticsAiReports ?? []).filter((r) => r.id !== report.id),
      ],
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: report.id,
        recordKind: 'ai-report',
        platform: '',
        projectId: report.linkedProjectId || '',
        contentId: '',
        title: `AI Analysis (${report.focusArea} — ${report.periodLabel})`,
        source: 'ai-analysis',
        recordedAt: report.createdAt,
        createdAt: report.createdAt,
        updatedAt: report.createdAt,
        payload: report,
      },
      nextAiReports,
    });
  };

  const handleDeleteAnalyticsAiReport = (reportId: string) => {
    const nextAiReports = analyticsAiReports.filter((r) => r.id !== reportId);
    setWorkspace((prev) => ({
      ...prev,
      analyticsAiReports: (prev.analyticsAiReports ?? []).filter((r) => r.id !== reportId),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      deleteRecordId: reportId,
      nextAiReports,
    });
  };

  const handleSaveAnalyticsReport = (report: AnalyticsSavedReport) => {
    const nextSavedReports = [report, ...analyticsSavedReports.filter((r) => r.id !== report.id)];
    setWorkspace((prev) => ({
      ...prev,
      analyticsSavedReports: [
        report,
        ...(prev.analyticsSavedReports ?? []).filter((r) => r.id !== report.id),
      ],
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      upsertRecord: {
        id: report.id,
        recordKind: 'saved-report',
        platform: report.platforms.join(', '),
        projectId: report.projectId || '',
        contentId: '',
        title: report.title,
        source: 'report',
        recordedAt: report.createdAt,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
        payload: report,
      },
      nextSavedReports,
    });
  };

  const handleDeleteAnalyticsReport = (reportId: string) => {
    const nextSavedReports = analyticsSavedReports.filter((r) => r.id !== reportId);
    setWorkspace((prev) => ({
      ...prev,
      analyticsSavedReports: (prev.analyticsSavedReports ?? []).filter(
        (r) => r.id !== reportId
      ),
    }));
    syncAnalyticsWorkspaceToCloudBestEffort({
      deleteRecordId: reportId,
      nextSavedReports,
    });
  };

  const handleCreateReviewItemFromProject = (projectId: string) => {
    const project = projects.find((p) => p.id === projectId);
    if (!project) return;
    const base = createReviewItemFromProject(project, {
      scripts,
      videoProjects,
      designs,
      plannerItems,
      mediaAssets,
    });
    const exists = reviewItems.some((ri) => ri.id === base.id);
    const created: ReviewContentItem = exists
      ? {
          ...base,
          id: `rev-${project.id}-${Date.now()}`,
          title: `${project.title} (Review Pass)`,
        }
      : base;

    let nextItems: ReviewContentItem[] = [];
    let nextHistory: PublishingHistoryRecord[] = [];
    setWorkspace((prev) => {
      const current =
        prev.reviewItems ??
        deriveInitialReviewItems(prev.projects, {
          scripts: prev.scripts,
          videoProjects: prev.videoProjects,
          designs: prev.designs,
          plannerItems: prev.plannerItems,
          mediaAssets: prev.mediaAssets,
        });
      nextItems = [created, ...current];
      nextHistory = upsertPublishingHistoryForItem(
        prev.publishingHistory ?? [],
        created,
        project.title
      );
      return {
        ...prev,
        reviewItems: nextItems,
        publishingHistory: nextHistory,
      };
    });
    syncReviewWorkspaceToCloudBestEffort({
      updatedItem: created,
      nextReviewItems: nextItems,
      nextHistory,
    });
  };

  const handleUpdateReviewItem = (updated: ReviewContentItem) => {
    const today = getTodayIsoDate();
    let nextItems: ReviewContentItem[] = [];
    let nextHistory: PublishingHistoryRecord[] = [];
    setWorkspace((prev) => {
      const currentItems =
        prev.reviewItems ??
        deriveInitialReviewItems(prev.projects, {
          scripts: prev.scripts,
          videoProjects: prev.videoProjects,
          designs: prev.designs,
          plannerItems: prev.plannerItems,
          mediaAssets: prev.mediaAssets,
        });
      nextItems = currentItems.map((ri) => (ri.id === updated.id ? updated : ri));
      const proj = prev.projects.find((p) => p.id === updated.projectId);
      nextHistory = upsertPublishingHistoryForItem(
        prev.publishingHistory ?? [],
        updated,
        proj?.title || updated.title
      );

      const activePkg =
        updated.packages[updated.activePackagePlatform] ||
        updated.packages[updated.targetPlatform];

      const mappedProjectStatus: ProjectStatus =
        updated.status === 'Published'
          ? 'Published'
          : updated.status === 'Ready to Publish' || updated.status === 'Approved'
          ? 'Ready to Publish'
          : 'In Progress';

      const mappedPlannerStatus: ProjectStatus =
        updated.status === 'Published'
          ? 'Published'
          : updated.status === 'Ready to Publish' || updated.status === 'Approved'
          ? 'Ready to Publish'
          : 'In Progress';

      const mappedPublicationStatus: Project['publish']['publicationStatus'] =
        updated.status === 'Published'
          ? 'Published (Local Log)'
          : updated.status === 'Ready to Publish'
          ? 'Ready to Publish'
          : 'Draft';

      const nextProjects = prev.projects.map((p) => {
        if (p.id !== updated.projectId) return p;
        return {
          ...p,
          status: mappedProjectStatus,
          workflowStage:
            updated.status === 'Published'
              ? ('Publish' as WorkflowStage)
              : updated.status === 'In Review' ||
                updated.status === 'Changes Requested' ||
                updated.status === 'Approved'
              ? ('Review' as WorkflowStage)
              : p.workflowStage,
          targetDate: updated.plannedPublishDate || p.targetDate,
          publish: {
            ...p.publish,
            caption: activePkg?.caption ?? p.publish.caption,
            hashtags: activePkg?.hashtags ?? p.publish.hashtags,
            scheduledDate: updated.plannedPublishDate ?? p.publish.scheduledDate,
            scheduledTime: updated.plannedPublishTime ?? p.publish.scheduledTime,
            publicationStatus: mappedPublicationStatus,
            selectedMediaAssetIds: Array.from(
              new Set([
                ...(updated.mediaAssetIds || []),
                ...(activePkg?.mediaAssetIds || []),
              ])
            ),
          },
          updatedAt: today,
        };
      });

      const nextPlannerItems = prev.plannerItems.map((pi) => {
        if (pi.id !== updated.plannerItemId && pi.projectId !== updated.projectId) {
          return pi;
        }
        return {
          ...pi,
          status: mappedPlannerStatus,
          plannedDate: updated.plannedPublishDate || pi.plannedDate,
          plannedTime: updated.plannedPublishTime || pi.plannedTime,
          updatedAt: today,
        };
      });

      return {
        ...prev,
        projects: nextProjects,
        plannerItems: nextPlannerItems,
        reviewItems: nextItems,
        publishingHistory: nextHistory,
      };
    });

    syncReviewWorkspaceToCloudBestEffort({
      updatedItem: updated,
      nextReviewItems: nextItems,
      nextHistory,
    });

    const reviewTriggerMap: Partial<
      Record<ReviewContentItem['status'], WorkflowEventPayload['trigger']>
    > = {
      'In Review': 'content_submitted_for_review',
      Approved: 'content_approved',
      'Ready to Publish': 'content_ready_to_publish',
      Published: 'content_published',
    };
    const matchedTrigger = reviewTriggerMap[updated.status];
    if (matchedTrigger) {
      dispatchWorkflowEvent({
        trigger: matchedTrigger,
        entityId: updated.id,
        entityTitle: updated.title,
        projectId: updated.projectId,
        platform: updated.targetPlatform,
        contentType: updated.contentFormat,
        reviewStatus: updated.status,
      });
    }
  };

  const handleDeleteReviewItem = (reviewItemId: string) => {
    let nextItems: ReviewContentItem[] = [];
    setWorkspace((prev) => {
      const current = prev.reviewItems ?? reviewItems;
      nextItems = current.filter((ri) => ri.id !== reviewItemId);
      return {
        ...prev,
        reviewItems: nextItems,
      };
    });
    syncReviewWorkspaceToCloudBestEffort({
      deletedItemId: reviewItemId,
      nextReviewItems: nextItems,
    });
  };

  const handleSaveReviewChecklistTemplate = (template: ReviewChecklistTemplate) => {
    let nextTemplates: ReviewChecklistTemplate[] = [];
    setWorkspace((prev) => {
      const current = prev.reviewChecklistTemplates ?? INITIAL_REVIEW_CHECKLIST_TEMPLATES;
      const exists = current.some((t) => t.id === template.id);
      nextTemplates = exists
        ? current.map((t) => (t.id === template.id ? template : t))
        : [...current, template];
      return {
        ...prev,
        reviewChecklistTemplates: nextTemplates,
      };
    });
    syncReviewWorkspaceToCloudBestEffort({ nextTemplates });
  };

  const handleSyncReviewScheduleToPlanner = (
    item: ReviewContentItem,
    date: string,
    time: string
  ) => {
    const today = getTodayIsoDate();
    setWorkspace((prev) => {
      const match = prev.plannerItems.find(
        (pi) => pi.id === item.plannerItemId || pi.projectId === item.projectId
      );
      if (match) {
        return {
          ...prev,
          plannerItems: prev.plannerItems.map((pi) =>
            pi.id === match.id
              ? { ...pi, plannedDate: date, plannedTime: time, updatedAt: today }
              : pi
          ),
        };
      }
      const proj = prev.projects.find((p) => p.id === item.projectId);
      const newPlannerItem: PlannerItem = normalizePlannerItem({
        id: `plan-rev-${Date.now()}`,
        projectId: item.projectId,
        title: item.title,
        objective: proj?.objective || 'Scheduled from Review & Publish Workspace',
        platform: proj?.primaryPlatform || 'YouTube',
        contentFormat: item.contentFormat,
        plannedDate: date,
        plannedTime: time || '10:00',
        isConfirmedDate: true,
        status: item.status === 'Published' ? 'Published' : 'Ready to Publish',
        weekLabel: date,
        notes: item.reviewNotes || '',
        isSampleData: false,
        createdAt: today,
        updatedAt: today,
      });
      return {
        ...prev,
        plannerItems: [newPlannerItem, ...prev.plannerItems],
      };
    });
  };

  // Stage 8: Design Studio Handlers & Best-Effort Cloud Sync
  const syncDesignStudioToCloudBestEffort = (opts: {
    designProjects?: DesignProject[];
    designTemplates?: DesignTemplate[];
    designCollections?: DesignCollection[];
    brandKits?: BrandKit[];
    colorPalettes?: CustomColorPalette[];
  }) => {
    if (!authUser || !getAppwriteConfigStatus().isConfigured) return;
    appwriteDatabaseService.upsertUserSettings(settings, opts).catch(() => {
      // Guest/local state already saved cleanly; cloud sync remains best-effort
    });
  };

  const handleCreateDesignProject = (design: DesignProject) => {
    const normalized = normalizeDesignProject(design);
    let nextDesigns: DesignProject[] = [];
    setWorkspace((prev) => {
      const current = prev.designs ?? deriveInitialDesignsFromProjects(prev.projects);
      nextDesigns = [normalized, ...current];
      return {
        ...prev,
        designs: nextDesigns,
        projects: normalized.projectId
          ? prev.projects.map((p) =>
              p.id === normalized.projectId ? syncDesignToStudioProject(normalized, p) : p
            )
          : prev.projects,
      };
    });
    syncDesignStudioToCloudBestEffort({ designProjects: nextDesigns });
  };

  const handleSaveDesignProject = (design: DesignProject) => {
    const normalized = normalizeDesignProject(design);
    let nextDesigns: DesignProject[] = [];
    setWorkspace((prev) => {
      const current = prev.designs ?? deriveInitialDesignsFromProjects(prev.projects);
      const exists = current.some((d) => d.id === normalized.id);
      nextDesigns = exists
        ? current.map((d) => (d.id === normalized.id ? normalized : d))
        : [normalized, ...current];
      return {
        ...prev,
        designs: nextDesigns,
        projects: normalized.projectId
          ? prev.projects.map((p) =>
              p.id === normalized.projectId ? syncDesignToStudioProject(normalized, p) : p
            )
          : prev.projects,
      };
    });
    syncDesignStudioToCloudBestEffort({ designProjects: nextDesigns });
    if (normalized.status === 'completed') {
      dispatchWorkflowEvent({
        trigger: 'design_approved',
        entityId: normalized.id,
        entityTitle: normalized.title,
        projectId: normalized.projectId ?? null,
        platform: normalized.platform,
        contentType: normalized.category,
        tags: normalized.tags,
      });
    }
  };

  const handleDeleteDesignProject = (designId: string) => {
    let nextDesigns: DesignProject[] = [];
    setWorkspace((prev) => {
      const current = prev.designs ?? deriveInitialDesignsFromProjects(prev.projects);
      nextDesigns = current.filter((d) => d.id !== designId);
      return { ...prev, designs: nextDesigns };
    });
    syncDesignStudioToCloudBestEffort({ designProjects: nextDesigns });
  };

  const handleSaveDesignTemplate = (tpl: DesignTemplate) => {
    let nextTemplates: DesignTemplate[] = [];
    setWorkspace((prev) => {
      const current = mergeBuiltInDesignTemplates(prev.designTemplates);
      const exists = current.some((t) => t.id === tpl.id);
      nextTemplates = exists
        ? current.map((t) => (t.id === tpl.id ? tpl : t))
        : [tpl, ...current];
      return { ...prev, designTemplates: nextTemplates };
    });
    syncDesignStudioToCloudBestEffort({ designTemplates: nextTemplates });
  };

  const handleDeleteDesignTemplate = (templateId: string) => {
    let nextTemplates: DesignTemplate[] = [];
    let nextDesigns: DesignProject[] = [];
    setWorkspace((prev) => {
      const safe = removeDesignTemplateSafely(
        mergeBuiltInDesignTemplates(prev.designTemplates),
        prev.designs ?? deriveInitialDesignsFromProjects(prev.projects),
        templateId
      );
      nextTemplates = safe.templates;
      nextDesigns = safe.designs;
      return { ...prev, designTemplates: nextTemplates, designs: nextDesigns };
    });
    syncDesignStudioToCloudBestEffort({
      designTemplates: nextTemplates,
      designProjects: nextDesigns,
    });
  };

  const handleCreateDesignCollection = (collection: DesignCollection) => {
    let nextCols: DesignCollection[] = [];
    setWorkspace((prev) => {
      nextCols = [collection, ...(prev.designCollections ?? INITIAL_DESIGN_COLLECTIONS)];
      return { ...prev, designCollections: nextCols };
    });
    syncDesignStudioToCloudBestEffort({ designCollections: nextCols });
  };

  const handleUpdateDesignCollection = (
    collectionId: string,
    name: string,
    description: string
  ) => {
    let nextCols: DesignCollection[] = [];
    setWorkspace((prev) => {
      nextCols = (prev.designCollections ?? INITIAL_DESIGN_COLLECTIONS).map((c) =>
        c.id === collectionId
          ? { ...c, name, description, updatedAt: getTodayIsoDate() }
          : c
      );
      return { ...prev, designCollections: nextCols };
    });
    syncDesignStudioToCloudBestEffort({ designCollections: nextCols });
  };

  const handleDeleteDesignCollection = (collectionId: string) => {
    let nextCols: DesignCollection[] = [];
    let nextDesigns: DesignProject[] = [];
    setWorkspace((prev) => {
      const safe = removeDesignCollectionSafely(
        prev.designCollections ?? INITIAL_DESIGN_COLLECTIONS,
        prev.designs ?? deriveInitialDesignsFromProjects(prev.projects),
        collectionId
      );
      nextCols = safe.collections;
      nextDesigns = safe.designs;
      return { ...prev, designCollections: nextCols, designs: nextDesigns };
    });
    syncDesignStudioToCloudBestEffort({
      designCollections: nextCols,
      designProjects: nextDesigns,
    });
  };

  const handleSaveBrandKit = (kit: BrandKit) => {
    let nextKits: BrandKit[] = [];
    setWorkspace((prev) => {
      const current = prev.brandKits ?? INITIAL_BRAND_KITS;
      const exists = current.some((k) => k.id === kit.id);
      nextKits = exists ? current.map((k) => (k.id === kit.id ? kit : k)) : [kit, ...current];
      return { ...prev, brandKits: nextKits };
    });
    syncDesignStudioToCloudBestEffort({ brandKits: nextKits });
  };

  const handleDeleteBrandKit = (kitId: string) => {
    let nextKits: BrandKit[] = [];
    let nextDesigns: DesignProject[] = [];
    setWorkspace((prev) => {
      const safe = removeBrandKitSafely(
        prev.brandKits ?? INITIAL_BRAND_KITS,
        prev.designs ?? deriveInitialDesignsFromProjects(prev.projects),
        kitId
      );
      nextKits = safe.brandKits;
      nextDesigns = safe.designs;
      return { ...prev, brandKits: nextKits, designs: nextDesigns };
    });
    syncDesignStudioToCloudBestEffort({
      brandKits: nextKits,
      designProjects: nextDesigns,
    });
  };

  const handleCreateColorPalette = (palette: CustomColorPalette) => {
    let nextPalettes: CustomColorPalette[] = [];
    setWorkspace((prev) => {
      nextPalettes = [palette, ...(prev.colorPalettes ?? INITIAL_COLOR_PALETTES)];
      return { ...prev, colorPalettes: nextPalettes };
    });
    syncDesignStudioToCloudBestEffort({ colorPalettes: nextPalettes });
  };

  const handleDeleteColorPalette = (paletteId: string) => {
    let nextPalettes: CustomColorPalette[] = [];
    setWorkspace((prev) => {
      nextPalettes = (prev.colorPalettes ?? INITIAL_COLOR_PALETTES).filter(
        (p) => p.id !== paletteId
      );
      return { ...prev, colorPalettes: nextPalettes };
    });
    syncDesignStudioToCloudBestEffort({ colorPalettes: nextPalettes });
  };

  const handleSaveRenderedDesignToMedia = async (
    design: DesignProject,
    blob: Blob,
    filename: string
  ): Promise<void> => {
    const file = new File([blob], filename, { type: 'image/png' });
    const sizeKb = Math.max(1, Math.round(blob.size / 1024));
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;

    const sha256Hash = await computeFileSha256(file);
    const localBlobKey = createMediaId('mblob');
    const savedLocal = await saveLocalMediaBlob(
      localBlobKey,
      blob,
      filename,
      'image/png'
    );

    // Upload real PNG to Appwrite Storage when authenticated & configured
    if (authUser && getAppwriteConfigStatus().isConfigured) {
      try {
        const uploaded = await appwriteStorageService.uploadAssetFile({
          file,
          assetPurpose: design.category === 'YouTube Thumbnail' ? 'thumbnail' : 'media',
          assignedProjectId: design.projectId || undefined,
          sha256Hash,
          width: design.width,
          height: design.height,
          durationOrDimensions: `${design.width}×${design.height}`,
        });
        setWorkspace((prev) => ({
          ...prev,
          mediaAssets: [
            {
              ...uploaded,
              durationOrDimensions: `${design.width}×${design.height}`,
              width: design.width,
              height: design.height,
              sha256Hash,
              localBlobKey: savedLocal.ok ? localBlobKey : undefined,
            },
            ...prev.mediaAssets,
          ],
        }));
        toast.notify({
          title: 'Saved to Cloud Media Library',
          message: `"${filename}" (${sizeLabel}) uploaded to Appwrite Storage and added to Media Library.`,
          tone: 'success',
        });
        return;
      } catch {
        // Fall through cleanly to local IndexedDB Media Library storage so export is never lost
      }
    }

    // Guest Mode / offline local Media Library save (binary stored in IndexedDB, never bloated in localStorage)
    const nowIso = getNowIsoTimestamp();
    const localAsset: ExtendedMediaAsset = {
      id: `media-design-${Date.now()}`,
      name: `${design.title} (${filename})`,
      originalFileName: filename,
      category: 'image',
      assetPurpose: design.category === 'YouTube Thumbnail' ? 'thumbnail' : 'media',
      formatLabel: savedLocal.ok ? 'PNG · Local Browser IndexedDB' : 'PNG',
      mimeType: 'image/png',
      sizeBytes: blob.size,
      sizeLabel,
      width: design.width,
      height: design.height,
      durationOrDimensions: `${design.width}×${design.height}`,
      sha256Hash,
      localBlobKey: savedLocal.ok ? localBlobKey : undefined,
      storageProvider: savedLocal.ok ? 'local-indexeddb' : 'metadata-only',
      createdAt: getTodayIsoDate(),
      updatedAt: nowIso,
      assignedProjectId: design.projectId || undefined,
      associatedDesignIds: [design.id],
      previewTint: 'from-violet-600/30 to-cyan-600/30',
      isSampleData: false,
    };
    setWorkspace((prev) => ({
      ...prev,
      mediaAssets: [localAsset, ...prev.mediaAssets],
    }));
    toast.notify({
      title: 'Saved to Media Library',
      message: `"${design.title}" (${design.width}×${design.height} PNG, ${sizeLabel}) added to Media Library.`,
      tone: 'success',
    });
  };

  // ---------------------------------------------------------------------------
  // Phase 13: Productivity Hub Handlers, Workflow Engine & Cloud Sync Helpers
  // ---------------------------------------------------------------------------

  const syncProductivityRecordToCloudBestEffort = (params: {
    recordKind: ProductivityRecordKind;
    id: string;
    title: string;
    status?: string;
    projectId?: string | null;
    campaignId?: string | null;
    payload: unknown;
    createdAt?: string;
    updatedAt?: string;
  }) => {
    const shouldAutoSync = settings.privacy?.autoSyncWhenAuthenticated !== false;
    if (!authUser || !getAppwriteConfigStatus().isConfigured || !shouldAutoSync) {
      if (authUser) setPendingSyncOpsCount((n) => n + 1);
      return;
    }
    const nowIso = getNowIsoTimestamp();
    appwriteDatabaseService
      .upsertProductivityRecord(
        {
          id: params.id,
          recordKind: params.recordKind,
          title: params.title,
          status: params.status || 'active',
          projectId: params.projectId || '',
          campaignId: params.campaignId || '',
          payload: params.payload,
          createdAt: params.createdAt || nowIso,
          updatedAt: params.updatedAt || nowIso,
          clientLegacyId: params.id,
        },
        params.id
      )
      .catch(() => {
        setPendingSyncOpsCount((n) => n + 1);
      });
  };

  const deleteProductivityRecordFromCloudBestEffort = (recordId: string) => {
    const shouldAutoSync = settings.privacy?.autoSyncWhenAuthenticated !== false;
    if (!authUser || !getAppwriteConfigStatus().isConfigured || !shouldAutoSync) return;
    appwriteDatabaseService.deleteProductivityRecord(recordId).catch(() => {
      // Non-fatal if record existed only locally
    });
  };

  const dispatchWorkflowEvent = (
    event: WorkflowEventPayload,
    mode: 'event' | 'manual' = 'event',
    targetWorkflowId?: string
  ) => {
    let executedCount = 0;
    let tasksCreatedCount = 0;

    setWorkspace((prev) => {
      const currentWorkflows = prev.workflowAutomations ?? [];
      const currentExecutions = prev.workflowExecutions ?? [];
      if (currentWorkflows.length === 0) return prev;

      const bundle = executeWorkflowsForEvent({
        workflows: currentWorkflows,
        existingExecutions: currentExecutions,
        event,
        mode,
        targetWorkflowId,
      });

      if (bundle.executions.length === 0) return prev;

      executedCount = bundle.executions.filter((e) => e.status === 'success').length;
      tasksCreatedCount = bundle.tasksToAdd.length;

      let nextTasks = [...bundle.tasksToAdd, ...(prev.creatorTasks ?? [])];
      if (bundle.taskStatusUpdates.length > 0) {
        const nowIso = getNowIsoTimestamp();
        for (const upd of bundle.taskStatusUpdates) {
          nextTasks = nextTasks.map((t) =>
            t.projectId === upd.projectId && t.status !== 'Completed'
              ? {
                  ...t,
                  status: upd.targetStatus,
                  completedAt: upd.targetStatus === 'Completed' ? nowIso : t.completedAt,
                  updatedAt: nowIso,
                }
              : t
          );
        }
      }

      let nextProjects = prev.projects;
      if (bundle.projectNotesToAdd.length > 0 || bundle.projectStatusChanges.length > 0) {
        const today = getTodayIsoDate();
        nextProjects = prev.projects.map((p) => {
          let updatedProj = p;
          for (const noteOp of bundle.projectNotesToAdd) {
            if (noteOp.projectId === p.id) {
              const prefix = updatedProj.description ? `${updatedProj.description}\n\n` : '';
              updatedProj = {
                ...updatedProj,
                description: `${prefix}[Workflow Note] ${noteOp.note}`,
                updatedAt: today,
              };
            }
          }
          for (const statusOp of bundle.projectStatusChanges) {
            if (statusOp.projectId === p.id) {
              updatedProj = {
                ...updatedProj,
                status: statusOp.status,
                updatedAt: today,
              };
            }
          }
          return updatedProj;
        });
      }

      const addedPlannerItems: PlannerItem[] = bundle.plannerItemsToAdd.map((item) => {
        const nowIso = getNowIsoTimestamp();
        return {
          id: createProductivityId('plan'),
          projectId: item.projectId || undefined,
          title: item.title,
          objective: 'Added by Workflow Automation',
          platform: item.platform,
          contentFormat: 'Long-form Video',
          status: 'Draft',
          plannedDate: item.scheduledDate,
          plannedTime: '14:00',
          isConfirmedDate: false,
          weekLabel: 'Upcoming',
          notes: item.notes,
          isSampleData: false,
          tags: ['workflow-automation'],
          priority: 'medium',
          checklist: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
      });

      const nextExecutions = [...bundle.executions, ...currentExecutions].slice(0, 120);
      const nextNotifications = [
        ...bundle.notificationsToAdd,
        ...(prev.creatorNotifications ?? []),
      ].slice(0, 80);

      for (const createdTask of bundle.tasksToAdd) {
        syncProductivityRecordToCloudBestEffort({
          recordKind: 'task',
          id: createdTask.id,
          title: createdTask.title,
          status: createdTask.status,
          projectId: createdTask.projectId,
          campaignId: createdTask.campaignId,
          payload: createdTask,
          createdAt: createdTask.createdAt,
          updatedAt: createdTask.updatedAt,
        });
      }
      for (const execRec of bundle.executions) {
        syncProductivityRecordToCloudBestEffort({
          recordKind: 'workflow-execution',
          id: execRec.id,
          title: execRec.workflowName,
          status: execRec.status,
          payload: execRec,
          createdAt: execRec.executedAt,
          updatedAt: execRec.executedAt,
        });
      }

      return {
        ...prev,
        projects: nextProjects,
        plannerItems:
          addedPlannerItems.length > 0
            ? [...addedPlannerItems, ...prev.plannerItems]
            : prev.plannerItems,
        creatorTasks: nextTasks,
        workflowAutomations: bundle.updatedWorkflows,
        workflowExecutions: nextExecutions,
        creatorNotifications: nextNotifications,
      };
    });

    if (mode === 'manual') {
      toast.notify({
        title: executedCount > 0 ? 'Workflow Executed' : 'Workflow Checked',
        message:
          executedCount > 0
            ? `Completed ${executedCount} workflow run(s)${tasksCreatedCount > 0 ? ` and created ${tasksCreatedCount} task(s)` : ''}.`
            : 'Workflow finished with no new actions (check execution history for details).',
        tone: executedCount > 0 ? 'success' : 'info',
      });
    } else if (executedCount > 0) {
      toast.notify({
        title: 'Automation Ran',
        message: `${executedCount} workflow rule(s) ran for "${event.entityTitle}".`,
        tone: 'info',
        durationMs: 3500,
      });
    }
  };

  const handleQuickAddCreatorTask = (input: {
    title: string;
    priority: CreatorTaskPriority;
    category: CreatorTaskCategory;
    dueDate?: string;
    projectId?: string | null;
  }) => {
    const task = createCreatorTask({
      title: input.title,
      priority: input.priority,
      category: input.category,
      dueDate: input.dueDate,
      projectId: input.projectId ?? null,
    });
    setWorkspace((prev) => ({
      ...prev,
      creatorTasks: [task, ...(prev.creatorTasks ?? [])],
    }));
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'task',
      id: task.id,
      title: task.title,
      status: task.status,
      projectId: task.projectId,
      campaignId: task.campaignId,
      payload: task,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    });
    toast.notify({
      title: 'Task Added',
      message: `"${task.title}" added to Task Manager.`,
      tone: 'success',
      durationMs: 2800,
    });
  };

  const handleUpsertCreatorTask = (task: CreatorTask) => {
    let becameCompleted = false;
    setWorkspace((prev) => {
      const current = prev.creatorTasks ?? [];
      const existing = current.find((t) => t.id === task.id);
      if (task.status === 'Completed' && existing?.status !== 'Completed') {
        becameCompleted = true;
      }
      const next = existing
        ? current.map((t) => (t.id === task.id ? task : t))
        : [task, ...current];
      return {
        ...prev,
        creatorTasks: next,
      };
    });
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'task',
      id: task.id,
      title: task.title,
      status: task.status,
      projectId: task.projectId,
      campaignId: task.campaignId,
      payload: task,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    });
    if (becameCompleted) {
      dispatchWorkflowEvent({
        trigger: 'task_completed',
        entityId: task.id,
        entityTitle: task.title,
        projectId: task.projectId ?? null,
        campaignId: task.campaignId ?? null,
        taskPriority: task.priority,
        tags: task.tags,
      });
    }
  };

  const handleDeleteCreatorTask = (taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      creatorTasks: (prev.creatorTasks ?? []).filter((t) => t.id !== taskId),
    }));
    deleteProductivityRecordFromCloudBestEffort(taskId);
  };

  const handleToggleCreatorTaskComplete = (taskId: string) => {
    const existing = creatorTasks.find((t) => t.id === taskId);
    if (!existing) return;
    const nowIso = getNowIsoTimestamp();
    const nextStatus: CreatorTaskStatus =
      existing.status === 'Completed' ? 'To Do' : 'Completed';
    handleUpsertCreatorTask({
      ...existing,
      status: nextStatus,
      completedAt: nextStatus === 'Completed' ? nowIso : undefined,
      updatedAt: nowIso,
    });
  };

  const handleBulkUpdateTaskStatus = (taskIds: string[], status: CreatorTaskStatus) => {
    const idSet = new Set(taskIds);
    const nowIso = getNowIsoTimestamp();
    const updatedRecords: CreatorTask[] = [];
    setWorkspace((prev) => ({
      ...prev,
      creatorTasks: (prev.creatorTasks ?? []).map((t) => {
        if (!idSet.has(t.id)) return t;
        const nextTask: CreatorTask = {
          ...t,
          status,
          completedAt: status === 'Completed' ? t.completedAt || nowIso : undefined,
          updatedAt: nowIso,
        };
        updatedRecords.push(nextTask);
        return nextTask;
      }),
    }));
    for (const t of updatedRecords) {
      syncProductivityRecordToCloudBestEffort({
        recordKind: 'task',
        id: t.id,
        title: t.title,
        status: t.status,
        projectId: t.projectId,
        campaignId: t.campaignId,
        payload: t,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      });
    }
  };

  const handleGenerateRecurringTasks = (): string => {
    const res = generateDeterministicRecurringTasks(creatorTasks, getTodayIsoDate(), 7);
    if (res.generatedTasks.length > 0 || Object.keys(res.updatedParents).length > 0) {
      const nowIso = getNowIsoTimestamp();
      setWorkspace((prev) => {
        const updatedExisting = (prev.creatorTasks ?? []).map((t) => {
          const lastGen = res.updatedParents[t.id];
          if (!lastGen || !t.recurrence) return t;
          return {
            ...t,
            recurrence: { ...t.recurrence, lastGeneratedDate: lastGen },
            updatedAt: nowIso,
          };
        });
        return {
          ...prev,
          creatorTasks: [...res.generatedTasks, ...updatedExisting],
        };
      });
      for (const task of res.generatedTasks) {
        syncProductivityRecordToCloudBestEffort({
          recordKind: 'task',
          id: task.id,
          title: task.title,
          status: task.status,
          projectId: task.projectId,
          campaignId: task.campaignId,
          payload: task,
          createdAt: task.createdAt,
          updatedAt: task.updatedAt,
        });
      }
    }
    return res.notice;
  };

  const handleUpsertWorkflow = (workflow: WorkflowAutomation) => {
    setWorkspace((prev) => {
      const current = prev.workflowAutomations ?? [];
      const exists = current.some((w) => w.id === workflow.id);
      return {
        ...prev,
        workflowAutomations: exists
          ? current.map((w) => (w.id === workflow.id ? workflow : w))
          : [workflow, ...current],
      };
    });
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'workflow',
      id: workflow.id,
      title: workflow.name,
      status: workflow.enabled ? 'enabled' : 'disabled',
      payload: workflow,
      createdAt: workflow.createdAt,
      updatedAt: workflow.updatedAt,
    });
  };

  const handleDeleteWorkflow = (workflowId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      workflowAutomations: (prev.workflowAutomations ?? []).filter((w) => w.id !== workflowId),
    }));
    deleteProductivityRecordFromCloudBestEffort(workflowId);
  };

  const handleManualRunWorkflow = (workflowId: string, projectId?: string) => {
    const wf = workflowAutomations.find((w) => w.id === workflowId);
    if (!wf) return;
    const targetProject =
      (projectId ? projects.find((p) => p.id === projectId) : activeProject) || projects[0];
    dispatchWorkflowEvent(
      {
        trigger: wf.trigger,
        entityId: targetProject?.id || `manual-${workflowId}`,
        entityTitle: targetProject?.title || wf.name,
        projectId: targetProject?.id ?? null,
        platform: targetProject?.primaryPlatform,
        contentType: targetProject?.contentFormat,
        projectStatus: targetProject?.status,
        tags: targetProject?.tags,
        eventStamp: String(Date.now()),
      },
      'manual',
      workflowId
    );
  };

  const handleUpsertRepurposedItem = (item: RepurposedContentItem) => {
    setWorkspace((prev) => {
      const current = prev.repurposedItems ?? [];
      const exists = current.some((r) => r.id === item.id);
      return {
        ...prev,
        repurposedItems: exists
          ? current.map((r) => (r.id === item.id ? item : r))
          : [item, ...current],
      };
    });
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'repurposed-content',
      id: item.id,
      title: item.title,
      status: item.provenance,
      projectId: item.sourceProjectId,
      campaignId: item.campaignId,
      payload: item,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  };

  const handleDeleteRepurposedItem = (id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      repurposedItems: (prev.repurposedItems ?? []).filter((r) => r.id !== id),
    }));
    deleteProductivityRecordFromCloudBestEffort(id);
  };

  const handleUpsertCreatorCampaign = (campaign: CreatorCampaign) => {
    setWorkspace((prev) => {
      const current = prev.creatorCampaigns ?? [];
      const exists = current.some((c) => c.id === campaign.id);
      return {
        ...prev,
        creatorCampaigns: exists
          ? current.map((c) => (c.id === campaign.id ? campaign : c))
          : [campaign, ...current],
      };
    });
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'campaign',
      id: campaign.id,
      title: campaign.name,
      status: campaign.status,
      campaignId: campaign.id,
      payload: campaign,
      createdAt: campaign.createdAt,
      updatedAt: campaign.updatedAt,
    });
  };

  const handleDeleteCreatorCampaign = (campaignId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      creatorCampaigns: (prev.creatorCampaigns ?? []).filter((c) => c.id !== campaignId),
    }));
    deleteProductivityRecordFromCloudBestEffort(campaignId);
  };

  const handleUpsertKnowledgeNote = (note: KnowledgeNote) => {
    setWorkspace((prev) => {
      const current = prev.knowledgeNotes ?? [];
      const exists = current.some((n) => n.id === note.id);
      return {
        ...prev,
        knowledgeNotes: exists
          ? current.map((n) => (n.id === note.id ? note : n))
          : [note, ...current],
      };
    });
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'knowledge-note',
      id: note.id,
      title: note.title,
      status: note.isArchived ? 'archived' : note.verificationStatus,
      projectId: note.linkedProjectIds[0] ?? null,
      campaignId: note.linkedCampaignIds[0] ?? null,
      payload: note,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
    });
  };

  const handleDeleteKnowledgeNote = (noteId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      knowledgeNotes: (prev.knowledgeNotes ?? []).filter((n) => n.id !== noteId),
    }));
    deleteProductivityRecordFromCloudBestEffort(noteId);
  };

  const handleAddKnowledgeFolder = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const nowIso = getNowIsoTimestamp();
    const folder: KnowledgeFolder = {
      id: createProductivityId('kfolder'),
      name: trimmed,
      color: 'cyan',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setWorkspace((prev) => ({
      ...prev,
      knowledgeFolders: [...(prev.knowledgeFolders ?? INITIAL_KNOWLEDGE_FOLDERS), folder],
    }));
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'knowledge-folder',
      id: folder.id,
      title: folder.name,
      status: 'active',
      payload: folder,
      createdAt: folder.createdAt,
      updatedAt: folder.updatedAt,
    });
  };

  const handleConvertKnowledgeNote = (
    note: KnowledgeNote,
    target: 'idea' | 'project' | 'script-brief' | 'planner' | 'task'
  ) => {
    if (target === 'idea') {
      const idea = convertNoteToIdea(note);
      setWorkspace((prev) => ({ ...prev, ideas: [idea, ...prev.ideas] }));
      syncIdeasToCloudBestEffort([idea]);
      toast.notify({
        title: 'Converted to Idea Lab',
        message: `"${note.title}" saved as a new Idea in Idea Lab.`,
        tone: 'success',
      });
    } else if (target === 'project') {
      const proj = convertNoteToProject(note, getTodayIsoDate());
      setWorkspace((prev) => ({
        ...prev,
        activeProjectId: proj.id,
        projects: [proj, ...prev.projects],
      }));
      toast.notify({
        title: 'Converted to Project',
        message: `"${note.title}" created as a new Project.`,
        tone: 'success',
      });
    } else if (target === 'script-brief') {
      const script = convertNoteToScriptBrief(note);
      setWorkspace((prev) => ({
        ...prev,
        scripts: [script, ...(prev.scripts ?? deriveInitialScriptsFromProjects(prev.projects))],
      }));
      toast.notify({
        title: 'Converted to Script Brief',
        message: `"${script.title}" added to Script Studio.`,
        tone: 'success',
      });
    } else if (target === 'planner') {
      const plannerItem = convertNoteToPlannerItem(note, getTodayIsoDate());
      setWorkspace((prev) => ({
        ...prev,
        plannerItems: [plannerItem, ...prev.plannerItems],
      }));
      toast.notify({
        title: 'Converted to Content Planner',
        message: `"${note.title}" scheduled in Content Planner.`,
        tone: 'success',
      });
    } else {
      const task = convertNoteToTask(note);
      handleUpsertCreatorTask(task);
      toast.notify({
        title: 'Converted to Task',
        message: `"${task.title}" added to Task Manager.`,
        tone: 'success',
      });
    }
  };

  const handleConfirmProductivityAiAction = (
    action: AiProductivityAssistResponse['suggestedActions'][number]
  ) => {
    if (action.actionType === 'create-planner-item') {
      const nowIso = getNowIsoTimestamp();
      const plannerItem: PlannerItem = {
        id: createProductivityId('plan'),
        projectId: action.relatedProjectId || undefined,
        title: action.title,
        objective: action.description,
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        status: 'Draft',
        plannedDate: action.dueDate || addDaysToIsoDate(getTodayIsoDate(), 2),
        plannedTime: '14:00',
        isConfirmedDate: false,
        weekLabel: 'Upcoming',
        notes: `${action.description}\n[Confirmed from Smart Productivity Assistant]`,
        isSampleData: false,
        tags: ['ai-suggested-confirmed'],
        priority: action.priority === 'Urgent' || action.priority === 'High' ? 'high' : 'medium',
        checklist: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setWorkspace((prev) => ({
        ...prev,
        plannerItems: [plannerItem, ...prev.plannerItems],
      }));
      toast.notify({
        title: 'Planner Item Created',
        message: `Confirmed and added "${action.title}" to Content Planner.`,
        tone: 'success',
      });
      return;
    }

    const mappedCategory: CreatorTaskCategory =
      action.actionType === 'repurpose-content'
        ? 'Repurposing'
        : action.actionType === 'review-content'
        ? 'Review'
        : 'Planning';

    const task = createCreatorTask({
      title: action.title,
      description: `${action.description}\n[Confirmed from Smart Productivity Assistant]`,
      priority: action.priority || 'Medium',
      category: mappedCategory,
      dueDate: action.dueDate || addDaysToIsoDate(getTodayIsoDate(), 1),
      projectId: action.relatedProjectId ?? null,
    });
    handleUpsertCreatorTask(task);
    toast.notify({
      title: 'Task Created',
      message: `Confirmed and added "${task.title}" to Task Manager.`,
      tone: 'success',
    });
  };

  const handleUpsertProductivityTemplate = (template: ProductivityTemplate) => {
    setWorkspace((prev) => {
      const current = mergeBuiltInProductivityTemplates(prev.productivityTemplates);
      const exists = current.some((t) => t.id === template.id);
      return {
        ...prev,
        productivityTemplates: exists
          ? current.map((t) => (t.id === template.id ? template : t))
          : [template, ...current],
      };
    });
    syncProductivityRecordToCloudBestEffort({
      recordKind: 'productivity-template',
      id: template.id,
      title: template.name,
      status: template.isBuiltIn ? 'built-in' : 'custom',
      payload: template,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    });
  };

  const handleDeleteProductivityTemplate = (templateId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      productivityTemplates: (prev.productivityTemplates ?? INITIAL_PRODUCTIVITY_TEMPLATES).filter(
        (t) => t.id !== templateId || t.isBuiltIn
      ),
    }));
    deleteProductivityRecordFromCloudBestEffort(templateId);
  };

  const handleApplyProductivityTemplate = (
    templateId: string,
    projectId?: string | null,
    campaignId?: string | null
  ) => {
    const tpl = productivityTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    const today = getTodayIsoDate();
    const createdTasks: CreatorTask[] = tpl.tasks.map((def) =>
      createCreatorTask({
        title: def.title,
        description: `Created from template "${tpl.name}".`,
        status: 'To Do',
        priority: def.priority,
        category: def.category,
        dueDate: addDaysToIsoDate(today, def.dueOffsetDays),
        estimatedMinutes: def.estimatedMinutes,
        projectId: projectId ?? null,
        campaignId: campaignId ?? null,
        tags: [...tpl.tags],
        checklist: (def.checklist || []).map((label) => ({
          id: createProductivityId('chk'),
          label,
          completed: false,
        })),
      })
    );
    setWorkspace((prev) => ({
      ...prev,
      creatorTasks: [...createdTasks, ...(prev.creatorTasks ?? [])],
    }));
    for (const t of createdTasks) {
      syncProductivityRecordToCloudBestEffort({
        recordKind: 'task',
        id: t.id,
        title: t.title,
        status: t.status,
        projectId: t.projectId,
        campaignId: t.campaignId,
        payload: t,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
      });
    }
    toast.notify({
      title: 'Template Applied',
      message: `Created ${createdTasks.length} task(s) from "${tpl.name}".`,
      tone: 'success',
    });
  };

  const handleMarkAllCreatorNotificationsRead = () => {
    setWorkspace((prev) => ({
      ...prev,
      creatorNotifications: (prev.creatorNotifications ?? []).map((n) => ({
        ...n,
        read: true,
      })),
    }));
  };

  // Top Header Primary Action routing
  const handleTopPrimaryAction = () => {
    switch (activePage) {
      case 'dashboard':
      case 'projects':
      case 'productivity':
      case 'analytics':
      case 'templates':
        setOpenCreateProjectModal(true);
        handleNavigate('projects');
        break;
      case 'ai-assistant':
        handleNavigate('script-studio');
        break;
      case 'idea-lab':
        if (ideas[0]) handleTurnIdeaIntoProject(ideas[0]);
        break;
      case 'planner':
        handleNavigate('calendar');
        break;
      case 'script-studio':
        handleNavigate('video-studio');
        break;
      case 'video-studio':
        handleNavigate('design-studio');
        break;
      case 'design-studio':
        handleNavigate('publish-center');
        break;
      case 'calendar':
        setOpenScheduleModal(true);
        break;
      case 'publish-center':
        handleNavigate('analytics');
        break;
      case 'media-library':
        handleNavigate('video-studio');
        break;
      case 'settings':
        handleNavigate('dashboard');
        break;
    }
  };

  const handleQuickCreate = (action: QuickCreateAction) => {
    switch (action) {
      case 'project':
        setOpenCreateProjectModal(true);
        handleNavigate('projects');
        break;
      case 'idea':
        handleNavigate('idea-lab');
        break;
      case 'script':
        handleNavigate('script-studio');
        break;
      case 'media':
        handleNavigate('media-library');
        break;
    }
  };

  const desktopSidebarOffsetClass = sidebarCollapsed
    ? 'lg:ps-[76px]'
    : 'lg:ps-[256px]';

  const shouldShowOnboarding =
    settings.onboarding?.completed === false && !authUser;

  const openAuthModalInMode = (mode: 'signin' | 'signup' | 'recovery' = 'signin') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  return (
    <LocaleProvider
      locale={settings.localization.language}
      onChangeLocale={handleChangeLocale}
    >
      {shouldShowOnboarding ? (
        <WelcomeOnboardingView
          initialName={settings.profile.displayName}
          initialPlatform={settings.defaults.defaultPlatform}
          effectiveTheme={effectiveTheme}
          onToggleTheme={handleToggleWorkspaceTheme}
          onChangeLocale={handleChangeLocale}
          onOpenAuth={(mode) => openAuthModalInMode(mode)}
          onCompleteOnboarding={handleCompleteOnboarding}
        />
      ) : (
        <>
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className={`min-h-screen bg-[var(--cf-bg-canvas)] text-[var(--cf-text-primary)] flex flex-col lg:flex-row selection:bg-[var(--cf-primary-soft)] selection:text-[var(--cf-text-primary)] ${
            effectiveTheme === 'light' ? 'cf-theme-light' : ''
          } ${settings.appearance.reducedMotion ? 'motion-reduce' : ''} ${
            settings.appearance.highContrastFocus ? 'cf-high-contrast-focus' : ''
          } ${settings.appearance.largerText ? 'cf-larger-text' : ''}`}
        >
          <a href="#main-content" className="cf-skip-link">
            {isRtl ? 'تخطي إلى المحتوى الرئيسي' : 'Skip to main content'}
          </a>

          {/* Restrained Ambient Surface Light (Dark Mode only, ultra-subtle for long sessions) */}
          {effectiveTheme === 'dark' && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 overflow-hidden z-0"
            >
              <div
                className={`absolute -top-48 -start-40 w-[26rem] h-[26rem] rounded-full bg-indigo-500/6 blur-3xl transition-opacity ${
                  settings.appearance.glowIntensity === 'subtle'
                    ? 'opacity-30'
                    : settings.appearance.glowIntensity === 'vibrant'
                    ? 'opacity-75'
                    : 'opacity-50'
                }`}
              />
              <div
                className={`absolute top-1/3 -end-48 w-[24rem] h-[24rem] rounded-full bg-cyan-500/5 blur-3xl transition-opacity ${
                  settings.appearance.glowIntensity === 'subtle'
                    ? 'opacity-25'
                    : settings.appearance.glowIntensity === 'vibrant'
                    ? 'opacity-70'
                    : 'opacity-45'
                }`}
              />
            </div>
          )}

          {/* Navigation Sidebar */}
          <Sidebar
            activePage={activePage}
            onSelectPage={handleNavigate}
            collapsed={sidebarCollapsed}
            onToggleCollapsed={() => setSidebarCollapsed((c) => !c)}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            projectCount={projects.length}
            mediaCount={mediaAssets.length}
            openTaskCount={creatorTasks.filter((t) => t.status !== 'Completed').length}
            userProfile={settings.profile}
            isRtl={isRtl}
            locale={settings.localization.language}
            onChangeLocale={handleChangeLocale}
            effectiveTheme={effectiveTheme}
            onToggleTheme={handleToggleWorkspaceTheme}
            activeStage={activeProject?.workflowStage}
            onNavigateStage={(stage) => {
              if (activeProject) {
                handleAdvanceProjectStage(activeProject.id, stage);
              }
              handleNavigate(STAGE_TO_PAGE[stage]);
            }}
            authUser={authUser}
            onOpenAuthModal={() => openAuthModalInMode('signin')}
            onSignOut={handleSignOut}
          />

          {/* Screen-reader live route change announcer */}
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {isRtl
              ? `الصفحة الحالية: ${getLocalizedPageTitle(activePage, true)}`
              : `Current page: ${getLocalizedPageTitle(activePage, false)}`}
          </div>

          {/* Main Content Column (Offset cleanly beside fixed desktop Sidebar in LTR & RTL) */}
          <div
            className={`flex-1 flex flex-col min-w-0 w-full relative z-10 pb-20 lg:pb-0 transition-[padding] duration-200 ease-out ${desktopSidebarOffsetClass}`}
          >
            <TopHeader
              activePage={activePage}
              activeProjectTitle={activeProject?.title}
              projects={projects.filter((p) => !p.isArchived || p.id === activeProject?.id)}
              activeProjectId={activeProject?.id}
              onSelectProject={(projectId) => {
                const nextProj = projects.find((p) => p.id === projectId);
                handleSelectActiveProject(projectId, false);
                if (nextProj) {
                  toast.notify({
                    title: isRtl ? 'تم تبديل المشروع النشط' : 'Active Project Switched',
                    message: `${nextProj.title} (${nextProj.workflowStage})`,
                    tone: 'info',
                    durationMs: 3000,
                  });
                }
              }}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              mobileMenuOpen={mobileMenuOpen}
              onPrimaryAction={handleTopPrimaryAction}
              onQuickCreate={handleQuickCreate}
              onOpenAiToolkit={() =>
                handleOpenAiTool(PAGE_DEFAULT_AI_TOOL[activePage], activeProject?.id ?? null)
              }
              onNavigate={handleNavigate}
              isRtl={isRtl}
              locale={settings.localization.language}
              onChangeLocale={handleChangeLocale}
              effectiveTheme={effectiveTheme}
              onToggleTheme={handleToggleWorkspaceTheme}
              notifications={creatorNotifications}
              onMarkAllNotificationsRead={handleMarkAllCreatorNotificationsRead}
              userProfile={settings.profile}
              authUser={authUser}
              onOpenAuthModal={() => openAuthModalInMode('signin')}
              onSignOut={handleSignOut}
            />

        {!isOnline && (
          <div
            role="status"
            aria-live="polite"
            data-cf-ui="true"
            className="w-full border-b border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] px-4 sm:px-8 py-2 text-xs text-[var(--cf-warning-text)] flex items-center justify-center gap-2 text-center"
          >
            <span className="font-semibold">
              {isRtl ? 'وضع عدم الاتصال:' : 'Offline Mode:'}
            </span>
            <span>
              {isRtl
                ? 'العمل المحلي (وضع الضيف) متاح بالكامل. تتطلب المزامنة السحابية والذكاء الاصطناعي اتصالاً بالإنترنت.'
                : 'Local Guest Mode workspace remains fully available. Cloud sync, Gemini AI, and server rendering require connectivity.'}
            </span>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className={`flex-1 w-full max-w-[1440px] mx-auto outline-none ${
            settings.appearance.density === 'compact'
              ? 'px-4 sm:px-6 py-5'
              : 'px-4 sm:px-8 py-6 sm:py-8'
          }`}
        >
          <div key={activePage} className="cf-route-enter">
          {activePage === 'dashboard' && (
            <DashboardPage
              creatorName={settings.profile.displayName}
              creatorRole={settings.profile.roleTitle}
              projects={projects}
              activeProject={activeProject}
              ideas={ideas}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              analyticsSnapshots={analyticsSnapshots}
              publishingHistory={publishingHistory}
              creatorTasks={creatorTasks}
              creatorCampaigns={creatorCampaigns}
              authUser={authUser}
              onNavigate={handleNavigate}
              onSelectActiveProject={handleSelectActiveProject}
              onInspectProject={handleInspectProject}
              onStartNewProject={() => {
                setOpenCreateProjectModal(true);
                handleNavigate('projects');
              }}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onResetSampleData={handleRestoreSampleData}
            />
          )}

          {activePage === 'productivity' && (
            <ProductivityHubPage
              tasks={creatorTasks}
              workflows={workflowAutomations}
              workflowExecutions={workflowExecutions}
              campaigns={creatorCampaigns}
              knowledgeNotes={knowledgeNotes}
              knowledgeFolders={knowledgeFolders}
              repurposedItems={repurposedItems}
              productivityTemplates={productivityTemplates}
              notifications={creatorNotifications}
              projects={projects}
              scripts={scripts}
              videoProjects={videoProjects}
              designs={designs}
              mediaAssets={mediaAssets}
              plannerItems={plannerItems}
              reviewItems={reviewItems}
              analyticsSnapshots={analyticsSnapshots}
              settings={settings}
              onQuickAddTask={handleQuickAddCreatorTask}
              onUpsertTask={handleUpsertCreatorTask}
              onDeleteTask={handleDeleteCreatorTask}
              onToggleTaskComplete={handleToggleCreatorTaskComplete}
              onBulkUpdateTaskStatus={handleBulkUpdateTaskStatus}
              onGenerateRecurringTasks={handleGenerateRecurringTasks}
              onUpsertWorkflow={handleUpsertWorkflow}
              onDeleteWorkflow={handleDeleteWorkflow}
              onManualRunWorkflow={handleManualRunWorkflow}
              onUpsertRepurposedItem={handleUpsertRepurposedItem}
              onDeleteRepurposedItem={handleDeleteRepurposedItem}
              onUpsertCampaign={handleUpsertCreatorCampaign}
              onDeleteCampaign={handleDeleteCreatorCampaign}
              onUpsertKnowledgeNote={handleUpsertKnowledgeNote}
              onDeleteKnowledgeNote={handleDeleteKnowledgeNote}
              onAddKnowledgeFolder={handleAddKnowledgeFolder}
              onConvertKnowledgeNote={handleConvertKnowledgeNote}
              onConfirmSuggestedAction={handleConfirmProductivityAiAction}
              onUpsertProductivityTemplate={handleUpsertProductivityTemplate}
              onDeleteProductivityTemplate={handleDeleteProductivityTemplate}
              onApplyProductivityTemplate={handleApplyProductivityTemplate}
              onMarkAllNotificationsRead={handleMarkAllCreatorNotificationsRead}
              onNavigatePage={(page, projectId) => {
                if (projectId) {
                  handleSelectActiveProject(projectId, false);
                }
                handleNavigate(page);
              }}
            />
          )}

          {activePage === 'projects' && (
            <ProjectsPage
              projects={projects}
              activeProjectId={activeProject.id}
              ideas={ideas}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              authUser={authUser}
              defaultPlatform={settings.defaults.defaultPlatform}
              defaultAspectRatio={settings.defaults.defaultAspectRatio}
              defaultLanguage={settings.defaults.defaultLanguage}
              onCreateProject={handleCreateProject}
              onEditProject={handleEditProject}
              onOpenProject={(projectId) => handleSelectActiveProject(projectId, true)}
              onSelectProjectContext={(projectId) =>
                handleSelectActiveProject(projectId, false)
              }
              onOpenProjectStage={(projectId, stage) => {
                handleAdvanceProjectStage(projectId, stage);
                if (stage === 'Idea') {
                  setIdeaLabProjectFilterId(projectId);
                }
                handleNavigate(STAGE_TO_PAGE[stage]);
              }}
              onNavigateToolForProject={(projectId, page) => {
                handleSelectActiveProject(projectId, false);
                if (page === 'idea-lab') {
                  setIdeaLabProjectFilterId(projectId);
                }
                handleNavigate(page);
              }}
              onDuplicateProject={handleDuplicateProject}
              onUpdateProjectStatus={handleUpdateProjectStatus}
              onTogglePinProject={handleTogglePinProject}
              onToggleArchiveProject={handleToggleArchiveProject}
              onDeleteProject={handleDeleteProject}
              onResetSampleData={handleRestoreSampleData}
              initialOpenCreateModal={openCreateProjectModal}
              onClearInitialCreateModal={() => setOpenCreateProjectModal(false)}
              initialInspectProjectId={inspectProjectId}
              onClearInitialInspectProject={() => setInspectProjectId(null)}
              onOpenAiTool={(toolId, projectId) => handleOpenAiTool(toolId, projectId)}
            />
          )}

          {activePage === 'ai-assistant' && (
            <AiAssistantPage
              projects={projects}
              activeProject={activeProject}
              ideas={ideas}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              conversations={aiConversations}
              activeConversationId={activeConversationId}
              onSelectConversation={(convId) =>
                setWorkspace((prev) => ({ ...prev, activeConversationId: convId }))
              }
              onCreateConversation={handleCreateConversation}
              onRenameConversation={handleRenameConversation}
              onDeleteConversation={handleDeleteConversation}
              onUpdateConversationMessages={handleUpdateConversationMessages}
              onRecordUsage={handleRecordAiUsage}
              onTransferResult={handleTransferFromAi}
              onSelectProject={(id) => handleSelectActiveProject(id, false)}
              onChangeStage={(stage) => {
                handleAdvanceProjectStage(activeProject.id, stage);
                handleNavigate(STAGE_TO_PAGE[stage]);
              }}
              onNavigate={handleNavigate}
              providerStatus={aiProviderStatus}
              onRefreshProviderStatus={refreshAiProviderStatus}
              preferredModel={aiSettings.preferredModel}
              onChangePreferredModel={handleChangePreferredAiModel}
              defaultScope={aiSettings.defaultContextScope}
              defaultLanguage={settings.defaults.defaultLanguage}
              defaultTone={aiSettings.defaultTone}
              showUsageBadges={aiSettings.showUsageBadges}
              authUser={authUser}
            />
          )}

          {activePage === 'idea-lab' && (
            <IdeaLabPage
              projects={projects}
              activeProject={activeProject}
              ideas={ideas}
              collections={ideaCollections}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              providerStatus={aiProviderStatus}
              defaultAiModel={aiSettings.preferredModel}
              defaultAiTone={aiSettings.defaultTone}
              defaultAiContextScope={aiSettings.defaultContextScope}
              initialProjectFilterId={ideaLabProjectFilterId}
              onClearInitialProjectFilter={() => setIdeaLabProjectFilterId(null)}
              onCreateIdeas={handleCreateIdeas}
              onToggleSaveIdea={handleToggleSaveIdea}
              onUpdateIdea={handleUpdateIdea}
              onBulkUpdateIdeas={handleBulkUpdateIdeas}
              onDeleteIdeas={handleDeleteIdeas}
              onCreateCollection={handleCreateCollection}
              onUpdateCollection={handleUpdateCollection}
              onDeleteCollection={handleDeleteCollection}
              onConvertIdeaToProject={handleTurnIdeaIntoProject}
              onConvertIdeaToScript={handleConvertIdeaToScript}
              onConvertIdeaToPlanner={handleConvertIdeaToPlanner}
              onConvertIdeaToStoryboard={handleConvertIdeaToStoryboard}
              onSaveBriefToProject={handleSaveBriefToProject}
              onRecordAiUsage={handleRecordAiUsage}
              onOpenProject={(projectId) => handleInspectProject(projectId)}
              onSelectProject={(id) => handleSelectActiveProject(id, false)}
              onChangeStage={(stage) => {
                handleAdvanceProjectStage(activeProject.id, stage);
                handleNavigate(STAGE_TO_PAGE[stage]);
              }}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'planner' && (
            <ContentPlannerPage
              projects={projects}
              activeProject={activeProject}
              ideas={ideas}
              mediaAssets={mediaAssets}
              plannerItems={plannerItems}
              campaigns={campaigns}
              schedulingPreferences={schedulingPreferences}
              providerStatus={aiProviderStatus}
              preferredModel={aiSettings.preferredModel}
              defaultLanguage={settings.defaults.defaultLanguage}
              defaultNiche={activeProject.objective || activeProject.title}
              startWeekOnMonday={settings.localization.startWeekOnMonday}
              onCreatePlannerItems={handleCreatePlannerItems}
              onUpdatePlannerItem={handleUpdatePlannerItem}
              onDeletePlannerItem={handleDeletePlannerItem}
              onCreateCampaign={handleCreateCampaign}
              onUpdateCampaign={handleUpdateCampaign}
              onDeleteCampaign={handleDeleteCampaign}
              onUpdateSchedulingPreferences={handleUpdateSchedulingPreferences}
              onRecordAiUsage={handleRecordAiUsage}
              onSelectProject={(id) => handleSelectActiveProject(id, false)}
              onOpenProject={(projectId) => handleInspectProject(projectId)}
              onOpenPageForProject={handleOpenPageForProject}
              onChangeStage={(stage) => {
                handleAdvanceProjectStage(activeProject.id, stage);
                handleNavigate(STAGE_TO_PAGE[stage]);
              }}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'script-studio' && (
            <ScriptStudioPage
              project={activeProject}
              projects={projects}
              ideas={ideas}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              scripts={scripts}
              scriptCollections={scriptCollections}
              scriptTemplates={scriptTemplates}
              savedHooks={savedHooks}
              preferredModel={aiSettings.preferredModel}
              projectContext={
                buildScopedProjectContext({
                  project: activeProject,
                  scope: aiSettings.defaultContextScope,
                  ideas,
                  plannerItems,
                  mediaAssets,
                }).payload
              }
              viewState={viewState}
              onCreateScript={handleCreateStudioScript}
              onUpdateScript={handleUpdateStudioScript}
              onDeleteScript={handleDeleteStudioScript}
              onCreateCollection={handleCreateScriptCollection}
              onDeleteCollection={handleDeleteScriptCollection}
              onCreateTemplate={handleCreateScriptTemplate}
              onUpdateTemplate={handleUpdateScriptTemplate}
              onDeleteTemplate={handleDeleteScriptTemplate}
              onSaveFavoriteHook={handleSaveFavoriteHook}
              onDeleteFavoriteHook={handleDeleteFavoriteHook}
              onNavigate={(page, projectId) => handleOpenPageForProject(projectId, page)}
              onResetViewState={() => setViewState('populated')}
            />
          )}

          {activePage === 'video-studio' && (
            <VideoStudioPage
              projects={projects}
              activeProject={activeProject}
              ideas={ideas}
              scripts={scripts}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              videoProjects={videoProjects}
              videoTemplates={videoTemplates}
              onCreateVideoProject={handleCreateVideoProject}
              onUpdateVideoProject={handleUpdateVideoProject}
              onDeleteVideoProject={handleDeleteVideoProject}
              onCreateVideoTemplate={handleCreateVideoTemplate}
              onDeleteVideoTemplate={handleDeleteVideoTemplate}
              onUpdateProject={handleUpdateProject}
              onAddLocalMediaAsset={(assetInput) => {
                const created: MediaAsset = {
                  ...assetInput,
                  id: `media-${Date.now()}`,
                };
                setWorkspace((prev) => ({
                  ...prev,
                  mediaAssets: [created, ...prev.mediaAssets],
                }));
                return created;
              }}
              onAssignAssetToScene={(assetId, projectId, sceneId) => {
                setWorkspace((prev) => ({
                  ...prev,
                  mediaAssets: prev.mediaAssets.map((a) =>
                    a.id === assetId
                      ? { ...a, assignedProjectId: projectId, assignedSceneId: sceneId }
                      : a
                  ),
                  projects: prev.projects.map((p) =>
                    p.id === projectId
                      ? {
                          ...p,
                          scenes: p.scenes.map((s) =>
                            s.id === sceneId ? { ...s, assignedAssetId: assetId } : s
                          ),
                        }
                      : p
                  ),
                }));
              }}
              onSelectProject={(id) => handleSelectActiveProject(id, false)}
              onChangeStage={(stage) => {
                handleAdvanceProjectStage(activeProject.id, stage);
                handleNavigate(STAGE_TO_PAGE[stage]);
              }}
              onNavigate={handleNavigate}
              authUser={authUser}
              onUploadCloudAsset={handleUploadCloudAsset}
              onTriggerCloudRenderSpec={handleTriggerCloudRenderSpec}
              aiModel={aiSettings.preferredModel}
              projectContext={
                buildScopedProjectContext({
                  project: activeProject,
                  scope: aiSettings.defaultContextScope,
                  ideas,
                  plannerItems,
                  mediaAssets,
                }).payload
              }
              onRecordAiUsage={handleRecordAiUsage}
              theme={effectiveTheme}
              onToggleTheme={handleToggleWorkspaceTheme}
              viewState={viewState}
              onResetViewState={() => setViewState('populated')}
            />
          )}

          {activePage === 'design-studio' && (
            <DesignStudioPage
              project={activeProject}
              projects={projects}
              designs={designs}
              designTemplates={designTemplates}
              designCollections={designCollections}
              brandKits={brandKits}
              colorPalettes={colorPalettes}
              scripts={scripts}
              videoProjects={videoProjects}
              plannerItems={plannerItems}
              campaigns={campaigns}
              mediaAssets={mediaAssets}
              onSaveDesign={handleSaveDesignProject}
              onCreateDesign={handleCreateDesignProject}
              onDeleteDesign={handleDeleteDesignProject}
              onSaveDesignTemplate={handleSaveDesignTemplate}
              onDeleteDesignTemplate={handleDeleteDesignTemplate}
              onCreateDesignCollection={handleCreateDesignCollection}
              onUpdateDesignCollection={handleUpdateDesignCollection}
              onDeleteDesignCollection={handleDeleteDesignCollection}
              onSaveBrandKit={handleSaveBrandKit}
              onDeleteBrandKit={handleDeleteBrandKit}
              onCreateColorPalette={handleCreateColorPalette}
              onDeleteColorPalette={handleDeleteColorPalette}
              onSaveRenderedDesignToMedia={handleSaveRenderedDesignToMedia}
              onSelectProject={(id) => handleSelectActiveProject(id, false)}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'calendar' && (
            <CalendarPage
              projects={projects}
              activeProject={activeProject}
              ideas={ideas}
              mediaAssets={mediaAssets}
              plannerItems={plannerItems}
              campaigns={campaigns}
              schedulingPreferences={schedulingPreferences}
              providerStatus={aiProviderStatus}
              preferredModel={aiSettings.preferredModel}
              defaultLanguage={settings.defaults.defaultLanguage}
              defaultNiche={activeProject.objective || activeProject.title}
              startWeekOnMonday={settings.localization.startWeekOnMonday}
              onCreatePlannerItems={handleCreatePlannerItems}
              onUpdatePlannerItem={handleUpdatePlannerItem}
              onDeletePlannerItem={handleDeletePlannerItem}
              onUpdateSchedulingPreferences={handleUpdateSchedulingPreferences}
              onRecordAiUsage={handleRecordAiUsage}
              onOpenProject={(projectId) => handleInspectProject(projectId)}
              onOpenPageForProject={handleOpenPageForProject}
              onNavigate={handleNavigate}
              initialOpenScheduleModal={openScheduleModal}
              onClearInitialScheduleModal={() => setOpenScheduleModal(false)}
            />
          )}

          {activePage === 'publish-center' && (
            <PublishCenterPage
              projects={projects}
              activeProject={activeProject}
              scripts={scripts}
              videoProjects={videoProjects}
              designs={designs}
              plannerItems={plannerItems}
              mediaAssets={mediaAssets}
              reviewItems={reviewItems}
              checklistTemplates={reviewChecklistTemplates}
              publishingHistory={publishingHistory}
              aiStatus={aiProviderStatus}
              initialMainTab={publishCenterInitialTab}
              onCreateReviewItemFromProject={handleCreateReviewItemFromProject}
              onUpdateReviewItem={handleUpdateReviewItem}
              onDeleteReviewItem={handleDeleteReviewItem}
              onSaveChecklistTemplate={handleSaveReviewChecklistTemplate}
              onSyncScheduleToPlanner={handleSyncReviewScheduleToPlanner}
              onGetCloudViewUrl={(asset) =>
                asset.storageFileId
                  ? handleGetCloudViewUrl(asset.storageFileId)
                  : Promise.resolve(null)
              }
              onSelectProject={(id) => handleSelectActiveProject(id, false)}
              onChangeStage={(stage) => {
                if (stage === 'Review') setPublishCenterInitialTab('review-center');
                if (stage === 'Publish') setPublishCenterInitialTab('publish-center');
                handleAdvanceProjectStage(activeProject.id, stage);
                handleNavigate(STAGE_TO_PAGE[stage]);
              }}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'analytics' && (
            <AnalyticsPage
              projects={projects}
              activeProjectId={activeProject.id}
              reviewItems={reviewItems}
              publishingHistory={publishingHistory}
              plannerItems={plannerItems}
              campaigns={campaigns}
              scripts={scripts}
              designs={designs}
              videoProjects={videoProjects}
              mediaAssets={mediaAssets}
              analyticsSnapshots={analyticsSnapshots}
              platformAccounts={platformAccounts}
              accountGrowthSnapshots={accountGrowthSnapshots}
              analyticsImportBatches={analyticsImportBatches}
              analyticsExperiments={analyticsExperiments}
              analyticsGoals={analyticsGoals}
              analyticsAiReports={analyticsAiReports}
              analyticsSavedReports={analyticsSavedReports}
              language={settings.defaults.defaultLanguage}
              onSelectActiveProject={(id) => handleSelectActiveProject(id, false)}
              onNavigate={handleNavigate}
              onOpenPageForProject={(projectId, page) =>
                handleOpenPageForProject(projectId ?? undefined, page)
              }
              onAdvanceProjectStage={handleAdvanceProjectStage}
              onAddAnalyticsSnapshot={handleAddAnalyticsSnapshot}
              onDeleteAnalyticsSnapshot={handleDeleteAnalyticsSnapshot}
              onCommitContentImport={handleCommitContentImport}
              onCommitGrowthImport={handleCommitGrowthImport}
              onUpdatePlatformAccount={handleUpdatePlatformAccount}
              onAddGrowthSnapshot={handleAddGrowthSnapshot}
              onDeleteGrowthSnapshot={handleDeleteGrowthSnapshot}
              onSaveExperiment={handleSaveAnalyticsExperiment}
              onDeleteExperiment={handleDeleteAnalyticsExperiment}
              onSaveGoal={handleSaveAnalyticsGoal}
              onDeleteGoal={handleDeleteAnalyticsGoal}
              onSaveAiReport={handleSaveAnalyticsAiReport}
              onDeleteAiReport={handleDeleteAnalyticsAiReport}
              onSaveReport={handleSaveAnalyticsReport}
              onDeleteReport={handleDeleteAnalyticsReport}
              viewState={viewState}
              onResetViewState={() => setViewState('populated')}
            />
          )}

          {activePage === 'media-library' && (
            <MediaLibraryPage
              assets={mediaAssets}
              folders={mediaFolders}
              collections={mediaCollections}
              projects={projects}
              scripts={scripts}
              videoProjects={videoProjects}
              designs={designs}
              plannerItems={plannerItems}
              activeProjectId={activeProject.id}
              language={settings.defaults.defaultLanguage}
              onAddAsset={(newAsset) => {
                const newId = createMediaId('media');
                const created: ExtendedMediaAsset = {
                  ...newAsset,
                  id: newId,
                  createdAt: getTodayIsoDate(),
                  updatedAt: newAsset.updatedAt || getNowIsoTimestamp(),
                  isSampleData: false,
                };
                setWorkspace((prev) => ({
                  ...prev,
                  mediaAssets: [created, ...prev.mediaAssets],
                }));
                return newId;
              }}
              onUpdateAsset={handleUpdateMediaAsset}
              onBulkUpdateAssets={handleBulkUpdateMediaAssets}
              onAssignAssetToProject={(assetId, projectId, sceneId) => {
                const nowStamp = getNowIsoTimestamp();
                setWorkspace((prev) => ({
                  ...prev,
                  mediaAssets: prev.mediaAssets.map((a) =>
                    a.id === assetId
                      ? {
                          ...a,
                          assignedProjectId: projectId,
                          assignedSceneId: sceneId,
                          lastUsedAt: nowStamp,
                          updatedAt: nowStamp,
                        }
                      : a
                  ),
                  projects: prev.projects.map((p) =>
                    p.id === projectId && sceneId
                      ? {
                          ...p,
                          scenes: p.scenes.map((s) =>
                            s.id === sceneId ? { ...s, assignedAssetId: assetId } : s
                          ),
                        }
                      : p
                  ),
                }));
              }}
              onTrashAssets={handleTrashMediaAssets}
              onRestoreAssets={handleRestoreMediaAssets}
              onPermanentlyDeleteAsset={handlePermanentlyDeleteMediaAsset}
              onCreateFolder={handleCreateMediaFolder}
              onRenameFolder={handleRenameMediaFolder}
              onDeleteFolder={handleDeleteMediaFolder}
              onCreateCollection={handleCreateMediaCollection}
              onUpdateCollection={handleUpdateMediaCollection}
              onDeleteCollection={handleDeleteMediaCollection}
              onNavigate={handleNavigate}
              viewState={viewState}
              onResetViewState={() => setViewState('populated')}
              authUser={authUser}
              onUploadCloudAsset={handleUploadCloudAsset}
              onUploadLocalAssetToCloud={handleUploadLocalAssetToCloud}
              onGetCloudViewUrl={handleGetCloudViewUrl}
              onGetCloudDownloadUrl={handleGetCloudDownloadUrl}
            />
          )}

          {activePage === 'templates' && (
            <TemplatesPage
              templates={INITIAL_TEMPLATES}
              onUseTemplate={handleUseTemplate}
              onNavigate={handleNavigate}
              viewState={viewState}
              onResetViewState={() => setViewState('populated')}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onRestoreSampleData={handleRestoreSampleData}
              viewState={viewState}
              onResetViewState={() => setViewState('populated')}
              authUser={authUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onSignOut={handleSignOut}
              onRefreshSession={handleRefreshSession}
              onUpdateAppwriteName={handleUpdateAppwriteName}
              onUploadAvatarFile={handleUploadAvatarFile}
              onSyncWorkspaceToCloud={handleSyncWorkspaceToCloud}
              onLoadCloudWorkspace={handleLoadCloudWorkspace}
              onCheckCloudHealth={handleCheckCloudHealth}
              cloudHealth={cloudHealth}
              syncActivity={syncActivity}
              pendingSyncOpsCount={pendingSyncOpsCount}
              lastSuccessfulSyncAt={lastSuccessfulSyncAt}
              lastSyncAttemptAt={lastSyncAttemptAt}
              lastSyncError={lastSyncError}
              onPreviewCloudMerge={handlePreviewCloudMerge}
              mergePreview={mergePreview}
              onApplyMergeWithResolutions={handleApplyMergeWithResolutions}
              workspace={workspace}
              backupHistory={backupHistory}
              onRecordBackupHistory={handleRecordBackupHistory}
              onRestoreBackup={handleRestoreBackup}
              onDownloadMediaAsset={handleDownloadStorageMediaAsset}
              onDeleteMediaAsset={handlePermanentlyDeleteMediaAsset}
              onDeleteOwnedCloudWorkspaceData={handleDeleteOwnedCloudWorkspaceData}
              onDeleteFullAccount={handleDeleteFullAccount}
              aiProviderStatus={aiProviderStatus}
              aiUsageRecords={aiUsageRecords}
              onRefreshAiStatus={refreshAiProviderStatus}
              initialSection={settingsInitialSection}
            />
          )}
          </div>
        </main>
      </div>
      </div>

      {/* Centralized AI Toolkit Drawer (accessible from every CreatorFlow page) */}
      <AiToolDrawer
        isOpen={aiDrawerState.isOpen}
        onClose={() => setAiDrawerState((prev) => ({ ...prev, isOpen: false }))}
        initialToolId={aiDrawerState.toolId}
        initialProjectId={aiDrawerState.projectId}
        projects={projects}
        ideas={ideas}
        plannerItems={plannerItems}
        mediaAssets={mediaAssets}
        defaultScope={aiSettings.defaultContextScope}
        preferredModel={aiSettings.preferredModel}
        defaultLanguage={settings.defaults.defaultLanguage}
        defaultTone={aiSettings.defaultTone}
        providerStatus={aiProviderStatus}
        onRecordUsage={handleRecordAiUsage}
        onTransferResult={handleTransferFromAi}
        onNavigate={handleNavigate}
      />

      <MobileBottomNav
        activePage={activePage}
        onSelectPage={handleNavigate}
        onOpenDrawer={() => setMobileMenuOpen(true)}
        drawerOpen={mobileMenuOpen}
        isRtl={isRtl}
      />
      </>
      )}

      {/* Authentication Modal (accessible both during onboarding and inside workspace) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={authUser}
        onAuthSuccess={(user) => {
          setAuthUser(user);
          if (settings.onboarding?.completed === false) {
            setWorkspace((prev) => ({
              ...prev,
              settings: {
                ...prev.settings,
                profile: {
                  ...prev.settings.profile,
                  displayName:
                    user.name &&
                    (prev.settings.profile.displayName === 'مبدع جديد' ||
                      prev.settings.profile.displayName === 'Elena Vance')
                      ? user.name
                      : prev.settings.profile.displayName,
                },
                onboarding: {
                  completed: true,
                  mode: 'sample',
                  completedAt: getNowIsoTimestamp(),
                },
              },
            }));
          }
        }}
        onSignOut={handleSignOut}
        onSyncWorkspaceToCloud={handleSyncWorkspaceToCloud}
        onLoadCloudWorkspace={handleLoadCloudWorkspace}
        onPreviewCloudMerge={handlePreviewCloudMerge}
        onOpenCloudSyncSettings={() => {
          setIsAuthModalOpen(false);
          setSettingsInitialSection('cloud-sync');
          handleNavigate('settings');
        }}
      />
    </LocaleProvider>
  );
}
