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
import { mergeCloudIntoLocalWorkspace } from '../src/services/workspaceSyncService';
import {
  HOOK_LAB_DISCLAIMER,
  isValidScriptRefineAction,
  PROMPT_REGISTRY_VERSION,
  SCRIPT_ANALYZER_DISCLAIMER,
  SCRIPT_REFINE_ACTIONS,
} from '../server/ai/promptRegistry';
import {
  AiServiceError,
  createServerAiService,
  type GenAiClientLike,
} from '../server/ai/geminiService';
import {
  buildBlankStudioScript,
  buildEscapedPrintableHtml,
  buildScenesFromScriptSections,
  buildScriptFromIdeaItem,
  buildScriptFromTemplate,
  buildScriptJsonExport,
  buildScriptTxtExport,
  buildTemplateFromScript,
  computeLineDiff,
  computeSceneCompleteness,
  computeScriptMetrics,
  computeTotalSceneDurationSec,
  createScriptVersionSnapshot,
  DEFAULT_SCRIPT_EXPORT_OPTIONS,
  deriveInitialScriptsFromProjects,
  duplicateStudioScript,
  escapeHtmlText,
  filterAndSortScripts,
  formatDurationMMSS,
  INITIAL_SCRIPT_COLLECTIONS,
  INITIAL_SCRIPT_TEMPLATES,
  removeScriptCollectionSafely,
  removeScriptTemplateSafely,
  restoreScriptFromVersionSnapshot,
  SCRIPT_FORMAT_TYPES,
  SCRIPT_SECTION_TYPES,
  syncScriptToProject,
} from '../src/utils/scriptStudioUtils';
import {
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';
import type { SavedHook, VideoScene } from '../src/types/creatorflow';

describe('Stage 6: Prompt Registry & Centralized Script AI Contracts', () => {
  it('registers all 21 script refinement actions, honest disclaimers, and bumped version', () => {
    expect(PROMPT_REGISTRY_VERSION).toBe('3.6.0');
    expect(Object.keys(SCRIPT_REFINE_ACTIONS)).toHaveLength(21);
    expect(isValidScriptRefineAction('improve-clarity')).toBe(true);
    expect(isValidScriptRefineAction('improve-opening')).toBe(true);
    expect(isValidScriptRefineAction('convert-to-scene-directions')).toBe(true);
    expect(isValidScriptRefineAction('nonexistent-refine')).toBe(false);
    expect(HOOK_LAB_DISCLAIMER.toLowerCase()).toContain('not');
    expect(SCRIPT_ANALYZER_DISCLAIMER.toLowerCase()).toContain('never guaranteed');
  });

  it('supports all 16 script formats, 12 section types, and 12 built-in templates including Arabic', () => {
    expect(SCRIPT_FORMAT_TYPES).toHaveLength(16);
    expect(SCRIPT_SECTION_TYPES).toHaveLength(12);
    expect(INITIAL_SCRIPT_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    expect(INITIAL_SCRIPT_TEMPLATES.some((t) => t.language === 'Arabic')).toBe(true);
  });

  it('rejects all 4 script AI routes with 503 AI_PROVIDER_NOT_CONFIGURED when Gemini key is absent', async () => {
    const ai = createServerAiService({ getApiKey: () => '' });

    await expect(
      ai.generateScript({
        topic: 'Creator desk setup',
        scriptFormat: 'YouTube Video',
        platform: 'YouTube',
        language: 'English',
        tone: 'Practical',
      })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });

    await expect(
      ai.runHookLab({
        topic: 'Creator desk setup',
        mode: 'generate',
        styles: ['curiosity', 'contrarian'],
        platform: 'YouTube',
        language: 'English',
      })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });

    await expect(
      ai.refineScript({
        action: 'improve-clarity',
        scriptTitle: 'Test Script',
        platform: 'YouTube',
        language: 'English',
        targetText: 'Hello world from CreatorFlow studio.',
      })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });

    await expect(
      ai.analyzeScript({
        scriptTitle: 'Test Script',
        scriptFormat: 'YouTube Video',
        platform: 'YouTube',
        language: 'English',
        sections: [{ type: 'hook', title: 'Hook', content: 'Hello world' }],
      })
    ).rejects.toMatchObject({
      code: 'AI_PROVIDER_NOT_CONFIGURED',
      statusCode: 503,
    });
  });

  it('executes generateScript, runHookLab, refineScript, and analyzeScript with structured output validation', async () => {
    const generateContent = vi
      .fn()
      // 1. generateScript
      .mockResolvedValueOnce({
        text: JSON.stringify({
          title: '5 Modular Lighting Rules for Solo Creators',
          description: 'Actionable lighting guide for compact studios.',
          hook: 'Most studio lights waste half your desk before you hit record.',
          cta: 'Download the lighting map below.',
          productionNotes: 'Keep room practicals dimmed to 30%.',
          estimatedDurationSec: 210,
          tags: ['lighting', 'studio'],
          sections: [
            {
              type: 'hook',
              title: 'Opening Hook',
              content: 'Most studio lights waste half your desk before you hit record.',
              onScreenText: '3-Minute Desk Lighting Fix',
              visualDirections: 'Overhead wide shot of desk',
              cameraNotes: '24mm static',
              audioNotes: 'Subtle ambient pulse',
              transition: 'Cut',
              productionNotes: 'Keep room practicals on',
            },
            {
              type: 'cta',
              title: 'Final CTA',
              content: 'Grab the diagram in the description and test rule two tonight.',
            },
          ],
          scenes: [
            {
              title: 'Desk Reveal',
              description: 'Compare flat light vs directional key light',
              narration: 'Most studio lights waste half your desk before you hit record.',
              visualDescription: 'Split-frame before/after lighting',
              cameraInstructions: 'Static tripod 24mm',
              shotType: 'Wide',
              captionText: 'Fix your angle first.',
              durationSec: 12,
              transition: 'Cut',
            },
          ],
        }),
        usageMetadata: { promptTokenCount: 180, candidatesTokenCount: 320, totalTokenCount: 500 },
      } as unknown as GenerateContentResponse)
      // 2. runHookLab
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'Generated 2 distinct openings.',
          hooks: [
            {
              text: 'Stop buying brighter lights—fix this 15-degree angle first.',
              style: 'contrarian',
              rationale: 'Challenges common gear upgrade assumption.',
              deliveryTip: 'Pause half a second after the dash.',
              estimatedSec: 4,
            },
            {
              text: 'Why does a $40 lamp beat a $400 panel in a tiny room?',
              style: 'curiosity',
              rationale: 'Creates an immediate practical mystery.',
              deliveryTip: 'Point directly to the desk lamp.',
              estimatedSec: 4,
            },
          ],
        }),
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 140, totalTokenCount: 260 },
      } as unknown as GenerateContentResponse)
      // 3. refineScript
      .mockResolvedValueOnce({
        text: JSON.stringify({
          summary: 'Tightened opening lines and trimmed filler phrases.',
          refinedText: 'Your studio lighting problem is angle, not budget.',
          changesExplanation: ['Cut 14 filler words from hook', 'Sharpened visual cue'],
          suggestedCta: 'Test this angle on your next shoot.',
        }),
        usageMetadata: { promptTokenCount: 150, candidatesTokenCount: 160, totalTokenCount: 310 },
      } as unknown as GenerateContentResponse)
      // 4. analyzeScript
      .mockResolvedValueOnce({
        text: JSON.stringify({
          overallScore: 84,
          summary: 'Strong hook and clear teaching progression; CTA can be more specific.',
          criteria: [
            {
              key: 'hookEffectiveness',
              label: 'Hook Effectiveness',
              score: 92,
              assessment: 'Immediate tension.',
              suggestion: 'Add an on-screen visual cue.',
            },
            {
              key: 'clarity',
              label: 'Clarity',
              score: 85,
              assessment: 'Clear concrete phrasing.',
              suggestion: 'Trim redundant transition words.',
            },
          ],
          strengths: ['Direct opening line'],
          weaknesses: ['CTA lacks concrete next step'],
          improvementSuggestions: ['Tie CTA to a downloadable checklist'],
          sectionsNeedingAttention: [
            {
              sectionTitle: 'Final CTA',
              issue: 'Generic closing prompt',
              suggestedRewrite: 'Download the one-page lighting diagram in the description.',
            },
          ],
          structuralSuggestions: ['Add a visual pattern interrupt at midpoint'],
          missingInformation: [],
          productionConsiderations: ['Prepare overhead rig before filming'],
        }),
        usageMetadata: { promptTokenCount: 210, candidatesTokenCount: 280, totalTokenCount: 490 },
      } as unknown as GenerateContentResponse);

    const mockClient: GenAiClientLike = {
      models: {
        generateContent,
        generateContentStream: vi.fn(),
      },
    };
    const ai = createServerAiService({
      getApiKey: () => 'test-key-server-only',
      createClient: () => mockClient,
    });

    const genRes = await ai.generateScript({
      topic: 'Modular Studio Lighting',
      scriptFormat: 'YouTube Video',
      platform: 'YouTube',
      language: 'English',
      tone: 'Practical',
      includeScenes: true,
    });
    expect(genRes.title).toContain('Modular Lighting');
    expect(genRes.sections).toHaveLength(2);
    expect(genRes.scenes).toHaveLength(1);
    expect(genRes.usage.totalTokens).toBe(500);

    const hookRes = await ai.runHookLab({
      topic: 'Modular Studio Lighting',
      mode: 'generate',
      styles: ['contrarian', 'curiosity'],
      platform: 'YouTube',
      language: 'English',
    });
    expect(hookRes.hooks).toHaveLength(2);
    expect(hookRes.disclaimer).toBe(HOOK_LAB_DISCLAIMER);

    const refRes = await ai.refineScript({
      action: 'improve-opening',
      scriptTitle: 'Lighting Script',
      platform: 'YouTube',
      language: 'English',
      targetText: 'Welcome back everyone to another video about lights.',
    });
    expect(refRes.action).toBe('improve-opening');
    expect(refRes.refinedText).toContain('angle, not budget');
    expect(refRes.changesExplanation.length).toBeGreaterThan(0);

    const analysisRes = await ai.analyzeScript({
      scriptTitle: 'Lighting Script',
      scriptFormat: 'YouTube Video',
      platform: 'YouTube',
      language: 'English',
      sections: [
        { type: 'hook', title: 'Hook', content: 'Angle beats budget.' },
        { type: 'cta', title: 'Final CTA', content: 'Like and subscribe.' },
      ],
    });
    // Server always ensures all 13 canonical criteria are present
    expect(analysisRes.criteria).toHaveLength(13);
    expect(analysisRes.disclaimer).toBe(SCRIPT_ANALYZER_DISCLAIMER);
    expect(analysisRes.sectionsNeedingAttention).toHaveLength(1);

    // Validation test: missing topic throws 400
    await expect(
      ai.generateScript({
        topic: '   ',
        scriptFormat: 'YouTube Video',
        platform: 'YouTube',
        language: 'English',
        tone: 'Practical',
      })
    ).rejects.toBeInstanceOf(AiServiceError);
  });
});

