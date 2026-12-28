import { describe, expect, it } from 'vitest';
import {
  CROSS_PLATFORM_TARGETS,
  INITIAL_PRODUCTIVITY_TEMPLATES,
  STARTER_WORKFLOW_PRESETS,
  buildCommandCenterOverview,
  buildProductivityAssistantContext,
  classifyTaskBucket,
  computeCampaignAnalyticsSummary,
  computeCampaignProgress,
  computeProductivityInsights,
  convertNoteToIdea,
  convertNoteToPlannerItem,
  convertNoteToProject,
  convertNoteToScriptBrief,
  convertNoteToTask,
  createCreatorTask,
  createRepurposedItemFromAi,
  duplicateCampaignSafely,
  evaluateWorkflowConditions,
  executeWorkflowsForEvent,
  exportRepurposedContentJson,
  exportRepurposedContentMarkdown,
  extractRepurposeSources,
  filterAndSortTasks,
  generateDeterministicRecurringTasks,
  validatePlatformAdaptationVariant,
} from '../src/utils/productivityUtils';
import {
  CREATORFLOW_SCHEMA,
  CREATORFLOW_TABLES,
} from '../appwrite/schema';
import { mergeCloudIntoLocalWorkspace } from '../src/services/workspaceSyncService';
import {
  INITIAL_SAMPLE_IDEAS,
  INITIAL_SAMPLE_MEDIA_ASSETS,
  INITIAL_SAMPLE_PLANNER_ITEMS,
  INITIAL_SAMPLE_PROJECTS,
  INITIAL_USER_SETTINGS,
} from '../src/data/demoData';
import type {
  ContentAnalyticsSnapshot,
  CreatorCampaign,
  KnowledgeNote,
  ReviewContentItem,
  UserSettings,
  WorkflowAutomation,
} from '../src/types/creatorflow';
import { normalizeUserSettings } from '../src/utils/settingsDataControlUtils';
import { serverAiService } from '../server/ai/geminiService';

