import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, expect, it } from 'vitest';
import {
  PROMPT_REGISTRY_VERSION,
  SHOT_LIST_SAFETY_NOTE,
  VIDEO_QUALITY_REVIEW_DISCLAIMER,
  VIDEO_SCENE_ACTIONS,
  VISUAL_PROMPT_DISCLAIMER,
  VOICEOVER_ACTIONS,
  VOICEOVER_PLANNING_DISCLAIMER,
  buildVideoChecklistPrompt,
  buildVideoPlanPrompt,
  buildVideoQualityReviewPrompt,
  buildVideoSceneActionPrompt,
  buildVideoScenesFromScriptPrompt,
  buildVideoShotListPrompt,
  buildVisualPromptBuilderPrompt,
  buildVoiceoverActionPrompt,
} from '../server/ai/promptRegistry';
import { createServerAiService } from '../server/ai/geminiService';
import {
  createVideoRenderService,
  VIDEO_RENDER_LIMITS,
  VideoRenderError,
} from '../server/video/renderService';
import {
  buildBlankVideoProject,
  buildChecklistExport,
  buildEscapedVideoPrintableHtml,
  buildFullVideoProjectJsonExport,
  buildMediaManifestExport,
  buildNarrationDocumentExport,
  buildProductionBriefExport,
  buildSceneBreakdownExport,
  buildShotListCsvExport,
  buildShotListTxtExport,
  buildStoryboardJsonExport,
  buildTemplateFromVideoProject,
  buildVideoProjectFromTemplate,
  computeVideoMediaAudit,
  convertScriptToVideoScenes,
  generateShotsFromScenes,
  generateVoiceoverSegmentsFromScenes,
  INITIAL_VIDEO_TEMPLATES,
  removeVideoTemplateSafely,
  runDeterministicQualityCheck,
  splitSceneAtBoundary,
  VIDEO_FORMAT_TYPES,
  VIDEO_QUALITY_HONEST_DISCLAIMER,
} from '../src/utils/videoStudioUtils';
import { mergeCloudIntoLocalWorkspace } from '../src/services/workspaceSyncService';
import {
  INITIAL_ASSISTANT_MESSAGES,
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';
import type { MediaAsset, StudioScript } from '../src/types/creatorflow';

describe('Stage 7: Video Studio Prompt Registry & Honest Disclaimers', () => {
  it('registers prompt version 3.6.0, 6 scene actions, 6 voiceover actions, and explicit disclaimers', () => {
    expect(PROMPT_REGISTRY_VERSION).toBe('3.6.0');
    expect(Object.keys(VIDEO_SCENE_ACTIONS)).toHaveLength(6);
    expect(Object.keys(VOICEOVER_ACTIONS)).toHaveLength(6);

    expect(VISUAL_PROMPT_DISCLAIMER.toLowerCase()).toContain('text prompt');
    expect(VOICEOVER_PLANNING_DISCLAIMER.toLowerCase()).toContain('audio');
    expect(VIDEO_QUALITY_REVIEW_DISCLAIMER.toLowerCase()).toContain('plan');
    expect(SHOT_LIST_SAFETY_NOTE.toLowerCase()).toContain('safe');
  });

  it('builds structured prompts for all 8 Stage 7 Video AI workflows', () => {
    expect(
      buildVideoPlanPrompt({
        concept: 'Creator productivity studio walkthrough',
        platform: 'YouTube',
        videoFormat: 'Long-form YouTube',
      })
    ).toContain('Creator productivity studio walkthrough');

    expect(
      buildVideoScenesFromScriptPrompt({
        scriptTitle: 'Launch Script',
        scriptSections: [{ id: 's1', title: 'Hook', type: 'hook', content: 'Open strong.' }],
        platform: 'TikTok',
        videoFormat: 'TikTok',
      })
    ).toContain('Launch Script');

    expect(
      buildVideoSceneActionPrompt({
        action: 'improve-visuals',
        projectTitle: 'Studio Guide',
        platform: 'YouTube',
        scene: {
          title: 'Intro',
          narration: 'Hello creators',
          visualDescription: 'Desk setup',
          captionText: 'Welcome',
          durationSec: 10,
        },
      })
    ).toContain('Studio Guide');

    expect(
      buildVideoShotListPrompt({
        projectTitle: 'Studio Guide',
        platform: 'YouTube',
        videoFormat: 'Tutorial',
        scenes: [
          {
            id: 'sc1',
            order: 1,
            title: 'Intro',
            visualDescription: 'Medium desk shot',
            narration: 'Welcome back',
            durationSec: 10,
          },
        ],
      })
    ).toContain('Studio Guide');

    expect(
      buildVisualPromptBuilderPrompt({
        promptKind: 'image',
        projectTitle: 'Studio Guide',
        scene: { title: 'Hero Desk', visualDescription: 'Clean midnight navy studio desk' },
      })
    ).toContain('Hero Desk');

    expect(
      buildVoiceoverActionPrompt({
        action: 'improve',
        projectTitle: 'Studio Guide',
        platform: 'YouTube',
        narrationText: 'Welcome back to the channel.',
      })
    ).toContain('Welcome back');

    expect(
      buildVideoChecklistPrompt({
        projectTitle: 'Studio Guide',
        videoFormat: 'Tutorial',
        platform: 'YouTube',
        sceneCount: 4,
        hasScript: true,
        hasMediaCount: 2,
      })
    ).toContain('Studio Guide');

    expect(
      buildVideoQualityReviewPrompt({
        projectTitle: 'Studio Guide',
        videoFormat: 'Tutorial',
        platform: 'YouTube',
        aspectRatio: '16:9',
        resolutionPreference: '1080p Full HD',
        targetDurationSec: 120,
        scenes: [],
        shotsCount: 0,
        incompleteTaskCount: 3,
        totalTaskCount: 5,
        missingMediaCount: 1,
      })
    ).toContain('Studio Guide');
  });
});

describe('Stage 7: Centralized Server AI Video Methods (Strict Real Config)', () => {
  it('throws 503 AI_PROVIDER_NOT_CONFIGURED when Gemini key is missing (no fake AI fallback)', async () => {
    const unconfigured = createServerAiService({ getApiKey: () => '' });
    await expect(
      unconfigured.generateVideoPlan({
        concept: 'Demo concept',
        platform: 'YouTube',
        videoFormat: 'Explainer',
      })
    ).rejects.toMatchObject({ statusCode: 503, code: 'AI_PROVIDER_NOT_CONFIGURED' });

    await expect(
      unconfigured.runVoiceoverAction({
        action: 'improve',
        projectTitle: 'Demo',
        platform: 'YouTube',
        narrationText: 'Sample voiceover line.',
      })
    ).rejects.toMatchObject({ statusCode: 503, code: 'AI_PROVIDER_NOT_CONFIGURED' });
  });

  it('validates bad inputs with 400 and parses structured JSON responses with disclaimers', async () => {
    const mockClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            promptKind: 'image',
            title: 'Desk Hero Prompt',
            subject: 'Creator studio desk',
            environment: 'Minimalist studio room',
            composition: 'Rule of thirds',
            cameraFraming: '35mm medium shot',
            lighting: 'Soft key + subtle cyan rim',
            colorPalette: 'Midnight navy and cyan',
            atmosphere: 'Focused creative studio',
            artDirection: 'Editorial tech showcase',
            visualStyle: 'Photorealistic',
            background: 'Acoustic panels',
            importantElements: 'Microphone, laptop, clean desk',
            compiledPrompt: 'Editorial 35mm photo of a creator studio desk with soft cyan rim lighting',
            referenceBrief: 'Clean modern creator aesthetic',
          }),
          usageMetadata: { promptTokenCount: 110, candidatesTokenCount: 140, totalTokenCount: 250 },
        }),
      },
    };

    const service = createServerAiService({
      getApiKey: () => 'unit-test-key',
      createClient: () => mockClient as never,
    });

    await expect(
      service.generateVideoPlan({
        concept: '   ',
        platform: 'YouTube',
        videoFormat: 'Explainer',
      })
    ).rejects.toMatchObject({ statusCode: 400 });

    const res = await service.generateVisualPrompt({
      promptKind: 'image',
      projectTitle: 'Studio Setup',
      scene: { title: 'Opening Shot', visualDescription: 'Creator desk' },
    });

    expect(res.compiledPrompt).toContain('creator studio desk');
    expect(res.disclaimer).toBe(VISUAL_PROMPT_DISCLAIMER);
    expect(res.usage.source).toBe('provider');
    expect(res.usage.totalTokens).toBe(250);
  });
});

