import { describe, expect, it } from 'vitest';
import type { Models } from 'appwrite';
import { CREATORFLOW_TABLES } from '../appwrite/schema';
import type { AppwriteAuthUser } from '../src/lib/appwriteClient';
import type { AccountClientLike } from '../src/services/appwriteAuthService';
import {
  createAppwriteDatabaseService,
  type TablesDBLike,
} from '../src/services/appwriteDatabaseService';
import type {
  IdeaItem,
  MediaAsset,
  PlannerItem,
  Project,
} from '../src/types/creatorflow';
import {
  computeProjectCompletion,
  deriveWorkspaceActivity,
  evaluateProjectWorkflow,
  getProjectAssociations,
  normalizeTags,
  parseTagsInput,
} from '../src/utils/projectMetrics';

function makeMinimalProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'proj-test-1',
    title: 'Brand New Concept',
    description: '',
    projectType: 'Explainer',
    targetAudience: '',
    objective: '',
    primaryPlatform: 'YouTube',
    contentFormat: 'Long-form Video',
    language: 'English',
    tone: 'Clear',
    targetDuration: '03:00',
    aspectRatio: '16:9',
    status: 'Draft',
    workflowStage: 'Idea',
    targetDate: '',
    createdAt: '2026-11-28',
    updatedAt: '2026-11-28',
    draftCount: 1,
    completionPercent: 0,
    thumbnailGradient: 'from-violet-600/40 via-indigo-900/50 to-cyan-600/30',
    script: {
      hook: '',
      intro: '',
      mainBody: '',
      outro: '',
      versions: [],
    },
    scenes: [],
    captionStyle: {
      fontSize: 'md',
      position: 'bottom',
      highContrastBg: true,
    },
    design: {
      templateId: 'tpl-social-1',
      headline: '',
      subheadline: '',
      ctaLabel: '',
      aspectRatio: '16:9',
      bgGradient: 'violet-indigo',
      accentColor: '#22D3EE',
      textAlign: 'left',
      fontStyle: 'editorial',
      paddingScale: 'balanced',
    },
    publish: {
      caption: '',
      hashtags: [],
      scheduledDate: '',
      scheduledTime: '10:00',
      isConfirmedDate: false,
      publicationStatus: 'Draft',
      checklist: {
        hookVerified: false,
        captionsReviewed: false,
        aspectRatioChecked: false,
        thumbnailSelected: false,
        metadataComplete: false,
      },
    },
    tags: [],
    isPinned: false,
    isArchived: false,
    isSampleData: false,
    ...overrides,
  };
}

class LightweightTablesDB implements TablesDBLike {
  tables = new Map<string, Models.DefaultRow[]>();
  seq = 0;

  constructor() {
    for (const table of Object.values(CREATORFLOW_TABLES)) {
      this.tables.set(table, []);
    }
  }

  private getTable(tableId: string): Models.DefaultRow[] {
    const rows = this.tables.get(tableId);
    if (!rows) throw new Error(`Unknown table: ${tableId}`);
    return rows;
  }

  private matchesQueries(row: Models.DefaultRow, queries: string[] = []): boolean {
    for (const q of queries) {
      let parsed: { method?: string; attribute?: string; values?: unknown[] } | null = null;
      try {
        parsed = JSON.parse(q);
      } catch {
        // Fallback for Query string formats
        const eqMatch = q.match(/^equal\("([^"]+)",\[([^\]]+)\]\)$/);
        if (eqMatch) {
          parsed = {
            method: 'equal',
            attribute: eqMatch[1],
            values: JSON.parse(`[${eqMatch[2]}]`),
          };
        }
      }
      if (parsed?.method === 'equal' && parsed.attribute && Array.isArray(parsed.values)) {
        const val = row[parsed.attribute];
        if (!parsed.values.includes(val)) return false;
      }
    }
    return true;
  }

