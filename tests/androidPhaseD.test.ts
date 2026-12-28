import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import capacitorConfig from '../capacitor.config';
import { ALL_PAGE_IDS } from '../src/config/navigation';
import { APPWRITE_IDS } from '../src/lib/appwriteClient';

const ROOT = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Android Phase D — GitHub Actions Automated APK Build Pipeline', () => {
  it('defines .github/workflows/android-apk.yml with required triggers, runner, toolchains, and permissions', () => {
    const workflowPath = path.join(ROOT, '.github/workflows/android-apk.yml');
    expect(fs.existsSync(workflowPath)).toBe(true);

    const yaml = readText('.github/workflows/android-apk.yml');
    expect(yaml).toContain('workflow_dispatch:');
    expect(yaml).toContain('push:');
    expect(yaml).toContain('- main');
    expect(yaml).toContain('runs-on: ubuntu-latest');
    expect(yaml).toContain('contents: read');
    expect(yaml).toContain("node-version: '22'");
    expect(yaml).toContain("cache: 'npm'");
    expect(yaml).toContain("distribution: 'temurin'");
    expect(yaml).toContain("java-version: '21'");
    expect(yaml).toContain('ANDROID_SDK_ROOT');
    expect(yaml).toContain('sdkmanager');
    expect(yaml).toContain('platforms;android-36');
  });

  it('executes validation, Capacitor sync, Gradle build, APK verification, and artifact upload in exact order', () => {
    const yaml = readText('.github/workflows/android-apk.yml');

    const orderedCommands = [
      'run: npm ci',
      'run: npm run lint',
      'run: npm test',
      'npm run build',
      'run: npx cap sync android',
      './gradlew --version',
      './gradlew assembleDebug --no-daemon --stacktrace',
      'android/app/build/outputs/apk/debug/app-debug.apk',
      'uses: actions/upload-artifact@v4',
    ];

    let lastIndex = -1;
    for (const marker of orderedCommands) {
      const idx = yaml.indexOf(marker);
      expect(idx, `Missing expected step marker: ${marker}`).toBeGreaterThan(lastIndex);
      lastIndex = idx;
    }

    expect(yaml).toContain('name: CreatorFlow-Android-Debug-APK');
    expect(yaml).toContain('retention-days: 14');
    expect(yaml).toContain("package: name='com.creatorflow.app'");
    expect(yaml).toContain("application-label:'CreatorFlow'");
  });

  it('supports public Vite variables via GitHub vars and never passes server secrets to frontend builds', () => {
    const yaml = readText('.github/workflows/android-apk.yml');

    const expectedPublicVars = [
      'vars.VITE_APPWRITE_ENDPOINT',
      'vars.VITE_APPWRITE_PROJECT_ID',
      'vars.VITE_APPWRITE_DATABASE_ID',
      'vars.VITE_APPWRITE_BUCKET_ID',
      'vars.VITE_AUTH_REDIRECT_URL',
      'vars.VITE_API_BASE_URL',
      'vars.VITE_APPWRITE_RENDER_FUNCTION_ID',
    ];

    for (const v of expectedPublicVars) {
      expect(yaml, `Missing GitHub variable mapping for ${v}`).toContain(v);
    }

    // Must not inject server secrets as env vars in the workflow
    expect(yaml).not.toContain('secrets.GEMINI_API_KEY');
    expect(yaml).not.toContain('secrets.APPWRITE_API_KEY');
    expect(yaml).not.toMatch(/^\s*GEMINI_API_KEY:/m);
    expect(yaml).not.toMatch(/^\s*APPWRITE_API_KEY:/m);

    // Must not invoke Play Store publishing or keystore creation
    expect(yaml).not.toContain('assembleRelease');
    expect(yaml).not.toContain('keytool');
  });

  it('keeps public environment manifest secret-free and preserves lockfile + Gradle wrapper readiness', () => {
    expect(fs.existsSync(path.join(ROOT, 'package-lock.json'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '.npmrc'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'android/gradlew'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, 'android/gradle/wrapper/gradle-wrapper.jar'))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, '.env'))).toBe(false);

    const manifest = JSON.parse(readText('config/android-env.public.json')) as {
      securityPolicy: { containsSecrets: boolean };
      publicBuildVariables: Record<string, { value: string }>;
      serverOnlySecretsExcludedFromRepoAndApk: Array<{ name: string; bundleInApk: boolean; storedInRepo: boolean }>;
    };

    expect(manifest.securityPolicy.containsSecrets).toBe(false);
    expect(manifest.publicBuildVariables.VITE_APPWRITE_ENDPOINT.value).toBe(
      'https://fra.cloud.appwrite.io/v1'
    );
    expect(manifest.publicBuildVariables.VITE_APPWRITE_PROJECT_ID.value).toBe(
      '6afc688a003b464d1a91'
    );
    expect(manifest.publicBuildVariables.VITE_APPWRITE_DATABASE_ID.value).toBe('creatorflow_db');
    expect(manifest.publicBuildVariables.VITE_APPWRITE_BUCKET_ID.value).toBe('creatorflow_media');
    expect(manifest.publicBuildVariables.VITE_API_BASE_URL.value).toBe('');

    const secretNames = manifest.serverOnlySecretsExcludedFromRepoAndApk.map((s) => s.name);
    expect(secretNames).toEqual(['GEMINI_API_KEY', 'APPWRITE_API_KEY']);
    for (const s of manifest.serverOnlySecretsExcludedFromRepoAndApk) {
      expect(s.bundleInApk).toBe(false);
      expect(s.storedInRepo).toBe(false);
    }
  });

  it('preserves Appwrite config, 15 routes, Capacitor identity, and Guest Mode key', () => {
    expect(ALL_PAGE_IDS).toHaveLength(15);
    expect(capacitorConfig.appId).toBe('com.creatorflow.app');
    expect(capacitorConfig.appName).toBe('CreatorFlow');
    expect(APPWRITE_IDS.endpoint).toBe('https://fra.cloud.appwrite.io/v1');
    expect(APPWRITE_IDS.projectId).toBe('6afc688a003b464d1a91');
    expect(APPWRITE_IDS.databaseId).toBe('creatorflow_db');
    expect(APPWRITE_IDS.bucketId).toBe('creatorflow_media');
    expect(readText('src/App.tsx')).toContain("'creatorflow_workspace_v2'");
  });
});
