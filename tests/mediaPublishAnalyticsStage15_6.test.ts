import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  DANGEROUS_EXTENSIONS,
  sanitizeMediaFilename,
  extractSafeExtension,
  formatBytes,
  computeStorageDashboardStats,
  detectDuplicateGroups,
} from '../src/utils/mediaLibraryUtils';
import {
  PUBLISHING_PLATFORMS,
  validateSafeHttpUrl,
  normalizeHashtag,
  dedupeHashtags,
  INITIAL_REVIEW_CHECKLIST_TEMPLATES,
  instantiateChecklistFromTemplate,
  getChecklistProgress,
  formatPublishingPackageText,
} from '../src/utils/reviewPublishUtils';
import {
  resolveAnalyticsDateRange,
  computeSnapshotEngagement,
  computeEngagementRate,
  formatAnalyticsNumber,
  parseCsvText,
  SAMPLE_CONTENT_CSV_TEMPLATE,
  autoDetectContentCsvMapping,
} from '../src/utils/analyticsLabUtils';

const ROOT = path.resolve(__dirname, '..');

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Phase 15.6 — Media Library, Publish Center & Analytics Lab Redesign', () => {
  const phase15_6Pages = [
    'src/pages/MediaLibraryPage.tsx',
    'src/pages/PublishCenterPage.tsx',
    'src/pages/AnalyticsPage.tsx',
  ];

  const mediaLibraryComponents = [
    'src/components/media-library/MediaUploadQueue.tsx',
    'src/components/media-library/MediaPreviewPlayer.tsx',
    'src/components/media-library/MediaInspectorPanel.tsx',
    'src/components/media-library/MediaStorageAndDuplicatesModal.tsx',
    'src/components/media-library/MediaAiAssistantModal.tsx',
  ];

  const reviewPublishComponents = [
    'src/components/review-publish/PublishingScheduleCalendar.tsx',
    'src/components/review-publish/ApprovalAndActivityPanel.tsx',
    'src/components/review-publish/CaptionHashtagStudioPanel.tsx',
    'src/components/review-publish/ContentPreviewFrame.tsx',
    'src/components/review-publish/ManualPublishHandoffPanel.tsx',
    'src/components/review-publish/PlatformPackagingPanel.tsx',
    'src/components/review-publish/PublishingHistoryPanel.tsx',
    'src/components/review-publish/ReviewAiAssistantPanel.tsx',
    'src/components/review-publish/ReviewChecklistPanel.tsx',
  ];

  const analyticsLabComponents = [
    'src/components/analytics-lab/AnalyticsDashboardOverview.tsx',
    'src/components/analytics-lab/ContentPerformanceWorkspace.tsx',
    'src/components/analytics-lab/PlatformAnalyticsWorkspace.tsx',
    'src/components/analytics-lab/AnalyticsImportPanel.tsx',
    'src/components/analytics-lab/PerformanceComparisonAndTopPanel.tsx',
    'src/components/analytics-lab/AiPerformanceAnalystPanel.tsx',
    'src/components/analytics-lab/ExperimentsGoalsReportsPanel.tsx',
  ];

  const allPhase15_6Files = [
    ...phase15_6Pages,
    ...mediaLibraryComponents,
    ...reviewPublishComponents,
    ...analyticsLabComponents,
  ];

  it('opts all 3 redesigned pages and 21 module components into Phase 15.1 semantic tokens without legacy dark chrome hexes', () => {
    const legacyChromeHexes = [
      '#0C1222',
      '#070B16',
      '#080D1A',
      '#060913',
      '#0D1426',
      '#121324',
      '#0B1120',
      '#10192E',
      '#090E1B',
      '#0b1326',
      '#0E1326',
      '#0F162B',
    ];

    for (const rel of phase15_6Pages) {
      const src = readRel(rel);
      expect(src, `${rel} must opt into data-cf-ui="true"`).toContain('data-cf-ui="true"');
      expect(src, `${rel} must use --cf-* semantic variables`).toContain('var(--cf-');
    }

    for (const rel of allPhase15_6Files) {
      const src = readRel(rel);
      expect(src, `${rel} must use --cf-* semantic variables`).toContain('var(--cf-');
      for (const hex of legacyChromeHexes) {
        expect(src, `${rel} must not contain legacy chrome hex ${hex}`).not.toContain(hex);
      }
    }
  });

  it('opts modal overlays into data-cf-ui="true" and preserves intentional dark preview stages via data-design-canvas-stage="true"', () => {
    const modalFiles = [
      'src/components/media-library/MediaStorageAndDuplicatesModal.tsx',
      'src/components/media-library/MediaAiAssistantModal.tsx',
      'src/components/review-publish/ManualPublishHandoffPanel.tsx',
    ];
    for (const rel of modalFiles) {
      expect(readRel(rel), `${rel} modal must opt into data-cf-ui="true"`).toContain('data-cf-ui="true"');
    }

    const darkStageFiles = [
      'src/pages/MediaLibraryPage.tsx',
      'src/components/media-library/MediaPreviewPlayer.tsx',
      'src/components/review-publish/ContentPreviewFrame.tsx',
    ];
    for (const rel of darkStageFiles) {
      expect(
        readRel(rel),
        `${rel} must protect intentional dark preview media stage with data-design-canvas-stage="true"`
      ).toContain('data-design-canvas-stage="true"');
    }
  });

  it('uses RTL-safe logical spacing and dual-mode SVG CSS variables across Media, Publish, and Analytics', () => {
    const mediaPage = readRel('src/pages/MediaLibraryPage.tsx');
    const publishPage = readRel('src/pages/PublishCenterPage.tsx');
    const historyPanel = readRel('src/components/review-publish/PublishingHistoryPanel.tsx');
    const overview = readRel('src/components/analytics-lab/AnalyticsDashboardOverview.tsx');

    // Logical RTL positioning on inputs/chrome
    expect(mediaPage).toContain('paddingInlineStart');
    expect(publishPage).toContain('ps-8 pe-3');
    expect(historyPanel).toContain('ps-8 pe-3');

    // Dual-mode SVG chart colors (never hardcoded dark-only hexes)
    expect(overview).toContain('var(--cf-border-default)');
    expect(overview).toContain('var(--cf-info-text)');
    expect(overview).toContain('var(--cf-bg-surface)');
  });

  it('enforces honest product boundaries across Publish Center calendar, manual handoff, and Analytics Lab AI', () => {
    const publishPage = readRel('src/pages/PublishCenterPage.tsx');
    const calendar = readRel('src/components/review-publish/PublishingScheduleCalendar.tsx');
    const handoff = readRel('src/components/review-publish/ManualPublishHandoffPanel.tsx');
    const aiAnalyst = readRel('src/components/analytics-lab/AiPerformanceAnalystPanel.tsx');
    const analyticsPage = readRel('src/pages/AnalyticsPage.tsx');

    // Publishing schedule calendar integrated with Month / Week / Agenda views
    expect(publishPage).toContain('PublishingScheduleCalendar');
    expect(calendar).toContain('month');
    expect(calendar).toContain('week');
    expect(calendar).toContain('agenda');

    // Honest manual publishing workflow (never claims automated social API publishing)
    expect(handoff.toLowerCase()).toContain('manual');
    expect(handoff).toContain('does not auto-post externally');
    expect(handoff).toContain('Confirm &amp; Save Record');

    // Analytics Lab provenance and explicit AI separation
    expect(analyticsPage).toContain('var(--cf-');
    expect(aiAnalyst).toContain('Verified Observations');
    expect(aiAnalyst).toContain('AI-Generated');
    expect(aiAnalyst).toContain('Suggested Actions');
  });

  it('preserves Media Library sanitization, real storage stats without fabrication, and duplicate detection', () => {
    expect(DANGEROUS_EXTENSIONS.has('exe')).toBe(true);
    expect(sanitizeMediaFilename('../hero<script>banner?.png')).not.toContain('..');
    expect(extractSafeExtension('clip.final.MP4')).toBe('mp4');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(2048)).toContain('2');

    // Empty library yields exact zero storage — never fabricated sizes or counts
    const emptyStats = computeStorageDashboardStats([], [], {
      indexedDbBlobCount: 0,
      indexedDbTotalBytes: 0,
      browserEstimateUsageBytes: null,
      browserEstimateQuotaBytes: null,
    });
    expect(emptyStats.totalActiveFiles).toBe(0);
    expect(emptyStats.catalogKnownBytes).toBe(0);
    expect(detectDuplicateGroups([])).toEqual([]);
  });

  it('preserves Publish Center URL safety, hashtag hygiene, checklist tracking, and package export', () => {
    expect(PUBLISHING_PLATFORMS.length).toBeGreaterThanOrEqual(6);
    expect(validateSafeHttpUrl('https://youtube.com/watch?v=abc').valid).toBe(true);
    expect(validateSafeHttpUrl('javascript:alert(1)').valid).toBe(false);

    expect(normalizeHashtag('  CreatorFlow  ')).toBe('#CreatorFlow');
    expect(dedupeHashtags(['#CreatorFlow', 'creatorflow', '#Video'])).toHaveLength(2);

    const checklist = instantiateChecklistFromTemplate(INITIAL_REVIEW_CHECKLIST_TEMPLATES[0]);
    expect(checklist.length).toBeGreaterThan(0);
    const progress = getChecklistProgress(checklist);
    expect(progress.total).toBe(checklist.length);
    expect(progress.completed).toBe(0);

    const pkgText = formatPublishingPackageText({
      item: {
        id: 'rev-test',
        projectId: 'proj-test',
        title: 'Launch Episode',
        contentType: 'Video',
        targetPlatform: 'YouTube',
        activePackagePlatform: 'YouTube',
        status: 'Ready to Publish',
        mediaAssetIds: [],
        checklist,
        packages: {
          YouTube: {
            platform: 'YouTube',
            title: 'Launch Episode',
            caption: 'Start strong',
            cta: 'Subscribe for more',
            hashtags: ['#CreatorFlow'],
            notes: 'Honest manual package check',
            mediaAssetIds: [],
          },
        },
        captionDraft: {
          title: 'Launch Episode',
          hook: 'Start strong',
          body: 'Core value walkthrough',
          cta: 'Subscribe for more',
          hashtags: ['#CreatorFlow'],
        },
        qualityIssues: [],
        activityLog: [],
        approvalHistory: [],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      } as any,
      projectTitle: 'Launch Project',
      platform: 'YouTube',
      mediaAssets: [],
    });
    expect(pkgText).toContain('Launch Episode');
  });

  it('preserves Analytics Lab honest null metrics, date range resolution, and CSV import parsing', () => {
    // Missing metrics stay null / "No data" and are never fabricated as 0
    expect(computeSnapshotEngagement({})).toBeNull();
    expect(computeEngagementRate({ views: 1000 })).toBeNull();
    expect(formatAnalyticsNumber(null)).toBe('No data');
    expect(formatAnalyticsNumber(undefined)).toBe('No data');
    expect(formatAnalyticsNumber(1250)).toContain('1,250');

    // Valid engagement math when real values exist
    expect(computeSnapshotEngagement({ likes: 100, comments: 20, shares: 5 })).toBe(125);
    const rate = computeEngagementRate({ views: 1000, likes: 50, comments: 10 });
    expect(rate?.ratePct).toBeCloseTo(6, 2);

    // Date range resolution
    const range = resolveAnalyticsDateRange('30d', undefined, undefined, '2026-06-15');
    expect(range.endDate).toBe('2026-06-15');
    expect(range.startDate < range.endDate).toBe(true);

    // CSV parsing & auto-mapping on sample template
    const parsed = parseCsvText(SAMPLE_CONTENT_CSV_TEMPLATE);
    expect(parsed.headers.length).toBeGreaterThan(2);
    expect(parsed.rows.length).toBeGreaterThan(0);
    const mapping = autoDetectContentCsvMapping(parsed.headers);
    expect(mapping.contentTitle || mapping.views || mapping.platform).toBeTruthy();
  });
});
