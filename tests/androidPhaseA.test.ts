import http from 'http';
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createApiApp,
  getTrustedCorsOrigins,
  isTrustedCorsOrigin,
} from '../server';
import {
  getApiBaseUrl,
  normalizeApiBaseUrl,
  resolveApiUrl,
} from '../src/lib/apiUrl';
import { APPWRITE_IDS } from '../src/lib/appwriteClient';

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Android Phase A — API URL Resolver & Relative Call Migration', () => {
  it('preserves relative /api/* URLs when VITE_API_BASE_URL is empty, whitespace, or invalid', () => {
    expect(normalizeApiBaseUrl('')).toBe('');
    expect(normalizeApiBaseUrl('   ')).toBe('');
    expect(normalizeApiBaseUrl('MY_API_BASE_URL')).toBe('');
    expect(normalizeApiBaseUrl('<https://example.com>')).toBe('');
    expect(normalizeApiBaseUrl('javascript:alert(1)')).toBe('');
    expect(normalizeApiBaseUrl('ftp://files.example.com')).toBe('');

    expect(getApiBaseUrl('')).toBe('');
    expect(resolveApiUrl('/api/ai/chat', '')).toBe('/api/ai/chat');
    expect(resolveApiUrl('api/ai/chat/stream', '')).toBe('/api/ai/chat/stream');
    expect(resolveApiUrl('/api/video/render-jobs', '')).toBe('/api/video/render-jobs');
    expect(resolveApiUrl('/api/account/delete', '')).toBe('/api/account/delete');
  });

  it('resolves full backend URLs cleanly when VITE_API_BASE_URL is configured', () => {
    expect(resolveApiUrl('/api/ai/status', 'https://api.creatorflow.app/')).toBe(
      'https://api.creatorflow.app/api/ai/status'
    );
    expect(resolveApiUrl('/api/ai/chat/stream', 'https://api.creatorflow.app')).toBe(
      'https://api.creatorflow.app/api/ai/chat/stream'
    );
    expect(resolveApiUrl('/api/video/render-jobs/job-1/download', 'https://api.creatorflow.app/v2/')).toBe(
      'https://api.creatorflow.app/v2/api/video/render-jobs/job-1/download'
    );
  });

  it('migrates every frontend fetch("/api/*") call to resolveApiUrl', () => {
    const srcFiles: string[] = [];
    const walkSrc = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walkSrc(fullPath);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          srcFiles.push(path.relative(ROOT, fullPath).replace(/\\/g, '/'));
        }
      }
    };
    walkSrc(path.join(ROOT, 'src'));

    for (const file of srcFiles) {
      const src = readSource(file);
      expect(src, `Direct fetch('/api/...') still present in ${file}`).not.toMatch(
        /fetch\(\s*['"`]\/api\//
      );
      if (file !== 'src/lib/apiUrl.ts' && /['"`]\/api\//.test(src)) {
        expect(src, `Expected resolveApiUrl( in ${file} referencing /api/`).toContain(
          'resolveApiUrl('
        );
      }
    }

    expect(readSource('src/components/settings/AuthSecuritySection.tsx')).toContain(
      'resolveApiUrl('
    );

    const aiClientSrc = readSource('src/services/aiClientService.ts');
    expect(aiClientSrc).toContain("resolveApiUrl('/api/ai/status')");
    expect(aiClientSrc).toContain("resolveApiUrl('/api/ai/chat')");
    expect(aiClientSrc).toContain("resolveApiUrl('/api/ai/chat/stream')");
    expect(aiClientSrc).toContain("resolveApiUrl('/api/ai/tool')");
    expect(aiClientSrc).toContain('resolveApiUrl(endpoint)');
    expect(aiClientSrc).toContain("resolveApiUrl('/api/video/render-capabilities')");
    expect(aiClientSrc).toContain("resolveApiUrl('/api/video/render-jobs')");
    expect(aiClientSrc).toContain('/download`');
  });
});

