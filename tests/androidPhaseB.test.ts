import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import capacitorConfig from '../capacitor.config';
import { ALL_PAGE_IDS } from '../src/config/navigation';
import {
  executeBackNavigation,
  getActiveDismissibleLayerCount,
  registerDismissibleLayer,
  registerFlushPendingSave,
  registerUnsavedGuard,
  resetBackHandlerRegistryForTests,
  resumeBlockedBackNavigation,
  type BackNavigationContext,
} from '../src/lib/androidBackHandler';

const ROOT = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Android Phase B — Capacitor Configuration & Native Android Project', () => {
  it('installs mutually compatible Capacitor 8 packages in package.json', () => {
    const pkg = JSON.parse(readText('package.json')) as {
      dependencies: Record<string, string>;
    };
    expect(pkg.dependencies['@capacitor/core']).toMatch(/^8\./);
    expect(pkg.dependencies['@capacitor/cli']).toMatch(/^8\./);
    expect(pkg.dependencies['@capacitor/android']).toMatch(/^8\./);
    expect(pkg.dependencies['@capacitor/app']).toMatch(/^8\./);
  });

  it('defines exact CreatorFlow identity and secure https scheme in capacitor.config.ts', () => {
    expect(capacitorConfig.appId).toBe('com.creatorflow.app');
    expect(capacitorConfig.appName).toBe('CreatorFlow');
    expect(capacitorConfig.webDir).toBe('dist');
    expect(capacitorConfig.server?.androidScheme).toBe('https');
    expect(capacitorConfig.server?.cleartext).toBe(false);
    expect(capacitorConfig.server?.url).toBeUndefined();
    expect(capacitorConfig.android?.allowMixedContent).toBe(false);
  });

  it('generates native Android project files with Gradle wrapper, com.creatorflow.app ID, and secure manifest', () => {
    const requiredFiles = [
      'android/gradlew',
      'android/gradlew.bat',
      'android/build.gradle',
      'android/settings.gradle',
      'android/variables.gradle',
      'android/gradle/wrapper/gradle-wrapper.jar',
      'android/gradle/wrapper/gradle-wrapper.properties',
      'android/app/build.gradle',
      'android/app/src/main/AndroidManifest.xml',
      'android/app/src/main/res/values/strings.xml',
      'android/app/src/main/java/com/creatorflow/app/MainActivity.java',
    ];
    for (const rel of requiredFiles) {
      expect(fs.existsSync(path.join(ROOT, rel)), `Missing Android file: ${rel}`).toBe(true);
    }

    const appGradle = readText('android/app/build.gradle');
    expect(appGradle).toContain('namespace = "com.creatorflow.app"');
    expect(appGradle).toContain('applicationId "com.creatorflow.app"');

    const stringsXml = readText('android/app/src/main/res/values/strings.xml');
    expect(stringsXml).toContain('<string name="app_name">CreatorFlow</string>');
    expect(stringsXml).toContain('<string name="package_name">com.creatorflow.app</string>');

    const manifest = readText('android/app/src/main/AndroidManifest.xml');
    expect(manifest).toContain('<uses-permission android:name="android.permission.INTERNET" />');
    expect(manifest).toContain('android:usesCleartextTraffic="false"');
    expect(manifest).toContain('android:supportsRtl="true"');
    expect(manifest).not.toContain('ACCESS_FINE_LOCATION');
    expect(manifest).not.toContain('READ_EXTERNAL_STORAGE');
    expect(manifest).not.toContain('GEMINI_API_KEY');
    expect(manifest).not.toContain('APPWRITE_API_KEY');

    const mainActivity = readText(
      'android/app/src/main/java/com/creatorflow/app/MainActivity.java'
    );
    expect(mainActivity).toContain('package com.creatorflow.app;');
  });

  it('preserves 15 routes alongside Phase D workflow integration', () => {
    expect(ALL_PAGE_IDS).toHaveLength(15);
    expect(fs.existsSync(path.join(ROOT, '.github/workflows/android-apk.yml'))).toBe(true);
  });
});

