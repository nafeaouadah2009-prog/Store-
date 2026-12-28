import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getProjectAttentionReason } from '../src/pages/ProjectsPage';
import {
  IDEA_STATUS_META,
  RESEARCH_CLAIM_STATUS_META,
  COLLECTION_COLOR_CLASSES,
  buildProjectFromIdea,
  filterAndSortIdeas,
  normalizeIdeaItem,
} from '../src/utils/ideaLabUtils';
import {
  PLANNER_PLATFORM_CATALOG,
  PLANNER_STATUS_META,
  PLANNER_PRIORITY_META,
  CAMPAIGN_COLOR_CLASSES,
  buildMonthGridCells,
  buildWeekGridCells,
  computeWorkloadSummary,
  buildPlannerItemFromProject,
  buildPlannerItemFromIdeaStage5,
  DEFAULT_SCHEDULING_PREFERENCES,
} from '../src/utils/plannerUtils';
import { INITIAL_SAMPLE_PROJECTS, INITIAL_SAMPLE_IDEAS } from '../src/data/demoData';
import type { IdeaItem, PlannerItem, Project } from '../src/types/creatorflow';

const ROOT = path.resolve(__dirname, '..');

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Phase 15.4 — My Projects, Idea Lab & Content Planner Redesign Integrity', () => {
  const phase154Pages = [
    'src/pages/ProjectsPage.tsx',
    'src/pages/IdeaLabPage.tsx',
    'src/pages/ContentPlannerPage.tsx',
  ];

  const phase154Components = [
    'src/components/projects/ProjectFormModal.tsx',
    'src/components/projects/ProjectDetailView.tsx',
    'src/components/ideas/IdeaCollectionsBar.tsx',
    'src/components/ideas/IdeaManualModal.tsx',
    'src/components/ideas/IdeaGeneratorModal.tsx',
    'src/components/ideas/IdeaDetailWorkspace.tsx',
    'src/components/planner/CampaignManagerPanel.tsx',
    'src/components/planner/WorkloadOverviewPanel.tsx',
    'src/components/planner/BestTimeAssistantModal.tsx',
    'src/components/planner/SmartAiSchedulerModal.tsx',
    'src/components/planner/PlannerItemModal.tsx',
    'src/components/planner/PlannerItemDetailDrawer.tsx',
  ];

  it('opts all 3 redesigned pages into Phase 15.1 semantic tokens (data-cf-ui="true") without legacy dark hexes', () => {
    for (const rel of phase154Pages) {
      const src = readRel(rel);
      expect(src, `${rel} should declare data-cf-ui="true"`).toContain('data-cf-ui="true"');
      expect(src, `${rel} should use semantic --cf-* tokens`).toContain('var(--cf-');
      expect(src, `${rel} should not use hardcoded #0D1428`).not.toContain('#0D1428');
      expect(src, `${rel} should not use hardcoded #0C1728`).not.toContain('#0C1728');
      expect(src, `${rel} should not use hardcoded #0A0F1D`).not.toContain('#0A0F1D');
      expect(src, `${rel} should not use legacy bg-cyan-500 CTA`).not.toContain('bg-cyan-500');
    }

    for (const rel of phase154Components) {
      const src = readRel(rel);
      expect(src, `${rel} should use semantic --cf-* tokens`).toContain('var(--cf-');
      expect(src, `${rel} should not use hardcoded #0D1428`).not.toContain('#0D1428');
      expect(src, `${rel} should not use hardcoded #0C1728`).not.toContain('#0C1728');
      expect(src, `${rel} should not use hardcoded #0A0F1D`).not.toContain('#0A0F1D');
    }
  });

  it('uses Light/Dark-safe semantic or dual-mode classes across Idea Lab and Content Planner metadata maps', () => {
    for (const [status, meta] of Object.entries(IDEA_STATUS_META)) {
      expect(meta.badgeClass, `IDEA_STATUS_META.${status}`).toContain('var(--cf-');
      expect(meta.badgeClass, `IDEA_STATUS_META.${status} no dark-only text-white`).not.toContain('text-white');
    }

    for (const [claimStatus, meta] of Object.entries(RESEARCH_CLAIM_STATUS_META)) {
      expect(meta.badgeClass, `RESEARCH_CLAIM_STATUS_META.${claimStatus}`).toContain('var(--cf-');
    }

    for (const [color, classes] of Object.entries(COLLECTION_COLOR_CLASSES)) {
      expect(classes.activeBg, `COLLECTION_COLOR_CLASSES.${color}.activeBg`).toContain('var(--cf-');
    }

    for (const [platform, meta] of Object.entries(PLANNER_PLATFORM_CATALOG)) {
      expect(
        meta.badgeClass.includes('dark:') || meta.badgeClass.includes('var(--cf-'),
        `PLANNER_PLATFORM_CATALOG.${platform}.badgeClass should be Light/Dark-safe`
      ).toBe(true);
    }

    for (const [status, meta] of Object.entries(PLANNER_STATUS_META)) {
      expect(meta.badgeClass, `PLANNER_STATUS_META.${status}`).toContain('var(--cf-');
    }

    for (const [priority, meta] of Object.entries(PLANNER_PRIORITY_META)) {
      expect(meta.badgeClass, `PLANNER_PRIORITY_META.${priority}`).toContain('var(--cf-');
    }

    for (const [color, classes] of Object.entries(CAMPAIGN_COLOR_CLASSES)) {
      expect(
        classes.badge.includes('dark:') || classes.badge.includes('var(--cf-'),
        `CAMPAIGN_COLOR_CLASSES.${color}.badge should be Light/Dark-safe`
      ).toBe(true);
    }
  });

  it('computes My Projects Needs Attention state accurately from real dates without false positives', () => {
    const baseProject: Project = {
      ...INITIAL_SAMPLE_PROJECTS[0],
      id: 'proj-attn-test',
      isArchived: false,
      status: 'In Progress',
      targetDate: '2026-12-20',
      updatedAt: '2026-12-13',
    };

    // Healthy on-schedule project
    expect(getProjectAttentionReason(baseProject, '2026-12-14')).toBeNull();

    // Past targetDate -> overdue
    expect(
      getProjectAttentionReason({ ...baseProject, targetDate: '2026-12-10' }, '2026-12-14')
    ).toBe('overdue');

    // No past targetDate, stale > 7 days -> stale
    expect(
      getProjectAttentionReason(
        { ...baseProject, targetDate: '2026-12-25', updatedAt: '2026-12-01' },
        '2026-12-14'
      )
    ).toBe('stale');

    // Published and archived projects are excluded from Needs Attention
    expect(
      getProjectAttentionReason(
        { ...baseProject, status: 'Published', targetDate: '2026-12-01', updatedAt: '2026-11-01' },
        '2026-12-14'
      )
    ).toBeNull();
    expect(
      getProjectAttentionReason(
        { ...baseProject, isArchived: true, targetDate: '2026-12-01', updatedAt: '2026-11-01' },
        '2026-12-14'
      )
    ).toBeNull();
  });

  it('preserves original Idea Lab record data when converting to a Project and filters cleanly', () => {
    const rawIdea: IdeaItem = normalizeIdeaItem({
      ...INITIAL_SAMPLE_IDEAS[0],
      id: 'idea-15-4-test',
      title: 'How to Build a Weekly Creator System',
      topic: 'Creator Systems',
      platform: 'YouTube',
      contentFormat: 'Long-form Video',
      status: 'developing',
      isSaved: true,
      isSampleData: false,
    });

    const project = buildProjectFromIdea(rawIdea);
    expect(project.title).toBe(rawIdea.title);
    expect(project.primaryPlatform).toBe('YouTube');
    expect(project.contentFormat).toBe('Long-form Video');
    expect(project.isSampleData).toBe(false);
    // Original idea must remain untouched by conversion builder
    expect(rawIdea.id).toBe('idea-15-4-test');
    expect(rawIdea.status).toBe('developing');

    const filtered = filterAndSortIdeas([rawIdea], {
      view: 'saved',
      search: 'Creator System',
      platform: 'YouTube',
      status: 'all',
      collectionId: null,
      projectId: 'all',
      sortBy: 'updated',
    });
    expect(filtered.length).toBe(1);
    expect(filtered[0].id).toBe('idea-15-4-test');
  });

  it('builds real Content Planner grids, workload metrics, and linked Idea/Project items without fabricating records', () => {
    const monthCells = buildMonthGridCells('2026-12-14', true, '2026-12-14');
    expect(monthCells.length % 7).toBe(0);
    expect(monthCells.length).toBeGreaterThanOrEqual(28);
    expect(monthCells.length).toBeLessThanOrEqual(42);
    expect(monthCells.some((c) => c.dateStr === '2026-12-14' && c.inCurrentMonth && c.isToday)).toBe(
      true
    );

    const weekCells = buildWeekGridCells('2026-12-14', true, '2026-12-14');
    expect(weekCells.length).toBe(7);
    expect(weekCells.some((c) => c.dateStr === '2026-12-14')).toBe(true);

    // Empty workspace produces honest zeroed workload metrics
    const emptyWorkload = computeWorkloadSummary({
      plannerItems: [],
      projects: [],
      anchorDateIso: '2026-12-14',
      preferences: DEFAULT_SCHEDULING_PREFERENCES,
      todayIso: '2026-12-14',
    });
    expect(emptyWorkload.plannedThisWeek).toBe(0);
    expect(emptyWorkload.plannedThisMonth).toBe(0);
    expect(emptyWorkload.overdueItems.length).toBe(0);
    expect(emptyWorkload.readyToPublishItems.length).toBe(0);

    // Linked Project -> Planner item preserves projectId
    const sampleProject: Project = {
      ...INITIAL_SAMPLE_PROJECTS[0],
      id: 'proj-link-test',
      title: 'Linked Studio Guide',
      isSampleData: false,
    };
    const fromProject: PlannerItem = buildPlannerItemFromProject(sampleProject, {
      plannedDate: '2026-12-18',
    });
    expect(fromProject.projectId).toBe('proj-link-test');
    expect(fromProject.plannedDate).toBe('2026-12-18');
    expect(fromProject.isSampleData).toBe(false);

    // Linked Idea -> Planner item preserves ideaId
    const sampleIdea: IdeaItem = normalizeIdeaItem({
      ...INITIAL_SAMPLE_IDEAS[0],
      id: 'idea-link-test',
      title: 'Linked Idea Hook',
      isSampleData: false,
    });
    const fromIdea: PlannerItem = buildPlannerItemFromIdeaStage5(sampleIdea, {
      plannedDate: '2026-12-19',
    });
    expect(fromIdea.ideaId).toBe('idea-link-test');
    expect(fromIdea.plannedDate).toBe('2026-12-19');
    expect(fromIdea.isSampleData).toBe(false);
  });

  it('preserves all key Phase 15.4 cross-page UX landmarks and RTL arrow mirroring', () => {
    const projectsSrc = readRel('src/pages/ProjectsPage.tsx');
    expect(projectsSrc).toContain('Total Projects');
    expect(projectsSrc).toContain('Active Projects');
    expect(projectsSrc).toContain('Published');
    expect(projectsSrc).toContain('Draft Projects');
    expect(projectsSrc).toContain('Needs Attention');
    expect(projectsSrc).toContain('Pinned Only');

    const ideasSrc = readRel('src/pages/IdeaLabPage.tsx');
    expect(ideasSrc).toContain('Open Linked Project');
    expect(ideasSrc).toContain('Convert to Project');
    expect(ideasSrc).toContain('Generate with AI');
    expect(ideasSrc).toContain('New Idea');

    const plannerSrc = readRel('src/pages/ContentPlannerPage.tsx');
    expect(plannerSrc).toContain('Planned This Week');
    expect(plannerSrc).toContain('Planned This Month');
    expect(plannerSrc).toContain('Ready to Publish');
    expect(plannerSrc).toContain('Overdue Items');
    expect(plannerSrc).toContain('rtl:rotate-180');
  });
});