  async listRows<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    queries?: string[];
  }): Promise<Models.RowList<Row>> {
    const rows = this.getTable(params.tableId).filter((r) =>
      this.matchesQueries(r, params.queries)
    );
    return { total: rows.length, rows: rows as unknown as Row[] };
  }

  async createRow<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
    data: Record<string, unknown>;
    permissions?: string[];
  }): Promise<Row> {
    this.seq += 1;
    const now = new Date().toISOString();
    const id = params.rowId === 'unique()' ? `row_${this.seq}` : params.rowId;
    const row = {
      $id: id,
      $sequence: String(this.seq),
      $tableId: params.tableId,
      $databaseId: params.databaseId,
      $createdAt: now,
      $updatedAt: now,
      $permissions: params.permissions || [],
      ...params.data,
    } as unknown as Models.DefaultRow;
    this.getTable(params.tableId).push(row);
    return row as unknown as Row;
  }

  async getRow<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
  }): Promise<Row> {
    const found = this.getTable(params.tableId).find((r) => r.$id === params.rowId);
    if (!found) throw new Error(`Row not found: ${params.tableId}/${params.rowId}`);
    return found as unknown as Row;
  }

  async updateRow<Row extends Models.Row = Models.DefaultRow>(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
    data?: Record<string, unknown>;
  }): Promise<Row> {
    const table = this.getTable(params.tableId);
    const idx = table.findIndex((r) => r.$id === params.rowId);
    if (idx === -1) throw new Error(`Row not found: ${params.tableId}/${params.rowId}`);
    const updated: Models.DefaultRow = {
      ...table[idx],
      ...(params.data || {}),
      $updatedAt: new Date().toISOString(),
    };
    table[idx] = updated;
    return updated as unknown as Row;
  }

  async deleteRow(params: {
    databaseId: string;
    tableId: string;
    rowId: string;
  }): Promise<unknown> {
    const table = this.getTable(params.tableId);
    const idx = table.findIndex((r) => r.$id === params.rowId);
    if (idx === -1) throw new Error(`Row not found: ${params.tableId}/${params.rowId}`);
    table.splice(idx, 1);
    return {};
  }
}

function makeFakeAccount(userId: string): AccountClientLike {
  const user: AppwriteAuthUser = {
    $id: userId,
    email: `${userId}@creatorflow.test`,
    name: userId,
    emailVerification: true,
    registration: new Date().toISOString(),
    status: true,
  };
  return {
    get: async () => user,
    create: async () => user,
    createEmailPasswordSession: async () => ({ $id: 'sess-1', userId }),
    deleteSession: async () => ({}),
    createOAuth2Session: () => undefined,
  };
}