describe('Stage 6: Script Studio Pure Utilities, Metrics, Diff, Safety & Export', () => {
  it('computes accurate word count, character count, and speaking duration for English and Arabic', () => {
    const enScript = buildBlankStudioScript({ language: 'English' });
    enScript.sections = [
      {
        id: 's1',
        order: 0,
        type: 'hook',
        title: 'Hook',
        content: Array.from({ length: 145 }, (_, i) => `word${i}`).join(' '),
      },
    ];
    const enMetrics = computeScriptMetrics(enScript);
    expect(enMetrics.wordCount).toBe(145);
    expect(enMetrics.estimatedSpeakingSec).toBeGreaterThanOrEqual(55);
    expect(enMetrics.estimatedSpeakingSec).toBeLessThanOrEqual(70);
    expect(formatDurationMMSS(enMetrics.estimatedSpeakingSec)).toMatch(/^01:/);

    const arScript = buildBlankStudioScript({ language: 'Arabic' });
    arScript.sections = [
      {
        id: 'ar1',
        order: 0,
        type: 'hook',
        title: 'الافتتاحية',
        content: 'مرحبا بكم في دليل صناعة المحتوى الاحترافي لبناء استوديو منزلي متكامل',
      },
    ];
    const arMetrics = computeScriptMetrics(arScript);
    expect(arMetrics.wordCount).toBe(11);
    expect(arMetrics.charCount).toBeGreaterThan(40);
    expect(arMetrics.estimatedSpeakingSec).toBeGreaterThan(0);
  });

  it('creates snapshots, computes line diffs, and restores non-destructively with automatic safety backup', () => {
    const base = buildBlankStudioScript({ title: 'Workflow Script' });
    base.sections[0].content = 'Original opening line\nSecond original line';
    const snap1 = createScriptVersionSnapshot(base, {
      label: 'v1 Draft',
      description: 'First pass',
    });

    const edited = {
      ...base,
      versions: [snap1],
      sections: [
        {
          ...base.sections[0],
          content: 'Original opening line\nRevised stronger line',
        },
        ...base.sections.slice(1),
      ],
    };

    const diff = computeLineDiff(
      'Original opening line\nSecond original line',
      'Original opening line\nRevised stronger line'
    );
    expect(diff.some((d) => d.kind === 'removed' && d.text.includes('Second original'))).toBe(true);
    expect(diff.some((d) => d.kind === 'added' && d.text.includes('Revised stronger'))).toBe(true);

    const restored = restoreScriptFromVersionSnapshot(edited, snap1);
    expect(restored.sections[0].content).toContain('Second original line');
    // Automatic Pre-Restore backup snapshot created before restoring
    expect(restored.versions.length).toBe(2);
    expect(restored.versions[0].isAutoBackup).toBe(true);
    expect(restored.versions[0].label).toContain('Auto-Backup before restoring');
  });

  it('derives scenes from sections, computes scene completeness, and syncs to linked Project without duplicating projects', () => {
    const project = INITIAL_SAMPLE_PROJECTS[0];
    const derived = deriveInitialScriptsFromProjects([project]);
    expect(derived).toHaveLength(1);
    expect(derived[0].projectId).toBe(project.id);

    const generatedScenes = buildScenesFromScriptSections(derived[0].sections);
    expect(generatedScenes.length).toBeGreaterThan(0);
    expect(computeTotalSceneDurationSec(generatedScenes)).toBeGreaterThan(0);
    expect(computeSceneCompleteness(generatedScenes[0]).percent).toBeGreaterThan(0);

    const updatedScript = {
      ...derived[0],
      scenes: generatedScenes,
    };
    const syncedProject = syncScriptToProject(project, updatedScript, {
      syncScenes: true,
      markWorkflowStage: 'Production',
    });
    expect(syncedProject.id).toBe(project.id);
    expect(syncedProject.workflowStage).toBe('Production');
    expect(syncedProject.scenes).toHaveLength(generatedScenes.length);
  });

  it('deleting a template or collection NEVER deletes scripts created from it', () => {
    const customTemplate = buildTemplateFromScript(
      buildBlankStudioScript({ title: 'My Custom Framework' }),
      'Custom YouTube Framework',
      'Reusable format'
    );
    const scriptFromTpl = buildScriptFromTemplate(customTemplate, {
      collectionId: INITIAL_SCRIPT_COLLECTIONS[0].id,
    });
    expect(scriptFromTpl.templateId).toBe(customTemplate.id);

    const afterTplDelete = removeScriptTemplateSafely(
      [customTemplate, ...INITIAL_SCRIPT_TEMPLATES],
      [scriptFromTpl],
      customTemplate.id
    );
    expect(afterTplDelete.templates.some((t) => t.id === customTemplate.id)).toBe(false);
    expect(afterTplDelete.scripts).toHaveLength(1);
    expect(afterTplDelete.scripts[0].templateId).toBeNull();

    const afterColDelete = removeScriptCollectionSafely(
      INITIAL_SCRIPT_COLLECTIONS,
      afterTplDelete.scripts,
      INITIAL_SCRIPT_COLLECTIONS[0].id
    );
    expect(afterColDelete.scripts).toHaveLength(1);
    expect(afterColDelete.scripts[0].collectionId).toBeNull();
  });

  it('exports TXT, JSON, and strictly HTML-escaped printable output preventing script injection', () => {
    const maliciousScript = buildBlankStudioScript({
      title: 'Attack <script>alert("xss")</script> Script',
      language: 'English',
    });
    maliciousScript.sections[0].content = 'Line with <img src=x onerror=alert(1)> & "quotes"';

    const txt = buildScriptTxtExport(maliciousScript, DEFAULT_SCRIPT_EXPORT_OPTIONS);
    expect(txt).toContain('ATTACK <SCRIPT>');
    expect(txt).toContain('Line with <img src=x');

    const jsonStr = buildScriptJsonExport(maliciousScript, DEFAULT_SCRIPT_EXPORT_OPTIONS);
    const parsedJson = JSON.parse(jsonStr) as { title: string; exportFormat: string };
    expect(parsedJson.exportFormat).toBe('creatorflow-script-v1');

    expect(escapeHtmlText('<script>"&\'</script>')).toBe(
      '&lt;script&gt;&quot;&amp;&#39;&lt;/script&gt;'
    );

    const safeHtml = buildEscapedPrintableHtml(maliciousScript, DEFAULT_SCRIPT_EXPORT_OPTIONS);
    expect(safeHtml).not.toContain('<script>alert');
    expect(safeHtml).not.toContain('<img src=x');
    expect(safeHtml).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
  });

  it('builds script from IdeaItem, duplicates cleanly, and filters/sorts library views', () => {
    const fromIdea = buildScriptFromIdeaItem(INITIAL_SAMPLE_IDEAS[0], INITIAL_SAMPLE_PROJECTS[0].id);
    expect(fromIdea.ideaId).toBe(INITIAL_SAMPLE_IDEAS[0].id);
    expect(fromIdea.sections.length).toBeGreaterThanOrEqual(3);

    const copy = duplicateStudioScript(fromIdea);
    expect(copy.id).not.toBe(fromIdea.id);
    expect(copy.title).toContain('(Copy)');
    expect(copy.status).toBe('draft');

    const filtered = filterAndSortScripts([fromIdea, copy], {
      tab: 'drafts',
      search: 'Copy',
      platform: 'all',
      scriptType: 'all',
      status: 'all',
      collectionId: 'all',
      projectId: 'all',
      sortBy: 'updated-desc',
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe(copy.id);
  });
});

describe('Stage 6: Zero-Migration Appwrite Persistence & Cloud Merge Safety', () => {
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
        const rows = Array.from(ensureTable(tableId).values());
        return { total: rows.length, rows: rows as unknown as Row[] };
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
          $createdAt: '2026-11-30T00:00:00Z',
          $updatedAt: '2026-11-30T00:00:00Z',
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
      $id: 'user-stage6-owner',
      email: 'scriptwriter@example.com',
      name: 'Stage 6 Creator',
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

    return { service, store, ensureTable };
  }

  it('round-trips extended Stage 6 VideoScene fields & decodes legacy plain-text scene notes cleanly', async () => {
    const { service, ensureTable } = createInMemoryTablesDb();

    // Seed owned parent project so verifyOwnedRow succeeds
    ensureTable(CREATORFLOW_TABLES.PROJECTS).set('proj-cloud-1', {
      $id: 'proj-cloud-1',
      user_id: 'user-stage6-owner',
      title: 'Owned Cloud Project',
    } as unknown as Models.DefaultRow);

    const richScene: VideoScene = {
      id: 'scene-rich-1',
      order: 1,
      title: 'Cold Open Overhead Shot',
      description: 'Show desk transformation in 3 seconds',
      narration: 'Stop overcomplicating your creator studio.',
      dialogue: 'Host: Watch what happens when we move one lamp.',
      visualDescription: 'Overhead rig cut to side key light',
      cameraInstructions: '24mm top-down boom arm, 60fps',
      shotType: 'Overhead',
      audioNotes: 'Clean lav mic + subtle riser',
      transition: 'Whip Pan',
      productionStatus: 'ready',
      groupLabel: 'Act 1 — Hook',
      sectionId: 'sec-hook-1',
      durationSec: 11,
      notes: 'Keep practical desk lamp dimmed to 30%.',
      captionText: 'One lamp changes everything.',
    };

    await service.upsertVideoScene('proj-cloud-1', richScene, richScene.id);
    const loadedRows = await service.listVideoScenes('proj-cloud-1');
    const loaded = loadedRows.map((row) => service.mapVideoSceneRow(row));
    expect(loaded).toHaveLength(1);
    expect(loaded[0].shotType).toBe('Overhead');
    expect(loaded[0].transition).toBe('Whip Pan');
    expect(loaded[0].productionStatus).toBe('ready');
    expect(loaded[0].groupLabel).toBe('Act 1 — Hook');
    expect(loaded[0].cameraInstructions).toBe('24mm top-down boom arm, 60fps');
    expect(loaded[0].notes).toBe('Keep practical desk lamp dimmed to 30%.');

    // Legacy plain-text scene row
    ensureTable(CREATORFLOW_TABLES.VIDEO_SCENES).set('legacy-scene-1', {
      $id: 'legacy-scene-1',
      user_id: 'user-stage6-owner',
      project_id: 'proj-cloud-1',
      order_index: 2,
      title: 'Legacy Scene',
      narration: 'Old narration',
      visual_description: 'Old visuals',
      duration_sec: 8,
      notes: 'Plain text legacy production note.',
      caption_text: 'Legacy caption',
    } as unknown as Models.DefaultRow);

    const allSceneRows = await service.listVideoScenes('proj-cloud-1');
    const allScenes = allSceneRows.map((row) => service.mapVideoSceneRow(row));
    const legacy = allScenes.find((s) => s.id === 'legacy-scene-1');
    expect(legacy).toBeDefined();
    expect(legacy?.notes).toBe('Plain text legacy production note.');
  });

  it('round-trips Stage 6 scripts, collections, templates, and savedHooks in user_settings without polluting settings.defaults', async () => {
    const { service } = createInMemoryTablesDb();
    const script = buildBlankStudioScript({ title: 'Cloud Synced Script' });
    const savedHook: SavedHook = {
      id: 'hook-fav-1',
      text: 'The hidden 3-second mistake costing you half your viewers.',
      style: 'curiosity',
      platform: 'YouTube',
      isFavorite: true,
      createdAt: '2026-11-30T10:00:00Z',
    };

    await service.upsertUserSettings(INITIAL_USER_SETTINGS, {
      studioScripts: [script],
      scriptCollections: INITIAL_SCRIPT_COLLECTIONS,
      scriptTemplates: INITIAL_SCRIPT_TEMPLATES,
      savedHooks: [savedHook],
    });

    const loaded = await service.getUserSettingsRow();
    expect(loaded).not.toBeNull();
    expect(loaded?.studioScripts).toHaveLength(1);
    expect(loaded?.studioScripts?.[0].title).toBe('Cloud Synced Script');
    expect(loaded?.scriptCollections).toHaveLength(INITIAL_SCRIPT_COLLECTIONS.length);
    expect(loaded?.scriptTemplates).toHaveLength(INITIAL_SCRIPT_TEMPLATES.length);
    expect(loaded?.savedHooks).toHaveLength(1);

    const defaultKeys = Object.keys(
      loaded!.settings.defaults as unknown as Record<string, unknown>
    );
    expect(defaultKeys).not.toContain('_studioScripts');
    expect(defaultKeys).not.toContain('_scriptCollections');
    expect(defaultKeys).not.toContain('_scriptTemplates');
    expect(defaultKeys).not.toContain('_savedHooks');
  });

  it('merges cloud and local Stage 6 scripts/hooks/templates cleanly without overwriting local scripts', () => {
    const localScript = buildBlankStudioScript({
      title: 'Local Draft Only',
      projectId: 'local-proj-1',
    });
    const cloudScript = buildBlankStudioScript({
      title: 'Cloud Draft Only',
      projectId: 'cloud-proj-1',
    });

    const mergeResult = mergeCloudIntoLocalWorkspace(
      {
        projects: INITIAL_SAMPLE_PROJECTS,
        activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
        ideas: INITIAL_SAMPLE_IDEAS,
        plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
        mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
        assistantMessages: [],
        settings: INITIAL_USER_SETTINGS,
        scripts: [localScript],
        scriptCollections: INITIAL_SCRIPT_COLLECTIONS,
        scriptTemplates: INITIAL_SCRIPT_TEMPLATES,
        savedHooks: [],
      },
      {
        projects: [],
        activeProjectId: '',
        ideas: [],
        plannerItems: [],
        mediaAssets: [],
        assistantMessages: [],
        settings: INITIAL_USER_SETTINGS,
        scripts: [cloudScript],
        scriptCollections: INITIAL_SCRIPT_COLLECTIONS,
        scriptTemplates: INITIAL_SCRIPT_TEMPLATES,
        savedHooks: [
          {
            id: 'hook-cloud-1',
            text: 'Cloud saved hook',
            style: 'curiosity',
            platform: 'YouTube',
            isFavorite: true,
            createdAt: '2026-11-30T00:00:00Z',
          },
        ],
      },
      {
        cloudLegacyMaps: {
          projects: { 'local-proj-1': 'cloud-proj-1' },
          mediaAssets: {},
          ideas: {},
          plannerItems: {},
          assistantMessages: {},
        },
      }
    );

    expect(mergeResult.merged.scripts).toHaveLength(2);
    const remappedLocal = mergeResult.merged.scripts?.find((s) => s.id === localScript.id);
    expect(remappedLocal?.projectId).toBe('cloud-proj-1');
    expect(mergeResult.merged.savedHooks).toHaveLength(1);
  });
});