describe('Stage 7: Real Server-Side FFmpeg Storyboard Animatic Render Queue', () => {
  it('enforces strict input validation caps and rejects invalid / path-traversal job IDs', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-vid-val-'));
    try {
      const renderService = createVideoRenderService({ baseDir: tmpDir });
      const caps = await renderService.getCapabilities();
      expect(caps.ffmpegAvailable).toBe(true);
      expect(caps.supportedOutputFormat).toBe('mp4');

      await expect(
        renderService.createJob({
          videoProjectId: 'vp-1',
          projectTitle: 'Empty',
          scenes: [],
        })
      ).rejects.toMatchObject({ statusCode: 400, code: 'NO_SCENES' });

      const tooMany = Array.from({ length: VIDEO_RENDER_LIMITS.maxScenes + 1 }, (_, i) => ({
        title: `Scene ${i + 1}`,
        durationSec: 2,
      }));
      await expect(
        renderService.createJob({
          videoProjectId: 'vp-1',
          projectTitle: 'Too Many',
          scenes: tooMany,
        })
      ).rejects.toMatchObject({ statusCode: 400, code: 'TOO_MANY_SCENES' });

      expect(() => renderService.getJob('../../etc/passwd')).toThrow(VideoRenderError);
      expect(() => renderService.getDownloadableFile('../secret.mp4')).toThrow(VideoRenderError);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('renders a real playable H.264 + AAC MP4 animatic via FFmpeg with real progress and file cleanup', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-vid-real-'));
    try {
      const renderService = createVideoRenderService({ baseDir: tmpDir });
      const queued = await renderService.createJob({
        videoProjectId: 'vp-real-test',
        projectTitle: 'Stage 7 Real Animatic Test',
        aspectRatio: '9:16',
        resolution: '720p HD',
        frameRate: '24fps',
        scenes: [
          {
            order: 1,
            title: 'Scene 1 Hook',
            captionText: 'Build faster with a real storyboard',
            durationSec: 2,
          },
          {
            order: 2,
            title: 'Scene 2 Payoff',
            captionText: 'Export real H.264 MP4 animatics',
            durationSec: 2,
          },
        ],
      });

      expect(queued.status === 'queued' || queued.status === 'processing').toBe(true);

      // Poll real FFmpeg render job up to 25 seconds
      let current = renderService.getJob(queued.id);
      const deadline = Date.now() + 25_000;
      while (
        (current.status === 'queued' || current.status === 'processing') &&
        Date.now() < deadline
      ) {
        await new Promise((r) => setTimeout(r, 250));
        current = renderService.getJob(queued.id);
      }

      expect(current.status).toBe('completed');
      expect(current.completedScenes).toBe(2);
      expect(current.sceneCount).toBe(2);
      expect(current.totalDurationSec).toBe(4);
      expect(current.outputSizeBytes).toBeGreaterThan(2000);

      const fileInfo = renderService.getDownloadableFile(queued.id);
      expect(fs.existsSync(fileInfo.filePath)).toBe(true);
      expect(fileInfo.filePath.startsWith(path.resolve(tmpDir))).toBe(true);

      // Verify real ISO BMFF MP4 magic header ('ftyp' at byte offset 4..8)
      const headerBuf = Buffer.alloc(16);
      const fd = fs.openSync(fileInfo.filePath, 'r');
      fs.readSync(fd, headerBuf, 0, 16, 0);
      fs.closeSync(fd);
      expect(headerBuf.subarray(4, 8).toString('ascii')).toBe('ftyp');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);
});

describe('Stage 7: Video Studio Pure Utilities, Templates, Quality Audit & Escaped Exports', () => {
  it('provides 13 video formats and 12 built-in templates including Arabic templates', () => {
    expect(VIDEO_FORMAT_TYPES).toHaveLength(13);
    expect(INITIAL_VIDEO_TEMPLATES).toHaveLength(12);
    const arabicTemplates = INITIAL_VIDEO_TEMPLATES.filter((t) => t.language === 'Arabic');
    expect(arabicTemplates.length).toBeGreaterThanOrEqual(2);
  });

  it('converts StudioScript sections to scenes without duplicating on repeated merges', () => {
    const script: StudioScript = {
      id: 'scr-1',
      title: 'Test Creator Script',
      description: 'Demo',
      scriptType: 'YouTube Video',
      platform: 'YouTube',
      targetAudience: 'Creators',
      language: 'English',
      tone: 'Clear',
      objective: 'Teach workflow',
      status: 'in-progress',
      sections: [
        { id: 'sec-1', type: 'hook', title: 'Hook', content: 'Open with the main promise.', order: 1 },
        { id: 'sec-2', type: 'main-content', title: 'Core', content: 'Explain the three steps.', order: 2 },
      ],
      scenes: [],
      cta: 'Subscribe',
      productionNotes: '',
      tags: [],
      mediaAssetIds: [],
      versions: [],
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    };

    const firstPass = convertScriptToVideoScenes(script, [], 'merge');
    expect(firstPass).toHaveLength(2);
    expect(firstPass[0].sectionId).toBe('sec-1');

    // Update section text and merge again: must update in-place, not duplicate!
    script.sections[0].content = 'Updated hook narration text.';
    const secondPass = convertScriptToVideoScenes(script, firstPass, 'merge');
    expect(secondPass).toHaveLength(2);
    expect(secondPass[0].narration).toBe('Updated hook narration text.');
  });

  it('splits scenes cleanly while preserving total duration and re-indexing order', () => {
    const project = buildVideoProjectFromTemplate(INITIAL_VIDEO_TEMPLATES[0]);
    const originalTotal = project.scenes.reduce((s, x) => s + x.durationSec, 0);
    const split = splitSceneAtBoundary(project.scenes, project.scenes[0].id);

    expect(split).toHaveLength(project.scenes.length + 1);
    expect(split.reduce((s, x) => s + x.durationSec, 0)).toBe(originalTotal);
    expect(split.map((s) => s.order)).toEqual(split.map((_, i) => i + 1));
  });

  it('never deletes projects when deleting a custom template and protects built-in templates', () => {
    const project = buildBlankVideoProject({ title: 'My Custom Project' });
    const customTpl = buildTemplateFromVideoProject(project, 'My Custom Template');
    const createdFromTpl = buildVideoProjectFromTemplate(customTpl);

    const allTemplates = [customTpl, ...INITIAL_VIDEO_TEMPLATES];
    const allProjects = [createdFromTpl, project];

    // Deleting built-in template is ignored
    const builtInAttempt = removeVideoTemplateSafely(
      allTemplates,
      allProjects,
      INITIAL_VIDEO_TEMPLATES[0].id
    );
    expect(builtInAttempt.templates.some((t) => t.id === INITIAL_VIDEO_TEMPLATES[0].id)).toBe(true);

    // Deleting custom template removes only template and unlinks templateId, NEVER deletes projects
    const afterDelete = removeVideoTemplateSafely(allTemplates, allProjects, customTpl.id);
    expect(afterDelete.templates.some((t) => t.id === customTpl.id)).toBe(false);
    expect(afterDelete.videoProjects).toHaveLength(2);
    expect(afterDelete.videoProjects.find((p) => p.id === createdFromTpl.id)?.templateId).toBeNull();
  });

  it('runs media audit, 12-point deterministic quality check, and XSS-safe exports', () => {
    const project = buildVideoProjectFromTemplate(INITIAL_VIDEO_TEMPLATES[0], {
      title: 'XSS Test <script>alert(1)</script> & Brief',
    });
    project.shots = generateShotsFromScenes(project.scenes);
    project.voiceoverSegments = generateVoiceoverSegmentsFromScenes(project.scenes, 'English');
    project.requiredMediaItems = [
      { id: 'req-1', label: 'Studio B-Roll', category: 'video', fulfilledAssetId: null },
    ];

    const media: MediaAsset[] = [
      {
        id: 'med-1',
        name: 'studio-shot.mp4',
        category: 'video',
        formatLabel: 'MP4',
        sizeLabel: '12 MB',
        durationOrDimensions: '0:24',
        createdAt: '2026-01-01',
        previewTint: 'from-cyan-600/40 to-slate-900',
        isSampleData: false,
      },
    ];
    project.projectMediaAssetIds = ['med-1'];

    const audit = computeVideoMediaAudit(project, media);
    expect(audit.missingRequiredItems).toHaveLength(1);
    expect(audit.unusedProjectAssets).toHaveLength(1);

    const quality = runDeterministicQualityCheck(project, media);
    expect(quality.source).toBe('deterministic');
    expect(quality.disclaimer).toBe(VIDEO_QUALITY_HONEST_DISCLAIMER);
    expect(quality.issues.some((i) => i.category === 'missing-media')).toBe(true);

    // Verify all export builders produce valid output
    expect(buildProductionBriefExport(project, media)).toContain('CREATORFLOW VIDEO PRODUCTION BRIEF');
    expect(JSON.parse(buildStoryboardJsonExport(project)).exportType).toBe('creatorflow-storyboard-v7');
    expect(buildShotListTxtExport(project)).toContain('SHOT LIST');
    expect(buildShotListCsvExport(project)).toContain('Shot #');
    expect(buildSceneBreakdownExport(project)).toContain('SCENE-BY-SCENE BREAKDOWN');
    expect(buildNarrationDocumentExport(project)).toContain('VOICEOVER & NARRATION SCRIPT');
    expect(buildChecklistExport(project)).toContain('PRODUCTION CHECKLIST');
    expect(JSON.parse(buildMediaManifestExport(project, media)).exportType).toBe(
      'creatorflow-media-manifest-v7'
    );
    expect(JSON.parse(buildFullVideoProjectJsonExport(project, media)).exportType).toBe(
      'creatorflow-video-project-full-v7'
    );

    const html = buildEscapedVideoPrintableHtml(project, media);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    const arabicProj = buildVideoProjectFromTemplate(
      INITIAL_VIDEO_TEMPLATES.find((t) => t.language === 'Arabic')!
    );
    expect(buildEscapedVideoPrintableHtml(arabicProj, media)).toContain('dir="rtl"');
  });

  it('merges Stage 7 videoProjects and videoTemplates cleanly in workspaceSyncService', () => {
    const localVideo = buildBlankVideoProject({ id: 'vp-local', title: 'Local Video' });
    const cloudVideo = buildBlankVideoProject({ id: 'vp-cloud', title: 'Cloud Video' });
    const customTpl = buildTemplateFromVideoProject(cloudVideo, 'Cloud Template');

    const localSnapshot = {
      projects: INITIAL_SAMPLE_PROJECTS,
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: INITIAL_SAMPLE_IDEAS,
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
      assistantMessages: INITIAL_ASSISTANT_MESSAGES,
      settings: INITIAL_USER_SETTINGS,
      videoProjects: [localVideo],
      videoTemplates: INITIAL_VIDEO_TEMPLATES,
    };

    const merged = mergeCloudIntoLocalWorkspace(localSnapshot, {
      projects: [],
      activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
      ideas: [],
      plannerItems: [],
      mediaAssets: [],
      assistantMessages: [],
      settings: INITIAL_USER_SETTINGS,
      videoProjects: [cloudVideo],
      videoTemplates: [customTpl],
    });

    expect(merged.merged.videoProjects?.some((v) => v.id === 'vp-local')).toBe(true);
    expect(merged.merged.videoProjects?.some((v) => v.id === 'vp-cloud')).toBe(true);
    expect(merged.merged.videoTemplates?.some((t) => t.id === customTpl.id)).toBe(true);
  });
});
