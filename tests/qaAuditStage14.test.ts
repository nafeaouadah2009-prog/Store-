import http from 'http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApiApp } from '../server';
import { createServerAccountDeletionService } from '../server/account/accountDeletionService';
import { INITIAL_SAMPLE_PROJECTS, INITIAL_USER_SETTINGS } from '../src/data/demoData';
import type {
  ContentAnalyticsSnapshot,
  VideoProductionProject,
} from '../src/types/creatorflow';
import { buildAnalyticsCsvExport } from '../src/utils/analyticsLabUtils';
import { isSafeImageUrl } from '../src/utils/designCanvasRenderer';
import { validateSafeHttpUrl } from '../src/utils/reviewPublishUtils';
import {
  applySyncConflictResolutions,
  buildIdeasCsvExport,
  buildPlannerCsvExport,
  buildProjectsCsvExport,
  buildWorkspaceBackupManifest,
  restoreWorkspaceFromBackup,
  validateWorkspaceBackupJson,
} from '../src/utils/settingsDataControlUtils';
import {
  buildBlankVideoProject,
  buildShotListCsvExport,
} from '../src/utils/videoStudioUtils';
import { buildBlankStudioScript } from '../src/utils/scriptStudioUtils';
import type { WorkspaceSnapshot } from '../src/services/workspaceSyncService';

function makeMinimalWorkspace(overrides?: Partial<WorkspaceSnapshot>): WorkspaceSnapshot {
  return {
    projects: INITIAL_SAMPLE_PROJECTS.slice(0, 1),
    activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
    ideas: [
      {
        id: 'idea-qa-1',
        title: 'QA Test Idea',
        topic: 'Testing',
        targetAudience: 'Creators',
        goal: 'Quality',
        platform: 'YouTube',
        language: 'English',
        contentFormat: 'Long-form Video',
        hook: 'Test hook',
        suggestedOutline: ['Step 1'],
        isSaved: true,
        isSampleData: false,
      },
    ],
    plannerItems: [
      {
        id: 'plan-qa-1',
        title: 'QA Scheduled Post',
        objective: 'Verify planner',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        status: 'Draft',
        plannedDate: '2026-06-15',
        plannedTime: '10:00',
        isConfirmedDate: true,
        weekLabel: 'Week 1',
        notes: 'Notes',
        isSampleData: false,
      },
    ],
    mediaAssets: [],
    assistantMessages: [],
    settings: INITIAL_USER_SETTINGS,
    ...overrides,
  };
}

