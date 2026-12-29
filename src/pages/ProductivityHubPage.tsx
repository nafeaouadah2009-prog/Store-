import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  CheckSquare,
  Compass,
  FileStack,
  Megaphone,
  RefreshCw,
  Repeat,
  Sparkles,
  Workflow,
} from 'lucide-react';
import type {
  ContentAnalyticsSnapshot,
  CreatorCampaign,
  CreatorNotification,
  CreatorTask,
  CreatorTaskCategory,
  CreatorTaskPriority,
  CreatorTaskStatus,
  DesignProject,
  KnowledgeFolder,
  KnowledgeNote,
  MediaAsset,
  PageId,
  PlannerItem,
  ProductivityTabId,
  ProductivityTemplate,
  Project,
  RepurposedContentItem,
  ReviewContentItem,
  StudioScript,
  UserSettings,
  VideoProductionProject,
  WorkflowAutomation,
  WorkflowExecutionRecord,
} from '../types/creatorflow';
import type { AiProductivityAssistResponse } from '../types/ai';
import { CommandCenterSection } from '../components/productivity/CommandCenterSection';
import { TaskManagerSection } from '../components/productivity/TaskManagerSection';
import { WorkflowAutomationSection } from '../components/productivity/WorkflowAutomationSection';
import { RepurposingStudioSection } from '../components/productivity/RepurposingStudioSection';
import { CampaignManagerSection } from '../components/productivity/CampaignManagerSection';
import { KnowledgeHubSection } from '../components/productivity/KnowledgeHubSection';
import { SmartProductivityAssistantSection } from '../components/productivity/SmartProductivityAssistantSection';
import { ProductivityTemplatesSection } from '../components/productivity/ProductivityTemplatesSection';
import { ProductivityInsightsSection } from '../components/productivity/ProductivityInsightsSection';
import { PageHeader } from '../components/ui/WorkspacePrimitives';
import { StatusBadge } from '../components/ui/DataDisplay';
import { Tabs, type TabOption } from '../components/ui/NavigationPrimitives';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../styles/designTokens';
import { useI18n } from '../i18n';

export interface ProductivityHubPageProps {
  initialTab?: ProductivityTabId;
  tasks: CreatorTask[];
  workflows: WorkflowAutomation[];
  workflowExecutions: WorkflowExecutionRecord[];
  campaigns: CreatorCampaign[];
  knowledgeNotes: KnowledgeNote[];
  knowledgeFolders: KnowledgeFolder[];
  repurposedItems: RepurposedContentItem[];
  productivityTemplates: ProductivityTemplate[];
  notifications: CreatorNotification[];
  // Existing CreatorFlow modules
  projects: Project[];
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  designs: DesignProject[];
  mediaAssets: MediaAsset[];
  plannerItems: PlannerItem[];
  reviewItems: ReviewContentItem[];
  analyticsSnapshots: ContentAnalyticsSnapshot[];
  settings: UserSettings;
  // Handlers
  onQuickAddTask: (input: {
    title: string;
    priority: CreatorTaskPriority;
    category: CreatorTaskCategory;
    dueDate?: string;
    projectId?: string | null;
  }) => void;
  onUpsertTask: (task: CreatorTask) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleTaskComplete: (taskId: string) => void;
  onBulkUpdateTaskStatus: (taskIds: string[], status: CreatorTaskStatus) => void;
  onGenerateRecurringTasks: () => string;
  onUpsertWorkflow: (workflow: WorkflowAutomation) => void;
  onDeleteWorkflow: (workflowId: string) => void;
  onManualRunWorkflow: (workflowId: string, projectId?: string) => void;
  onUpsertRepurposedItem: (item: RepurposedContentItem) => void;
  onDeleteRepurposedItem: (id: string) => void;
  onUpsertCampaign: (campaign: CreatorCampaign) => void;
  onDeleteCampaign: (campaignId: string) => void;
  onUpsertKnowledgeNote: (note: KnowledgeNote) => void;
  onDeleteKnowledgeNote: (noteId: string) => void;
  onAddKnowledgeFolder: (name: string) => void;
  onConvertKnowledgeNote: (
    note: KnowledgeNote,
    target: 'idea' | 'project' | 'script-brief' | 'planner' | 'task'
  ) => void;
  onConfirmSuggestedAction: (
    action: AiProductivityAssistResponse['suggestedActions'][number]
  ) => void;
  onUpsertProductivityTemplate: (template: ProductivityTemplate) => void;
  onDeleteProductivityTemplate: (templateId: string) => void;
  onApplyProductivityTemplate: (
    templateId: string,
    projectId?: string | null,
    campaignId?: string | null
  ) => void;
  onMarkAllNotificationsRead: () => void;
  onNavigatePage: (page: PageId, projectId?: string) => void;
}

