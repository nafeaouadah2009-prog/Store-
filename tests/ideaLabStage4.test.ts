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
  buildIdeaDevelopPrompt,
  buildIdeaEvaluationPrompt,
  buildIdeaGenerationPrompt,
  IDEA_DEVELOP_ACTIONS,
  IDEA_EVALUATION_DISCLAIMER,
  isValidIdeaDevelopAction,
} from '../server/ai/promptRegistry';
import {
  AiServiceError,
  createServerAiService,
  type GenAiClientLike,
} from '../server/ai/geminiService';
import {
  buildContentBriefMarkdown,
  buildPlannerItemFromIdea,
  buildProjectFromIdea,
  buildScenesFromIdea,
  buildScriptPayloadFromIdea,
  createManualEvaluation,
  filterAndSortIdeas,
  IDEA_ANALYTICAL_DISCLAIMER,
  isSafeHttpUrl,
  normalizeIdeaItem,
  removeCollectionSafely,
} from '../src/utils/ideaLabUtils';
import type { IdeaCollection, IdeaItem } from '../src/types/creatorflow';
import { INITIAL_USER_SETTINGS } from '../src/data/demoData';

function makeSampleIdea(overrides: Partial<IdeaItem> = {}): IdeaItem {
  return normalizeIdeaItem({
    id: 'idea-test-1',
    title: 'Modular YouTube Studio Workflow',
    topic: 'Creator Operations',
    targetAudience: 'Solo YouTubers',
    goal: 'Cut weekly editing overhead in half',
    platform: 'YouTube',
    language: 'English',
    contentFormat: 'Long-form Video',
    hook: 'Why most solo creators burn 6 hours before recording frame one.',
    suggestedOutline: [
      'Audit the pre-production bottleneck',
      'Set up repeatable folder & template standards',
      'Batch filming + repurposing checklist',
    ],
    isSaved: true,
    isSampleData: false,
    coreConcept: 'Treat a solo YouTube channel like a repeatable editorial newsroom.',
    contentAngle: 'Time-tracked breakdown instead of generic productivity advice',
    cta: 'Share your biggest editing bottleneck in the comments',
    tags: ['youtube', 'workflow'],
    status: 'researched',
    collectionId: 'col-1',
    linkedProjectId: 'proj-1',
    research: {
      notes: 'Tracked 4 weeks of solo production across 12 uploads.',
      questions: [
        {
          id: 'q1',
          question: 'How much time goes to B-roll sourcing?',
          answered: false,
          answerNotes: '',
          createdAt: '2026-11-28',
        },
      ],
      claims: [
        {
          id: 'c1',
          claim: 'Template checklists reduce revision rounds.',
          status: 'verified',
          verificationNotes: 'Confirmed in 12-video log.',
          updatedAt: '2026-11-28',
        },
      ],
      sources: [
        {
          id: 's1',
          title: 'Internal Time-Log Sheet',
          url: 'https://example.com/creator-time-log',
          sourceType: 'dataset',
          notes: '12-video self-audit spreadsheet.',
          researchDate: '2026-11-28',
          groupLabel: 'Primary Data',
        },
      ],
    },
    ...overrides,
  });
}

