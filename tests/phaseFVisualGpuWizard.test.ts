import { describe, expect, it, vi, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  CREATIVE_ACCENT_TOKENS,
  PAGE_ACCENT_MAP,
  STAGE_ACCENT_MAP,
  type CreativeAccentKey,
} from '../src/styles/designTokens';
import {
  detectGpuCapabilities,
  getInitialGpuSnapshot,
} from '../src/lib/gpuCapabilities';
import { CreativePrismStage3D } from '../src/components/visuals/CreativePrismStage3D';
import { LottieMotionBadge } from '../src/components/visuals/LottieMotionBadge';
import {
  CreatorMotionRoot,
  AnimatedPageContainer,
  StaggerGrid,
  StaggerCard,
  AnimatedAmbientBackdrop,
} from '../src/components/visuals/MotionPrimitives';
import {
  SMART_WIZARD_DRAFT_STORAGE_KEY,
  SmartWorkflowAssistant,
  buildWizardDraftKey,
  clearWizardDraft,
  readWizardDraft,
  writeWizardDraft,
} from '../src/components/ui';

describe('Phase F — Multi-Accent Visuals, GPU Capabilities & Smart Workflow Assistant', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(SMART_WIZARD_DRAFT_STORAGE_KEY);
    }
  });

  it('defines all 6 coordinated creative accents across stages and all 15 routes', () => {
    const keys: CreativeAccentKey[] = [
      'purple',
      'cyan',
      'coral',
      'orange',
      'pink',
      'mint',
    ];
    expect(Object.keys(CREATIVE_ACCENT_TOKENS)).toEqual(keys);

    for (const key of keys) {
      const token = CREATIVE_ACCENT_TOKENS[key];
      expect(token.solidBg).toBeTruthy();
      expect(token.softSurface).toBeTruthy();
      expect(token.border).toBeTruthy();
      expect(token.text).toBeTruthy();
      expect(token.icon).toBeTruthy();
      expect(token.dot).toBeTruthy();
      expect(token.ring).toBeTruthy();
    }

    expect(Object.keys(STAGE_ACCENT_MAP)).toEqual([
      'Idea',
      'Planning',
      'Script',
      'Production',
      'Design',
      'Review',
      'Publish',
      'Analytics',
    ]);

    expect(Object.keys(PAGE_ACCENT_MAP)).toHaveLength(15);
    expect(PAGE_ACCENT_MAP['idea-lab']).toBe('orange');
    expect(PAGE_ACCENT_MAP['planner']).toBe('cyan');
    expect(PAGE_ACCENT_MAP['script-studio']).toBe('purple');
    expect(PAGE_ACCENT_MAP['video-studio']).toBe('coral');
    expect(PAGE_ACCENT_MAP['design-studio']).toBe('pink');
    expect(PAGE_ACCENT_MAP['publish-center']).toBe('mint');
  });

  it('probes GPU capabilities safely without crashing when WebGPU/WebGL2 are absent and honors reduced motion', async () => {
    const snapshot = getInitialGpuSnapshot(false);
    expect(['webgpu', 'webgl2', 'webgl-software', 'css-fallback']).toContain(
      snapshot.tier
    );
    expect(snapshot.maxPixelRatio).toBeGreaterThanOrEqual(1);
    expect(snapshot.maxPixelRatio).toBeLessThanOrEqual(2);

    const reducedSnapshot = getInitialGpuSnapshot(true);
    expect(reducedSnapshot.prefersReducedMotion).toBe(true);

    const asyncReport = await detectGpuCapabilities(true);
    expect(asyncReport.prefersReducedMotion).toBe(true);
    expect(['webgpu', 'webgl2', 'webgl-software', 'css-fallback']).toContain(
      asyncReport.tier
    );
  });

  it('exports Three.js, Lottie, and Framer Motion visual primitives with battery and reduced-motion guards', () => {
    expect(CreativePrismStage3D).toBeDefined();
    expect(LottieMotionBadge).toBeDefined();
    expect(CreatorMotionRoot).toBeDefined();
    expect(AnimatedPageContainer).toBeDefined();
    expect(StaggerGrid).toBeDefined();
    expect(StaggerCard).toBeDefined();
    expect(AnimatedAmbientBackdrop).toBeDefined();

    const prismSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/visuals/CreativePrismStage3D.tsx'),
      'utf8'
    );
    expect(prismSrc).toContain('detectGpuCapabilities');
    expect(prismSrc).toContain('IntersectionObserver');
    expect(prismSrc).toContain('visibilitychange');
    expect(prismSrc).toContain('prefersReducedMotion');
    expect(prismSrc).toContain('RoomEnvironment');
    expect(prismSrc).toContain('renderer?.dispose()');

    const lottieSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/visuals/LottieMotionBadge.tsx'),
      'utf8'
    );
    expect(lottieSrc).toContain('lottie-web');
    expect(lottieSrc).toContain('IntersectionObserver');
    expect(lottieSrc).toContain('prefers-reduced-motion');
    expect(lottieSrc).toContain('anim?.destroy()');
  });

  it('persists and clears SmartWorkflowAssistant drafts per wizard and active project', () => {
    expect(SmartWorkflowAssistant).toBeDefined();
    expect(buildWizardDraftKey('idea-lab', 'proj_42')).toBe('idea-lab:proj_42');
    expect(buildWizardDraftKey('idea-lab', null)).toBe('idea-lab:global');

    const memStorage = new Map<string, string>();
    const fakeLocalStorage = {
      getItem: (k: string) => memStorage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memStorage.set(k, v);
      },
      removeItem: (k: string) => {
        memStorage.delete(k);
      },
    };
    const prevWindow = (globalThis as { window?: unknown }).window;
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: fakeLocalStorage },
      configurable: true,
      writable: true,
    });

    try {
      writeWizardDraft('script-studio', 'proj_7', {
        state: { title: 'Draft Hook', scriptType: 'YouTube Video' },
        stepId: 'hook-beats',
        updatedAt: '2026-12-29T00:00:00.000Z',
      });

      const restored = readWizardDraft<{ title: string; scriptType: string }>(
        'script-studio',
        'proj_7'
      );
      expect(restored?.state.title).toBe('Draft Hook');
      expect(restored?.stepId).toBe('hook-beats');

      clearWizardDraft('script-studio', 'proj_7');
      expect(readWizardDraft('script-studio', 'proj_7')).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'window', {
        value: prevWindow,
        configurable: true,
        writable: true,
      });
    }
  });

  it('wires SmartWorkflowAssistant with conditional shouldShow branching and optional steps across all 6 core studio tools', () => {
    const toolFiles = [
      'src/pages/IdeaLabPage.tsx',
      'src/pages/ContentPlannerPage.tsx',
      'src/pages/ScriptStudioPage.tsx',
      'src/pages/VideoStudioPage.tsx',
      'src/pages/DesignStudioPage.tsx',
      'src/pages/ProjectsPage.tsx',
    ];

    for (const relPath of toolFiles) {
      const content = fs.readFileSync(
        path.resolve(process.cwd(), relPath),
        'utf8'
      );
      expect(content, `${relPath} must use SmartWorkflowAssistant`).toContain(
        '<SmartWorkflowAssistant'
      );
      expect(content, `${relPath} must support conditional shouldShow`).toContain(
        'shouldShow:'
      );
      expect(content, `${relPath} must support optional skippable steps`).toContain(
        'optional: true'
      );
    }
  });
});