describe('Stage 2: Project Metrics & Honest Workflow Evaluation', () => {
  it('never falsely marks untouched stages complete even if workflowStage jumps to Publish', () => {
    const project = makeMinimalProject({
      workflowStage: 'Publish',
    });

    const stages = evaluateProjectWorkflow(project);
    const byStage = Object.fromEntries(stages.map((s) => [s.stage, s]));

    expect(byStage.Idea.readiness).toBe('in-progress');
    expect(byStage.Planning.readiness).toBe('not-started');
    expect(byStage.Script.readiness).toBe('not-started');
    expect(byStage.Production.readiness).toBe('not-started');
    expect(byStage.Design.readiness).toBe('not-started');
    expect(byStage.Review.readiness).toBe('not-started');
    expect(byStage.Publish.readiness).toBe('not-started');
    expect(byStage.Analytics.readiness).toBe('not-started');
    expect(byStage.Publish.isCurrent).toBe(true);

    // Only Idea is in-progress (0.5 / 8 = 6%)
    expect(computeProjectCompletion(project)).toBe(6);
  });

  it('accurately evaluates a fully populated project across all stages', () => {
    const project = makeMinimalProject({
      title: 'Lighting Breakdown for Creators',
      description: 'Step-by-step studio lighting tutorial for solo YouTubers.',
      objective: 'Help creators achieve cinematic lighting on a budget.',
      targetDate: '2026-12-10',
      status: 'Published',
      workflowStage: 'Analytics',
      coverAssetId: 'media-cover-1',
      script: {
        hook: 'Your camera is not the reason your videos look flat.',
        intro: 'Today we fix studio lighting with two affordable lights.',
        mainBody:
          'First, position your key light at forty-five degrees and soften it with diffusion to create depth.',
        outro: 'Download the lighting diagram in the description below.',
        versions: [
          {
            id: 'ver-1',
            label: 'Final Draft',
            savedAt: '2026-11-28',
            hook: 'Hook',
            intro: 'Intro',
            mainBody: 'Body',
            outro: 'Outro',
          },
        ],
      },
      scenes: [
        {
          id: 'sc-1',
          order: 1,
          title: 'Before/After Reveal',
          narration: 'Look at the difference one softbox makes.',
          visualDescription: 'Split-screen lighting comparison',
          durationSec: 20,
          notes: '',
          assignedAssetId: 'media-scene-1',
          captionText: 'Lighting changes everything',
        },
        {
          id: 'sc-2',
          order: 2,
          title: 'Key Light Setup',
          narration: 'Place the key light slightly above eye level.',
          visualDescription: 'Overhead diagram',
          durationSec: 40,
          notes: '',
          captionText: '45-degree rule',
        },
      ],
      design: {
        templateId: 'tpl-1',
        headline: 'CINEMATIC LIGHTING',
        subheadline: '2-Light Studio Setup',
        ctaLabel: 'Watch Guide',
        aspectRatio: '16:9',
        bgGradient: 'violet-indigo',
        accentColor: '#22D3EE',
        textAlign: 'left',
        fontStyle: 'editorial',
        paddingScale: 'balanced',
      },
      publish: {
        caption: 'Master two-light video setups.',
        hashtags: ['#Lighting', '#YouTube'],
        scheduledDate: '2026-12-10',
        scheduledTime: '14:00',
        isConfirmedDate: true,
        publicationStatus: 'Published (Local Log)',
        checklist: {
          hookVerified: true,
          captionsReviewed: true,
          aspectRatioChecked: true,
          thumbnailSelected: true,
          metadataComplete: true,
        },
      },
    });

    const plannerItems: PlannerItem[] = [
      {
        id: 'plan-1',
        projectId: project.id,
        title: 'Publish Lighting Breakdown',
        objective: 'Launch video',
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        status: 'Published',
        plannedDate: '2026-12-10',
        plannedTime: '14:00',
        isConfirmedDate: true,
        weekLabel: 'Week 2',
        notes: '',
        isSampleData: false,
      },
    ];
    const mediaAssets: MediaAsset[] = [
      {
        id: 'media-cover-1',
        name: 'lighting-cover.png',
        category: 'image',
        formatLabel: 'PNG',
        sizeLabel: '420 KB',
        durationOrDimensions: '1920x1080',
        createdAt: '2026-11-28',
        previewTint: 'from-violet-600/30 to-indigo-900/40',
        isSampleData: false,
      },
      {
        id: 'media-scene-1',
        name: 'broll-softbox.mp4',
        category: 'video',
        formatLabel: 'MP4',
        sizeLabel: '8.2 MB',
        durationOrDimensions: '00:20',
        createdAt: '2026-11-28',
        previewTint: 'from-cyan-600/30 to-blue-900/40',
        isSampleData: false,
      },
    ];
    const ideas: IdeaItem[] = [
      {
        id: 'idea-1',
        title: 'Budget Lighting Idea',
        topic: 'Lighting',
        targetAudience: 'Creators',
        goal: 'Education',
        platform: 'YouTube',
        language: 'English',
        contentFormat: 'Long-form Video',
        hook: 'Hook',
        suggestedOutline: ['Step 1'],
        isSaved: true,
        convertedProjectId: project.id,
        isSampleData: false,
      },
    ];

    const assoc = getProjectAssociations(project, {
      ideas,
      plannerItems,
      mediaAssets,
    });
    expect(assoc.linkedPlannerItems).toHaveLength(1);
    expect(assoc.linkedMediaAssets).toHaveLength(2);
    expect(assoc.coverAsset?.id).toBe('media-cover-1');
    expect(assoc.linkedIdeas).toHaveLength(1);
    expect(assoc.totalSceneDurationSec).toBe(60);

    const stages = evaluateProjectWorkflow(project, {
      ideas,
      plannerItems,
      mediaAssets,
    });
    const byStage = Object.fromEntries(stages.map((s) => [s.stage, s]));

    expect(byStage.Idea.readiness).toBe('complete');
    expect(byStage.Planning.readiness).toBe('complete');
    expect(byStage.Script.readiness).toBe('complete');
    expect(byStage.Production.readiness).toBe('complete');
    expect(byStage.Design.readiness).toBe('complete');
    expect(byStage.Review.readiness).toBe('complete');
    expect(byStage.Publish.readiness).toBe('complete');
    // Analytics stays honestly in-progress because CreatorFlow has no live external platform telemetry yet
    expect(byStage.Analytics.readiness).toBe('in-progress');
    expect(computeProjectCompletion(project, { ideas, plannerItems, mediaAssets })).toBe(94);
  });

  it('normalizes and deduplicates tags cleanly', () => {
    expect(normalizeTags([' #YouTube ', 'youtube', 'Lighting', '', '###ShortForm'])).toEqual([
      'YouTube',
      'Lighting',
      'ShortForm',
    ]);
    expect(parseTagsInput(' #Launch, Q4; launch \n CreatorTips ')).toEqual([
      'Launch',
      'Q4',
      'CreatorTips',
    ]);
  });

  it('derives activity exclusively from actual records and returns empty when workspace is empty', () => {
    expect(
      deriveWorkspaceActivity({
        projects: [],
        plannerItems: [],
        mediaAssets: [],
        ideas: [],
      })
    ).toEqual([]);

    const userProj = makeMinimalProject({
      id: 'proj-user',
      title: 'My Custom Launch',
      updatedAt: '2026-11-28',
      isSampleData: false,
    });
    const sampleProj = makeMinimalProject({
      id: 'proj-sample',
      title: 'Sample Video',
      updatedAt: '2026-11-29',
      isSampleData: true,
    });

    const activity = deriveWorkspaceActivity({
      projects: [sampleProj, userProj],
      plannerItems: [],
      mediaAssets: [],
      ideas: [],
    });

    expect(activity).toHaveLength(2);
    // Non-sample user record comes first
    expect(activity[0].projectId).toBe('proj-user');
    expect(activity[1].projectId).toBe('proj-sample');
  });
});