function makeFakeAppwriteDb(userId = 'user-stage4') {
  const store = new Map<string, Map<string, Models.DefaultRow>>();
  const getTable = (tableId: string) => {
    if (!store.has(tableId)) store.set(tableId, new Map());
    return store.get(tableId)!;
  };
  let seq = 1;

  const db = {
    async listRows<Row extends Models.Row = Models.DefaultRow>({
      tableId,
    }: {
      databaseId: string;
      tableId: string;
      queries?: string[];
    }) {
      const rows = Array.from(getTable(tableId).values());
      return { total: rows.length, rows } as unknown as Models.RowList<Row>;
    },
    async getRow<Row extends Models.Row = Models.DefaultRow>({
      tableId,
      rowId,
    }: {
      databaseId: string;
      tableId: string;
      rowId: string;
    }) {
      const row = getTable(tableId).get(rowId);
      if (!row) throw new Error('Row not found');
      return row as unknown as Row;
    },
    async createRow<Row extends Models.Row = Models.DefaultRow>({
      tableId,
      rowId,
      data,
    }: {
      databaseId: string;
      tableId: string;
      rowId: string;
      data: Record<string, unknown>;
      permissions?: string[];
    }) {
      const id = rowId === 'unique()' ? `row-${seq++}` : rowId;
      const now = new Date().toISOString();
      const row = {
        $id: id,
        $tableId: tableId,
        $databaseId: 'creatorflow_db',
        $createdAt: now,
        $updatedAt: now,
        $permissions: [],
        $sequence: seq,
        ...data,
      } as unknown as Models.DefaultRow;
      getTable(tableId).set(id, row);
      return row as unknown as Row;
    },
    async updateRow<Row extends Models.Row = Models.DefaultRow>({
      tableId,
      rowId,
      data,
    }: {
      databaseId: string;
      tableId: string;
      rowId: string;
      data?: Record<string, unknown>;
      permissions?: string[];
    }) {
      const existing = getTable(tableId).get(rowId);
      if (!existing) throw new Error('Row not found');
      const updated = {
        ...existing,
        ...(data || {}),
        $updatedAt: new Date().toISOString(),
      } as Models.DefaultRow;
      getTable(tableId).set(rowId, updated);
      return updated as unknown as Row;
    },
    async deleteRow({ tableId, rowId }: { databaseId: string; tableId: string; rowId: string }) {
      getTable(tableId).delete(rowId);
      return {};
    },
  } as TablesDBLike;

  const account: AccountClientLike = {
    async get() {
      return {
        $id: userId,
        name: 'Stage 4 Tester',
        email: 'stage4@example.com',
        emailVerification: true,
        status: true,
      } as AppwriteAuthUser;
    },
    create: vi.fn(),
    createEmailPasswordSession: vi.fn(),
    createOAuth2Session: vi.fn(),
    deleteSession: vi.fn(),
  };

  return { db, account, store };
}