describe('Android Phase A — Express CORS Policy & Live HTTP Verification', () => {
  let server: http.Server;
  let baseUrl = '';

  beforeAll(async () => {
    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('includes Capacitor origins in trusted allowlist and validates dynamic APP_URL / Host', () => {
    const origins = getTrustedCorsOrigins({
      APP_URL: 'https://creatorflow.example.com/app',
      CORS_ALLOWED_ORIGINS: 'https://staging.creatorflow.example.com',
    } as NodeJS.ProcessEnv);

    expect(origins.has('https://localhost')).toBe(true);
    expect(origins.has('http://localhost')).toBe(true);
    expect(origins.has('capacitor://localhost')).toBe(true);
    expect(origins.has('https://creatorflow.example.com')).toBe(true);
    expect(origins.has('https://staging.creatorflow.example.com')).toBe(true);

    expect(isTrustedCorsOrigin('https://evil.example', 'creatorflow.example.com')).toBe(false);
    expect(
      isTrustedCorsOrigin('https://ais-dev-preview.run.app', 'ais-dev-preview.run.app')
    ).toBe(true);
  });

  it('allows preflight OPTIONS and GET/POST from Capacitor origins without wildcard CORS', async () => {
    for (const origin of [
      'https://localhost',
      'http://localhost',
      'capacitor://localhost',
    ]) {
      const preflight = await fetch(`${baseUrl}/api/ai/status`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'Content-Type, Authorization',
        },
      });
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get('access-control-allow-origin')).toBe(origin);
      expect(preflight.headers.get('access-control-allow-origin')).not.toBe('*');
      expect(preflight.headers.get('access-control-allow-credentials')).toBe('true');
      expect(preflight.headers.get('access-control-allow-headers')).toContain('Authorization');

      const healthRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: origin },
      });
      expect(healthRes.status).toBe(200);
      expect(healthRes.headers.get('access-control-allow-origin')).toBe(origin);
      expect(healthRes.headers.get('vary')).toContain('Origin');
    }
  });

  it('blocks untrusted cross-origin requests on /api/* and authenticated routes', async () => {
    const evilPreflight = await fetch(`${baseUrl}/api/account/delete`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://evil.attacker.example',
        'Access-Control-Request-Method': 'POST',
      },
    });
    expect(evilPreflight.status).toBe(403);
    expect(evilPreflight.headers.get('access-control-allow-origin')).toBeNull();

    const evilDelete = await fetch(`${baseUrl}/api/account/delete`, {
      method: 'POST',
      headers: {
        Origin: 'https://evil.attacker.example',
        Authorization: 'Bearer fake-jwt',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(evilDelete.status).toBe(403);
    expect(evilDelete.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('preserves streaming SSE response with Capacitor origin headers', async () => {
    const res = await fetch(`${baseUrl}/api/ai/chat/stream`, {
      method: 'POST',
      headers: {
        Origin: 'https://localhost',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });
    expect(res.headers.get('access-control-allow-origin')).toBe('https://localhost');
    expect(res.headers.get('content-type')).toContain('text/event-stream');
  });
});

describe('Android Phase A — Viewport, Asset Hygiene & Preservation Invariants', () => {
  it('adds viewport-fit=cover in index.html while keeping responsive viewport settings', () => {
    const html = readSource('index.html');
    expect(html).toContain(
      '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />'
    );
  });

  it('protects Vite env guards, excludes dev aistudio assets from dist, and keeps server secrets out of VITE_*', () => {
    const viteCfg = readSource('vite.config.ts');
    expect(viteCfg).toContain('VITE_API_BASE_URL');
    expect(viteCfg).toContain('exclude-aistudio-dev-assets');
    expect(viteCfg).toContain('dist/assets/aistudio');

    const envExample = readSource('.env.example');
    expect(envExample).toContain('VITE_API_BASE_URL=""');
    expect(envExample).not.toMatch(/^VITE_.*GEMINI_API_KEY/m);
    expect(envExample).not.toMatch(/^VITE_.*APPWRITE_API_KEY/m);
  });

  it('preserves Appwrite config, Guest Mode key, and Phase D workflow placement', () => {
    expect(APPWRITE_IDS.endpoint).toBe('https://fra.cloud.appwrite.io/v1');
    expect(APPWRITE_IDS.projectId).toBe('6afc688a003b464d1a91');
    expect(APPWRITE_IDS.databaseId).toBe('creatorflow_db');
    expect(APPWRITE_IDS.bucketId).toBe('creatorflow_media');

    expect(readSource('src/App.tsx')).toContain("'creatorflow_workspace_v2'");
    expect(fs.existsSync(path.join(ROOT, '.github/workflows/android-apk.yml'))).toBe(true);
  });
});
