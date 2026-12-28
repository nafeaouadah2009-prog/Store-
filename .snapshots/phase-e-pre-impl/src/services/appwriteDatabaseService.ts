import { ID, Permission, Query, Role, type Models } from 'appwrite';
import { CREATORFLOW_TABLES } from '../../appwrite/schema';
import {
  APPWRITE_IDS,
  appwriteAccount,
  appwriteTablesDB,
  getAppwriteConfigStatus,
} from '../lib/appwriteClient';
import {
  requireAuthenticatedUser,
  type AccountClientLike,
} from './appwriteAuthService';
import type {
  AccountGrowthSnapshot,
  AnalyticsAiReportRecord,
  AnalyticsExperiment,
  AnalyticsGoal,
  AnalyticsImportBatch,
  AnalyticsSavedReport,
  AssistantMessage,
  BrandKit,
  CloudHealthReport,
  ContentAnalyticsSnapshot,
  CreatorCampaign,
  CreatorNotification,
  CreatorTask,
  CustomColorPalette,
  DesignCanvasConfig,
  DesignCollection,
  DesignProject,
  DesignTemplate,
  IdeaCollection,
  IdeaItem,
  KnowledgeFolder,
  KnowledgeNote,
  MediaAsset,
  MediaAssetCategory,
  MediaCollection,
  MediaFolder,
  PlannerCampaign,
  PlannerItem,
  PlannerSchedulingPreferences,
  PlatformAccountProfile,
  ProductivityTemplate,
  Project,
  PublishingHistoryRecord,
  PublishingPlatformId,
  PublishPreparationConfig,
  RepurposedContentItem,
  ReviewChecklistTemplate,
  ReviewContentItem,
  ReviewWorkflowStatus,
  SavedHook,
  ScriptCollection,
  ScriptTemplate,
  ScriptVersionSnapshot,
  StudioScript,
  UserSettings,
  VideoProductionProject,
  VideoProductionTemplate,
  VideoScene,
  WorkflowAutomation,
  WorkflowExecutionRecord,
} from '../types/creatorflow';
import { INITIAL_USER_SETTINGS } from '../data/demoData';
import { inferMediaAssetCategory } from '../utils/mediaLibraryUtils';
import {
  mapPlannerStatusToProjectStatus,
  mapPlatformIdToBaseContentPlatform,
  resolvePlannerPlatformId,
} from '../utils/plannerUtils';

export interface TablesDBLike {
  listRows<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    queries?: string[];
  }): Promise<Models.RowList<Row>>;
  createRow<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
    data: Record<string, unknown>;
    permissions?: string[];
  }): Promise<Row>;
  getRow<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
  }): Promise<Row>;
  updateRow<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
    data?: Record<string, unknown>;
    permissions?: string[];
  }): Promise<Row>;
  deleteRow(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
  }): Promise<unknown>;
}

export interface ExtendedMediaAsset extends MediaAsset {
  assetPurpose?: 'media' | 'thumbnail' | 'project_file' | 'render_output';
  storageBucket?: string;
  storageFileId?: string;
  mimeType?: string;
  sizeBytes?: number;
}

export type AnalyticsRecordKind =
  | 'content-snapshot'
  | 'platform-account'
  | 'growth-snapshot'
  | 'experiment'
  | 'goal'
  | 'ai-report'
  | 'saved-report';

export interface AnalyticsCloudRowRecord {
  id: string;
  recordKind: AnalyticsRecordKind;
  platform: string;
  projectId: string;
  contentId: string;
  title: string;
  source: string;
  recordedAt: string;
  payload: unknown;
  createdAt: string;
  updatedAt: string;
  clientLegacyId?: string;
}

export type ProductivityRecordKind =
  | 'task'
  | 'workflow'
  | 'workflow-execution'
  | 'campaign'
  | 'knowledge-note'
  | 'knowledge-folder'
  | 'repurposed-content'
  | 'productivity-template'
  | 'in-app-notification';

export interface ProductivityCloudRowRecord {
  id: string;
  recordKind: ProductivityRecordKind;
  status: string;
  projectId: string;
  campaignId: string;
  title: string;
  payload: unknown;
  createdAt: string;
  updatedAt: string;
  clientLegacyId?: string;
}

export interface StoredMediaAssetMeta {
  category?: MediaAssetCategory;
  originalFileName?: string;
  description?: string;
  notes?: string;
  tags?: string[];
  folderId?: string | null;
  collectionIds?: string[];
  isFavorite?: boolean;
  isArchived?: boolean;
  deletedAt?: string | null;
  sha256Hash?: string;
  width?: number;
  height?: number;
  durationSec?: number;
  lastUsedAt?: string;
  updatedAt?: string;
  storageProvider?: MediaAsset['storageProvider'];
  textExcerpt?: string;
}

function toAppwriteBaseMediaCategory(
  category: MediaAssetCategory | undefined
): 'image' | 'video' | 'audio' {
  if (category === 'video') return 'video';
  if (category === 'audio') return 'audio';
  return 'image';
}

export function extractStoredMediaMeta(asset: MediaAsset): StoredMediaAssetMeta {
  return {
    category: asset.category,
    ...(asset.originalFileName ? { originalFileName: asset.originalFileName } : {}),
    ...(asset.description ? { description: asset.description } : {}),
    ...(asset.notes ? { notes: asset.notes } : {}),
    ...(asset.tags && asset.tags.length > 0 ? { tags: asset.tags } : {}),
    ...(asset.folderId !== undefined ? { folderId: asset.folderId } : {}),
    ...(asset.collectionIds && asset.collectionIds.length > 0
      ? { collectionIds: asset.collectionIds }
      : {}),
    ...(asset.isFavorite ? { isFavorite: true } : {}),
    ...(asset.isArchived ? { isArchived: true } : {}),
    ...(asset.deletedAt ? { deletedAt: asset.deletedAt } : {}),
    ...(asset.sha256Hash ? { sha256Hash: asset.sha256Hash } : {}),
    ...(asset.width ? { width: asset.width } : {}),
    ...(asset.height ? { height: asset.height } : {}),
    ...(asset.durationSec !== undefined ? { durationSec: asset.durationSec } : {}),
    ...(asset.lastUsedAt ? { lastUsedAt: asset.lastUsedAt } : {}),
    ...(asset.updatedAt ? { updatedAt: asset.updatedAt } : {}),
    ...(asset.storageProvider ? { storageProvider: asset.storageProvider } : {}),
    ...(asset.textExcerpt ? { textExcerpt: asset.textExcerpt.slice(0, 1000) } : {}),
  };
}

export interface RenderJobRecord {
  id: string;
  userId: string;
  projectId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  specSnapshot: Record<string, unknown>;
  outputStorageBucket?: string;
  outputStorageFileId?: string;
  durationSec: number;
  errorMessage?: string;
  completedAt?: string;
}