const TABS: Array<{
  id: ProductivityTabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'command-center', label: 'Command Center', shortLabel: 'Command', icon: Compass },
  { id: 'tasks', label: 'Tasks & Recurring', shortLabel: 'Tasks', icon: CheckSquare },
  { id: 'automations', label: 'Workflows', shortLabel: 'Workflows', icon: Workflow },
  { id: 'repurposing', label: 'Repurposing Studio', shortLabel: 'Repurpose', icon: Repeat },
  { id: 'campaigns', label: 'Campaigns', shortLabel: 'Campaigns', icon: Megaphone },
  { id: 'knowledge', label: 'Knowledge Hub', shortLabel: 'Knowledge', icon: BookOpen },
  { id: 'smart-assistant', label: 'Smart Assistant', shortLabel: 'AI Assist', icon: Sparkles },
  { id: 'templates', label: 'Templates', shortLabel: 'Templates', icon: FileStack },
  { id: 'insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
];

export const ProductivityHubPage: React.FC<ProductivityHubPageProps> = ({
  initialTab = 'command-center',
  tasks,
  workflows,
  workflowExecutions,
  campaigns,
  knowledgeNotes,
  knowledgeFolders,
  repurposedItems,
  productivityTemplates,
  notifications,
  projects,
  scripts,
  videoProjects,
  designs,
  mediaAssets,
  plannerItems,
  reviewItems,
  analyticsSnapshots,
  settings,
  onQuickAddTask,
  onUpsertTask,
  onDeleteTask,
  onToggleTaskComplete,
  onBulkUpdateTaskStatus,
  onGenerateRecurringTasks,
  onUpsertWorkflow,
  onDeleteWorkflow,
  onManualRunWorkflow,
  onUpsertRepurposedItem,
  onDeleteRepurposedItem,
  onUpsertCampaign,
  onDeleteCampaign,
  onUpsertKnowledgeNote,
  onDeleteKnowledgeNote,
  onAddKnowledgeFolder,
  onConvertKnowledgeNote,
  onConfirmSuggestedAction,
  onUpsertProductivityTemplate,
  onDeleteProductivityTemplate,
  onApplyProductivityTemplate,
  onMarkAllNotificationsRead,
  onNavigatePage,
}) => {
  const { isRtl, formatNumber } = useI18n();
  const [activeTab, setActiveTab] = useState<ProductivityTabId>(initialTab);

  // Live overview counts derived strictly from real workspace records
  const openTasksCount = useMemo(
    () => tasks.filter((t) => t.status !== 'Completed').length,
    [tasks]
  );
  const recurringTasksCount = useMemo(
    () => tasks.filter((t) => Boolean(t.recurrence?.enabled)).length,
    [tasks]
  );
  const activeWorkflowsCount = useMemo(
    () => workflows.filter((w) => w.enabled).length,
    [workflows]
  );
  const activeCampaignsCount = useMemo(
    () =>
      campaigns.filter((c) => c.status === 'Active' || c.status === 'Planning')
        .length,
    [campaigns]
  );
  const activeKnowledgeCount = useMemo(
    () => knowledgeNotes.filter((n) => !n.isArchived).length,
    [knowledgeNotes]
  );
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const overviewItems: Array<{
    id: string;
    label: string;
    value: number;
    detail: string;
    tab: ProductivityTabId;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    {
      id: 'tasks',
      label: 'Open Tasks',
      value: openTasksCount,
      detail: `${tasks.length} total`,
      tab: 'tasks',
      icon: CheckSquare,
    },
    {
      id: 'recurring',
      label: 'Recurring',
      value: recurringTasksCount,
      detail: 'Auto schedules',
      tab: 'tasks',
      icon: RefreshCw,
    },
    {
      id: 'campaigns',
      label: 'Campaigns',
      value: campaigns.length,
      detail: `${activeCampaignsCount} active`,
      tab: 'campaigns',
      icon: Megaphone,
    },
    {
      id: 'automations',
      label: 'Automation Runs',
      value: workflowExecutions.length,
      detail: `${activeWorkflowsCount} rules enabled`,
      tab: 'automations',
      icon: Workflow,
    },
    {
      id: 'repurposing',
      label: 'Repurposing Jobs',
      value: repurposedItems.length,
      detail: 'Saved drafts',
      tab: 'repurposing',
      icon: Repeat,
    },
    {
      id: 'knowledge',
      label: 'Knowledge Base',
      value: activeKnowledgeCount,
      detail: `${knowledgeFolders.length} folder${knowledgeFolders.length === 1 ? '' : 's'}`,
      tab: 'knowledge',
      icon: BookOpen,
    },
  ];

  const tabOptions: TabOption<ProductivityTabId>[] = useMemo(
    () =>
      TABS.map((tab) => {
        const Icon = tab.icon;
        let count: number | undefined;
        if (tab.id === 'tasks') count = openTasksCount;
        else if (tab.id === 'automations') count = workflows.length;
        else if (tab.id === 'repurposing') count = repurposedItems.length;
        else if (tab.id === 'campaigns') count = campaigns.length;
        else if (tab.id === 'knowledge') count = activeKnowledgeCount;
        else if (tab.id === 'templates') count = productivityTemplates.length;

        return {
          value: tab.id,
          label: tab.shortLabel,
          icon: <Icon className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />,
          count,
        };
      }),
    [
      openTasksCount,
      workflows.length,
      repurposedItems.length,
      campaigns.length,
      activeKnowledgeCount,
      productivityTemplates.length,
    ]
  );

  const PRODUCTIVITY_GROUPS: Array<{
    id: string;
    label: string;
    tabs: ProductivityTabId[];
  }> = [
    {
      id: 'today-tasks',
      label: isRtl ? 'اليوم والمهام' : 'Today & Tasks',
      tabs: ['command-center', 'tasks'],
    },
    {
      id: 'campaigns-repurpose',
      label: isRtl ? 'الحملات وإعادة التدوير' : 'Campaigns & Repurposing',
      tabs: ['campaigns', 'repurposing'],
    },
    {
      id: 'playbooks-notes',
      label: isRtl ? 'القوالب والملاحظات' : 'Playbooks & Notes',
      tabs: ['templates', 'knowledge'],
    },
    {
      id: 'insights-auto',
      label: isRtl ? 'الأتمتة والرؤى الذكية' : 'Insights & Automation',
      tabs: ['insights', 'automations', 'smart-assistant'],
    },
  ];

  const activeGroup =
    PRODUCTIVITY_GROUPS.find((g) => g.tabs.includes(activeTab)) || PRODUCTIVITY_GROUPS[0];

  const localizedTabLabel = (id: ProductivityTabId) => {
    if (isRtl) {
      const arMap: Record<ProductivityTabId, string> = {
        'command-center': 'مركز القيادة',
        tasks: 'المهام والمتكررة',
        automations: 'الأتمتة',
        repurposing: 'إعادة التدوير',
        campaigns: 'الحملات',
        knowledge: 'قاعدة المعرفة',
        'smart-assistant': 'المساعد الذكي',
        templates: 'قوالب الإنتاجية',
        insights: 'مؤشرات الإنجاز',
      };
      return arMap[id];
    }
    return TABS.find((t) => t.id === id)?.label || id;
  };

  return (
    <div data-cf-ui="true" className="mx-auto max-w-[1440px] space-y-6 pb-8">
      {/* Unified Page Header */}
      <PageHeader
        eyebrow={isRtl ? 'مركز الإنتاجية والتشغيل' : 'Productivity Operations'}
        title={isRtl ? 'مركز الإنتاجية والحملات' : 'Creator Productivity Hub'}
        subtitle={
          isRtl
            ? 'إدارة مهامك اليومية، الروتين الأسبوعي، الحملات، إعادة تدوير المحتوى، ومكتبة الملاحظات.'
            : 'Manage tasks, recurring routines, workflow automations, content repurposing, campaigns, and reusable knowledge connected across your studios.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={
                isRtl
                  ? `${formatNumber(openTasksCount)} مهام مفتوحة`
                  : `${openTasksCount} open task${openTasksCount === 1 ? '' : 's'}`
              }
              tone={openTasksCount > 0 ? 'primary' : 'success'}
            />
            <StatusBadge
              label={
                isRtl
                  ? `${formatNumber(activeWorkflowsCount)} قواعد نشطة`
                  : `${activeWorkflowsCount} active rule${activeWorkflowsCount === 1 ? '' : 's'}`
              }
              tone={activeWorkflowsCount > 0 ? 'info' : 'neutral'}
            />
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('command-center')}
                className="cursor-pointer"
              >
                <StatusBadge
                  label={
                    isRtl
                      ? `${formatNumber(unreadNotifications)} تنبيهات غير مقروءة`
                      : `${unreadNotifications} unread alert${unreadNotifications === 1 ? '' : 's'}`
                  }
                  tone="warning"
                  icon={<Bell className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} />}
                />
              </button>
            )}
          </div>
        }
      />

      {/* A. Productivity Overview — Live Cross-Module Summary Strip */}
      <section aria-label={isRtl ? 'ملخص الإنتاجية' : 'Productivity Overview'}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {overviewItems.map((item) => {
            const Icon = item.icon;
            const isActiveSection = activeTab === item.tab;
            const arLabels: Record<string, string> = {
              tasks: 'مهام مفتوحة',
              recurring: 'مهام متكررة',
              campaigns: 'الحملات',
              automations: 'تشغيل الأتمتة',
              repurposing: 'إعادة التدوير',
              knowledge: 'الملاحظات',
            };
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.tab)}
                className={`${SURFACE_TOKENS.cardInteractive} p-3.5 text-start flex flex-col justify-between gap-1.5 cursor-pointer min-w-0 focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  isActiveSection ? 'border-[var(--cf-primary-border)]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[var(--cf-text-muted)] truncate">
                    {isRtl ? arLabels[item.id] || item.label : item.label}
                  </span>
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isActiveSection
                        ? 'text-[var(--cf-primary)]'
                        : 'text-[var(--cf-text-muted)]'
                    }`}
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </div>
                <div className="flex items-baseline justify-between gap-2 min-w-0">
                  <span className="text-xl font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
                    {formatNumber(item.value)}
                  </span>
                  <span className="text-[11px] text-[var(--cf-text-muted)] truncate">
                    {item.detail}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Consolidated 4-Group Navigation + Contextual Sub-View */}
      <div className="space-y-2.5">
        <div
          role="tablist"
          aria-label={isRtl ? 'مجموعات الإنتاجية' : 'Productivity Hub Groups'}
          className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-1.5"
        >
          {PRODUCTIVITY_GROUPS.map((group) => {
            const active = activeGroup.id === group.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(group.tabs[0])}
                className={`px-3 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold transition-colors text-center cursor-pointer ${
                  active
                    ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-xs'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>

        <Tabs
          ariaLabel={isRtl ? 'أقسام الإنتاجية الفرعية' : 'Productivity Hub Sections'}
          options={tabOptions
            .filter((opt) => activeGroup.tabs.includes(opt.value))
            .map((opt) => ({
              ...opt,
              label: localizedTabLabel(opt.value),
            }))}
          value={activeTab}
          onChange={setActiveTab}
          variant="underline"
        />
      </div>

      {/* Active Tab Panel */}
      <div className="min-w-0">
        {activeTab === 'command-center' && (
          <CommandCenterSection
            tasks={tasks}
            projects={projects}
            reviewItems={reviewItems}
            plannerItems={plannerItems}
            campaigns={campaigns}
            workflowExecutions={workflowExecutions}
            notifications={notifications}
            onQuickAddTask={onQuickAddTask}
            onToggleTaskComplete={onToggleTaskComplete}
            onMarkAllNotificationsRead={onMarkAllNotificationsRead}
            onNavigatePage={onNavigatePage}
            onSelectProductivityTab={setActiveTab}
          />
        )}

        {activeTab === 'tasks' && (
          <TaskManagerSection
            tasks={tasks}
            projects={projects}
            campaigns={campaigns}
            templates={productivityTemplates}
            onUpsertTask={onUpsertTask}
            onDeleteTask={onDeleteTask}
            onBulkUpdateStatus={onBulkUpdateTaskStatus}
            onGenerateRecurringTasks={onGenerateRecurringTasks}
            onApplyTemplate={onApplyProductivityTemplate}
          />
        )}

        {activeTab === 'automations' && (
          <WorkflowAutomationSection
            workflows={workflows}
            executions={workflowExecutions}
            projects={projects}
            onUpsertWorkflow={onUpsertWorkflow}
            onDeleteWorkflow={onDeleteWorkflow}
            onManualRunWorkflow={onManualRunWorkflow}
          />
        )}

        {activeTab === 'repurposing' && (
          <RepurposingStudioSection
            scripts={scripts}
            videoProjects={videoProjects}
            designs={designs}
            mediaAssets={mediaAssets}
            reviewItems={reviewItems}
            projects={projects}
            campaigns={campaigns}
            repurposedItems={repurposedItems}
            settings={settings}
            onUpsertRepurposedItem={onUpsertRepurposedItem}
            onDeleteRepurposedItem={onDeleteRepurposedItem}
          />
        )}

        {activeTab === 'campaigns' && (
          <CampaignManagerSection
            campaigns={campaigns}
            projects={projects}
            tasks={tasks}
            reviewItems={reviewItems}
            plannerItems={plannerItems}
            mediaAssets={mediaAssets}
            designs={designs}
            analyticsSnapshots={analyticsSnapshots}
            onUpsertCampaign={onUpsertCampaign}
            onDeleteCampaign={onDeleteCampaign}
          />
        )}

        {activeTab === 'knowledge' && (
          <KnowledgeHubSection
            notes={knowledgeNotes}
            folders={knowledgeFolders}
            projects={projects}
            onUpsertNote={onUpsertKnowledgeNote}
            onDeleteNote={onDeleteKnowledgeNote}
            onAddFolder={onAddKnowledgeFolder}
            onConvertNote={onConvertKnowledgeNote}
          />
        )}

        {activeTab === 'smart-assistant' && (
          <SmartProductivityAssistantSection
            settings={settings}
            tasks={tasks}
            projects={projects}
            reviewItems={reviewItems}
            campaigns={campaigns}
            scripts={scripts}
            workflows={workflows}
            knowledgeNotes={knowledgeNotes}
            onConfirmSuggestedAction={onConfirmSuggestedAction}
          />
        )}

        {activeTab === 'templates' && (
          <ProductivityTemplatesSection
            templates={productivityTemplates}
            projects={projects}
            campaigns={campaigns}
            onUpsertTemplate={onUpsertProductivityTemplate}
            onDeleteTemplate={onDeleteProductivityTemplate}
            onApplyTemplate={onApplyProductivityTemplate}
            onNavigatePage={onNavigatePage}
          />
        )}

        {activeTab === 'insights' && (
          <ProductivityInsightsSection
            tasks={tasks}
            projects={projects}
            campaigns={campaigns}
            workflows={workflows}
            workflowExecutions={workflowExecutions}
            reviewItems={reviewItems}
            repurposedItems={repurposedItems}
          />
        )}
      </div>
    </div>
  );
};
