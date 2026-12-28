import { describe, expect, it, vi } from 'vitest';
import {
  INITIAL_ASSISTANT_MESSAGES,
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';
import type { AppwriteAuthUser } from '../src/lib/appwriteClient';
import {
  changeAppwritePassword,
  completeEmailVerification,
  completePasswordRecovery,
  createTransientAccountJwt,
  disableOwnAppwriteAccount,
  isSessionExpiredError,
  listActiveSessions,
  listLinkedIdentities,
  requestEmailVerification,
  requestPasswordRecovery,
  signInWithEmail,
  signOutCurrentSession,
  signUpWithEmail,
  terminateAllSessions,
  terminateSessionById,
  updateAppwriteProfileName,
  type AccountClientLike,
} from '../src/services/appwriteAuthService';
import {
  createAppwriteDatabaseService,
  type ExtendedMediaAsset,
  type TablesDBLike,
} from '../src/services/appwriteDatabaseService';
import type { WorkspaceSnapshot } from '../src/services/workspaceSyncService';
import {
  AccountDeletionError,
  createServerAccountDeletionService,
} from '../server/account/accountDeletionService';
import {
  analyzeWorkspaceStorageUsage,
  applySyncConflictResolutions,
  buildGuestCloudMergePreview,
  buildIdeasCsvExport,
  buildPlannerCsvExport,
  buildProjectsCsvExport,
  buildWorkspaceBackupManifest,
  CREATORFLOW_APP_VERSION,
  detectSyncConflicts,
  formatBytesHuman,
  getBrowserNotificationState,
  maskIdentifier,
  normalizeUserSettings,
  resolveEffectiveTheme,
  restoreWorkspaceFromBackup,
  SUPPORTED_BACKUP_SCHEMA_VERSION,
  validateAvatarImageFile,
  validateWorkspaceBackupJson,
} from '../src/utils/settingsDataControlUtils';
import { CREATORFLOW_TABLES } from '../appwrite/schema';

function makeWorkspace(overrides: Partial<WorkspaceSnapshot> = {}): WorkspaceSnapshot {
  return {
    projects: structuredClone(INITIAL_SAMPLE_PROJECTS),
    activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
    ideas: structuredClone(INITIAL_SAMPLE_IDEAS),
    plannerItems: structuredClone(INITIAL_SAMPLE_PLANNER_ITEMS),
    mediaAssets: structuredClone(INITIAL_SAMPLE_MEDIA_ASSETS) as ExtendedMediaAsset[],
    assistantMessages: structuredClone(INITIAL_ASSISTANT_MESSAGES),
    settings: normalizeUserSettings(INITIAL_USER_SETTINGS),
    ...overrides,
  };
}

function createMockAuthUser(overrides: Partial<AppwriteAuthUser> = {}): AppwriteAuthUser {
  return {
    $id: 'user-owner-123',
    name: 'Nadia Studio',
    email: 'nadia@creatorflow.app',
    emailVerification: true,
    registration: '2026-01-15T08:00:00.000Z',
    status: true,
    ...overrides,
  };
}

function createMockAccountClient(
  overrides: Partial<AccountClientLike> = {}
): AccountClientLike {
  const baseUser = createMockAuthUser();
  return {
    get: vi.fn().mockResolvedValue(baseUser),
    create: vi.fn().mockResolvedValue(baseUser),
    createEmailPasswordSession: vi.fn().mockResolvedValue({ $id: 'sess-current' }),
    deleteSession: vi.fn().mockResolvedValue({}),
    createOAuth2Session: vi.fn(),
    updateName: vi.fn().mockImplementation(async ({ name }) => ({
      ...baseUser,
      name,
    })),
    updatePassword: vi.fn().mockResolvedValue(baseUser),
    createRecovery: vi.fn().mockResolvedValue({ $id: 'tok-1' }),
    updateRecovery: vi.fn().mockResolvedValue({ $id: 'tok-1' }),
    createEmailVerification: vi.fn().mockResolvedValue({ $id: 'ver-1' }),
    updateEmailVerification: vi.fn().mockResolvedValue({ $id: 'ver-1' }),
    listSessions: vi.fn().mockResolvedValue({
      total: 2,
      sessions: [
        {
          $id: 'sess-current',
          current: true,
          provider: 'email',
          osName: 'macOS',
          osVersion: '15.0',
          clientName: 'Chrome',
          clientType: 'browser',
          deviceName: 'desktop',
          countryName: 'United States',
          $createdAt: '2026-06-01T10:00:00.000Z',
          expire: '2026-07-01T10:00:00.000Z',
          // Simulate extra sensitive field that MUST be stripped
          providerAccessToken: 'secret-token-should-never-leak',
        } as never,
        {
          $id: 'sess-mobile',
          current: false,
          provider: 'oauth2',
          osName: 'iOS',
          clientName: 'Safari',
          clientType: 'browser',
          deviceName: 'smartphone',
          countryName: 'United Arab Emirates',
          $createdAt: '2026-06-02T11:00:00.000Z',
          expire: '2026-07-02T11:00:00.000Z',
        },
      ],
    }),
    deleteSessions: vi.fn().mockResolvedValue({}),
    listIdentities: vi.fn().mockResolvedValue({
      total: 1,
      identities: [
        {
          $id: 'ident-1',
          provider: 'google',
          providerEmail: 'nadia@creatorflow.app',
          $createdAt: '2026-05-01T00:00:00.000Z',
        },
      ],
    }),
    updateStatus: vi.fn().mockResolvedValue(baseUser),
    createJWT: vi.fn().mockResolvedValue({ jwt: 'eyJ.mock.jwt' }),
    ...overrides,
  };
}

describe('Phase 12: Account Management, Cloud Settings & Data Control', () => {
  describe('1. Settings Normalization, Theme, Privacy Masking & Avatar Validation', () => {
    it('normalizes legacy settings cleanly while preserving Arabic RTL and adding Phase 12 defaults', () => {
      const normalized = normalizeUserSettings({
        localization: {
          language: 'ar-SA',
          timezone: 'Asia/Riyadh',
          dateFormat: 'YYYY-MM-DD',
          startWeekOnMonday: false,
        },
      });
      expect(normalized.localization.language).toBe('ar-SA');
      expect(normalized.localization.timeFormat).toBe('24h');
      expect(normalized.appearance.theme).toBe('dark');
      expect(normalized.appearance.highContrastFocus).toBe(false);
      expect(normalized.appearance.largerText).toBe(false);
      expect(normalized.privacy?.includeProjectContextInAiByDefault).toBe(true);
      expect(normalized.privacy?.recordLocalAiUsageHistory).toBe(true);
      expect(normalized.privacy?.autoSyncWhenAuthenticated).toBe(false);
      expect(normalized.privacy?.maskIdentifiersInUi).toBe(false);
    });

    it('resolves dark, light, and system themes accurately', () => {
      expect(resolveEffectiveTheme('dark', false)).toBe('dark');
      expect(resolveEffectiveTheme('light', true)).toBe('light');
      expect(resolveEffectiveTheme('system', true)).toBe('dark');
      expect(resolveEffectiveTheme('system', false)).toBe('light');
      expect(resolveEffectiveTheme(undefined, false)).toBe('dark');
    });

    it('masks emails and account IDs only when maskIdentifiersInUi is enabled', () => {
      expect(maskIdentifier('nadia@creatorflow.app', false)).toBe('nadia@creatorflow.app');
      expect(maskIdentifier('nadia@creatorflow.app', true)).toBe('na•••@creatorflow.app');
      expect(maskIdentifier('user-owner-123', true)).toBe('use••••123');
      expect(maskIdentifier('short', true)).toBe('••••••');
    });

    it('validates avatar uploads strictly (allows PNG/JPEG/WebP <= 5MB, blocks SVG/scripts/oversized)', () => {
      expect(
        validateAvatarImageFile({ name: 'avatar.png', size: 120_000, type: 'image/png' })
      ).toEqual({ ok: true });
      expect(
        validateAvatarImageFile({ name: 'avatar.webp', size: 800_000, type: 'image/webp' })
      ).toEqual({ ok: true });

      const svgCheck = validateAvatarImageFile({
        name: 'avatar.svg',
        size: 1024,
        type: 'image/svg+xml',
      });
      expect(svgCheck.ok).toBe(false);

      const bigCheck = validateAvatarImageFile({
        name: 'huge.jpg',
        size: 8 * 1024 * 1024,
        type: 'image/jpeg',
      });
      expect(bigCheck.ok).toBe(false);
    });

    it('reports browser notification permission safely in non-browser test environments', () => {
      expect(['unsupported', 'default', 'granted', 'denied']).toContain(
        getBrowserNotificationState()
      );
    });
  });

  describe('2. Appwrite Auth Lifecycle, Recovery, Verification & Session Security', () => {
    it('supports sign-in, sign-up, profile name update, password change, and sign-out', async () => {
      const account = createMockAccountClient();

      const signedIn = await signInWithEmail('nadia@creatorflow.app', 'ValidPass123!', account);
      expect(signedIn.$id).toBe('user-owner-123');

      const signedUp = await signUpWithEmail(
        'new@creatorflow.app',
        'ValidPass123!',
        'New Creator',
        account
      );
      expect(signedUp.$id).toBe('user-owner-123');
      expect(account.create).toHaveBeenCalled();

      const renamed = await updateAppwriteProfileName('Nadia Creative Lab', account);
      expect(renamed.name).toBe('Nadia Creative Lab');

      await expect(
        changeAppwritePassword('short', 'CurrentPass123!', account)
      ).rejects.toThrow(/8 and 256/);
      await expect(
        changeAppwritePassword('SamePass123!', 'SamePass123!', account)
      ).rejects.toThrow(/different/);
      await changeAppwritePassword('NewStrongPass123!', 'CurrentPass123!', account);
      expect(account.updatePassword).toHaveBeenCalledWith({
        password: 'NewStrongPass123!',
        oldPassword: 'CurrentPass123!',
      });

      await signOutCurrentSession(account);
      expect(account.deleteSession).toHaveBeenCalledWith({ sessionId: 'current' });
    });

    it('supports password recovery and email verification request/completion flows', async () => {
      const account = createMockAccountClient();

      const rec = await requestPasswordRecovery(
        'nadia@creatorflow.app',
        account,
        'https://creatorflow.example.com'
      );
      expect(rec.redirectUrl).toBe('https://creatorflow.example.com?auth_action=recovery');
      expect(account.createRecovery).toHaveBeenCalled();

      await completePasswordRecovery('user-owner-123', 'sec-abc', 'NewPass1234!', account);
      expect(account.updateRecovery).toHaveBeenCalledWith({
        userId: 'user-owner-123',
        secret: 'sec-abc',
        password: 'NewPass1234!',
      });

      const ver = await requestEmailVerification(account, 'https://creatorflow.example.com');
      expect(ver.redirectUrl).toBe('https://creatorflow.example.com?auth_action=verify');

      await completeEmailVerification('user-owner-123', 'ver-secret', account);
      expect(account.updateEmailVerification).toHaveBeenCalledWith({
        userId: 'user-owner-123',
        secret: 'ver-secret',
      });
    });

    it('lists active sessions WITHOUT exposing tokens/secrets and terminates individual or all sessions', async () => {
      const account = createMockAccountClient();
      const sessions = await listActiveSessions(account);
      expect(sessions).toHaveLength(2);
      expect(sessions[0].current).toBe(true);
      expect(sessions[0].osName).toBe('macOS');
      // Verify sensitive providerAccessToken was stripped
      expect(JSON.stringify(sessions)).not.toContain('secret-token-should-never-leak');

      await terminateSessionById('sess-mobile', account);
      expect(account.deleteSession).toHaveBeenCalledWith({ sessionId: 'sess-mobile' });

      await terminateAllSessions(account);
      expect(account.deleteSessions).toHaveBeenCalled();

      const identities = await listLinkedIdentities(account);
      expect(identities).toHaveLength(1);
      expect(identities[0].provider).toBe('google');

      const jwt = await createTransientAccountJwt(account);
      expect(jwt).toBe('eyJ.mock.jwt');

      await disableOwnAppwriteAccount(account);
      expect(account.updateStatus).toHaveBeenCalled();

      expect(isSessionExpiredError({ code: 401 })).toBe(true);
      expect(isSessionExpiredError(new Error('User (role: guests) missing scopes'))).toBe(true);
      expect(isSessionExpiredError(new Error('Network timeout'))).toBe(false);
    });
  });

  describe('3. Live Appwrite Cloud Health Checks (Zero Fake Statuses)', () => {
    it('reports Guest Mode accurately when unauthenticated', async () => {
      const dbMock: TablesDBLike = {
        listRows: vi.fn(),
        getRow: vi.fn(),
        createRow: vi.fn(),
        updateRow: vi.fn(),
        deleteRow: vi.fn(),
      };
      const guestAccount = createMockAccountClient({
        get: vi.fn().mockRejectedValue({ code: 401, message: 'User (role: guests) missing scopes' }),
      });
      const service = createAppwriteDatabaseService({
        tablesDB: dbMock,
        account: guestAccount,
      });

      const report = await service.checkCloudHealth();
      expect(report.mode).toBe('guest');
      expect(report.auth.status).toBe('unauthenticated');
      expect(report.database.status).toBe('unauthenticated');
      expect(dbMock.listRows).not.toHaveBeenCalled();
    });

    it('reports Connected with measured latency when Auth, TablesDB, and Storage probes succeed', async () => {
      const dbMock: TablesDBLike = {
        listRows: vi.fn().mockResolvedValue({ total: 1, rows: [] }),
        getRow: vi.fn(),
        createRow: vi.fn(),
        updateRow: vi.fn(),
        deleteRow: vi.fn(),
      };
      const service = createAppwriteDatabaseService({
        tablesDB: dbMock,
        account: createMockAccountClient(),
      });

      const report = await service.checkCloudHealth({
        storageProbe: async () => ({
          ok: true,
          detail: 'Bucket creatorflow_media reachable.',
          latencyMs: 14,
        }),
      });
      expect(report.mode).toBe('authenticated');
      expect(report.auth.status).toBe('connected');
      expect(report.database.status).toBe('connected');
      expect(typeof report.database.latencyMs).toBe('number');
      expect(report.storage.status).toBe('connected');
    });

    it('reports Error honestly when database query fails', async () => {
      const dbMock: TablesDBLike = {
        listRows: vi.fn().mockRejectedValue(new Error('Appwrite 500 database unreachable')),
        getRow: vi.fn(),
        createRow: vi.fn(),
        updateRow: vi.fn(),
        deleteRow: vi.fn(),
      };
      const service = createAppwriteDatabaseService({
        tablesDB: dbMock,
        account: createMockAccountClient(),
      });

      const report = await service.checkCloudHealth();
      expect(report.mode).toBe('authenticated');
      expect(report.database.status).toBe('error');
      expect(report.database.detail).toContain('database unreachable');
    });
  });

  describe('4. Sync Conflict Detection, Guest-to-Cloud Merge Preview & Resolution', () => {
    it('detects project and idea conflicts and resolves them cleanly with keep-local, keep-cloud, and keep-both', () => {
      const local = makeWorkspace();
      const cloud = makeWorkspace();

      // Mutate project[0] on both sides to trigger a real conflict
      local.projects[0] = {
        ...local.projects[0],
        status: 'In Progress',
        description: 'Local edited description',
        updatedAt: '2026-06-15T12:00:00.000Z',
      };
      cloud.projects[0] = {
        ...cloud.projects[0],
        status: 'Published',
        description: 'Cloud edited description',
        updatedAt: '2026-06-15T10:00:00.000Z',
      };

      // Add a local-only idea and a cloud-only idea
      local.ideas.push({
        ...local.ideas[0],
        id: 'idea-local-only',
        title: 'Local Exclusive Idea',
      });
      cloud.ideas.push({
        ...cloud.ideas[0],
        id: 'idea-cloud-only',
        title: 'Cloud Exclusive Idea',
      });

      const conflicts = detectSyncConflicts(local, cloud);
      expect(conflicts.some((c) => c.entityType === 'project')).toBe(true);
      const projConflict = conflicts.find((c) => c.entityType === 'project')!;
      expect(projConflict.diffFields).toContain('Status');
      expect(projConflict.diffFields).toContain('Description');
      expect(projConflict.recommendedResolution).toBe('keep-local');

      const preview = buildGuestCloudMergePreview(local, cloud);
      expect(preview.newFromLocal).toBeGreaterThanOrEqual(1);
      expect(preview.newFromCloud).toBeGreaterThanOrEqual(1);
      expect(preview.conflicts.length).toBeGreaterThanOrEqual(1);

      // Test keep-local
      const keepLocalResult = applySyncConflictResolutions(local, cloud, cloud, {
        [projConflict.id]: 'keep-local',
      });
      expect(
        keepLocalResult.projects.find((p) => p.id === local.projects[0].id)?.description
      ).toBe('Local edited description');

      // Test keep-cloud
      const keepCloudResult = applySyncConflictResolutions(local, cloud, local, {
        [projConflict.id]: 'keep-cloud',
      });
      expect(
        keepCloudResult.projects.find((p) => p.id === local.projects[0].id)?.description
      ).toBe('Cloud edited description');

      // Test keep-both (creates a non-colliding copy instead of overwriting either version)
      const keepBothResult = applySyncConflictResolutions(local, cloud, cloud, {
        [projConflict.id]: 'keep-both',
      });
      expect(keepBothResult.projects.length).toBe(cloud.projects.length + 1);
      expect(
        keepBothResult.projects.some((p) => p.title.includes('(Local Copy)'))
      ).toBe(true);
    });
  });

  describe('5. Backup Export, Strict Validation, Restore Modes & Formula-Safe CSVs', () => {
    it('exports a versioned backup manifest with explicit excluded binary disclosure and validates cleanly', () => {
      const ws = makeWorkspace();
      const manifest = buildWorkspaceBackupManifest(ws, {
        sourceMode: 'authenticated',
        accountLabel: 'nadia@creatorflow.app',
      });

      expect(manifest.format).toBe('creatorflow-workspace-backup');
      expect(manifest.schemaVersion).toBe(SUPPORTED_BACKUP_SCHEMA_VERSION);
      expect(manifest.appVersion).toBe(CREATORFLOW_APP_VERSION);
      expect(
        manifest.includedCategories.find((c) => c.key === 'projects')?.count
      ).toBe(ws.projects.length);
      expect(manifest.excludedItems.length).toBeGreaterThan(0);

      const rawJson = JSON.stringify(manifest);
      const validation = validateWorkspaceBackupJson(rawJson);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
      expect(validation.categoryCounts.projects).toBe(ws.projects.length);
    });

    it('rejects invalid JSON, wrong format, incompatible schemaVersion, and strips prototype pollution keys', () => {
      expect(validateWorkspaceBackupJson('{not valid json').valid).toBe(false);
      expect(validateWorkspaceBackupJson(JSON.stringify({ format: 'other' })).valid).toBe(false);

      const badVersion = buildWorkspaceBackupManifest(makeWorkspace(), {
        sourceMode: 'guest',
        accountLabel: 'Guest Mode',
      });
      (badVersion as { schemaVersion: string }).schemaVersion = '99.0';
      expect(validateWorkspaceBackupJson(JSON.stringify(badVersion)).valid).toBe(false);

      // Inject __proto__ key inside JSON string and confirm stripping on restore
      const pollutedJson = JSON.stringify(
        buildWorkspaceBackupManifest(makeWorkspace(), {
          sourceMode: 'guest',
          accountLabel: 'Guest Mode',
        })
      ).replace('"projects":[', '"__proto__":{"polluted":true},"projects":[');

      const pollutedCheck = validateWorkspaceBackupJson(pollutedJson);
      expect(pollutedCheck.valid).toBe(true);
      const restored = restoreWorkspaceFromBackup(
        makeWorkspace(),
        pollutedCheck.parsedBackup!,
        'replace'
      );
      expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
      expect(restored.projects.length).toBeGreaterThan(0);
    });

    it('restores backups safely in both merge and replace modes without duplicating IDs', () => {
      const current = makeWorkspace();
      const incomingWs = makeWorkspace();
      incomingWs.projects.push({
        ...incomingWs.projects[0],
        id: 'proj-from-backup-999',
        title: 'Backup Exclusive Project',
      });
      const manifest = buildWorkspaceBackupManifest(incomingWs, {
        sourceMode: 'guest',
        accountLabel: 'Guest Mode',
      });

      const merged = restoreWorkspaceFromBackup(current, manifest, 'merge');
      expect(merged.projects.some((p) => p.id === 'proj-from-backup-999')).toBe(true);
      expect(merged.projects.length).toBe(current.projects.length + 1);

      const replaced = restoreWorkspaceFromBackup(current, manifest, 'replace');
      expect(replaced.projects.length).toBe(incomingWs.projects.length);
    });

    it('exports formula-safe CSV files for projects, ideas, and planner items', () => {
      const ws = makeWorkspace();
      ws.projects[0].title = '=CMD|" /C calc"!A0';
      ws.ideas[0].title = '+SUM(A1:A10)';
      ws.plannerItems[0].title = '@IMPORTXML("http://evil")';

      const projectsCsv = buildProjectsCsvExport(ws);
      const ideasCsv = buildIdeasCsvExport(ws);
      const plannerCsv = buildPlannerCsvExport(ws);

      expect(projectsCsv).toContain("'=CMD");
      expect(ideasCsv).toContain("'+SUM");
      expect(plannerCsv).toContain("'@IMPORTXML");
    });
  });

  describe('6. Storage Inventory Analysis & Reference Protection', () => {
    it('tracks real known bytes, unknown sizes, unused assets, large assets, and active references', () => {
      const ws = makeWorkspace();
      const referencedId = ws.mediaAssets[0].id;
      ws.projects[0].coverAssetId = referencedId;

      const unusedLargeAsset: ExtendedMediaAsset = {
        id: 'media-large-unused',
        name: 'Raw 4K Footage.mp4',
        category: 'video',
        formatLabel: 'MP4',
        durationOrDimensions: '3840x2160',
        sizeLabel: '18.0 MB',
        sizeBytes: 18 * 1024 * 1024,
        storageProvider: 'appwrite',
        storageFileId: 'file-appwrite-large',
        createdAt: '2026-06-10',
        previewTint: 'from-violet-600/30 to-cyan-500/20',
        tags: ['raw'],
        isSampleData: false,
      };
      const unknownSizeAsset: ExtendedMediaAsset = {
        id: 'media-unknown-size',
        name: 'External Link Note.txt',
        category: 'document',
        formatLabel: 'TXT',
        durationOrDimensions: '—',
        sizeLabel: 'Unknown',
        createdAt: '2026-06-11',
        previewTint: 'from-slate-600/30 to-slate-800/20',
        tags: [],
        isSampleData: false,
      };
      ws.mediaAssets = [ws.mediaAssets[0], unusedLargeAsset, unknownSizeAsset];

      const summary = analyzeWorkspaceStorageUsage(ws);
      expect(summary.totalFiles).toBe(3);
      expect(summary.filesWithUnknownSize).toBeGreaterThanOrEqual(1);
      expect(summary.largeFilesCount).toBeGreaterThanOrEqual(1);
      expect(
        summary.assets.some((d) => d.asset.id === 'media-large-unused' && d.isLargeFile && d.isUnused)
      ).toBe(true);
      const refDetail = summary.assets.find((d) => d.asset.id === referencedId);
      expect(refDetail?.isUnused).toBe(false);
      expect(refDetail?.referencedBy.length).toBeGreaterThan(0);
      expect(formatBytesHuman(18 * 1024 * 1024)).toBe('18.00 MB');
      expect(formatBytesHuman(null)).toBe('Size unknown');
    });
  });

  describe('7. Safe Account Deletion & Strict Cross-User Isolation', () => {
    it('deleteAllOwnedWorkspaceData deletes ONLY rows owned by the verified user across all 12 tables', async () => {
      const deletedCalls: Array<{ tableId: string; rowId: string }> = [];

      const rowsByTable: Record<string, Array<Record<string, unknown>>> = {
        [CREATORFLOW_TABLES.PROJECTS]: [
          { $id: 'proj-mine', user_id: 'user-owner-123' },
          { $id: 'proj-stranger', user_id: 'user-stranger-999' },
        ],
        [CREATORFLOW_TABLES.ANALYTICS_RECORDS]: [
          { $id: 'ana-mine', user_id: 'user-owner-123' },
          { $id: 'ana-stranger', user_id: 'user-stranger-999' },
        ],
        [CREATORFLOW_TABLES.MEDIA_ASSETS]: [
          { $id: 'media-mine', user_id: 'user-owner-123', storage_file_id: 'file-mine-1' },
          {
            $id: 'media-stranger',
            user_id: 'user-stranger-999',
            storage_file_id: 'file-stranger-1',
          },
        ],
      };

      const dbMock: TablesDBLike = {
        listRows: vi.fn().mockImplementation(async ({ tableId }) => ({
          rows: rowsByTable[tableId] || [],
        })),
        getRow: vi.fn(),
        createRow: vi.fn(),
        updateRow: vi.fn(),
        deleteRow: vi.fn().mockImplementation(async ({ tableId, rowId }) => {
          deletedCalls.push({ tableId, rowId });
          rowsByTable[tableId] = (rowsByTable[tableId] || []).filter((r) => r.$id !== rowId);
          return {};
        }),
      };

      const service = createAppwriteDatabaseService({
        tablesDB: dbMock,
        account: createMockAccountClient(),
      });

      const result = await service.deleteAllOwnedWorkspaceData();

      expect(result.warnings).toHaveLength(0);
      expect(result.deletedByTable[CREATORFLOW_TABLES.PROJECTS]).toBe(1);
      expect(result.deletedByTable[CREATORFLOW_TABLES.ANALYTICS_RECORDS]).toBe(1);
      expect(result.deletedByTable[CREATORFLOW_TABLES.MEDIA_ASSETS]).toBe(1);
      expect(result.ownedStorageFileIds).toEqual(['file-mine-1']);

      // Verify stranger rows were NEVER deleted
      expect(deletedCalls.some((c) => c.rowId.includes('stranger'))).toBe(false);
      expect(rowsByTable[CREATORFLOW_TABLES.PROJECTS]).toHaveLength(1);
      expect(rowsByTable[CREATORFLOW_TABLES.PROJECTS][0].$id).toBe('proj-stranger');
    });

    it('server account deletion service enforces APPWRITE_API_KEY, JWT verification, email match, and confirmation phrase', async () => {
      // 1. Unconfigured server reports capability accurately and rejects with 503
      const unconfigured = createServerAccountDeletionService({
        getEnv: () => ({
          endpoint: 'https://fra.cloud.appwrite.io/v1',
          projectId: 'proj-1',
          apiKey: '',
        }),
      });
      expect(unconfigured.getCapability().serverAccountDeletionConfigured).toBe(false);
      await expect(
        unconfigured.deleteVerifiedAccount({
          jwt: 'any',
          confirmEmail: 'nadia@creatorflow.app',
          confirmPhrase: 'DELETE MY ACCOUNT',
        })
      ).rejects.toMatchObject({ statusCode: 503, code: 'ACCOUNT_DELETION_NOT_CONFIGURED' });

      // 2. Configured server enforces JWT, phrase, and email match before deleting ONLY verified user
      const deleteAuthUser = vi.fn().mockResolvedValue(undefined);
      const configured = createServerAccountDeletionService({
        getEnv: () => ({
          endpoint: 'https://fra.cloud.appwrite.io/v1',
          projectId: 'proj-1',
          apiKey: 'secret_server_key_with_sufficient_length_1234',
        }),
        verifyJwtUser: vi.fn().mockResolvedValue({
          $id: 'user-verified-777',
          email: 'nadia@creatorflow.app',
        }),
        deleteAuthUser,
      });

      expect(configured.getCapability().serverAccountDeletionConfigured).toBe(true);

      await expect(
        configured.deleteVerifiedAccount({
          jwt: '',
          confirmEmail: 'nadia@creatorflow.app',
          confirmPhrase: 'DELETE MY ACCOUNT',
        })
      ).rejects.toBeInstanceOf(AccountDeletionError);

      await expect(
        configured.deleteVerifiedAccount({
          jwt: 'valid-jwt',
          confirmEmail: 'nadia@creatorflow.app',
          confirmPhrase: 'wrong phrase',
        })
      ).rejects.toMatchObject({ statusCode: 400, code: 'CONFIRMATION_REQUIRED' });

      await expect(
        configured.deleteVerifiedAccount({
          jwt: 'valid-jwt',
          confirmEmail: 'attacker@evil.com',
          confirmPhrase: 'DELETE MY ACCOUNT',
        })
      ).rejects.toMatchObject({ statusCode: 403, code: 'EMAIL_MISMATCH' });

      const deleted = await configured.deleteVerifiedAccount({
        jwt: 'valid-jwt',
        confirmEmail: 'NADIA@creatorflow.app',
        confirmPhrase: 'DELETE MY ACCOUNT',
      });
      expect(deleted.deletedUserId).toBe('user-verified-777');
      expect(deleteAuthUser).toHaveBeenCalledTimes(1);
      expect(deleteAuthUser).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-verified-777' })
      );
    });
  });
});