export function getOwnerRowPermissions(userId: string): string[] {
  return [
    Permission.read(Role.user(userId)),
    Permission.update(Role.user(userId)),
    Permission.delete(Role.user(userId)),
  ];
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (raw && typeof raw === 'object') return raw as T;
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function assertNoUserIdReassignment(payload: Record<string, unknown>, verifiedUserId: string): void {
  if ('user_id' in payload && payload.user_id !== undefined && payload.user_id !== verifiedUserId) {
    throw new Error('Security violation: user_id reassignment is forbidden.');
  }
}

function assertRowOwnership(row: Record<string, unknown> | null | undefined, verifiedUserId: string, label: string): void {
  if (!row || row.user_id !== verifiedUserId) {
    throw new Error(`Forbidden: ${label} does not exist or is not owned by the authenticated user.`);
  }
}

function defaultDesignConfig(title: string, aspectRatio: Project['aspectRatio']): DesignCanvasConfig {
  return {
    templateId: 'tpl-social-1',
    headline: title,
    subheadline: '',
    ctaLabel: 'Watch Now →',
    aspectRatio,
    bgGradient: 'violet-indigo',
    accentColor: '#22D3EE',
    textAlign: 'left',
    fontStyle: 'editorial',
    paddingScale: 'balanced',
  };
}

function defaultPublishConfig(targetDate: string): PublishPreparationConfig {
  return {
    caption: '',
    hashtags: ['#CreatorFlow'],
    scheduledDate: targetDate || '',
    scheduledTime: '10:00',
    isConfirmedDate: false,
    publicationStatus: 'Draft',
    checklist: {
      hookVerified: false,
      captionsReviewed: false,
      aspectRatioChecked: true,
      thumbnailSelected: false,
      metadataComplete: true,
    },
  };
}

interface StoredProjectMeta {
  tags?: string[];
  isPinned?: boolean;
  isArchived?: boolean;
  lastAccessedAt?: string;
  coverAssetId?: string;
}

function encodePublishWithMeta(
  publish: PublishPreparationConfig | undefined,
  meta: StoredProjectMeta
): string {
  const base = publish || defaultPublishConfig('');
  const cleanMeta: StoredProjectMeta = {};
  if (Array.isArray(meta.tags) && meta.tags.length > 0) cleanMeta.tags = meta.tags;
  if (meta.isPinned) cleanMeta.isPinned = true;
  if (meta.isArchived) cleanMeta.isArchived = true;
  if (meta.lastAccessedAt) cleanMeta.lastAccessedAt = meta.lastAccessedAt;
  if (meta.coverAssetId) cleanMeta.coverAssetId = meta.coverAssetId;

  return JSON.stringify(
    Object.keys(cleanMeta).length > 0 ? { ...base, _projectMeta: cleanMeta } : base
  );
}

function decodePublishAndMeta(
  raw: unknown,
  fallbackTargetDate: string
): { publish: PublishPreparationConfig; meta: StoredProjectMeta } {
  const parsed = safeJsonParse<
    PublishPreparationConfig & { _projectMeta?: StoredProjectMeta }
  >(raw, defaultPublishConfig(fallbackTargetDate));
  const { _projectMeta, ...publish } = parsed;
  return {
    publish: {
      ...defaultPublishConfig(fallbackTargetDate),
      ...publish,
    },
    meta: _projectMeta && typeof _projectMeta === 'object' ? _projectMeta : {},
  };
}

export function createAppwriteDatabaseService(deps?: {
  tablesDB?: TablesDBLike | null;
  account?: AccountClientLike | null;
  databaseId?: string;
}) {
  const getDb = (): TablesDBLike => {
    const db = deps?.tablesDB !== undefined ? deps.tablesDB : appwriteTablesDB;
    if (!db) {
      throw new Error('Appwrite TablesDB is not configured.');
    }
    return db;
  };

  const getAccount = (): AccountClientLike | null =>
    deps?.account !== undefined ? deps.account : appwriteAccount;

  const databaseId = deps?.databaseId || APPWRITE_IDS.databaseId;

  async function requireVerifiedOwner(): Promise<string> {
    const user = await requireAuthenticatedUser(getAccount());
    return user.$id;
  }

  async function verifyOwnedRow(
    tableId: string,
    rowId: string,
    verifiedUserId: string,
    label: string
  ): Promise<Models.DefaultRow> {
    const row = await getDb().getRow<Models.DefaultRow>({
      databaseId,
      tableId,
      rowId,
    });
    assertRowOwnership(row, verifiedUserId, label);
    return row;
  }

  const LOCAL_LEGACY_ID_PREFIX = /^(proj|media|idea|plan|msg|scene|ver|rev)-/;

  function isValidAppwriteRowId(candidate: string): boolean {
    return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/.test(candidate);
  }

  async function findOwnedRowById(
    tableId: string,
    verifiedUserId: string,
    candidateId: string
  ): Promise<Models.DefaultRow | null> {
    if (!candidateId || !isValidAppwriteRowId(candidateId)) return null;
    if (LOCAL_LEGACY_ID_PREFIX.test(candidateId)) return null;
    try {
      const res = await getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId,
        queries: [
          Query.equal('user_id', verifiedUserId),
          Query.equal('$id', candidateId),
          Query.limit(1),
        ],
      });
      const row = res.rows[0];
      if (!row || row.user_id !== verifiedUserId) {
        return null;
      }
      return row;
    } catch {
      return null;
    }
  }

  async function findByLegacyId(
    tableId: string,
    verifiedUserId: string,
    legacyId: string
  ): Promise<Models.DefaultRow | null> {
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId,
      queries: [
        Query.equal('user_id', verifiedUserId),
        Query.equal('client_legacy_id', legacyId),
        Query.limit(1),
      ],
    });
    return res.rows[0] ?? null;
  }

  async function findExistingOwnedRow(
    tableId: string,
    verifiedUserId: string,
    candidateId?: string
  ): Promise<Models.DefaultRow | null> {
    if (!candidateId) return null;
    // If candidateId looks like an Appwrite $id (not a local prefix), check $id first
    if (!LOCAL_LEGACY_ID_PREFIX.test(candidateId)) {
      const byId = await findOwnedRowById(tableId, verifiedUserId, candidateId);
      if (byId) return byId;
    }
    return await findByLegacyId(tableId, verifiedUserId, candidateId);
  }

  // -------------------- 1. PROJECTS --------------------
  function serializeProject(project: Omit<Project, 'id' | 'script' | 'scenes'>, userId: string, legacyId?: string) {
    return {
      user_id: userId,
      title: project.title,
      description: project.description || '',
      project_type: project.projectType,
      target_audience: project.targetAudience || '',
      objective: project.objective || '',
      primary_platform: project.primaryPlatform,
      content_format: project.contentFormat,
      language: project.language || 'English',
      tone: project.tone || '',
      target_duration: project.targetDuration || '01:00',
      aspect_ratio: project.aspectRatio || '16:9',
      status: project.status || 'Draft',
      workflow_stage: project.workflowStage || 'Idea',
      target_date: project.targetDate || '',
      draft_count: Math.max(0, Number(project.draftCount ?? 1)),
      completion_percent: Math.min(100, Math.max(0, Number(project.completionPercent ?? 0))),
      thumbnail_gradient: project.thumbnailGradient || 'from-violet-600/40 via-indigo-900/50 to-cyan-600/30',
      thumbnail_file_id: project.coverAssetId ?? null,
      caption_style: JSON.stringify(project.captionStyle || {}),
      design_config: JSON.stringify(project.design || {}),
      publish_config: encodePublishWithMeta(project.publish, {
        tags: project.tags,
        isPinned: project.isPinned,
        isArchived: project.isArchived,
        lastAccessedAt: project.lastAccessedAt,
        coverAssetId: project.coverAssetId,
      }),
      ...(legacyId ? { client_legacy_id: legacyId } : {}),
      is_sample_data: Boolean(project.isSampleData),
      created_at: project.createdAt || new Date().toISOString().slice(0, 10),
      updated_at: project.updatedAt || new Date().toISOString().slice(0, 10),
    };
  }

  function mapProjectRow(
    row: Models.DefaultRow,
    scriptRow?: Models.DefaultRow | null,
    versions: ScriptVersionSnapshot[] = [],
    scenes: VideoScene[] = []
  ): Project {
    const aspect = (row.aspect_ratio as Project['aspectRatio']) || '16:9';
    const { publish, meta } = decodePublishAndMeta(
      row.publish_config,
      String(row.target_date || '')
    );
    const coverAssetId =
      meta.coverAssetId ||
      (row.thumbnail_file_id ? String(row.thumbnail_file_id) : undefined);

    return {
      id: row.$id,
      title: String(row.title || 'Untitled Project'),
      description: String(row.description || ''),
      projectType: (row.project_type as Project['projectType']) || 'Explainer',
      targetAudience: String(row.target_audience || ''),
      objective: String(row.objective || ''),
      primaryPlatform: (row.primary_platform as Project['primaryPlatform']) || 'YouTube',
      contentFormat: (row.content_format as Project['contentFormat']) || 'Long-form Video',
      language: (row.language as Project['language']) || 'English',
      tone: String(row.tone || ''),
      targetDuration: String(row.target_duration || '01:00'),
      aspectRatio: aspect,
      status: (row.status as Project['status']) || 'Draft',
      workflowStage: (row.workflow_stage as Project['workflowStage']) || 'Idea',
      targetDate: String(row.target_date || ''),
      createdAt: String(row.created_at || row.$createdAt.slice(0, 10)),
      updatedAt: String(row.updated_at || row.$updatedAt.slice(0, 10)),
      draftCount: Number(row.draft_count ?? 1),
      completionPercent: Number(row.completion_percent ?? 0),
      thumbnailGradient: String(
        row.thumbnail_gradient || 'from-violet-600/40 via-indigo-900/50 to-cyan-600/30'
      ),
      script: {
        hook: String(scriptRow?.hook ?? ''),
        intro: String(scriptRow?.intro ?? ''),
        mainBody: String(scriptRow?.main_body ?? ''),
        outro: String(scriptRow?.outro ?? ''),
        versions,
      },
      scenes,
      captionStyle: safeJsonParse(row.caption_style, {
        fontSize: 'md' as const,
        position: 'bottom' as const,
        highContrastBg: true,
      }),
      design: safeJsonParse(
        row.design_config,
        defaultDesignConfig(String(row.title || ''), aspect)
      ),
      publish,
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      isPinned: Boolean(meta.isPinned),
      isArchived: Boolean(meta.isArchived),
      lastAccessedAt: meta.lastAccessedAt,
      coverAssetId,
      isSampleData: Boolean(row.is_sample_data),
    };
  }

  async function listProjectRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      queries: [Query.equal('user_id', userId), Query.limit(100)],
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function createProjectRow(
    project: Omit<Project, 'id' | 'script' | 'scenes'>,
    clientLegacyId?: string
  ): Promise<Models.DefaultRow> {
    const userId = await requireVerifiedOwner();
    if (clientLegacyId) {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        userId,
        clientLegacyId
      );
      if (existing) {
        return await updateProjectRow(existing.$id, project);
      }
    }
    return await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: ID.unique(),
      data: serializeProject(project, userId, clientLegacyId),
      permissions: getOwnerRowPermissions(userId),
    });
  }

  async function updateProjectRow(
    projectId: string,
    project: Partial<Omit<Project, 'id' | 'script' | 'scenes'>> & { user_id?: unknown }
  ): Promise<Models.DefaultRow> {
    const userId = await requireVerifiedOwner();
    assertNoUserIdReassignment(project as Record<string, unknown>, userId);
    await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, projectId, userId, 'Project');

    const patch: Record<string, unknown> = {};
    if (project.title !== undefined) patch.title = project.title;
    if (project.description !== undefined) patch.description = project.description;
    if (project.projectType !== undefined) patch.project_type = project.projectType;
    if (project.targetAudience !== undefined) patch.target_audience = project.targetAudience;
    if (project.objective !== undefined) patch.objective = project.objective;
    if (project.primaryPlatform !== undefined) patch.primary_platform = project.primaryPlatform;
    if (project.contentFormat !== undefined) patch.content_format = project.contentFormat;
    if (project.language !== undefined) patch.language = project.language;
    if (project.tone !== undefined) patch.tone = project.tone;
    if (project.targetDuration !== undefined) patch.target_duration = project.targetDuration;
    if (project.aspectRatio !== undefined) patch.aspect_ratio = project.aspectRatio;
    if (project.status !== undefined) patch.status = project.status;
    if (project.workflowStage !== undefined) patch.workflow_stage = project.workflowStage;
    if (project.targetDate !== undefined) patch.target_date = project.targetDate;
    if (project.draftCount !== undefined) patch.draft_count = project.draftCount;
    if (project.completionPercent !== undefined) patch.completion_percent = project.completionPercent;
    if (project.thumbnailGradient !== undefined) patch.thumbnail_gradient = project.thumbnailGradient;
    if (project.coverAssetId !== undefined) patch.thumbnail_file_id = project.coverAssetId ?? null;
    if (project.captionStyle !== undefined) patch.caption_style = JSON.stringify(project.captionStyle);
    if (project.design !== undefined) patch.design_config = JSON.stringify(project.design);
    if (
      project.publish !== undefined ||
      project.tags !== undefined ||
      project.isPinned !== undefined ||
      project.isArchived !== undefined ||
      project.lastAccessedAt !== undefined ||
      project.coverAssetId !== undefined
    ) {
      const existingRow = await verifyOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        projectId,
        userId,
        'Project'
      );
      const decoded = decodePublishAndMeta(
        existingRow.publish_config,
        String(existingRow.target_date || '')
      );
      patch.publish_config = encodePublishWithMeta(
        project.publish ?? decoded.publish,
        {
          tags: project.tags !== undefined ? project.tags : decoded.meta.tags,
          isPinned:
            project.isPinned !== undefined ? project.isPinned : decoded.meta.isPinned,
          isArchived:
            project.isArchived !== undefined
              ? project.isArchived
              : decoded.meta.isArchived,
          lastAccessedAt:
            project.lastAccessedAt !== undefined
              ? project.lastAccessedAt
              : decoded.meta.lastAccessedAt,
          coverAssetId:
            project.coverAssetId !== undefined
              ? project.coverAssetId
              : decoded.meta.coverAssetId,
        }
      );
    }
    if (project.isSampleData !== undefined) patch.is_sample_data = project.isSampleData;
    patch.updated_at = project.updatedAt || new Date().toISOString().slice(0, 10);

    return await getDb().updateRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: projectId,
      data: patch,
    });
  }

  async function deleteProjectRow(projectId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, projectId, userId, 'Project');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: projectId,
    });
  }

  /**
   * Owner-verified safe project deletion:
   * - Locates the owned cloud project row by Appwrite $id or client_legacy_id.
   * - Deletes ONLY exclusively owned child rows (project_scripts, script_versions, video_scenes).
   * - Unlinks (never deletes) shared planner_items, media_assets, ideas, and user_settings pointer.
   * - Returns true if a cloud project was found and deleted, false if local-only.
   */
  async function deleteProjectCascadeSafe(candidateProjectId: string): Promise<boolean> {
    const userId = await requireVerifiedOwner();
    const projectRow = await findExistingOwnedRow(
      CREATORFLOW_TABLES.PROJECTS,
      userId,
      candidateProjectId
    );
    if (!projectRow || projectRow.user_id !== userId) {
      return false;
    }
    const cloudProjectId = projectRow.$id;

    // 1. Delete exclusively owned child rows (scripts, script_versions, video_scenes)
    const [scriptsRes, versionsRes, scenesRes] = await Promise.all([
      getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
        queries: [
          Query.equal('user_id', userId),
          Query.equal('project_id', cloudProjectId),
          Query.limit(100),
        ],
      }),
      getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.SCRIPT_VERSIONS,
        queries: [
          Query.equal('user_id', userId),
          Query.equal('project_id', cloudProjectId),
          Query.limit(200),
        ],
      }),
      getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
        queries: [
          Query.equal('user_id', userId),
          Query.equal('project_id', cloudProjectId),
          Query.limit(200),
        ],
      }),
    ]);

    for (const row of scriptsRes.rows.filter((r) => r.user_id === userId)) {
      await getDb().deleteRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
        rowId: row.$id,
      });
    }
    for (const row of versionsRes.rows.filter((r) => r.user_id === userId)) {
      await getDb().deleteRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.SCRIPT_VERSIONS,
        rowId: row.$id,
      });
    }
    for (const row of scenesRes.rows.filter((r) => r.user_id === userId)) {
      await getDb().deleteRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
        rowId: row.$id,
      });
    }

    // 2. Unlink (do NOT delete) planner items & media assets referencing this project
    const [plannerRes, mediaRes] = await Promise.all([
      getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
        queries: [
          Query.equal('user_id', userId),
          Query.equal('project_id', cloudProjectId),
          Query.limit(200),
        ],
      }),
      getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
        queries: [
          Query.equal('user_id', userId),
          Query.equal('assigned_project_id', cloudProjectId),
          Query.limit(200),
        ],
      }),
    ]);

    for (const row of plannerRes.rows.filter((r) => r.user_id === userId)) {
      await getDb().updateRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
        rowId: row.$id,
        data: { project_id: null },
      });
    }
    for (const row of mediaRes.rows.filter((r) => r.user_id === userId)) {
      await getDb().updateRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
        rowId: row.$id,
        data: { assigned_project_id: null, assigned_scene_id: null },
      });
    }

    // 3. Delete the verified owned project row itself
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: cloudProjectId,
    });
    return true;
  }

  // -------------------- 2. USER SETTINGS --------------------
  async function getUserSettingsRow(): Promise<{
    settings: UserSettings;
    ideaCollections?: IdeaCollection[];
    plannerCampaigns?: PlannerCampaign[];
    plannerPrefs?: PlannerSchedulingPreferences;
    studioScripts?: StudioScript[];
    scriptCollections?: ScriptCollection[];
    scriptTemplates?: ScriptTemplate[];
    savedHooks?: SavedHook[];
    videoProjects?: VideoProductionProject[];
    videoTemplates?: VideoProductionTemplate[];
    designProjects?: DesignProject[];
    designTemplates?: DesignTemplate[];
    designCollections?: DesignCollection[];
    brandKits?: BrandKit[];
    colorPalettes?: CustomColorPalette[];
    mediaFolders?: MediaFolder[];
    mediaCollections?: MediaCollection[];
    mediaMetadataMap?: Record<string, StoredMediaAssetMeta>;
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
    lastActiveProjectId: string | null;
    migratedLocalV2At: string | null;
    rowId: string;
  } | null> {
    const userId = await requireVerifiedOwner();
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.USER_SETTINGS,
      queries: [Query.equal('user_id', userId), Query.limit(1)],
    });
    const row = res.rows[0];
    if (!row || row.user_id !== userId) return null;

    const rawDefaults = safeJsonParse<
      UserSettings['defaults'] & {
        _aiSettings?: UserSettings['ai'];
        _privacySettings?: UserSettings['privacy'];
        _ideaCollections?: IdeaCollection[];
        _plannerCampaigns?: PlannerCampaign[];
        _plannerPrefs?: PlannerSchedulingPreferences;
        _studioScripts?: StudioScript[];
        _scriptCollections?: ScriptCollection[];
        _scriptTemplates?: ScriptTemplate[];
        _savedHooks?: SavedHook[];
        _videoProjects?: VideoProductionProject[];
        _videoTemplates?: VideoProductionTemplate[];
        _designProjects?: DesignProject[];
        _designTemplates?: DesignTemplate[];
        _designCollections?: DesignCollection[];
        _brandKits?: BrandKit[];
        _colorPalettes?: CustomColorPalette[];
        _mediaFolders?: MediaFolder[];
        _mediaCollections?: MediaCollection[];
        _mediaMetadataMap?: Record<string, StoredMediaAssetMeta>;
        _reviewItems?: ReviewContentItem[];
        _reviewChecklistTemplates?: ReviewChecklistTemplate[];
        _publishingHistory?: PublishingHistoryRecord[];
        _analyticsSnapshots?: ContentAnalyticsSnapshot[];
        _platformAccounts?: PlatformAccountProfile[];
        _accountGrowthSnapshots?: AccountGrowthSnapshot[];
        _analyticsImportBatches?: AnalyticsImportBatch[];
        _analyticsExperiments?: AnalyticsExperiment[];
        _analyticsGoals?: AnalyticsGoal[];
        _analyticsAiReports?: AnalyticsAiReportRecord[];
        _analyticsSavedReports?: AnalyticsSavedReport[];
        _creatorTasks?: CreatorTask[];
        _workflowAutomations?: WorkflowAutomation[];
        _workflowExecutions?: WorkflowExecutionRecord[];
        _creatorCampaigns?: CreatorCampaign[];
        _knowledgeNotes?: KnowledgeNote[];
        _knowledgeFolders?: KnowledgeFolder[];
        _repurposedItems?: RepurposedContentItem[];
        _productivityTemplates?: ProductivityTemplate[];
        _creatorNotifications?: CreatorNotification[];
      }
    >(row.defaults, INITIAL_USER_SETTINGS.defaults);
    const {
      _aiSettings,
      _privacySettings,
      _ideaCollections,
      _plannerCampaigns,
      _plannerPrefs,
      _studioScripts,
      _scriptCollections,
      _scriptTemplates,
      _savedHooks,
      _videoProjects,
      _videoTemplates,
      _designProjects,
      _designTemplates,
      _designCollections,
      _brandKits,
      _colorPalettes,
      _mediaFolders,
      _mediaCollections,
      _mediaMetadataMap,
      _reviewItems,
      _reviewChecklistTemplates,
      _publishingHistory,
      _analyticsSnapshots,
      _platformAccounts,
      _accountGrowthSnapshots,
      _analyticsImportBatches,
      _analyticsExperiments,
      _analyticsGoals,
      _analyticsAiReports,
      _analyticsSavedReports,
      _creatorTasks,
      _workflowAutomations,
      _workflowExecutions,
      _creatorCampaigns,
      _knowledgeNotes,
      _knowledgeFolders,
      _repurposedItems,
      _productivityTemplates,
      _creatorNotifications,
      ...cleanDefaults
    } = rawDefaults;

    return {
      rowId: row.$id,
      settings: {
        profile: safeJsonParse(row.profile, INITIAL_USER_SETTINGS.profile),
        appearance: safeJsonParse(row.appearance, INITIAL_USER_SETTINGS.appearance),
        defaults: {
          ...INITIAL_USER_SETTINGS.defaults,
          ...cleanDefaults,
        },
        localization: safeJsonParse(row.localization, INITIAL_USER_SETTINGS.localization),
        notifications: safeJsonParse(row.notifications, INITIAL_USER_SETTINGS.notifications),
        account: safeJsonParse(row.account, INITIAL_USER_SETTINGS.account),
        ...(_aiSettings ? { ai: _aiSettings } : {}),
        ...(_privacySettings ? { privacy: _privacySettings } : {}),
      },
      ...(Array.isArray(_ideaCollections) ? { ideaCollections: _ideaCollections } : {}),
      ...(Array.isArray(_plannerCampaigns) ? { plannerCampaigns: _plannerCampaigns } : {}),
      ...(_plannerPrefs && typeof _plannerPrefs === 'object'
        ? { plannerPrefs: _plannerPrefs }
        : {}),
      ...(Array.isArray(_studioScripts) ? { studioScripts: _studioScripts } : {}),
      ...(Array.isArray(_scriptCollections) ? { scriptCollections: _scriptCollections } : {}),
      ...(Array.isArray(_scriptTemplates) ? { scriptTemplates: _scriptTemplates } : {}),
      ...(Array.isArray(_savedHooks) ? { savedHooks: _savedHooks } : {}),
      ...(Array.isArray(_videoProjects) ? { videoProjects: _videoProjects } : {}),
      ...(Array.isArray(_videoTemplates) ? { videoTemplates: _videoTemplates } : {}),
      ...(Array.isArray(_designProjects) ? { designProjects: _designProjects } : {}),
      ...(Array.isArray(_designTemplates) ? { designTemplates: _designTemplates } : {}),
      ...(Array.isArray(_designCollections) ? { designCollections: _designCollections } : {}),
      ...(Array.isArray(_brandKits) ? { brandKits: _brandKits } : {}),
      ...(Array.isArray(_colorPalettes) ? { colorPalettes: _colorPalettes } : {}),
      ...(Array.isArray(_mediaFolders) ? { mediaFolders: _mediaFolders } : {}),
      ...(Array.isArray(_mediaCollections) ? { mediaCollections: _mediaCollections } : {}),
      ...(_mediaMetadataMap && typeof _mediaMetadataMap === 'object'
        ? { mediaMetadataMap: _mediaMetadataMap }
        : {}),
      ...(Array.isArray(_reviewItems) ? { reviewItems: _reviewItems } : {}),
      ...(Array.isArray(_reviewChecklistTemplates)
        ? { reviewChecklistTemplates: _reviewChecklistTemplates }
        : {}),
      ...(Array.isArray(_publishingHistory) ? { publishingHistory: _publishingHistory } : {}),
      ...(Array.isArray(_analyticsSnapshots) ? { analyticsSnapshots: _analyticsSnapshots } : {}),
      ...(Array.isArray(_platformAccounts) ? { platformAccounts: _platformAccounts } : {}),
      ...(Array.isArray(_accountGrowthSnapshots)
        ? { accountGrowthSnapshots: _accountGrowthSnapshots }
        : {}),
      ...(Array.isArray(_analyticsImportBatches)
        ? { analyticsImportBatches: _analyticsImportBatches }
        : {}),
      ...(Array.isArray(_analyticsExperiments)
        ? { analyticsExperiments: _analyticsExperiments }
        : {}),
      ...(Array.isArray(_analyticsGoals) ? { analyticsGoals: _analyticsGoals } : {}),
      ...(Array.isArray(_analyticsAiReports) ? { analyticsAiReports: _analyticsAiReports } : {}),
      ...(Array.isArray(_analyticsSavedReports)
        ? { analyticsSavedReports: _analyticsSavedReports }
        : {}),
      ...(Array.isArray(_creatorTasks) ? { creatorTasks: _creatorTasks } : {}),
      ...(Array.isArray(_workflowAutomations) ? { workflowAutomations: _workflowAutomations } : {}),
      ...(Array.isArray(_workflowExecutions) ? { workflowExecutions: _workflowExecutions } : {}),
      ...(Array.isArray(_creatorCampaigns) ? { creatorCampaigns: _creatorCampaigns } : {}),
      ...(Array.isArray(_knowledgeNotes) ? { knowledgeNotes: _knowledgeNotes } : {}),
      ...(Array.isArray(_knowledgeFolders) ? { knowledgeFolders: _knowledgeFolders } : {}),
      ...(Array.isArray(_repurposedItems) ? { repurposedItems: _repurposedItems } : {}),
      ...(Array.isArray(_productivityTemplates)
        ? { productivityTemplates: _productivityTemplates }
        : {}),
      ...(Array.isArray(_creatorNotifications)
        ? { creatorNotifications: _creatorNotifications }
        : {}),
      lastActiveProjectId: row.last_active_project_id
        ? String(row.last_active_project_id)
        : null,
      migratedLocalV2At: row.migrated_local_v2_at
        ? String(row.migrated_local_v2_at)
        : null,
    };
  }

  function compactDesignsForCloud(designs?: DesignProject[]): DesignProject[] | undefined {
    if (!designs) return undefined;
    return designs.map((d) => ({
      ...d,
      // Omit cached data-URL thumbnails from cloud JSON envelope; thumbnails re-render deterministically from elements.
      thumbnailDataUrl: undefined,
      snapshots: (d.snapshots || []).slice(0, 10),
    }));
  }

  async function upsertUserSettings(
    settings: UserSettings,
    opts?: {
      lastActiveProjectId?: string | null;
      migratedLocalV2At?: string | null;
      ideaCollections?: IdeaCollection[];
      plannerCampaigns?: PlannerCampaign[];
      plannerPrefs?: PlannerSchedulingPreferences;
      studioScripts?: StudioScript[];
      scriptCollections?: ScriptCollection[];
      scriptTemplates?: ScriptTemplate[];
      savedHooks?: SavedHook[];
      videoProjects?: VideoProductionProject[];
      videoTemplates?: VideoProductionTemplate[];
      designProjects?: DesignProject[];
      designTemplates?: DesignTemplate[];
      designCollections?: DesignCollection[];
      brandKits?: BrandKit[];
      colorPalettes?: CustomColorPalette[];
      mediaFolders?: MediaFolder[];
      mediaCollections?: MediaCollection[];
      mediaMetadataMap?: Record<string, StoredMediaAssetMeta>;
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
    }
  ): Promise<Models.DefaultRow> {
    const userId = await requireVerifiedOwner();
    if (opts?.lastActiveProjectId) {
      await verifyOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        opts.lastActiveProjectId,
        userId,
        'Last active project'
      );
    }

    const existingRes = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.USER_SETTINGS,
      queries: [Query.equal('user_id', userId), Query.limit(1)],
    });

    const existing = existingRes.rows[0];
    const existingRawDefaults = existing
      ? safeJsonParse<
          UserSettings['defaults'] & {
            _aiSettings?: UserSettings['ai'];
            _privacySettings?: UserSettings['privacy'];
            _ideaCollections?: IdeaCollection[];
            _plannerCampaigns?: PlannerCampaign[];
            _plannerPrefs?: PlannerSchedulingPreferences;
            _studioScripts?: StudioScript[];
            _scriptCollections?: ScriptCollection[];
            _scriptTemplates?: ScriptTemplate[];
            _savedHooks?: SavedHook[];
            _videoProjects?: VideoProductionProject[];
            _videoTemplates?: VideoProductionTemplate[];
            _designProjects?: DesignProject[];
            _designTemplates?: DesignTemplate[];
            _designCollections?: DesignCollection[];
            _brandKits?: BrandKit[];
            _colorPalettes?: CustomColorPalette[];
            _mediaFolders?: MediaFolder[];
            _mediaCollections?: MediaCollection[];
            _mediaMetadataMap?: Record<string, StoredMediaAssetMeta>;
            _reviewItems?: ReviewContentItem[];
            _reviewChecklistTemplates?: ReviewChecklistTemplate[];
            _publishingHistory?: PublishingHistoryRecord[];
            _analyticsSnapshots?: ContentAnalyticsSnapshot[];
            _platformAccounts?: PlatformAccountProfile[];
            _accountGrowthSnapshots?: AccountGrowthSnapshot[];
            _analyticsImportBatches?: AnalyticsImportBatch[];
            _analyticsExperiments?: AnalyticsExperiment[];
            _analyticsGoals?: AnalyticsGoal[];
            _analyticsAiReports?: AnalyticsAiReportRecord[];
            _analyticsSavedReports?: AnalyticsSavedReport[];
            _creatorTasks?: CreatorTask[];
            _workflowAutomations?: WorkflowAutomation[];
            _workflowExecutions?: WorkflowExecutionRecord[];
            _creatorCampaigns?: CreatorCampaign[];
            _knowledgeNotes?: KnowledgeNote[];
            _knowledgeFolders?: KnowledgeFolder[];
            _repurposedItems?: RepurposedContentItem[];
            _productivityTemplates?: ProductivityTemplate[];
            _creatorNotifications?: CreatorNotification[];
          }
        >(existing.defaults, INITIAL_USER_SETTINGS.defaults)
      : null;

    const effectiveCollections =
      opts?.ideaCollections !== undefined
        ? opts.ideaCollections
        : existingRawDefaults?._ideaCollections;

    const effectiveCampaigns =
      opts?.plannerCampaigns !== undefined
        ? opts.plannerCampaigns
        : existingRawDefaults?._plannerCampaigns;

    const effectivePlannerPrefs =
      opts?.plannerPrefs !== undefined
        ? opts.plannerPrefs
        : existingRawDefaults?._plannerPrefs;

    const effectiveStudioScripts =
      opts?.studioScripts !== undefined
        ? opts.studioScripts
        : existingRawDefaults?._studioScripts;

    const effectiveScriptCollections =
      opts?.scriptCollections !== undefined
        ? opts.scriptCollections
        : existingRawDefaults?._scriptCollections;

    const effectiveScriptTemplates =
      opts?.scriptTemplates !== undefined
        ? opts.scriptTemplates
        : existingRawDefaults?._scriptTemplates;

    const effectiveSavedHooks =
      opts?.savedHooks !== undefined
        ? opts.savedHooks
        : existingRawDefaults?._savedHooks;

    const effectiveVideoProjects =
      opts?.videoProjects !== undefined
        ? opts.videoProjects
        : existingRawDefaults?._videoProjects;

    const effectiveVideoTemplates =
      opts?.videoTemplates !== undefined
        ? opts.videoTemplates
        : existingRawDefaults?._videoTemplates;

    const effectiveDesignProjects =
      opts?.designProjects !== undefined
        ? compactDesignsForCloud(opts.designProjects)
        : existingRawDefaults?._designProjects;

    const effectiveDesignTemplates =
      opts?.designTemplates !== undefined
        ? opts.designTemplates
        : existingRawDefaults?._designTemplates;

    const effectiveDesignCollections =
      opts?.designCollections !== undefined
        ? opts.designCollections
        : existingRawDefaults?._designCollections;

    const effectiveBrandKits =
      opts?.brandKits !== undefined
        ? opts.brandKits
        : existingRawDefaults?._brandKits;

    const effectiveColorPalettes =
      opts?.colorPalettes !== undefined
        ? opts.colorPalettes
        : existingRawDefaults?._colorPalettes;

    const effectiveMediaFolders =
      opts?.mediaFolders !== undefined
        ? opts.mediaFolders
        : existingRawDefaults?._mediaFolders;

    const effectiveMediaCollections =
      opts?.mediaCollections !== undefined
        ? opts.mediaCollections
        : existingRawDefaults?._mediaCollections;

    const effectiveMediaMetadataMap =
      opts?.mediaMetadataMap !== undefined
        ? opts.mediaMetadataMap
        : existingRawDefaults?._mediaMetadataMap;

    const effectiveReviewItems =
      opts?.reviewItems !== undefined ? opts.reviewItems : existingRawDefaults?._reviewItems;

    const effectiveReviewChecklistTemplates =
      opts?.reviewChecklistTemplates !== undefined
        ? opts.reviewChecklistTemplates
        : existingRawDefaults?._reviewChecklistTemplates;

    const effectivePublishingHistory =
      opts?.publishingHistory !== undefined
        ? opts.publishingHistory
        : existingRawDefaults?._publishingHistory;

    // Bounded mirror for Phase 11 Analytics Lab (full structured records live in analytics_records; never store raw CSV blobs)
    const effectiveAnalyticsSnapshots =
      opts?.analyticsSnapshots !== undefined
        ? opts.analyticsSnapshots.slice(0, 250)
        : existingRawDefaults?._analyticsSnapshots;

    const effectivePlatformAccounts =
      opts?.platformAccounts !== undefined
        ? opts.platformAccounts
        : existingRawDefaults?._platformAccounts;

    const effectiveAccountGrowthSnapshots =
      opts?.accountGrowthSnapshots !== undefined
        ? opts.accountGrowthSnapshots.slice(0, 200)
        : existingRawDefaults?._accountGrowthSnapshots;

    const effectiveAnalyticsImportBatches =
      opts?.analyticsImportBatches !== undefined
        ? opts.analyticsImportBatches.slice(0, 50)
        : existingRawDefaults?._analyticsImportBatches;

    const effectiveAnalyticsExperiments =
      opts?.analyticsExperiments !== undefined
        ? opts.analyticsExperiments.slice(0, 80)
        : existingRawDefaults?._analyticsExperiments;

    const effectiveAnalyticsGoals =
      opts?.analyticsGoals !== undefined
        ? opts.analyticsGoals.slice(0, 80)
        : existingRawDefaults?._analyticsGoals;

    const effectiveAnalyticsAiReports =
      opts?.analyticsAiReports !== undefined
        ? opts.analyticsAiReports.slice(0, 30)
        : existingRawDefaults?._analyticsAiReports;

    const effectiveAnalyticsSavedReports =
      opts?.analyticsSavedReports !== undefined
        ? opts.analyticsSavedReports.slice(0, 30)
        : existingRawDefaults?._analyticsSavedReports;

    // Bounded mirror for Phase 13 Productivity Hub (full records also live in productivity_records)
    const effectiveCreatorTasks =
      opts?.creatorTasks !== undefined
        ? opts.creatorTasks.slice(0, 250)
        : existingRawDefaults?._creatorTasks;
    const effectiveWorkflowAutomations =
      opts?.workflowAutomations !== undefined
        ? opts.workflowAutomations.slice(0, 60)
        : existingRawDefaults?._workflowAutomations;
    const effectiveWorkflowExecutions =
      opts?.workflowExecutions !== undefined
        ? opts.workflowExecutions.slice(0, 100)
        : existingRawDefaults?._workflowExecutions;
    const effectiveCreatorCampaigns =
      opts?.creatorCampaigns !== undefined
        ? opts.creatorCampaigns.slice(0, 60)
        : existingRawDefaults?._creatorCampaigns;
    const effectiveKnowledgeNotes =
      opts?.knowledgeNotes !== undefined
        ? opts.knowledgeNotes.slice(0, 150)
        : existingRawDefaults?._knowledgeNotes;
    const effectiveKnowledgeFolders =
      opts?.knowledgeFolders !== undefined
        ? opts.knowledgeFolders.slice(0, 40)
        : existingRawDefaults?._knowledgeFolders;
    const effectiveRepurposedItems =
      opts?.repurposedItems !== undefined
        ? opts.repurposedItems.slice(0, 80)
        : existingRawDefaults?._repurposedItems;
    const effectiveProductivityTemplates =
      opts?.productivityTemplates !== undefined
        ? opts.productivityTemplates.slice(0, 60)
        : existingRawDefaults?._productivityTemplates;
    const effectiveCreatorNotifications =
      opts?.creatorNotifications !== undefined
        ? opts.creatorNotifications.slice(0, 60)
        : existingRawDefaults?._creatorNotifications;

    const serializedDefaults: Record<string, unknown> = {
      ...settings.defaults,
      ...(settings.ai ? { _aiSettings: settings.ai } : {}),
      ...(effectiveCollections ? { _ideaCollections: effectiveCollections } : {}),
      ...(effectiveCampaigns ? { _plannerCampaigns: effectiveCampaigns } : {}),
      ...(effectivePlannerPrefs ? { _plannerPrefs: effectivePlannerPrefs } : {}),
      ...(effectiveStudioScripts ? { _studioScripts: effectiveStudioScripts } : {}),
      ...(effectiveScriptCollections
        ? { _scriptCollections: effectiveScriptCollections }
        : {}),
      ...(effectiveScriptTemplates ? { _scriptTemplates: effectiveScriptTemplates } : {}),
      ...(effectiveSavedHooks ? { _savedHooks: effectiveSavedHooks } : {}),
      ...(effectiveVideoProjects ? { _videoProjects: effectiveVideoProjects } : {}),
      ...(effectiveVideoTemplates ? { _videoTemplates: effectiveVideoTemplates } : {}),
      ...(effectiveDesignProjects ? { _designProjects: effectiveDesignProjects } : {}),
      ...(effectiveDesignTemplates ? { _designTemplates: effectiveDesignTemplates } : {}),
      ...(effectiveDesignCollections
        ? { _designCollections: effectiveDesignCollections }
        : {}),
      ...(effectiveBrandKits ? { _brandKits: effectiveBrandKits } : {}),
      ...(effectiveColorPalettes ? { _colorPalettes: effectiveColorPalettes } : {}),
      ...(effectiveMediaFolders ? { _mediaFolders: effectiveMediaFolders } : {}),
      ...(effectiveMediaCollections ? { _mediaCollections: effectiveMediaCollections } : {}),
      ...(effectiveMediaMetadataMap ? { _mediaMetadataMap: effectiveMediaMetadataMap } : {}),
      ...(effectiveReviewItems ? { _reviewItems: effectiveReviewItems } : {}),
      ...(effectiveReviewChecklistTemplates
        ? { _reviewChecklistTemplates: effectiveReviewChecklistTemplates }
        : {}),
      ...(effectivePublishingHistory
        ? { _publishingHistory: effectivePublishingHistory }
        : {}),
      ...(effectiveAnalyticsSnapshots
        ? { _analyticsSnapshots: effectiveAnalyticsSnapshots }
        : {}),
      ...(effectivePlatformAccounts
        ? { _platformAccounts: effectivePlatformAccounts }
        : {}),
      ...(effectiveAccountGrowthSnapshots
        ? { _accountGrowthSnapshots: effectiveAccountGrowthSnapshots }
        : {}),
      ...(effectiveAnalyticsImportBatches
        ? { _analyticsImportBatches: effectiveAnalyticsImportBatches }
        : {}),
      ...(effectiveAnalyticsExperiments
        ? { _analyticsExperiments: effectiveAnalyticsExperiments }
        : {}),
      ...(effectiveAnalyticsGoals ? { _analyticsGoals: effectiveAnalyticsGoals } : {}),
      ...(effectiveAnalyticsAiReports
        ? { _analyticsAiReports: effectiveAnalyticsAiReports }
        : {}),
      ...(effectiveAnalyticsSavedReports
        ? { _analyticsSavedReports: effectiveAnalyticsSavedReports }
        : {}),
      ...(effectiveCreatorTasks ? { _creatorTasks: effectiveCreatorTasks } : {}),
      ...(effectiveWorkflowAutomations
        ? { _workflowAutomations: effectiveWorkflowAutomations }
        : {}),
      ...(effectiveWorkflowExecutions ? { _workflowExecutions: effectiveWorkflowExecutions } : {}),
      ...(effectiveCreatorCampaigns ? { _creatorCampaigns: effectiveCreatorCampaigns } : {}),
      ...(effectiveKnowledgeNotes ? { _knowledgeNotes: effectiveKnowledgeNotes } : {}),
      ...(effectiveKnowledgeFolders ? { _knowledgeFolders: effectiveKnowledgeFolders } : {}),
      ...(effectiveRepurposedItems ? { _repurposedItems: effectiveRepurposedItems } : {}),
      ...(effectiveProductivityTemplates
        ? { _productivityTemplates: effectiveProductivityTemplates }
        : {}),
      ...(effectiveCreatorNotifications
        ? { _creatorNotifications: effectiveCreatorNotifications }
        : {}),
      ...(settings.privacy !== undefined
        ? { _privacySettings: settings.privacy }
        : existingRawDefaults?._privacySettings
        ? { _privacySettings: existingRawDefaults._privacySettings }
        : {}),
    };

    const data: Record<string, unknown> = {
      user_id: userId,
      profile: JSON.stringify(settings.profile),
      appearance: JSON.stringify(settings.appearance),
      defaults: JSON.stringify(serializedDefaults),
      localization: JSON.stringify(settings.localization),
      notifications: JSON.stringify(settings.notifications),
      account: JSON.stringify(settings.account),
      ...(opts?.lastActiveProjectId !== undefined
        ? { last_active_project_id: opts.lastActiveProjectId }
        : {}),
      ...(opts?.migratedLocalV2At !== undefined
        ? { migrated_local_v2_at: opts.migratedLocalV2At }
        : {}),
    };

    if (existing) {
      assertRowOwnership(existing, userId, 'User settings');
      return await getDb().updateRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.USER_SETTINGS,
        rowId: existing.$id,
        data,
      });
    }

    return await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.USER_SETTINGS,
      rowId: ID.unique(),
      data,
      permissions: getOwnerRowPermissions(userId),
    });
  }

  // -------------------- 3. PROJECT SCRIPTS --------------------
  async function listProjectScripts(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
      queries: [Query.equal('user_id', userId), Query.limit(100)],
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function upsertProjectScript(
    projectId: string,
    script: { hook: string; intro: string; mainBody: string; outro: string }
  ): Promise<Models.DefaultRow> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, projectId, userId, 'Project');

    const existingRes = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
      queries: [
        Query.equal('user_id', userId),
        Query.equal('project_id', projectId),
        Query.limit(1),
      ],
    });

    const data = {
      project_id: projectId,
      user_id: userId,
      hook: script.hook || '',
      intro: script.intro || '',
      main_body: script.mainBody || '',
      outro: script.outro || '',
    };

    const existing = existingRes.rows[0];
    if (existing) {
      assertRowOwnership(existing, userId, 'Project script');
      return await getDb().updateRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
        rowId: existing.$id,
        data,
      });
    }

    return await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
      rowId: ID.unique(),
      data,
      permissions: getOwnerRowPermissions(userId),
    });
  }

  // -------------------- 4. SCRIPT VERSIONS --------------------
  function mapScriptVersionRow(row: Models.DefaultRow): ScriptVersionSnapshot {
    return {
      id: row.$id,
      label: String(row.label || 'Snapshot'),
      savedAt: String(row.saved_at || ''),
      hook: String(row.hook || ''),
      intro: String(row.intro || ''),
      mainBody: String(row.main_body || ''),
      outro: String(row.outro || ''),
    };
  }

  async function listScriptVersions(projectId?: string): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const queries = [Query.equal('user_id', userId), Query.limit(200)];
    if (projectId) queries.push(Query.equal('project_id', projectId));
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.SCRIPT_VERSIONS,
      queries,
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function createScriptVersion(
    projectId: string,
    version: Omit<ScriptVersionSnapshot, 'id'>,
    clientLegacyId?: string
  ): Promise<Models.DefaultRow> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, projectId, userId, 'Project');

    if (clientLegacyId) {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.SCRIPT_VERSIONS,
        userId,
        clientLegacyId
      );
      if (existing) return existing;
    }

    return await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.SCRIPT_VERSIONS,
      rowId: ID.unique(),
      data: {
        project_id: projectId,
        user_id: userId,
        label: version.label,
        hook: version.hook || '',
        intro: version.intro || '',
        main_body: version.mainBody || '',
        outro: version.outro || '',
        saved_at: version.savedAt || new Date().toISOString(),
        ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
      },
      permissions: getOwnerRowPermissions(userId),
    });
  }

  async function deleteScriptVersion(versionId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.SCRIPT_VERSIONS, versionId, userId, 'Script version');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.SCRIPT_VERSIONS,
      rowId: versionId,
    });
  }

  // -------------------- 5. MEDIA ASSETS --------------------
  function mapMediaAssetRow(
    row: Models.DefaultRow,
    metadataOverlay?: StoredMediaAssetMeta
  ): ExtendedMediaAsset {
    const rawName = String(row.name || 'Untitled Asset');
    const mime = row.mime_type ? String(row.mime_type) : undefined;
    const baseCategory = (row.category as MediaAsset['category']) || 'image';
    // Re-infer document/other cleanly if stored with project_file purpose or document MIME
    const inferredCategory: MediaAssetCategory =
      metadataOverlay?.category ||
      (mime && (mime === 'application/pdf' || mime.startsWith('text/') || mime.includes('wordprocessingml'))
        ? 'document'
        : mime === 'application/json'
        ? 'other'
        : row.asset_purpose === 'project_file'
        ? inferMediaAssetCategory(rawName, mime || '')
        : baseCategory);

    return {
      id: row.$id,
      name: rawName,
      originalFileName: metadataOverlay?.originalFileName || rawName,
      category: inferredCategory,
      assetPurpose: (row.asset_purpose as ExtendedMediaAsset['assetPurpose']) || 'media',
      storageBucket: row.storage_bucket ? String(row.storage_bucket) : undefined,
      storageFileId: row.storage_file_id ? String(row.storage_file_id) : undefined,
      storageProvider:
        metadataOverlay?.storageProvider ||
        (row.storage_file_id
          ? 'appwrite'
          : row.is_sample_data
          ? 'sample-placeholder'
          : 'metadata-only'),
      mimeType: mime,
      sizeBytes: row.size_bytes !== undefined ? Number(row.size_bytes) : undefined,
      formatLabel: String(row.format_label || ''),
      sizeLabel: String(row.size_label || '0 KB'),
      durationOrDimensions: String(row.duration_or_dimensions || ''),
      createdAt: String(row.created_at || row.$createdAt.slice(0, 10)),
      updatedAt: metadataOverlay?.updatedAt || String(row.created_at || row.$createdAt.slice(0, 10)),
      assignedProjectId: row.assigned_project_id ? String(row.assigned_project_id) : undefined,
      assignedSceneId: row.assigned_scene_id ? String(row.assigned_scene_id) : undefined,
      previewTint: String(row.preview_tint || 'from-cyan-600/30 to-blue-900/40'),
      isSampleData: Boolean(row.is_sample_data),
      ...(metadataOverlay?.description ? { description: metadataOverlay.description } : {}),
      ...(metadataOverlay?.notes ? { notes: metadataOverlay.notes } : {}),
      ...(metadataOverlay?.tags ? { tags: metadataOverlay.tags } : {}),
      ...(metadataOverlay?.folderId !== undefined ? { folderId: metadataOverlay.folderId } : {}),
      ...(metadataOverlay?.collectionIds ? { collectionIds: metadataOverlay.collectionIds } : {}),
      ...(metadataOverlay?.isFavorite ? { isFavorite: true } : {}),
      ...(metadataOverlay?.isArchived ? { isArchived: true } : {}),
      ...(metadataOverlay?.deletedAt ? { deletedAt: metadataOverlay.deletedAt } : {}),
      ...(metadataOverlay?.sha256Hash ? { sha256Hash: metadataOverlay.sha256Hash } : {}),
      ...(metadataOverlay?.width ? { width: metadataOverlay.width } : {}),
      ...(metadataOverlay?.height ? { height: metadataOverlay.height } : {}),
      ...(metadataOverlay?.durationSec !== undefined
        ? { durationSec: metadataOverlay.durationSec }
        : {}),
      ...(metadataOverlay?.lastUsedAt ? { lastUsedAt: metadataOverlay.lastUsedAt } : {}),
      ...(metadataOverlay?.textExcerpt ? { textExcerpt: metadataOverlay.textExcerpt } : {}),
    };
  }

  async function listMediaAssetRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
      queries: [Query.equal('user_id', userId), Query.limit(200)],
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function listMediaAssets(): Promise<ExtendedMediaAsset[]> {
    const rows = await listMediaAssetRows();
    return rows.map((row) => mapMediaAssetRow(row));
  }

  async function createMediaAsset(
    asset: Omit<ExtendedMediaAsset, 'id'>,
    clientLegacyId?: string
  ): Promise<ExtendedMediaAsset> {
    const userId = await requireVerifiedOwner();
    if (asset.assignedProjectId) {
      await verifyOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        asset.assignedProjectId,
        userId,
        'Assigned project'
      );
    }

    if (clientLegacyId) {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.MEDIA_ASSETS,
        userId,
        clientLegacyId
      );
      if (existing) {
        return await updateMediaAsset(existing.$id, asset);
      }
    }

    const row = await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
      rowId: ID.unique(),
      data: {
        user_id: userId,
        assigned_project_id: asset.assignedProjectId ?? null,
        assigned_scene_id: asset.assignedSceneId ?? null,
        name: asset.name,
        category: toAppwriteBaseMediaCategory(asset.category),
        asset_purpose:
          asset.assetPurpose ||
          (asset.category === 'document' || asset.category === 'other'
            ? 'project_file'
            : 'media'),
        storage_bucket: asset.storageBucket ?? null,
        storage_file_id: asset.storageFileId ?? null,
        mime_type: asset.mimeType ?? null,
        size_bytes: Math.max(0, Number(asset.sizeBytes ?? 0)),
        format_label: asset.formatLabel || '',
        size_label: asset.sizeLabel || '0 KB',
        duration_or_dimensions: asset.durationOrDimensions || '',
        preview_tint: asset.previewTint || 'from-cyan-600/30 to-blue-900/40',
        ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
        is_sample_data: Boolean(asset.isSampleData),
        created_at: asset.createdAt || new Date().toISOString().slice(0, 10),
      },
      permissions: getOwnerRowPermissions(userId),
    });

    return mapMediaAssetRow(row, extractStoredMediaMeta({ ...asset, id: row.$id }));
  }

  async function updateMediaAsset(
    assetId: string,
    patchInput: Partial<ExtendedMediaAsset> & { user_id?: unknown }
  ): Promise<ExtendedMediaAsset> {
    const userId = await requireVerifiedOwner();
    assertNoUserIdReassignment(patchInput as Record<string, unknown>, userId);
    await verifyOwnedRow(CREATORFLOW_TABLES.MEDIA_ASSETS, assetId, userId, 'Media asset');

    if (patchInput.assignedProjectId) {
      await verifyOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        patchInput.assignedProjectId,
        userId,
        'Assigned project'
      );
    }

    const data: Record<string, unknown> = {};
    if (patchInput.name !== undefined) data.name = patchInput.name;
    if (patchInput.category !== undefined) {
      data.category = toAppwriteBaseMediaCategory(patchInput.category);
    }
    if (patchInput.assignedProjectId !== undefined) {
      data.assigned_project_id = patchInput.assignedProjectId ?? null;
    }
    if (patchInput.assignedSceneId !== undefined) {
      data.assigned_scene_id = patchInput.assignedSceneId ?? null;
    }
    if (patchInput.formatLabel !== undefined) data.format_label = patchInput.formatLabel;
    if (patchInput.durationOrDimensions !== undefined) {
      data.duration_or_dimensions = patchInput.durationOrDimensions;
    }
    if (patchInput.sizeLabel !== undefined) data.size_label = patchInput.sizeLabel;
    if (patchInput.sizeBytes !== undefined) {
      data.size_bytes = Math.max(0, Number(patchInput.sizeBytes));
    }
    if (patchInput.mimeType !== undefined) data.mime_type = patchInput.mimeType ?? null;
    if (patchInput.previewTint !== undefined) data.preview_tint = patchInput.previewTint;
    if (patchInput.storageBucket !== undefined) data.storage_bucket = patchInput.storageBucket ?? null;
    if (patchInput.storageFileId !== undefined) data.storage_file_id = patchInput.storageFileId ?? null;

    const updated = await getDb().updateRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
      rowId: assetId,
      data,
    });
    return mapMediaAssetRow(updated);
  }

  async function deleteMediaAsset(assetId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.MEDIA_ASSETS, assetId, userId, 'Media asset');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
      rowId: assetId,
    });
  }

  // -------------------- 6. VIDEO SCENES --------------------
  interface Stage6SceneNotesEnvelope {
    _sceneMetaV6: 1;
    notes?: string;
    description?: string;
    dialogue?: string;
    cameraInstructions?: string;
    cameraAngle?: string;
    cameraMovement?: string;
    lightingNotes?: string;
    shotType?: VideoScene['shotType'];
    audioNotes?: string;
    soundEffects?: string;
    musicCues?: string;
    transition?: string;
    productionStatus?: VideoScene['productionStatus'];
    groupLabel?: string;
    sectionId?: string;
    associatedImageId?: string;
    associatedVideoId?: string;
    mediaAssetIds?: string[];
    sceneChecklist?: VideoScene['sceneChecklist'];
  }

  function encodeVideoSceneNotes(scene: Omit<VideoScene, 'id'> & { id?: string }): string {
    const hasExtendedMeta = Boolean(
      scene.description ||
        scene.dialogue ||
        scene.cameraInstructions ||
        scene.cameraAngle ||
        scene.cameraMovement ||
        scene.lightingNotes ||
        scene.shotType ||
        scene.audioNotes ||
        scene.soundEffects ||
        scene.musicCues ||
        scene.transition ||
        scene.productionStatus ||
        scene.groupLabel ||
        scene.sectionId ||
        scene.associatedImageId ||
        scene.associatedVideoId ||
        (scene.mediaAssetIds && scene.mediaAssetIds.length > 0) ||
        (scene.sceneChecklist && scene.sceneChecklist.length > 0)
    );
    if (!hasExtendedMeta) {
      return scene.notes || '';
    }
    const envelope: Stage6SceneNotesEnvelope = {
      _sceneMetaV6: 1,
      ...(scene.notes ? { notes: scene.notes } : {}),
      ...(scene.description ? { description: scene.description } : {}),
      ...(scene.dialogue ? { dialogue: scene.dialogue } : {}),
      ...(scene.cameraInstructions ? { cameraInstructions: scene.cameraInstructions } : {}),
      ...(scene.cameraAngle ? { cameraAngle: scene.cameraAngle } : {}),
      ...(scene.cameraMovement ? { cameraMovement: scene.cameraMovement } : {}),
      ...(scene.lightingNotes ? { lightingNotes: scene.lightingNotes } : {}),
      ...(scene.shotType ? { shotType: scene.shotType } : {}),
      ...(scene.audioNotes ? { audioNotes: scene.audioNotes } : {}),
      ...(scene.soundEffects ? { soundEffects: scene.soundEffects } : {}),
      ...(scene.musicCues ? { musicCues: scene.musicCues } : {}),
      ...(scene.transition ? { transition: scene.transition } : {}),
      ...(scene.productionStatus ? { productionStatus: scene.productionStatus } : {}),
      ...(scene.groupLabel ? { groupLabel: scene.groupLabel } : {}),
      ...(scene.sectionId ? { sectionId: scene.sectionId } : {}),
      ...(scene.associatedImageId ? { associatedImageId: scene.associatedImageId } : {}),
      ...(scene.associatedVideoId ? { associatedVideoId: scene.associatedVideoId } : {}),
      ...(scene.mediaAssetIds && scene.mediaAssetIds.length > 0
        ? { mediaAssetIds: scene.mediaAssetIds }
        : {}),
      ...(scene.sceneChecklist && scene.sceneChecklist.length > 0
        ? { sceneChecklist: scene.sceneChecklist }
        : {}),
    };
    return JSON.stringify(envelope);
  }

  function decodeVideoSceneNotes(raw: unknown): {
    notes: string;
    meta: Partial<Stage6SceneNotesEnvelope>;
  } {
    const str = String(raw || '');
    if (str.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(str) as Partial<Stage6SceneNotesEnvelope>;
        if (parsed && parsed._sceneMetaV6 === 1) {
          return {
            notes: String(parsed.notes || ''),
            meta: parsed,
          };
        }
      } catch {
        // Legacy plain text note
      }
    }
    return { notes: str, meta: {} };
  }

  function mapVideoSceneRow(row: Models.DefaultRow): VideoScene {
    const { notes, meta } = decodeVideoSceneNotes(row.notes);
    return {
      id: row.$id,
      order: Number(row.scene_order ?? 1),
      title: String(row.title || 'Scene'),
      narration: String(row.narration || ''),
      visualDescription: String(row.visual_description || ''),
      durationSec: Number(row.duration_sec ?? 15),
      notes,
      assignedAssetId: row.assigned_asset_id ? String(row.assigned_asset_id) : undefined,
      captionText: String(row.caption_text || ''),
      ...(meta.description ? { description: meta.description } : {}),
      ...(meta.dialogue ? { dialogue: meta.dialogue } : {}),
      ...(meta.cameraInstructions ? { cameraInstructions: meta.cameraInstructions } : {}),
      ...(meta.cameraAngle ? { cameraAngle: meta.cameraAngle } : {}),
      ...(meta.cameraMovement ? { cameraMovement: meta.cameraMovement } : {}),
      ...(meta.lightingNotes ? { lightingNotes: meta.lightingNotes } : {}),
      ...(meta.shotType ? { shotType: meta.shotType } : {}),
      ...(meta.audioNotes ? { audioNotes: meta.audioNotes } : {}),
      ...(meta.soundEffects ? { soundEffects: meta.soundEffects } : {}),
      ...(meta.musicCues ? { musicCues: meta.musicCues } : {}),
      ...(meta.transition ? { transition: meta.transition } : {}),
      ...(meta.productionStatus ? { productionStatus: meta.productionStatus } : {}),
      ...(meta.groupLabel ? { groupLabel: meta.groupLabel } : {}),
      ...(meta.sectionId ? { sectionId: meta.sectionId } : {}),
      ...(meta.associatedImageId ? { associatedImageId: meta.associatedImageId } : {}),
      ...(meta.associatedVideoId ? { associatedVideoId: meta.associatedVideoId } : {}),
      ...(Array.isArray(meta.mediaAssetIds) ? { mediaAssetIds: meta.mediaAssetIds } : {}),
      ...(Array.isArray(meta.sceneChecklist) ? { sceneChecklist: meta.sceneChecklist } : {}),
    };
  }

  async function listVideoScenes(projectId?: string): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const queries = [Query.equal('user_id', userId), Query.limit(200)];
    if (projectId) queries.push(Query.equal('project_id', projectId));
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
      queries,
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function upsertVideoScene(
    projectId: string,
    scene: Omit<VideoScene, 'id'> & { id?: string },
    clientLegacyId?: string
  ): Promise<Models.DefaultRow> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, projectId, userId, 'Project');
    if (scene.assignedAssetId) {
      await verifyOwnedRow(
        CREATORFLOW_TABLES.MEDIA_ASSETS,
        scene.assignedAssetId,
        userId,
        'Assigned media asset'
      );
    }

    const baseData = {
      project_id: projectId,
      user_id: userId,
      assigned_asset_id: scene.assignedAssetId ?? null,
      scene_order: Math.max(1, Number(scene.order || 1)),
      title: scene.title,
      narration: scene.narration || '',
      visual_description: scene.visualDescription || '',
      duration_sec: Math.max(0, Number(scene.durationSec ?? 15)),
      notes: encodeVideoSceneNotes(scene),
      caption_text: scene.captionText || '',
    };

    const existing =
      (await findExistingOwnedRow(CREATORFLOW_TABLES.VIDEO_SCENES, userId, clientLegacyId)) ||
      (scene.id && scene.id !== clientLegacyId
        ? await findOwnedRowById(CREATORFLOW_TABLES.VIDEO_SCENES, userId, scene.id)
        : null);

    if (existing) {
      return await getDb().updateRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
        rowId: existing.$id,
        data: baseData,
      });
    }

    return await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
      rowId: ID.unique(),
      data: {
        ...baseData,
        ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
      },
      permissions: getOwnerRowPermissions(userId),
    });
  }

  async function deleteVideoScene(sceneId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.VIDEO_SCENES, sceneId, userId, 'Video scene');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
      rowId: sceneId,
    });
  }

  // -------------------- 7. IDEAS --------------------
  interface Stage4IdeaMeta {
    description?: string;
    coreConcept?: string;
    problemOrValue?: string;
    contentAngle?: string;
    cta?: string;
    tone?: string;
    experienceLevel?: string;
    nextSteps?: string[];
    tags?: string[];
    status?: IdeaItem['status'];
    collectionId?: string | null;
    linkedProjectId?: string | null;
    notes?: string;
    hooks?: string[];
    variations?: IdeaItem['variations'];
    aiSuggestions?: IdeaItem['aiSuggestions'];
    evaluation?: IdeaItem['evaluation'];
    research?: IdeaItem['research'];
    conversionLog?: IdeaItem['conversionLog'];
    createdAt?: string;
    updatedAt?: string;
  }

  function encodeIdeaOutlineWithMeta(idea: Omit<IdeaItem, 'id'>): string {
    const meta: Stage4IdeaMeta = {
      ...(idea.description ? { description: idea.description } : {}),
      ...(idea.coreConcept ? { coreConcept: idea.coreConcept } : {}),
      ...(idea.problemOrValue ? { problemOrValue: idea.problemOrValue } : {}),
      ...(idea.contentAngle ? { contentAngle: idea.contentAngle } : {}),
      ...(idea.cta ? { cta: idea.cta } : {}),
      ...(idea.tone ? { tone: idea.tone } : {}),
      ...(idea.experienceLevel ? { experienceLevel: idea.experienceLevel } : {}),
      ...(idea.nextSteps && idea.nextSteps.length > 0 ? { nextSteps: idea.nextSteps } : {}),
      ...(idea.tags && idea.tags.length > 0 ? { tags: idea.tags } : {}),
      ...(idea.status ? { status: idea.status } : {}),
      ...(idea.collectionId !== undefined ? { collectionId: idea.collectionId } : {}),
      ...(idea.linkedProjectId !== undefined ? { linkedProjectId: idea.linkedProjectId } : {}),
      ...(idea.notes ? { notes: idea.notes } : {}),
      ...(idea.hooks && idea.hooks.length > 0 ? { hooks: idea.hooks } : {}),
      ...(idea.variations && idea.variations.length > 0 ? { variations: idea.variations } : {}),
      ...(idea.aiSuggestions && idea.aiSuggestions.length > 0
        ? { aiSuggestions: idea.aiSuggestions }
        : {}),
      ...(idea.evaluation !== undefined ? { evaluation: idea.evaluation } : {}),
      ...(idea.research ? { research: idea.research } : {}),
      ...(idea.conversionLog && idea.conversionLog.length > 0
        ? { conversionLog: idea.conversionLog }
        : {}),
      ...(idea.createdAt ? { createdAt: idea.createdAt } : {}),
      ...(idea.updatedAt ? { updatedAt: idea.updatedAt } : {}),
    };
    if (Object.keys(meta).length === 0) {
      return JSON.stringify(idea.suggestedOutline || []);
    }
    return JSON.stringify({
      outline: idea.suggestedOutline || [],
      _stage4: meta,
    });
  }

  function decodeIdeaOutlineAndMeta(raw: unknown): {
    outline: string[];
    meta: Stage4IdeaMeta;
  } {
    const parsed = safeJsonParse<string[] | { outline?: string[]; _stage4?: Stage4IdeaMeta }>(
      raw,
      []
    );
    if (Array.isArray(parsed)) {
      return { outline: parsed.map(String), meta: {} };
    }
    if (parsed && typeof parsed === 'object') {
      return {
        outline: Array.isArray(parsed.outline) ? parsed.outline.map(String) : [],
        meta: parsed._stage4 && typeof parsed._stage4 === 'object' ? parsed._stage4 : {},
      };
    }
    return { outline: [], meta: {} };
  }

  function mapIdeaRow(row: Models.DefaultRow): IdeaItem {
    const { outline, meta } = decodeIdeaOutlineAndMeta(row.suggested_outline);
    return {
      id: row.$id,
      title: String(row.title || 'Untitled Idea'),
      topic: String(row.topic || ''),
      targetAudience: String(row.target_audience || ''),
      goal: String(row.goal || ''),
      platform: (row.platform as IdeaItem['platform']) || 'YouTube',
      language: (row.language as IdeaItem['language']) || 'English',
      contentFormat: (row.content_format as IdeaItem['contentFormat']) || 'Long-form Video',
      hook: String(row.hook || ''),
      suggestedOutline: outline,
      isSaved: Boolean(row.is_saved),
      convertedProjectId: row.converted_project_id ? String(row.converted_project_id) : undefined,
      isSampleData: Boolean(row.is_sample_data),
      ...meta,
      createdAt: meta.createdAt || (row.$createdAt ? String(row.$createdAt).slice(0, 10) : undefined),
      updatedAt: meta.updatedAt || (row.$updatedAt ? String(row.$updatedAt).slice(0, 10) : undefined),
    };
  }

  async function listIdeaRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.IDEAS,
      queries: [Query.equal('user_id', userId), Query.limit(200)],
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function listIdeas(): Promise<IdeaItem[]> {
    const rows = await listIdeaRows();
    return rows.map(mapIdeaRow);
  }

  async function upsertIdea(
    idea: Omit<IdeaItem, 'id'> & { id?: string; convertedProjectId?: string },
    clientLegacyId?: string
  ): Promise<IdeaItem> {
    const userId = await requireVerifiedOwner();
    if (idea.convertedProjectId) {
      await verifyOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        idea.convertedProjectId,
        userId,
        'Converted project'
      );
    }

    const baseData = {
      user_id: userId,
      converted_project_id: idea.convertedProjectId ?? null,
      title: idea.title,
      topic: idea.topic || '',
      target_audience: idea.targetAudience || '',
      goal: idea.goal || '',
      platform: idea.platform,
      language: idea.language || 'English',
      content_format: idea.contentFormat,
      hook: idea.hook || '',
      suggested_outline: encodeIdeaOutlineWithMeta(idea),
      is_saved: Boolean(idea.isSaved),
      is_sample_data: Boolean(idea.isSampleData),
    };

    const existing =
      (await findExistingOwnedRow(CREATORFLOW_TABLES.IDEAS, userId, clientLegacyId)) ||
      (idea.id && idea.id !== clientLegacyId
        ? await findOwnedRowById(CREATORFLOW_TABLES.IDEAS, userId, idea.id)
        : null);

    if (existing) {
      const updated = await getDb().updateRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.IDEAS,
        rowId: existing.$id,
        data: baseData,
      });
      return mapIdeaRow(updated);
    }

    const created = await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.IDEAS,
      rowId: ID.unique(),
      data: {
        ...baseData,
        ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
      },
      permissions: getOwnerRowPermissions(userId),
    });
    return mapIdeaRow(created);
  }

  async function deleteIdea(ideaId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.IDEAS, ideaId, userId, 'Idea');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.IDEAS,
      rowId: ideaId,
    });
  }

  // -------------------- 8. PLANNER ITEMS --------------------
  interface Stage5PlannerMeta {
    description?: string;
    platformDetail?: PlannerItem['platformDetail'];
    customPlatformName?: string;
    category?: string;
    timezone?: string;
    plannerStatus?: PlannerItem['plannerStatus'];
    priority?: PlannerItem['priority'];
    targetAudience?: string;
    campaignId?: string | null;
    cta?: string;
    tags?: string[];
    ideaId?: string | null;
    scriptProjectId?: string | null;
    linkedProjectId?: string;
    mediaAssetIds?: string[];
    estimatedMinutes?: number;
    checklist?: PlannerItem['checklist'];
    reminder?: PlannerItem['reminder'];
    platformFields?: PlannerItem['platformFields'];
    isArchived?: boolean;
    aiOutputs?: PlannerItem['aiOutputs'];
    createdAt?: string;
    updatedAt?: string;
  }

  function encodePlannerNotesWithMeta(
    item: Omit<PlannerItem, 'id'>,
    linkedLocalProjectId?: string
  ): string {
    const meta: Stage5PlannerMeta = {
      ...(item.description ? { description: item.description } : {}),
      ...(item.platformDetail ? { platformDetail: item.platformDetail } : {}),
      ...(item.customPlatformName ? { customPlatformName: item.customPlatformName } : {}),
      ...(item.category ? { category: item.category } : {}),
      ...(item.timezone ? { timezone: item.timezone } : {}),
      ...(item.plannerStatus ? { plannerStatus: item.plannerStatus } : {}),
      ...(item.priority ? { priority: item.priority } : {}),
      ...(item.targetAudience ? { targetAudience: item.targetAudience } : {}),
      ...(item.campaignId !== undefined ? { campaignId: item.campaignId } : {}),
      ...(item.cta ? { cta: item.cta } : {}),
      ...(item.tags && item.tags.length > 0 ? { tags: item.tags } : {}),
      ...(item.ideaId !== undefined ? { ideaId: item.ideaId } : {}),
      ...(item.scriptProjectId !== undefined ? { scriptProjectId: item.scriptProjectId } : {}),
      ...(linkedLocalProjectId ? { linkedProjectId: linkedLocalProjectId } : {}),
      ...(item.mediaAssetIds && item.mediaAssetIds.length > 0
        ? { mediaAssetIds: item.mediaAssetIds }
        : {}),
      ...(item.estimatedMinutes !== undefined ? { estimatedMinutes: item.estimatedMinutes } : {}),
      ...(item.checklist && item.checklist.length > 0 ? { checklist: item.checklist } : {}),
      ...(item.reminder ? { reminder: item.reminder } : {}),
      ...(item.platformFields ? { platformFields: item.platformFields } : {}),
      ...(item.isArchived ? { isArchived: true } : {}),
      ...(item.aiOutputs && item.aiOutputs.length > 0 ? { aiOutputs: item.aiOutputs } : {}),
      ...(item.createdAt ? { createdAt: item.createdAt } : {}),
      ...(item.updatedAt ? { updatedAt: item.updatedAt } : {}),
    };

    if (Object.keys(meta).length === 0) {
      return item.notes || '';
    }
    return JSON.stringify({
      _cfStage5Planner: true,
      notes: item.notes || '',
      meta,
    });
  }

  function decodePlannerNotesAndMeta(raw: unknown): {
    notes: string;
    meta: Stage5PlannerMeta;
  } {
    const str = typeof raw === 'string' ? raw : '';
    if (!str.trim().startsWith('{')) {
      return { notes: str, meta: {} };
    }
    try {
      const parsed = JSON.parse(str) as {
        _cfStage5Planner?: boolean;
        notes?: unknown;
        meta?: Stage5PlannerMeta;
      };
      if (parsed && parsed._cfStage5Planner === true) {
        return {
          notes: typeof parsed.notes === 'string' ? parsed.notes : '',
          meta: parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : {},
        };
      }
    } catch {
      // Legacy plain-text notes that happen to start with '{'
    }
    return { notes: str, meta: {} };
  }

  function mapPlannerItemRow(row: Models.DefaultRow): PlannerItem {
    const { notes, meta } = decodePlannerNotesAndMeta(row.notes);
    const { linkedProjectId, ...cleanMeta } = meta;
    return {
      id: row.$id,
      projectId: row.project_id ? String(row.project_id) : linkedProjectId,
      title: String(row.title || 'Planned Item'),
      objective: String(row.objective || ''),
      platform: (row.platform as PlannerItem['platform']) || 'YouTube',
      contentFormat: (row.content_format as PlannerItem['contentFormat']) || 'Long-form Video',
      status: (row.status as PlannerItem['status']) || 'Draft',
      plannedDate: String(row.planned_date || ''),
      plannedTime: String(row.planned_time || '10:00'),
      isConfirmedDate: Boolean(row.is_confirmed_date),
      weekLabel: String(row.week_label || 'Week 1'),
      notes,
      isSampleData: Boolean(row.is_sample_data),
      ...cleanMeta,
      createdAt:
        cleanMeta.createdAt || (row.$createdAt ? String(row.$createdAt).slice(0, 10) : undefined),
      updatedAt:
        cleanMeta.updatedAt || (row.$updatedAt ? String(row.$updatedAt).slice(0, 10) : undefined),
    };
  }

  async function listPlannerItemRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
      queries: [Query.equal('user_id', userId), Query.limit(200)],
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function listPlannerItems(): Promise<PlannerItem[]> {
    const rows = await listPlannerItemRows();
    return rows.map(mapPlannerItemRow);
  }

  async function upsertPlannerItem(
    item: Omit<PlannerItem, 'id'> & { id?: string },
    clientLegacyId?: string
  ): Promise<PlannerItem> {
    const userId = await requireVerifiedOwner();
    let verifiedCloudProjectId: string | null = null;
    let fallbackLocalProjectId: string | undefined;

    if (item.projectId) {
      const ownedProject = await findExistingOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        userId,
        item.projectId
      );
      if (ownedProject && ownedProject.user_id === userId) {
        verifiedCloudProjectId = ownedProject.$id;
      } else {
        fallbackLocalProjectId = item.projectId;
      }
    }

    const platformDetail = resolvePlannerPlatformId(item);
    const enumSafePlatform = mapPlatformIdToBaseContentPlatform(platformDetail);
    const enumSafeStatus = item.plannerStatus
      ? mapPlannerStatusToProjectStatus(item.plannerStatus)
      : item.status || 'Draft';

    const baseData = {
      user_id: userId,
      project_id: verifiedCloudProjectId,
      title: item.title,
      objective: item.objective || '',
      platform: enumSafePlatform,
      content_format: item.contentFormat,
      status: enumSafeStatus,
      planned_date: item.plannedDate || '',
      planned_time: item.plannedTime || '10:00',
      is_confirmed_date: Boolean(item.isConfirmedDate),
      week_label: item.weekLabel || 'Week 1',
      notes: encodePlannerNotesWithMeta(item, fallbackLocalProjectId),
      is_sample_data: Boolean(item.isSampleData),
    };

    const existing =
      (await findExistingOwnedRow(CREATORFLOW_TABLES.PLANNER_ITEMS, userId, clientLegacyId)) ||
      (item.id && item.id !== clientLegacyId
        ? await findOwnedRowById(CREATORFLOW_TABLES.PLANNER_ITEMS, userId, item.id)
        : null);

    if (existing) {
      const updated = await getDb().updateRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
        rowId: existing.$id,
        data: baseData,
      });
      return mapPlannerItemRow(updated);
    }

    const created = await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
      rowId: ID.unique(),
      data: {
        ...baseData,
        ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
      },
      permissions: getOwnerRowPermissions(userId),
    });
    return mapPlannerItemRow(created);
  }

  async function deletePlannerItem(itemId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.PLANNER_ITEMS, itemId, userId, 'Planner item');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
      rowId: itemId,
    });
  }

  // -------------------- 9. ASSISTANT MESSAGES --------------------
  function mapAssistantMessageRow(row: Models.DefaultRow): AssistantMessage {
    return {
      id: row.$id,
      role: (row.role as AssistantMessage['role']) || 'assistant',
      content: String(row.content || ''),
      timestamp: String(row.timestamp || ''),
      stageTag: row.stage_tag ? (row.stage_tag as AssistantMessage['stageTag']) : undefined,
      transferableText: row.transferable_text ? String(row.transferable_text) : undefined,
      transferTarget: row.transfer_target
        ? (row.transfer_target as AssistantMessage['transferTarget'])
        : undefined,
    };
  }

  async function listAssistantMessageRows(projectId?: string): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    const queries = [Query.equal('user_id', userId), Query.limit(200)];
    if (projectId) queries.push(Query.equal('project_id', projectId));
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
      queries,
    });
    return res.rows.filter((r) => r.user_id === userId);
  }

  async function listAssistantMessages(projectId?: string): Promise<AssistantMessage[]> {
    const rows = await listAssistantMessageRows(projectId);
    return rows.map(mapAssistantMessageRow);
  }

  async function createAssistantMessage(
    message: Omit<AssistantMessage, 'id'> & { projectId?: string },
    clientLegacyId?: string
  ): Promise<AssistantMessage> {
    const userId = await requireVerifiedOwner();
    if (message.projectId) {
      await verifyOwnedRow(
        CREATORFLOW_TABLES.PROJECTS,
        message.projectId,
        userId,
        'Linked project'
      );
    }

    if (clientLegacyId) {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
        userId,
        clientLegacyId
      );
      if (existing) {
        return mapAssistantMessageRow(existing);
      }
    }

    const created = await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
      rowId: ID.unique(),
      data: {
        user_id: userId,
        project_id: message.projectId ?? null,
        role: message.role,
        content: message.content,
        stage_tag: message.stageTag ?? null,
        transferable_text: message.transferableText ?? null,
        transfer_target: message.transferTarget ?? null,
        timestamp: message.timestamp || 'Just now',
        ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
      },
      permissions: getOwnerRowPermissions(userId),
    });
    return mapAssistantMessageRow(created);
  }

  async function deleteAssistantMessage(messageId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(
      CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
      messageId,
      userId,
      'Assistant message'
    );
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
      rowId: messageId,
    });
  }

  // -------------------- 10. RENDER JOBS --------------------
  function mapRenderJobRow(row: Models.DefaultRow): RenderJobRecord {
    return {
      id: row.$id,
      userId: String(row.user_id),
      projectId: String(row.project_id),
      status: (row.status as RenderJobRecord['status']) || 'queued',
      specSnapshot: safeJsonParse<Record<string, unknown>>(row.spec_snapshot, {}),
      outputStorageBucket: row.output_storage_bucket
        ? String(row.output_storage_bucket)
        : undefined,
      outputStorageFileId: row.output_storage_file_id
        ? String(row.output_storage_file_id)
        : undefined,
      durationSec: Number(row.duration_sec ?? 0),
      errorMessage: row.error_message ? String(row.error_message) : undefined,
      completedAt: row.completed_at ? String(row.completed_at) : undefined,
    };
  }

  async function listRenderJobs(projectId?: string): Promise<RenderJobRecord[]> {
    const userId = await requireVerifiedOwner();
    const queries = [Query.equal('user_id', userId), Query.limit(100)];
    if (projectId) queries.push(Query.equal('project_id', projectId));
    const res = await getDb().listRows<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.RENDER_JOBS,
      queries,
    });
    return res.rows.filter((r) => r.user_id === userId).map(mapRenderJobRow);
  }

  async function createRenderJob(input: {
    projectId: string;
    specSnapshot: Record<string, unknown>;
    durationSec: number;
  }): Promise<RenderJobRecord> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, input.projectId, userId, 'Project');

    const created = await getDb().createRow<Models.DefaultRow>({
      databaseId,
      tableId: CREATORFLOW_TABLES.RENDER_JOBS,
      rowId: ID.unique(),
      data: {
        user_id: userId,
        project_id: input.projectId,
        status: 'queued',
        spec_snapshot: JSON.stringify(input.specSnapshot || {}),
        duration_sec: Math.max(0, Math.round(input.durationSec || 0)),
      },
      permissions: getOwnerRowPermissions(userId),
    });
    return mapRenderJobRow(created);
  }

  async function deleteRenderJob(jobId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    await verifyOwnedRow(CREATORFLOW_TABLES.RENDER_JOBS, jobId, userId, 'Render job');
    await getDb().deleteRow({
      databaseId,
      tableId: CREATORFLOW_TABLES.RENDER_JOBS,
      rowId: jobId,
    });
  }

  // -------------------- 11. REVIEW & PUBLISHING RECORDS (Stage 10) --------------------
  function mapReviewRecordRow(row: Models.DefaultRow): ReviewContentItem {
    const payload = safeJsonParse<Partial<ReviewContentItem>>(row.review_payload, {});
    const targetPlatform =
      (row.target_platform as PublishingPlatformId) || payload.targetPlatform || 'YouTube';
    return {
      id: row.$id,
      projectId: String(row.project_id || payload.projectId || ''),
      title: String(row.title || payload.title || 'Untitled Review Item'),
      contentFormat:
        (row.content_format as ReviewContentItem['contentFormat']) ||
        payload.contentFormat ||
        'Long-form Video',
      targetPlatform,
      activePackagePlatform: payload.activePackagePlatform || targetPlatform,
      status: (row.status as ReviewWorkflowStatus) || payload.status || 'Draft',
      language: payload.language || 'English',
      scriptId: payload.scriptId ?? null,
      videoProjectId: payload.videoProjectId ?? null,
      designId: payload.designId ?? null,
      plannerItemId: payload.plannerItemId ?? null,
      mediaAssetIds: Array.isArray(payload.mediaAssetIds) ? payload.mediaAssetIds : [],
      checklist: Array.isArray(payload.checklist) ? payload.checklist : [],
      appliedTemplateId: payload.appliedTemplateId,
      packages: payload.packages && typeof payload.packages === 'object' ? payload.packages : {},
      captionHistory: Array.isArray(payload.captionHistory) ? payload.captionHistory : [],
      aiSuggestions: Array.isArray(payload.aiSuggestions) ? payload.aiSuggestions : [],
      aiReviewSummary: payload.aiReviewSummary,
      aiReviewedAt: payload.aiReviewedAt,
      reviewNotes: String(payload.reviewNotes || ''),
      changeRequestReason: payload.changeRequestReason,
      plannedPublishDate:
        row.planned_publish_date !== undefined && row.planned_publish_date !== null
          ? String(row.planned_publish_date)
          : payload.plannedPublishDate || '',
      plannedPublishTime: payload.plannedPublishTime || '',
      publishedAt: row.published_at ? String(row.published_at) : payload.publishedAt,
      publishedUrl: row.published_url ? String(row.published_url) : payload.publishedUrl,
      publishingNotes: payload.publishingNotes,
      activityLog: Array.isArray(payload.activityLog) ? payload.activityLog : [],
      reviewedAt: payload.reviewedAt,
      createdAt: String(row.created_at || payload.createdAt || row.$createdAt || ''),
      updatedAt: String(row.updated_at || payload.updatedAt || row.$updatedAt || ''),
      isSampleData: payload.isSampleData,
    };
  }

  async function listReviewRecordRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    try {
      const res = await getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.REVIEW_RECORDS,
        queries: [Query.equal('user_id', userId), Query.limit(200)],
      });
      return res.rows.filter((r) => r.user_id === userId);
    } catch {
      // Gracefully degrade if review_records table has not yet been provisioned on an older cloud project
      return [];
    }
  }

  async function listReviewRecords(): Promise<ReviewContentItem[]> {
    const rows = await listReviewRecordRows();
    return rows.map(mapReviewRecordRow);
  }

  async function upsertReviewRecord(
    item: ReviewContentItem,
    clientLegacyId?: string
  ): Promise<ReviewContentItem | null> {
    const userId = await requireVerifiedOwner();
    if (item.projectId) {
      try {
        await verifyOwnedRow(CREATORFLOW_TABLES.PROJECTS, item.projectId, userId, 'Project');
      } catch {
        // Allow sync to proceed when referencing a local project ID not yet in cloud
      }
    }

    const legacyLookup = clientLegacyId || item.id;
    try {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.REVIEW_RECORDS,
        userId,
        legacyLookup
      );

      const baseData: Record<string, unknown> = {
        user_id: userId,
        project_id: item.projectId,
        title: item.title.slice(0, 255),
        status: item.status,
        target_platform: item.targetPlatform,
        content_format: item.contentFormat,
        review_payload: JSON.stringify(item),
        planned_publish_date: item.plannedPublishDate || '',
        published_at: item.publishedAt ?? null,
        published_url: item.publishedUrl ?? null,
        created_at: item.createdAt || new Date().toISOString(),
        updated_at: item.updatedAt || new Date().toISOString(),
      };

      if (existing) {
        assertRowOwnership(existing, userId, 'Review record');
        const updated = await getDb().updateRow<Models.DefaultRow>({
          databaseId,
          tableId: CREATORFLOW_TABLES.REVIEW_RECORDS,
          rowId: existing.$id,
          data: baseData,
        });
        return mapReviewRecordRow(updated);
      }

      const created = await getDb().createRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.REVIEW_RECORDS,
        rowId: ID.unique(),
        data: {
          ...baseData,
          ...(clientLegacyId ? { client_legacy_id: clientLegacyId } : {}),
        },
        permissions: getOwnerRowPermissions(userId),
      });
      return mapReviewRecordRow(created);
    } catch {
      return null;
    }
  }

  async function deleteReviewRecord(recordId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    try {
      await verifyOwnedRow(CREATORFLOW_TABLES.REVIEW_RECORDS, recordId, userId, 'Review record');
      await getDb().deleteRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.REVIEW_RECORDS,
        rowId: recordId,
      });
    } catch {
      // Best-effort cleanup if row only lives in user_settings mirror
    }
  }

  // -------------------- 12. ANALYTICS LAB RECORDS (Stage 11) --------------------
  function mapAnalyticsRecordRow(row: Models.DefaultRow): AnalyticsCloudRowRecord {
    const parsedPayload = safeJsonParse<Record<string, unknown>>(row.payload_json, {});
    return {
      id: row.$id,
      recordKind: (row.record_kind as AnalyticsRecordKind) || 'content-snapshot',
      platform: String(row.platform || ''),
      projectId: String(row.project_id || ''),
      contentId: String(row.content_id || ''),
      title: String(row.title || ''),
      source: String(row.source || 'manual'),
      recordedAt: String(row.recorded_at || row.updated_at || row.$createdAt || ''),
      payload: parsedPayload,
      createdAt: String(row.created_at || row.$createdAt || ''),
      updatedAt: String(row.updated_at || row.$updatedAt || ''),
      clientLegacyId:
        typeof row.client_legacy_id === 'string' ? row.client_legacy_id : undefined,
    };
  }

  async function listAnalyticsRecordRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    try {
      const res = await getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.ANALYTICS_RECORDS,
        queries: [Query.equal('user_id', userId), Query.limit(500)],
      });
      return res.rows.filter((r) => r.user_id === userId);
    } catch {
      // Gracefully degrade if analytics_records table has not yet been provisioned on an older cloud project
      return [];
    }
  }

  async function listAnalyticsRecords(): Promise<AnalyticsCloudRowRecord[]> {
    const rows = await listAnalyticsRecordRows();
    return rows.map(mapAnalyticsRecordRow);
  }

  async function upsertAnalyticsRecord(
    record: Omit<AnalyticsCloudRowRecord, 'id'> & { id?: string },
    clientLegacyId?: string
  ): Promise<AnalyticsCloudRowRecord | null> {
    const userId = await requireVerifiedOwner();
    const legacyLookup = clientLegacyId || record.id || '';
    const serializedPayload = JSON.stringify(record.payload ?? {});
    // Guard against oversized payloads (never store raw CSV files in analytics_records)
    if (serializedPayload.length > 60000) {
      throw new Error('Analytics record payload exceeds safe database storage limit (60KB).');
    }

    try {
      const existing = legacyLookup
        ? await findExistingOwnedRow(
            CREATORFLOW_TABLES.ANALYTICS_RECORDS,
            userId,
            legacyLookup
          )
        : null;

      const nowIso = new Date().toISOString();
      const baseData: Record<string, unknown> = {
        user_id: userId,
        record_kind: record.recordKind,
        platform: (record.platform || '').slice(0, 64),
        project_id: (record.projectId || '').slice(0, 128),
        content_id: (record.contentId || '').slice(0, 128),
        title: (record.title || '').slice(0, 255),
        source: (record.source || 'manual').slice(0, 64),
        recorded_at: (record.recordedAt || nowIso).slice(0, 64),
        payload_json: serializedPayload,
        created_at: record.createdAt || nowIso,
        updated_at: record.updatedAt || nowIso,
      };

      if (existing) {
        assertRowOwnership(existing, userId, 'Analytics record');
        const updated = await getDb().updateRow<Models.DefaultRow>({
          databaseId,
          tableId: CREATORFLOW_TABLES.ANALYTICS_RECORDS,
          rowId: existing.$id,
          data: baseData,
        });
        return mapAnalyticsRecordRow(updated);
      }

      const created = await getDb().createRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.ANALYTICS_RECORDS,
        rowId: ID.unique(),
        data: {
          ...baseData,
          ...(legacyLookup ? { client_legacy_id: legacyLookup.slice(0, 128) } : {}),
        },
        permissions: getOwnerRowPermissions(userId),
      });
      return mapAnalyticsRecordRow(created);
    } catch {
      return null;
    }
  }

  async function deleteAnalyticsRecord(recordId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    try {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.ANALYTICS_RECORDS,
        userId,
        recordId
      );
      if (!existing) return;
      assertRowOwnership(existing, userId, 'Analytics record');
      await getDb().deleteRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.ANALYTICS_RECORDS,
        rowId: existing.$id,
      });
    } catch {
      // Best-effort cleanup if record only lives in user_settings mirror
    }
  }

  // -------------------- 12B. PRODUCTIVITY & INTELLIGENCE RECORDS (Stage 13) --------------------
  function mapProductivityRecordRow(row: Models.DefaultRow): ProductivityCloudRowRecord {
    const parsedPayload = safeJsonParse<Record<string, unknown>>(row.payload_json, {});
    return {
      id: row.$id,
      recordKind: (row.record_kind as ProductivityRecordKind) || 'task',
      status: String(row.status || ''),
      projectId: String(row.project_id || ''),
      campaignId: String(row.campaign_id || ''),
      title: String(row.title || ''),
      payload: parsedPayload,
      createdAt: String(row.created_at || row.$createdAt || ''),
      updatedAt: String(row.updated_at || row.$updatedAt || ''),
      clientLegacyId:
        typeof row.client_legacy_id === 'string' ? row.client_legacy_id : undefined,
    };
  }

  async function listProductivityRecordRows(): Promise<Models.DefaultRow[]> {
    const userId = await requireVerifiedOwner();
    try {
      const res = await getDb().listRows<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
        queries: [Query.equal('user_id', userId), Query.limit(500)],
      });
      return res.rows.filter((r) => r.user_id === userId);
    } catch {
      // Gracefully degrade if productivity_records table has not yet been provisioned on an older cloud project
      return [];
    }
  }

  async function listProductivityRecords(): Promise<ProductivityCloudRowRecord[]> {
    const rows = await listProductivityRecordRows();
    return rows.map(mapProductivityRecordRow);
  }

  async function upsertProductivityRecord(
    record: Omit<ProductivityCloudRowRecord, 'id'> & { id?: string },
    clientLegacyId?: string
  ): Promise<ProductivityCloudRowRecord | null> {
    const userId = await requireVerifiedOwner();
    const legacyLookup = clientLegacyId || record.id || '';
    const serializedPayload = JSON.stringify(record.payload ?? {});
    if (serializedPayload.length > 60000) {
      throw new Error('Productivity record payload exceeds safe database storage limit (60KB).');
    }

    try {
      const existing = legacyLookup
        ? await findExistingOwnedRow(
            CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
            userId,
            legacyLookup
          )
        : null;

      const nowIso = new Date().toISOString();
      const baseData: Record<string, unknown> = {
        user_id: userId,
        record_kind: record.recordKind,
        status: (record.status || '').slice(0, 64),
        project_id: record.projectId ? record.projectId.slice(0, 64) : null,
        campaign_id: record.campaignId ? record.campaignId.slice(0, 64) : null,
        title: (record.title || '').slice(0, 255),
        payload_json: serializedPayload,
        created_at: record.createdAt || nowIso,
        updated_at: record.updatedAt || nowIso,
      };

      if (existing) {
        assertRowOwnership(existing, userId, 'Productivity record');
        const updated = await getDb().updateRow<Models.DefaultRow>({
          databaseId,
          tableId: CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
          rowId: existing.$id,
          data: baseData,
        });
        return mapProductivityRecordRow(updated);
      }

      const created = await getDb().createRow<Models.DefaultRow>({
        databaseId,
        tableId: CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
        rowId: ID.unique(),
        data: {
          ...baseData,
          ...(legacyLookup ? { client_legacy_id: legacyLookup.slice(0, 128) } : {}),
        },
        permissions: getOwnerRowPermissions(userId),
      });
      return mapProductivityRecordRow(created);
    } catch {
      return null;
    }
  }

  async function deleteProductivityRecord(recordId: string): Promise<void> {
    const userId = await requireVerifiedOwner();
    try {
      const existing = await findExistingOwnedRow(
        CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
        userId,
        recordId
      );
      if (!existing) return;
      assertRowOwnership(existing, userId, 'Productivity record');
      await getDb().deleteRow({
        databaseId,
        tableId: CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
        rowId: existing.$id,
      });
    } catch {
      // Best-effort cleanup if record only lives in user_settings mirror
    }
  }

  // -------------------- 13. STAGE 12: LIVE CLOUD HEALTH & OWNER-SCOPED DATA REMOVAL --------------------
  function maskProjectId(id: string | null): string | null {
    if (!id) return null;
    if (id.length <= 8) return `${id.slice(0, 2)}••••`;
    return `${id.slice(0, 4)}••••${id.slice(-4)}`;
  }

  async function checkCloudHealth(opts?: {
    storageProbe?: () => Promise<{ ok: boolean; detail: string; latencyMs?: number }>;
  }): Promise<CloudHealthReport> {
    const checkedAt = new Date().toISOString();
    const config = getAppwriteConfigStatus();
    const accountClient = getAccount();
    const tablesDbClient = deps?.tablesDB !== undefined ? deps.tablesDB : appwriteTablesDB;

    if (!config.isConfigured || !accountClient) {
      return {
        checkedAt,
        mode: 'guest',
        appwriteConfigured: false,
        endpoint: config.endpoint,
        projectIdMasked: maskProjectId(config.projectId),
        databaseId: config.databaseId,
        bucketId: config.bucketId,
        auth: {
          status: 'unconfigured',
          detail: config.diagnosticMessage,
        },
        database: {
          status: 'unconfigured',
          detail: 'Appwrite TablesDB client is not configured.',
        },
        storage: {
          status: 'unconfigured',
          detail: 'Appwrite Storage client is not configured.',
        },
      };
    }

    let user: { $id: string; email?: string; emailVerification?: boolean } | null = null;
    try {
      const fetched = await accountClient.get();
      if (fetched && fetched.$id) {
        user = fetched;
      }
    } catch {
      user = null;
    }

    if (!user) {
      return {
        checkedAt,
        mode: 'guest',
        appwriteConfigured: true,
        endpoint: config.endpoint,
        projectIdMasked: maskProjectId(config.projectId),
        databaseId: config.databaseId,
        bucketId: config.bucketId,
        auth: {
          status: 'unauthenticated',
          detail: 'No active Appwrite session. Working in Guest Mode (localStorage creatorflow_workspace_v2).',
        },
        database: {
          status: 'unauthenticated',
          detail: 'Sign in to verify live TablesDB read access for your private rows.',
        },
        storage: {
          status: 'unauthenticated',
          detail: 'Sign in to verify private Storage bucket access.',
        },
      };
    }

    // Live probe of TablesDB (projects table)
    let dbProbe: CloudHealthReport['database'] = {
      status: 'unconfigured',
      detail: 'Appwrite TablesDB client unavailable.',
    };
    let trackedCloudFileCount = 0;

    if (tablesDbClient) {
      const dbStart = Date.now();
      try {
        const projRes = await tablesDbClient.listRows<Models.DefaultRow>({
          databaseId,
          tableId: CREATORFLOW_TABLES.PROJECTS,
          queries: [Query.equal('user_id', user.$id), Query.limit(100)],
        });
        const latencyMs = Date.now() - dbStart;
        const ownedProjects = projRes.rows.filter((r) => r.user_id === user!.$id);
        dbProbe = {
          status: 'connected',
          detail: `Connected to "${databaseId}". Verified ${ownedProjects.length} owned project row(s).`,
          latencyMs,
          projectCount: ownedProjects.length,
        };
      } catch (err) {
        dbProbe = {
          status: 'error',
          detail:
            err instanceof Error
              ? `Database probe failed: ${err.message}`
              : 'Unable to query Appwrite TablesDB.',
          latencyMs: Date.now() - dbStart,
        };
      }
    }

    // Live probe of Storage metadata + optional bucket check
    let storageProbeResult: CloudHealthReport['storage'] = {
      status: 'unconfigured',
      detail: 'Appwrite Storage metadata unavailable.',
    };
    const storageStart = Date.now();
    try {
      if (tablesDbClient) {
        const mediaRes = await tablesDbClient.listRows<Models.DefaultRow>({
          databaseId,
          tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
          queries: [Query.equal('user_id', user.$id), Query.limit(200)],
        });
        const cloudFiles = mediaRes.rows.filter(
          (r) => r.user_id === user!.$id && typeof r.storage_file_id === 'string' && r.storage_file_id.length > 0
        );
        trackedCloudFileCount = cloudFiles.length;
      }
      if (opts?.storageProbe) {
        const extra = await opts.storageProbe();
        storageProbeResult = {
          status: extra.ok ? 'connected' : 'error',
          detail: extra.detail,
          latencyMs: extra.latencyMs ?? Date.now() - storageStart,
          trackedCloudFileCount,
        };
      } else {
        storageProbeResult = {
          status: dbProbe.status === 'connected' ? 'connected' : 'error',
          detail:
            dbProbe.status === 'connected'
              ? `Bucket "${config.bucketId}" configured. ${trackedCloudFileCount} cloud-backed media file record(s) linked to your account.`
              : `Unable to verify bucket "${config.bucketId}" while database probe failed.`,
          latencyMs: Date.now() - storageStart,
          trackedCloudFileCount,
        };
      }
    } catch (err) {
      storageProbeResult = {
        status: 'error',
        detail:
          err instanceof Error
            ? `Storage check failed: ${err.message}`
            : 'Unable to check Appwrite Storage status.',
        latencyMs: Date.now() - storageStart,
      };
    }

    return {
      checkedAt,
      mode: 'authenticated',
      appwriteConfigured: true,
      endpoint: config.endpoint,
      projectIdMasked: maskProjectId(config.projectId),
      databaseId: config.databaseId,
      bucketId: config.bucketId,
      auth: {
        status: 'connected',
        detail: user.emailVerification
          ? 'Authenticated Appwrite session verified (email verified).'
          : 'Authenticated Appwrite session active (email not yet verified).',
        userEmail: user.email,
        emailVerified: Boolean(user.emailVerification),
      },
      database: dbProbe,
      storage: storageProbeResult,
    };
  }

  async function deleteAllOwnedWorkspaceData(): Promise<{
    deletedByTable: Record<string, number>;
    ownedStorageFileIds: string[];
    warnings: string[];
  }> {
    const userId = await requireVerifiedOwner();
    const db = getDb();
    const deletedByTable: Record<string, number> = {};
    const ownedStorageFileIds: string[] = [];
    const warnings: string[] = [];

    // Delete child / dependent tables first, then parent tables, preserving strict user_id ownership checks
    const orderedTables: string[] = [
      CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
      CREATORFLOW_TABLES.ANALYTICS_RECORDS,
      CREATORFLOW_TABLES.REVIEW_RECORDS,
      CREATORFLOW_TABLES.RENDER_JOBS,
      CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
      CREATORFLOW_TABLES.PLANNER_ITEMS,
      CREATORFLOW_TABLES.IDEAS,
      CREATORFLOW_TABLES.VIDEO_SCENES,
      CREATORFLOW_TABLES.SCRIPT_VERSIONS,
      CREATORFLOW_TABLES.PROJECT_SCRIPTS,
      CREATORFLOW_TABLES.MEDIA_ASSETS,
      CREATORFLOW_TABLES.PROJECTS,
      CREATORFLOW_TABLES.USER_SETTINGS,
    ];

    for (const tableId of orderedTables) {
      let deletedCount = 0;
      try {
        const res = await db.listRows<Models.DefaultRow>({
          databaseId,
          tableId,
          queries: [Query.equal('user_id', userId), Query.limit(500)],
        });
        const ownedRows = res.rows.filter((r) => r.user_id === userId);
        for (const row of ownedRows) {
          assertRowOwnership(row, userId, `Row in ${tableId}`);
          if (
            tableId === CREATORFLOW_TABLES.MEDIA_ASSETS &&
            typeof row.storage_file_id === 'string' &&
            row.storage_file_id.trim()
          ) {
            ownedStorageFileIds.push(row.storage_file_id.trim());
          }
          if (
            tableId === CREATORFLOW_TABLES.RENDER_JOBS &&
            typeof row.output_storage_file_id === 'string' &&
            row.output_storage_file_id.trim()
          ) {
            ownedStorageFileIds.push(row.output_storage_file_id.trim());
          }
          await db.deleteRow({
            databaseId,
            tableId,
            rowId: row.$id,
          });
          deletedCount += 1;
        }
        deletedByTable[tableId] = deletedCount;
      } catch (err) {
        deletedByTable[tableId] = deletedCount;
        warnings.push(
          `Table "${tableId}": ${err instanceof Error ? err.message : 'skipped or not provisioned'}`
        );
      }
    }

    return {
      deletedByTable,
      ownedStorageFileIds: Array.from(new Set(ownedStorageFileIds)),
      warnings,
    };
  }

  return {
    listProjectRows,
    createProjectRow,
    updateProjectRow,
    deleteProjectRow,
    deleteProjectCascadeSafe,
    mapProjectRow,
    getUserSettingsRow,
    upsertUserSettings,
    listProjectScripts,
    upsertProjectScript,
    listScriptVersions,
    createScriptVersion,
    deleteScriptVersion,
    mapScriptVersionRow,
    listMediaAssetRows,
    listMediaAssets,
    mapMediaAssetRow,
    createMediaAsset,
    updateMediaAsset,
    deleteMediaAsset,
    listVideoScenes,
    upsertVideoScene,
    deleteVideoScene,
    mapVideoSceneRow,
    listIdeaRows,
    listIdeas,
    mapIdeaRow,
    upsertIdea,
    deleteIdea,
    listPlannerItemRows,
    listPlannerItems,
    mapPlannerItemRow,
    upsertPlannerItem,
    deletePlannerItem,
    listAssistantMessageRows,
    listAssistantMessages,
    mapAssistantMessageRow,
    createAssistantMessage,
    deleteAssistantMessage,
    listRenderJobs,
    createRenderJob,
    deleteRenderJob,
    listReviewRecordRows,
    listReviewRecords,
    mapReviewRecordRow,
    upsertReviewRecord,
    deleteReviewRecord,
    listAnalyticsRecordRows,
    listAnalyticsRecords,
    mapAnalyticsRecordRow,
    upsertAnalyticsRecord,
    deleteAnalyticsRecord,
    listProductivityRecordRows,
    listProductivityRecords,
    mapProductivityRecordRow,
    upsertProductivityRecord,
    deleteProductivityRecord,
    checkCloudHealth,
    deleteAllOwnedWorkspaceData,
  };
}

export const appwriteDatabaseService = createAppwriteDatabaseService();
