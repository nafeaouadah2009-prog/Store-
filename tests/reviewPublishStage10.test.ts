import { describe, expect, it, vi } from 'vitest';
import { CREATORFLOW_SCHEMA, CREATORFLOW_TABLES } from '../appwrite/schema';
import {
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';
import {
  INITIAL_REVIEW_CHECKLIST_TEMPLATES,
  PUBLISHING_PLATFORMS,
  PUBLISHING_PLATFORM_SPECS,
  REVIEW_CHECKLIST_CATEGORIES,
  createDefaultPlatformPackage,
  createReviewItemFromProject,
  deriveInitialReviewItems,
  evaluatePublishingReadiness,
  formatPublishingPackageJson,
  formatPublishingPackageText,
  getChecklistProgress,
  instantiateChecklistFromTemplate,
  runDeterministicQualityInspection,
  transitionReviewItemStatus,
  upsertPublishingHistoryForItem,
  validateSafeHttpUrl,
} from '../src/utils/reviewPublishUtils';
import {
  CAPTION_AI_ACTIONS,
  CAPTION_AI_HONEST_DISCLAIMER,
  PROMPT_REGISTRY_VERSION,
  REVIEW_AI_FOCUS_AREAS,
  REVIEW_AI_HONEST_DISCLAIMER,
  buildReviewAnalyzePrompt,
  buildReviewCaptionAssistPrompt,
} from '../server/ai/promptRegistry';
import { createServerAiService } from '../server/ai/geminiService';
import { createAppwriteDatabaseService } from '../src/services/appwriteDatabaseService';
import {
  createWorkspaceSyncService,
  mergeCloudIntoLocalWorkspace,
  type WorkspaceSnapshot,
} from '../src/services/workspaceSyncService';
import type {
  MediaAsset,
  ReviewChecklistTemplate,
  ReviewContentItem,
} from '../src/types/creatorflow';

describe('Phase 10: Review Center & Publishing Workspace', () => {
  it('registers review_records as the 11th owner-scoped table in Appwrite schema', () => {
    expect(CREATORFLOW_TABLES.REVIEW_RECORDS).toBe('review_records');
    expect(CREATORFLOW_SCHEMA).toHaveLength(13);
    const revTable = CREATORFLOW_SCHEMA.find(
      (t) => t.tableId === CREATORFLOW_TABLES.REVIEW_RECORDS
    );
    expect(revTable).toBeDefined();
    expect(revTable?.rowSecurity).toBe(true);
    expect(revTable?.columns.some((c) => c.key === 'user_id')).toBe(true);
    expect(revTable?.columns.some((c) => c.key === 'review_payload')).toBe(true);
  });

  it('derives review items from real projects without fabricating publication timestamps or URLs', () => {
    const items = deriveInitialReviewItems(INITIAL_SAMPLE_PROJECTS, {
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
    });

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.publishedAt).toBeUndefined();
      expect(item.publishedUrl).toBeUndefined();
      expect(item.checklist.length).toBeGreaterThan(0);
      expect(item.packages[item.targetPlatform]).toBeDefined();
    }
  });

  it('enforces safe URL validation and blocks javascript:, data:, vbscript:, control chars, and malformed URLs', () => {
    expect(validateSafeHttpUrl('').valid).toBe(true);
    expect(validateSafeHttpUrl('https://youtube.com/watch?v=abc123').valid).toBe(true);
    expect(validateSafeHttpUrl('http://example.com/post/1').valid).toBe(true);

    expect(validateSafeHttpUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateSafeHttpUrl('data:text/html,<script>alert(1)</script>').valid).toBe(false);
    expect(validateSafeHttpUrl('vbscript:msgbox(1)').valid).toBe(false);
    expect(validateSafeHttpUrl('not-a-valid-url').valid).toBe(false);
    expect(validateSafeHttpUrl('https://example.com/\nheader').valid).toBe(false);
  });

  it('supports customizable checklists across 7 categories, custom templates, and enforces mandatory publish blocking gate', () => {
    expect(REVIEW_CHECKLIST_CATEGORIES).toHaveLength(7);
    expect(INITIAL_REVIEW_CHECKLIST_TEMPLATES.length).toBeGreaterThanOrEqual(3);

    const customTemplate: ReviewChecklistTemplate = {
      id: 'rtpl-custom-1',
      name: 'Sponsor Release Check',
      description: 'Mandatory sponsor disclosure check',
      isBuiltIn: false,
      createdAt: '2026-10-20',
      updatedAt: '2026-10-20',
      items: [
        {
          label: 'Confirm sponsor link UTM tag',
          category: 'Final Publish Gate',
          required: true,
        },
        {
          label: 'Optional behind-the-scenes photo',
          category: 'Visuals & Design',
          required: false,
        },
      ],
    };

    const checklist = instantiateChecklistFromTemplate(customTemplate);
    expect(checklist).toHaveLength(2);
    const initialProgress = getChecklistProgress(checklist);
    expect(initialProgress.requiredTotal).toBe(1);
    expect(initialProgress.requiredCompleted).toBe(0);
    expect(initialProgress.allRequiredComplete).toBe(false);

    const baseItem = createReviewItemFromProject(INITIAL_SAMPLE_PROJECTS[0]);
    const itemWithCustomChecklist: ReviewContentItem = {
      ...baseItem,
      status: 'Approved',
      checklist,
    };

    // Blocked because mandatory item is unchecked
    const blockedReady = transitionReviewItemStatus(
      itemWithCustomChecklist,
      'Ready to Publish'
    );
    expect(blockedReady.ok).toBe(false);
    expect(blockedReady.error).toMatch(/required checklist/i);

    // Check mandatory item and retry
    const completedChecklist = checklist.map((c) =>
      c.required ? { ...c, checked: true } : c
    );
    const allowedReady = transitionReviewItemStatus(
      { ...itemWithCustomChecklist, checklist: completedChecklist },
      'Ready to Publish'
    );
    expect(allowedReady.ok).toBe(true);
    expect(allowedReady.item?.status).toBe('Ready to Publish');
    expect(allowedReady.item?.activityLog[0].toStatus).toBe('Ready to Publish');
  });

  it('enforces single-user approval workflow: submit, require reason for changes, resubmit, approve, and manual publish confirmation', () => {
    const item = createReviewItemFromProject(INITIAL_SAMPLE_PROJECTS[0]);
    const draftItem: ReviewContentItem = {
      ...item,
      status: 'Draft',
      checklist: item.checklist.map((c) => ({ ...c, checked: true })),
    };

    // 1. Submit for review
    const submitted = transitionReviewItemStatus(draftItem, 'In Review');
    expect(submitted.ok).toBe(true);
    expect(submitted.item?.status).toBe('In Review');

    // 2. Request changes without reason must fail
    const badChangeReq = transitionReviewItemStatus(
      submitted.item!,
      'Changes Requested',
      { changeRequestReason: '   ' }
    );
    expect(badChangeReq.ok).toBe(false);

    // 3. Request changes with reason succeeds & records reason + activity log
    const changeReq = transitionReviewItemStatus(
      submitted.item!,
      'Changes Requested',
      { changeRequestReason: 'Tighten the first 5 seconds of the hook.' }
    );
    expect(changeReq.ok).toBe(true);
    expect(changeReq.item?.changeRequestReason).toContain('Tighten');
    expect(changeReq.item?.activityLog[0].action).toBe('changes_requested');

    // 4. Resubmit revised content
    const resubmitted = transitionReviewItemStatus(changeReq.item!, 'In Review');
    expect(resubmitted.ok).toBe(true);
    expect(resubmitted.item?.status).toBe('In Review');

    // 5. Approve content
    const approved = transitionReviewItemStatus(resubmitted.item!, 'Approved');
    expect(approved.ok).toBe(true);
    expect(approved.item?.reviewedAt).toBeTruthy();

    // 6. Reject dangerous javascript: URL on manual publish confirmation
    const badUrlPublish = transitionReviewItemStatus(
      approved.item!,
      'Published',
      {
        publishedAt: '2026-10-25T15:00:00.000Z',
        publishedUrl: 'javascript:alert(1)',
      }
    );
    expect(badUrlPublish.ok).toBe(false);

    // 7. Valid manual publish confirmation records authentic date, URL, notes, and history
    const published = transitionReviewItemStatus(
      approved.item!,
      'Published',
      {
        publishedAt: '2026-10-25T15:00:00.000Z',
        publishedUrl: 'https://www.youtube.com/watch?v=realvideo123',
        publishingNotes: 'Uploaded manually with custom thumbnail.',
      }
    );
    expect(published.ok).toBe(true);
    expect(published.item?.status).toBe('Published');
    expect(published.item?.publishedAt).toBe('2026-10-25T15:00:00.000Z');
    expect(published.item?.publishedUrl).toBe(
      'https://www.youtube.com/watch?v=realvideo123'
    );

    const history = upsertPublishingHistoryForItem(
      [],
      published.item!,
      INITIAL_SAMPLE_PROJECTS[0].title
    );
    expect(history).toHaveLength(1);
    expect(history[0].status).toBe('Published');
    expect(history[0].publishedUrl).toBe(
      'https://www.youtube.com/watch?v=realvideo123'
    );
  });

  it('runs deterministic quality inspection accurately and discloses non-frame/waveform scope honestly', () => {
    const nowIso = '2026-10-25T12:00:00.000Z';
    const baseItem = createReviewItemFromProject(INITIAL_SAMPLE_PROJECTS[0]);
    const xPkg = createDefaultPlatformPackage('X', {
      title: 'Quick Update',
      caption: 'Over-limit X caption text '.repeat(20), // Over 280 chars
      cta: '',
      hashtags: [],
      mediaAssetIds: ['missing-asset-id'],
      nowIso,
    });
    const brokenItem: ReviewContentItem = {
      ...baseItem,
      targetPlatform: 'X',
      activePackagePlatform: 'X',
      mediaAssetIds: ['missing-asset-id'],
      packages: { X: xPkg },
    };

    const report = runDeterministicQualityInspection({
      item: brokenItem,
      project: INITIAL_SAMPLE_PROJECTS[0],
      mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
    });

    expect(report.errorCount).toBeGreaterThanOrEqual(2);
    expect(
      report.issues.some((c) => c.id === 'det-caption-over-limit' && c.severity === 'error')
    ).toBe(true);
    expect(
      report.issues.some((c) => c.id === 'det-media-broken-ref' && c.severity === 'error')
    ).toBe(true);
    expect(report.scopeDisclosure).toMatch(/do not decode video frames/i);
  });

  it('supports independent multi-platform publishing packages across all 8 platforms and 7-point readiness verification', () => {
    const nowIso = '2026-10-25T12:00:00.000Z';
    expect(PUBLISHING_PLATFORMS).toEqual([
      'Instagram',
      'Facebook',
      'TikTok',
      'YouTube',
      'YouTube Shorts',
      'X',
      'LinkedIn',
      'Pinterest',
    ]);

    for (const plat of PUBLISHING_PLATFORMS) {
      const spec = PUBLISHING_PLATFORM_SPECS[plat];
      expect(spec.officialUploadUrl.startsWith('https://')).toBe(true);
      expect(spec.recommendedAspectRatios.length).toBeGreaterThan(0);
    }

    const baseItem = createReviewItemFromProject(INITIAL_SAMPLE_PROJECTS[0]);
    const validMedia: MediaAsset = {
      ...INITIAL_SAMPLE_MEDIA_ASSETS[0],
      deletedAt: null,
    };

    const ytPkg = createDefaultPlatformPackage('YouTube', {
      title: 'How I Plan 12 Creator Videos in One Weekend',
      caption:
        'Full step-by-step walkthrough with free template below. Subscribe for weekly studio workflows.',
      cta: 'Subscribe and download the checklist',
      hashtags: ['#CreatorFlow', '#ContentPlanning'],
      mediaAssetIds: [validMedia.id],
      nowIso,
    });
    const xPkg = createDefaultPlatformPackage('X', {
      title: 'Weekend planning thread',
      caption:
        'Plan 12 videos in 1 weekend using a single unified board. Reply if you want the template!',
      cta: 'Reply for template',
      hashtags: ['#CreatorWorkflow'],
      mediaAssetIds: [validMedia.id],
      nowIso,
    });

    const multiItem: ReviewContentItem = {
      ...baseItem,
      targetPlatform: 'YouTube',
      activePackagePlatform: 'YouTube',
      status: 'Approved',
      plannedPublishDate: '2026-11-15',
      checklist: baseItem.checklist.map((c) => ({ ...c, checked: true })),
      packages: {
        YouTube: ytPkg,
        X: xPkg,
      },
    };

    const ytReady = evaluatePublishingReadiness({
      item: multiItem,
      mediaAssets: [validMedia],
    });
    expect(ytReady.isReady).toBe(true);
    expect(ytReady.passedCount).toBe(7);
    expect(ytReady.totalCount).toBe(7);

    // Export package text & JSON include real caption, official URL, and honest manual handoff notice
    const exportedText = formatPublishingPackageText({
      item: multiItem,
      projectTitle: INITIAL_SAMPLE_PROJECTS[0].title,
      platform: 'YouTube',
      mediaAssets: [validMedia],
    });
    expect(exportedText).toContain(ytPkg.caption);
    expect(exportedText).toContain('https://studio.youtube.com/');
    expect(exportedText).toMatch(/Direct social API auto-publishing is not enabled/i);

    const exportedJson = JSON.parse(
      formatPublishingPackageJson({
        item: multiItem,
        projectTitle: INITIAL_SAMPLE_PROJECTS[0].title,
        platform: 'YouTube',
        mediaAssets: [validMedia],
      })
    );
    expect(exportedJson.schema).toBe('creatorflow.publishing-package.v1');
    expect(exportedJson.manualPublishingNotice).toMatch(/not connected/i);

    // Invalid calendar date fails readiness check #7
    const badDateReady = evaluatePublishingReadiness({
      item: { ...multiItem, plannedPublishDate: '2026-02-31' },
      mediaAssets: [validMedia],
    });
    expect(badDateReady.isReady).toBe(false);
    expect(badDateReady.blockingIssues.some((b) => b.id === 'pub-chk-date')).toBe(true);
  });

  it('registers Phase 10 AI review & caption-assist contracts, enforces validation, and parses structured Gemini responses', async () => {
    expect(PROMPT_REGISTRY_VERSION).toBe('3.6.0');
    expect(Object.keys(REVIEW_AI_FOCUS_AREAS)).toHaveLength(10);
    expect(Object.keys(CAPTION_AI_ACTIONS)).toHaveLength(7);
    expect(REVIEW_AI_HONEST_DISCLAIMER).toMatch(/editorial suggestions/i);
    expect(REVIEW_AI_HONEST_DISCLAIMER).toMatch(/not verified facts|guaranteed audience/i);
    expect(CAPTION_AI_HONEST_DISCLAIMER).toMatch(/never overwrites your copy without approval/i);

    const reviewPrompt = buildReviewAnalyzePrompt({
      focusArea: 'full-report',
      contentTitle: 'Creator Studio Setup 2026',
      projectTitle: 'Creator Studio Setup 2026',
      targetPlatform: 'YouTube',
      contentFormat: 'Long-form Video',
      caption: 'Here is how I built my desk setup.',
    });
    expect(reviewPrompt).toContain('Creator Studio Setup 2026');

    const captionPrompt = buildReviewCaptionAssistPrompt({
      action: 'improve-hook',
      targetPlatform: 'Instagram',
      contentTitle: 'Desk Setup',
      caption: 'Check out my desk setup.',
    });
    expect(captionPrompt).toContain('Instagram');

    // Missing API key -> 503
    const unconfiguredAi = createServerAiService({ getApiKey: () => '' });
    await expect(
      unconfiguredAi.analyzeContentForReview({
        focusArea: 'title',
        contentTitle: 'Test',
        projectTitle: 'Test',
        targetPlatform: 'YouTube',
        contentFormat: 'Long-form Video',
      })
    ).rejects.toMatchObject({ statusCode: 503 });

    // Invalid focus area -> 400
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        summary: 'Strong topic with room for a sharper opening hook.',
        strengths: ['Clear topic focus'],
        suggestions: [
          {
            id: 'sug-1',
            priority: 'high',
            category: 'Opening Hook',
            problem: 'Opening line is generic.',
            whyItMatters: 'Viewers decide within seconds whether to continue reading.',
            recommendedImprovement: 'Lead with the concrete outcome first.',
            targetField: 'caption',
            suggestedReplacement:
              'Cut your weekly editing time in half with this 3-step studio setup.',
          },
        ],
        platformFitNotes: ['Keep first 125 characters punchy before truncation.'],
      }),
      usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 95, totalTokenCount: 215 },
    });

    const configuredAi = createServerAiService({
      getApiKey: () => 'test-key-server-only',
      createClient: () => ({
        models: {
          generateContent: mockGenerateContent,
          generateContentStream: vi.fn(),
        },
      }),
    });

    await expect(
      configuredAi.analyzeContentForReview({
        focusArea: 'invalid-focus' as never,
        contentTitle: 'Test',
        projectTitle: 'Test',
        targetPlatform: 'YouTube',
        contentFormat: 'Long-form Video',
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    const reviewRes = await configuredAi.analyzeContentForReview({
      focusArea: 'hook',
      contentTitle: 'Studio Setup',
      projectTitle: 'Studio Setup',
      targetPlatform: 'YouTube',
      contentFormat: 'Long-form Video',
      caption: 'Check out my studio.',
    });
    expect(reviewRes.suggestions).toHaveLength(1);
    expect(reviewRes.disclaimer).toBe(REVIEW_AI_HONEST_DISCLAIMER);
    expect(reviewRes.promptVersion).toBe('3.6.0');

    // Caption assist mocked response
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        summary: 'Tightened opening line for Instagram feed readability.',
        suggestedCaption:
          'Stop losing 4 hours every week to scattered files. Here is my clean 3-step studio flow.',
        suggestedCta: 'Save this post for your next shoot day.',
        suggestedHashtags: ['CreatorWorkflow', '#VideoStudio'],
        rationale: 'Starts with a relatable pain point.',
      }),
      usageMetadata: { promptTokenCount: 80, candidatesTokenCount: 60, totalTokenCount: 140 },
    });

    const captionRes = await configuredAi.assistReviewCaption({
      action: 'improve-hook',
      targetPlatform: 'Instagram',
      contentTitle: 'Studio Flow',
      caption: 'My studio flow.',
    });
    expect(captionRes.suggestedHashtags).toEqual(['#CreatorWorkflow', '#VideoStudio']);
    expect(captionRes.disclaimer).toBe(CAPTION_AI_HONEST_DISCLAIMER);
  });

  it('persists review records to Appwrite with owner scoping and deduplicates cleanly on repeated sync', async () => {
    const tables: Record<string, Array<Record<string, unknown>>> = {
      [CREATORFLOW_TABLES.PROJECTS]: [],
      [CREATORFLOW_TABLES.PROJECT_SCRIPTS]: [],
      [CREATORFLOW_TABLES.SCRIPT_VERSIONS]: [],
      [CREATORFLOW_TABLES.VIDEO_SCENES]: [],
      [CREATORFLOW_TABLES.MEDIA_ASSETS]: [],
      [CREATORFLOW_TABLES.IDEAS]: [],
      [CREATORFLOW_TABLES.PLANNER_ITEMS]: [],
      [CREATORFLOW_TABLES.ASSISTANT_MESSAGES]: [],
      [CREATORFLOW_TABLES.USER_SETTINGS]: [],
      [CREATORFLOW_TABLES.RENDER_JOBS]: [],
      [CREATORFLOW_TABLES.REVIEW_RECORDS]: [],
    };
    let seq = 1;

    const fakeTablesDB = {
      async listRows({ tableId, queries = [] }: { tableId: string; queries?: string[] }) {
        let rows = [...(tables[tableId] || [])];
        for (const q of queries) {
          const eqMatch = q.match(/"method":"equal","attribute":"([^"]+)","values":\["([^"]+)"\]/);
          if (eqMatch) {
            const [, attr, val] = eqMatch;
            rows = rows.filter((r) => String(r[attr] ?? '') === val);
          }
        }
        return { rows, total: rows.length };
      },
      async createRow({
        tableId,
        rowId,
        data,
      }: {
        tableId: string;
        rowId?: string;
        data: Record<string, unknown>;
      }) {
        const resolvedId =
          rowId && rowId !== 'unique()' ? rowId : `cloud_${tableId}_${seq++}`;
        const row = {
          $id: resolvedId,
          $createdAt: new Date().toISOString(),
          $updatedAt: new Date().toISOString(),
          ...data,
        };
        tables[tableId].push(row);
        return row;
      },
      async getRow({ tableId, rowId }: { tableId: string; rowId: string }) {
        const found = (tables[tableId] || []).find((r) => r.$id === rowId);
        if (!found) {
          throw Object.assign(new Error('Row not found'), { code: 404, type: 'document_not_found' });
        }
        return found;
      },
      async updateRow({
        tableId,
        rowId,
        data,
      }: {
        tableId: string;
        rowId: string;
        data?: Record<string, unknown>;
      }) {
        const idx = (tables[tableId] || []).findIndex((r) => r.$id === rowId);
        if (idx === -1) {
          throw Object.assign(new Error('Row not found'), { code: 404, type: 'document_not_found' });
        }
        tables[tableId][idx] = { ...tables[tableId][idx], ...(data || {}) };
        return tables[tableId][idx];
      },
      async deleteRow({ tableId, rowId }: { tableId: string; rowId: string }) {
        tables[tableId] = (tables[tableId] || []).filter((r) => r.$id !== rowId);
        return {};
      },
    };

    const fakeAccount = {
      async get() {
        return { $id: 'user-stage10', email: 'creator@example.com', name: 'Creator' };
      },
    };

    const dbService = createAppwriteDatabaseService({
      tablesDB: fakeTablesDB as never,
      account: fakeAccount as never,
      databaseId: 'creatorflow_db',
    });
    const syncService = createWorkspaceSyncService(dbService);

    const syncedProject = {
      ...INITIAL_SAMPLE_PROJECTS[0],
      scenes: INITIAL_SAMPLE_PROJECTS[0].scenes.slice(0, 1),
    };
    const reviewItem = createReviewItemFromProject(syncedProject);
    const syncedAsset: MediaAsset = {
      ...INITIAL_SAMPLE_MEDIA_ASSETS[0],
      assignedProjectId: syncedProject.id,
    };
    const localSnapshot: WorkspaceSnapshot = {
      projects: [syncedProject],
      activeProjectId: syncedProject.id,
      ideas: [],
      plannerItems: [],
      mediaAssets: [syncedAsset],
      reviewItems: [reviewItem],
      reviewChecklistTemplates: INITIAL_REVIEW_CHECKLIST_TEMPLATES,
      publishingHistory: upsertPublishingHistoryForItem(
        [],
        reviewItem,
        syncedProject.title
      ),
      assistantMessages: [],
      settings: INITIAL_USER_SETTINGS,
    };

    const user = {
      $id: 'user-stage10',
      email: 'creator@example.com',
      name: 'Creator',
      emailVerification: true,
      registration: '2026-01-01T00:00:00.000Z',
      status: true,
    };

    // Sync twice -> idempotent, zero duplicates
    const r1 = await syncService.syncGuestWorkspaceToCloud(user, localSnapshot);
    const r2 = await syncService.syncGuestWorkspaceToCloud(user, localSnapshot);
    expect(r1.reviewItemsSynced).toBe(1);
    expect(r2.reviewItemsSynced).toBe(1);
    expect(tables[CREATORFLOW_TABLES.REVIEW_RECORDS]).toHaveLength(1);

    // Load cloud and merge back into local -> still 1 deduplicated review item
    const loaded = await syncService.loadCloudWorkspaceForUser(user);
    expect(loaded?.reviewItems).toHaveLength(1);

    const mergeResult = mergeCloudIntoLocalWorkspace(localSnapshot, loaded!, {
      syncMapping: {
        lastSyncedAt: r1.syncedAt,
        projectIds: r1.projectIdMap,
        assetIds: r1.assetIdMap,
      },
    });
    expect(mergeResult.merged.reviewItems).toHaveLength(1);
    expect(mergeResult.merged.reviewChecklistTemplates?.length).toBeGreaterThanOrEqual(3);
  });
});
