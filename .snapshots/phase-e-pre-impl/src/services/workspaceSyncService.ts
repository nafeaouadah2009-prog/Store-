import type { AppwriteAuthUser } from '../lib/appwriteClient';
import {
  createAppwriteDatabaseService,
  extractStoredMediaMeta,
  type ExtendedMediaAsset,
  type StoredMediaAssetMeta,
} from './appwriteDatabaseService';
import type {
  AccountGrowthSnapshot,
  AnalyticsAiReportRecord,
  AnalyticsExperiment,
  AnalyticsGoal,
  AnalyticsImportBatch,
  AnalyticsSavedReport,
  AssistantMessage,
  BrandKit,
  ContentAnalyticsSnapshot,
  CreatorCampaign,
  CreatorNotification,
  CreatorTask,
  CustomColorPalette,
  DesignCollection,
  DesignProject,
  DesignTemplate,
  IdeaCollection,
  IdeaItem,
  KnowledgeFolder,
  KnowledgeNote,
  MediaAsset,
  MediaCollection,
  MediaFolder,
  PlannerCampaign,
  PlannerItem,
  PlannerSchedulingPreferences,
  PlatformAccountProfile,
  ProductivityTemplate,
  Project,
  PublishingHistoryRecord,
  RepurposedContentItem,
  ReviewChecklistTemplate,
  ReviewContentItem,
  SavedHook,
  ScriptCollection,
  ScriptTemplate,
  StudioScript,
  SyncConflictResolution,
  UserSettings,
  VideoProductionProject,
  VideoProductionTemplate,
  WorkflowAutomation,
  WorkflowExecutionRecord,
  GuestCloudMergePreview,
} from '../types/creatorflow';
import {
  computeGrowthFingerprint,
  computeSnapshotFingerprint,
  mergePlatformAccounts,
} from '../utils/analyticsLabUtils';
import {
  applySyncConflictResolutions,
  buildGuestCloudMergePreview,
} from '../utils/settingsDataControlUtils';

export interface WorkspaceSnapshot {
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
  mediaAssets: MediaAsset[];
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
  creatorTasks?: CreatorTask[];
  workflowAutomations?: WorkflowAutomation[];
  workflowExecutions?: WorkflowExecutionRecord[];
  creatorCampaigns?: CreatorCampaign[];
  knowledgeNotes?: KnowledgeNote[];
  knowledgeFolders?: KnowledgeFolder[];
  repurposedItems?: RepurposedContentItem[];
  productivityTemplates?: ProductivityTemplate[];
  creatorNotifications?: CreatorNotification[];
  assistantMessages: AssistantMessage[];
  settings: UserSettings;
}

export interface SyncIdMappingState {
  lastSyncedAt: string | null;
  projectIds: Record<string, string>;
  assetIds: Record<string, string>;
}

export interface SyncReport {
  syncedAt: string;
  projectsSynced: number;
  scriptsSynced: number;
  scriptVersionsSynced: number;
  scenesSynced: number;
  assetsSynced: number;
  ideasSynced: number;
  plannerItemsSynced: number;
  reviewItemsSynced?: number;
  analyticsRecordsSynced?: number;
  productivityRecordsSynced?: number;
  messagesSynced: number;
  settingsSynced: boolean;
  localStoragePreserved: true;
  projectIdMap: Record<string, string>;
  assetIdMap: Record<string, string>;
}

export class WorkspaceSyncError extends Error {
  readonly partialReport: Partial<SyncReport>;
  constructor(message: string, partialReport: Partial<SyncReport>) {
    super(message);
    this.name = 'WorkspaceSyncError';
    this.partialReport = partialReport;
  }
}

export const GUEST_WORKSPACE_STORAGE_KEY = 'creatorflow_workspace_v2';

export function getSyncStateStorageKey(userId: string): string {
  return `creatorflow_appwrite_sync_v1_${userId}`;
}

export function loadLocalSyncMapping(userId: string): SyncIdMappingState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { lastSyncedAt: null, projectIds: {}, assetIds: {} };
  }
  try {
    const raw = window.localStorage.getItem(getSyncStateStorageKey(userId));
    if (!raw) return { lastSyncedAt: null, projectIds: {}, assetIds: {} };
    const parsed = JSON.parse(raw) as Partial<SyncIdMappingState>;
    return {
      lastSyncedAt: parsed.lastSyncedAt || null,
      projectIds: parsed.projectIds || {},
      assetIds: parsed.assetIds || {},
    };
  } catch {
    return { lastSyncedAt: null, projectIds: {}, assetIds: {} };
  }
}

export function saveLocalSyncMapping(userId: string, state: SyncIdMappingState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(getSyncStateStorageKey(userId), JSON.stringify(state));
  } catch {
    // Non-fatal metadata storage failure; never touches creatorflow_workspace_v2
  }
}

/**
 * Non-destructive, idempotent Guest Mode -> Appwrite Cloud sync.
 *
 * Guarantees:
 * - NEVER modifies, clears, or deletes `localStorage['creatorflow_workspace_v2']`.
 * - Uses `client_legacy_id` so retrying after a mid-sync network failure does NOT
 *   create duplicate rows in Appwrite TablesDB.
 */
export interface CloudLegacyIdMaps {
  projects: Record<string, string>;
  mediaAssets: Record<string, string>;
  ideas: Record<string, string>;
  plannerItems: Record<string, string>;
  assistantMessages: Record<string, string>;
  reviewItems?: Record<string, string>;
  analyticsRecords?: Record<string, string>;
  productivityRecords?: Record<string, string>;
}

export interface MergeCloudWorkspaceResult {
  merged: WorkspaceSnapshot;
  cloudProjectCount: number;
  preservedGuestProjects: number;
}

function buildLegacyMap(rows: Array<{ $id: string; client_legacy_id?: unknown }>): Record<string, string> {
  const map: Record<string, string> = {};
  for (const row of rows) {
    if (typeof row.client_legacy_id === 'string' && row.client_legacy_id.trim()) {
      map[row.client_legacy_id] = row.$id;
    }
  }
  return map;
}

function mergeEntityList<T extends { id: string }>(
  localItems: T[] | undefined,
  cloudItems: T[] | undefined,
  legacyToCloudId: Record<string, string>,
  cachedLocalToCloudId: Record<string, string> = {}
): { merged: T[]; preservedCount: number } {
  const safeLocal = Array.isArray(localItems) ? localItems : [];
  const safeCloud = Array.isArray(cloudItems) ? cloudItems : [];
  const cloudIdSet = new Set(safeCloud.map((item) => item.id));
  const merged: T[] = [...safeCloud];
  const seenIds = new Set<string>(cloudIdSet);
  let preservedCount = 0;

  for (const localItem of safeLocal) {
    const mappedCloudId = legacyToCloudId[localItem.id] || cachedLocalToCloudId[localItem.id];
    const alreadyInCloud =
      cloudIdSet.has(localItem.id) || (mappedCloudId ? cloudIdSet.has(mappedCloudId) : false);

    if (!alreadyInCloud && !seenIds.has(localItem.id)) {
      merged.push(localItem);
      seenIds.add(localItem.id);
      preservedCount += 1;
    }
  }

  return { merged, preservedCount };
}

/**
 * Pure, non-destructive merge of Appwrite Cloud records into the user's current local workspace.
 * - Cloud rows remain authoritative for records that already exist in Appwrite Cloud.
 * - Any unsynced local Guest Mode projects, ideas, planner items, media assets, or messages
 *   are preserved intact and never silently deleted.
 * - Prevents duplicate entries by matching on cloud $id, Appwrite client_legacy_id, and local sync maps.
 */
