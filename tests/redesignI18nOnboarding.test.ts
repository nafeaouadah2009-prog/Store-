import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { INITIAL_USER_SETTINGS } from '../src/data/demoData';
import { arDictionary } from '../src/i18n/ar';
import { enDictionary } from '../src/i18n/en';
import { normalizeUserSettings } from '../src/utils/settingsDataControlUtils';

const ROOT = path.resolve(__dirname, '..');

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function collectLeafKeys(obj: unknown, prefix = ''): string[] {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return prefix ? [prefix] : [];
  }
  const entries = Object.entries(obj as Record<string, unknown>);
  const keys: string[] = [];
  for (const [k, v] of entries) {
    const nextPrefix = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v, nextPrefix));
    } else {
      keys.push(nextPrefix);
    }
  }
  return keys.sort();
}

function getValueByPath(obj: unknown, keyPath: string): unknown {
  return keyPath.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, obj);
}

describe('CreatorFlow UX Redesign — Arabic-First Localization, Onboarding & Studio Simplification', () => {
  it('defaults INITIAL_USER_SETTINGS to Arabic (ar-SA) with first-run onboarding pending', () => {
    expect(INITIAL_USER_SETTINGS.localization.language).toBe('ar-SA');
    expect(INITIAL_USER_SETTINGS.defaults.defaultLanguage).toBe('Arabic');
    expect(INITIAL_USER_SETTINGS.onboarding?.completed).toBe(false);
  });

  it('migrates legacy saved settings without onboarding to completed while preserving explicit onboarding state', () => {
    const legacy = normalizeUserSettings({
      profile: {
        displayName: 'Legacy Creator',
        roleTitle: 'Educator',
        handle: '@legacy',
        primaryNiche: 'Education',
        bio: '',
        contactEmail: '',
      },
    });
    expect(legacy.onboarding?.completed).toBe(true);

    const freshPending = normalizeUserSettings({
      onboarding: { completed: false },
    });
    expect(freshPending.onboarding?.completed).toBe(false);

    const completedExplicit = normalizeUserSettings({
      onboarding: { completed: true, mode: 'sample', completedAt: '2026-12-29T00:00:00.000Z' },
    });
    expect(completedExplicit.onboarding).toEqual({
      completed: true,
      mode: 'sample',
      completedAt: '2026-12-29T00:00:00.000Z',
    });
  });

  it('maintains 100% nested dictionary key parity and non-empty strings between ar and en dictionaries', () => {
    const arKeys = collectLeafKeys(arDictionary);
    const enKeys = collectLeafKeys(enDictionary);
    expect(arKeys).toEqual(enKeys);
    expect(arKeys.length).toBeGreaterThan(150);

    for (const key of arKeys) {
      const arVal = getValueByPath(arDictionary, key);
      const enVal = getValueByPath(enDictionary, key);
      expect(typeof arVal, `ar.${key} should be string`).toBe('string');
      expect(typeof enVal, `en.${key} should be string`).toBe('string');
      expect((arVal as string).trim().length, `ar.${key} must be non-empty`).toBeGreaterThan(0);
      expect((enVal as string).trim().length, `en.${key} must be non-empty`).toBeGreaterThan(0);
    }
  });

  it('wires WelcomeOnboardingView for Arabic/English switching, Guest Mode, Cloud Sign-In, and Fresh vs Sample start', () => {
    const welcomeSrc = readRel('src/components/onboarding/WelcomeOnboardingView.tsx');
    expect(welcomeSrc).toContain("onChangeLocale('ar-SA')");
    expect(welcomeSrc).toContain("onChangeLocale('en-US')");
    expect(welcomeSrc).toContain('dict.welcome.guestButton');
    expect(welcomeSrc).toContain('dict.welcome.primaryCreateAccount');
    expect(welcomeSrc).toContain('dict.welcome.secondarySignIn');
    expect(welcomeSrc).toContain("setWorkspaceMode('fresh')");
    expect(welcomeSrc).toContain("setWorkspaceMode('sample')");
  });

  it('organizes SettingsPage into clear groups while preserving all 10 section IDs and live language switching', () => {
    const settingsSrc = readRel('src/pages/SettingsPage.tsx');
    expect(settingsSrc).toContain("'Workspace'");
    expect(settingsSrc).toContain("'Security & Cloud'");
    expect(settingsSrc).toContain("'Data & Tools'");
    for (const sectionId of [
      'account-profile',
      'workspace-preferences',
      'notifications',
      'auth-security',
      'cloud-sync',
      'privacy',
      'data-management',
      'storage-management',
      'ai-configuration',
      'about',
    ]) {
      expect(settingsSrc).toContain(`'${sectionId}'`);
    }

    const prefsSrc = readRel('src/components/settings/WorkspacePreferencesSection.tsx');
    expect(prefsSrc).toContain('id="pref-language"');
    expect(prefsSrc).toContain('setLocale(');
  });

  it('derives AnalyticsPage Arabic localization from live useI18n locale context', () => {
    const analyticsSrc = readRel('src/pages/AnalyticsPage.tsx');
    expect(analyticsSrc).toContain('const { isRtl } = useI18n();');
    expect(analyticsSrc).toContain("const isArabic = isRtl || language === 'Arabic';");
  });
});
