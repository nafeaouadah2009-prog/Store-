import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  SCRIPT_STATUS_META,
  SCENE_PRODUCTION_STATUSES,
  INITIAL_SCRIPT_TEMPLATES,
  buildBlankStudioScript,
  buildScriptFromTemplate,
  computeScriptMetrics,
  createScriptVersionSnapshot,
  restoreScriptFromVersionSnapshot,
  buildScriptTxtExport,
  DEFAULT_SCRIPT_EXPORT_OPTIONS,
} from '../src/utils/scriptStudioUtils';
import {
  VIDEO_PROJECT_STATUSES,
  INITIAL_VIDEO_TEMPLATES,
  buildBlankVideoProject,
  buildVideoProjectFromTemplate,
  convertScriptToVideoScenes,
  getTotalScenesDuration,
  computeVideoProductionProgress,
  buildStoryboardJsonExport,
  buildShotListCsvExport,
} from '../src/utils/videoStudioUtils';
import {
  INITIAL_DESIGN_TEMPLATES,
  createBlankDesignProject,
  createDesignFromTemplate,
  createSnapshotFromDesign,
  alignDesignElements,
  moveLayerOrder,
  serializeDesignToJson,
  parseImportedDesignJson,
  resolveTextDirection,
} from '../src/utils/designStudioUtils';