export function mergeCloudIntoLocalWorkspace(
  local: WorkspaceSnapshot,
  cloud: WorkspaceSnapshot,
  options?: {
    syncMapping?: SyncIdMappingState;
    cloudLegacyMaps?: CloudLegacyIdMaps;
  }
): MergeCloudWorkspaceResult {
  const legacyMaps: CloudLegacyIdMaps = options?.cloudLegacyMaps || {
    projects: {},
    mediaAssets: {},
    ideas: {},
    plannerItems: {},
    assistantMessages: {},
  };
  const syncMap = options?.syncMapping || { lastSyncedAt: null, projectIds: {}, assetIds: {} };

  const projectLegacyToCloud: Record<string, string> = {
    ...syncMap.projectIds,
    ...legacyMaps.projects,
  };
  const assetLegacyToCloud: Record<string, string> = {
    ...syncMap.assetIds,
    ...legacyMaps.mediaAssets,
  };

  const { merged: mergedProjects, preservedCount: preservedGuestProjects } = mergeEntityList(
    local.projects,
    cloud.projects,
    legacyMaps.projects,
    syncMap.projectIds
  );

  // Remap preserved local media assets and planner items if their parent project is now cloud-backed
  const remappedLocalMedia = local.mediaAssets.map((asset) => {
    const remappedProjId = asset.assignedProjectId
      ? projectLegacyToCloud[asset.assignedProjectId] || asset.assignedProjectId
      : undefined;
    return remappedProjId === asset.assignedProjectId
      ? asset
      : { ...asset, assignedProjectId: remappedProjId };
  });

  const localByCloudId = new Map<string, MediaAsset>();
  for (const localAsset of remappedLocalMedia) {
    const mappedId = assetLegacyToCloud[localAsset.id] || localAsset.id;
    localByCloudId.set(mappedId, localAsset);
  }

  // Preserve local IndexedDB blob keys on matching cloud assets that have not been uploaded to cloud storage yet
  const hydratedCloudMedia = cloud.mediaAssets.map((cloudAsset) => {
    const matchingLocal = localByCloudId.get(cloudAsset.id);
    if (!matchingLocal) return cloudAsset;
    return {
      ...cloudAsset,
      ...(matchingLocal.localBlobKey && !cloudAsset.localBlobKey
        ? { localBlobKey: matchingLocal.localBlobKey }
        : {}),
      ...(matchingLocal.localBlobKey && !cloudAsset.storageFileId
        ? { storageProvider: 'local-indexeddb' as const }
        : {}),
    };
  });

  const { merged: mergedMediaAssets } = mergeEntityList(
    remappedLocalMedia,
    hydratedCloudMedia,
    legacyMaps.mediaAssets,
    syncMap.assetIds
  );

  const { merged: mergedIdeas } = mergeEntityList(
    local.ideas,
    cloud.ideas,
    legacyMaps.ideas
  );

  const remappedLocalPlanner = local.plannerItems.map((item) => {
    const remappedProjId = item.projectId
      ? projectLegacyToCloud[item.projectId] || item.projectId
      : undefined;
    return remappedProjId === item.projectId ? item : { ...item, projectId: remappedProjId };
  });

  const { merged: mergedPlannerItems } = mergeEntityList(
    remappedLocalPlanner,
    cloud.plannerItems,
    legacyMaps.plannerItems
  );

  const { merged: mergedMessages } = mergeEntityList(
    local.assistantMessages,
    cloud.assistantMessages,
    legacyMaps.assistantMessages
  );

  // Also remap assignedAssetId on preserved local project scenes if those assets moved to cloud IDs
  const finalProjects = mergedProjects.map((proj) => {
    if (cloud.projects.some((cp) => cp.id === proj.id)) return proj;
    const hasRemappedScene = proj.scenes.some(
      (s) => s.assignedAssetId && assetLegacyToCloud[s.assignedAssetId]
    );
    if (!hasRemappedScene) return proj;
    return {
      ...proj,
      scenes: proj.scenes.map((s) =>
        s.assignedAssetId && assetLegacyToCloud[s.assignedAssetId]
          ? { ...s, assignedAssetId: assetLegacyToCloud[s.assignedAssetId] }
          : s
      ),
    };
  });

  const mappedLocalActive =
    projectLegacyToCloud[local.activeProjectId] || local.activeProjectId;

  const activeProjectId =
    (finalProjects.some((p) => p.id === mappedLocalActive) && mappedLocalActive) ||
    (finalProjects.some((p) => p.id === cloud.activeProjectId) && cloud.activeProjectId) ||
    finalProjects[0]?.id ||
    local.activeProjectId;

  const { merged: mergedCollections } = mergeEntityList(
    local.ideaCollections || [],
    cloud.ideaCollections || [],
    {}
  );

  const { merged: mergedCampaigns } = mergeEntityList(
    local.campaigns || [],
    cloud.campaigns || [],
    {}
  );

  const remappedLocalScripts = (local.scripts || []).map((script) => {
    const remappedProjId = script.projectId
      ? projectLegacyToCloud[script.projectId] || script.projectId
      : script.projectId;
    return remappedProjId === script.projectId
      ? script
      : { ...script, projectId: remappedProjId };
  });

  const { merged: mergedScripts } = mergeEntityList(
    remappedLocalScripts,
    cloud.scripts || [],
    {}
  );

  const { merged: mergedScriptCollections } = mergeEntityList(
    local.scriptCollections || [],
    cloud.scriptCollections || [],
    {}
  );

  const { merged: mergedScriptTemplates } = mergeEntityList(
    local.scriptTemplates || [],
    cloud.scriptTemplates || [],
    {}
  );

  const { merged: mergedSavedHooks } = mergeEntityList(
    local.savedHooks || [],
    cloud.savedHooks || [],
    {}
  );

  const remappedLocalVideoProjects = (local.videoProjects || []).map((vp) => {
    const remappedProjId = vp.projectId
      ? projectLegacyToCloud[vp.projectId] || vp.projectId
      : vp.projectId;
    return remappedProjId === vp.projectId ? vp : { ...vp, projectId: remappedProjId };
  });

  const { merged: mergedVideoProjects } = mergeEntityList(
    remappedLocalVideoProjects,
    cloud.videoProjects || [],
    {}
  );

  const { merged: mergedVideoTemplates } = mergeEntityList(
    local.videoTemplates || [],
    cloud.videoTemplates || [],
    {}
  );

  const remappedLocalDesigns = (local.designs || []).map((design) => {
    const remappedProjId = design.projectId
      ? projectLegacyToCloud[design.projectId] || design.projectId
      : design.projectId;
    return remappedProjId === design.projectId
      ? design
      : { ...design, projectId: remappedProjId };
  });

  const { merged: mergedDesigns } = mergeEntityList(
    remappedLocalDesigns,
    cloud.designs || [],
    {}
  );

  const { merged: mergedDesignTemplates } = mergeEntityList(
    local.designTemplates || [],
    cloud.designTemplates || [],
    {}
  );

  const { merged: mergedDesignCollections } = mergeEntityList(
    local.designCollections || [],
    cloud.designCollections || [],
    {}
  );

  const { merged: mergedBrandKits } = mergeEntityList(
    local.brandKits || [],
    cloud.brandKits || [],
    {}
  );

  const { merged: mergedColorPalettes } = mergeEntityList(
    local.colorPalettes || [],
    cloud.colorPalettes || [],
    {}
  );

  const { merged: mergedMediaFolders } = mergeEntityList(
    local.mediaFolders || [],
    cloud.mediaFolders || [],
    {}
  );

  const { merged: mergedMediaCollections } = mergeEntityList(
    local.mediaCollections || [],
    cloud.mediaCollections || [],
    {}
  );

  // Stage 10: Remap projectId & mediaAssetIds on local review items and deduplicate against cloud
  const remappedLocalReviewItems = (local.reviewItems || []).map((item) => {
    const mappedProjectId = item.projectId
      ? projectLegacyToCloud[item.projectId] || item.projectId
      : item.projectId;
    const remappedPackages: ReviewContentItem['packages'] = {};
    for (const [platformKey, pkg] of Object.entries(item.packages || {})) {
      if (!pkg) continue;
      remappedPackages[platformKey as keyof ReviewContentItem['packages']] = {
        ...pkg,
        coverAssetId: pkg.coverAssetId
          ? assetLegacyToCloud[pkg.coverAssetId] || pkg.coverAssetId
          : pkg.coverAssetId,
        thumbnailAssetId: pkg.thumbnailAssetId
          ? assetLegacyToCloud[pkg.thumbnailAssetId] || pkg.thumbnailAssetId
          : pkg.thumbnailAssetId,
        mediaAssetIds: (pkg.mediaAssetIds || []).map((aid) => assetLegacyToCloud[aid] || aid),
      };
    }
    return {
      ...item,
      projectId: mappedProjectId,
      mediaAssetIds: (item.mediaAssetIds || []).map((aid) => assetLegacyToCloud[aid] || aid),
      packages: remappedPackages,
    };
  });

  const cloudReviewProjectSet = new Set(
    (cloud.reviewItems || []).map((ri) => `${ri.projectId}::${ri.title.toLowerCase()}`)
  );
  const { merged: mergedReviewItems } = mergeEntityList(
    remappedLocalReviewItems.filter(
      (localRi) =>
        !(
          localRi.id.startsWith('rev-') &&
          cloudReviewProjectSet.has(`${localRi.projectId}::${localRi.title.toLowerCase()}`)
        )
    ),
    cloud.reviewItems || [],
    legacyMaps.reviewItems || {}
  );

  const { merged: mergedReviewChecklistTemplates } = mergeEntityList(
    local.reviewChecklistTemplates || [],
    cloud.reviewChecklistTemplates || [],
    {}
  );

  const remappedLocalHistory = (local.publishingHistory || []).map((entry) => ({
    ...entry,
    projectId: entry.projectId
      ? projectLegacyToCloud[entry.projectId] || entry.projectId
      : entry.projectId,
    reviewItemId:
      (legacyMaps.reviewItems && legacyMaps.reviewItems[entry.reviewItemId]) ||
      entry.reviewItemId,
  }));

  const { merged: mergedPublishingHistory } = mergeEntityList(
    remappedLocalHistory,
    cloud.publishingHistory || [],
    {}
  );

  // Stage 11: Analytics Lab non-destructive merge preserving all historical snapshots
  const remappedLocalSnapshots = (local.analyticsSnapshots || []).map((snap) => ({
    ...snap,
    projectId: snap.projectId
      ? projectLegacyToCloud[snap.projectId] || snap.projectId
      : snap.projectId,
    reviewItemId:
      snap.reviewItemId && legacyMaps.reviewItems?.[snap.reviewItemId]
        ? legacyMaps.reviewItems[snap.reviewItemId]
        : snap.reviewItemId,
  }));
  const cloudSnapshotFpSet = new Set(
    (cloud.analyticsSnapshots || []).map((s) => computeSnapshotFingerprint(s))
  );
  const { merged: mergedAnalyticsSnapshots } = mergeEntityList(
    remappedLocalSnapshots.filter(
      (localSnap) => !cloudSnapshotFpSet.has(computeSnapshotFingerprint(localSnap))
    ),
    cloud.analyticsSnapshots || [],
    legacyMaps.analyticsRecords || {}
  );

  const mergedPlatformAccounts = mergePlatformAccounts([
    ...(local.platformAccounts || []),
    ...(cloud.platformAccounts || []),
  ]);

  const cloudGrowthFpSet = new Set(
    (cloud.accountGrowthSnapshots || []).map((g) => computeGrowthFingerprint(g))
  );
  const { merged: mergedAccountGrowthSnapshots } = mergeEntityList(
    (local.accountGrowthSnapshots || []).filter(
      (localG) => !cloudGrowthFpSet.has(computeGrowthFingerprint(localG))
    ),
    cloud.accountGrowthSnapshots || [],
    legacyMaps.analyticsRecords || {}
  );

  const { merged: mergedAnalyticsImportBatches } = mergeEntityList(
    local.analyticsImportBatches || [],
    cloud.analyticsImportBatches || [],
    {}
  );

  const remappedLocalExperiments = (local.analyticsExperiments || []).map((exp) => ({
    ...exp,
    projectId: exp.projectId
      ? projectLegacyToCloud[exp.projectId] || exp.projectId
      : exp.projectId,
  }));
  const { merged: mergedAnalyticsExperiments } = mergeEntityList(
    remappedLocalExperiments,
    cloud.analyticsExperiments || [],
    legacyMaps.analyticsRecords || {}
  );

  const remappedLocalGoals = (local.analyticsGoals || []).map((goal) => ({
    ...goal,
    projectId: goal.projectId
      ? projectLegacyToCloud[goal.projectId] || goal.projectId
      : goal.projectId,
  }));
  const { merged: mergedAnalyticsGoals } = mergeEntityList(
    remappedLocalGoals,
    cloud.analyticsGoals || [],
    legacyMaps.analyticsRecords || {}
  );

  const remappedLocalAiReports = (local.analyticsAiReports || []).map((rep) => ({
    ...rep,
    linkedProjectId: rep.linkedProjectId
      ? projectLegacyToCloud[rep.linkedProjectId] || rep.linkedProjectId
      : rep.linkedProjectId,
  }));
  const { merged: mergedAnalyticsAiReports } = mergeEntityList(
    remappedLocalAiReports,
    cloud.analyticsAiReports || [],
    legacyMaps.analyticsRecords || {}
  );

  const remappedLocalSavedReports = (local.analyticsSavedReports || []).map((rep) => ({
    ...rep,
    projectId: rep.projectId
      ? projectLegacyToCloud[rep.projectId] || rep.projectId
      : rep.projectId,
  }));
  const { merged: mergedAnalyticsSavedReports } = mergeEntityList(
    remappedLocalSavedReports,
    cloud.analyticsSavedReports || [],
    legacyMaps.analyticsRecords || {}
  );

  // Stage 13: Productivity Hub non-destructive merge with project ID remapping & duplicate prevention
  const prodLegacy = legacyMaps.productivityRecords || {};
  const remappedLocalTasks = (local.creatorTasks || []).map((t) => ({
    ...t,
    projectId: t.projectId ? projectLegacyToCloud[t.projectId] || t.projectId : t.projectId,
  }));
  const { merged: mergedCreatorTasks } = mergeEntityList(
    remappedLocalTasks,
    cloud.creatorTasks || [],
    prodLegacy
  );
  const { merged: mergedWorkflowAutomations } = mergeEntityList(
    local.workflowAutomations || [],
    cloud.workflowAutomations || [],
    prodLegacy
  );
  const { merged: mergedWorkflowExecutions } = mergeEntityList(
    local.workflowExecutions || [],
    cloud.workflowExecutions || [],
    prodLegacy
  );
  const remappedLocalCreatorCampaigns = (local.creatorCampaigns || []).map((c) => ({
    ...c,
    projectIds: (c.projectIds || []).map((pid) => projectLegacyToCloud[pid] || pid),
    mediaAssetIds: (c.mediaAssetIds || []).map((aid) => assetLegacyToCloud[aid] || aid),
  }));
  const { merged: mergedCreatorCampaigns } = mergeEntityList(
    remappedLocalCreatorCampaigns,
    cloud.creatorCampaigns || [],
    prodLegacy
  );
  const remappedLocalKnowledgeNotes = (local.knowledgeNotes || []).map((n) => ({
    ...n,
    linkedProjectIds: (n.linkedProjectIds || []).map((pid) => projectLegacyToCloud[pid] || pid),
  }));
  const { merged: mergedKnowledgeNotes } = mergeEntityList(
    remappedLocalKnowledgeNotes,
    cloud.knowledgeNotes || [],
    prodLegacy
  );
  const { merged: mergedKnowledgeFolders } = mergeEntityList(
    local.knowledgeFolders || [],
    cloud.knowledgeFolders || [],
    prodLegacy
  );
  const remappedLocalRepurposed = (local.repurposedItems || []).map((r) => ({
    ...r,
    sourceProjectId: r.sourceProjectId
      ? projectLegacyToCloud[r.sourceProjectId] || r.sourceProjectId
      : r.sourceProjectId,
  }));
  const { merged: mergedRepurposedItems } = mergeEntityList(
    remappedLocalRepurposed,
    cloud.repurposedItems || [],
    prodLegacy
  );
  const { merged: mergedProductivityTemplates } = mergeEntityList(
    local.productivityTemplates || [],
    cloud.productivityTemplates || [],
    prodLegacy
  );
  const { merged: mergedCreatorNotifications } = mergeEntityList(
    local.creatorNotifications || [],
    cloud.creatorNotifications || [],
    prodLegacy
  );

  return {
    merged: {
      projects: finalProjects,
      activeProjectId,
      ideas: mergedIdeas,
      ideaCollections: mergedCollections,
      plannerItems: mergedPlannerItems,
      campaigns: mergedCampaigns,
      schedulingPreferences: cloud.schedulingPreferences || local.schedulingPreferences,
      scripts: mergedScripts,
      scriptCollections: mergedScriptCollections,
      scriptTemplates: mergedScriptTemplates,
      savedHooks: mergedSavedHooks,
      videoProjects: mergedVideoProjects,
      videoTemplates: mergedVideoTemplates,
      designs: mergedDesigns,
      designTemplates: mergedDesignTemplates,
      designCollections: mergedDesignCollections,
      brandKits: mergedBrandKits,
      colorPalettes: mergedColorPalettes,
      mediaAssets: mergedMediaAssets,
      mediaFolders: mergedMediaFolders,
      mediaCollections: mergedMediaCollections,
      reviewItems: mergedReviewItems,
      reviewChecklistTemplates: mergedReviewChecklistTemplates,
      publishingHistory: mergedPublishingHistory,
      analyticsSnapshots: mergedAnalyticsSnapshots,
      platformAccounts: mergedPlatformAccounts,
      accountGrowthSnapshots: mergedAccountGrowthSnapshots,
      analyticsImportBatches: mergedAnalyticsImportBatches,
      analyticsExperiments: mergedAnalyticsExperiments,
      analyticsGoals: mergedAnalyticsGoals,
      analyticsAiReports: mergedAnalyticsAiReports,
      analyticsSavedReports: mergedAnalyticsSavedReports,
      creatorTasks: mergedCreatorTasks,
      workflowAutomations: mergedWorkflowAutomations,
      workflowExecutions: mergedWorkflowExecutions,
      creatorCampaigns: mergedCreatorCampaigns,
      knowledgeNotes: mergedKnowledgeNotes,
      knowledgeFolders: mergedKnowledgeFolders,
      repurposedItems: mergedRepurposedItems,
      productivityTemplates: mergedProductivityTemplates,
      creatorNotifications: mergedCreatorNotifications,
      assistantMessages: mergedMessages,
      settings: cloud.settings || local.settings,
    },
    cloudProjectCount: cloud.projects.length,
    preservedGuestProjects,
  };
}

