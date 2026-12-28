import { describe, expect, it, vi } from 'vitest';
import type { GenerateContentResponse } from '@google/genai';
import type { Models } from 'appwrite';
import { CREATORFLOW_TABLES } from '../appwrite/schema';
import type { AppwriteAuthUser } from '../src/lib/appwriteClient';
import type { AccountClientLike } from '../src/services/appwriteAuthService';
import {
  createAppwriteDatabaseService,
  type TablesDBLike,
} from '../src/services/appwriteDatabaseService';
import {
  BEST_TIME_GENERAL_DISCLAIMER,
  buildBestTimePrompt,
  buildPlannerActionPrompt,
  buildPlannerActionResponseSchema,
  buildSmartSchedulePrompt,
  isValidPlannerAiAction,
  PLANNER_AI_ACTIONS,
  SMART_SCHEDULE_RESPONSE_SCHEMA,
} from '../server/ai/promptRegistry';
import {
  AiServiceError,
  createServerAiService,
  type GenAiClientLike,
} from '../server/ai/geminiService';
import {
  addMonthsIso,
  buildMonthGridCells,
  buildPlannerItemFromAiSuggestion,
  buildPlannerItemFromIdeaStage5,
  buildPlannerItemFromProject,
  buildWeekGridCells,
  computeCampaignProgress,
  computeWorkloadSummary,
  DEFAULT_SCHEDULING_PREFERENCES,
  duplicatePlannerItem,
  filterPlannerItems,
  getDayWorkloadLevel,
  getEffectivePlannerStatus,
  getStoredPlannerStatus,
  INITIAL_SAMPLE_CAMPAIGNS,
  normalizePlannerItem,
  removeCampaignSafely,
} from '../src/utils/plannerUtils';
import type { PlannerCampaign, PlannerItem } from '../src/types/creatorflow';
import {
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';

function makePlannerItem(overrides: Partial<PlannerItem> = {}): PlannerItem {
  return normalizePlannerItem({
    id: 'plan-test-1',
    projectId: INITIAL_SAMPLE_PROJECTS[0].id,
    title: 'Modular YouTube Studio Walkthrough',
    description: 'Deep dive into desk rigging, lighting, and repeatable templates.',
    objective: 'Grow core subscriber base and drive newsletter signups',
    platform: 'YouTube',
    platformDetail: 'YouTube',
    contentFormat: 'Long-form Video',
    category: 'Creator Operations',
    status: 'In Progress',
    plannerStatus: 'in-progress',
    priority: 'high',
    targetAudience: 'Solo creators',
    campaignId: 'camp-creator-ops',
    cta: 'Grab the studio checklist link in description',
    tags: ['studio', 'youtube'],
    plannedDate: '2026-11-30',
    plannedTime: '14:00',
    timezone: 'UTC+03:00 (Riyadh / Amman / Istanbul)',
    isConfirmedDate: true,
    weekLabel: 'Week 5 · Nov 2026',
    notes: 'Record overhead B-roll first.',
    estimatedMinutes: 120,
    checklist: [
      { id: 'c1', text: 'Finalize hook', completed: true },
      { id: 'c2', text: 'Record A-roll', completed: false },
    ],
    isSampleData: false,
    ...overrides,
  });
}

describe('Stage 5: Prompt Registry & Centralized Planner AI Contracts', () => {
  it('registers all 13 contextual planner AI actions and validates IDs', () => {
    expect(Object.keys(PLANNER_AI_ACTIONS)).toHaveLength(13);
    expect(isValidPlannerAiAction('generate-brief')).toBe(true);
    expect(isValidPlannerAiAction('repurpose-platform')).toBe(true);
    expect(isValidPlannerAiAction('missing-prep-tasks')).toBe(true);
    expect(isValidPlannerAiAction('nonexistent-action')).toBe(false);
  });

  it('builds Smart AI Scheduler prompt with non-destructive existing-items awareness', () => {
    const prompt = buildSmartSchedulePrompt({
      niche: 'Creator workflow systems',
      targetAudience: 'Solo creators',
      platforms: ['YouTube', 'Instagram Reels'],
      postsPerWeek: 3,
      weeksCount: 2,
      startDate: '2026-12-01',
      goals: 'Audience growth',
      language: 'English',
      timezone: 'UTC+03:00 (Riyadh / Amman / Istanbul)',
      existingScheduledItems: [
        {
          title: 'Existing Video Breakdown',
          platform: 'YouTube',
          plannedDate: '2026-12-02',
          plannedTime: '14:00',
          status: 'planned',
        },
      ],
      preferredDays: ['Mon', 'Wed', 'Fri'],
    });
    expect(prompt).toContain('Instagram Reels');
    expect(prompt).toContain('2026-12-02');
    expect(prompt).toContain('NEVER duplicate titles');
    expect(SMART_SCHEDULE_RESPONSE_SCHEMA).toBeDefined();
  });

  it('includes honest non-analytics disclaimer in Best-Time prompt & constants', () => {
    const prompt = buildBestTimePrompt({
      platforms: ['YouTube', 'LinkedIn'],
      timezone: 'UTC+03:00 (Riyadh / Amman / Istanbul)',
      niche: 'Tech education',
      language: 'English',
    });
    expect(prompt.toLowerCase()).toContain('general ai-generated scheduling recommendations');
    expect(prompt.toLowerCase()).toContain('not connected');
    expect(BEST_TIME_GENERAL_DISCLAIMER.toLowerCase()).toContain('general');
    expect(BEST_TIME_GENERAL_DISCLAIMER.toLowerCase()).toContain('not connected');
  });

  it('builds structured schema & prompt for contextual planner actions', () => {
    const prompt = buildPlannerActionPrompt({
      action: 'repurpose-platform',
      item: {
        title: 'AI Editing Breakdown',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        plannedDate: '2026-12-03',
        plannedTime: '14:00',
        status: 'ready',
      },
      targetRepurposePlatform: 'LinkedIn',
      language: 'English',
    });
    expect(prompt).toContain('LinkedIn');
    const schema = buildPlannerActionResponseSchema('repurpose-platform');
    expect(schema).toBeDefined();
  });
});

describe('Stage 5: Centralized Server AI Service (Planner Endpoints)', () => {
  it('enforces strict 503 AI_PROVIDER_NOT_CONFIGURED when API key is missing', async () => {
    const service = createServerAiService({ getApiKey: () => '' });

    await expect(
      service.generateSmartSchedule({
        niche: 'Tech',
        targetAudience: 'Creators',
        platforms: ['YouTube'],
        postsPerWeek: 2,
        weeksCount: 1,
        startDate: '2026-12-01',
        goals: 'Growth',
        language: 'English',
        timezone: 'UTC+00:00 (UTC / London)',
      })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    } satisfies Partial<AiServiceError>);

    await expect(
      service.recommendBestTimes({
        platforms: ['YouTube'],
        timezone: 'UTC+00:00 (UTC / London)',
        niche: 'Tech',
        language: 'English',
      })
    ).rejects.toMatchObject({ code: 'AI_PROVIDER_NOT_CONFIGURED', statusCode: 503 });

    await expect(
      service.runPlannerAction({
        action: 'generate-caption',
        item: {
          title: 'Test',
          platform: 'YouTube',
          contentFormat: 'Long-form Video',
          plannedDate: '2026-12-01',
          plannedTime: '14:00',
          status: 'planned',
        },
        language: 'English',
      })
    ).rejects.toMatchObject({ code: 'AI_PROVIDER_NOT_CONFIGURED', statusCode: 503 });
  });

  it('returns structured schedule suggestions, best-time recommendations with disclaimer, and contextual action output via fake client', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'Balanced 2-week rollout focusing on high-retention tutorials.',
          strategyNotes: ['Space flagship YouTube uploads 48h from short-form cuts.'],
          gapFindings: ['No newsletter companion scheduled on Friday.'],
          repurposingOpportunities: ['Slice mic gain test into 45s vertical Reel.'],
          workloadAssessment: 'Comfortable pace within 3 posts/week target.',
          suggestions: [
            {
              title: 'Studio Audio Chain Breakdown',
              description: 'Walk through mic gain staging and EQ presets.',
              platform: 'YouTube',
              contentFormat: 'Long-form Video',
              plannedDate: '2026-12-02',
              plannedTime: '14:00',
              objective: 'Drive long-form watch time',
              priority: 'high',
              cta: 'Download the preset checklist',
              tags: ['audio', 'youtube'],
              estimatedMinutes: 120,
              checklist: ['Script intro', 'Record A/B mic samples'],
              rationale: 'Anchors the week with flagship searchable content.',
            },
          ],
        }),
        usageMetadata: { promptTokenCount: 180, candidatesTokenCount: 220, totalTokenCount: 400 },
      } as GenerateContentResponse)
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'General weekday posting windows aligned with commuter & lunch peaks.',
          recommendations: [
            {
              platform: 'YouTube',
              recommendedDays: ['Tue', 'Thu'],
              primaryTimeRange: '14:00–16:00',
              suggestedTime24h: '14:00',
              secondaryTimeRange: '18:00–20:00',
              rationale: 'Allows indexing before evening viewing peak.',
              cadenceTip: 'Publish 1 flagship video weekly.',
            },
          ],
        }),
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 160, totalTokenCount: 280 },
      } as GenerateContentResponse)
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'Generated punchy caption & hashtags.',
          primaryText:
            'Stop rebuilding your studio from scratch every week. Here is the 3-step template.',
          items: [
            {
              title: 'Primary Caption',
              body: 'Stop rebuilding your studio from scratch every week.',
            },
          ],
          hashtags: ['#CreatorFlow', '#VideoProduction'],
          suggestedCta: 'Comment CHECKLIST for the setup doc.',
          checklistItems: ['Verify safe caption margins', 'Pin resource comment'],
        }),
        usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 110, totalTokenCount: 210 },
      } as GenerateContentResponse);

    const fakeClient: GenAiClientLike = {
      models: {
        generateContent,
        generateContentStream: vi.fn(),
      },
    };

    const service = createServerAiService({
      getApiKey: () => 'test-key',
      createClient: () => fakeClient,
    });

    const scheduleRes = await service.generateSmartSchedule({
      niche: 'Studio Gear',
      targetAudience: 'Solo creators',
      platforms: ['YouTube'],
      postsPerWeek: 2,
      weeksCount: 2,
      startDate: '2026-12-01',
      goals: 'Watch time',
      language: 'English',
      timezone: 'UTC+03:00 (Riyadh / Amman / Istanbul)',
    });
    expect(scheduleRes.suggestions).toHaveLength(1);
    expect(scheduleRes.suggestions[0].title).toBe('Studio Audio Chain Breakdown');
    expect(scheduleRes.usage.totalTokens).toBe(400);

    const bestTimeRes = await service.recommendBestTimes({
      platforms: ['YouTube'],
      timezone: 'UTC+03:00 (Riyadh / Amman / Istanbul)',
      niche: 'Studio Gear',
      language: 'English',
    });
    expect(bestTimeRes.disclaimer).toBe(BEST_TIME_GENERAL_DISCLAIMER);
    expect(bestTimeRes.dataSource).toBe('ai-general-guidance');
    expect(bestTimeRes.recommendations[0].suggestedTime24h).toBe('14:00');

    const actionRes = await service.runPlannerAction({
      action: 'generate-caption',
      item: {
        title: 'Studio Audio Chain Breakdown',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        plannedDate: '2026-12-02',
        plannedTime: '14:00',
        status: 'planned',
      },
      language: 'English',
    });
    expect(actionRes.primaryText).toContain('3-step template');
    expect(actionRes.hashtags).toContain('#CreatorFlow');
  });
});