describe('Phase 13 — CreatorFlow Productivity Hub & Intelligence', () => {
  const TODAY = '2026-06-15';

  it('1. classifies, filters, and sorts CreatorTasks accurately across buckets', () => {
    const overdue = createCreatorTask({
      title: 'Overdue thumbnail export',
      priority: 'Urgent',
      category: 'Design',
      dueDate: '2026-06-10',
      projectId: 'proj-1',
    });
    const todayTask = createCreatorTask({
      title: 'Record YouTube intro',
      priority: 'High',
      category: 'Filming / Video',
      dueDate: TODAY,
      projectId: 'proj-1',
    });
    const upcoming = createCreatorTask({
      title: 'Schedule newsletter',
      priority: 'Low',
      category: 'Publishing',
      dueDate: '2026-06-20',
      projectId: 'proj-2',
    });
    const completed = createCreatorTask({
      title: 'Finalize hook',
      status: 'Completed',
      priority: 'Medium',
      category: 'Scripting',
      dueDate: '2026-06-12',
      projectId: 'proj-1',
    });

    expect(classifyTaskBucket(overdue, TODAY)).toBe('overdue');
    expect(classifyTaskBucket(todayTask, TODAY)).toBe('today');
    expect(classifyTaskBucket(upcoming, TODAY)).toBe('upcoming');
    expect(classifyTaskBucket(completed, TODAY)).toBe('completed');

    const proj1Open = filterAndSortTasks(
      [upcoming, completed, todayTask, overdue],
      { projectId: 'proj-1', sortBy: 'priority', sortDir: 'asc' },
      TODAY
    );
    expect(proj1Open).toHaveLength(3);
    expect(proj1Open[0].id).toBe(overdue.id);

    const overdueOnly = filterAndSortTasks(
      [upcoming, completed, todayTask, overdue],
      { bucket: 'overdue' },
      TODAY
    );
    expect(overdueOnly.map((t) => t.id)).toEqual([overdue.id]);
  });

  it('2. generates deterministic recurring task occurrences without duplicates on repeated runs', () => {
    const parent = createCreatorTask({
      title: 'Weekly YouTube Publishing Check',
      priority: 'High',
      category: 'Publishing',
      dueDate: '2026-06-15',
      recurrence: {
        enabled: true,
        frequency: 'daily',
        interval: 2,
      },
    });

    const firstRun = generateDeterministicRecurringTasks([parent], TODAY, 6);
    expect(firstRun.generatedTasks).toHaveLength(3);
    expect(firstRun.generatedTasks.map((t) => t.dueDate)).toEqual([
      '2026-06-17',
      '2026-06-19',
      '2026-06-21',
    ]);
    expect(firstRun.notice).toContain('in-app');

    // Re-running with existing tasks must NOT duplicate occurrences
    const combined = [parent, ...firstRun.generatedTasks];
    const secondRun = generateDeterministicRecurringTasks(combined, TODAY, 6);
    expect(secondRun.generatedTasks).toHaveLength(0);
  });

  it('3. executes workflow automations idempotently, respects conditions, and logs errors on malformed workflows', () => {
    const nowIso = '2026-06-15T10:00:00.000Z';
    const validWorkflow: WorkflowAutomation = {
      id: 'wf-test-1',
      name: 'YouTube Publish Repurpose Rule',
      description: 'Queue repurposing task when YouTube content is published',
      enabled: true,
      trigger: 'content_published',
      conditions: [
        { id: 'c1', field: 'platform', operator: 'contains', value: 'youtube' },
      ],
      actions: [
        {
          id: 'a1',
          type: 'create_repurposing_task',
          taskTitleTemplate: 'Repurpose "{{title}}" into Shorts',
          taskPriority: 'High',
          taskCategory: 'Repurposing',
          dueOffsetDays: 1,
          repurposeTargetFormat: 'reels-tiktok-hook-list',
        },
        {
          id: 'a2',
          type: 'send_in_app_notification',
          notificationMessage: 'Queued repurpose task for {{title}}',
        },
      ],
      requiresServerWorkerForBackground: false,
      executionCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const brokenWorkflow: WorkflowAutomation = {
      id: 'wf-broken',
      name: 'Empty Action Rule',
      description: 'No actions configured',
      enabled: true,
      trigger: 'content_published',
      conditions: [],
      actions: [],
      requiresServerWorkerForBackground: false,
      executionCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    expect(
      evaluateWorkflowConditions(validWorkflow.conditions, {
        trigger: 'content_published',
        entityId: 'rev-1',
        entityTitle: 'LinkedIn Post',
        platform: 'LinkedIn',
      })
    ).toBe(false);

    const event = {
      trigger: 'content_published' as const,
      entityId: 'rev-yt-1',
      entityTitle: 'AI Workflow Deep Dive',
      projectId: 'proj-1',
      platform: 'YouTube',
      eventStamp: TODAY,
    };

    const first = executeWorkflowsForEvent({
      workflows: [validWorkflow, brokenWorkflow],
      existingExecutions: [],
      event,
      mode: 'event',
      todayIso: TODAY,
    });

    expect(first.tasksToAdd).toHaveLength(1);
    expect(first.tasksToAdd[0].title).toBe('Repurpose "AI Workflow Deep Dive" into Shorts');
    expect(first.notificationsToAdd).toHaveLength(1);
    expect(first.executions.find((e) => e.workflowId === 'wf-test-1')?.status).toBe('success');
    expect(first.executions.find((e) => e.workflowId === 'wf-broken')?.status).toBe('error');

    const second = executeWorkflowsForEvent({
      workflows: first.updatedWorkflows,
      existingExecutions: first.executions,
      event,
      mode: 'event',
      todayIso: TODAY,
    });
    expect(second.tasksToAdd).toHaveLength(0);
    expect(second.executions.find((e) => e.workflowId === 'wf-test-1')?.status).toBe('skipped');
  });

  it('4. extracts repurpose sources without mutating originals, exports Markdown/JSON, and validates cross-platform heuristics', () => {
    const sources = extractRepurposeSources({
      scripts: [],
      videoProjects: [],
      designs: [],
      assets: INITIAL_SAMPLE_MEDIA_ASSETS,
      reviewItems: [],
      projects: INITIAL_SAMPLE_PROJECTS,
    });
    expect(sources.length).toBeGreaterThan(0);
    const projectSource = sources.find((s) => s.sourceType === 'project')!;
    expect(projectSource).toBeTruthy();

    const repurposed = createRepurposedItemFromAi({
      source: projectSource,
      targetFormat: 'linkedin-post',
      tone: 'Editorial',
      ai: {
        title: 'LinkedIn Summary',
        repurposedContent: 'Actionable breakdown of our workflow.',
        hookSuggestions: ['Stop rebuilding your workflow every week.'],
        ctaSuggestions: ['Comment "FLOW" for the checklist.'],
        hashtags: ['#CreatorFlow'],
        adaptationNotes: ['Kept under 1,200 characters for scanability.'],
        disclaimer: 'AI-generated repurposed draft.',
        model: 'gemini-3.1-flash-lite',
        provider: 'Google Gemini',
        promptVersion: 'v1',
        usage: {
          promptTokens: 100,
          outputTokens: 120,
          totalTokens: 220,
          source: 'provider',
          estimatedPromptTokens: 100,
          estimatedOutputTokens: 120,
        },
        latencyMs: 420,
      },
    });

    expect(repurposed.provenance).toBe('ai-draft');
    expect(repurposed.sourceId).toBe(projectSource.sourceId);

    const md = exportRepurposedContentMarkdown(repurposed);
    const json = exportRepurposedContentJson(repurposed);
    expect(md).toContain('# LinkedIn Summary');
    expect(md).toContain('AI-Generated Draft (Unverified)');
    expect(JSON.parse(json).id).toBe(repurposed.id);

    expect(CROSS_PLATFORM_TARGETS).toHaveLength(9);
    const warnings = validatePlatformAdaptationVariant({
      platform: 'X',
      headline: 'Long thread',
      body: 'A'.repeat(600),
      cta: '',
      hashtags: Array.from({ length: 16 }, (_, i) => `#tag${i}`),
    });
    expect(warnings.some((w) => w.includes('500 characters'))).toBe(true);
    expect(warnings.some((w) => w.includes('No CTA'))).toBe(true);
    expect(warnings.some((w) => w.includes('15 hashtags'))).toBe(true);
  });

  it('5. computes real campaign progress & Analytics Lab rollups and refuses to fabricate ROI without both spend and revenue', () => {
    const baseCampaign: CreatorCampaign = {
      id: 'camp-launch-1',
      name: 'Summer Launch',
      description: 'Multi-channel summer launch',
      goal: 'Drive newsletter signups',
      targetAudience: 'Independent creators',
      status: 'Active',
      startDate: '2026-06-01',
      endDate: '2026-06-30',
      platforms: ['YouTube', 'LinkedIn'],
      projectIds: ['proj-1'],
      reviewItemIds: ['rev-1'],
      plannerItemIds: [],
      mediaAssetIds: ['asset-1'],
      designIds: [],
      repurposedItemIds: [],
      budgetCurrency: 'USD',
      budgetPlanned: 500,
      tags: ['launch'],
      notes: '',
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-15T00:00:00.000Z',
    };

    const t1 = createCreatorTask({ title: 'Script', status: 'Completed', campaignId: baseCampaign.id });
    const t2 = createCreatorTask({
      title: 'Film',
      status: 'In Progress',
      dueDate: '2026-06-10',
      campaignId: baseCampaign.id,
    });

    const progress = computeCampaignProgress({
      campaign: baseCampaign,
      tasks: [t1, t2],
      reviewItems: [],
      todayIso: TODAY,
    });
    expect(progress.totalTasks).toBe(2);
    expect(progress.completedTasks).toBe(1);
    expect(progress.overdueTasks).toBe(1);
    expect(progress.progressPct).toBe(50);

    const snapshots: ContentAnalyticsSnapshot[] = [
      {
        id: 'snap-1',
        contentId: 'rev-1',
        contentTitle: 'Launch Video',
        projectId: 'proj-1',
        campaignId: baseCampaign.id,
        platform: 'YouTube',
        contentFormat: 'Long-form Video',
        source: 'manual',
        periodStart: '2026-06-01',
        periodEnd: '2026-06-14',
        recordedAt: '2026-06-14T12:00:00.000Z',
        createdAt: '2026-06-14T12:00:00.000Z',
        updatedAt: '2026-06-14T12:00:00.000Z',
        metrics: { views: 4200, reach: 3100, likes: 210, comments: 40 },
      },
    ];

    const noRoi = computeCampaignAnalyticsSummary(baseCampaign, snapshots);
    expect(noRoi.matchedSnapshotsCount).toBe(1);
    expect(noRoi.totalViews).toBe(4200);
    expect(noRoi.totalEngagement).toBe(250);
    expect(noRoi.roiAvailable).toBe(false);
    expect(noRoi.roiPct).toBeNull();

    const withRoi = computeCampaignAnalyticsSummary(
      { ...baseCampaign, actualSpend: 500, verifiedRevenue: 1500 },
      snapshots
    );
    expect(withRoi.roiAvailable).toBe(true);
    expect(withRoi.roiPct).toBe(200);

    const dup = duplicateCampaignSafely({
      ...baseCampaign,
      actualSpend: 500,
      verifiedRevenue: 1500,
    });
    expect(dup.status).toBe('Planning');
    expect(dup.actualSpend).toBeUndefined();
    expect(dup.verifiedRevenue).toBeUndefined();
  });

  it('6. converts Knowledge Hub notes into Idea, Project, Script Brief, Planner Item, and Task', () => {
    const note: KnowledgeNote = {
      id: 'note-1',
      title: '3-Second Visual Pattern Interrupts',
      category: 'Reusable Hooks',
      folderId: 'kfolder-hooks',
      content: 'Open with a concrete before/after frame before speaking.',
      tags: ['hooks', 'retention'],
      linkedProjectIds: ['proj-1'],
      linkedCampaignIds: [],
      linkedContentIds: [],
      verificationStatus: 'externally-verified',
      isFavorite: true,
      isArchived: false,
      createdAt: '2026-06-10T00:00:00.000Z',
      updatedAt: '2026-06-15T00:00:00.000Z',
    };

    const idea = convertNoteToIdea(note);
    const project = convertNoteToProject(note, TODAY);
    const script = convertNoteToScriptBrief(note);
    const planner = convertNoteToPlannerItem(note, TODAY);
    const task = convertNoteToTask(note);

    expect(idea.title).toBe(note.title);
    expect(project.title).toBe(note.title);
    expect(project.script.hook).toContain('before/after');
    expect(script.sections.length).toBeGreaterThanOrEqual(2);
    expect(planner.plannedDate).toBe('2026-06-18');
    expect(task.projectId).toBe('proj-1');
  });

  it('7. computes Productivity Insights from real records and omits average completion time when no duration is logged', () => {
    const tUntracked = createCreatorTask({
      title: 'Untracked task',
      status: 'Completed',
      category: 'Scripting',
      estimatedMinutes: 45,
      updatedAt: '2026-06-15T09:00:00.000Z',
    });

    const untrackedInsights = computeProductivityInsights({
      tasks: [tUntracked],
      projects: INITIAL_SAMPLE_PROJECTS,
      campaigns: [],
      workflows: [],
      workflowExecutions: [],
      reviewItems: [],
      repurposedItems: [],
      todayIso: TODAY,
    });
    expect(untrackedInsights.avgCompletionMinutesTracked).toBeNull();
    expect(untrackedInsights.estimatedTotalMinutes).toBe(45);
    expect(untrackedInsights.actualTotalMinutes).toBe(0);

    const tTracked = createCreatorTask({
      title: 'Tracked edit',
      status: 'Completed',
      category: 'Filming / Video',
      actualMinutes: 60,
      updatedAt: '2026-06-15T11:00:00.000Z',
    });
    const trackedInsights = computeProductivityInsights({
      tasks: [tUntracked, tTracked],
      projects: INITIAL_SAMPLE_PROJECTS,
      campaigns: [],
      workflows: [],
      workflowExecutions: [],
      reviewItems: [],
      repurposedItems: [],
      todayIso: TODAY,
    });
    expect(trackedInsights.avgCompletionMinutesTracked).toBe(60);
    expect(trackedInsights.trackedCompletedTaskCount).toBe(1);
  });

  it('8. builds Command Center overview and honors Phase 12 AI Privacy settings in Smart Assistant context', () => {
    const task = createCreatorTask({
      title: 'Review final cut',
      priority: 'Urgent',
      dueDate: TODAY,
    });
    const overview = buildCommandCenterOverview({
      tasks: [task],
      projects: INITIAL_SAMPLE_PROJECTS,
      reviewItems: [] as ReviewContentItem[],
      plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
      campaigns: [],
      workflowExecutions: [],
      notifications: [],
      todayIso: TODAY,
    });
    expect(overview.todaysPriorities[0].id).toBe(task.id);
    expect(overview.summary.openTasksCount).toBe(1);

    const normalizedBase = normalizeUserSettings(INITIAL_USER_SETTINGS);
    const privacyStrictSettings: UserSettings = {
      ...normalizedBase,
      privacy: {
        ...normalizedBase.privacy!,
        includeProjectContextInAiByDefault: false,
      },
    };
    const ctxExcluded = buildProductivityAssistantContext({
      settings: privacyStrictSettings,
      tasks: [task],
      projects: INITIAL_SAMPLE_PROJECTS,
      reviewItems: [],
      campaigns: [],
      scripts: [],
      workflows: [],
      knowledgeNotes: [],
      todayIso: TODAY,
    });
    expect(ctxExcluded.contextIncluded).toBe(false);
    expect(ctxExcluded.contextSummary.tasksSummary).toHaveLength(0);
    expect(ctxExcluded.contextSummary.projectsSummary).toHaveLength(0);
  });

  it('9. preserves 13-table Appwrite schema with owner-scoped productivity_records and non-destructive cloud merge', () => {
    expect(CREATORFLOW_SCHEMA).toHaveLength(13);
    const prodTable = CREATORFLOW_SCHEMA.find(
      (t) => t.tableId === CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS
    );
    expect(prodTable).toBeDefined();
    expect(prodTable?.rowSecurity).toBe(true);
    expect(prodTable?.columns.some((c) => c.key === 'user_id' && c.required)).toBe(true);
    expect(prodTable?.columns.some((c) => c.key === 'record_kind' && c.required)).toBe(true);
    expect(INITIAL_PRODUCTIVITY_TEMPLATES.length).toBeGreaterThanOrEqual(9);
    expect(STARTER_WORKFLOW_PRESETS.length).toBeGreaterThanOrEqual(3);

    const localTask = createCreatorTask({ id: 'task-local-1', title: 'Local Task' });
    const cloudTask = createCreatorTask({ id: 'task-cloud-1', title: 'Cloud Task' });

    const merged = mergeCloudIntoLocalWorkspace(
      {
        projects: INITIAL_SAMPLE_PROJECTS,
        activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
        ideas: INITIAL_SAMPLE_IDEAS,
        plannerItems: INITIAL_SAMPLE_PLANNER_ITEMS,
        mediaAssets: INITIAL_SAMPLE_MEDIA_ASSETS,
        assistantMessages: [],
        settings: INITIAL_USER_SETTINGS,
        creatorTasks: [localTask],
      },
      {
        projects: [],
        activeProjectId: INITIAL_SAMPLE_PROJECTS[0].id,
        ideas: [],
        plannerItems: [],
        mediaAssets: [],
        assistantMessages: [],
        settings: INITIAL_USER_SETTINGS,
        creatorTasks: [cloudTask, localTask],
      }
    );

    expect(merged.merged.creatorTasks).toHaveLength(2);
    const ids = new Set((merged.merged.creatorTasks || []).map((t) => t.id));
    expect(ids.has('task-local-1')).toBe(true);
    expect(ids.has('task-cloud-1')).toBe(true);
  });

  it('10. enforces server-side input validation on Phase 13 Gemini AI handlers before calling model', async () => {
    await expect(
      serverAiService.repurposeContent({
        sourceType: 'script',
        sourceTitle: 'Empty',
        sourceContent: '   ',
        targetFormat: 'linkedin-post',
        tone: 'Clear',
        language: 'English',
      })
    ).rejects.toMatchObject({ code: 'AI_INVALID_REQUEST', statusCode: 400 });

    await expect(
      serverAiService.adaptContentForPlatforms({
        sourceTitle: 'Test',
        sourceContent: 'Valid source copy here.',
        platforms: [],
        tone: 'Clear',
        language: 'English',
      })
    ).rejects.toMatchObject({ code: 'AI_INVALID_REQUEST', statusCode: 400 });

    await expect(
      serverAiService.analyzeProductivityWorkspace({
        presetIntent: 'focus-today',
        question: '   ',
        language: 'English',
        contextIncluded: false,
        contextSummary: {
          todayIso: TODAY,
          tasksSummary: [],
          projectsSummary: [],
          reviewSummary: [],
          campaignsSummary: [],
          repurposeCandidateTitles: [],
          activeWorkflowCount: 0,
          knowledgeNotesCount: 0,
        },
      })
    ).rejects.toMatchObject({ code: 'AI_INVALID_REQUEST', statusCode: 400 });
  });
});
