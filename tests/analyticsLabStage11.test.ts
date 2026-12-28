import { describe, expect, it, vi } from 'vitest';
import type { Models } from 'appwrite';
import { CREATORFLOW_SCHEMA, CREATORFLOW_TABLES } from '../appwrite/schema';
import {
  ANALYTICS_AI_FOCUS_AREAS,
  ANALYTICS_AI_HONEST_DISCLAIMER,
  PROMPT_REGISTRY_VERSION,
  buildAnalyticsAnalyzePrompt,
  isValidAnalyticsAiFocusArea,
} from '../server/ai/promptRegistry';
import { AiServiceError, createServerAiService } from '../server/ai/geminiService';
import {
  SAMPLE_CONTENT_CSV_TEMPLATE,
  SAMPLE_GROWTH_CSV_TEMPLATE,
  appendHistoricalSnapshot,
  autoDetectContentCsvMapping,
  autoDetectGrowthCsvMapping,
  buildAnalyticsCsvExport,
  buildAnalyticsReportJsonExport,
  buildAnalyticsReportPdfBytes,
  buildSavedAnalyticsReport,
  buildTrackableContentCatalog,
  compareSelectedContent,
  computeAnalyticsDashboardSummary,
  computeEngagementRate,
  createDefaultPlatformAccounts,
  evaluateAnalyticsGoal,
  isValidIsoDate,
  mergePlatformAccounts,
  parseCsvText,
  rankTopPerformingContent,
  resolveAnalyticsDateRange,
  validateAndPreviewContentCsv,
  validateAndPreviewGrowthCsv,
  validateAndPreviewJsonImport,
} from '../src/utils/analyticsLabUtils';
import {
  createAppwriteDatabaseService,
  type TablesDBLike,
} from '../src/services/appwriteDatabaseService';
import {
  createWorkspaceSyncService,
  mergeCloudIntoLocalWorkspace,
  type WorkspaceSnapshot,
} from '../src/services/workspaceSyncService';
import { INITIAL_SAMPLE_PROJECTS, INITIAL_USER_SETTINGS } from '../src/data/demoData';
import type {
  AccountGrowthSnapshot,
  AnalyticsGoal,
  ContentAnalyticsSnapshot,
  PublishingHistoryRecord,
  ReviewContentItem,
} from '../src/types/creatorflow';

function makeSnapshot(overrides: Partial<ContentAnalyticsSnapshot> = {}): ContentAnalyticsSnapshot {
  return {
    id: `snap-${Math.random().toString(36).slice(2, 7)}`,
    contentId: 'content-1',
    projectId: INITIAL_SAMPLE_PROJECTS[0].id,
    contentTitle: 'Creator Workflow Architecture Deep Dive',
    platform: 'YouTube',
    contentFormat: 'Long-form Video',
    recordedAt: '2026-12-10',
    source: 'manual',
    metrics: {
      views: 4200,
      reach: 3100,
      impressions: 12000,
      likes: 280,
      comments: 44,
      shares: 30,
      saves: 95,
    },
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    ...overrides,
  };
}

