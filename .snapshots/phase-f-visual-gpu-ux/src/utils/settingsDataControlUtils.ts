import type {
  BackupHistoryEntry,
  GuestCloudMergePreview,
  Project,
  SyncConflictItem,
  SyncConflictResolution,
  UserSettings,
  WorkspaceBackupManifest,
  WorkspaceBackupValidationResult,
} from '../types/creatorflow';
import type { ExtendedMediaAsset } from '../services/appwriteDatabaseService';
import type { WorkspaceSnapshot } from '../services/workspaceSyncService';
import { INITIAL_USER_SETTINGS } from '../data/demoData';
import { DEFAULT_AI_SETTINGS } from '../types/ai';

export const CREATORFLOW_APP_VERSION = '2.13.0';
export const SUPPORTED_BACKUP_SCHEMA_VERSION = '2.0';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const DEFAULT_PRIVACY_SETTINGS: NonNullable<UserSettings['privacy']> = {
  includeProjectContextInAiByDefault: true,
  recordLocalAiUsageHistory: true,
  autoSyncWhenAuthenticated: false,
  maskIdentifiersInUi: false,
};

export function normalizeUserSettings(input?: Partial<UserSettings> | null): UserSettings {
  const base = INITIAL_USER_SETTINGS;
  const raw = input || {};
  return {
    profile: {
      ...base.profile,
      ...(raw.profile || {}),
    },
    appearance: {
      ...base.appearance,
      theme: raw.appearance?.theme ?? 'dark',
      highContrastFocus: raw.appearance?.highContrastFocus ?? false,
      largerText: raw.appearance?.largerText ?? false,
      ...(raw.appearance || {}),
    },
    defaults: {
      ...base.defaults,
      defaultCalendarView: raw.defaults?.defaultCalendarView ?? 'month',
      defaultProjectView: raw.defaults?.defaultProjectView ?? 'grid',
      defaultWorkspaceBehavior: raw.defaults?.defaultWorkspaceBehavior ?? 'resume-last',
      autoSaveDrafts: raw.defaults?.autoSaveDrafts ?? true,
      ...(raw.defaults || {}),
    },
    localization: {
      ...base.localization,
      timeFormat: raw.localization?.timeFormat ?? '24h',
      ...(raw.localization || {}),
    },
    notifications: {
      ...base.notifications,
      plannerReminders: raw.notifications?.plannerReminders ?? true,
      reviewRequests: raw.notifications?.reviewRequests ?? true,
      projectUpdates: raw.notifications?.projectUpdates ?? true,
      syncWarnings: raw.notifications?.syncWarnings ?? true,
      aiErrors: raw.notifications?.aiErrors ?? true,
      browserNotificationsEnabled: raw.notifications?.browserNotificationsEnabled ?? false,
      ...(raw.notifications || {}),
    },
    privacy: {
      ...DEFAULT_PRIVACY_SETTINGS,
      ...(raw.privacy || {}),
    },
    account: {
      ...base.account,
      ...(raw.account || {}),
    },
    onboarding: raw.onboarding
      ? {
          completed: raw.onboarding.completed ?? true,
          mode: raw.onboarding.mode,
          completedAt: raw.onboarding.completedAt,
        }
      : { completed: true },
    ai: {
      ...DEFAULT_AI_SETTINGS,
      ...(raw.ai || {}),
      defaultContextScope: {
        ...DEFAULT_AI_SETTINGS.defaultContextScope,
        ...(raw.ai?.defaultContextScope || {}),
      },
    },
  };
}

export function resolveEffectiveTheme(
  themePref: 'dark' | 'light' | 'system' | undefined,
  systemPrefersDark: boolean
): 'dark' | 'light' {
  if (themePref === 'light') return 'light';
  if (themePref === 'dark') return 'dark';
  if (themePref === 'system') return systemPrefersDark ? 'dark' : 'light';
  return 'dark';
}