describe('Stage 2: Appwrite Project Metadata Persistence & Safe Cascade Deletion', () => {
  it('round-trips tags, isPinned, isArchived, lastAccessedAt, and coverAssetId without leaking _projectMeta', async () => {
    const db = new LightweightTablesDB();
    const svc = createAppwriteDatabaseService({
      tablesDB: db,
      account: makeFakeAccount('user_alpha'),
      databaseId: 'creatorflow_db',
    });

    const baseProject = makeMinimalProject({
      title: 'Cloud Metadata Project',
      tags: ['YouTube', 'Tutorial'],
      isPinned: true,
      isArchived: false,
      lastAccessedAt: '2026-11-28T10:00:00.000Z',
      coverAssetId: 'file_cover_99',
    });
    const { id: _id, script: _s, scenes: _sc, ...payload } = baseProject;

    const createdRow = await svc.createProjectRow(payload, 'proj-local-99');
    expect(createdRow.thumbnail_file_id).toBe('file_cover_99');

    const mapped = svc.mapProjectRow(createdRow);
    expect(mapped.tags).toEqual(['YouTube', 'Tutorial']);
    expect(mapped.isPinned).toBe(true);
    expect(mapped.isArchived).toBe(false);
    expect(mapped.lastAccessedAt).toBe('2026-11-28T10:00:00.000Z');
    expect(mapped.coverAssetId).toBe('file_cover_99');
    // Ensure internal _projectMeta key is not leaked onto mapped.publish
    expect('_projectMeta' in (mapped.publish as unknown as Record<string, unknown>)).toBe(false);

    // Partial update preserves existing metadata while toggling isArchived
    const updatedRow = await svc.updateProjectRow(createdRow.$id, {
      isArchived: true,
      isPinned: false,
      tags: ['ArchivedTag'],
    });
    const remapped = svc.mapProjectRow(updatedRow);
    expect(remapped.isArchived).toBe(true);
    expect(remapped.isPinned).toBe(false);
    expect(remapped.tags).toEqual(['ArchivedTag']);
    expect(remapped.coverAssetId).toBe('file_cover_99');
  });

  it('deleteProjectCascadeSafe removes only owned project + exclusive children and unlinks planner & media without deleting them', async () => {
    const db = new LightweightTablesDB();
    const svcAlpha = createAppwriteDatabaseService({
      tablesDB: db,
      account: makeFakeAccount('user_alpha'),
      databaseId: 'creatorflow_db',
    });
    const svcBeta = createAppwriteDatabaseService({
      tablesDB: db,
      account: makeFakeAccount('user_beta'),
      databaseId: 'creatorflow_db',
    });

    // Seed user_alpha project + script + version + scene + linked planner + linked media
    const base = makeMinimalProject({ title: 'Alpha Delete Target' });
    const { id: _id, script: _s, scenes: _sc, ...payload } = base;
    const alphaProj = await svcAlpha.createProjectRow(payload, 'proj-alpha-legacy');

    await svcAlpha.upsertProjectScript(alphaProj.$id, {
      hook: 'Hook',
      intro: 'Intro',
      mainBody: 'Body',
      outro: 'Outro',
    });
    await svcAlpha.createScriptVersion(alphaProj.$id, {
      label: 'v1',
      savedAt: '2026-11-28',
      hook: 'H',
      intro: 'I',
      mainBody: 'B',
      outro: 'O',
    });
    await svcAlpha.upsertVideoScene(alphaProj.$id, {
      order: 1,
      title: 'Scene 1',
      narration: 'Hello',
      visualDescription: 'Wide shot',
      durationSec: 15,
      notes: '',
      captionText: 'Hi',
    });
    const planner = await svcAlpha.upsertPlannerItem({
      projectId: alphaProj.$id,
      title: 'Keep This Scheduled Entry',
      objective: 'Launch',
      platform: 'YouTube',
      contentFormat: 'Long-form Video',
      status: 'In Progress',
      plannedDate: '2026-12-01',
      plannedTime: '10:00',
      isConfirmedDate: true,
      weekLabel: 'Week 1',
      notes: '',
      isSampleData: false,
    });
    const media = await svcAlpha.createMediaAsset({
      name: 'keep-this-footage.mp4',
      category: 'video',
      formatLabel: 'MP4',
      sizeLabel: '12 MB',
      durationOrDimensions: '00:30',
      createdAt: '2026-11-28',
      assignedProjectId: alphaProj.$id,
      previewTint: 'from-cyan-600/30 to-blue-900/40',
      isSampleData: false,
    });

    // Seed user_beta project to verify strict tenant isolation
    const betaProj = await svcBeta.createProjectRow(
      { ...payload, title: 'Beta Untouched Project' },
      'proj-beta-legacy'
    );

    // Beta attempting to delete Alpha's project must fail safely (return false, delete nothing)
    const crossTenantResult = await svcBeta.deleteProjectCascadeSafe(alphaProj.$id);
    expect(crossTenantResult).toBe(false);
    expect(db.tables.get(CREATORFLOW_TABLES.PROJECTS)).toHaveLength(2);

    // Alpha safely deletes their project using either cloud $id or legacy id
    const deleted = await svcAlpha.deleteProjectCascadeSafe('proj-alpha-legacy');
    expect(deleted).toBe(true);

    // Alpha project & exclusive children are deleted; Beta project untouched
    const remainingProjects = db.tables.get(CREATORFLOW_TABLES.PROJECTS)!;
    expect(remainingProjects).toHaveLength(1);
    expect(remainingProjects[0].$id).toBe(betaProj.$id);
    expect(db.tables.get(CREATORFLOW_TABLES.PROJECT_SCRIPTS)).toHaveLength(0);
    expect(db.tables.get(CREATORFLOW_TABLES.SCRIPT_VERSIONS)).toHaveLength(0);
    expect(db.tables.get(CREATORFLOW_TABLES.VIDEO_SCENES)).toHaveLength(0);

    // Planner item & Media asset MUST survive, cleanly unlinked from the deleted project
    const survivingPlanner = db.tables
      .get(CREATORFLOW_TABLES.PLANNER_ITEMS)!
      .find((r) => r.$id === planner.id);
    expect(survivingPlanner).toBeDefined();
    expect(survivingPlanner?.project_id).toBeNull();

    const survivingMedia = db.tables
      .get(CREATORFLOW_TABLES.MEDIA_ASSETS)!
      .find((r) => r.$id === media.id);
    expect(survivingMedia).toBeDefined();
    expect(survivingMedia?.assigned_project_id).toBeNull();
    expect(survivingMedia?.assigned_scene_id).toBeNull();
  });
});