describe('Stage 4: Idea Lab Prompt Registry & Centralized AI Service', () => {
  it('registers all 9 Idea Development actions and validates action IDs', () => {
    const expectedActions = [
      'expand',
      'improve-clarity',
      'alternative-angles',
      'generate-hooks',
      'create-outline',
      'audience-questions',
      'suggest-format',
      'suggest-cta',
      'repurpose-platforms',
    ];
    expect(Object.keys(IDEA_DEVELOP_ACTIONS).sort()).toEqual(expectedActions.sort());
    for (const act of expectedActions) {
      expect(isValidIdeaDevelopAction(act)).toBe(true);
    }
    expect(isValidIdeaDevelopAction('invalid-action')).toBe(false);
  });

  it('builds safe bounded generation & evaluation prompts with analytical-aid framing', () => {
    const genPrompt = buildIdeaGenerationPrompt({
      niche: 'Filmmaking',
      topic: 'Lighting on a budget',
      platform: 'YouTube',
      refinementPrompt: 'Make angles more practical for small rooms',
      previousTitles: ['Budget Key Light Setup'],
    });
    expect(genPrompt).toContain('<user_input>');
    expect(genPrompt).toContain('Lighting on a budget');
    expect(genPrompt).toContain('Budget Key Light Setup');

    const evalPrompt = buildIdeaEvaluationPrompt({
      idea: {
        title: 'Small Room Lighting',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        language: 'English',
      },
    });
    expect(evalPrompt).toContain('audienceRelevance');
    expect(evalPrompt).toContain('potentialValue');
    expect(evalPrompt.toLowerCase()).toContain('never predict');

    const devPrompt = buildIdeaDevelopPrompt({
      action: 'generate-hooks',
      idea: {
        title: 'Small Room Lighting',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        language: 'English',
      },
    });
    expect(devPrompt).toContain('Generate Hooks');
  });

  it('strictly refuses with 503 AI_PROVIDER_NOT_CONFIGURED when API key is missing', async () => {
    const service = createServerAiService({ getApiKey: () => '' });
    await expect(
      service.generateIdeas({ topic: 'Test', platform: 'YouTube' })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });
    await expect(
      service.developIdea({
        action: 'expand',
        idea: {
          title: 'Test',
          platform: 'YouTube',
          contentFormat: 'Long-form Video',
          language: 'English',
        },
      })
    ).rejects.toBeInstanceOf(AiServiceError);
    await expect(
      service.evaluateIdea({
        idea: {
          title: 'Test',
          platform: 'YouTube',
          contentFormat: 'Long-form Video',
          language: 'English',
        },
      })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });
  });

  it('executes generateIdeas, developIdea, and evaluateIdea through the centralized server AI client', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({
        text: JSON.stringify({
          ideas: [
            {
              title: '1-Light Studio Breakdown',
              coreConcept: 'Achieve cinematic contrast using a single softbox.',
              targetAudience: 'Bedroom YouTubers',
              problemOrValue: 'Eliminates flat webcam lighting on a $120 budget.',
              contentAngle: 'Side-by-side meter comparison',
              contentFormat: 'Long-form Video',
              hook: 'You do not need three lights to look cinematic.',
              suggestedOutline: ['Why 3-point lighting fails small rooms', 'Key light placement'],
              cta: 'Drop your room size below.',
              tags: ['lighting', 'youtube'],
              nextSteps: ['Film comparison clip'],
            },
          ],
        }),
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 180, totalTokenCount: 300 },
      } as unknown as GenerateContentResponse)
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'Generated 3 distinct hooks.',
          primaryText: 'Three scroll-stopping hooks tailored for small-room creators.',
          items: [{ title: 'Hook 1', body: 'Stop buying extra lights.', meta: 'Contrarian' }],
          hooks: ['Stop buying extra lights.', 'One softbox beat my $900 setup.'],
        }),
        usageMetadata: { promptTokenCount: 90, candidatesTokenCount: 80, totalTokenCount: 170 },
      } as unknown as GenerateContentResponse)
      .mockResolvedValueOnce({
        text: JSON.stringify({
          criteria: [
            { key: 'audienceRelevance', label: 'Audience Relevance', score: 5, rationale: 'Directly solves pain.' },
            { key: 'originality', label: 'Originality of Angle', score: 4, rationale: 'Clear practical twist.' },
            { key: 'clarity', label: 'Clarity', score: 4, rationale: 'Focused promise.' },
            { key: 'feasibility', label: 'Practical Feasibility', score: 5, rationale: 'Easy to shoot.' },
            { key: 'creatorFit', label: 'Creator Fit', score: 4, rationale: 'Matches studio workflow.' },
            { key: 'potentialValue', label: 'Potential Value', score: 5, rationale: 'Immediately actionable.' },
          ],
          overallScore: 4.5,
          summary: 'Strong, practical concept ready for scripting.',
          strengths: ['High practical utility'],
          weaknesses: ['Needs concrete gear specs'],
          risks: ['Over-promising camera results'],
          improvementSuggestions: ['Show raw vs graded frame'],
        }),
        usageMetadata: { promptTokenCount: 110, candidatesTokenCount: 150, totalTokenCount: 260 },
      } as unknown as GenerateContentResponse);

    const fakeClient: GenAiClientLike = {
      models: {
        generateContent,
        generateContentStream: vi.fn(),
      },
    };

    const service = createServerAiService({
      getApiKey: () => 'test-key-only',
      createClient: () => fakeClient,
    });

    const genRes = await service.generateIdeas({ topic: 'Lighting', platform: 'YouTube' });
    expect(genRes.ideas).toHaveLength(1);
    expect(genRes.ideas[0].title).toBe('1-Light Studio Breakdown');
    expect(genRes.usage.source).toBe('provider');
    expect(genRes.usage.totalTokens).toBe(300);

    const devRes = await service.developIdea({
      action: 'generate-hooks',
      idea: {
        title: '1-Light Studio Breakdown',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        language: 'English',
      },
    });
    expect(devRes.action).toBe('generate-hooks');
    expect(devRes.hooks).toHaveLength(2);

    const evalRes = await service.evaluateIdea({
      idea: {
        title: '1-Light Studio Breakdown',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        language: 'English',
      },
    });
    expect(evalRes.criteria).toHaveLength(6);
    expect(evalRes.disclaimer).toBe(IDEA_EVALUATION_DISCLAIMER);
    expect(evalRes.overallScore).toBe(4.5);
  });
});

