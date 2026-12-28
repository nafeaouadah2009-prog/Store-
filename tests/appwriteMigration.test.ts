import { describe, expect, it, beforeEach } from 'vitest';
import { AppwriteException, ExecutionResourceType, ExecutionStatus, ExecutionTrigger, Permission, Role, type Models } from 'appwrite';
import {
  CREATORFLOW_SCHEMA,
  CREATORFLOW_TABLES,
  STORAGE_BUCKET_SPEC,
} from '../appwrite/schema';
import {
  getAppwriteConfigStatus,
  type AppwriteAuthUser,
} from '../src/lib/appwriteClient';
import {
  mapAppwriteAuthError,
  restoreAuthSession,
  signInWithEmail,
  signOutCurrentSession,
  signUpWithEmail,
  type AccountClientLike,
} from '../src/services/appwriteAuthService';
import {
  createAppwriteDatabaseService,
  getOwnerRowPermissions,
  type TablesDBLike,
} from '../src/services/appwriteDatabaseService';
import {
  createAppwriteStorageService,
  MAX_CLIENT_UPLOAD_BYTES,
  validateUploadFile,
  type StorageLike,
} from '../src/services/appwriteStorageService';
import {
  createAppwriteFunctionsService,
  type FunctionsLike,
} from '../src/services/appwriteFunctionsService';
import {
  createWorkspaceSyncService,
  GUEST_WORKSPACE_STORAGE_KEY,
  WorkspaceSyncError,
  type WorkspaceSnapshot,
} from '../src/services/workspaceSyncService';
import {
  INITIAL_ASSISTANT_MESSAGES,
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';

// ---------------------------------------------------------------------------
// In-Memory Appwrite Protocol Test Double (Simulates Appwrite row/file ACLs)
// ---------------------------------------------------------------------------
class InMemoryAppwriteBackend {
  users = new Map<string, { user: AppwriteAuthUser; password: string }>();
  activeUserId: string | null = null;
  tables = new Map<string, Models.DefaultRow[]>();
  files = new Map<string, { meta: Models.File; dataSize: number }>();
  seq = 1;
  failOnTableWriteCount: { tableId: string; remainingBeforeFail: number } | null = null;

  constructor() {
    for (const t of Object.values(CREATORFLOW_TABLES)) {
      this.tables.set(t, []);
    }
  }

  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}_${this.seq}`;
  }

  private currentUser(): AppwriteAuthUser | null {
    if (!this.activeUserId) return null;
    return this.users.get(this.activeUserId)?.user ?? null;
  }

  private hasPermission(permissions: string[], action: 'read' | 'update' | 'delete', userId: string | null): boolean {
    if (permissions.includes(`${action}("any")`)) return true;
    if (!userId) return false;
    return (
      permissions.includes(`${action}("users")`) ||
      permissions.includes(`${action}("user:${userId}")`)
    );
  }

  account(): AccountClientLike {
    return {
      get: async () => {
        const u = this.currentUser();
        if (!u) {
          throw new AppwriteException('User (role: guests) missing scope (account)', 401, 'general_unauthorized_scope');
        }
        return u;
      },
      create: async ({ userId, email, password, name }) => {
        if (password.length < 8) {
          throw new AppwriteException('Password must be at least 8 characters.', 400, 'general_argument_invalid');
        }
        for (const entry of this.users.values()) {
          if (entry.user.email.toLowerCase() === email.toLowerCase()) {
            throw new AppwriteException('A user with the same email already exists.', 409, 'user_already_exists');
          }
        }
        const id = userId === 'unique()' ? this.nextId('usr') : userId;
        const user: AppwriteAuthUser = {
          $id: id,
          email,
          name: name || email.split('@')[0],
          emailVerification: false,
          registration: new Date().toISOString(),
          status: true,
        };
        this.users.set(id, { user, password });
        return user;
      },
      createEmailPasswordSession: async ({ email, password }) => {
        for (const entry of this.users.values()) {
          if (entry.user.email.toLowerCase() === email.toLowerCase() && entry.password === password) {
            this.activeUserId = entry.user.$id;
            return { $id: this.nextId('sess'), userId: entry.user.$id };
          }
        }
        throw new AppwriteException('Invalid credentials.', 401, 'user_invalid_credentials');
      },
      deleteSession: async () => {
        this.activeUserId = null;
        return {};
      },
      createOAuth2Session: () => {},
    };
  }

  tablesDB(): TablesDBLike {
    return {
      listRows: async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        queries = [],
      }: {
        databaseId: string;
        tableId: string;
        queries?: string[];
      }) => {
        const uid = this.activeUserId;
        const all = this.tables.get(tableId) || [];
        let filtered = all.filter((row) => this.hasPermission(row.$permissions, 'read', uid));

        for (const q of queries) {
          // Support Appwrite SDK serialized Query JSON strings like {"method":"equal","attribute":"user_id","values":["..."]}
          try {
            const parsed = JSON.parse(q) as {
              method?: string;
              attribute?: string;
              values?: unknown[];
            };
            if (parsed.method === 'equal' && parsed.attribute && Array.isArray(parsed.values)) {
              const attr = parsed.attribute;
              const vals = parsed.values;
              filtered = filtered.filter((r) => vals.includes((r as Record<string, unknown>)[attr]));
            }
          } catch {
            // Fallback string check
          }
        }

        return {
          total: filtered.length,
          rows: filtered as unknown as Row[],
        };
      },
      createRow: async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        rowId,
        data,
        permissions = [],
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
        data: Record<string, unknown>;
        permissions?: string[];
      }) => {
        if (
          this.failOnTableWriteCount &&
          this.failOnTableWriteCount.tableId === tableId
        ) {
          if (this.failOnTableWriteCount.remainingBeforeFail <= 0) {
            throw new Error(`Simulated network disconnect writing to ${tableId}`);
          }
          this.failOnTableWriteCount.remainingBeforeFail -= 1;
        }

        const list = this.tables.get(tableId) || [];
        const resolvedId = rowId === 'unique()' ? this.nextId(tableId.slice(0, 4)) : rowId;

        // Enforce unique (user_id, client_legacy_id) if client_legacy_id is present
        if (data.client_legacy_id) {
          const dup = list.find(
            (r) => r.user_id === data.user_id && r.client_legacy_id === data.client_legacy_id
          );
          if (dup) {
            throw new AppwriteException('Duplicate unique index (user_id, client_legacy_id)', 409, 'document_already_exists');
          }
        }

        const now = new Date().toISOString();
        const row = {
          $id: resolvedId,
          $sequence: String(list.length + 1),
          $tableId: tableId,
          $databaseId: 'creatorflow_db',
          $createdAt: now,
          $updatedAt: now,
          $permissions: permissions,
          ...data,
        } as unknown as Models.DefaultRow;
        list.push(row);
        this.tables.set(tableId, list);
        return row as unknown as Row;
      },
      getRow: async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        rowId,
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
      }) => {
        const uid = this.activeUserId;
        const list = this.tables.get(tableId) || [];
        const row = list.find((r) => r.$id === rowId);
        if (!row) {
          throw new AppwriteException('Row not found', 404, 'row_not_found');
        }
        if (!this.hasPermission(row.$permissions, 'read', uid)) {
          throw new AppwriteException('Unauthorized read', 401, 'user_unauthorized');
        }
        return row as unknown as Row;
      },
      updateRow: async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        rowId,
        data = {},
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
        data?: Record<string, unknown>;
      }) => {
        const uid = this.activeUserId;
        const list = this.tables.get(tableId) || [];
        const idx = list.findIndex((r) => r.$id === rowId);
        if (idx === -1) throw new AppwriteException('Row not found', 404);
        const existing = list[idx];
        if (!this.hasPermission(existing.$permissions, 'update', uid)) {
          throw new AppwriteException('Unauthorized update', 401);
        }
        const updated = {
          ...existing,
          ...data,
          $updatedAt: new Date().toISOString(),
        };
        list[idx] = updated;
        return updated as unknown as Row;
      },
      deleteRow: async ({
        tableId,
        rowId,
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
      }) => {
        const uid = this.activeUserId;
        const list = this.tables.get(tableId) || [];
        const idx = list.findIndex((r) => r.$id === rowId);
        if (idx === -1) throw new AppwriteException('Row not found', 404);
        if (!this.hasPermission(list[idx].$permissions, 'delete', uid)) {
          throw new AppwriteException('Unauthorized delete', 401);
        }
        list.splice(idx, 1);
        return {};
      },
    };
  }

  storage(): StorageLike {
    return {
      createFile: async ({ bucketId, fileId, file, permissions = [] }) => {
        if (!this.activeUserId) {
          throw new AppwriteException('Unauthorized file upload', 401);
        }
        const id = fileId === 'unique()' ? this.nextId('file') : fileId;
        const now = new Date().toISOString();
        const meta: Models.File = {
          $id: id,
          bucketId,
          $createdAt: now,
          $updatedAt: now,
          $permissions: permissions,
          name: file.name,
          signature: 'sig-test',
          mimeType: file.type || 'application/octet-stream',
          sizeOriginal: file.size,
          chunksTotal: 1,
          chunksUploaded: 1,
          encryption: true,
          compression: 'none',
          folder: '',
          key: id,
          sizeActual: file.size,
        };
        this.files.set(id, { meta, dataSize: file.size });
        return meta;
      },
      getFile: async ({ fileId }) => {
        const entry = this.files.get(fileId);
        if (!entry) throw new AppwriteException('File not found', 404);
        if (!this.hasPermission(entry.meta.$permissions, 'read', this.activeUserId)) {
          throw new AppwriteException('Unauthorized file access', 401);
        }
        return entry.meta;
      },
      deleteFile: async ({ fileId }) => {
        const entry = this.files.get(fileId);
        if (!entry) throw new AppwriteException('File not found', 404);
        if (!this.hasPermission(entry.meta.$permissions, 'delete', this.activeUserId)) {
          throw new AppwriteException('Unauthorized file delete', 401);
        }
        this.files.delete(fileId);
        return {};
      },
      getFileView: ({ bucketId, fileId }) =>
        `https://cloud.appwrite.io/v1/storage/buckets/${bucketId}/files/${fileId}/view`,
      getFileDownload: ({ bucketId, fileId }) =>
        `https://cloud.appwrite.io/v1/storage/buckets/${bucketId}/files/${fileId}/download`,
      getFilePreview: ({ bucketId, fileId, width = 640, height = 360 }) =>
        `https://cloud.appwrite.io/v1/storage/buckets/${bucketId}/files/${fileId}/preview?width=${width}&height=${height}`,
    };
  }
}

