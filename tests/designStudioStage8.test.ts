import { describe, expect, it, vi } from 'vitest';
import {
  DESIGN_AI_ACTIONS,
  DESIGN_AI_HONEST_DISCLAIMER,
  isValidDesignAiAction,
  PROMPT_REGISTRY_VERSION,
} from '../server/ai/promptRegistry';
import { createServerAiService } from '../server/ai/geminiService';
import {
  alignDesignElements,
  computeSnapPosition,
  containsArabicText,
  createBlankDesignProject,
  createDesignFromScript,
  createDesignFromTemplate,
  createDesignFromVideoProject,
  createSnapshotFromDesign,
  DESIGN_DIMENSION_PRESETS,
  DESIGN_FONT_OPTIONS,
  distributeDesignElements,
  duplicateDesignProject,
  groupSelectedElements,
  hexToRgb,
  INITIAL_BRAND_KITS,
  INITIAL_COLOR_PALETTES,
  INITIAL_DESIGN_COLLECTIONS,
  INITIAL_DESIGN_TEMPLATES,
  moveLayerOrder,
  parseImportedDesignJson,
  removeBrandKitSafely,
  removeDesignCollectionSafely,
  removeDesignTemplateSafely,
  resolveTextDirection,
  rgbToHex,
  serializeDesignToJson,
  ungroupSelectedElements,
} from '../src/utils/designStudioUtils';
import {
  buildPdfFromJpegBytes,
  isSafeImageUrl,
  renderDesignToSanitizedSvg,
} from '../src/utils/designCanvasRenderer';
import {
  mergeCloudIntoLocalWorkspace,
  type WorkspaceSnapshot,
} from '../src/services/workspaceSyncService';
import {
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';
import type { DesignElement, StudioScript, VideoProductionProject } from '../src/types/creatorflow';

describe('Stage 8 — Design Studio Prompt Registry & Server AI Endpoints', () => {
  it('registers prompt version 3.6.0, 9 design actions, and honest non-image-generation disclaimer', () => {
    expect(PROMPT_REGISTRY_VERSION).toBe('3.6.0');
    expect(Object.keys(DESIGN_AI_ACTIONS)).toHaveLength(9);
    expect(isValidDesignAiAction('suggest-layout')).toBe(true);
    expect(isValidDesignAiAction('review-consistency')).toBe(true);
    expect(isValidDesignAiAction('fake-render-image')).toBe(false);
    expect(DESIGN_AI_HONEST_DISCLAIMER.toLowerCase()).toContain('not');
  });

  it('rejects missing brief or invalid design action with HTTP 400 and missing key with HTTP 503', async () => {
    const aiNoKey = createServerAiService({ getApiKey: () => '' });

    await expect(
      aiNoKey.generateDesignConcept({
        brief: '',
        designCategory: 'YouTube Thumbnail',
        platform: 'YouTube',
        width: 1280,
        height: 720,
        language: 'English',
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      aiNoKey.generateDesignConcept({
        brief: 'Creator Studio Launch',
        designCategory: 'YouTube Thumbnail',
        platform: 'YouTube',
        width: 1280,
        height: 720,
        language: 'English',
      })
    ).rejects.toMatchObject({ statusCode: 503 });

    await expect(
      aiNoKey.runDesignAction({
        action: 'invalid-action' as never,
        canvas: {
          title: 'Test',
          category: 'Social Media Post',
          platform: 'Instagram',
          width: 1080,
          height: 1080,
          language: 'English',
          backgroundKind: 'solid',
          backgroundColor: '#090E1B',
          textElements: [
            { id: 't1', name: 'Headline', text: 'Hello', fontFamily: 'Outfit', fontSize: 64, color: '#FFFFFF' },
          ],
          elementCount: 1,
        },
      })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('parses and sanitizes Gemini JSON output for concept generation & design actions', async () => {
    const fakeClient = {
      models: {
        generateContent: vi.fn().mockResolvedValueOnce({
          text: JSON.stringify({
            conceptTitle: 'High-Contrast Launch Thumbnail',
            visualDirection: 'Left-aligned bold typography with right visual frame.',
            backgroundConcept: 'Deep midnight gradient with cyan rim light.',
            compositionNotes: 'Keep face/object in right third.',
            headlineOptions: ['BUILD FASTER IN 2026', 'CREATOR STUDIO 2.0'],
            subheadline: 'The complete creator workflow',
            ctaLabel: 'WATCH NOW',
            palette: {
              name: 'Neon Slate',
              backgroundHex: '#090e1b',
              surfaceHex: 'not-a-hex',
              accentHex: '#22d3ee',
              primaryTextHex: '#ffffff',
              secondaryTextHex: '#cbd5e1',
              rationale: 'High contrast legibility.',
            },
            typography: {
              headingFont: 'NonExistentFont',
              bodyFont: 'Cairo',
              headingWeight: 800,
              scaleNotes: '2.5x display ratio.',
              rationale: 'Clean contrast.',
            },
            layoutZones: [
              { zone: 'Left Third', placement: 'Headline stack', purpose: 'Instant readability' },
            ],
            improvementTips: ['Keep headline under 5 words'],
          }),
          usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 180, totalTokenCount: 300 },
        }),
        generateContentStream: vi.fn(),
      },
    };

    const ai = createServerAiService({
      getApiKey: () => 'test-key-123',
      createClient: () => fakeClient as never,
    });
    const res = await ai.generateDesignConcept({
      brief: 'Creator Workflow',
      designCategory: 'YouTube Thumbnail',
      platform: 'YouTube',
      width: 1280,
      height: 720,
      language: 'English',
    });

    expect(res.conceptTitle).toBe('High-Contrast Launch Thumbnail');
    expect(res.palette.backgroundHex).toBe('#090E1B');
    // Invalid hex falls back cleanly to safe hex
    expect(res.palette.surfaceHex).toMatch(/^#[0-9A-F]{6}$/);
    // Disallowed font name is sanitized against loaded webfonts allowlist
    expect(DESIGN_FONT_OPTIONS.some((f) => f.id === res.typography.headingFont)).toBe(true);
    expect(res.typography.bodyFont).toBe('Cairo');
    expect(res.disclaimer).toBe(DESIGN_AI_HONEST_DISCLAIMER);
  });
});

describe('Stage 8 — Canvas Presets, Templates, Arabic RTL, Geometry & Safe Deletions', () => {
  it('provides 14 dimension presets, 12 built-in templates (including 2 Arabic RTL), and 7 webfonts', () => {
    expect(DESIGN_DIMENSION_PRESETS).toHaveLength(14);
    expect(DESIGN_DIMENSION_PRESETS.some((p) => p.id === 'yt-thumbnail' && p.width === 1280 && p.height === 720)).toBe(true);
    expect(DESIGN_DIMENSION_PRESETS.some((p) => p.id === 'ig-square' && p.width === 1080 && p.height === 1080)).toBe(true);
    expect(DESIGN_DIMENSION_PRESETS.some((p) => p.id === 'ig-story' && p.width === 1080 && p.height === 1920)).toBe(true);
    expect(DESIGN_DIMENSION_PRESETS.some((p) => p.id === 'custom')).toBe(true);

    expect(INITIAL_DESIGN_TEMPLATES.length).toBeGreaterThanOrEqual(12);
    const arabicTemplates = INITIAL_DESIGN_TEMPLATES.filter((t) => t.language === 'Arabic');
    expect(arabicTemplates.length).toBeGreaterThanOrEqual(2);

    expect(DESIGN_FONT_OPTIONS.some((f) => f.id === 'Cairo' && f.supportsArabic)).toBe(true);
    expect(DESIGN_FONT_OPTIONS.some((f) => f.id === 'Tajawal' && f.supportsArabic)).toBe(true);
  });

  it('detects Arabic RTL text and converts HEX <-> RGB accurately', () => {
    expect(containsArabicText('مرحبا بكم في استوديو التصميم')).toBe(true);
    expect(containsArabicText('CreatorFlow Studio')).toBe(false);
    expect(resolveTextDirection({ text: 'تصميم احترافي', textDirection: 'auto' })).toBe('rtl');
    expect(resolveTextDirection({ text: 'Hello World', textDirection: 'auto' })).toBe('ltr');

    expect(hexToRgb('#22D3EE')).toEqual({ r: 34, g: 211, b: 238 });
    expect(rgbToHex(34, 211, 238)).toBe('#22D3EE');
  });

  it('aligns, distributes, snaps, reorders layers, and groups/ungroups accurately', () => {
    const els: DesignElement[] = [
      { id: 'a', name: 'A', type: 'shape', x: 100, y: 100, width: 100, height: 100, rotation: 0, opacity: 1, visible: true, locked: false },
      { id: 'b', name: 'B', type: 'shape', x: 250, y: 200, width: 100, height: 100, rotation: 0, opacity: 1, visible: true, locked: false },
      { id: 'c', name: 'C', type: 'shape', x: 700, y: 300, width: 100, height: 100, rotation: 0, opacity: 1, visible: true, locked: false },
    ];

    const centered = alignDesignElements(els, ['a'], 'center-h', 1000, 1000);
    expect(centered[0].x).toBe(450);

    const distributed = distributeDesignElements(els, ['a', 'b', 'c'], 'horizontal');
    expect(distributed[0].x).toBe(100);
    expect(distributed[1].x).toBe(400);
    expect(distributed[2].x).toBe(700);

    const snapped = computeSnapPosition(
      { id: 'a', x: 447, y: 452, width: 100, height: 100 },
      els.slice(1),
      1000,
      1000,
      8
    );
    expect(snapped.x).toBe(450);
    expect(snapped.y).toBe(450);
    expect(snapped.guides.length).toBe(2);

    const movedFront = moveLayerOrder(els, 'a', 'front');
    expect(movedFront.map((e) => e.id)).toEqual(['b', 'c', 'a']);

    const { elements: grouped, groupId } = groupSelectedElements(els, ['a', 'b']);
    expect(groupId).toBeTruthy();
    expect(grouped[0].groupId).toBe(groupId);
    expect(grouped[1].groupId).toBe(groupId);

    const ungrouped = ungroupSelectedElements(grouped, ['a']);
    expect(ungrouped[0].groupId).toBeNull();
    expect(ungrouped[1].groupId).toBeNull();
  });

  it('protects designs when deleting custom templates, collections, or brand kits', () => {
    const customTpl = {
      ...INITIAL_DESIGN_TEMPLATES[0],
      id: 'dtpl-custom-1',
      name: 'My Custom Template',
      isBuiltIn: false,
    };
    const design = createDesignFromTemplate(customTpl, {
      collectionId: INITIAL_DESIGN_COLLECTIONS[0].id,
    });
    design.brandKitId = INITIAL_BRAND_KITS[0].id;

    // Built-in templates cannot be deleted
    const builtInAttempt = removeDesignTemplateSafely(
      INITIAL_DESIGN_TEMPLATES,
      [design],
      INITIAL_DESIGN_TEMPLATES[0].id
    );
    expect(builtInAttempt.templates.length).toBe(INITIAL_DESIGN_TEMPLATES.length);

    // Custom template deletion preserves design and clears templateId
    const customDel = removeDesignTemplateSafely([customTpl], [design], customTpl.id);
    expect(customDel.templates).toHaveLength(0);
    expect(customDel.designs).toHaveLength(1);
    expect(customDel.designs[0].templateId).toBeNull();

    // Collection & Brand Kit deletions preserve design
    const colDel = removeDesignCollectionSafely(
      INITIAL_DESIGN_COLLECTIONS,
      [design],
      INITIAL_DESIGN_COLLECTIONS[0].id
    );
    expect(colDel.designs).toHaveLength(1);
    expect(colDel.designs[0].collectionId).toBeNull();

    const kitDel = removeBrandKitSafely(INITIAL_BRAND_KITS, [design], INITIAL_BRAND_KITS[0].id);
    expect(kitDel.designs).toHaveLength(1);
    expect(kitDel.designs[0].brandKitId).toBeNull();
  });

  it('creates pre-linked designs from Video Projects, Scripts, Snapshots, and Duplicates', () => {
    const mockVideo: VideoProductionProject = {
      id: 'vid-1',
      title: 'How to Film Crisp Lighting',
      description: 'Lighting tutorial',
      videoType: 'Tutorial',
      platform: 'YouTube',
      aspectRatio: '16:9',
      resolutionPreference: '1080p Full HD',
      frameRatePreference: '30fps',
      estimatedDurationSec: 420,
      targetAudience: 'Creators',
      language: 'English',
      tone: 'Practical',
      objective: 'Teach lighting',
      visualStyle: 'Studio',
      editingStyle: 'Clean',
      productionMethod: 'Hybrid',
      contentCategory: 'Education',
      status: 'in-production',
      tags: ['lighting'],
      scenes: [],
      shots: [],
      visualPrompts: [],
      voiceoverSegments: [],
      recordingChecklist: [],
      checklistTasks: [],
      projectMediaAssetIds: [],
      requiredMediaItems: [],
      editingNotes: '',
      potentialChallenges: [],
      createdAt: '2026-10-01',
      updatedAt: '2026-10-01',
    };
    const fromVideo = createDesignFromVideoProject(mockVideo);
    expect(fromVideo.videoProjectId).toBe('vid-1');
    expect(fromVideo.width).toBe(1280);
    expect(fromVideo.height).toBe(720);

    const mockScript: StudioScript = {
      id: 'scr-1',
      title: 'دليل صناعة المحتوى',
      description: 'سكربت تعليمي',
      scriptType: 'Explainer',
      platform: 'Instagram',
      targetAudience: 'صناع المحتوى',
      language: 'Arabic',
      tone: 'عملي',
      objective: 'تعليمي',
      status: 'draft',
      sections: [
        {
          id: 'sec-1',
          type: 'hook',
          title: 'Hook',
          order: 1,
          content: 'ابدأ بخطاف بصري قوي',
          estimatedSec: 10,
          visualDirections: '',
          cameraNotes: '',
          audioNotes: '',
          onScreenText: '',
          transition: '',
          productionNotes: '',
        },
      ],
      scenes: [],
      cta: 'تابع الحساب',
      productionNotes: '',
      tags: ['arabic'],
      mediaAssetIds: [],
      versions: [],
      createdAt: '2026-10-01',
      updatedAt: '2026-10-01',
    };
    const fromScript = createDesignFromScript(mockScript);
    expect(fromScript.scriptId).toBe('scr-1');
    expect(fromScript.language).toBe('Arabic');

    const snap = createSnapshotFromDesign(fromVideo, 'Checkpoint 1');
    expect(snap.elements.length).toBe(fromVideo.elements.length);

    const dup = duplicateDesignProject(fromVideo);
    expect(dup.id).not.toBe(fromVideo.id);
    expect(dup.title).toContain('(Copy)');
  });
});

describe('Stage 8 — Sanitized SVG, Reliable PDF 1.4, Editable JSON & Cloud Sync', () => {
  it('generates XSS-sanitized SVG output with XML escaping, blocked javascript: URLs, and RTL support', () => {
    const design = createBlankDesignProject({ title: 'Security Test', language: 'Arabic' });
    design.elements.push({
      id: 'el-xss',
      name: 'Malicious Text',
      type: 'text',
      x: 40,
      y: 40,
      width: 400,
      height: 120,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: '<script>alert(1)</script> مرحبا & "test"',
      fontFamily: 'Cairo',
      fontSize: 36,
      color: 'javascript:alert(1)',
      textDirection: 'rtl',
    });
    design.elements.push({
      id: 'el-bad-img',
      name: 'Unsafe Image',
      type: 'image',
      x: 50,
      y: 200,
      width: 200,
      height: 200,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      imageUrl: 'javascript:alert(1)',
    });

    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);

    const svg = renderDesignToSanitizedSvg(design);
    expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
    expect(svg).not.toContain('<script>');
    expect(svg).not.toContain('javascript:');
    expect(svg).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(svg).toContain('direction="rtl"');
  });

  it('builds a valid single-page PDF 1.4 binary with DCTDecode image stream, xref, and %%EOF', () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]);
    const pdfBytes = buildPdfFromJpegBytes(fakeJpeg, 1280, 720);
    const pdfText = new TextDecoder('latin1').decode(pdfBytes);

    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdfText).toContain('/Type /Catalog');
    expect(pdfText).toContain('/MediaBox [0 0 960 540]');
    expect(pdfText).toContain('/Filter /DCTDecode');
    expect(pdfText).toContain('/Width 1280 /Height 720');
    expect(pdfText).toContain('xref\n0 6\n');
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
  });

  it('round-trips editable JSON export and rejects malformed JSON imports', () => {
    const design = createBlankDesignProject({ title: 'Portable Thumbnail', presetId: 'yt-thumbnail' });
    const raw = serializeDesignToJson(design);
    const imported = parseImportedDesignJson(raw);

    expect(imported.id).not.toBe(design.id);
    expect(imported.width).toBe(1280);
    expect(imported.height).toBe(720);
    expect(imported.elements.length).toBe(design.elements.length);

    expect(() => parseImportedDesignJson('not valid json')).toThrow();
    expect(() => parseImportedDesignJson(JSON.stringify({ hello: 'world' }))).toThrow();
  });

  it('non-destructively merges local and cloud Design Studio state and remaps project IDs', () => {
    const localDesign = createBlankDesignProject({
      title: 'Local Guest Cover',
      projectId: 'proj-local-1',
    });
    const cloudDesign = createBlankDesignProject({
      title: 'Cloud Cover',
      projectId: 'cloud-proj-1',
    });

    const localSnap: WorkspaceSnapshot = {
      projects: INITIAL_SAMPLE_PROJECTS,
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: [],
      plannerItems: [],
      designs: [localDesign],
      designTemplates: INITIAL_DESIGN_TEMPLATES,
      designCollections: INITIAL_DESIGN_COLLECTIONS,
      brandKits: INITIAL_BRAND_KITS,
      colorPalettes: INITIAL_COLOR_PALETTES,
      mediaAssets: [],
      assistantMessages: [],
      settings: INITIAL_USER_SETTINGS,
    };

    const cloudSnap: WorkspaceSnapshot = {
      ...localSnap,
      designs: [cloudDesign],
    };

    const { merged } = mergeCloudIntoLocalWorkspace(localSnap, cloudSnap, {
      cloudLegacyMaps: {
        projects: { 'proj-local-1': 'cloud-proj-1' },
        mediaAssets: {},
        ideas: {},
        plannerItems: {},
        assistantMessages: {},
      },
    });

    expect(merged.designs?.length).toBe(2);
    const preservedLocal = merged.designs?.find((d) => d.id === localDesign.id);
    expect(preservedLocal?.projectId).toBe('cloud-proj-1');
  });
});
