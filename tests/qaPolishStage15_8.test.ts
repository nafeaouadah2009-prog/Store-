import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { APPWRITE_IDS } from '../src/lib/appwriteClient';

const ROOT = process.cwd();

function readSource(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Phase 15.8 — Final Mobile Polish, Theme Parity, RTL & Visual QA', () => {
  it('preserves all 15 existing PageId identifiers, Guest Mode storage key, and Appwrite architecture', () => {
    const typesSrc = readSource('src/types/creatorflow.ts');
    const expectedPageIds = [
      'dashboard',
      'projects',
      'ai-assistant',
      'idea-lab',
      'planner',
      'script-studio',
      'video-studio',
      'design-studio',
      'calendar',
      'publish-center',
      'analytics',
      'media-library',
      'templates',
      'settings',
      'productivity',
    ];

    for (const pageId of expectedPageIds) {
      expect(typesSrc, `Missing PageId '${pageId}'`).toContain(`'${pageId}'`);
    }

    const appSrc = readSource('src/App.tsx');
    expect(appSrc).toContain("'creatorflow_workspace_v2'");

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

  it('removes legacy hardcoded dark-only hex surfaces and purple gradient pills in AI, Calendar, and Publish Center', () => {
    const targetFiles = [
      'src/pages/AiAssistantPage.tsx',
      'src/components/ai/AiToolkitPanel.tsx',
      'src/components/ai/AiContextSelector.tsx',
      'src/components/ai/MarkdownRenderer.tsx',
      'src/pages/CalendarPage.tsx',
      'src/pages/PublishCenterPage.tsx',
    ];

    const legacyHexPattern =
      /#080D1A|#070B16|#0B1224|#0F172A|#10182E|#141F3A|#0A1122|#0A1020|#050811|#0B1121|from-violet-600/;

    for (const file of targetFiles) {
      const src = readSource(file);
      expect(src, `Legacy dark-only token found in ${file}`).not.toMatch(legacyHexPattern);
    }

    expect(readSource('src/pages/AiAssistantPage.tsx')).toContain('data-cf-ui="true"');
    expect(readSource('src/components/ai/AiToolkitPanel.tsx')).toContain('data-cf-ui="true"');
    expect(readSource('src/components/ai/AiContextSelector.tsx')).toContain('data-cf-ui="true"');
    expect(readSource('src/pages/CalendarPage.tsx')).toContain('data-cf-ui="true"');
  });

  it('uses RTL-safe logical utilities and mirrors directional icons across updated workspaces', () => {
    const logicalCheckedFiles = [
      'src/pages/AiAssistantPage.tsx',
      'src/components/ai/AiToolkitPanel.tsx',
      'src/components/script-studio/TeleprompterModal.tsx',
      'src/components/design-studio/DesignLeftSidebar.tsx',
    ];

    const physicalDirectionPattern =
      /\b(left|right|pl|pr|ml|mr)-[0-9]|\btext-(left|right)\b/;

    for (const file of logicalCheckedFiles) {
      const src = readSource(file);
      expect(src, `Physical directional CSS utility found in ${file}`).not.toMatch(
        physicalDirectionPattern
      );
    }

    const rtlRotatedIconFiles = [
      'src/pages/CalendarPage.tsx',
      'src/components/review-publish/PublishingScheduleCalendar.tsx',
      'src/pages/AiAssistantPage.tsx',
      'src/components/ai/AiToolkitPanel.tsx',
      'src/components/analytics-lab/ContentPerformanceWorkspace.tsx',
      'src/components/analytics-lab/PerformanceComparisonAndTopPanel.tsx',
    ];

    for (const file of rtlRotatedIconFiles) {
      const src = readSource(file);
      expect(src, `Missing rtl:rotate-180 on directional icon in ${file}`).toContain(
        'rtl:rotate-180'
      );
    }
  });

  it('enforces Light/Dark WCAG text contrast tokens in Script Studio, Video Studio, Publish Center, and Design Home', () => {
    const scriptStudio = readSource('src/pages/ScriptStudioPage.tsx');
    const videoStudio = readSource('src/pages/VideoStudioPage.tsx');
    const publishCenter = readSource('src/pages/PublishCenterPage.tsx');
    const designHome = readSource('src/components/design-studio/DesignHomeWorkspace.tsx');

    expect(scriptStudio).not.toMatch(/\btext-\[var\(--cf-primary\)\]/);
    expect(videoStudio).not.toMatch(/\btext-\[var\(--cf-primary\)\]/);
    expect(designHome).not.toMatch(/\btext-\[var\(--cf-primary\)\]/);

    expect(scriptStudio).toContain('var(--cf-primary-text)');
    expect(scriptStudio).toContain('var(--cf-primary-foreground)');
    expect(videoStudio).toContain('var(--cf-primary-text)');
    expect(videoStudio).toContain('var(--cf-primary-foreground)');
    expect(publishCenter).toContain('var(--cf-primary-foreground)');
    expect(designHome).toContain('var(--cf-primary-text)');
  });

  it('localizes skip-to-content link and modal close accessibility labels for RTL', () => {
    const appSrc = readSource('src/App.tsx');
    expect(appSrc).toContain('تخطي إلى المحتوى الرئيسي');
    expect(appSrc).toContain('Skip to main content');

    const modalSrc = readSource('src/components/ui/ModalDialog.tsx');
    expect(modalSrc).toContain('إغلاق النافذة');
    expect(modalSrc).toContain('Close dialog');
  });

  it('enforces comfortable mobile touch targets across Media Library, Projects, Analytics, Planner, Idea Collections, and Teleprompter', () => {
    expect(readSource('src/components/ui/StateViews.tsx')).toContain('min-h-[36px]');
    expect(readSource('src/components/ideas/IdeaCollectionsBar.tsx')).toContain('min-h-[34px] min-w-[34px]');
    expect(readSource('src/pages/ProjectsPage.tsx')).toContain('min-h-[36px] min-w-[36px]');
    expect(readSource('src/pages/AnalyticsPage.tsx')).toContain('min-h-[36px]');
    expect(readSource('src/pages/ContentPlannerPage.tsx')).toContain('min-h-[36px]');
    expect(readSource('src/pages/MediaLibraryPage.tsx')).toContain('min-h-[36px] min-w-[36px]');
    expect(readSource('src/components/script-studio/TeleprompterModal.tsx')).toContain(
      'min-h-[36px] min-w-[36px]'
    );

    const tokensSrc = readSource('src/styles/designTokens.ts');
    expect(tokensSrc).toContain('max-w-full min-w-0');

    const versionsSrc = readSource('src/components/script-studio/ScriptVersionsPanel.tsx');
    expect(versionsSrc).toContain('max-w-full min-w-0');
    expect(versionsSrc).toContain('rtl:rotate-180');
  });

  it('keeps the Design Studio canvas stage protected from light theme inversion', () => {
    const viewportSrc = readSource('src/components/design-studio/DesignCanvasViewport.tsx');
    expect(viewportSrc).toContain('data-design-canvas-stage="true"');
    expect(viewportSrc).toContain('dir="ltr"');
  });
});