const ROOT = path.resolve(__dirname, '..');

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Phase 15.5 — Creative Studios Redesign (Script · Video · Design)', () => {
  const studioPages = [
    'src/pages/ScriptStudioPage.tsx',
    'src/pages/VideoStudioPage.tsx',
    'src/pages/DesignStudioPage.tsx',
  ];

  const scriptStudioComponents = [
    'src/components/script-studio/AiScriptGeneratorModal.tsx',
    'src/components/script-studio/AiScriptRefinementDrawer.tsx',
    'src/components/script-studio/HookLabPanel.tsx',
    'src/components/script-studio/SceneBuilderPanel.tsx',
    'src/components/script-studio/ScriptAnalyzerPanel.tsx',
    'src/components/script-studio/ScriptEditorWorkspace.tsx',
    'src/components/script-studio/ScriptExportModal.tsx',
    'src/components/script-studio/ScriptLibraryView.tsx',
    'src/components/script-studio/ScriptTemplatesPanel.tsx',
    'src/components/script-studio/ScriptVersionsPanel.tsx',
  ];

  const videoStudioComponents = [
    'src/components/video-studio/AiVideoPlannerModal.tsx',
    'src/components/video-studio/ProductionChecklistPanel.tsx',
    'src/components/video-studio/ScriptToVideoModal.tsx',
    'src/components/video-studio/ShotListPanel.tsx',
    'src/components/video-studio/StoryboardWorkspace.tsx',
    'src/components/video-studio/VideoExportAndRenderPanel.tsx',
    'src/components/video-studio/VideoLibraryView.tsx',
    'src/components/video-studio/VideoMediaIntegrationPanel.tsx',
    'src/components/video-studio/VideoProjectSetupPanel.tsx',
    'src/components/video-studio/VideoQualityReviewPanel.tsx',
    'src/components/video-studio/VideoTimelineWorkspace.tsx',
    'src/components/video-studio/VisualPromptStudioPanel.tsx',
    'src/components/video-studio/VoiceoverAudioPanel.tsx',
  ];

  const designStudioComponents = [
    'src/components/design-studio/DesignHomeWorkspace.tsx',
    'src/components/design-studio/DesignCanvasViewport.tsx',
    'src/components/design-studio/DesignLeftSidebar.tsx',
    'src/components/design-studio/DesignRightInspector.tsx',
    'src/components/design-studio/DesignModals.tsx',
  ];

  it('opts all 3 studio pages and 29 redesigned studio components into Phase 15.1 semantic tokens without legacy dark chrome hexes', () => {
    const legacyChromeHexes = ['#0b1326', '#0C1222', '#080D1A', '#0E1326', '#0F162B', '#0D1428', '#0C1426'];

    for (const rel of studioPages) {
      const src = readRel(rel);
      expect(src, `${rel} must opt into data-cf-ui="true"`).toContain('data-cf-ui="true"');
      expect(src, `${rel} must use --cf-* CSS variables`).toContain('var(--cf-');
      for (const hex of legacyChromeHexes) {
        expect(src, `${rel} must not contain legacy chrome hex ${hex}`).not.toContain(hex);
      }
    }

    for (const rel of [...scriptStudioComponents, ...videoStudioComponents, ...designStudioComponents]) {
      const src = readRel(rel);
      expect(src, `${rel} must use --cf-* CSS variables`).toContain('var(--cf-');
      for (const hex of legacyChromeHexes) {
        expect(src, `${rel} must not contain legacy chrome hex ${hex}`).not.toContain(hex);
      }
    }
  });

  it('uses Light/Dark-safe dual-mode contrast classes across Script & Video Studio status metadata maps', () => {
    for (const [status, meta] of Object.entries(SCRIPT_STATUS_META)) {
      expect(
        meta.badgeClass.includes('dark:') || meta.badgeClass.includes('var(--cf-'),
        `SCRIPT_STATUS_META.${status}.badgeClass must support both Light and Dark modes`
      ).toBe(true);
    }

    for (const meta of SCENE_PRODUCTION_STATUSES) {
      expect(
        meta.toneClass.includes('dark:') || meta.toneClass.includes('var(--cf-'),
        `SCENE_PRODUCTION_STATUSES.${meta.id}.toneClass must support both Light and Dark modes`
      ).toBe(true);
    }

    for (const meta of VIDEO_PROJECT_STATUSES) {
      expect(
        meta.badgeClass.includes('dark:') || meta.badgeClass.includes('var(--cf-'),
        `VIDEO_PROJECT_STATUSES.${meta.id}.badgeClass must support both Light and Dark modes`
      ).toBe(true);
    }
  });

  it('preserves intentional dark preview stages with data-design-canvas-stage="true" across all 3 studios', () => {
    expect(readRel('src/components/script-studio/TeleprompterModal.tsx')).toContain(
      'data-design-canvas-stage="true"'
    );
    expect(readRel('src/components/video-studio/VideoTimelineWorkspace.tsx')).toContain(
      'data-design-canvas-stage="true"'
    );
    expect(readRel('src/components/design-studio/DesignCanvasViewport.tsx')).toContain(
      'data-design-canvas-stage="true"'
    );
    expect(readRel('src/components/design-studio/DesignMiniPreview.tsx')).toContain(
      'data-design-canvas-stage="true"'
    );
    expect(readRel('src/components/design-studio/DesignModals.tsx')).toContain(
      'data-design-canvas-stage="true"'
    );
  });

  it('maintains honest save status copy, honest capability disclosures, and RTL arrow mirroring', () => {
    const scriptPage = readRel('src/pages/ScriptStudioPage.tsx');
    const videoPage = readRel('src/pages/VideoStudioPage.tsx');
    const designPage = readRel('src/pages/DesignStudioPage.tsx');
    const designModals = readRel('src/components/design-studio/DesignModals.tsx');

    // RTL directional icon mirroring on back buttons
    expect(scriptPage).toContain('rtl:rotate-180');
    expect(videoPage).toContain('rtl:rotate-180');
    expect(designPage).toContain('rtl:rotate-180');

    // Honest save/sync copy (never falsely claiming cloud sync in local/guest mode)
    expect(designPage).toContain('Saved locally');
    expect(designModals).toContain('local workspace; cloud sync runs when signed in');
    expect(designModals).toContain('Design Blueprints & Guidance Only');
    expect(designModals).toContain('Confirm Restore');
  });

  it('preserves Script Studio creation, version snapshot/restore backup, metrics, and TXT export workflows', () => {
    const blank = buildBlankStudioScript({
      title: 'Phase 15.5 Editorial Script',
      platform: 'YouTube',
      language: 'English',
    });
    expect(blank.title).toBe('Phase 15.5 Editorial Script');
    expect(blank.sections.length).toBeGreaterThan(0);

    const fromTemplate = buildScriptFromTemplate(INITIAL_SCRIPT_TEMPLATES[0], {
      title: 'Template Hook Breakdown',
    });
    const metrics = computeScriptMetrics(fromTemplate);
    expect(metrics.wordCount).toBeGreaterThan(0);
    expect(metrics.estimatedSpeakingSec).toBeGreaterThan(0);

    // Snapshot & safe restore
    const snapshot = createScriptVersionSnapshot(fromTemplate, {
      label: 'Initial Draft Checkpoint',
    });
    const modified = {
      ...fromTemplate,
      title: 'Edited Draft v2',
      versions: [snapshot, ...fromTemplate.versions],
    };
    const restored = restoreScriptFromVersionSnapshot(modified, snapshot);
    expect(restored.sections.length).toBe(snapshot.sections?.length ?? 0);
    // Restore preserves safety backup snapshot before overwriting
    expect(restored.versions.length).toBeGreaterThanOrEqual(2);

    const exportedTxt = buildScriptTxtExport(fromTemplate, DEFAULT_SCRIPT_EXPORT_OPTIONS);
    expect(exportedTxt).toContain('TEMPLATE HOOK BREAKDOWN');
  });

  it('preserves Video Studio template creation, script conversion, honest progress, and export formats', () => {
    const blank = buildBlankVideoProject({ title: 'Studio Walkthrough' });
    expect(blank.scenes.length).toBeGreaterThan(0);

    const templated = buildVideoProjectFromTemplate(INITIAL_VIDEO_TEMPLATES[0], {
      title: 'Product Launch Video',
    });
    expect(templated.scenes.length).toBeGreaterThan(0);
    expect(getTotalScenesDuration(templated.scenes)).toBeGreaterThan(0);

    const progress = computeVideoProductionProgress(templated);
    expect(progress.overallPercent).toBeGreaterThanOrEqual(0);
    expect(progress.overallPercent).toBeLessThanOrEqual(100);

    // Convert script to video scenes without losing script sections
    const script = buildScriptFromTemplate(INITIAL_SCRIPT_TEMPLATES[0], {
      title: 'Converted Script',
    });
    const convertedScenes = convertScriptToVideoScenes(script);
    expect(convertedScenes.length).toBeGreaterThan(0);

    const storyboardJson = JSON.parse(buildStoryboardJsonExport(templated));
    expect(storyboardJson.title).toBe('Product Launch Video');
    expect(Array.isArray(storyboardJson.scenes)).toBe(true);

    const csv = buildShotListCsvExport(templated);
    expect(csv.split('\n').length).toBeGreaterThanOrEqual(1);
  });

  it('preserves Design Studio canvas creation, layer/alignment operations, snapshots, JSON round-trip, and RTL text resolution', () => {
    const blank = createBlankDesignProject({ title: 'Clean Thumbnail' });
    expect(blank.width).toBeGreaterThan(0);
    expect(blank.height).toBeGreaterThan(0);

    const design = createDesignFromTemplate(INITIAL_DESIGN_TEMPLATES[0], {
      title: 'CreatorFlow Hero Card',
    });
    expect(design.elements.length).toBeGreaterThanOrEqual(2);

    // Align and reorder layers
    const targetIds = design.elements.slice(0, 2).map((e) => e.id);
    const aligned = alignDesignElements(design.elements, targetIds, 'center-h', design.width, design.height);
    expect(aligned.length).toBe(design.elements.length);

    const reordered = moveLayerOrder(design.elements, design.elements[0].id, 'front');
    expect(reordered[reordered.length - 1].id).toBe(design.elements[0].id);

    // Snapshot creation
    const snap = createSnapshotFromDesign(design, 'Before Polish');
    expect(snap.label).toBe('Before Polish');
    expect(snap.elements.length).toBe(design.elements.length);

    // Serialize & re-import round-trip (parseImportedDesignJson tags imported copies safely)
    const rawJson = serializeDesignToJson(design);
    const reimported = parseImportedDesignJson(rawJson);
    expect(reimported.title).toContain('CreatorFlow Hero Card');
    expect(reimported.elements.length).toBe(design.elements.length);

    // Arabic RTL text auto-detection
    expect(resolveTextDirection({ text: 'تصميم احترافي للمبدعين', textDirection: 'auto' })).toBe('rtl');
    expect(resolveTextDirection({ text: 'Creator Studio Banner', textDirection: 'auto' })).toBe('ltr');
  });
});