describe('Stage 5: Planner Utilities, Calendar Math, Workload & Safe Campaign Deletion', () => {
  it('derives overdue status accurately without marking published or cancelled items overdue', () => {
    const today = '2026-11-29';
    expect(
      getEffectivePlannerStatus(
        { status: 'Draft', plannerStatus: 'planned', plannedDate: '2026-11-25' },
        today
      )
    ).toBe('overdue');
    expect(
      getEffectivePlannerStatus(
        { status: 'Published', plannerStatus: 'published', plannedDate: '2026-11-20' },
        today
      )
    ).toBe('published');
    expect(
      getEffectivePlannerStatus(
        { status: 'Draft', plannerStatus: 'cancelled', plannedDate: '2026-11-20' },
        today
      )
    ).toBe('cancelled');
    expect(
      getEffectivePlannerStatus(
        { status: 'Ready to Publish', plannerStatus: 'ready', plannedDate: '2026-12-02' },
        today
      )
    ).toBe('ready');
  });

  it('builds timezone-safe month & week grids and clamps month rollover cleanly', () => {
    expect(addMonthsIso('2026-01-31', 1)).toBe('2026-02-28');
    const monthCells = buildMonthGridCells('2026-11-15', true, '2026-11-29');
    expect(monthCells.length === 35 || monthCells.length === 42).toBe(true);
    expect(monthCells[0].weekdayLabel).toBe('Mon');
    expect(monthCells.some((c) => c.dateStr === '2026-11-29' && c.isToday)).toBe(true);

    const sunWeek = buildWeekGridCells('2026-11-29', false, '2026-11-29');
    expect(sunWeek).toHaveLength(7);
    expect(sunWeek[0].weekdayLabel).toBe('Sun');
  });

  it('filters items by search, extended platformDetail, overdue status, campaign, and archive state', () => {
    const items = [
      makePlannerItem({
        id: 'p1',
        title: 'Reels Hook Lab',
        platform: 'Instagram',
        platformDetail: 'Instagram Reels',
        plannedDate: '2026-11-20',
        plannerStatus: 'planned',
        campaignId: 'camp-shorts-sprint',
      }),
      makePlannerItem({
        id: 'p2',
        title: 'Archived Webinar',
        isArchived: true,
      }),
    ];

    const overdueReels = filterPlannerItems(items, {
      platform: 'Instagram Reels',
      status: 'overdue',
      campaignId: 'camp-shorts-sprint',
      todayIso: '2026-11-29',
    });
    expect(overdueReels).toHaveLength(1);
    expect(overdueReels[0].id).toBe('p1');

    const archivedOnly = filterPlannerItems(items, {
      showArchived: true,
      todayIso: '2026-11-29',
    });
    expect(archivedOnly).toHaveLength(1);
    expect(archivedOnly[0].id).toBe('p2');
  });

  it('computes workload summary, overload dates, and pipeline queues', () => {
    const items = [
      makePlannerItem({ id: 'w1', plannedDate: '2026-12-01', plannerStatus: 'planned', projectId: undefined }),
      makePlannerItem({ id: 'w2', plannedDate: '2026-12-01', plannerStatus: 'in-progress' }),
      makePlannerItem({ id: 'w3', plannedDate: '2026-12-01', plannerStatus: 'ready', isConfirmedDate: false }),
      makePlannerItem({ id: 'w4', plannedDate: '2026-11-20', plannerStatus: 'planned', projectId: undefined }),
    ];
    const summary = computeWorkloadSummary({
      plannerItems: items,
      projects: INITIAL_SAMPLE_PROJECTS,
      anchorDateIso: '2026-12-01',
      todayIso: '2026-11-29',
      preferences: { ...DEFAULT_SCHEDULING_PREFERENCES, dailyMaxItems: 2, weeklyCapacityTarget: 2 },
    });

    expect(summary.plannedThisWeek).toBe(3);
    expect(summary.overloadedDates).toHaveLength(1);
    expect(summary.overloadedDates[0].date).toBe('2026-12-01');
    expect(summary.overdueItems).toHaveLength(1);
    expect(summary.readyToPublishItems).toHaveLength(1);
    expect(summary.needsScriptItems.length).toBeGreaterThanOrEqual(1);
    expect(getDayWorkloadLevel(3, 2)).toBe('overloaded');
  });

  it('deletes a campaign SAFELY without ever deleting linked planner items', () => {
    const campaigns: PlannerCampaign[] = [...INITIAL_SAMPLE_CAMPAIGNS];
    const items = [
      makePlannerItem({ id: 'keep-1', campaignId: 'camp-creator-ops' }),
      makePlannerItem({ id: 'keep-2', campaignId: 'camp-shorts-sprint' }),
    ];

    const res = removeCampaignSafely(campaigns, items, 'camp-creator-ops');
    expect(res.campaigns.some((c) => c.id === 'camp-creator-ops')).toBe(false);
    expect(res.plannerItems).toHaveLength(2);
    expect(res.plannerItems.find((i) => i.id === 'keep-1')?.campaignId).toBeNull();
    expect(res.plannerItems.find((i) => i.id === 'keep-2')?.campaignId).toBe('camp-shorts-sprint');
    expect(res.unassignedCount).toBe(1);

    const progress = computeCampaignProgress(campaigns[1], res.plannerItems);
    expect(progress.total).toBe(1);
  });

  it('duplicates items and builds planner items from projects, ideas, and AI suggestions', () => {
    const src = makePlannerItem();
    const copy = duplicatePlannerItem(src);
    expect(copy.id).not.toBe(src.id);
    expect(copy.title).toContain('(Copy)');
    expect(copy.plannerStatus).toBe('planned');
    expect(copy.checklist?.every((c) => !c.completed)).toBe(true);

    const fromProj = buildPlannerItemFromProject(INITIAL_SAMPLE_PROJECTS[0], {
      plannedDate: '2026-12-10',
      mode: 'script',
    });
    expect(fromProj.projectId).toBe(INITIAL_SAMPLE_PROJECTS[0].id);
    expect(fromProj.plannedDate).toBe('2026-12-10');

    const fromIdea = buildPlannerItemFromIdeaStage5(INITIAL_SAMPLE_IDEAS[0], {
      plannedDate: '2026-12-12',
    });
    expect(fromIdea.ideaId).toBe(INITIAL_SAMPLE_IDEAS[0].id);

    const fromAi = buildPlannerItemFromAiSuggestion(
      {
        title: 'AI Repurposed Reel',
        description: 'Fast 45s tip',
        platform: 'Instagram Reels',
        contentFormat: 'Short-form Vertical',
        plannedDate: '2026-12-15',
        plannedTime: '18:00',
        objective: 'Reach new viewers',
        priority: 'high',
        cta: 'Save for later',
        tags: ['reels'],
        estimatedMinutes: 45,
        checklist: ['Export 9:16'],
        rationale: 'Matches peak evening window',
      },
      { timezone: DEFAULT_SCHEDULING_PREFERENCES.timezone, index: 0 }
    );
    expect(fromAi.platformDetail).toBe('Instagram Reels');
    expect(fromAi.platform).toBe('Instagram');
  });
});

