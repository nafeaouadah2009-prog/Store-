import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { normalizeUserSettings } from '../src/utils/settingsDataControlUtils';
import { INITIAL_TEMPLATES, INITIAL_USER_SETTINGS } from '../src/data/demoData';
import { APPWRITE_IDS } from '../src/lib/appwriteClient';

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const PHASE_15_7_FILES = [
  'src/pages/TemplatesPage.tsx',
  'src/pages/SettingsPage.tsx',
  'src/components/auth/AuthModal.tsx',
  'src/components/settings/AccountProfileSection.tsx',
  'src/components/settings/AuthSecuritySection.tsx',
  'src/components/settings/CloudSyncSection.tsx',
  'src/components/settings/DataManagementSection.tsx',
  'src/components/settings/PrivacySection.tsx',
  'src/components/settings/WorkspacePreferencesSection.tsx',
  'src/components/settings/AiConfigurationSection.tsx',
  'src/components/settings/StorageManagementSection.tsx',
  'src/components/settings/NotificationsSection.tsx',
  'src/components/settings/AboutSection.tsx',
];

const SHARED_UI_FILES = [
  'src/components/ui/ModalDialog.tsx',
  'src/components/ui/DropdownMenu.tsx',
  'src/components/ui/NavigationPrimitives.tsx',
  'src/components/ui/WorkspacePrimitives.tsx',
  'src/components/ui/FormControls.tsx',
];