describe('Phase 11 — Analytics Lab & Performance Intelligence', () => {
  // 1. Appwrite Schema Verification
  it('defines the 12th owner-scoped analytics_records table with rowSecurity and unique legacy index', () => {
    expect(CREATORFLOW_TABLES.ANALYTICS_RECORDS).toBe('analytics_records');
    expect(CREATORFLOW_SCHEMA).toHaveLength(13);
    const table = CREATORFLOW_SCHEMA.find(
      (t) => t.tableId === CREATORFLOW_TABLES.ANALYTICS_RECORDS
    );
    expect(table).toBeDefined();
    expect(table?.rowSecurity).toBe(true);
    const recordKindCol = table?.columns.find((c) => c.key === 'record_kind');
    expect(recordKindCol?.type).toBe('enum');
    if (recordKindCol && recordKindCol.type === 'enum') {
      expect(recordKindCol.elements).toEqual(
        expect.arrayContaining([
          'content-snapshot',
          'platform-account',
          'growth-snapshot',
          'experiment',
          'goal',
          'ai-report',
          'saved-report',
        ])
      );
    }
    const uniqueIdx = table?.indexes.find((i) => i.key === 'idx_analytics_user_legacy');
    expect(uniqueIdx?.type).toBe('unique');
    expect(uniqueIdx?.columns).toEqual(['user_id', 'client_legacy_id']);
  });

  // 2. Date Presets & Calendar Validation
  it('resolves all 7 date presets accurately and rejects invalid calendar dates', () => {
    const ref = '2026-12-12T12:00:00.000Z';
    expect(resolveAnalyticsDateRange('today', undefined, undefined, ref).startDate).toBe('2026-12-12');
    expect(resolveAnalyticsDateRange('7d', undefined, undefined, ref).startDate).toBe('2026-12-06');
    expect(resolveAnalyticsDateRange('30d', undefined, undefined, ref).startDate).toBe('2026-11-13');
    expect(resolveAnalyticsDateRange('90d', undefined, undefined, ref).startDate).toBe('2026-09-14');
    expect(resolveAnalyticsDateRange('this-month', undefined, undefined, ref).startDate).toBe('2026-12-01');

    const prevMonth = resolveAnalyticsDateRange('prev-month', undefined, undefined, ref);
    expect(prevMonth.startDate).toBe('2026-11-01');
    expect(prevMonth.endDate).toBe('2026-11-30');

    const custom = resolveAnalyticsDateRange('custom', '2026-10-15', '2026-10-01', ref);
    expect(custom.startDate).toBe('2026-10-01');
    expect(custom.endDate).toBe('2026-10-15');

    expect(isValidIsoDate('2026-02-28')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);
  });

  // 3. Honest Missing Data, Confirmed Published Distinction, Engagement Rate & Non-Destructive History
  it('never substitutes 0 for missing metrics, counts only confirmed published posts, and preserves snapshot history', () => {
    const plannedOnlyReview: ReviewContentItem = {
      id: 'rev-planned',
      projectId: INITIAL_SAMPLE_PROJECTS[0].id,
      title: 'Planned Draft Video',
      contentFormat: 'Long-form Video',
      targetPlatform: 'YouTube',
      activePackagePlatform: 'YouTube',
      status: 'Ready to Publish',
      language: 'English',
      mediaAssetIds: [],
      checklist: [],
      packages: {},
      captionHistory: [],
      aiSuggestions: [],
      reviewNotes: '',
      plannedPublishDate: '2026-12-15',
      activityLog: [],
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };

    const confirmedHistory: PublishingHistoryRecord[] = [
      {
        id: 'pub-confirmed',
        reviewItemId: 'rev-pub-1',
        projectId: INITIAL_SAMPLE_PROJECTS[0].id,
        projectTitle: INITIAL_SAMPLE_PROJECTS[0].title,
        contentTitle: 'Published Breakdown Video',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        status: 'Published',
        publishedAt: '2026-12-08',
        updatedAt: '2026-12-08T12:00:00.000Z',
      },
      {
        id: 'pub-handoff-not-confirmed',
        reviewItemId: 'rev-planned',
        projectId: INITIAL_SAMPLE_PROJECTS[0].id,
        projectTitle: INITIAL_SAMPLE_PROJECTS[0].title,
        contentTitle: 'Planned Draft Video',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        status: 'Ready to Publish',
        plannedDate: '2026-12-15',
        updatedAt: '2026-12-09T12:00:00.000Z',
      },
    ];

    const s1 = makeSnapshot({
      id: 'snap-1',
      contentId: 'rev-pub-1',
      contentTitle: 'Published Breakdown Video',
      recordedAt: '2026-12-09',
      metrics: { views: 1000, likes: 50 },
    });
    const s2 = makeSnapshot({
      id: 'snap-2',
      contentId: 'rev-pub-1',
      contentTitle: 'Published Breakdown Video',
      recordedAt: '2026-12-11',
      metrics: { views: 1650, likes: 92 },
    });
    const allSnapshots = appendHistoricalSnapshot(appendHistoricalSnapshot([], s1), s2);
    expect(allSnapshots).toHaveLength(2);

    const catalog = buildTrackableContentCatalog({
      projects: [INITIAL_SAMPLE_PROJECTS[0]],
      reviewItems: [plannedOnlyReview],
      publishingHistory: confirmedHistory,
      plannerItems: [],
      scripts: [],
      designs: [],
      videoProjects: [],
      snapshots: allSnapshots,
    });

    const summary = computeAnalyticsDashboardSummary({
      catalog,
      allSnapshots,
      growthSnapshots: [],
      filters: {
        datePreset: '30d',
        platform: 'All',
        projectId: 'All',
        contentFormat: 'All',
        contentStatus: 'All',
        campaignId: 'All',
      },
      referenceDateIso: '2026-12-12T12:00:00.000Z',
    });

    expect(summary.confirmedPublishedCount).toBe(1);
    expect(summary.views.value).toBe(1650);
    expect(summary.reach.value).toBeNull();
    expect(summary.impressions.value).toBeNull();
    expect(summary.audienceGrowth.followerDelta).toBeNull();
    expect(summary.audienceGrowth.latestFollowers).toBeNull();
    expect(summary.recentChanges.some((c) => c.metricLabel === 'Views' && c.delta === 650)).toBe(true);
    expect(computeEngagementRate({ likes: 40 })).toBeNull();
    expect(computeEngagementRate({ views: 1000, likes: 50, comments: 10 })?.ratePct).toBe(6);
  });

  // 4. All 8 Platforms & Honest Manual-Only Connection Status
  it('initializes all 8 supported platforms with manual-only connection status and merges account edits', () => {
    const defaults = createDefaultPlatformAccounts();
    expect(defaults).toHaveLength(8);
    for (const acct of defaults) {
      expect(acct.connectionStatus).toBe('manual-only');
      expect(acct.officialApiNotice.length).toBeGreaterThan(20);
    }
    const merged = mergePlatformAccounts([
      {
        ...defaults[0],
        handle: '@creatorflow',
        displayName: 'CreatorFlow Channel',
      },
    ]);
    expect(merged).toHaveLength(8);
    expect(merged.find((p) => p.platform === defaults[0].platform)?.handle).toBe('@creatorflow');
  });

  // 5. CSV & JSON Import Validation, Exact Error Reporting & Duplicate Detection
  it('parses RFC-4180 CSV, validates rows with exact row/field errors, detects duplicates, and supports Growth CSV & JSON', () => {
    const parsedSample = parseCsvText(SAMPLE_CONTENT_CSV_TEMPLATE);
    expect(parsedSample.headers.length).toBeGreaterThan(5);
    const autoMap = autoDetectContentCsvMapping(parsedSample.headers);
    expect(autoMap.contentTitle).toBeTruthy();
    expect(autoMap.platform).toBeTruthy();
    expect(autoMap.recordedAt).toBeTruthy();

    const csvWithIssues = [
      'content_title,platform,content_format,recorded_date,views,likes,completion_rate_pct',
      '"Hook Breakdown, Part 1",YouTube,Long-form Video,2026-12-10,2500,180,62.5',
      '"Hook Breakdown, Part 1",YouTube,Long-form Video,2026-12-10,2500,180,62.5',
      'Invalid Row,YouTube,Long-form Video,2026-02-30,-50,abc,150',
    ].join('\n');

    const { headers, rows } = parseCsvText(csvWithIssues);
    const preview = validateAndPreviewContentCsv({
      headers,
      rows,
      mapping: autoDetectContentCsvMapping(headers),
      existingSnapshots: [],
      catalog: [],
      batchId: 'batch-1',
    });

    expect(preview.totalRows).toBe(3);
    expect(preview.validSnapshots).toHaveLength(1);
    expect(preview.validSnapshots[0].contentTitle).toBe('Hook Breakdown, Part 1');
    expect(preview.validSnapshots[0].source).toBe('csv-import');
    expect(preview.duplicateRows).toHaveLength(1);
    expect(preview.duplicateRows[0].rowNumber).toBe(3);
    expect(preview.errors.length).toBeGreaterThanOrEqual(3);
    expect(preview.errors.every((e) => e.rowNumber === 4)).toBe(true);

    const parsedGrowth = parseCsvText(SAMPLE_GROWTH_CSV_TEMPLATE);
    const growthPreview = validateAndPreviewGrowthCsv({
      headers: parsedGrowth.headers,
      rows: parsedGrowth.rows,
      mapping: autoDetectGrowthCsvMapping(parsedGrowth.headers),
      existingGrowth: [],
      batchId: 'batch-g1',
    });
    expect(growthPreview.errors).toHaveLength(0);
    expect(growthPreview.validSnapshots.length).toBeGreaterThanOrEqual(2);

    const jsonPreview = validateAndPreviewJsonImport({
      rawJson: JSON.stringify({
        records: [
          {
            contentTitle: 'Short Clip A',
            platform: 'TikTok',
            recordedAt: '2026-12-11',
            metrics: { views: 8900, likes: 620, shares: 94 },
          },
          {
            contentTitle: 'Broken JSON Row',
            platform: 'TikTok',
            recordedAt: 'bad-date',
            metrics: { views: 100 },
          },
        ],
      }),
      existingSnapshots: [],
      catalog: [],
      batchId: 'batch-j1',
    });
    expect(jsonPreview.validSnapshots).toHaveLength(1);
    expect(jsonPreview.validSnapshots[0].source).toBe('json-import');
    expect(jsonPreview.errors).toHaveLength(1);
    expect(jsonPreview.errors[0].rowNumber).toBe(2);
  });

  // 6. Performance Comparison & Top-Performing Ranking (Strict Missing-Value Exclusion)
  it('surfaces cross-platform compatibility notes and excludes items missing the selected ranking metric', () => {
    const snapA = makeSnapshot({
      id: 'sa',
      contentId: 'c-a',
      contentTitle: 'YouTube Guide',
      platform: 'YouTube',
      contentFormat: 'Long-form Video',
      metrics: { views: 5000, likes: 220, watchTimeMinutes: 940 },
    });
    const snapB = makeSnapshot({
      id: 'sb',
      contentId: 'c-b',
      contentTitle: 'LinkedIn Carousel',
      platform: 'LinkedIn',
      contentFormat: 'Carousel / Thread',
      metrics: { impressions: 4100, likes: 190, saves: 140 },
    });

    const catalog = buildTrackableContentCatalog({
      projects: [],
      reviewItems: [],
      publishingHistory: [],
      plannerItems: [],
      scripts: [],
      designs: [],
      videoProjects: [],
      snapshots: [snapA, snapB],
    });

    const cmp = compareSelectedContent(catalog);
    expect(cmp.compatibilityNotes.some((n) => n.includes('Cross-platform'))).toBe(true);
    expect(cmp.compatibilityNotes.some((n) => n.includes('Mixed content formats'))).toBe(true);
    expect(cmp.compatibilityNotes.some((n) => n.includes('Higher view volume alone'))).toBe(true);

    const watchRanking = rankTopPerformingContent({
      catalog,
      snapshotsInRange: [snapA, snapB],
      metric: 'watchTimeMinutes',
    });
    expect(watchRanking.ranked).toHaveLength(1);
    expect(watchRanking.ranked[0].contentId).toBe('c-a');
    expect(watchRanking.excludedMissingCount).toBe(1);
  });

  // 7. Goals Evaluation Across Valid Data, Overdue, Insufficient Data & Manual Override
  it('evaluates goal progress strictly from valid data and handles insufficient-data and manual override cleanly', () => {
    const growthSnaps: AccountGrowthSnapshot[] = [
      {
        id: 'g1',
        platform: 'YouTube',
        recordedAt: '2026-12-01',
        followers: 1200,
        source: 'manual',
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      {
        id: 'g2',
        platform: 'YouTube',
        recordedAt: '2026-12-10',
        followers: 1550,
        source: 'manual',
        createdAt: '2026-12-10T00:00:00.000Z',
      },
    ];

    const followerGoal: AnalyticsGoal = {
      id: 'goal-1',
      title: 'Reach 1,500 YouTube Subscribers',
      description: '',
      metricKind: 'followers-target',
      targetValue: 1500,
      useAutoTracking: true,
      unitLabel: 'followers',
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      platform: 'YouTube',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };

    const evaluatedCompleted = evaluateAnalyticsGoal(followerGoal, {
      catalog: [],
      snapshots: [],
      growthSnapshots: growthSnaps,
      videoProjects: [],
      plannerItems: [],
      campaigns: [],
      todayIso: '2026-12-12',
    });
    expect(evaluatedCompleted.status).toBe('completed');
    expect(evaluatedCompleted.currentValue).toBe(1550);

    const missingDataGoal: AnalyticsGoal = {
      ...followerGoal,
      id: 'goal-2',
      platform: 'Instagram',
    };
    const evaluatedMissing = evaluateAnalyticsGoal(missingDataGoal, {
      catalog: [],
      snapshots: [],
      growthSnapshots: growthSnaps,
      videoProjects: [],
      plannerItems: [],
      campaigns: [],
      todayIso: '2026-12-12',
    });
    expect(evaluatedMissing.status).toBe('insufficient-data');
    expect(evaluatedMissing.currentValue).toBeNull();

    const manualGoal: AnalyticsGoal = {
      ...followerGoal,
      id: 'goal-3',
      metricKind: 'custom-manual',
      useAutoTracking: false,
      manualCurrentValue: 6,
      targetValue: 10,
      endDate: '2026-12-05',
    };
    const evaluatedOverdue = evaluateAnalyticsGoal(manualGoal, {
      catalog: [],
      snapshots: [],
      growthSnapshots: [],
      videoProjects: [],
      plannerItems: [],
      campaigns: [],
      todayIso: '2026-12-12',
    });
    expect(evaluatedOverdue.status).toBe('overdue');
    expect(evaluatedOverdue.progressPct).toBe(60);
  });

  // 8. Phase 11 AI Performance Analyst (Prompt Registry v3.6.0 + Service Contract)
  it('registers prompt version 3.6.0, validates focus areas, rejects missing key (503), and returns separated observations vs hypotheses', async () => {
    expect(PROMPT_REGISTRY_VERSION).toBe('3.6.0');
    expect(Object.keys(ANALYTICS_AI_FOCUS_AREAS)).toHaveLength(6);
    expect(isValidAnalyticsAiFocusArea('comprehensive')).toBe(true);
    expect(isValidAnalyticsAiFocusArea('fake-focus')).toBe(false);

    const reqPayload = {
      focusArea: 'comprehensive' as const,
      periodLabel: 'Last 30 days',
      startDate: '2026-11-13',
      endDate: '2026-12-12',
      summaryStats: {
        trackedContentCount: 4,
        confirmedPublishedCount: 2,
        snapshotCount: 2,
        totalViews: 5200,
        totalReach: 3900,
        totalImpressions: null,
        totalEngagement: 410,
        engagementRatePct: 10.5,
        followerDelta: 120,
        sourcesUsed: ['Manual Entry'],
      },
      contentRecords: [
        {
          title: 'Workflow Video',
          platform: 'YouTube',
          format: 'Long-form Video',
          recordedAt: '2026-12-10',
          source: 'Manual Entry',
          views: 5200,
          engagement: 410,
        },
      ],
      missingDataNotes: ['Impressions unavailable', 'No official API connected'],
    };

    const prompt = buildAnalyticsAnalyzePrompt(reqPayload);
    expect(prompt).toContain('Last 30 days');
    expect(prompt).toContain('observations');

    const unconfiguredAi = createServerAiService({ getApiKey: () => undefined });
    await expect(
      unconfiguredAi.analyzePerformanceAnalytics(reqPayload)
    ).rejects.toMatchObject({ statusCode: 503 });

    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        summary: 'Two confirmed posts were tracked with manual metrics in the last 30 days.',
        periodAnalyzed: 'Last 30 days (2026-11-13 to 2026-12-12)',
        observations: ['Workflow Video recorded 5,200 views and 410 engagements from Manual Entry.'],
        hypotheses: ['Shorter front-loaded hooks might sustain watch completion across future uploads.'],
        formatComparisons: ['Only Long-form Video had recorded views in this range.'],
        topPerformersNotes: ['Workflow Video leads recorded views among items with valid data.'],
        recommendedExperiments: [
          {
            title: 'Hook Structure Test',
            variable: 'Opening Hook',
            hypothesis: 'A 10-second result preview may lift early retention.',
            suggestedAction: 'Test on the next 2 YouTube uploads and log 7-day snapshots.',
          },
        ],
        contentImprovements: [
          {
            area: 'Script Studio',
            suggestion: 'Tighten intro before main workflow demo.',
            rationale: 'Keeps pacing crisp for first-time viewers.',
          },
        ],
        dataLimitations: ['Impressions are not recorded.', 'No audience demographics available.'],
      }),
      usageMetadata: { promptTokenCount: 220, candidatesTokenCount: 160, totalTokenCount: 380 },
    });

    const configuredAi = createServerAiService({
      getApiKey: () => 'fake-key',
      createClient: () => ({ models: { generateContent: mockGenerateContent } }) as never,
    });

    await expect(
      configuredAi.analyzePerformanceAnalytics({ ...reqPayload, focusArea: 'invalid' as never })
    ).rejects.toBeInstanceOf(AiServiceError);

    const res = await configuredAi.analyzePerformanceAnalytics(reqPayload);
    expect(res.promptVersion).toBe('3.6.0');
    expect(res.observations.length).toBeGreaterThan(0);
    expect(res.hypotheses.length).toBeGreaterThan(0);
    expect(res.dataLimitations.length).toBeGreaterThan(0);
    expect(res.disclaimer).toBe(ANALYTICS_AI_HONEST_DISCLAIMER);
  });

  // 9. Working Exports: CSV (Formula-Safe), JSON, and Real Binary PDF 1.4
  it('generates working CSV (with formula-injection neutralization), JSON, and standards-compliant binary PDF 1.4 exports', () => {
    const riskySnap = makeSnapshot({
      contentTitle: '=CMD("calc") Dangerous Title',
      metrics: { views: 3400, likes: 120 },
    });
    const csv = buildAnalyticsCsvExport([riskySnap]);
    expect(csv).toContain("'=CMD");
    expect(csv).toContain('3400');

    const catalog = buildTrackableContentCatalog({
      projects: [],
      reviewItems: [],
      publishingHistory: [],
      plannerItems: [],
      scripts: [],
      designs: [],
      videoProjects: [],
      snapshots: [riskySnap],
    });
    const summary = computeAnalyticsDashboardSummary({
      catalog,
      allSnapshots: [riskySnap],
      growthSnapshots: [],
      filters: {
        datePreset: '30d',
        platform: 'All',
        projectId: 'All',
        contentFormat: 'All',
        contentStatus: 'All',
        campaignId: 'All',
      },
      referenceDateIso: '2026-12-12T12:00:00.000Z',
    });

    const report = buildSavedAnalyticsReport({
      title: 'Q4 Creator Performance Summary',
      summaryNotes: 'Verified manual entries only.',
      summary,
      rankedTop: [],
      evaluatedGoals: [],
      platforms: ['YouTube'],
    });

    const jsonExport = buildAnalyticsReportJsonExport({
      report,
      snapshots: [riskySnap],
      growthSnapshots: [],
    });
    const parsedJson = JSON.parse(jsonExport);
    expect(parsedJson.report.title).toBe('Q4 Creator Performance Summary');
    expect(parsedJson.includedContentSnapshots).toHaveLength(1);

    const pdfBytes = buildAnalyticsReportPdfBytes(report);
    expect(pdfBytes).toBeInstanceOf(Uint8Array);
    expect(pdfBytes.byteLength).toBeGreaterThan(500);
    const pdfText = new TextDecoder().decode(pdfBytes);
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('Q4 Creator Performance Summary');
    expect(pdfText).toContain('xref');
    expect(pdfText.trim().endsWith('%%EOF')).toBe(true);
  });

  // 10. Appwrite Cloud Persistence (analytics_records) & Idempotent Non-Destructive Sync/Merge
  it('persists analytics records to owner-scoped Appwrite analytics_records and merges cloud + Guest Mode without duplicates', async () => {
    const store = new Map<string, Models.DefaultRow>();
    const fakeAccount = {
      get: vi.fn().mockResolvedValue({
        $id: 'user-analytics-1',
        email: 'creator@example.com',
        name: 'Creator',
      }),
    };
    let seq = 1;
    const fakeDb: TablesDBLike = {
      listRows: (async ({ tableId, queries = [] }) => {
        let rows = Array.from(store.values()).filter((r) => r.$tableId === tableId);
        for (const q of queries) {
          const eqMatch = q.match(/"method":"equal","attribute":"([^"]+)","values":\["([^"]+)"\]/);
          if (eqMatch) {
            const [, attr, val] = eqMatch;
            rows = rows.filter((r) => String((r as Record<string, unknown>)[attr] ?? '') === val);
          }
        }
        return { total: rows.length, rows };
      }) as TablesDBLike['listRows'],
      createRow: (async ({ tableId, rowId, data }) => {
        const resolvedId =
          rowId && rowId !== 'unique()' ? rowId : `cloud_${tableId}_${seq++}`;
        const row = {
          $id: resolvedId,
          $tableId: tableId,
          $databaseId: 'creatorflow_db',
          $createdAt: new Date().toISOString(),
          $updatedAt: new Date().toISOString(),
          $permissions: [],
          $sequence: String(seq),
          ...data,
        } as unknown as Models.DefaultRow;
        store.set(resolvedId, row);
        return row;
      }) as TablesDBLike['createRow'],
      getRow: (async ({ rowId }) => {
        const row = store.get(rowId);
        if (!row) {
          throw Object.assign(new Error('Row not found'), {
            code: 404,
            type: 'document_not_found',
          });
        }
        return row;
      }) as TablesDBLike['getRow'],
      updateRow: (async ({ rowId, data }) => {
        const existing = store.get(rowId);
        if (!existing) {
          throw Object.assign(new Error('Row not found'), {
            code: 404,
            type: 'document_not_found',
          });
        }
        const updated = { ...existing, ...data } as Models.DefaultRow;
        store.set(rowId, updated);
        return updated;
      }) as TablesDBLike['updateRow'],
      deleteRow: async ({ rowId }) => {
        store.delete(rowId);
        return {};
      },
    };

    const dbService = createAppwriteDatabaseService({
      tablesDB: fakeDb,
      account: fakeAccount as never,
      databaseId: 'creatorflow_db',
    });

    const snap = makeSnapshot({ id: 'snap-cloud-1' });
    const created = await dbService.upsertAnalyticsRecord(
      {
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
    );
    expect(created).not.toBeNull();
    expect(created?.recordKind).toBe('content-snapshot');

    await expect(
      dbService.upsertAnalyticsRecord({
        recordKind: 'content-snapshot',
        platform: 'YouTube',
        projectId: '',
        contentId: 'big',
        title: 'Oversized',
        source: 'csv-import',
        recordedAt: '2026-12-10',
        createdAt: '2026-12-10',
        updatedAt: '2026-12-10',
        payload: { rawCsvBlob: 'x'.repeat(65000) },
      })
    ).rejects.toThrow(/60KB/);

    const localWorkspace: WorkspaceSnapshot = {
      projects: [{ ...INITIAL_SAMPLE_PROJECTS[0], scenes: [] }],
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: [],
      plannerItems: [],
      mediaAssets: [],
      assistantMessages: [],
      settings: INITIAL_USER_SETTINGS,
      analyticsSnapshots: [
        snap,
        makeSnapshot({
          id: 'snap-local-only',
          contentId: 'content-2',
          recordedAt: '2026-12-11',
        }),
      ],
    };
    const cloudWorkspace: WorkspaceSnapshot = {
      ...localWorkspace,
      analyticsSnapshots: [{ ...snap, id: 'cloud-row-id-1' }],
    };

    const merged = mergeCloudIntoLocalWorkspace(localWorkspace, cloudWorkspace);
    expect(merged.merged.analyticsSnapshots).toHaveLength(2);
    expect(merged.merged.analyticsSnapshots?.some((s) => s.id === 'snap-local-only')).toBe(true);

    const syncService = createWorkspaceSyncService(dbService);
    const report = await syncService.syncGuestWorkspaceToCloud(
      {
        $id: 'user-analytics-1',
        email: 'creator@example.com',
        name: 'Creator',
        emailVerification: true,
        registration: '2026-01-01T00:00:00.000Z',
        status: true,
      },
      localWorkspace
    );
    expect(report.localStoragePreserved).toBe(true);
    expect(report.analyticsRecordsSynced || 0).toBeGreaterThanOrEqual(2);
  });
});
