import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildCommandCenterOverview,
  computeProductivityInsights,
  createCreatorTask,
  REPURPOSE_FORMAT_META,
  CROSS_PLATFORM_TARGETS,
} from '../src/utils/productivityUtils';
import {
  computeProjectCompletion,
  evaluateProjectWorkflow,
} from '../src/utils/projectMetrics';
import { INITIAL_SAMPLE_PROJECTS } from '../src/data/demoData';
import type { Project } from '../src/types/creatorflow';

const ROOT = path.resolve(__dirname, '..');

function readRel(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

describe('Phase 15.3 — Dashboard & Productivity Hub Redesign Integrity', () => {
  const redesignedFiles = [
    'src/pages/DashboardPage.tsx',
    'src/pages/ProductivityHubPage.tsx',
    'src/components/productivity/CommandCenterSection.tsx',
    'src/components/productivity/TaskManagerSection.tsx',
    'src/components/productivity/WorkflowAutomationSection.tsx',
    'src/components/productivity/RepurposingStudioSection.tsx',
    'src/components/productivity/CampaignManagerSection.tsx',
    'src/components/productivity/KnowledgeHubSection.tsx',
    'src/components/productivity/SmartProductivityAssistantSection.tsx',
    'src/components/productivity/ProductivityTemplatesSection.tsx',
    'src/components/productivity/ProductivityInsightsSection.tsx',
  ];

  it('opts every redesigned Phase 15.3 page and module into Phase 15.1 semantic tokens (data-cf-ui="true") without legacy dark hexes or bright cyan CTAs', () => {
    for (const rel of redesignedFiles) {
      const src = readRel(rel);
      expect(src, `${rel} should declare data-cf-ui="true"`).toContain('data-cf-ui="true"');
      expect(src, `${rel} should not use hardcoded #0D1428`).not.toContain('#0D1428');
      expect(src, `${rel} should not use hardcoded #0C1728`).not.toContain('#0C1728');
      expect(src, `${rel} should not use legacy bg-cyan-500 CTA`).not.toContain('bg-cyan-500');
      expect(src, `${rel} should not use physical pl-2 border-l`).not.toContain('pl-2 border-l');
    }
  });

  it('DashboardPage preserves all required Command Center sections and 6 Creative Studio Launchers via i18n', () => {
    const src = readRel('src/pages/DashboardPage.tsx');
    expect(src).toContain('useI18n');
    expect(src).toContain('dict.common.newProject');
    expect(src).toContain('dict.dashboard.nextActionEyebrow');
    expect(src).toContain('dict.dashboard.journeyTitle');
    expect(src).toContain('dict.dashboard.recentProjectsTitle');
    expect(src).toContain('dict.dashboard.upcomingScheduleTitle');
    expect(src).toContain('dict.dashboard.toolsTitle');
    for (const toolId of [
      'idea-lab',
      'script-studio',
      'video-studio',
      'design-studio',
      'media-library',
      'ai-assistant',
    ]) {
      expect(src).toContain(`'${toolId}'`);
    }
    expect(readRel('src/App.tsx')).toContain("'creatorflow_workspace_v2'");
  });

  it('ProductivityHubPage exposes the live Productivity Overview summary strip and all 9 workspace tabs', () => {
    const src = readRel('src/pages/ProductivityHubPage.tsx');
    expect(src).toContain('Productivity Overview');
    expect(src).toContain('Open Tasks');
    expect(src).toContain('Recurring');
    expect(src).toContain('Campaigns');
    expect(src).toContain('Automation Runs');
    expect(src).toContain('Repurposing Jobs');
    expect(src).toContain('Knowledge Base');
    for (const tabId of [
      'command-center',
      'tasks',
      'automations',
      'repurposing',
      'campaigns',
      'knowledge',
      'smart-assistant',
      'templates',
      'insights',
    ]) {
      expect(src).toContain(`'${tabId}'`);
    }
  });

  it('WorkflowAutomationSection distinguishes Enabled/Disabled and Executed/Failed/Skipped honestly', () => {
    const src = readRel('src/components/productivity/WorkflowAutomationSection.tsx');
    expect(src).toContain('Enabled');
    expect(src).toContain('Disabled');
    expect(src).toContain('Last Run: Executed');
    expect(src).toContain('Last Run: Failed');
    expect(src).toContain('Last Run: Skipped');
  });

  it('SmartProductivityAssistantSection distinguishes available prompts, AI suggestions, and confirmed executions', () => {
    const src = readRel('src/components/productivity/SmartProductivityAssistantSection.tsx');
    expect(src).toContain('Available Analysis Prompts');
    expect(src).toContain('AI Suggestion &amp; Analysis');
    expect(src).toContain('Proposed Actions — Nothing Changes Until You Confirm');
    expect(src).toContain('Executed in workspace');
    expect(src).toContain('Awaiting confirmation');
  });

  it('preserves all 11 Repurposing formats and 9 cross-platform targets', () => {
    expect(Object.keys(REPURPOSE_FORMAT_META).length).toBe(11);
    expect(CROSS_PLATFORM_TARGETS.length).toBe(9);
  });

  it('computes honest zeroed Command Center & Insights metrics on empty workspaces without fabricating stats', () => {
    const overview = buildCommandCenterOverview({
      tasks: [],
      projects: [],
      reviewItems: [],
      plannerItems: [],
      campaigns: [],
      workflowExecutions: [],
      notifications: [],
      todayIso: '2026-12-13',
    });
    expect(overview.summary.openTasksCount).toBe(0);
    expect(overview.summary.overdueCount).toBe(0);
    expect(overview.summary.activeProjectsCount).toBe(0);

    const insights = computeProductivityInsights({
      tasks: [],
      projects: [],
      campaigns: [],
      workflows: [],
      workflowExecutions: [],
      reviewItems: [],
      repurposedItems: [],
    });
    expect(insights.totalTasks).toBe(0);
    expect(insights.completionRatePct).toBeNull();
    expect(insights.avgCompletionMinutesTracked).toBeNull();
  });

  it('evaluates 8-stage project workflow and real task completion accurately', () => {
    const sampleProject: Project = {
      ...INITIAL_SAMPLE_PROJECTS[0],
      id: 'proj-test-1',
      title: 'Phase 15.3 Verification Video',
      workflowStage: 'Script',
      status: 'In Progress',
      isSampleData: false,
    };

    const stages = evaluateProjectWorkflow(sampleProject, {});
    expect(stages.length).toBe(8);
    expect(stages.find((s) => s.stage === 'Script')?.isCurrent).toBe(true);
    const pct = computeProjectCompletion(sampleProject, {});
    expect(pct).toBeGreaterThanOrEqual(0);
    expect(pct).toBeLessThanOrEqual(100);

    const openTask = createCreatorTask({
      title: 'Review thumbnail contrast',
      status: 'To Do',
      priority: 'High',
      category: 'Design',
      dueDate: '2026-12-10',
    });
    const doneTask = createCreatorTask({
      title: 'Export audio stem',
      status: 'Completed',
      priority: 'Medium',
      category: 'Filming / Video',
      dueDate: '2026-12-12',
      actualMinutes: 25,
    });
    const ins = computeProductivityInsights({
      tasks: [openTask, doneTask],
      projects: [sampleProject],
      campaigns: [],
      workflows: [],
      workflowExecutions: [],
      reviewItems: [],
      repurposedItems: [],
    });
    expect(ins.totalTasks).toBe(2);
    expect(ins.completedTasks).toBe(1);
    expect(ins.completionRatePct).toBe(50);
    expect(ins.avgCompletionMinutesTracked).toBe(25);
  });
});