describe('Phase 14 QA Audit — Security, URL Safety & CSV Formula Neutralization', () => {
  it('blocks unsafe javascript/data/vbscript URLs via validateSafeHttpUrl', () => {
    expect(validateSafeHttpUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateSafeHttpUrl('data:text/html,<script>alert(1)</script>').valid).toBe(false);
    expect(validateSafeHttpUrl('vbscript:msgbox(1)').valid).toBe(false);
    const ok = validateSafeHttpUrl('https://youtube.com/watch?v=abc123');
    expect(ok.valid).toBe(true);
    expect(ok.normalizedUrl).toBe('https://youtube.com/watch?v=abc123');
  });

  it('blocks protocol-relative URLs and SVG data URIs in isSafeImageUrl', () => {
    expect(isSafeImageUrl('//attacker.example/pixel.png')).toBe(false);
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageUrl('/assets/local-thumb.png')).toBe(true);
    expect(isSafeImageUrl('https://cdn.example.com/thumb.webp')).toBe(true);
    expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageUrl('blob:https://example.com/123')).toBe(true);
  });

  it('neutralizes CSV formula injection in Video Studio shot list export', () => {
    const vp: VideoProductionProject = buildBlankVideoProject({
      id: 'vp-qa-1',
      title: 'Formula Safety Shoot',
      shots: [
        {
          id: 'sh-1',
          shotNumber: 1,
          description: '=HYPERLINK("https://evil.example","Click")',
          shotType: 'Close-Up',
          cameraAngle: '+cmd|"/C calc"!A0',
          cameraMovement: '-2+3',
          framing: '@SUM(A1:A2)',
          subject: 'Host',
          environment: 'Studio',
          lighting: 'Key',
          visualReferences: '',
          durationSec: 5,
          requiredMedia: '',
          mediaAssetIds: [],
          productionNotes: '\t=1+1',
          status: 'planned',
        },
      ],
    });

    const csv = buildShotListCsvExport(vp);
    expect(csv).toContain(`"'=HYPERLINK(""https://evil.example"",""Click"")"`);
    expect(csv).toContain(`"'+cmd|""/C calc""!A0"`);
    expect(csv).toContain(`'-2+3`);
    expect(csv).toContain(`'@SUM(A1:A2)`);
    expect(csv).toContain(`'\t=1+1`);
  });

  it('neutralizes CSV formula injection in Analytics Lab and Settings CSV exports', () => {
    const snap: ContentAnalyticsSnapshot = {
      id: 'snap-1',
      contentId: 'c-1',
      contentTitle: '=2+2',
      platform: 'YouTube',
      contentFormat: 'Long-form Video',
      recordedAt: '2026-06-01',
      source: 'manual',
      notes: '+SUM(1,2)',
      metrics: { views: 100, likes: 10 },
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    };
    const analyticsCsv = buildAnalyticsCsvExport([snap]);
    expect(analyticsCsv).toContain("'=2+2");
    expect(analyticsCsv).toContain("'+SUM(1,2)");

    const ws = makeMinimalWorkspace({
      projects: [{ ...INITIAL_SAMPLE_PROJECTS[0], title: '@IMPORTXML()' }],
      ideas: [
        {
          ...makeMinimalWorkspace().ideas[0],
          title: '=1+1',
          hook: '-FORMULA',
        },
      ],
      plannerItems: [
        {
          ...makeMinimalWorkspace().plannerItems[0],
          title: '+EXEC()',
          notes: '@TEST',
        },
      ],
    });
    expect(buildProjectsCsvExport(ws)).toContain("'@IMPORTXML()");
    expect(buildIdeasCsvExport(ws)).toContain("'=1+1");
    expect(buildIdeasCsvExport(ws)).toContain("'-FORMULA");
    expect(buildPlannerCsvExport(ws)).toContain("'+EXEC()");
    expect(buildPlannerCsvExport(ws)).toContain("'@TEST");
  });

  it('blocks permanent account deletion if verified Appwrite user has an empty email', async () => {
    let deleteCalled = false;
    const svc = createServerAccountDeletionService({
      getEnv: () => ({
        endpoint: 'https://fra.cloud.appwrite.io/v1',
        projectId: 'proj-1',
        apiKey: 'secret-key-not-logged-1234',
      }),
      verifyJwtUser: async () => ({ $id: 'user-1', email: '' }),
      deleteAuthUser: async () => {
        deleteCalled = true;
      },
    });

    await expect(
      svc.deleteVerifiedAccount({
        jwt: 'valid.jwt.token',
        confirmEmail: 'user@example.com',
        confirmPhrase: 'DELETE MY ACCOUNT',
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'EMAIL_MISMATCH',
    });
    expect(deleteCalled).toBe(false);
  });
});