describe('Android Phase B — Hardware Back Button Coordinator', () => {
  beforeEach(() => {
    resetBackHandlerRegistryForTests();
  });

  function createMockContext(
    overrides: Partial<BackNavigationContext> = {}
  ): BackNavigationContext & {
    navigateBackCalls: number;
    navigateToRootCalls: number;
    exitCalls: number;
  } {
    const state = {
      canNavigateBack: false,
      isAtRootScreen: true,
      navigateBackCalls: 0,
      navigateToRootCalls: 0,
      exitCalls: 0,
      navigateBack() {
        state.navigateBackCalls += 1;
      },
      navigateToRoot() {
        state.navigateToRootCalls += 1;
      },
      exitApp() {
        state.exitCalls += 1;
      },
      ...overrides,
    };
    return state;
  }

  it('dismisses the topmost open modal or drawer (LIFO) before navigating back or exiting', async () => {
    const events: string[] = [];
    const removeDrawer = registerDismissibleLayer(() => events.push('drawer'));
    const removeModal = registerDismissibleLayer(() => events.push('modal'));
    expect(getActiveDismissibleLayerCount()).toBe(2);

    const ctx = createMockContext({ canNavigateBack: true, isAtRootScreen: false });

    const first = await executeBackNavigation(ctx);
    expect(first).toBe('dismissed-overlay');
    expect(events).toEqual(['modal']);
    expect(ctx.navigateBackCalls).toBe(0);
    expect(ctx.exitCalls).toBe(0);

    removeModal();
    const second = await executeBackNavigation(ctx);
    expect(second).toBe('dismissed-overlay');
    expect(events).toEqual(['modal', 'drawer']);
    expect(ctx.navigateBackCalls).toBe(0);

    removeDrawer();
    const third = await executeBackNavigation(ctx);
    expect(third).toBe('navigated-back');
    expect(ctx.navigateBackCalls).toBe(1);
    expect(ctx.exitCalls).toBe(0);
  });

  it('protects unsaved user input and resumes blocked navigation when user confirms discard', async () => {
    let dirty = true;
    let blockedCount = 0;
    const unsubGuard = registerUnsavedGuard(
      () => dirty,
      () => {
        blockedCount += 1;
      }
    );

    const ctx = createMockContext({ canNavigateBack: true, isAtRootScreen: false });

    const blockedOutcome = await executeBackNavigation(ctx);
    expect(blockedOutcome).toBe('blocked-unsaved');
    expect(blockedCount).toBe(1);
    expect(ctx.navigateBackCalls).toBe(0);
    expect(ctx.exitCalls).toBe(0);

    dirty = false;
    const resumedOutcome = await resumeBlockedBackNavigation();
    expect(resumedOutcome).toBe('navigated-back');
    expect(ctx.navigateBackCalls).toBe(1);
    unsubGuard();
  });

  it('flushes debounced studio saves prior to navigating backward', async () => {
    let flushed = false;
    const unsubFlush = registerFlushPendingSave(() => {
      flushed = true;
    });
    const ctx = createMockContext({ canNavigateBack: true, isAtRootScreen: false });

    const outcome = await executeBackNavigation(ctx);
    expect(outcome).toBe('navigated-back');
    expect(flushed).toBe(true);
    expect(ctx.navigateBackCalls).toBe(1);
    unsubFlush();
  });

  it('navigates to root dashboard when at depth 0 on a deep-linked non-root route, and exits only at root', async () => {
    const nonRootCtx = createMockContext({
      canNavigateBack: false,
      isAtRootScreen: false,
    });
    const nonRootOutcome = await executeBackNavigation(nonRootCtx);
    expect(nonRootOutcome).toBe('navigated-root');
    expect(nonRootCtx.navigateToRootCalls).toBe(1);
    expect(nonRootCtx.exitCalls).toBe(0);

    const rootCtx = createMockContext({
      canNavigateBack: false,
      isAtRootScreen: true,
    });
    const rootOutcome = await executeBackNavigation(rootCtx);
    expect(rootOutcome).toBe('exited-app');
    expect(rootCtx.exitCalls).toBe(1);
  });

  it('wires back-layer, unsaved guard, and Capacitor backButton integration across core files', () => {
    expect(readText('src/App.tsx')).toContain('attachCapacitorBackButtonListener');
    expect(readText('src/components/ui/ModalDialog.tsx')).toContain('useBackLayer(');
    expect(readText('src/components/layout/MobileNavDrawer.tsx')).toContain('useBackLayer(');
    expect(readText('src/components/ui/DropdownMenu.tsx')).toContain('useBackLayer(');
    expect(readText('src/components/script-studio/TeleprompterModal.tsx')).toContain('useBackLayer(');
    expect(readText('src/pages/SettingsPage.tsx')).toContain('useUnsavedBackGuard(');
    expect(readText('src/pages/ScriptStudioPage.tsx')).toContain('useFlushPendingSave(');
    expect(readText('src/pages/DesignStudioPage.tsx')).toContain('useFlushPendingSave(');
  });
});
