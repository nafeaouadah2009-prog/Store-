import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import capacitorConfig from '../capacitor.config';
import { ALL_PAGE_IDS } from '../src/config/navigation';
import { APPWRITE_IDS } from '../src/lib/appwriteClient';
import {
  HTML_FALLBACK_API_ERROR_MESSAGE,
  STANDALONE_BACKEND_UNCONFIGURED_MESSAGE,
  isCapacitorNativePlatform,
  isHtmlFallbackResponse,
  isNativeBackendUnconfigured,
  parseJsonApiResponse,
  resolveApiUrl,
} from '../src/lib/apiUrl';
import { transformCssForAndroidWebView } from '../scripts/cssCompat.mjs';

const ROOT = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Android Phase E — Universal WebView Compatibility & Native UI Restoration', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('A–C. transforms Tailwind v4 CSS cleanly for older WebViews (no @layer, no oklch, fallback color-mix, light/dark tokens intact)', () => {
    const sampleCss = `
      @layer properties {
        @supports (((-webkit-hyphens:none)) and (not (margin-trim:block))) {
          *, :before, :after { --tw-border-style: solid; --tw-translate-x: 0; }
        }
      }
      @layer base {
        :root { --cf-bg-canvas: #F8FAFC; --cf-primary: #4F46E5; }
        :root.dark, .dark { --cf-bg-canvas: #0B1120; --cf-primary: #6366F1; }
      }
      @layer utilities {
        .flex { display: flex; }
        .grid { display: grid; }
        .bg-slate-900 { background-color: oklch(0.208 0.042 265.755); }
        @media (width >= 640px) { .sm\\:flex { display: flex; } }
        @supports (color: color-mix(in lab, red, red)) {
          .border-\\[var\\(--cf-primary\\)\\]\\/25 {
            border-color: color-mix(in oklab, var(--cf-primary) 25%, transparent);
          }
          .bg-\\[var\\(--cf-bg-surface\\)\\]\\/55 {
            background-color: color-mix(in oklab, var(--cf-bg-surface) 55%, transparent);
          }
        }
      }
    `;

    const out = transformCssForAndroidWebView(sampleCss, {
      filename: 'test.css',
      minify: false,
      targetChromeMajor: 80,
    });

    expect(out).not.toContain('@layer ');
    expect(out).not.toContain('oklch(');
    expect(out).not.toContain('width >= 640px');
    expect(out).toContain('min-width: 640px');
    expect(out).toContain('--tw-border-style: solid');
    expect(out).toContain('--cf-bg-canvas: #f8fafc');
    expect(out).toContain('--cf-bg-canvas: #0b1120');
    expect(out).toContain('#4f46e540');
    expect(out).toContain('#6366f140');
    expect(out).toContain('#f1f5f98c');
    expect(out).toContain('#1620338c');
  });

  it('D. enforces explicit Chrome 80 / ES2019 build target and CSS post-processing in vite.config.ts', () => {
    const viteCfg = readText('vite.config.ts');
    expect(viteCfg).toContain('transformCssForAndroidWebView');
    expect(viteCfg).toContain("target: ['es2019', 'chrome80']");
    expect(viteCfg).toContain("cssTarget: 'chrome80'");
    expect(viteCfg).toContain('android-webview-css-compat');
  });

  it('E. configures Capacitor minWebViewVersion, native fallback page, and pre-boot compatibility guard', () => {
    expect(capacitorConfig.android?.minWebViewVersion).toBe(80);
    expect(capacitorConfig.server?.errorPath).toBe('webview-unsupported.html');
    expect(capacitorConfig.appId).toBe('com.creatorflow.app');
    expect(capacitorConfig.appName).toBe('CreatorFlow');
    expect(capacitorConfig.server?.androidScheme).toBe('https');

    const fallbackHtml = readText('public/webview-unsupported.html');
    expect(fallbackHtml).toContain('Android System WebView 80');
    expect(fallbackHtml).toContain('يلزم تحديث مكوّن WebView');
    expect(fallbackHtml).not.toContain('https://fonts.googleapis.com');

    const indexHtml = readText('index.html');
    expect(indexHtml).toContain('viewport-fit=cover');
    expect(indexHtml).toContain('__CF_WEBVIEW_COMPAT__');
    expect(indexHtml).toContain('cf-compat-fallback');
    expect(indexHtml).toContain('media="print"');
    expect(indexHtml).toContain("onload=\"this.media='all'\"");
    expect(indexHtml).not.toContain('detail.innerHTML');
  });

  it('F–I. restores mobile brand identity, compact collapsible DemoDataBanner, and offline font fallbacks', () => {
    const topHeader = readText('src/components/layout/TopHeader.tsx');
    expect(topHeader).toContain('CreatorFlow Home');
    expect(topHeader).toContain("activePage === 'dashboard' ? 'CreatorFlow' : pageTitle");
    expect(topHeader).toContain('Open AI Toolkit');
    expect(topHeader).toContain('account menu');

    const stateViews = readText('src/components/ui/StateViews.tsx');
    expect(stateViews).toContain('const [expanded, setExpanded] = React.useState(false);');
    expect(stateViews).toContain('aria-expanded={expanded}');
    expect(stateViews).toContain('min-h-[36px]');

    const dashboard = readText('src/pages/DashboardPage.tsx');
    const welcomeIdx = dashboard.indexOf('aria-label="Workspace Welcome"');
    const bannerIdx = dashboard.indexOf('<DemoDataBanner');
    expect(welcomeIdx).toBeGreaterThan(-1);
    expect(bannerIdx).toBeGreaterThan(welcomeIdx);

    const css = readText('src/index.css');
    expect(css).toContain('Noto Sans Arabic');
    expect(css).toContain('Roboto');
  });

  it('J. preserves all 15 routes, Guest Mode key, Appwrite IDs, and snapshot safety', () => {
    expect(ALL_PAGE_IDS).toHaveLength(15);
    expect(APPWRITE_IDS.endpoint).toBe('https://fra.cloud.appwrite.io/v1');
    expect(APPWRITE_IDS.projectId).toBe('6afc688a003b464d1a91');
    expect(APPWRITE_IDS.databaseId).toBe('creatorflow_db');
    expect(APPWRITE_IDS.bucketId).toBe('creatorflow_media');
    expect(readText('src/App.tsx')).toContain("'creatorflow_workspace_v2'");
    expect(fs.existsSync(path.join(ROOT, '.snapshots/phase-e-pre-impl/src/App.tsx'))).toBe(true);
  });

  it('K–L. detects unconfigured Capacitor native backend and rejects HTML index.html fallback responses', async () => {
    // Non-native default
    expect(isCapacitorNativePlatform()).toBe(false);
    expect(resolveApiUrl('/api/ai/status', '')).toBe('/api/ai/status');

    // Simulated Capacitor Android shell without VITE_API_BASE_URL
    vi.stubGlobal('window', {
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
      },
      location: { protocol: 'https:', origin: 'https://localhost' },
    });

    expect(isCapacitorNativePlatform()).toBe(true);
    expect(isNativeBackendUnconfigured('')).toBe(true);
    expect(isNativeBackendUnconfigured('https://api.creatorflow.app')).toBe(false);
    expect(STANDALONE_BACKEND_UNCONFIGURED_MESSAGE).toContain('VITE_API_BASE_URL');

    // HTML fallback response detection
    const htmlRes = new Response('<!doctype html><html><body>SPA</body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
    expect(isHtmlFallbackResponse(htmlRes)).toBe(true);
    await expect(parseJsonApiResponse(htmlRes)).rejects.toThrow(
      HTML_FALLBACK_API_ERROR_MESSAGE
    );

    // Valid JSON response still parses cleanly
    const jsonRes = new Response(JSON.stringify({ ok: true, mode: 'live' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
    expect(isHtmlFallbackResponse(jsonRes)).toBe(false);
    await expect(parseJsonApiResponse<{ ok: boolean; mode: string }>(jsonRes)).resolves.toEqual({
      ok: true,
      mode: 'live',
    });
  });

  it('keeps GitHub Actions workflow wired with NODE_ENV=production and WebView compat gate', () => {
    const yaml = readText('.github/workflows/android-apk.yml');
    expect(yaml).toContain('NODE_ENV: production');
    expect(yaml).toContain('node scripts/verify-webview-compat.mjs dist');
    expect(yaml).toContain('assets/public/webview-unsupported.html');
  });
});