describe('Phase 14 QA Audit — Backup Validation, Replace-Mode Restore & Sync Conflict Safety', () => {
  it('validates scripts count accurately and blocks corrupted non-array fields or prototype pollution', () => {
    const ws = makeMinimalWorkspace({
      scripts: [
        buildBlankStudioScript({
          title: 'My Script',
          projectId: INITIAL_SAMPLE_PROJECTS[0].id,
        }),
      ],
    });

    const manifest = buildWorkspaceBackupManifest(ws, {
      sourceMode: 'guest',
      accountLabel: 'Guest Mode',
    });
    const rawWithProto = JSON.stringify(manifest).replace(
      '"workspace":{',
      '"workspace":{"__proto__":{"polluted":true},'
    );

    const validation = validateWorkspaceBackupJson(rawWithProto);
    expect(validation.valid).toBe(true);
    expect(validation.categoryCounts.scripts).toBe(1);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    // Corrupted scripts type must fail validation
    const corrupted = JSON.stringify({
      ...manifest,
      workspace: { ...manifest.workspace, scripts: 'not-an-array' },
    });
    const badResult = validateWorkspaceBackupJson(corrupted);
    expect(badResult.valid).toBe(false);
    expect(badResult.errors.some((e) => e.includes('"scripts"'))).toBe(true);
  });

  it('does not leak stale Phase 13 records when restoring an older v2.0 backup in replace mode', () => {
    const current = makeMinimalWorkspace({
      creatorTasks: [
        {
          id: 'task-stale-1',
          title: 'Stale Task',
          description: '',
          category: 'Admin / Operations',
          priority: 'Medium',
          status: 'To Do',
          tags: [],
          checklist: [],
          createdAt: '2026-06-01T00:00:00.000Z',
          updatedAt: '2026-06-01T00:00:00.000Z',
        },
      ],
      knowledgeNotes: [
        {
          id: 'kn-stale-1',
          title: 'Stale Note',
          category: 'Notes',
          content: 'Old',
          folderId: null,
          tags: [],
          isFavorite: false,
          isArchived: false,
          verificationStatus: 'personal-note',
          linkedProjectIds: [],
          linkedCampaignIds: [],
          linkedContentIds: [],
          createdAt: '2026-06-01T00:00:00.000Z',
          updatedAt: '2026-06-01T00:00:00.000Z',
        },
      ],
    });

    const olderBackupWs = makeMinimalWorkspace();
    const manifest = buildWorkspaceBackupManifest(olderBackupWs, {
      sourceMode: 'guest',
      accountLabel: 'Guest Mode',
    });
    // Simulate a Phase 12 v2.0 backup that didn't have Phase 13 arrays
    delete (manifest.workspace as Record<string, unknown>).creatorTasks;
    delete (manifest.workspace as Record<string, unknown>).knowledgeNotes;

    const restored = restoreWorkspaceFromBackup(current, manifest, 'replace');
    expect(restored.creatorTasks).toEqual([]);
    expect(restored.knowledgeNotes).toEqual([]);
  });

  it('prevents duplicate (Local Copy) entries when keep-both conflict resolution runs repeatedly', () => {
    const local = makeMinimalWorkspace();
    const cloud = makeMinimalWorkspace({
      ideas: [{ ...local.ideas[0], hook: 'Cloud modified hook' }],
      plannerItems: [{ ...local.plannerItems[0], notes: 'Cloud modified notes' }],
    });

    const first = applySyncConflictResolutions(local, cloud, cloud, {
      [`conflict-idea-${local.ideas[0].id}`]: 'keep-both',
      [`conflict-planner-${local.plannerItems[0].id}`]: 'keep-both',
    });
    const second = applySyncConflictResolutions(local, cloud, first, {
      [`conflict-idea-${local.ideas[0].id}`]: 'keep-both',
      [`conflict-planner-${local.plannerItems[0].id}`]: 'keep-both',
    });

    expect(second.ideas.filter((i) => i.title.includes('(Local Copy)'))).toHaveLength(1);
    expect(second.plannerItems.filter((p) => p.title.includes('(Local Copy)'))).toHaveLength(1);
  });
});

describe('Phase 14 QA Audit — Live Express API Server Security & Error Handling', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createApiApp();
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to bind ephemeral QA test port');
    }
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('serves /api/health without x-powered-by header and returns structured /api/ai/status', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('x-powered-by')).toBeNull();
    const healthJson = (await healthRes.json()) as { ok: boolean; service: string };
    expect(healthJson).toEqual({ ok: true, service: 'creatorflow-api' });

    const statusRes = await fetch(`${baseUrl}/api/ai/status`);
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()) as {
      provider: string;
      availableModels: unknown[];
    };
    expect(statusJson.provider).toBe('Google Gemini');
    expect(Array.isArray(statusJson.availableModels)).toBe(true);
  });

  it('returns clean JSON 400 (no HTML stack trace) on malformed JSON request bodies', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    expect(res.status).toBe(400);
    const contentType = res.headers.get('content-type') || '';
    expect(contentType).toContain('application/json');
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('INVALID_JSON');
  });

  it('blocks path traversal on render download endpoint', async () => {
    const res = await fetch(`${baseUrl}/api/video/render-jobs/..%2F..%2Fetc%2Fpasswd/download`);
    expect([400, 404]).toContain(res.status);
  });

  it('enforces per-client rate limiting on /api/account/delete and /api/video/render-jobs', async () => {
    const accountKey = '198.51.100.42';
    let account429 = false;
    for (let i = 0; i < 6; i += 1) {
      const res = await fetch(`${baseUrl}/api/account/delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': accountKey,
        },
        body: JSON.stringify({ confirmEmail: 'a@b.com', confirmPhrase: 'DELETE MY ACCOUNT' }),
      });
      if (res.status === 429) {
        account429 = true;
        const json = (await res.json()) as { error: { code: string } };
        expect(json.error.code).toBe('ACCOUNT_DELETION_RATE_LIMITED');
        break;
      }
    }
    expect(account429).toBe(true);

    const renderKey = '198.51.100.43';
    let render429 = false;
    for (let i = 0; i < 13; i += 1) {
      const res = await fetch(`${baseUrl}/api/video/render-jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': renderKey,
        },
        body: JSON.stringify({ videoProjectId: '', scenes: [] }),
      });
      if (res.status === 429) {
        render429 = true;
        const json = (await res.json()) as { error: { code: string } };
        expect(json.error.code).toBe('RENDER_RATE_LIMITED');
        break;
      }
    }
    expect(render429).toBe(true);
  });
});
