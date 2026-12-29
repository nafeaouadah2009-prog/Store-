/**
 * Runtime GPU Capability Probe for CreatorFlow
 *
 * Probes WebGPU, WebGL2, software rasterizer traps (SwiftShader/llvmpipe),
 * reduced-motion preferences, and low-power device heuristics without ever
 * assuming hardware acceleration or crashing in restricted Android WebViews.
 */

export type GpuRenderTier =
  | 'webgpu'
  | 'webgl2'
  | 'webgl-software'
  | 'css-fallback';

export interface GpuCapabilitiesReport {
  tier: GpuRenderTier;
  webgpuVerified: boolean;
  webgl2Available: boolean;
  isSoftwareGl: boolean;
  lowPowerMode: boolean;
  prefersReducedMotion: boolean;
  rendererLabel: string;
  maxPixelRatio: number;
}

const SOFTWARE_RENDERER_REGEX =
  /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;

function readSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function readLowPowerHeuristics(): boolean {
  if (typeof navigator === 'undefined') return false;
  try {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    if (nav.connection && nav.connection.saveData === true) {
      return true;
    }
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
      return true;
    }
    if (
      typeof nav.hardwareConcurrency === 'number' &&
      nav.hardwareConcurrency > 0 &&
      nav.hardwareConcurrency <= 2
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function probeWebGl2(): {
  available: boolean;
  isSoftwareGl: boolean;
  rendererLabel: string;
} {
  if (typeof document === 'undefined') {
    return {
      available: false,
      isSoftwareGl: false,
      rendererLabel: 'SSR',
    };
  }

  let canvas: HTMLCanvasElement | null = null;
  let gl: WebGL2RenderingContext | null = null;

  try {
    canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    }) as WebGL2RenderingContext | null;

    if (!gl) {
      return {
        available: false,
        isSoftwareGl: false,
        rendererLabel: 'No WebGL2',
      };
    }

    let rendererLabel = 'WebGL2 Hardware';
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const raw = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (typeof raw === 'string' && raw.trim().length > 0) {
          rendererLabel = raw.trim();
        }
      }
    } catch {
      // Ignore blocked debug info in privacy-hardened browsers
    }

    const isSoftwareGl = SOFTWARE_RENDERER_REGEX.test(rendererLabel);
    return {
      available: true,
      isSoftwareGl,
      rendererLabel,
    };
  } catch {
    return {
      available: false,
      isSoftwareGl: false,
      rendererLabel: 'WebGL2 Unavailable',
    };
  } finally {
    try {
      const loseCtx = gl?.getExtension('WEBGL_lose_context');
      loseCtx?.loseContext();
    } catch {
      // Ignore cleanup failure
    }
    canvas = null;
  }
}

export function getInitialGpuSnapshot(
  inAppReducedMotion = false
): GpuCapabilitiesReport {
  const prefersReducedMotion =
    inAppReducedMotion || readSystemReducedMotion();
  const lowPowerMode = readLowPowerHeuristics();
  const dpr =
    typeof window !== 'undefined' && typeof window.devicePixelRatio === 'number'
      ? Math.min(Math.max(window.devicePixelRatio, 1), 2)
      : 1;

  const glProbe = probeWebGl2();

  let tier: GpuRenderTier = 'css-fallback';
  if (glProbe.available) {
    tier = glProbe.isSoftwareGl ? 'webgl-software' : 'webgl2';
  }

  return {
    tier,
    webgpuVerified: false,
    webgl2Available: glProbe.available,
    isSoftwareGl: glProbe.isSoftwareGl,
    lowPowerMode,
    prefersReducedMotion,
    rendererLabel: glProbe.rendererLabel,
    maxPixelRatio: glProbe.isSoftwareGl || lowPowerMode ? 1 : dpr,
  };
}

let cachedWebGpuProbe: Promise<boolean> | null = null;

async function verifyWebGpuAvailability(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const gpuNav = navigator as Navigator & {
    gpu?: { requestAdapter?: () => Promise<unknown | null> };
  };
  if (!gpuNav.gpu || typeof gpuNav.gpu.requestAdapter !== 'function') {
    return false;
  }
  try {
    const adapter = await gpuNav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

export async function detectGpuCapabilities(
  inAppReducedMotion = false
): Promise<GpuCapabilitiesReport> {
  const base = getInitialGpuSnapshot(inAppReducedMotion);
  if (!cachedWebGpuProbe) {
    cachedWebGpuProbe = verifyWebGpuAvailability();
  }
  const webgpuVerified = await cachedWebGpuProbe;

  let tier: GpuRenderTier = base.tier;
  if (webgpuVerified && !base.isSoftwareGl) {
    tier = 'webgpu';
  }

  return {
    ...base,
    tier,
    webgpuVerified,
  };
}