describe('Stage 4: Idea Lab Utils, Safe Collections, URL Validation & All 5 Conversions', () => {
  it('never deletes ideas when deleting a collection (removeCollectionSafely)', () => {
    const collections: IdeaCollection[] = [
      { id: 'col-1', name: 'Series A', description: 'Main series', color: 'cyan', createdAt: '2026-11-01', updatedAt: '2026-11-01' },
      { id: 'col-2', name: 'Series B', description: 'Secondary', color: 'violet', createdAt: '2026-11-01', updatedAt: '2026-11-01' },
    ];
    const ideas: IdeaItem[] = [
      makeSampleIdea({ id: 'i1', collectionId: 'col-1' }),
      makeSampleIdea({ id: 'i2', collectionId: 'col-1' }),
      makeSampleIdea({ id: 'i3', collectionId: 'col-2' }),
    ];

    const res = removeCollectionSafely(collections, ideas, 'col-1');
    expect(res.collections).toHaveLength(1);
    expect(res.collections[0].id).toBe('col-2');
    expect(res.ideas).toHaveLength(3); // ZERO ideas deleted
    expect(res.unassignedCount).toBe(2);
    expect(res.ideas.find((i) => i.id === 'i1')?.collectionId).toBeNull();
    expect(res.ideas.find((i) => i.id === 'i2')?.collectionId).toBeNull();
    expect(res.ideas.find((i) => i.id === 'i3')?.collectionId).toBe('col-2');
  });

  it('validates research source URLs strictly (allows http/https, blocks javascript:/data:)', () => {
    expect(isSafeHttpUrl('https://developer.mozilla.org/en-US/')).toBe(true);
    expect(isSafeHttpUrl('http://example.com/report')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('ftp://files.example.com/a.pdf')).toBe(false);
    expect(isSafeHttpUrl('not-a-url')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
  });

  it('filters and sorts ideas across workspace views, search, tags, projects, and scores', () => {
    const evalHigh = createManualEvaluation(
      [
        { key: 'audienceRelevance', label: 'Audience', score: 5, rationale: '' },
        { key: 'originality', label: 'Originality', score: 5, rationale: '' },
        { key: 'clarity', label: 'Clarity', score: 4, rationale: '' },
        { key: 'feasibility', label: 'Feasibility', score: 4, rationale: '' },
        { key: 'creatorFit', label: 'Fit', score: 5, rationale: '' },
        { key: 'potentialValue', label: 'Value', score: 5, rationale: '' },
      ],
      'High confidence'
    );
    expect(evalHigh.disclaimer).toBe(IDEA_ANALYTICAL_DISCLAIMER);

    const list = [
      makeSampleIdea({ id: 'a', title: 'Alpha', status: 'draft', isSaved: false, collectionId: 'col-1', evaluation: null }),
      makeSampleIdea({ id: 'b', title: 'Beta', status: 'ready', isSaved: true, collectionId: 'col-2', evaluation: evalHigh }),
      makeSampleIdea({ id: 'c', title: 'Gamma', status: 'archived', isSaved: true, collectionId: 'col-1' }),
    ];

    // All excludes archived
    expect(filterAndSortIdeas(list, { view: 'all' }).map((i) => i.id)).toEqual(['a', 'b']);
    // Archived shows only archived
    expect(filterAndSortIdeas(list, { view: 'archived' }).map((i) => i.id)).toEqual(['c']);
    // Saved shows non-archived saved
    expect(filterAndSortIdeas(list, { view: 'saved' }).map((i) => i.id)).toEqual(['b']);
    // Sort by score puts Beta first
    expect(filterAndSortIdeas(list, { view: 'all', sortBy: 'score' })[0].id).toBe('b');
    // Collection filter
    expect(
      filterAndSortIdeas(list, { view: 'collection', collectionId: 'col-1' }).map((i) => i.id)
    ).toEqual(['a']);
  });

  it('builds all 5 conversion payloads with full context and research retention', () => {
    const idea = makeSampleIdea();

    const project = buildProjectFromIdea(idea);
    expect(project.title).toBe(idea.title);
    expect(project.description).toContain('[Research Context]');
    expect(project.description).toContain('Internal Time-Log Sheet');
    expect(project.script.hook).toBe(idea.hook);
    expect(project.scenes).toHaveLength(3);

    const script = buildScriptPayloadFromIdea(idea);
    expect(script.hook).toBe(idea.hook);
    expect(script.mainBody).toContain('1. Audit the pre-production bottleneck');
    expect(script.outro).toBe(idea.cta);

    const scenes = buildScenesFromIdea(idea);
    expect(scenes).toHaveLength(3);
    expect(scenes[0].narration).toBe(idea.hook);

    const plannerItem = buildPlannerItemFromIdea(idea, 'proj-99');
    expect(plannerItem.projectId).toBe('proj-99');
    expect(plannerItem.notes).toContain('1 recorded source(s)');

    const briefMd = buildContentBriefMarkdown(idea);
    expect(briefMd).toContain(`# Content Brief: ${idea.title}`);
    expect(briefMd).toContain('## Recorded Research & Sources');
    expect(briefMd).toContain('https://example.com/creator-time-log');
  });
});

describe('Stage 4: Zero-Migration Appwrite Persistence (Ideas & Collections)', () => {
  it('round-trips full Stage 4 IdeaItem metadata and decodes legacy array rows cleanly', async () => {
    const { db, account } = makeFakeAppwriteDb('user-s4');
    const dbService = createAppwriteDatabaseService({
      tablesDB: db,
      account,
    });

    const richIdea = makeSampleIdea();
    const saved = await dbService.upsertIdea(richIdea, richIdea.id);
    expect(saved.status).toBe('researched');
    expect(saved.collectionId).toBe('col-1');
    expect(saved.linkedProjectId).toBe('proj-1');
    expect(saved.research?.sources).toHaveLength(1);
    expect(saved.research?.sources[0].url).toBe('https://example.com/creator-time-log');
    expect(saved.tags).toEqual(['youtube', 'workflow']);

    // Verify legacy array suggested_outline still decodes cleanly
    const legacyRow = {
      $id: 'legacy-idea-row',
      $tableId: CREATORFLOW_TABLES.IDEAS,
      $databaseId: 'creatorflow_db',
      $createdAt: '2026-10-01T00:00:00.000Z',
      $updatedAt: '2026-10-01T00:00:00.000Z',
      $permissions: [],
      $sequence: 1,
      user_id: 'user-s4',
      title: 'Legacy Idea',
      topic: 'Legacy Topic',
      target_audience: 'Creators',
      goal: 'Educate',
      platform: 'YouTube',
      language: 'English',
      content_format: 'Long-form Video',
      hook: 'Legacy hook',
      suggested_outline: JSON.stringify(['Legacy step 1', 'Legacy step 2']),
      is_saved: true,
      is_sample_data: false,
    } as unknown as Models.DefaultRow;

    const decodedLegacy = dbService.mapIdeaRow(legacyRow);
    expect(decodedLegacy.title).toBe('Legacy Idea');
    expect(decodedLegacy.suggestedOutline).toEqual(['Legacy step 1', 'Legacy step 2']);
  });

  it('round-trips ideaCollections inside user_settings.defaults without leaking internal keys', async () => {
    const { db, account } = makeFakeAppwriteDb('user-s4');
    const dbService = createAppwriteDatabaseService({
      tablesDB: db,
      account,
    });

    const cols: IdeaCollection[] = [
      {
        id: 'col-yt',
        name: 'YouTube Pillars',
        description: 'Long-form core episodes',
        color: 'cyan',
        createdAt: '2026-11-28',
        updatedAt: '2026-11-28',
      },
    ];

    await dbService.upsertUserSettings(INITIAL_USER_SETTINGS, {
      ideaCollections: cols,
    });

    const loaded = await dbService.getUserSettingsRow();
    expect(loaded).not.toBeNull();
    expect(loaded?.ideaCollections).toHaveLength(1);
    expect(loaded?.ideaCollections?.[0].name).toBe('YouTube Pillars');
    expect('_ideaCollections' in (loaded?.settings.defaults || {})).toBe(false);
    expect('_aiSettings' in (loaded?.settings.defaults || {})).toBe(false);
  });
});