describe('CreatorFlow Appwrite Cloud Migration Verification', () => {
  let backend: InMemoryAppwriteBackend;

  beforeEach(() => {
    backend = new InMemoryAppwriteBackend();
  });

  it('defines all 13 tables with rowSecurity enabled and valid Appwrite column specs', () => {
    expect(CREATORFLOW_SCHEMA).toHaveLength(13);
    for (const table of CREATORFLOW_SCHEMA) {
      expect(table.rowSecurity).toBe(true);
      for (const col of table.columns) {
        // Appwrite forbids specifying default/xdefault on required columns
        if (col.required) {
          expect(col.xdefault).toBeUndefined();
        }
      }
    }

    expect(STORAGE_BUCKET_SPEC.fileSecurity).toBe(true);
    expect(STORAGE_BUCKET_SPEC.allowedFileExtensions).not.toContain('svg');
    expect(STORAGE_BUCKET_SPEC.allowedMimeTypes).not.toContain('image/svg+xml');
  });

  it('verifies official Appwrite Cloud configuration and handles missing overrides safely without exposing secrets', () => {
    const activeStatus = getAppwriteConfigStatus();
    expect(activeStatus.isConfigured).toBe(true);
    expect(activeStatus.endpoint).toBe('https://fra.cloud.appwrite.io/v1');
    expect(activeStatus.projectId).toBe('6afc688a003b464d1a91');
    expect(activeStatus.databaseId).toBe('creatorflow_db');
    expect(activeStatus.bucketId).toBe('creatorflow_media');

    const unconfiguredStatus = getAppwriteConfigStatus({
      endpoint: '',
      projectId: '',
    });
    expect(unconfiguredStatus.isConfigured).toBe(false);
    expect(unconfiguredStatus.missingVars).toContain('VITE_APPWRITE_ENDPOINT');
    expect(unconfiguredStatus.missingVars).toContain('VITE_APPWRITE_PROJECT_ID');
    expect(unconfiguredStatus.diagnosticMessage).toContain('creatorflow_workspace_v2');
  });

  it('enforces Appwrite Account signup, signin, session restore, signout, and error mapping', async () => {
    const account = backend.account();

    // Unauthenticated session restore returns null gracefully
    expect(await restoreAuthSession(account)).toBeNull();

    // Reject < 8 char passwords before network call
    await expect(
      signUpWithEmail('creator@example.com', '123456', 'Creator', account)
    ).rejects.toThrow(/8 and 256/);

    // Successful registration creates user and establishes session
    const user = await signUpWithEmail(
      'creator@example.com',
      'StrongPass!2026',
      'Creator',
      account
    );
    expect(user.email).toBe('creator@example.com');
    expect((await restoreAuthSession(account))?.$id).toBe(user.$id);

    // Duplicate registration returns readable 409 message
    await signOutCurrentSession(account);
    expect(await restoreAuthSession(account)).toBeNull();

    await expect(
      signUpWithEmail('creator@example.com', 'StrongPass!2026', 'Creator', account)
    ).rejects.toThrow(/already exists/i);

    // Wrong password yields readable error
    await expect(
      signInWithEmail('creator@example.com', 'WrongPassword!1', account)
    ).rejects.toThrow(/Invalid email or password/i);

    // Valid login restores session
    const signedIn = await signInWithEmail('creator@example.com', 'StrongPass!2026', account);
    expect(signedIn.$id).toBe(user.$id);

    // Explicit Appwrite error mapping
    expect(mapAppwriteAuthError(new AppwriteException('Rate limit', 429))).toMatch(/Too many/i);
  });

  it('enforces CRUD across all 10 TablesDB entities and blocks cross-user access & user_id reassignment', async () => {
    const account = backend.account();
    const tablesDB = backend.tablesDB();
    const dbService = createAppwriteDatabaseService({ tablesDB, account });

    const userA = await signUpWithEmail('usera@example.com', 'PasswordA123!', 'User A', account);
    const createdProj = await dbService.createProjectRow(INITIAL_SAMPLE_PROJECTS[0], 'legacy-p1');

    // Verify row-level permissions grant access strictly to owner userId
    const rawRow = await tablesDB.getRow({
      databaseId: 'creatorflow_db',
      tableId: CREATORFLOW_TABLES.PROJECTS,
      rowId: createdProj.$id,
    });
    expect(rawRow.$permissions).toEqual(getOwnerRowPermissions(userA.$id));
    expect(rawRow.$permissions).not.toContain(Permission.read(Role.any()));

    // Create entities across remaining 9 tables
    await dbService.upsertUserSettings(INITIAL_USER_SETTINGS, { lastActiveProjectId: createdProj.$id });
    await dbService.upsertProjectScript(createdProj.$id, INITIAL_SAMPLE_PROJECTS[0].script);
    await dbService.createScriptVersion(createdProj.$id, {
      label: 'v1',
      savedAt: '2026-10-24',
      hook: 'H',
      intro: 'I',
      mainBody: 'B',
      outro: 'O',
    });
    const media = await dbService.createMediaAsset({
      name: 'hero.png',
      category: 'image',
      formatLabel: 'PNG',
      sizeLabel: '240 KB',
      durationOrDimensions: '1920x1080',
      createdAt: '2026-10-24',
      assignedProjectId: createdProj.$id,
      previewTint: 'from-cyan-600/30 to-blue-900/40',
      isSampleData: false,
    });
    await dbService.upsertVideoScene(createdProj.$id, {
      order: 1,
      title: 'Intro',
      narration: 'N',
      visualDescription: 'V',
      durationSec: 15,
      notes: '',
      captionText: 'C',
      assignedAssetId: media.id,
    });
    await dbService.upsertIdea(INITIAL_SAMPLE_IDEAS[0]);
    await dbService.upsertPlannerItem({
      ...INITIAL_SAMPLE_PLANNER_ITEMS[0],
      projectId: createdProj.$id,
    });
    await dbService.createAssistantMessage({
      role: 'user',
      content: 'Write a hook',
      timestamp: 'Now',
      projectId: createdProj.$id,
    });
    const renderJob = await dbService.createRenderJob({
      projectId: createdProj.$id,
      durationSec: 45,
      specSnapshot: { resolution: '1080p Full HD' },
    });
    expect(renderJob.status).toBe('queued');

    // Attempted user_id reassignment must throw security violation
    await expect(
      dbService.updateProjectRow(createdProj.$id, {
        title: 'Tampered',
        user_id: 'attacker_uid',
      })
    ).rejects.toThrow(/user_id reassignment is forbidden/i);

    // Switch to User B: cross-user list returns 0, mutate/link fails
    await signOutCurrentSession(account);
    await signUpWithEmail('userb@example.com', 'PasswordB123!', 'User B', account);

    expect(await dbService.listProjectRows()).toHaveLength(0);
    await expect(dbService.deleteProjectRow(createdProj.$id)).rejects.toThrow();
    await expect(
      dbService.upsertVideoScene(createdProj.$id, {
        order: 1,
        title: 'Injected Scene',
        narration: '',
        visualDescription: '',
        durationSec: 10,
        notes: '',
        captionText: '',
      })
    ).rejects.toThrow();
  });

  it('validates Storage uploads (XSS SVG rejection, 25MB limit) and enforces private owner-only file ACLs', async () => {
    const account = backend.account();
    const tablesDB = backend.tablesDB();
    const storage = backend.storage();
    const storageService = createAppwriteStorageService({ storage, tablesDB, account });

    const userA = await signUpWithEmail('mediaa@example.com', 'PasswordA123!', 'Media A', account);

    // Reject SVG to prevent stored XSS
    const svgFile = new File(['<svg onload="alert(1)"/>'], 'vector.svg', {
      type: 'image/svg+xml',
    });
    expect(() => validateUploadFile(svgFile)).toThrow(/SVG/i);

    // Reject oversized file (> 25 MB client cap)
    expect(() =>
      validateUploadFile({
        name: 'huge.mp4',
        size: MAX_CLIENT_UPLOAD_BYTES + 1,
        type: 'video/mp4',
      })
    ).toThrow(/25 MB/i);

    // Valid PNG upload succeeds with private owner permissions
    const pngFile = new File([new Uint8Array([137, 80, 78, 71])], 'cover.png', {
      type: 'image/png',
    });
    const uploadedAsset = await storageService.uploadAssetFile({
      file: pngFile,
      assetPurpose: 'media',
    });
    expect(uploadedAsset.storageFileId).toBeTruthy();

    const fileMeta = await storage.getFile({
      bucketId: 'creatorflow_media',
      fileId: uploadedAsset.storageFileId!,
    });
    expect(fileMeta.$permissions).toEqual([
      Permission.read(Role.user(userA.$id)),
      Permission.update(Role.user(userA.$id)),
      Permission.delete(Role.user(userA.$id)),
    ]);

    // Owner gets download URL cleanly
    const downloadUrl = await storageService.getOwnedFileDownloadUrl(uploadedAsset.storageFileId!);
    expect(downloadUrl).toContain(uploadedAsset.storageFileId!);

    // Another user cannot view, download, or delete User A's private file
    await signOutCurrentSession(account);
    await signUpWithEmail('mediab@example.com', 'PasswordB123!', 'Media B', account);

    await expect(
      storageService.getOwnedFileDownloadUrl(uploadedAsset.storageFileId!)
    ).rejects.toThrow();
    await expect(
      storageService.deleteOwnedAssetAndFile(uploadedAsset)
    ).rejects.toThrow();
  });

  it('executes Appwrite Functions render worker only when authenticated & configured', async () => {
    const account = backend.account();
    const mockFn: FunctionsLike = {
      createExecution: async ({ functionId, body }) => ({
        $id: 'exec_1',
        $createdAt: '',
        $updatedAt: '',
        $permissions: [],
        functionId,
        trigger: ExecutionTrigger.Http,
        status: ExecutionStatus.Completed,
        requestMethod: 'POST',
        requestPath: '/',
        requestHeaders: [],
        responseStatusCode: 200,
        responseBody: JSON.stringify({
          ok: true,
          mp4Encoded: false,
          manifestFileId: 'file_manifest_1',
          echo: JSON.parse(body || '{}'),
        }),
        responseHeaders: [],
        logs: '',
        errors: '',
        duration: 0.2,
        deploymentId: 'dep_1',
        scheduledAt: '',
        resourceId: functionId,
        resourceType: ExecutionResourceType.Functions,
      }),
      getExecution: async () => {
        throw new Error('Not needed');
      },
    };

    const fnService = createAppwriteFunctionsService({
      functions: mockFn,
      account,
      renderFunctionId: 'render-job-worker',
    });

    // Unauthenticated call must fail
    await expect(
      fnService.executeRenderWorker({
        projectId: 'proj_1',
        action: 'prepare-manifest',
        resolution: '1080p Full HD',
        durationSec: 60,
        specSnapshot: {},
      })
    ).rejects.toThrow(/Authentication required/i);

    await signUpWithEmail('fnuser@example.com', 'PasswordFn123!', 'Fn User', account);
    const result = await fnService.executeRenderWorker({
      projectId: 'proj_1',
      action: 'prepare-manifest',
      resolution: '1080p Full HD',
      durationSec: 60,
      specSnapshot: { scenes: [] },
    });
    expect(result.ok).toBe(true);
    expect(result.manifestFileId).toBe('file_manifest_1');
  });

  it('preserves Guest Mode (creatorflow_workspace_v2) and syncs idempotently across network disconnects without duplicates', async () => {
    const account = backend.account();
    const tablesDB = backend.tablesDB();
    const dbService = createAppwriteDatabaseService({ tablesDB, account });
    const syncService = createWorkspaceSyncService(dbService);

    // Simulate localStorage with creatorflow_workspace_v2 in Node/Vitest environment
    const memStorage = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => memStorage.get(k) ?? null,
        setItem: (k: string, v: string) => {
          memStorage.set(k, v);
        },
        removeItem: (k: string) => {
          memStorage.delete(k);
        },
      },
    };

    const guestSnapshot: WorkspaceSnapshot = {
      projects: INITIAL_SAMPLE_PROJECTS,
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: INITIAL_SAMPLE_IDEAS,
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
      assistantMessages: INITIAL_ASSISTANT_MESSAGES,
      settings: INITIAL_USER_SETTINGS,
    };

    const originalRaw = JSON.stringify(guestSnapshot);
    memStorage.set(GUEST_WORKSPACE_STORAGE_KEY, originalRaw);

    const user = await signUpWithEmail(
      'syncuser@example.com',
      'StrongSyncPass!1',
      'Sync User',
      account
    );

    // Simulate network failure partway through syncing projects (after 1st project succeeds)
    backend.failOnTableWriteCount = {
      tableId: CREATORFLOW_TABLES.PROJECTS,
      remainingBeforeFail: 1,
    };

    await expect(
      syncService.syncGuestWorkspaceToCloud(user, guestSnapshot)
    ).rejects.toThrow(WorkspaceSyncError);

    // Critical check: creatorflow_workspace_v2 must NEVER be modified or deleted on failure
    expect(memStorage.get(GUEST_WORKSPACE_STORAGE_KEY)).toBe(originalRaw);

    // Network recovers -> Retry full sync
    backend.failOnTableWriteCount = null;
    const report = await syncService.syncGuestWorkspaceToCloud(user, guestSnapshot);

    expect(report.projectsSynced).toBe(INITIAL_SAMPLE_PROJECTS.length);
    expect(report.ideasSynced).toBe(INITIAL_SAMPLE_IDEAS.length);
    expect(report.plannerItemsSynced).toBe(INITIAL_SAMPLE_PLANNER_ITEMS.length);
    expect(report.assetsSynced).toBe(INITIAL_SAMPLE_MEDIA_ASSETS.length);
    expect(report.messagesSynced).toBe(INITIAL_ASSISTANT_MESSAGES.length);
    expect(report.settingsSynced).toBe(true);
    expect(report.localStoragePreserved).toBe(true);

    // Verify ZERO duplicate rows in TablesDB even after mid-sync disconnect + retry
    expect(await dbService.listProjectRows()).toHaveLength(INITIAL_SAMPLE_PROJECTS.length);

    // Run sync a third time: still zero duplicates
    await syncService.syncGuestWorkspaceToCloud(user, guestSnapshot);
    expect(await dbService.listProjectRows()).toHaveLength(INITIAL_SAMPLE_PROJECTS.length);
    expect(await dbService.listIdeas()).toHaveLength(INITIAL_SAMPLE_IDEAS.length);
    expect(await dbService.listPlannerItems()).toHaveLength(INITIAL_SAMPLE_PLANNER_ITEMS.length);
    expect(await dbService.listMediaAssets()).toHaveLength(INITIAL_SAMPLE_MEDIA_ASSETS.length);
    expect(await dbService.listAssistantMessages()).toHaveLength(INITIAL_ASSISTANT_MESSAGES.length);

    // Verify creatorflow_workspace_v2 is still untouched after multiple syncs & signout
    await signOutCurrentSession(account);
    expect(memStorage.get(GUEST_WORKSPACE_STORAGE_KEY)).toBe(originalRaw);

    // Re-sign-in and hydrate full workspace from cloud
    await signInWithEmail('syncuser@example.com', 'StrongSyncPass!1', account);
    const hydrated = await syncService.loadCloudWorkspaceForUser(user);
    expect(hydrated).not.toBeNull();
    expect(hydrated!.projects).toHaveLength(INITIAL_SAMPLE_PROJECTS.length);
    expect(hydrated!.projects[0].scenes.length).toBeGreaterThan(0);

    // Regression test 1: Re-syncing AFTER loading cloud workspace (where IDs are cloud $ids)
    // MUST NOT duplicate any records in Appwrite TablesDB
    const syncAfterLoadReport = await syncService.syncGuestWorkspaceToCloud(user, hydrated!);
    expect(syncAfterLoadReport.projectsSynced).toBe(INITIAL_SAMPLE_PROJECTS.length);
    expect(await dbService.listProjectRows()).toHaveLength(INITIAL_SAMPLE_PROJECTS.length);
    expect(await dbService.listProjectScripts()).toHaveLength(INITIAL_SAMPLE_PROJECTS.length);
    expect(await dbService.listIdeas()).toHaveLength(INITIAL_SAMPLE_IDEAS.length);
    expect(await dbService.listPlannerItems()).toHaveLength(INITIAL_SAMPLE_PLANNER_ITEMS.length);
    expect(await dbService.listMediaAssets()).toHaveLength(INITIAL_SAMPLE_MEDIA_ASSETS.length);
    expect(await dbService.listAssistantMessages()).toHaveLength(INITIAL_ASSISTANT_MESSAGES.length);

    // Repeat Load -> Sync a second time to verify strict idempotency
    const hydrated2 = await syncService.loadCloudWorkspaceForUser(user);
    await syncService.syncGuestWorkspaceToCloud(user, hydrated2!);
    expect(await dbService.listProjectRows()).toHaveLength(INITIAL_SAMPLE_PROJECTS.length);
    expect(await dbService.listIdeas()).toHaveLength(INITIAL_SAMPLE_IDEAS.length);
    expect(await dbService.listPlannerItems()).toHaveLength(INITIAL_SAMPLE_PLANNER_ITEMS.length);
    expect(await dbService.listMediaAssets()).toHaveLength(INITIAL_SAMPLE_MEDIA_ASSETS.length);
    expect(await dbService.listVideoScenes()).toHaveLength(
      INITIAL_SAMPLE_PROJECTS.reduce((sum, p) => sum + p.scenes.length, 0)
    );
    expect(await dbService.listScriptVersions()).toHaveLength(
      INITIAL_SAMPLE_PROJECTS.reduce((sum, p) => sum + p.script.versions.length, 0)
    );
  });

  it('merges Cloud Workspace non-destructively so unsynced Guest Mode records are never overwritten or duplicated', async () => {
    const account = backend.account();
    const tablesDB = backend.tablesDB();
    const dbService = createAppwriteDatabaseService({ tablesDB, account });
    const syncService = createWorkspaceSyncService(dbService);

    const memStorage = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => memStorage.get(k) ?? null,
        setItem: (k: string, v: string) => {
          memStorage.set(k, v);
        },
        removeItem: (k: string) => {
          memStorage.delete(k);
        },
      },
    };

    const user = await signUpWithEmail(
      'mergeuser@example.com',
      'StrongMergePass!1',
      'Merge User',
      account
    );

    // Initial cloud state synced from base workspace
    const baseSnapshot: WorkspaceSnapshot = {
      projects: INITIAL_SAMPLE_PROJECTS,
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: INITIAL_SAMPLE_IDEAS,
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
      assistantMessages: INITIAL_ASSISTANT_MESSAGES,
      settings: INITIAL_USER_SETTINGS,
    };
    await syncService.syncGuestWorkspaceToCloud(user, baseSnapshot);

    // User creates unsynced local Guest Mode items BEFORE clicking "Load Cloud Workspace"
    const unsyncedGuestProject = {
      ...INITIAL_SAMPLE_PROJECTS[0],
      id: 'proj-guest-unsynced-1',
      title: 'Unsynced Offline Guest Project',
      isSampleData: false,
    };
    const unsyncedGuestIdea = {
      ...INITIAL_SAMPLE_IDEAS[0],
      id: 'idea-guest-unsynced-1',
      title: 'Unsynced Offline Guest Idea',
      isSampleData: false,
    };
    const unsyncedGuestPlan = {
      ...INITIAL_SAMPLE_PLANNER_ITEMS[0],
      id: 'plan-guest-unsynced-1',
      projectId: INITIAL_SAMPLE_PROJECTS[0].id, // references legacy ID of a synced project
      title: 'Unsynced Offline Guest Plan',
      isSampleData: false,
    };
    const unsyncedGuestMedia = {
      ...INITIAL_SAMPLE_MEDIA_ASSETS[0],
      id: 'media-guest-unsynced-1',
      assignedProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      name: 'unsynced-guest-thumb.png',
      isSampleData: false,
    };

    const localWithUnsyncedGuest: WorkspaceSnapshot = {
      ...baseSnapshot,
      activeProjectId: unsyncedGuestProject.id,
      projects: [unsyncedGuestProject, ...baseSnapshot.projects],
      ideas: [unsyncedGuestIdea, ...baseSnapshot.ideas],
      plannerItems: [unsyncedGuestPlan, ...baseSnapshot.plannerItems],
      mediaAssets: [unsyncedGuestMedia, ...baseSnapshot.mediaAssets],
    };

    // Load Cloud Workspace non-destructively
    const mergeResult = await syncService.loadAndMergeCloudWorkspaceForUser(
      user,
      localWithUnsyncedGuest
    );
    expect(mergeResult).not.toBeNull();
    expect(mergeResult!.cloudProjectCount).toBe(INITIAL_SAMPLE_PROJECTS.length);
    expect(mergeResult!.preservedGuestProjects).toBe(1);

    // Every unsynced guest item must be preserved alongside synced cloud items with ZERO duplicates
    expect(mergeResult!.merged.projects).toHaveLength(INITIAL_SAMPLE_PROJECTS.length + 1);
    expect(
      mergeResult!.merged.projects.some((p) => p.title === 'Unsynced Offline Guest Project')
    ).toBe(true);
    expect(mergeResult!.merged.ideas).toHaveLength(INITIAL_SAMPLE_IDEAS.length + 1);
    expect(
      mergeResult!.merged.ideas.some((i) => i.title === 'Unsynced Offline Guest Idea')
    ).toBe(true);
    expect(mergeResult!.merged.plannerItems).toHaveLength(
      INITIAL_SAMPLE_PLANNER_ITEMS.length + 1
    );
    expect(mergeResult!.merged.mediaAssets).toHaveLength(
      INITIAL_SAMPLE_MEDIA_ASSETS.length + 1
    );
    // Active project stays on the user's unsynced guest project seamlessly
    expect(mergeResult!.merged.activeProjectId).toBe(unsyncedGuestProject.id);

    // Preserved local planner item should have its projectId remapped to the cloud $id of proj-sample-1
    const preservedPlan = mergeResult!.merged.plannerItems.find(
      (p) => p.id === 'plan-guest-unsynced-1'
    );
    expect(preservedPlan?.projectId).toBeTruthy();
    expect(preservedPlan?.projectId).not.toBe(INITIAL_SAMPLE_PROJECTS[0].id);
    expect(
      mergeResult!.merged.projects.some((p) => p.id === preservedPlan?.projectId)
    ).toBe(true);

    // Syncing the merged workspace back to cloud uploads ONLY the new guest records with zero duplication
    await syncService.syncGuestWorkspaceToCloud(user, mergeResult!.merged);
    expect(await dbService.listProjectRows()).toHaveLength(INITIAL_SAMPLE_PROJECTS.length + 1);
    expect(await dbService.listIdeas()).toHaveLength(INITIAL_SAMPLE_IDEAS.length + 1);
    expect(await dbService.listPlannerItems()).toHaveLength(
      INITIAL_SAMPLE_PLANNER_ITEMS.length + 1
    );
    expect(await dbService.listMediaAssets()).toHaveLength(
      INITIAL_SAMPLE_MEDIA_ASSETS.length + 1
    );
  });
});