export function maskIdentifier(value: string, shouldMask: boolean): string {
  if (!shouldMask || !value) return value;
  if (value.includes('@')) {
    const [local, domain] = value.split('@');
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}•••@${domain}`;
  }
  if (value.length <= 6) return '••••••';
  return `${value.slice(0, 3)}••••${value.slice(-3)}`;
}

// ---------------- Conflict Detection & Safe Resolution ----------------

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function compareTimestampDesc(a: string, b: string): number {
  const ta = Date.parse(a || '') || 0;
  const tb = Date.parse(b || '') || 0;
  return ta - tb;
}

export function detectSyncConflicts(
  local: WorkspaceSnapshot,
  cloud: WorkspaceSnapshot
): SyncConflictItem[] {
  const conflicts: SyncConflictItem[] = [];

  // 1. Project conflicts (matched by id or normalized title + platform)
  for (const localProj of local.projects || []) {
    const cloudProj = (cloud.projects || []).find(
      (cp) =>
        cp.id === localProj.id ||
        (normalizeKey(cp.title) === normalizeKey(localProj.title) &&
          cp.primaryPlatform === localProj.primaryPlatform)
    );
    if (!cloudProj) continue;

    const diffFields: string[] = [];
    if (localProj.status !== cloudProj.status) diffFields.push('Status');
    if (localProj.workflowStage !== cloudProj.workflowStage) diffFields.push('Workflow Stage');
    if ((localProj.description || '').trim() !== (cloudProj.description || '').trim()) {
      diffFields.push('Description');
    }
    if ((localProj.targetDate || '') !== (cloudProj.targetDate || '')) {
      diffFields.push('Target Date');
    }
    if (
      (localProj.script?.hook || '').trim() !== (cloudProj.script?.hook || '').trim() ||
      (localProj.script?.mainBody || '').trim() !== (cloudProj.script?.mainBody || '').trim()
    ) {
      diffFields.push('Script');
    }
    if ((localProj.scenes?.length || 0) !== (cloudProj.scenes?.length || 0)) {
      diffFields.push('Video Scenes');
    }

    if (diffFields.length > 0) {
      const localNewer = compareTimestampDesc(localProj.updatedAt, cloudProj.updatedAt) > 0;
      conflicts.push({
        id: `conflict-project-${localProj.id}`,
        entityType: 'project',
        entityId: localProj.id,
        title: localProj.title,
        localUpdatedAt: localProj.updatedAt || '',
        cloudUpdatedAt: cloudProj.updatedAt || '',
        localSummary: `${localProj.status} · ${localProj.workflowStage} · ${localProj.scenes?.length || 0} scene(s)`,
        cloudSummary: `${cloudProj.status} · ${cloudProj.workflowStage} · ${cloudProj.scenes?.length || 0} scene(s)`,
        diffFields,
        recommendedResolution: localNewer ? 'keep-local' : 'keep-cloud',
      });
    }
  }

  // 2. Idea conflicts (matched by id or normalized title)
  for (const localIdea of local.ideas || []) {
    const cloudIdea = (cloud.ideas || []).find(
      (ci) =>
        ci.id === localIdea.id ||
        normalizeKey(ci.title) === normalizeKey(localIdea.title)
    );
    if (!cloudIdea) continue;
    const diffFields: string[] = [];
    if ((localIdea.hook || '').trim() !== (cloudIdea.hook || '').trim()) diffFields.push('Hook');
    if (localIdea.status !== cloudIdea.status) diffFields.push('Status');
    if (localIdea.topic !== cloudIdea.topic) diffFields.push('Topic');
    if ((localIdea.notes || '').trim() !== (cloudIdea.notes || '').trim()) diffFields.push('Notes');

    if (diffFields.length > 0) {
      const localTs = localIdea.updatedAt || localIdea.createdAt || '';
      const cloudTs = cloudIdea.updatedAt || cloudIdea.createdAt || '';
      const localNewer = compareTimestampDesc(localTs, cloudTs) > 0;
      conflicts.push({
        id: `conflict-idea-${localIdea.id}`,
        entityType: 'idea',
        entityId: localIdea.id,
        title: localIdea.title,
        localUpdatedAt: localTs,
        cloudUpdatedAt: cloudTs,
        localSummary: `${localIdea.status || 'Active'} · ${localIdea.platform}`,
        cloudSummary: `${cloudIdea.status || 'Active'} · ${cloudIdea.platform}`,
        diffFields,
        recommendedResolution: localNewer ? 'keep-local' : 'keep-cloud',
      });
    }
  }

  // 3. Planner item conflicts
  for (const localPlan of local.plannerItems || []) {
    const cloudPlan = (cloud.plannerItems || []).find(
      (cp) =>
        cp.id === localPlan.id ||
        (normalizeKey(cp.title) === normalizeKey(localPlan.title) &&
          cp.plannedDate === localPlan.plannedDate)
    );
    if (!cloudPlan) continue;
    const diffFields: string[] = [];
    if (localPlan.plannedDate !== cloudPlan.plannedDate) diffFields.push('Date');
    if (localPlan.plannedTime !== cloudPlan.plannedTime) diffFields.push('Time');
    if (localPlan.status !== cloudPlan.status) diffFields.push('Status');
    if ((localPlan.notes || '').trim() !== (cloudPlan.notes || '').trim()) diffFields.push('Notes');

    if (diffFields.length > 0) {
      const localNewer =
        compareTimestampDesc(localPlan.updatedAt || '', cloudPlan.updatedAt || '') > 0;
      conflicts.push({
        id: `conflict-planner-${localPlan.id}`,
        entityType: 'planner-item',
        entityId: localPlan.id,
        title: localPlan.title,
        localUpdatedAt: localPlan.updatedAt || localPlan.plannedDate,
        cloudUpdatedAt: cloudPlan.updatedAt || cloudPlan.plannedDate,
        localSummary: `${localPlan.plannedDate} ${localPlan.plannedTime} · ${localPlan.status}`,
        cloudSummary: `${cloudPlan.plannedDate} ${cloudPlan.plannedTime} · ${cloudPlan.status}`,
        diffFields,
        recommendedResolution: localNewer ? 'keep-local' : 'keep-cloud',
      });
    }
  }

  // 4. Settings conflict
  const localNorm = normalizeUserSettings(local.settings);
  const cloudNorm = normalizeUserSettings(cloud.settings);
  const settingDiffs: string[] = [];
  if (localNorm.profile.displayName !== cloudNorm.profile.displayName) {
    settingDiffs.push('Display Name');
  }
  if (localNorm.appearance.theme !== cloudNorm.appearance.theme) {
    settingDiffs.push('Theme');
  }
  if (localNorm.localization.language !== cloudNorm.localization.language) {
    settingDiffs.push('Language');
  }
  if (localNorm.defaults.defaultPlatform !== cloudNorm.defaults.defaultPlatform) {
    settingDiffs.push('Default Platform');
  }
  if (settingDiffs.length > 0) {
    conflicts.push({
      id: 'conflict-settings',
      entityType: 'settings',
      entityId: 'user-settings',
      title: 'Workspace Preferences & Profile',
      localUpdatedAt: 'Current browser session',
      cloudUpdatedAt: 'Appwrite user_settings',
      localSummary: `${localNorm.profile.displayName} · ${localNorm.appearance.theme || 'dark'} · ${localNorm.localization.language}`,
      cloudSummary: `${cloudNorm.profile.displayName} · ${cloudNorm.appearance.theme || 'dark'} · ${cloudNorm.localization.language}`,
      diffFields: settingDiffs,
      recommendedResolution: 'keep-local',
    });
  }

  return conflicts;
}

export function buildGuestCloudMergePreview(
  local: WorkspaceSnapshot,
  cloud: WorkspaceSnapshot
): GuestCloudMergePreview {
  const conflicts = detectSyncConflicts(local, cloud);

  const countMatches = <T,>(
    localArr: T[] | undefined,
    cloudArr: T[] | undefined,
    keyFn: (item: T) => string
  ) => {
    const localKeys = new Set((localArr || []).map(keyFn));
    const cloudKeys = new Set((cloudArr || []).map(keyFn));
    let matched = 0;
    let onlyCloud = 0;
    let onlyLocal = 0;
    for (const k of cloudKeys) {
      if (localKeys.has(k)) matched += 1;
      else onlyCloud += 1;
    }
    for (const k of localKeys) {
      if (!cloudKeys.has(k)) onlyLocal += 1;
    }
    return { matched, onlyCloud, onlyLocal };
  };

  const projStats = countMatches(
    local.projects,
    cloud.projects,
    (p) => `${normalizeKey(p.title)}::${p.primaryPlatform}`
  );
  const ideaStats = countMatches(local.ideas, cloud.ideas, (i) => normalizeKey(i.title));
  const planStats = countMatches(
    local.plannerItems,
    cloud.plannerItems,
    (p) => `${normalizeKey(p.title)}::${p.plannedDate}`
  );
  const mediaStats = countMatches(
    local.mediaAssets,
    cloud.mediaAssets,
    (m) => m.storageFileId || `${normalizeKey(m.name)}::${m.category}`
  );

  return {
    checkedAt: new Date().toISOString(),
    localCounts: {
      projects: local.projects?.length || 0,
      ideas: local.ideas?.length || 0,
      plannerItems: local.plannerItems?.length || 0,
      mediaAssets: local.mediaAssets?.length || 0,
      scripts: local.scripts?.length || 0,
      designs: local.designs?.length || 0,
      reviewItems: local.reviewItems?.length || 0,
      analyticsSnapshots: local.analyticsSnapshots?.length || 0,
    },
    cloudCounts: {
      projects: cloud.projects?.length || 0,
      ideas: cloud.ideas?.length || 0,
      plannerItems: cloud.plannerItems?.length || 0,
      mediaAssets: cloud.mediaAssets?.length || 0,
      scripts: cloud.scripts?.length || 0,
      designs: cloud.designs?.length || 0,
      reviewItems: cloud.reviewItems?.length || 0,
      analyticsSnapshots: cloud.analyticsSnapshots?.length || 0,
    },
    newFromCloud:
      projStats.onlyCloud + ideaStats.onlyCloud + planStats.onlyCloud + mediaStats.onlyCloud,
    newFromLocal:
      projStats.onlyLocal + ideaStats.onlyLocal + planStats.onlyLocal + mediaStats.onlyLocal,
    matchedDuplicatesPrevented:
      projStats.matched + ideaStats.matched + planStats.matched + mediaStats.matched,
    conflicts,
  };
}

export function applySyncConflictResolutions(
  local: WorkspaceSnapshot,
  cloud: WorkspaceSnapshot,
  mergedBase: WorkspaceSnapshot,
  resolutions: Record<string, SyncConflictResolution>
): WorkspaceSnapshot {
  const next: WorkspaceSnapshot = {
    ...mergedBase,
    projects: [...(mergedBase.projects || [])],
    ideas: [...(mergedBase.ideas || [])],
    plannerItems: [...(mergedBase.plannerItems || [])],
  };

  for (const [conflictId, choice] of Object.entries(resolutions)) {
    if (conflictId.startsWith('conflict-project-')) {
      const localId = conflictId.replace('conflict-project-', '');
      const localProj = (local.projects || []).find((p) => p.id === localId);
      const cloudProj = (cloud.projects || []).find(
        (cp) =>
          cp.id === localId ||
          (localProj &&
            normalizeKey(cp.title) === normalizeKey(localProj.title) &&
            cp.primaryPlatform === localProj.primaryPlatform)
      );
      if (!localProj || !cloudProj) continue;

      if (choice === 'keep-local') {
        next.projects = next.projects.map((p) =>
          p.id === cloudProj.id || p.id === localProj.id
            ? { ...localProj, id: cloudProj.id }
            : p
        );
      } else if (choice === 'keep-cloud') {
        next.projects = next.projects.map((p) =>
          p.id === cloudProj.id || p.id === localProj.id ? cloudProj : p
        );
      } else if (choice === 'keep-both') {
        const copyId = `${localProj.id}-local-copy-${Date.now().toString(36)}`;
        const alreadyHasCopy = next.projects.some(
          (p) => p.title === `${localProj.title} (Local Copy)`
        );
        if (!alreadyHasCopy) {
          next.projects.push({
            ...localProj,
            id: copyId,
            title: `${localProj.title} (Local Copy)`,
          });
        }
      }
    } else if (conflictId.startsWith('conflict-idea-')) {
      const localId = conflictId.replace('conflict-idea-', '');
      const localIdea = (local.ideas || []).find((i) => i.id === localId);
      const cloudIdea = (cloud.ideas || []).find(
        (ci) =>
          ci.id === localId ||
          (localIdea && normalizeKey(ci.title) === normalizeKey(localIdea.title))
      );
      if (!localIdea || !cloudIdea) continue;
      if (choice === 'keep-local') {
        next.ideas = next.ideas.map((i) =>
          i.id === cloudIdea.id || i.id === localIdea.id
            ? { ...localIdea, id: cloudIdea.id }
            : i
        );
      } else if (choice === 'keep-cloud') {
        next.ideas = next.ideas.map((i) =>
          i.id === cloudIdea.id || i.id === localIdea.id ? cloudIdea : i
        );
      } else if (choice === 'keep-both') {
        const alreadyHasCopy = next.ideas.some(
          (i) => i.title === `${localIdea.title} (Local Copy)`
        );
        if (!alreadyHasCopy) {
          next.ideas.push({
            ...localIdea,
            id: `${localIdea.id}-local-${Date.now().toString(36)}`,
            title: `${localIdea.title} (Local Copy)`,
          });
        }
      }
    } else if (conflictId.startsWith('conflict-planner-')) {
      const localId = conflictId.replace('conflict-planner-', '');
      const localPlan = (local.plannerItems || []).find((p) => p.id === localId);
      const cloudPlan = (cloud.plannerItems || []).find(
        (cp) =>
          cp.id === localId ||
          (localPlan &&
            normalizeKey(cp.title) === normalizeKey(localPlan.title) &&
            cp.plannedDate === localPlan.plannedDate)
      );
      if (!localPlan || !cloudPlan) continue;
      if (choice === 'keep-local') {
        next.plannerItems = next.plannerItems.map((p) =>
          p.id === cloudPlan.id || p.id === localPlan.id
            ? { ...localPlan, id: cloudPlan.id }
            : p
        );
      } else if (choice === 'keep-cloud') {
        next.plannerItems = next.plannerItems.map((p) =>
          p.id === cloudPlan.id || p.id === localPlan.id ? cloudPlan : p
        );
      } else if (choice === 'keep-both') {
        const alreadyHasCopy = next.plannerItems.some(
          (p) => p.title === `${localPlan.title} (Local Copy)`
        );
        if (!alreadyHasCopy) {
          next.plannerItems.push({
            ...localPlan,
            id: `${localPlan.id}-local-${Date.now().toString(36)}`,
            title: `${localPlan.title} (Local Copy)`,
          });
        }
      }
    } else if (conflictId === 'conflict-settings') {
      if (choice === 'keep-local') {
        next.settings = normalizeUserSettings(local.settings);
      } else if (choice === 'keep-cloud') {
        next.settings = normalizeUserSettings(cloud.settings);
      }
    }
  }

  return next;
}

// ---------------- Workspace Backup, Validation & Safe Restoration ----------------

function stripDangerousKeysDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeysDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      clean[k] = stripDangerousKeysDeep(v);
    }
    return clean as T;
  }
  return value;
}

export function buildWorkspaceBackupManifest(
  workspace: WorkspaceSnapshot,
  meta: {
    sourceMode: 'guest' | 'authenticated';
    accountLabel: string;
  }
): WorkspaceBackupManifest {
  const mediaAssets = (workspace.mediaAssets || []) as ExtendedMediaAsset[];
  const externalReferences = mediaAssets
    .filter((a) => Boolean(a.storageFileId || a.localBlobKey || a.storageProvider === 'appwrite'))
    .map((a) => ({
      assetId: a.id,
      name: a.name,
      storageProvider: a.storageProvider || (a.storageFileId ? 'appwrite' : 'local-indexeddb'),
      storageFileId: a.storageFileId,
      note: a.storageFileId
        ? 'Binary file resides in Appwrite Storage bucket "creatorflow_media" and must be downloaded separately.'
        : 'Binary file resides in local browser IndexedDB and is not embedded in this JSON backup.',
    }));

  // Never include transient object URLs or any potential secret keys
  const sanitizedWorkspace: Record<string, unknown> = stripDangerousKeysDeep({
    ...workspace,
    mediaAssets: mediaAssets.map((a) => ({
      ...a,
      // Omit volatile blob: URLs which expire across browser sessions
      previewUrl:
        typeof a.previewUrl === 'string' && a.previewUrl.startsWith('blob:')
          ? undefined
          : a.previewUrl,
    })),
  });

  const includedCategories = [
    { key: 'projects', label: 'Projects (with inline scripts & scenes)', count: workspace.projects?.length || 0 },
    { key: 'ideas', label: 'Ideas', count: workspace.ideas?.length || 0 },
    { key: 'plannerItems', label: 'Planner Items', count: workspace.plannerItems?.length || 0 },
    { key: 'scripts', label: 'Script Studio Documents', count: workspace.scripts?.length || 0 },
    { key: 'videoProjects', label: 'Video Studio Productions', count: workspace.videoProjects?.length || 0 },
    { key: 'designs', label: 'Design Studio Projects', count: workspace.designs?.length || 0 },
    { key: 'mediaAssets', label: 'Media Library Metadata & References', count: mediaAssets.length },
    { key: 'reviewItems', label: 'Review Center Items', count: workspace.reviewItems?.length || 0 },
    { key: 'publishingHistory', label: 'Publishing History Records', count: workspace.publishingHistory?.length || 0 },
    { key: 'analyticsSnapshots', label: 'Analytics Content Snapshots', count: workspace.analyticsSnapshots?.length || 0 },
    { key: 'accountGrowthSnapshots', label: 'Analytics Follower Growth Logs', count: workspace.accountGrowthSnapshots?.length || 0 },
    { key: 'analyticsExperiments', label: 'Analytics Experiments', count: workspace.analyticsExperiments?.length || 0 },
    { key: 'analyticsGoals', label: 'Analytics Goals', count: workspace.analyticsGoals?.length || 0 },
    { key: 'analyticsSavedReports', label: 'Saved Analytics Reports', count: workspace.analyticsSavedReports?.length || 0 },
    { key: 'creatorTasks', label: 'Productivity Tasks', count: workspace.creatorTasks?.length || 0 },
    { key: 'workflowAutomations', label: 'Workflow Automations', count: workspace.workflowAutomations?.length || 0 },
    { key: 'creatorCampaigns', label: 'Campaigns', count: workspace.creatorCampaigns?.length || 0 },
    { key: 'knowledgeNotes', label: 'Knowledge Hub Notes', count: workspace.knowledgeNotes?.length || 0 },
    { key: 'repurposedItems', label: 'Repurposed Content Drafts', count: workspace.repurposedItems?.length || 0 },
    { key: 'productivityTemplates', label: 'Productivity Templates', count: workspace.productivityTemplates?.length || 0 },
    { key: 'assistantMessages', label: 'AI Assistant Conversation History', count: workspace.assistantMessages?.length || 0 },
  ];

  return {
    format: 'creatorflow-workspace-backup',
    schemaVersion: SUPPORTED_BACKUP_SCHEMA_VERSION,
    appVersion: CREATORFLOW_APP_VERSION,
    exportedAt: new Date().toISOString(),
    sourceMode: meta.sourceMode,
    accountLabel: meta.accountLabel,
    includedCategories,
    excludedItems: [
      'Binary media files stored in Appwrite Storage bucket "creatorflow_media" (only metadata and file references are included; download binary files separately in Storage Management or Media Library).',
      'Large local binary media blobs stored in browser IndexedDB.',
      'Appwrite Authentication credentials, passwords, active session cookies/tokens, and server-side API keys (GEMINI_API_KEY, APPWRITE_API_KEY).',
    ],
    externalReferences,
    workspace: sanitizedWorkspace,
  };
}

export function validateWorkspaceBackupJson(rawText: string): WorkspaceBackupValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawText || !rawText.trim()) {
    return {
      valid: false,
      compatible: false,
      schemaVersion: null,
      exportedAt: null,
      sourceMode: null,
      errors: ['Backup file is empty.'],
      warnings: [],
      categoryCounts: {},
      externalReferenceCount: 0,
      parsedBackup: null,
    };
  }

  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(rawText);
  } catch (err) {
    return {
      valid: false,
      compatible: false,
      schemaVersion: null,
      exportedAt: null,
      sourceMode: null,
      errors: [
        `Invalid JSON syntax: ${err instanceof Error ? err.message : 'could not parse file'}`,
      ],
      warnings: [],
      categoryCounts: {},
      externalReferenceCount: 0,
      parsedBackup: null,
    };
  }

  if (!rawParsed || typeof rawParsed !== 'object' || Array.isArray(rawParsed)) {
    return {
      valid: false,
      compatible: false,
      schemaVersion: null,
      exportedAt: null,
      sourceMode: null,
      errors: ['Backup root must be a JSON object.'],
      warnings: [],
      categoryCounts: {},
      externalReferenceCount: 0,
      parsedBackup: null,
    };
  }

  const parsed = stripDangerousKeysDeep(rawParsed as Record<string, unknown>);

  // Detect format and version
  if (parsed.format !== 'creatorflow-workspace-backup') {
    errors.push(
      'Unrecognized backup format. Expected format "creatorflow-workspace-backup".'
    );
  }

  const schemaVersion =
    typeof parsed.schemaVersion === 'string' ? parsed.schemaVersion : null;
  const compatible = schemaVersion === SUPPORTED_BACKUP_SCHEMA_VERSION;
  if (!schemaVersion) {
    errors.push('Missing required "schemaVersion" field.');
  } else if (!compatible) {
    errors.push(
      `Incompatible backup schema version "${schemaVersion}". Supported version is "${SUPPORTED_BACKUP_SCHEMA_VERSION}".`
    );
  }

  const workspaceObj = parsed.workspace;
  if (!workspaceObj || typeof workspaceObj !== 'object' || Array.isArray(workspaceObj)) {
    errors.push('Missing or invalid "workspace" payload object.');
  }

  const ws = (workspaceObj && typeof workspaceObj === 'object'
    ? workspaceObj
    : {}) as Record<string, unknown>;

  const arrayKeys = [
    'projects',
    'ideas',
    'ideaCollections',
    'plannerItems',
    'campaigns',
    'mediaAssets',
    'mediaFolders',
    'mediaCollections',
    'scripts',
    'scriptCollections',
    'scriptTemplates',
    'savedHooks',
    'videoProjects',
    'videoTemplates',
    'designs',
    'designTemplates',
    'designCollections',
    'brandKits',
    'colorPalettes',
    'reviewItems',
    'reviewChecklistTemplates',
    'publishingHistory',
    'analyticsSnapshots',
    'platformAccounts',
    'accountGrowthSnapshots',
    'analyticsImportBatches',
    'analyticsExperiments',
    'analyticsGoals',
    'analyticsAiReports',
    'analyticsSavedReports',
    'creatorTasks',
    'workflowAutomations',
    'workflowExecutions',
    'creatorCampaigns',
    'knowledgeNotes',
    'knowledgeFolders',
    'repurposedItems',
    'productivityTemplates',
    'creatorNotifications',
    'assistantMessages',
  ];

  const categoryCounts: Record<string, number> = {};
  for (const key of arrayKeys) {
    if (ws[key] !== undefined && !Array.isArray(ws[key])) {
      errors.push(`Workspace field "${key}" must be an array.`);
    } else {
      categoryCounts[key] = Array.isArray(ws[key]) ? (ws[key] as unknown[]).length : 0;
    }
  }

  if (Array.isArray(ws.projects)) {
    const invalidProject = (ws.projects as unknown[]).find(
      (p) => !p || typeof p !== 'object' || typeof (p as Project).id !== 'string' || typeof (p as Project).title !== 'string'
    );
    if (invalidProject) {
      errors.push('One or more project entries are missing required "id" or "title" fields.');
    }
  }

  const externalRefs = Array.isArray(parsed.externalReferences)
    ? parsed.externalReferences
    : [];
  if (externalRefs.length > 0) {
    warnings.push(
      `${externalRefs.length} media asset record(s) reference external binary files (Appwrite Storage or browser IndexedDB) that are not embedded inside this JSON backup.`
    );
  }

  const valid = errors.length === 0 && compatible;

  return {
    valid,
    compatible,
    schemaVersion,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
    sourceMode: typeof parsed.sourceMode === 'string' ? parsed.sourceMode : null,
    errors,
    warnings,
    categoryCounts,
    externalReferenceCount: externalRefs.length,
    parsedBackup: valid ? (parsed as unknown as WorkspaceBackupManifest) : null,
  };
}

function mergeArrayById<T extends { id: string }>(
  current: T[] | undefined,
  incoming: T[] | undefined
): T[] {
  const map = new Map<string, T>();
  for (const item of current || []) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of incoming || []) {
    if (item && item.id && !map.has(item.id)) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function restoreWorkspaceFromBackup(
  currentWorkspace: WorkspaceSnapshot,
  manifest: WorkspaceBackupManifest,
  mode: 'replace' | 'merge'
): WorkspaceSnapshot {
  const incoming = stripDangerousKeysDeep(manifest.workspace) as Partial<WorkspaceSnapshot>;

  if (mode === 'replace') {
    const restoredProjects = Array.isArray(incoming.projects) ? incoming.projects : [];
    const activeProjectId =
      typeof incoming.activeProjectId === 'string' &&
      restoredProjects.some((p) => p.id === incoming.activeProjectId)
        ? incoming.activeProjectId
        : restoredProjects[0]?.id || '';

    const arrOrEmpty = <T,>(val: unknown): T[] => (Array.isArray(val) ? (val as T[]) : []);

    return {
      ...incoming,
      projects: restoredProjects,
      activeProjectId,
      ideas: arrOrEmpty(incoming.ideas),
      ideaCollections: arrOrEmpty(incoming.ideaCollections),
      plannerItems: arrOrEmpty(incoming.plannerItems),
      campaigns: arrOrEmpty(incoming.campaigns),
      schedulingPreferences: incoming.schedulingPreferences,
      scripts: arrOrEmpty(incoming.scripts),
      scriptCollections: arrOrEmpty(incoming.scriptCollections),
      scriptTemplates: arrOrEmpty(incoming.scriptTemplates),
      savedHooks: arrOrEmpty(incoming.savedHooks),
      videoProjects: arrOrEmpty(incoming.videoProjects),
      videoTemplates: arrOrEmpty(incoming.videoTemplates),
      designs: arrOrEmpty(incoming.designs),
      designTemplates: arrOrEmpty(incoming.designTemplates),
      designCollections: arrOrEmpty(incoming.designCollections),
      brandKits: arrOrEmpty(incoming.brandKits),
      colorPalettes: arrOrEmpty(incoming.colorPalettes),
      mediaAssets: arrOrEmpty(incoming.mediaAssets),
      mediaFolders: arrOrEmpty(incoming.mediaFolders),
      mediaCollections: arrOrEmpty(incoming.mediaCollections),
      reviewItems: arrOrEmpty(incoming.reviewItems),
      reviewChecklistTemplates: arrOrEmpty(incoming.reviewChecklistTemplates),
      publishingHistory: arrOrEmpty(incoming.publishingHistory),
      analyticsSnapshots: arrOrEmpty(incoming.analyticsSnapshots),
      platformAccounts: arrOrEmpty(incoming.platformAccounts),
      accountGrowthSnapshots: arrOrEmpty(incoming.accountGrowthSnapshots),
      analyticsImportBatches: arrOrEmpty(incoming.analyticsImportBatches),
      analyticsExperiments: arrOrEmpty(incoming.analyticsExperiments),
      analyticsGoals: arrOrEmpty(incoming.analyticsGoals),
      analyticsAiReports: arrOrEmpty(incoming.analyticsAiReports),
      analyticsSavedReports: arrOrEmpty(incoming.analyticsSavedReports),
      creatorTasks: arrOrEmpty(incoming.creatorTasks),
      workflowAutomations: arrOrEmpty(incoming.workflowAutomations),
      workflowExecutions: arrOrEmpty(incoming.workflowExecutions),
      creatorCampaigns: arrOrEmpty(incoming.creatorCampaigns),
      knowledgeNotes: arrOrEmpty(incoming.knowledgeNotes),
      knowledgeFolders: arrOrEmpty(incoming.knowledgeFolders),
      repurposedItems: arrOrEmpty(incoming.repurposedItems),
      productivityTemplates: arrOrEmpty(incoming.productivityTemplates),
      creatorNotifications: arrOrEmpty(incoming.creatorNotifications),
      assistantMessages: arrOrEmpty(incoming.assistantMessages),
      settings: normalizeUserSettings(incoming.settings || currentWorkspace.settings),
    };
  }

  // Merge mode: preserve all existing local records and append non-duplicate backup records
  const mergedProjects = mergeArrayById(currentWorkspace.projects, incoming.projects);
  return {
    ...currentWorkspace,
    projects: mergedProjects,
    activeProjectId:
      currentWorkspace.activeProjectId || mergedProjects[0]?.id || '',
    ideas: mergeArrayById(currentWorkspace.ideas, incoming.ideas),
    ideaCollections: mergeArrayById(currentWorkspace.ideaCollections, incoming.ideaCollections),
    plannerItems: mergeArrayById(currentWorkspace.plannerItems, incoming.plannerItems),
    campaigns: mergeArrayById(currentWorkspace.campaigns, incoming.campaigns),
    mediaAssets: mergeArrayById(currentWorkspace.mediaAssets, incoming.mediaAssets),
    mediaFolders: mergeArrayById(currentWorkspace.mediaFolders, incoming.mediaFolders),
    mediaCollections: mergeArrayById(
      currentWorkspace.mediaCollections,
      incoming.mediaCollections
    ),
    scripts: mergeArrayById(currentWorkspace.scripts, incoming.scripts),
    scriptCollections: mergeArrayById(
      currentWorkspace.scriptCollections,
      incoming.scriptCollections
    ),
    scriptTemplates: mergeArrayById(currentWorkspace.scriptTemplates, incoming.scriptTemplates),
    savedHooks: mergeArrayById(currentWorkspace.savedHooks, incoming.savedHooks),
    videoProjects: mergeArrayById(currentWorkspace.videoProjects, incoming.videoProjects),
    videoTemplates: mergeArrayById(currentWorkspace.videoTemplates, incoming.videoTemplates),
    designs: mergeArrayById(currentWorkspace.designs, incoming.designs),
    designTemplates: mergeArrayById(currentWorkspace.designTemplates, incoming.designTemplates),
    designCollections: mergeArrayById(
      currentWorkspace.designCollections,
      incoming.designCollections
    ),
    brandKits: mergeArrayById(currentWorkspace.brandKits, incoming.brandKits),
    colorPalettes: mergeArrayById(currentWorkspace.colorPalettes, incoming.colorPalettes),
    reviewItems: mergeArrayById(currentWorkspace.reviewItems, incoming.reviewItems),
    reviewChecklistTemplates: mergeArrayById(
      currentWorkspace.reviewChecklistTemplates,
      incoming.reviewChecklistTemplates
    ),
    publishingHistory: mergeArrayById(
      currentWorkspace.publishingHistory,
      incoming.publishingHistory
    ),
    analyticsSnapshots: mergeArrayById(
      currentWorkspace.analyticsSnapshots,
      incoming.analyticsSnapshots
    ),
    platformAccounts: mergeArrayById(
      currentWorkspace.platformAccounts,
      incoming.platformAccounts
    ),
    accountGrowthSnapshots: mergeArrayById(
      currentWorkspace.accountGrowthSnapshots,
      incoming.accountGrowthSnapshots
    ),
    analyticsImportBatches: mergeArrayById(
      currentWorkspace.analyticsImportBatches,
      incoming.analyticsImportBatches
    ),
    analyticsExperiments: mergeArrayById(
      currentWorkspace.analyticsExperiments,
      incoming.analyticsExperiments
    ),
    analyticsGoals: mergeArrayById(currentWorkspace.analyticsGoals, incoming.analyticsGoals),
    analyticsAiReports: mergeArrayById(
      currentWorkspace.analyticsAiReports,
      incoming.analyticsAiReports
    ),
    analyticsSavedReports: mergeArrayById(
      currentWorkspace.analyticsSavedReports,
      incoming.analyticsSavedReports
    ),
    creatorTasks: mergeArrayById(currentWorkspace.creatorTasks, incoming.creatorTasks),
    workflowAutomations: mergeArrayById(
      currentWorkspace.workflowAutomations,
      incoming.workflowAutomations
    ),
    workflowExecutions: mergeArrayById(
      currentWorkspace.workflowExecutions,
      incoming.workflowExecutions
    ),
    creatorCampaigns: mergeArrayById(
      currentWorkspace.creatorCampaigns,
      incoming.creatorCampaigns
    ),
    knowledgeNotes: mergeArrayById(currentWorkspace.knowledgeNotes, incoming.knowledgeNotes),
    knowledgeFolders: mergeArrayById(
      currentWorkspace.knowledgeFolders,
      incoming.knowledgeFolders
    ),
    repurposedItems: mergeArrayById(
      currentWorkspace.repurposedItems,
      incoming.repurposedItems
    ),
    productivityTemplates: mergeArrayById(
      currentWorkspace.productivityTemplates,
      incoming.productivityTemplates
    ),
    creatorNotifications: mergeArrayById(
      currentWorkspace.creatorNotifications,
      incoming.creatorNotifications
    ),
    assistantMessages: mergeArrayById(
      currentWorkspace.assistantMessages,
      incoming.assistantMessages
    ),
    settings: currentWorkspace.settings,
  };
}

// ---------------- Formula-Safe Tabular CSV Exports ----------------

export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildProjectsCsvExport(workspace: WorkspaceSnapshot): string {
  const headers = [
    'id',
    'title',
    'primaryPlatform',
    'contentFormat',
    'status',
    'workflowStage',
    'targetDate',
    'language',
    'completionPercent',
    'updatedAt',
  ];
  const rows = (workspace.projects || []).map((p) =>
    [
      p.id,
      p.title,
      p.primaryPlatform,
      p.contentFormat,
      p.status,
      p.workflowStage,
      p.targetDate,
      p.language,
      p.completionPercent,
      p.updatedAt,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildIdeasCsvExport(workspace: WorkspaceSnapshot): string {
  const headers = ['id', 'title', 'platform', 'contentFormat', 'topic', 'status', 'hook', 'createdAt'];
  const rows = (workspace.ideas || []).map((i) =>
    [i.id, i.title, i.platform, i.contentFormat, i.topic, i.status || '', i.hook, i.createdAt || '']
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function buildPlannerCsvExport(workspace: WorkspaceSnapshot): string {
  const headers = ['id', 'title', 'platform', 'plannedDate', 'plannedTime', 'status', 'projectId', 'notes'];
  const rows = (workspace.plannerItems || []).map((p) =>
    [
      p.id,
      p.title,
      p.platform,
      p.plannedDate,
      p.plannedTime,
      p.status,
      p.projectId || '',
      p.notes || '',
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

// ---------------- Storage Management & Asset Reference Protection ----------------

export interface StorageAssetUsageDetail {
  asset: ExtendedMediaAsset;
  sizeBytesKnown: number | null;
  storageLocation: 'appwrite-cloud' | 'local-indexeddb' | 'sample-metadata';
  referencedBy: Array<{
    module: 'Project' | 'Video Scene' | 'Design Studio' | 'Publish / Review';
    id: string;
    label: string;
  }>;
  isUnused: boolean;
  isLargeFile: boolean;
}

export interface StorageInventorySummary {
  totalFiles: number;
  cloudFilesCount: number;
  localFilesCount: number;
  sampleMetadataCount: number;
  knownTotalBytes: number;
  knownCloudBytes: number;
  knownLocalBytes: number;
  filesWithUnknownSize: number;
  unusedCount: number;
  largeFilesCount: number;
  byCategory: Record<string, { count: number; knownBytes: number }>;
  localStorageKeyBytes: number | null;
  assets: StorageAssetUsageDetail[];
}

export const LARGE_FILE_THRESHOLD_BYTES = 2 * 1024 * 1024; // 2 MB

export function analyzeWorkspaceStorageUsage(
  workspace: WorkspaceSnapshot,
  localStorageKey = 'creatorflow_workspace_v2'
): StorageInventorySummary {
  const assets = (workspace.mediaAssets || []) as ExtendedMediaAsset[];
  const byCategory: Record<string, { count: number; knownBytes: number }> = {};

  let cloudFilesCount = 0;
  let localFilesCount = 0;
  let sampleMetadataCount = 0;
  let knownTotalBytes = 0;
  let knownCloudBytes = 0;
  let knownLocalBytes = 0;
  let filesWithUnknownSize = 0;

  const details: StorageAssetUsageDetail[] = assets.map((asset) => {
    const referencedBy: StorageAssetUsageDetail['referencedBy'] = [];

    for (const proj of workspace.projects || []) {
      if (
        asset.assignedProjectId === proj.id ||
        proj.coverAssetId === asset.id ||
        (proj.publish?.selectedMediaAssetIds || []).includes(asset.id)
      ) {
        referencedBy.push({ module: 'Project', id: proj.id, label: proj.title });
      }
      for (const scene of proj.scenes || []) {
        if (
          scene.assignedAssetId === asset.id ||
          scene.associatedImageId === asset.id ||
          scene.associatedVideoId === asset.id ||
          (scene.mediaAssetIds || []).includes(asset.id)
        ) {
          referencedBy.push({
            module: 'Video Scene',
            id: scene.id,
            label: `${proj.title} · ${scene.title}`,
          });
        }
      }
    }

    for (const design of workspace.designs || []) {
      const usedInDesign = (design.elements || []).some(
        (el) => el.mediaAssetId === asset.id
      );
      if (usedInDesign) {
        referencedBy.push({ module: 'Design Studio', id: design.id, label: design.title });
      }
    }

    for (const rev of workspace.reviewItems || []) {
      if ((rev.mediaAssetIds || []).includes(asset.id)) {
        referencedBy.push({ module: 'Publish / Review', id: rev.id, label: rev.title });
      }
    }

    const storageLocation: StorageAssetUsageDetail['storageLocation'] = asset.storageFileId
      ? 'appwrite-cloud'
      : asset.localBlobKey
      ? 'local-indexeddb'
      : 'sample-metadata';

    const sizeBytesKnown =
      typeof asset.sizeBytes === 'number' && Number.isFinite(asset.sizeBytes) && asset.sizeBytes > 0
        ? asset.sizeBytes
        : null;

    if (storageLocation === 'appwrite-cloud') {
      cloudFilesCount += 1;
      if (sizeBytesKnown !== null) knownCloudBytes += sizeBytesKnown;
    } else if (storageLocation === 'local-indexeddb') {
      localFilesCount += 1;
      if (sizeBytesKnown !== null) knownLocalBytes += sizeBytesKnown;
    } else {
      sampleMetadataCount += 1;
    }

    if (sizeBytesKnown !== null) {
      knownTotalBytes += sizeBytesKnown;
    } else {
      filesWithUnknownSize += 1;
    }

    const cat = asset.category || 'other';
    if (!byCategory[cat]) byCategory[cat] = { count: 0, knownBytes: 0 };
    byCategory[cat].count += 1;
    if (sizeBytesKnown !== null) byCategory[cat].knownBytes += sizeBytesKnown;

    return {
      asset,
      sizeBytesKnown,
      storageLocation,
      referencedBy,
      isUnused: referencedBy.length === 0,
      isLargeFile: sizeBytesKnown !== null && sizeBytesKnown >= LARGE_FILE_THRESHOLD_BYTES,
    };
  });

  let localStorageKeyBytes: number | null = null;
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(localStorageKey);
      if (raw !== null) {
        localStorageKeyBytes = new Blob([raw]).size;
      } else {
        localStorageKeyBytes = 0;
      }
    } catch {
      localStorageKeyBytes = null;
    }
  }

  return {
    totalFiles: assets.length,
    cloudFilesCount,
    localFilesCount,
    sampleMetadataCount,
    knownTotalBytes,
    knownCloudBytes,
    knownLocalBytes,
    filesWithUnknownSize,
    unusedCount: details.filter((d) => d.isUnused).length,
    largeFilesCount: details.filter((d) => d.isLargeFile).length,
    byCategory,
    localStorageKeyBytes,
    assets: details,
  };
}

export function formatBytesHuman(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes)) return 'Size unknown';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// ---------------- Profile Avatar Validation ----------------

export const ALLOWED_AVATAR_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateAvatarImageFile(file: {
  name: string;
  size: number;
  type: string;
}): { ok: true } | { ok: false; error: string } {
  if (!file || !file.name) {
    return { ok: false, error: 'Please select an image file.' };
  }
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_AVATAR_MIME_TYPES.has(mime)) {
    return {
      ok: false,
      error: 'Profile images must be PNG, JPEG, or WebP (SVG and scripts are blocked for security).',
    };
  }
  if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
    return {
      ok: false,
      error: 'Profile image must be larger than 0 bytes and under 5 MB.',
    };
  }
  return { ok: true };
}

// ---------------- Browser Notification Permission Helper ----------------

export type BrowserNotificationState = 'unsupported' | 'default' | 'granted' | 'denied';

export function getBrowserNotificationState(): BrowserNotificationState {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  return window.Notification.permission as BrowserNotificationState;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationState> {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await window.Notification.requestPermission();
    return result as BrowserNotificationState;
  } catch {
    return 'denied';
  }
}

export function createBackupHistoryEntry(
  action: BackupHistoryEntry['action'],
  fileName: string,
  summary: string,
  recordCount: number
): BackupHistoryEntry {
  return {
    id: `bkp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    action,
    fileName,
    summary,
    recordCount,
  };
}