export function createWorkspaceSyncService(
  dbService = createAppwriteDatabaseService()
) {
  async function syncGuestWorkspaceToCloud(
    user: AppwriteAuthUser,
    workspace: WorkspaceSnapshot
  ): Promise<SyncReport> {
    if (!user?.$id) {
      throw new Error('Authentication required before syncing local workspace to Appwrite Cloud.');
    }

    const existingMapping = loadLocalSyncMapping(user.$id);
    const projectIdMap: Record<string, string> = { ...existingMapping.projectIds };
    const assetIdMap: Record<string, string> = { ...existingMapping.assetIds };
    const report: SyncReport = {
      syncedAt: new Date().toISOString(),
      projectsSynced: 0,
      scriptsSynced: 0,
      scriptVersionsSynced: 0,
      scenesSynced: 0,
      assetsSynced: 0,
      ideasSynced: 0,
      plannerItemsSynced: 0,
      reviewItemsSynced: 0,
      messagesSynced: 0,
      settingsSynced: false,
      localStoragePreserved: true,
      projectIdMap,
      assetIdMap,
    };

    try {
      // 1. Sync projects first so child entities resolve verified cloud project_id
      for (const proj of workspace.projects) {
        const cloudProj = await dbService.createProjectRow(proj, proj.id);
        projectIdMap[proj.id] = cloudProj.$id;
        report.projectsSynced += 1;
      }

      // 2. Sync media assets before video scenes so assigned_asset_id links cleanly
      for (const asset of workspace.mediaAssets) {
        const extAsset = asset as ExtendedMediaAsset;
        const mappedProjectId = asset.assignedProjectId
          ? projectIdMap[asset.assignedProjectId] || asset.assignedProjectId
          : undefined;
        const cloudAsset = await dbService.createMediaAsset(
          {
            ...extAsset,
            assignedProjectId: mappedProjectId,
          },
          asset.id
        );
        assetIdMap[asset.id] = cloudAsset.id;
        report.assetsSynced += 1;
      }

      // 3. Sync project scripts, versions, and storyboard scenes
      for (const proj of workspace.projects) {
        const cloudProjectId = projectIdMap[proj.id];
        if (!cloudProjectId) continue;

        await dbService.upsertProjectScript(cloudProjectId, {
          hook: proj.script.hook,
          intro: proj.script.intro,
          mainBody: proj.script.mainBody,
          outro: proj.script.outro,
        });
        report.scriptsSynced += 1;

        for (const ver of proj.script.versions) {
          await dbService.createScriptVersion(cloudProjectId, ver, ver.id);
          report.scriptVersionsSynced += 1;
        }

        for (const scene of proj.scenes) {
          const mappedAssetId = scene.assignedAssetId
            ? assetIdMap[scene.assignedAssetId] || scene.assignedAssetId
            : undefined;
          await dbService.upsertVideoScene(
            cloudProjectId,
            {
              ...scene,
              assignedAssetId: mappedAssetId,
            },
            scene.id
          );
          report.scenesSynced += 1;
        }
      }

      // 4. Sync ideas
      for (const idea of workspace.ideas) {
        await dbService.upsertIdea(idea, idea.id);
        report.ideasSynced += 1;
      }

      // 5. Sync planner items
      for (const item of workspace.plannerItems) {
        const mappedProjectId = item.projectId
          ? projectIdMap[item.projectId] || item.projectId
          : undefined;
        await dbService.upsertPlannerItem(
          {
            ...item,
            projectId: mappedProjectId,
          },
          item.id
        );
        report.plannerItemsSynced += 1;
      }

      // 6. Sync assistant messages
      for (const msg of workspace.assistantMessages) {
        await dbService.createAssistantMessage(msg, msg.id);
        report.messagesSynced += 1;
      }

      // 7. Sync 1:1 user settings + active project pointer + migration timestamp
      const mappedActiveProjectId = workspace.activeProjectId
        ? projectIdMap[workspace.activeProjectId] || null
        : null;

      const remappedStudioScripts = workspace.scripts?.map((script) => ({
        ...script,
        projectId: script.projectId
          ? projectIdMap[script.projectId] || script.projectId
          : script.projectId,
      }));

      const remappedVideoProjects = workspace.videoProjects?.map((vp) => ({
        ...vp,
        projectId: vp.projectId ? projectIdMap[vp.projectId] || vp.projectId : vp.projectId,
      }));

      const remappedDesigns = workspace.designs?.map((design) => ({
        ...design,
        projectId: design.projectId
          ? projectIdMap[design.projectId] || design.projectId
          : design.projectId,
      }));

      const mediaMetadataMap: Record<string, StoredMediaAssetMeta> = {};
      for (const asset of workspace.mediaAssets) {
        const cloudAssetId = assetIdMap[asset.id] || asset.id;
        mediaMetadataMap[cloudAssetId] = extractStoredMediaMeta(asset);
      }

      const reviewIdMap: Record<string, string> = {};
      const remappedReviewItems = workspace.reviewItems?.map((item) => {
        const remappedPackages: ReviewContentItem['packages'] = {};
        for (const [platformKey, pkg] of Object.entries(item.packages || {})) {
          if (!pkg) continue;
          remappedPackages[platformKey as keyof ReviewContentItem['packages']] = {
            ...pkg,
            coverAssetId: pkg.coverAssetId
              ? assetIdMap[pkg.coverAssetId] || pkg.coverAssetId
              : pkg.coverAssetId,
            thumbnailAssetId: pkg.thumbnailAssetId
              ? assetIdMap[pkg.thumbnailAssetId] || pkg.thumbnailAssetId
              : pkg.thumbnailAssetId,
            mediaAssetIds: (pkg.mediaAssetIds || []).map((aid) => assetIdMap[aid] || aid),
          };
        }
        return {
          ...item,
          projectId: item.projectId
            ? projectIdMap[item.projectId] || item.projectId
            : item.projectId,
          mediaAssetIds: (item.mediaAssetIds || []).map((aid) => assetIdMap[aid] || aid),
          packages: remappedPackages,
        };
      });

      if (remappedReviewItems && remappedReviewItems.length > 0 && dbService.upsertReviewRecord) {
        for (const rev of remappedReviewItems) {
          const syncedRev = await dbService.upsertReviewRecord(rev, rev.id);
          if (syncedRev) {
            reviewIdMap[rev.id] = syncedRev.id;
            report.reviewItemsSynced = (report.reviewItemsSynced || 0) + 1;
          }
        }
      }

      const remappedPublishingHistory = workspace.publishingHistory?.map((entry) => ({
        ...entry,
        projectId: entry.projectId
          ? projectIdMap[entry.projectId] || entry.projectId
          : entry.projectId,
        reviewItemId: reviewIdMap[entry.reviewItemId] || entry.reviewItemId,
      }));

      // Stage 11: Analytics Lab remapping & idempotent analytics_records upsert
      const remappedAnalyticsSnapshots = workspace.analyticsSnapshots?.map((snap) => ({
        ...snap,
        projectId: snap.projectId ? projectIdMap[snap.projectId] || snap.projectId : snap.projectId,
        reviewItemId:
          snap.reviewItemId && reviewIdMap[snap.reviewItemId]
            ? reviewIdMap[snap.reviewItemId]
            : snap.reviewItemId,
      }));
      const remappedAnalyticsExperiments = workspace.analyticsExperiments?.map((exp) => ({
        ...exp,
        projectId: exp.projectId ? projectIdMap[exp.projectId] || exp.projectId : exp.projectId,
      }));
      const remappedAnalyticsGoals = workspace.analyticsGoals?.map((goal) => ({
        ...goal,
        projectId: goal.projectId ? projectIdMap[goal.projectId] || goal.projectId : goal.projectId,
      }));
      const remappedAnalyticsAiReports = workspace.analyticsAiReports?.map((rep) => ({
        ...rep,
        linkedProjectId: rep.linkedProjectId
          ? projectIdMap[rep.linkedProjectId] || rep.linkedProjectId
          : rep.linkedProjectId,
      }));
      const remappedAnalyticsSavedReports = workspace.analyticsSavedReports?.map((rep) => ({
        ...rep,
        projectId: rep.projectId ? projectIdMap[rep.projectId] || rep.projectId : rep.projectId,
      }));

      if (dbService.upsertAnalyticsRecord) {
        const upserts: Array<{
          legacyId: string;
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
        }> = [];

        for (const snap of remappedAnalyticsSnapshots || []) {
          upserts.push({
            legacyId: snap.id,
            recordKind: 'content-snapshot',
            platform: snap.platform,
            projectId: snap.projectId || '',
            contentId: snap.contentId,
            title: snap.contentTitle,
            source: snap.source,
            recordedAt: snap.recordedAt,
            createdAt: snap.createdAt,
            updatedAt: snap.recordedAt,
            payload: snap,
          });
        }
        for (const acct of workspace.platformAccounts || []) {
          if (acct.handle || acct.displayName || acct.notes) {
            upserts.push({
              legacyId: acct.id,
              recordKind: 'platform-account',
              platform: acct.platform,
              projectId: '',
              contentId: '',
              title: acct.displayName || acct.handle || acct.platform,
              source: 'manual',
              recordedAt: acct.updatedAt,
              createdAt: acct.updatedAt,
              updatedAt: acct.updatedAt,
              payload: acct,
            });
          }
        }
        for (const growth of workspace.accountGrowthSnapshots || []) {
          upserts.push({
            legacyId: growth.id,
            recordKind: 'growth-snapshot',
            platform: growth.platform,
            projectId: '',
            contentId: '',
            title: `${growth.platform} followers (${growth.recordedAt})`,
            source: growth.source,
            recordedAt: growth.recordedAt,
            createdAt: growth.createdAt,
            updatedAt: growth.createdAt,
            payload: growth,
          });
        }
        for (const exp of remappedAnalyticsExperiments || []) {
          upserts.push({
            legacyId: exp.id,
            recordKind: 'experiment',
            platform: exp.platform || '',
            projectId: exp.projectId || '',
            contentId: '',
            title: exp.title,
            source: 'manual',
            recordedAt: exp.startDate,
            createdAt: exp.createdAt,
            updatedAt: exp.updatedAt,
            payload: exp,
          });
        }
        for (const goal of remappedAnalyticsGoals || []) {
          upserts.push({
            legacyId: goal.id,
            recordKind: 'goal',
            platform: goal.platform || '',
            projectId: goal.projectId || '',
            contentId: '',
            title: goal.title,
            source: !goal.useAutoTracking ? 'manual' : 'derived',
            recordedAt: goal.endDate,
            createdAt: goal.createdAt,
            updatedAt: goal.updatedAt,
            payload: goal,
          });
        }
        for (const aiRep of remappedAnalyticsAiReports || []) {
          upserts.push({
            legacyId: aiRep.id,
            recordKind: 'ai-report',
            platform: '',
            projectId: aiRep.linkedProjectId || '',
            contentId: '',
            title: `AI Analysis (${aiRep.focusArea} — ${aiRep.periodLabel})`,
            source: 'ai-analysis',
            recordedAt: aiRep.createdAt,
            createdAt: aiRep.createdAt,
            updatedAt: aiRep.createdAt,
            payload: aiRep,
          });
        }
        for (const savedRep of remappedAnalyticsSavedReports || []) {
          upserts.push({
            legacyId: savedRep.id,
            recordKind: 'saved-report',
            platform: savedRep.platforms.join(', '),
            projectId: savedRep.projectId || '',
            contentId: '',
            title: savedRep.title,
            source: 'report',
            recordedAt: savedRep.createdAt,
            createdAt: savedRep.createdAt,
            updatedAt: savedRep.createdAt,
            payload: savedRep,
          });
        }

        for (const item of upserts) {
          const synced = await dbService.upsertAnalyticsRecord(item, item.legacyId);
          if (synced) {
            report.analyticsRecordsSynced = (report.analyticsRecordsSynced || 0) + 1;
          }
        }
      }

      // Stage 13: Remap and upsert Productivity Hub entities into productivity_records
      const remappedCreatorTasks = workspace.creatorTasks?.map((t) => ({
        ...t,
        projectId: t.projectId ? projectIdMap[t.projectId] || t.projectId : t.projectId,
      }));
      const remappedCreatorCampaigns = workspace.creatorCampaigns?.map((c) => ({
        ...c,
        projectIds: (c.projectIds || []).map((pid) => projectIdMap[pid] || pid),
        mediaAssetIds: (c.mediaAssetIds || []).map((aid) => assetIdMap[aid] || aid),
      }));
      const remappedKnowledgeNotes = workspace.knowledgeNotes?.map((n) => ({
        ...n,
        linkedProjectIds: (n.linkedProjectIds || []).map((pid) => projectIdMap[pid] || pid),
      }));
      const remappedRepurposedItems = workspace.repurposedItems?.map((r) => ({
        ...r,
        sourceProjectId: r.sourceProjectId
          ? projectIdMap[r.sourceProjectId] || r.sourceProjectId
          : r.sourceProjectId,
      }));

      if (dbService.upsertProductivityRecord) {
        const prodUpserts: Array<{
          legacyId: string;
          recordKind:
            | 'task'
            | 'workflow'
            | 'workflow-execution'
            | 'campaign'
            | 'knowledge-note'
            | 'knowledge-folder'
            | 'repurposed-content'
            | 'productivity-template'
            | 'in-app-notification';
          status: string;
          projectId: string;
          campaignId: string;
          title: string;
          createdAt: string;
          updatedAt: string;
          payload: unknown;
        }> = [];

        for (const t of remappedCreatorTasks || []) {
          prodUpserts.push({
            legacyId: t.id,
            recordKind: 'task',
            status: t.status,
            projectId: t.projectId || '',
            campaignId: t.campaignId || '',
            title: t.title,
            createdAt: t.createdAt,
            updatedAt: t.updatedAt,
            payload: t,
          });
        }
        for (const wf of workspace.workflowAutomations || []) {
          prodUpserts.push({
            legacyId: wf.id,
            recordKind: 'workflow',
            status: wf.enabled ? 'enabled' : 'disabled',
            projectId: '',
            campaignId: '',
            title: wf.name,
            createdAt: wf.createdAt,
            updatedAt: wf.updatedAt,
            payload: wf,
          });
        }
        for (const exec of (workspace.workflowExecutions || []).slice(0, 60)) {
          prodUpserts.push({
            legacyId: exec.id,
            recordKind: 'workflow-execution',
            status: exec.status,
            projectId: '',
            campaignId: '',
            title: exec.workflowName,
            createdAt: exec.executedAt,
            updatedAt: exec.executedAt,
            payload: exec,
          });
        }
        for (const camp of remappedCreatorCampaigns || []) {
          prodUpserts.push({
            legacyId: camp.id,
            recordKind: 'campaign',
            status: camp.status,
            projectId: camp.projectIds[0] || '',
            campaignId: camp.id,
            title: camp.name,
            createdAt: camp.createdAt,
            updatedAt: camp.updatedAt,
            payload: camp,
          });
        }
        for (const note of remappedKnowledgeNotes || []) {
          prodUpserts.push({
            legacyId: note.id,
            recordKind: 'knowledge-note',
            status: note.isArchived ? 'archived' : note.verificationStatus,
            projectId: note.linkedProjectIds[0] || '',
            campaignId: note.linkedCampaignIds[0] || '',
            title: note.title,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
            payload: note,
          });
        }
        for (const folder of workspace.knowledgeFolders || []) {
          prodUpserts.push({
            legacyId: folder.id,
            recordKind: 'knowledge-folder',
            status: 'active',
            projectId: '',
            campaignId: '',
            title: folder.name,
            createdAt: folder.createdAt,
            updatedAt: folder.updatedAt,
            payload: folder,
          });
        }
        for (const rep of remappedRepurposedItems || []) {
          prodUpserts.push({
            legacyId: rep.id,
            recordKind: 'repurposed-content',
            status: rep.provenance,
            projectId: rep.sourceProjectId || '',
            campaignId: rep.campaignId || '',
            title: rep.title,
            createdAt: rep.createdAt,
            updatedAt: rep.updatedAt,
            payload: rep,
          });
        }
        for (const tpl of (workspace.productivityTemplates || []).filter((t) => !t.isBuiltIn)) {
          prodUpserts.push({
            legacyId: tpl.id,
            recordKind: 'productivity-template',
            status: tpl.category,
            projectId: '',
            campaignId: '',
            title: tpl.name,
            createdAt: tpl.createdAt,
            updatedAt: tpl.updatedAt,
            payload: tpl,
          });
        }

        for (const item of prodUpserts) {
          const synced = await dbService.upsertProductivityRecord(item, item.legacyId);
          if (synced) {
            report.productivityRecordsSynced = (report.productivityRecordsSynced || 0) + 1;
          }
        }
      }

      await dbService.upsertUserSettings(workspace.settings, {
        lastActiveProjectId: mappedActiveProjectId,
        migratedLocalV2At: report.syncedAt,
        ideaCollections: workspace.ideaCollections,
        plannerCampaigns: workspace.campaigns,
        plannerPrefs: workspace.schedulingPreferences,
        studioScripts: remappedStudioScripts,
        scriptCollections: workspace.scriptCollections,
        scriptTemplates: workspace.scriptTemplates,
        savedHooks: workspace.savedHooks,
        videoProjects: remappedVideoProjects,
        videoTemplates: workspace.videoTemplates,
        designProjects: remappedDesigns,
        designTemplates: workspace.designTemplates,
        designCollections: workspace.designCollections,
        brandKits: workspace.brandKits,
        colorPalettes: workspace.colorPalettes,
        mediaFolders: workspace.mediaFolders,
        mediaCollections: workspace.mediaCollections,
        mediaMetadataMap,
        reviewItems: remappedReviewItems,
        reviewChecklistTemplates: workspace.reviewChecklistTemplates,
        publishingHistory: remappedPublishingHistory,
        analyticsSnapshots: remappedAnalyticsSnapshots,
        platformAccounts: workspace.platformAccounts,
        accountGrowthSnapshots: workspace.accountGrowthSnapshots,
        analyticsImportBatches: workspace.analyticsImportBatches,
        analyticsExperiments: remappedAnalyticsExperiments,
        analyticsGoals: remappedAnalyticsGoals,
        analyticsAiReports: remappedAnalyticsAiReports,
        analyticsSavedReports: remappedAnalyticsSavedReports,
        creatorTasks: remappedCreatorTasks,
        workflowAutomations: workspace.workflowAutomations,
        workflowExecutions: workspace.workflowExecutions,
        creatorCampaigns: remappedCreatorCampaigns,
        knowledgeNotes: remappedKnowledgeNotes,
        knowledgeFolders: workspace.knowledgeFolders,
        repurposedItems: remappedRepurposedItems,
        productivityTemplates: workspace.productivityTemplates,
        creatorNotifications: workspace.creatorNotifications,
      });
      report.settingsSynced = true;

      saveLocalSyncMapping(user.$id, {
        lastSyncedAt: report.syncedAt,
        projectIds: projectIdMap,
        assetIds: assetIdMap,
      });

      return report;
    } catch (err) {
      throw new WorkspaceSyncError(
        err instanceof Error
          ? `Cloud sync interrupted: ${err.message}. Your local workspace (${GUEST_WORKSPACE_STORAGE_KEY}) was NOT deleted; retry sync safely without duplicates.`
          : 'Cloud sync interrupted. Local workspace preserved.',
        report
      );
    }
  }

  async function fetchCloudWorkspaceWithLegacyMaps(user: AppwriteAuthUser): Promise<{
    snapshot: WorkspaceSnapshot;
    legacyMaps: CloudLegacyIdMaps;
  } | null> {
    if (!user?.$id) return null;

    const projectRows = await dbService.listProjectRows();
    if (projectRows.length === 0) {
      return null;
    }

    const [
      scriptRows,
      versionRows,
      sceneRows,
      mediaRows,
      ideaRows,
      plannerRows,
      messageRows,
      reviewRows,
      analyticsRows,
      productivityRows,
      settingsResult,
    ] = await Promise.all([
      dbService.listProjectScripts(),
      dbService.listScriptVersions(),
      dbService.listVideoScenes(),
      dbService.listMediaAssetRows(),
      dbService.listIdeaRows(),
      dbService.listPlannerItemRows(),
      dbService.listAssistantMessageRows(),
      dbService.listReviewRecordRows ? dbService.listReviewRecordRows() : Promise.resolve([]),
      dbService.listAnalyticsRecordRows ? dbService.listAnalyticsRecordRows() : Promise.resolve([]),
      dbService.listProductivityRecordRows
        ? dbService.listProductivityRecordRows()
        : Promise.resolve([]),
      dbService.getUserSettingsRow(),
    ]);

    const projects: Project[] = projectRows.map((row) => {
      const scriptRow = scriptRows.find((s) => s.project_id === row.$id) ?? null;
      const versions = versionRows
        .filter((v) => v.project_id === row.$id)
        .map(dbService.mapScriptVersionRow);
      const scenes = sceneRows
        .filter((s) => s.project_id === row.$id)
        .map(dbService.mapVideoSceneRow)
        .sort((a, b) => a.order - b.order);
      return dbService.mapProjectRow(row, scriptRow, versions, scenes);
    });

    const activeProjectId =
      (settingsResult?.lastActiveProjectId &&
        projects.some((p) => p.id === settingsResult.lastActiveProjectId) &&
        settingsResult.lastActiveProjectId) ||
      projects[0].id;

    const reviewItemsFromTable = reviewRows.map(dbService.mapReviewRecordRow);
    const effectiveReviewItems =
      reviewItemsFromTable.length > 0
        ? reviewItemsFromTable
        : settingsResult?.reviewItems;

    // Stage 11: Hydrate analytics collections from analytics_records table with user_settings fallback
    const mappedAnalyticsRows = analyticsRows.map(dbService.mapAnalyticsRecordRow);
    const tableSnapshots: ContentAnalyticsSnapshot[] = [];
    const tablePlatformAccounts: PlatformAccountProfile[] = [];
    const tableGrowthSnapshots: AccountGrowthSnapshot[] = [];
    const tableExperiments: AnalyticsExperiment[] = [];
    const tableGoals: AnalyticsGoal[] = [];
    const tableAiReports: AnalyticsAiReportRecord[] = [];
    const tableSavedReports: AnalyticsSavedReport[] = [];

    for (const rec of mappedAnalyticsRows) {
      if (!rec.payload || typeof rec.payload !== 'object') continue;
      if (rec.recordKind === 'content-snapshot') {
        tableSnapshots.push({ ...(rec.payload as ContentAnalyticsSnapshot), id: rec.clientLegacyId || rec.id });
      } else if (rec.recordKind === 'platform-account') {
        tablePlatformAccounts.push(rec.payload as PlatformAccountProfile);
      } else if (rec.recordKind === 'growth-snapshot') {
        tableGrowthSnapshots.push({ ...(rec.payload as AccountGrowthSnapshot), id: rec.clientLegacyId || rec.id });
      } else if (rec.recordKind === 'experiment') {
        tableExperiments.push({ ...(rec.payload as AnalyticsExperiment), id: rec.clientLegacyId || rec.id });
      } else if (rec.recordKind === 'goal') {
        tableGoals.push({ ...(rec.payload as AnalyticsGoal), id: rec.clientLegacyId || rec.id });
      } else if (rec.recordKind === 'ai-report') {
        tableAiReports.push({ ...(rec.payload as AnalyticsAiReportRecord), id: rec.clientLegacyId || rec.id });
      } else if (rec.recordKind === 'saved-report') {
        tableSavedReports.push({ ...(rec.payload as AnalyticsSavedReport), id: rec.clientLegacyId || rec.id });
      }
    }

    // Stage 13: Hydrate Productivity Hub collections from productivity_records table with user_settings fallback
    const mappedProdRows = productivityRows.map(dbService.mapProductivityRecordRow);
    const tableTasks: CreatorTask[] = [];
    const tableWorkflows: WorkflowAutomation[] = [];
    const tableWorkflowExecs: WorkflowExecutionRecord[] = [];
    const tableCampaigns: CreatorCampaign[] = [];
    const tableKnowledgeNotes: KnowledgeNote[] = [];
    const tableKnowledgeFolders: KnowledgeFolder[] = [];
    const tableRepurposed: RepurposedContentItem[] = [];
    const tableProdTemplates: ProductivityTemplate[] = [];
    const tableNotifications: CreatorNotification[] = [];

    for (const rec of mappedProdRows) {
      if (!rec.payload || typeof rec.payload !== 'object') continue;
      const resolvedId = rec.clientLegacyId || rec.id;
      if (rec.recordKind === 'task') {
        tableTasks.push({ ...(rec.payload as CreatorTask), id: resolvedId });
      } else if (rec.recordKind === 'workflow') {
        tableWorkflows.push({ ...(rec.payload as WorkflowAutomation), id: resolvedId });
      } else if (rec.recordKind === 'workflow-execution') {
        tableWorkflowExecs.push({ ...(rec.payload as WorkflowExecutionRecord), id: resolvedId });
      } else if (rec.recordKind === 'campaign') {
        tableCampaigns.push({ ...(rec.payload as CreatorCampaign), id: resolvedId });
      } else if (rec.recordKind === 'knowledge-note') {
        tableKnowledgeNotes.push({ ...(rec.payload as KnowledgeNote), id: resolvedId });
      } else if (rec.recordKind === 'knowledge-folder') {
        tableKnowledgeFolders.push({ ...(rec.payload as KnowledgeFolder), id: resolvedId });
      } else if (rec.recordKind === 'repurposed-content') {
        tableRepurposed.push({ ...(rec.payload as RepurposedContentItem), id: resolvedId });
      } else if (rec.recordKind === 'productivity-template') {
        tableProdTemplates.push({ ...(rec.payload as ProductivityTemplate), id: resolvedId });
      } else if (rec.recordKind === 'in-app-notification') {
        tableNotifications.push({ ...(rec.payload as CreatorNotification), id: resolvedId });
      }
    }

    return {
      snapshot: {
        projects,
        activeProjectId,
        ideas: ideaRows.map(dbService.mapIdeaRow),
        ideaCollections: settingsResult?.ideaCollections,
        plannerItems: plannerRows.map(dbService.mapPlannerItemRow),
        campaigns: settingsResult?.plannerCampaigns,
        schedulingPreferences: settingsResult?.plannerPrefs,
        scripts: settingsResult?.studioScripts,
        scriptCollections: settingsResult?.scriptCollections,
        scriptTemplates: settingsResult?.scriptTemplates,
        savedHooks: settingsResult?.savedHooks,
        videoProjects: settingsResult?.videoProjects,
        videoTemplates: settingsResult?.videoTemplates,
        designs: settingsResult?.designProjects,
        designTemplates: settingsResult?.designTemplates,
        designCollections: settingsResult?.designCollections,
        brandKits: settingsResult?.brandKits,
        colorPalettes: settingsResult?.colorPalettes,
        mediaAssets: mediaRows.map((row) => {
          const metaOverlay =
            settingsResult?.mediaMetadataMap?.[row.$id] ||
            (typeof row.client_legacy_id === 'string'
              ? settingsResult?.mediaMetadataMap?.[row.client_legacy_id]
              : undefined);
          return dbService.mapMediaAssetRow(row, metaOverlay);
        }),
        mediaFolders: settingsResult?.mediaFolders,
        mediaCollections: settingsResult?.mediaCollections,
        reviewItems: effectiveReviewItems,
        reviewChecklistTemplates: settingsResult?.reviewChecklistTemplates,
        publishingHistory: settingsResult?.publishingHistory,
        analyticsSnapshots:
          tableSnapshots.length > 0 ? tableSnapshots : settingsResult?.analyticsSnapshots,
        platformAccounts:
          tablePlatformAccounts.length > 0
            ? mergePlatformAccounts(tablePlatformAccounts)
            : settingsResult?.platformAccounts,
        accountGrowthSnapshots:
          tableGrowthSnapshots.length > 0
            ? tableGrowthSnapshots
            : settingsResult?.accountGrowthSnapshots,
        analyticsImportBatches: settingsResult?.analyticsImportBatches,
        analyticsExperiments:
          tableExperiments.length > 0 ? tableExperiments : settingsResult?.analyticsExperiments,
        analyticsGoals:
          tableGoals.length > 0 ? tableGoals : settingsResult?.analyticsGoals,
        analyticsAiReports:
          tableAiReports.length > 0 ? tableAiReports : settingsResult?.analyticsAiReports,
        analyticsSavedReports:
          tableSavedReports.length > 0
            ? tableSavedReports
            : settingsResult?.analyticsSavedReports,
        creatorTasks:
          tableTasks.length > 0 ? tableTasks : settingsResult?.creatorTasks,
        workflowAutomations:
          tableWorkflows.length > 0 ? tableWorkflows : settingsResult?.workflowAutomations,
        workflowExecutions:
          tableWorkflowExecs.length > 0 ? tableWorkflowExecs : settingsResult?.workflowExecutions,
        creatorCampaigns:
          tableCampaigns.length > 0 ? tableCampaigns : settingsResult?.creatorCampaigns,
        knowledgeNotes:
          tableKnowledgeNotes.length > 0 ? tableKnowledgeNotes : settingsResult?.knowledgeNotes,
        knowledgeFolders:
          tableKnowledgeFolders.length > 0
            ? tableKnowledgeFolders
            : settingsResult?.knowledgeFolders,
        repurposedItems:
          tableRepurposed.length > 0 ? tableRepurposed : settingsResult?.repurposedItems,
        productivityTemplates:
          tableProdTemplates.length > 0
            ? tableProdTemplates
            : settingsResult?.productivityTemplates,
        creatorNotifications:
          tableNotifications.length > 0
            ? tableNotifications
            : settingsResult?.creatorNotifications,
        assistantMessages: messageRows.map(dbService.mapAssistantMessageRow),
        settings:
          settingsResult?.settings || (await import('../data/demoData')).INITIAL_USER_SETTINGS,
      },
      legacyMaps: {
        projects: buildLegacyMap(projectRows),
        mediaAssets: buildLegacyMap(mediaRows),
        ideas: buildLegacyMap(ideaRows),
        plannerItems: buildLegacyMap(plannerRows),
        assistantMessages: buildLegacyMap(messageRows),
        reviewItems: buildLegacyMap(reviewRows),
        analyticsRecords: buildLegacyMap(analyticsRows),
        productivityRecords: buildLegacyMap(productivityRows),
      },
    };
  }

  async function loadCloudWorkspaceForUser(
    user: AppwriteAuthUser
  ): Promise<WorkspaceSnapshot | null> {
    const loaded = await fetchCloudWorkspaceWithLegacyMaps(user);
    return loaded?.snapshot ?? null;
  }

  async function loadAndMergeCloudWorkspaceForUser(
    user: AppwriteAuthUser,
    localWorkspace: WorkspaceSnapshot
  ): Promise<MergeCloudWorkspaceResult | null> {
    const loaded = await fetchCloudWorkspaceWithLegacyMaps(user);
    if (!loaded) return null;

    const existingMapping = loadLocalSyncMapping(user.$id);
    const result = mergeCloudIntoLocalWorkspace(localWorkspace, loaded.snapshot, {
      syncMapping: existingMapping,
      cloudLegacyMaps: loaded.legacyMaps,
    });

    saveLocalSyncMapping(user.$id, {
      lastSyncedAt: existingMapping.lastSyncedAt || new Date().toISOString(),
      projectIds: { ...existingMapping.projectIds, ...loaded.legacyMaps.projects },
      assetIds: { ...existingMapping.assetIds, ...loaded.legacyMaps.mediaAssets },
    });

    return result;
  }

  async function previewCloudMergeForUser(
    user: AppwriteAuthUser,
    localWorkspace: WorkspaceSnapshot
  ): Promise<{
    hasCloudData: boolean;
    cloudWorkspace: WorkspaceSnapshot | null;
    preview: GuestCloudMergePreview;
  }> {
    const loaded = await fetchCloudWorkspaceWithLegacyMaps(user);
    if (!loaded) {
      const emptyCloud: WorkspaceSnapshot = {
        projects: [],
        activeProjectId: '',
        ideas: [],
        plannerItems: [],
        mediaAssets: [],
        assistantMessages: [],
        settings: localWorkspace.settings,
      };
      return {
        hasCloudData: false,
        cloudWorkspace: null,
        preview: buildGuestCloudMergePreview(localWorkspace, emptyCloud),
      };
    }
    return {
      hasCloudData: true,
      cloudWorkspace: loaded.snapshot,
      preview: buildGuestCloudMergePreview(localWorkspace, loaded.snapshot),
    };
  }

  async function resolveAndApplyCloudMergeForUser(
    user: AppwriteAuthUser,
    localWorkspace: WorkspaceSnapshot,
    resolutions: Record<string, SyncConflictResolution>
  ): Promise<MergeCloudWorkspaceResult | null> {
    const loaded = await fetchCloudWorkspaceWithLegacyMaps(user);
    if (!loaded) return null;

    const existingMapping = loadLocalSyncMapping(user.$id);
    const baseResult = mergeCloudIntoLocalWorkspace(localWorkspace, loaded.snapshot, {
      syncMapping: existingMapping,
      cloudLegacyMaps: loaded.legacyMaps,
    });

    const resolvedWorkspace = applySyncConflictResolutions(
      localWorkspace,
      loaded.snapshot,
      baseResult.merged,
      resolutions
    );

    saveLocalSyncMapping(user.$id, {
      lastSyncedAt: new Date().toISOString(),
      projectIds: { ...existingMapping.projectIds, ...loaded.legacyMaps.projects },
      assetIds: { ...existingMapping.assetIds, ...loaded.legacyMaps.mediaAssets },
    });

    return {
      ...baseResult,
      merged: resolvedWorkspace,
    };
  }

  return {
    syncGuestWorkspaceToCloud,
    loadCloudWorkspaceForUser,
    loadAndMergeCloudWorkspaceForUser,
    previewCloudMergeForUser,
    resolveAndApplyCloudMergeForUser,
  };
}

export const workspaceSyncService = createWorkspaceSyncService();