describe('Stage 5: Zero-Migration Appwrite Persistence Round-Trip', () => {
  function createInMemoryTablesDb() {
    const store = new Map<string, Map<string, Models.DefaultRow>>();
    const ensureTable = (tableId: string) => {
      if (!store.has(tableId)) store.set(tableId, new Map());
      return store.get(tableId)!;
    };

    const tablesDB: TablesDBLike = {
      listRows: (async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
      }: {
        databaseId: string;
        tableId: string;
      }) => {
        const rows = Array.from(ensureTable(tableId).values()) as unknown as Row[];
        return { rows, total: rows.length };
      }) as TablesDBLike['listRows'],
      getRow: (async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        rowId,
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
      }) => {
        const row = ensureTable(tableId).get(rowId);
        if (!row) throw new Error('Not found');
        return row as unknown as Row;
      }) as TablesDBLike['getRow'],
      createRow: (async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        rowId,
        data,
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
        data: Record<string, unknown>;
      }) => {
        const row = {
          $id: rowId,
          $tableId: tableId,
          $databaseId: 'db',
          $createdAt: '2026-11-29T00:00:00Z',
          $updatedAt: '2026-11-29T00:00:00Z',
          $permissions: [],
          $sequence: '1',
          ...data,
        } as unknown as Models.DefaultRow;
        ensureTable(tableId).set(rowId, row);
        return row as unknown as Row;
      }) as TablesDBLike['createRow'],
      updateRow: (async <Row extends Models.Row = Models.DefaultRow>({
        tableId,
        rowId,
        data,
      }: {
        databaseId: string;
        tableId: string;
        rowId: string;
        data?: Record<string, unknown>;
      }) => {
        const existing =
          ensureTable(tableId).get(rowId) || ({ $id: rowId } as Models.DefaultRow);
        const updated = { ...existing, ...(data || {}) } as Models.DefaultRow;
        ensureTable(tableId).set(rowId, updated);
        return updated as unknown as Row;
      }) as TablesDBLike['updateRow'],
      deleteRow: vi.fn(async ({ tableId, rowId }) => {
        ensureTable(tableId).delete(rowId);
      }),
    };

    const fakeUser: AppwriteAuthUser = {
      $id: 'user-stage5-owner',
      email: 'creator@example.com',
      name: 'Stage 5 Creator',
      emailVerification: true,
      registration: '2026-11-01T00:00:00Z',
      status: true,
    };
    const account: AccountClientLike = {
      get: vi.fn(async () => fakeUser),
      create: vi.fn(),
      createEmailPasswordSession: vi.fn(),
      createOAuth2Session: vi.fn(),
      deleteSession: vi.fn(),
    };

    const service = createAppwriteDatabaseService({
      tablesDB,
      account,
      databaseId: 'creatorflow_db',
    });

    return { service, store };
  }

  it('round-trips extended Stage 5 PlannerItem fields & decodes legacy plain-text notes cleanly', async () => {
    const { service, store } = createInMemoryTablesDb();

    const richItem = makePlannerItem({
      id: 'plan-custom-1',
      projectId: 'local-only-proj-999',
      platform: 'Instagram',
      platformDetail: 'Instagram Reels',
      plannerStatus: 'cancelled',
      status: 'Draft',
      campaignId: 'camp-shorts-sprint',
      priority: 'urgent',
      tags: ['reels', 'hook'],
      notes: 'Keep pacing under 45 seconds.',
      checklist: [{ id: 'chk-a', text: 'Burn captions', completed: true }],
    });

    await service.upsertPlannerItem(richItem, richItem.id);
    const items = await service.listPlannerItems();
    expect(items).toHaveLength(1);
    expect(items[0].platformDetail).toBe('Instagram Reels');
    expect(items[0].plannerStatus).toBe('cancelled');
    expect(items[0].campaignId).toBe('camp-shorts-sprint');
    expect(items[0].projectId).toBe('local-only-proj-999');
    expect(items[0].notes).toBe('Keep pacing under 45 seconds.');
    expect(items[0].checklist).toHaveLength(1);
    expect(items[0].checklist?.[0].completed).toBe(true);

    // Inject a legacy row with plain-text notes
    store.get(CREATORFLOW_TABLES.PLANNER_ITEMS)!.set('legacy-plan-1', {
      $id: 'legacy-plan-1',
      user_id: 'user-stage5-owner',
      title: 'Legacy Plain Plan',
      objective: 'Old goal',
      platform: 'YouTube',
      content_format: 'Long-form Video',
      status: 'Ready to Publish',
      planned_date: '2026-10-30',
      planned_time: '10:00',
      is_confirmed_date: true,
      week_label: 'Week 4 · Oct 2026',
      notes: 'Simple legacy plain text note.',
      is_sample_data: false,
    } as unknown as Models.DefaultRow);

    const allItems = await service.listPlannerItems();
    const legacy = allItems.find((i) => i.id === 'legacy-plan-1');
    expect(legacy).toBeDefined();
    expect(legacy?.notes).toBe('Simple legacy plain text note.');
    expect(getStoredPlannerStatus(legacy!)).toBe('ready');
  });

  it('round-trips plannerCampaigns & plannerPrefs inside user_settings without polluting settings.defaults', async () => {
    const { service } = createInMemoryTablesDb();

    await service.upsertUserSettings(INITIAL_USER_SETTINGS, {
      plannerCampaigns: INITIAL_SAMPLE_CAMPAIGNS,
      plannerPrefs: {
        ...DEFAULT_SCHEDULING_PREFERENCES,
        weeklyCapacityTarget: 6,
        dailyMaxItems: 3,
      },
    });

    const loaded = await service.getUserSettingsRow();
    expect(loaded).not.toBeNull();
    expect(loaded?.plannerCampaigns).toHaveLength(INITIAL_SAMPLE_CAMPAIGNS.length);
    expect(loaded?.plannerPrefs?.weeklyCapacityTarget).toBe(6);
    expect(loaded?.plannerPrefs?.dailyMaxItems).toBe(3);

    // Ensure internal underscore metadata keys never leak into settings.defaults
    const defaultKeys = Object.keys(
      loaded!.settings.defaults as unknown as Record<string, unknown>
    );
    expect(defaultKeys).not.toContain('_plannerCampaigns');
    expect(defaultKeys).not.toContain('_plannerPrefs');
  });
});