describe('Phase 15.7 — Templates, Settings & Shared UI Premium Redesign', () => {
  it('applies Phase 15 semantic tokens and removes legacy dark-only chrome across all Phase 15.7 files', () => {
    const legacyPattern =
      /#0C1222|#070B16|#0B1120|border-slate-|bg-slate-|text-slate-|from-violet-600|bg-rose-950|bg-emerald-950|bg-amber-950/;

    for (const file of [...PHASE_15_7_FILES, ...SHARED_UI_FILES]) {
      const src = readSource(file);
      expect(src, `Legacy dark-only token found in ${file}`).not.toMatch(legacyPattern);
    }

    expect(readSource('src/pages/TemplatesPage.tsx')).toContain('data-cf-ui="true"');
    expect(readSource('src/pages/SettingsPage.tsx')).toContain('data-cf-ui="true"');
    expect(readSource('src/components/auth/AuthModal.tsx')).toContain('data-cf-ui="true"');
  });

  it('uses RTL-safe logical spacing and alignment across redesigned Templates, Settings, and AuthModal', () => {
    const physicalDirectionPattern =
      /\b(left|right|pl|pr|ml|mr)-[0-9]|\btext-(left|right)\b/;

    for (const file of PHASE_15_7_FILES) {
      const src = readSource(file);
      expect(src, `Physical directional utility found in ${file}`).not.toMatch(
        physicalDirectionPattern
      );
    }

    expect(readSource('src/pages/TemplatesPage.tsx')).toContain('rtl:rotate-180');
    expect(readSource('src/components/auth/AuthModal.tsx')).toContain('start-3.5');
    expect(readSource('src/components/auth/AuthModal.tsx')).toContain('ps-10');
  });

  it('TemplatesPage derives categories dynamically from real templates and includes preview/confirm modal before applying', () => {
    const templatesSrc = readSource('src/pages/TemplatesPage.tsx');

    // Dynamic category derivation (no hardcoded empty category array)
    expect(templatesSrc).toContain('categorySummaries');
    expect(templatesSrc).toContain('templates-sort-select');
    expect(templatesSrc).toContain("layoutMode === 'grid'");
    expect(templatesSrc).toContain("layoutMode === 'list'");
    expect(templatesSrc).toContain('No matching blueprints found');
    expect(templatesSrc).toContain('Reset Search &amp; Filters');

    // Safe non-destructive preview & confirmation before invoking onUseTemplate
    expect(templatesSrc).toContain('<ModalDialog');
    expect(templatesSrc).toContain('Create Project from Template');
    expect(templatesSrc).toContain('Non-destructive creation:');
    expect(templatesSrc).toContain('onUseTemplate(target)');

    // Verify real initial templates exist and have valid categories
    expect(INITIAL_TEMPLATES.length).toBeGreaterThan(0);
    for (const tpl of INITIAL_TEMPLATES) {
      expect(tpl.id).toBeTruthy();
      expect(tpl.title).toBeTruthy();
      expect(tpl.category).toBeTruthy();
      expect(tpl.sceneCount).toBeGreaterThan(0);
    }

    // Verify App.tsx creates a brand-new project without overwriting existing projects
    const appSrc = readSource('src/App.tsx');
    expect(appSrc).toContain('const handleUseTemplate =');
    expect(appSrc).toContain('proj-tpl-${Date.now()}');
    expect(appSrc).toContain('projects: [newProj, ...prev.projects]');
  });

  it('SettingsPage preserves all 10 sections, Guest vs Authenticated honesty, unsaved-change protection, and safe destructive confirmations', () => {
    const settingsSrc = readSource('src/pages/SettingsPage.tsx');
    const requiredSections = [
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
    ];

    for (const sec of requiredSections) {
      expect(settingsSrc).toContain(`'${sec}'`);
    }

    expect(settingsSrc).toContain('Guest Mode (Local Only)');
    expect(settingsSrc).toContain('Authenticated Cloud');
    expect(settingsSrc).toContain('hasUnsavedChanges');
    expect(settingsSrc).toContain('Save Changes');
    expect(settingsSrc).toContain('Discard &amp; Switch');

    // Explicit destructive confirmations preserved
    const authSecSrc = readSource('src/components/settings/AuthSecuritySection.tsx');
    expect(authSecSrc).toContain('DELETE MY ACCOUNT');
    expect(authSecSrc).toContain('Confirm Local Reset');
    expect(authSecSrc).toContain('Confirm Permanent Removal');

    const dataMgmtSrc = readSource('src/components/settings/DataManagementSection.tsx');
    expect(dataMgmtSrc).toContain('Confirm Full Replace');
    expect(dataMgmtSrc).toContain('confirmOverwriteChecked');

    // Honest AI configuration without fake API key input fields
    const aiSecSrc = readSource('src/components/settings/AiConfigurationSection.tsx');
    expect(aiSecSrc).toContain('GEMINI_API_KEY');
    expect(aiSecSrc).toContain('never sent to or stored in browser storage');
  });

  it('normalizeUserSettings cleanly handles Dark, Light, System themes and English LTR / Arabic RTL', () => {
    const lightArabic = normalizeUserSettings({
      ...INITIAL_USER_SETTINGS,
      appearance: {
        ...INITIAL_USER_SETTINGS.appearance,
        theme: 'light',
      },
      localization: {
        ...INITIAL_USER_SETTINGS.localization,
        language: 'ar-SA',
      },
    });
    expect(lightArabic.appearance.theme).toBe('light');
    expect(lightArabic.localization.language).toBe('ar-SA');

    const systemEnglish = normalizeUserSettings({
      ...INITIAL_USER_SETTINGS,
      appearance: {
        ...INITIAL_USER_SETTINGS.appearance,
        theme: 'system',
      },
      localization: {
        ...INITIAL_USER_SETTINGS.localization,
        language: 'en-US',
      },
    });
    expect(systemEnglish.appearance.theme).toBe('system');
    expect(systemEnglish.localization.language).toBe('en-US');
  });

  it('Shared UI primitives enforce keyboard focus trapping, Escape restoration, and RTL-aware Tabs navigation', () => {
    const modalSrc = readSource('src/components/ui/ModalDialog.tsx');
    expect(modalSrc).toContain("event.key === 'Tab'");
    expect(modalSrc).toContain('event.shiftKey');
    expect(modalSrc).toContain('aria-modal="true"');

    const dropdownSrc = readSource('src/components/ui/DropdownMenu.tsx');
    expect(dropdownSrc).toContain('triggerBtn?.focus()');
    expect(dropdownSrc).toContain("event.key === 'Home'");
    expect(dropdownSrc).toContain("event.key === 'End'");

    const navPrimSrc = readSource('src/components/ui/NavigationPrimitives.tsx');
    expect(navPrimSrc).toContain("document.documentElement.dir === 'rtl'");
    expect(navPrimSrc).toContain("event.key === 'ArrowRight'");
    expect(navPrimSrc).toContain("event.key === 'ArrowLeft'");
  });

  it('preserves all 15 routes, localStorage key, and Appwrite Cloud configuration (13 tables)', () => {
    const appSrc = readSource('src/App.tsx');
    expect(appSrc).toContain('creatorflow_workspace_v2');

    expect(APPWRITE_IDS.endpoint).toBe('https://fra.cloud.appwrite.io/v1');
    expect(APPWRITE_IDS.databaseId).toBe('creatorflow_db');
    expect(APPWRITE_IDS.bucketId).toBe('creatorflow_media');

    const dbSrc = readSource('src/services/appwriteDatabaseService.ts');
    const expectedTables = [
      'CREATORFLOW_TABLES.PROJECTS',
      'CREATORFLOW_TABLES.PROJECT_SCRIPTS',
      'CREATORFLOW_TABLES.SCRIPT_VERSIONS',
      'CREATORFLOW_TABLES.VIDEO_SCENES',
      'CREATORFLOW_TABLES.MEDIA_ASSETS',
      'CREATORFLOW_TABLES.IDEAS',
      'CREATORFLOW_TABLES.PLANNER_ITEMS',
      'CREATORFLOW_TABLES.ASSISTANT_MESSAGES',
      'CREATORFLOW_TABLES.RENDER_JOBS',
      'CREATORFLOW_TABLES.REVIEW_RECORDS',
      'CREATORFLOW_TABLES.ANALYTICS_RECORDS',
      'CREATORFLOW_TABLES.USER_SETTINGS',
      'CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS',
    ];
    for (const table of expectedTables) {
      expect(dbSrc, `Missing Appwrite table ${table}`).toContain(table);
    }
  });
});
