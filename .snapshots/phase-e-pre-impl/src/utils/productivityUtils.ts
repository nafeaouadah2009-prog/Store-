import type {
  ContentAnalyticsSnapshot,
  ContentLanguage,
  ContentPlatform,
  CreatorCampaign,
  CreatorCampaignStatus,
  CreatorNotification,
  CreatorTask,
  CreatorTaskCategory,
  CreatorTaskPriority,
  CreatorTaskStatus,
  CrossPlatformTarget,
  DesignProject,
  IdeaItem,
  KnowledgeFolder,
  KnowledgeNote,
  KnowledgeNoteCategory,
  MediaAsset,
  PlannerItem,
  PlatformAdaptationVariant,
  ProductivityInsightsFilter,
  ProductivityInsightsSummary,
  ProductivityTemplate,
  ProductivityTemplateCategory,
  Project,
  ProjectStatus,
  RepurposeSourceType,
  RepurposeTargetFormat,
  RepurposedContentItem,
  ReviewContentItem,
  StudioScript,
  UserSettings,
  VideoProductionProject,
  WorkflowActionType,
  WorkflowAutomation,
  WorkflowCondition,
  WorkflowConditionField,
  WorkflowExecutionRecord,
  WorkflowTriggerType,
} from '../types/creatorflow';
import type { AiProductivityAssistRequest, AiRepurposeResponse } from '../types/ai';

// ---------------------------------------------------------------------------
// Constants & Metadata
// ---------------------------------------------------------------------------

export const TASK_STATUSES: CreatorTaskStatus[] = [
  'Backlog',
  'To Do',
  'In Progress',
  'Review',
  'Completed',
  'Blocked',
];

export const TASK_PRIORITIES: CreatorTaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export const TASK_CATEGORIES: CreatorTaskCategory[] = [
  'Ideation',
  'Planning',
  'Scripting',
  'Filming / Video',
  'Design',
  'Review',
  'Publishing',
  'Repurposing',
  'Campaign',
  'Analytics',
  'Admin / Operations',
];

export const CROSS_PLATFORM_TARGETS: CrossPlatformTarget[] = [
  'Instagram',
  'Facebook',
  'TikTok',
  'YouTube',
  'YouTube Shorts',
  'X',
  'LinkedIn',
  'Pinterest',
  'Threads',
];

export const CAMPAIGN_STATUSES: CreatorCampaignStatus[] = [
  'Planning',
  'Active',
  'Paused',
  'Completed',
  'Archived',
];

export const KNOWLEDGE_NOTE_CATEGORIES: KnowledgeNoteCategory[] = [
  'Notes',
  'Research Findings',
  'Content References',
  'Creative Concepts',
  'Brand Guidelines',
  'Writing Guidelines',
  'Reusable Hooks',
  'CTA Examples',
  'Hashtag Collections',
  'Content Templates',
  'Lessons Learned',
  'Campaign Observations',
];

export const PRODUCTIVITY_TEMPLATE_CATEGORIES: ProductivityTemplateCategory[] = [
  'Video Production Workflow',
  'Short-Form Content Workflow',
  'Social Campaign Checklist',
  'Product Launch Content Plan',
  'Weekly Content Production Template',
  'Repurposing Workflow Template',
  'Podcast Episode Workflow',
  'Newsletter Workflow',
  'Review & Publishing Checklist',
];

export interface WorkflowTriggerMeta {
  id: WorkflowTriggerType;
  label: string;
  description: string;
  requiresServerWorkerForBackground: boolean;
  honestExecutionNote: string;
}

export const WORKFLOW_TRIGGER_META: Record<WorkflowTriggerType, WorkflowTriggerMeta> = {
  project_created: {
    id: 'project_created',
    label: 'Project created',
    description: 'Fires immediately in-app when a new project is created.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app immediately upon project creation.',
  },
  idea_approved: {
    id: 'idea_approved',
    label: 'Idea approved / converted',
    description: 'Fires in-app when an idea is promoted or marked approved.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when an idea is approved or promoted to a project.',
  },
  script_completed: {
    id: 'script_completed',
    label: 'Script completed',
    description: 'Fires in-app when a script status reaches Approved or Ready.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when a script is marked finalized/approved.',
  },
  video_scene_completed: {
    id: 'video_scene_completed',
    label: 'Video scene / project completed',
    description: 'Fires in-app when a video project or scene is marked Ready or Exported.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when Video Studio updates a scene or project to Ready/Exported.',
  },
  design_approved: {
    id: 'design_approved',
    label: 'Design approved / finalized',
    description: 'Fires in-app when a Design Studio asset is marked Finalized or Exported.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when a design status transitions to Finalized/Exported.',
  },
  content_submitted_for_review: {
    id: 'content_submitted_for_review',
    label: 'Content submitted for review',
    description: 'Fires in-app when a Review Center item enters In Review.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when content is submitted to Review Center.',
  },
  content_approved: {
    id: 'content_approved',
    label: 'Content approved',
    description: 'Fires in-app when a Review Center item is approved.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when content is approved in Review Center.',
  },
  content_ready_to_publish: {
    id: 'content_ready_to_publish',
    label: 'Content marked ready to publish',
    description: 'Fires in-app when a Review Center item moves to Ready to Publish.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when content is marked Ready to Publish.',
  },
  content_published: {
    id: 'content_published',
    label: 'Content marked published',
    description: 'Fires in-app when a creator confirms a post as Published.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when manual publication is confirmed.',
  },
  publish_date_approaching: {
    id: 'publish_date_approaching',
    label: 'Scheduled publish date approaching',
    description: 'Evaluated in-app when you open Productivity Hub or trigger a manual check.',
    requiresServerWorkerForBackground: true,
    honestExecutionNote:
      'Evaluated in-app on load or manual run. Unattended closed-browser checks require an external scheduled server worker/cron.',
  },
  task_completed: {
    id: 'task_completed',
    label: 'Task completed',
    description: 'Fires in-app when a creator task is marked Completed.',
    requiresServerWorkerForBackground: false,
    honestExecutionNote: 'Runs in-app when a task transitions to Completed.',
  },
};

export const WORKFLOW_CONDITION_FIELD_LABELS: Record<WorkflowConditionField, string> = {
  content_type: 'Content Type / Format',
  platform: 'Platform',
  project_status: 'Project Status',
  review_status: 'Review Status',
  task_priority: 'Task Priority',
  campaign_id: 'Campaign ID',
  tag: 'Tag',
};

export const WORKFLOW_ACTION_META: Record<
  WorkflowActionType,
  { id: WorkflowActionType; label: string; description: string }
> = {
  create_task: {
    id: 'create_task',
    label: 'Create task',
    description: 'Creates a single follow-up task linked to the triggering project or campaign.',
  },
  create_checklist_tasks: {
    id: 'create_checklist_tasks',
    label: 'Create checklist tasks',
    description: 'Creates a structured task containing an ordered checklist of production steps.',
  },
  update_task_status: {
    id: 'update_task_status',
    label: 'Update open task status',
    description: 'Safely transitions matching open project tasks to a target status without deleting data.',
  },
  add_project_note: {
    id: 'add_project_note',
    label: 'Append project note',
    description: 'Appends a timestamped operational note to the linked project without overwriting existing notes.',
  },
  create_planner_item: {
    id: 'create_planner_item',
    label: 'Add planner entry',
    description: 'Adds a scheduled draft entry to Content Planner linked to the triggering item.',
  },
  change_project_status: {
    id: 'change_project_status',
    label: 'Update project status',
    description: 'Updates the linked project status to reflect the new workflow milestone.',
  },
  send_in_app_notification: {
    id: 'send_in_app_notification',
    label: 'Send in-app notification',
    description: 'Adds an in-app notification banner/entry visible inside Productivity Hub.',
  },
  create_repurposing_task: {
    id: 'create_repurposing_task',
    label: 'Create repurposing task',
    description: 'Queues a Repurposing Studio task for a selected target format.',
  },
  generate_ai_suggestion_prompt: {
    id: 'generate_ai_suggestion_prompt',
    label: 'Queue AI suggestion prompt',
    description: 'Prepares a ready-to-run AI prompt in the notification feed (requires creator confirmation to run).',
  },
};

export const REPURPOSE_FORMAT_META: Record<
  RepurposeTargetFormat,
  { id: RepurposeTargetFormat; label: string; description: string }
> = {
  'short-video-script': {
    id: 'short-video-script',
    label: 'Short Video Script',
    description: '30–60s punchy vertical script with hook, beat transitions, and CTA.',
  },
  'reels-tiktok-hook-list': {
    id: 'reels-tiktok-hook-list',
    label: 'Reels / TikTok Hook List',
    description: 'Scroll-stopping opening lines and visual hook ideas.',
  },
  'instagram-carousel-outline': {
    id: 'instagram-carousel-outline',
    label: 'Instagram Carousel Outline',
    description: 'Slide-by-slide narrative with cover hook and save-worthy finale.',
  },
  'social-media-captions': {
    id: 'social-media-captions',
    label: 'Social Media Captions',
    description: 'Short, medium, and story-style captions ready for editing.',
  },
  'linkedin-post': {
    id: 'linkedin-post',
    label: 'LinkedIn Post',
    description: 'Structured professional insight post with crisp readability.',
  },
  'x-thread': {
    id: 'x-thread',
    label: 'X Thread',
    description: 'Multi-post sequential thread with strong opener and closing summary.',
  },
  'youtube-description': {
    id: 'youtube-description',
    label: 'YouTube Description',
    description: 'Search-friendly summary, chapter cues, key takeaways, and CTA.',
  },
  'newsletter-draft': {
    id: 'newsletter-draft',
    label: 'Newsletter Draft',
    description: 'Subject line options, intro story, core takeaway, and reader CTA.',
  },
  'blog-article-outline': {
    id: 'blog-article-outline',
    label: 'Blog Article Outline',
    description: 'H2/H3 structure, key points, examples, and conclusion prompt.',
  },
  'podcast-talking-points': {
    id: 'podcast-talking-points',
    label: 'Podcast Talking Points',
    description: 'Episode flow, discussion prompts, story beats, and listener wrap-up.',
  },
  'promotional-snippets': {
    id: 'promotional-snippets',
    label: 'Promotional Snippets',
    description: 'Teaser lines, pull quotes, and launch reminders for multi-channel promo.',
  },
};

export const SMART_ASSISTANT_PRESETS: Array<{
  id: NonNullable<AiProductivityAssistRequest['presetIntent']>;
  label: string;
  question: string;
}> = [
  {
    id: 'focus-today',
    label: 'What should I focus on today?',
    question: 'Based on my actual tasks, deadlines, and projects, what should I focus on today?',
  },
  {
    id: 'overdue-tasks',
    label: 'Which tasks are overdue?',
    question: 'Which tasks are overdue or at risk, and how should I sequence them to recover?',
  },
  {
    id: 'stalled-projects',
    label: 'Which projects are stalled?',
    question: 'Which active projects appear stalled or blocked, and what next step will unblock each one?',
  },
  {
    id: 'weekly-schedule',
    label: 'Suggest a weekly content schedule',
    question: 'Suggest a realistic weekly content production schedule grounded in my current projects and tasks.',
  },
  {
    id: 'repurpose-candidates',
    label: 'What content can be repurposed?',
    question: 'Which existing scripts, projects, or published posts are the best candidates to repurpose next?',
  },
  {
    id: 'break-down-project',
    label: 'Break down my active project into tasks',
    question: 'Break down my most urgent active project into concrete, ordered creator tasks with realistic effort notes.',
  },
  {
    id: 'review-readiness',
    label: 'Identify content missing review or publishing prep',
    question: 'Which content items are missing review approvals, publishing prep, or scheduled dates?',
  },
  {
    id: 'campaign-progress',
    label: 'Summarize campaign progress',
    question: 'Summarize the progress and open blockers across my active campaigns.',
  },
  {
    id: 'workflow-suggestions',
    label: 'Recommend workflow automations',
    question: 'Based on my actual workspace activity, what repeatable in-app workflow automations would save me time?',
  },
];

// ---------------------------------------------------------------------------
// Initial Built-In Data (Honest Starter Templates & Folders — Not Fake Metrics)
// ---------------------------------------------------------------------------

export const INITIAL_KNOWLEDGE_FOLDERS: KnowledgeFolder[] = [
  {
    id: 'kf-brand-playbooks',
    name: 'Brand & Voice Playbooks',
    color: 'cyan',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'kf-hooks-ctas',
    name: 'Hooks, CTAs & Hashtags',
    color: 'violet',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: 'kf-research-refs',
    name: 'Research & References',
    color: 'emerald',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
];

export const INITIAL_PRODUCTIVITY_TEMPLATES: ProductivityTemplate[] = [
  {
    id: 'pt-video-production',
    name: 'Long-Form Video Production Pipeline',
    description: 'End-to-end production checklist from script lock through thumbnail, edit, review, and manual publishing.',
    category: 'Video Production Workflow',
    defaultPlatforms: ['YouTube'],
    suggestedWorkflowTrigger: 'project_created',
    isBuiltIn: true,
    tags: ['youtube', 'video', 'production'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 't1', title: 'Lock hook and script outline', category: 'Scripting', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 45, checklist: ['Verify opening 15-second hook', 'Add B-roll cues'] },
      { id: 't2', title: 'Record A-roll and screen capture', category: 'Filming / Video', priority: 'High', dueOffsetDays: 2, estimatedMinutes: 90 },
      { id: 't3', title: 'Design YouTube thumbnail & title options', category: 'Design', priority: 'Medium', dueOffsetDays: 3, estimatedMinutes: 40 },
      { id: 't4', title: 'Complete Review Center checklist & caption prep', category: 'Review', priority: 'High', dueOffsetDays: 4, estimatedMinutes: 25 },
      { id: 't5', title: 'Publish & log confirmed URL in Publish Center', category: 'Publishing', priority: 'Urgent', dueOffsetDays: 5, estimatedMinutes: 15 },
    ],
  },
  {
    id: 'pt-short-form',
    name: 'Short-Form Vertical Sprint (Reels / TikTok / Shorts)',
    description: 'Fast repeatable sprint for vertical 9:16 short-form video creation.',
    category: 'Short-Form Content Workflow',
    defaultPlatforms: ['TikTok', 'Instagram', 'YouTube Shorts'],
    suggestedWorkflowTrigger: 'idea_approved',
    isBuiltIn: true,
    tags: ['shorts', 'reels', 'tiktok'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'sf1', title: 'Draft 3 hook variations and 45s script', category: 'Scripting', priority: 'High', dueOffsetDays: 0, estimatedMinutes: 25 },
      { id: 'sf2', title: 'Film vertical clips and assemble Video Studio scenes', category: 'Filming / Video', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 45 },
      { id: 'sf3', title: 'Create cover frame in Design Studio', category: 'Design', priority: 'Medium', dueOffsetDays: 1, estimatedMinutes: 20 },
      { id: 'sf4', title: 'Adapt captions for TikTok, Reels & Shorts', category: 'Repurposing', priority: 'Medium', dueOffsetDays: 2, estimatedMinutes: 20 },
    ],
  },
  {
    id: 'pt-social-campaign',
    name: 'Multi-Channel Social Campaign Checklist',
    description: 'Structured campaign prep spanning creative brief, assets, cross-platform drafts, and post-launch review.',
    category: 'Social Campaign Checklist',
    defaultPlatforms: ['Instagram', 'LinkedIn', 'X', 'Threads'],
    suggestedWorkflowTrigger: 'project_created',
    isBuiltIn: true,
    tags: ['campaign', 'social', 'multi-platform'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'sc1', title: 'Define campaign brief, audience & key message', category: 'Campaign', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 40 },
      { id: 'sc2', title: 'Produce anchor visual kit & carousel templates', category: 'Design', priority: 'High', dueOffsetDays: 3, estimatedMinutes: 60 },
      { id: 'sc3', title: 'Adapt platform-specific copy variants', category: 'Repurposing', priority: 'Medium', dueOffsetDays: 4, estimatedMinutes: 35 },
      { id: 'sc4', title: 'Submit all campaign posts to Review Center', category: 'Review', priority: 'High', dueOffsetDays: 5, estimatedMinutes: 30 },
      { id: 'sc5', title: 'Record post-launch metrics in Analytics Lab', category: 'Analytics', priority: 'Medium', dueOffsetDays: 10, estimatedMinutes: 20 },
    ],
  },
  {
    id: 'pt-product-launch',
    name: 'Product Launch Content Plan',
    description: 'Coordinated teaser, launch-day hero asset, social proof follow-up, and FAQ content waves.',
    category: 'Product Launch Content Plan',
    defaultPlatforms: ['YouTube', 'Instagram', 'LinkedIn', 'X'],
    suggestedWorkflowTrigger: 'project_created',
    isBuiltIn: true,
    tags: ['launch', 'product', 'campaign'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'pl1', title: 'Draft launch positioning & core value points', category: 'Planning', priority: 'Urgent', dueOffsetDays: 1, estimatedMinutes: 50 },
      { id: 'pl2', title: 'Create teaser clips and countdown graphics', category: 'Design', priority: 'High', dueOffsetDays: 3, estimatedMinutes: 60 },
      { id: 'pl3', title: 'Produce hero walkthrough video & script', category: 'Filming / Video', priority: 'Urgent', dueOffsetDays: 5, estimatedMinutes: 120 },
      { id: 'pl4', title: 'Prepare launch-day newsletter & social thread', category: 'Repurposing', priority: 'High', dueOffsetDays: 6, estimatedMinutes: 45 },
      { id: 'pl5', title: 'Approve all launch assets & publish checklist', category: 'Review', priority: 'Urgent', dueOffsetDays: 7, estimatedMinutes: 30 },
    ],
  },
  {
    id: 'pt-weekly-production',
    name: 'Weekly Content Production Cadence',
    description: 'Balanced weekly creator rhythm covering ideation, batch scripting, filming, review, and analytics check-in.',
    category: 'Weekly Content Production Template',
    defaultPlatforms: ['YouTube', 'Instagram', 'LinkedIn'],
    isBuiltIn: true,
    tags: ['weekly', 'cadence', 'batching'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'wk1', title: 'Review Idea Lab & pick top 3 topics for the week', category: 'Ideation', priority: 'High', dueOffsetDays: 0, estimatedMinutes: 30 },
      { id: 'wk2', title: 'Batch write weekly scripts and outlines', category: 'Scripting', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 90 },
      { id: 'wk3', title: 'Batch film & design visual covers', category: 'Filming / Video', priority: 'High', dueOffsetDays: 2, estimatedMinutes: 120 },
      { id: 'wk4', title: 'Clear Review Center queue & schedule planner slots', category: 'Review', priority: 'Medium', dueOffsetDays: 4, estimatedMinutes: 30 },
      { id: 'wk5', title: 'Update Analytics Lab & log weekly learnings in Knowledge Hub', category: 'Analytics', priority: 'Medium', dueOffsetDays: 6, estimatedMinutes: 25 },
    ],
  },
  {
    id: 'pt-repurposing',
    name: '1-to-Many Repurposing Workflow',
    description: 'Turn one finished pillar piece into short-form hooks, carousel slides, LinkedIn insight, and newsletter draft.',
    category: 'Repurposing Workflow Template',
    defaultPlatforms: ['TikTok', 'Instagram', 'LinkedIn', 'X'],
    suggestedWorkflowTrigger: 'content_published',
    isBuiltIn: true,
    tags: ['repurposing', 'distribution'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'rp1', title: 'Generate 3 short-form hook scripts from pillar piece', category: 'Repurposing', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 25 },
      { id: 'rp2', title: 'Build Instagram carousel outline & visual slides', category: 'Design', priority: 'Medium', dueOffsetDays: 2, estimatedMinutes: 40 },
      { id: 'rp3', title: 'Draft LinkedIn insight post & X thread variant', category: 'Repurposing', priority: 'Medium', dueOffsetDays: 3, estimatedMinutes: 25 },
      { id: 'rp4', title: 'Schedule repurposed follow-ups in Content Planner', category: 'Publishing', priority: 'Medium', dueOffsetDays: 4, estimatedMinutes: 15 },
    ],
  },
  {
    id: 'pt-podcast',
    name: 'Podcast Episode Production Workflow',
    description: 'Structured episode prep from talking points and recording to show notes and audiogram snippets.',
    category: 'Podcast Episode Workflow',
    defaultPlatforms: ['YouTube', 'Instagram', 'X'],
    isBuiltIn: true,
    tags: ['podcast', 'audio'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'pd1', title: 'Outline episode talking points & guest prompts', category: 'Scripting', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 40 },
      { id: 'pd2', title: 'Record & upload master audio to Media Library', category: 'Filming / Video', priority: 'High', dueOffsetDays: 2, estimatedMinutes: 75 },
      { id: 'pd3', title: 'Draft show notes, timestamps & promotional clips', category: 'Repurposing', priority: 'Medium', dueOffsetDays: 3, estimatedMinutes: 35 },
      { id: 'pd4', title: 'Design episode artwork & social quote cards', category: 'Design', priority: 'Medium', dueOffsetDays: 4, estimatedMinutes: 30 },
    ],
  },
  {
    id: 'pt-newsletter',
    name: 'Creator Newsletter Issue Workflow',
    description: 'From curated insight notes to edited draft, subject-line variants, and social teaser.',
    category: 'Newsletter Workflow',
    defaultPlatforms: ['LinkedIn', 'X', 'Threads'],
    isBuiltIn: true,
    tags: ['newsletter', 'writing'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'nl1', title: 'Collect references and insights from Knowledge Hub', category: 'Planning', priority: 'Medium', dueOffsetDays: 0, estimatedMinutes: 25 },
      { id: 'nl2', title: 'Draft issue body and 3 subject-line options', category: 'Scripting', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 50 },
      { id: 'nl3', title: 'Proofread links, CTA & header visual', category: 'Review', priority: 'High', dueOffsetDays: 2, estimatedMinutes: 20 },
      { id: 'nl4', title: 'Create 2 social teaser snippets after send', category: 'Repurposing', priority: 'Low', dueOffsetDays: 3, estimatedMinutes: 15 },
    ],
  },
  {
    id: 'pt-review-publishing',
    name: 'Final Review & Publishing Readiness Checklist',
    description: 'Pre-flight operational tasks ensuring every asset, caption, link, and approval gate is verified.',
    category: 'Review & Publishing Checklist',
    defaultPlatforms: ['YouTube', 'Instagram', 'TikTok', 'LinkedIn'],
    suggestedWorkflowTrigger: 'content_submitted_for_review',
    isBuiltIn: true,
    tags: ['review', 'qa', 'publishing'],
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    tasks: [
      { id: 'rv1', title: 'Audit script accuracy, spelling & brand tone', category: 'Review', priority: 'High', dueOffsetDays: 0, estimatedMinutes: 15 },
      { id: 'rv2', title: 'Verify thumbnail / cover readability on mobile', category: 'Design', priority: 'High', dueOffsetDays: 0, estimatedMinutes: 10 },
      { id: 'rv3', title: 'Confirm hashtags, CTA & platform package copy', category: 'Publishing', priority: 'High', dueOffsetDays: 1, estimatedMinutes: 15 },
      { id: 'rv4', title: 'Log published URL & schedule 7-day analytics check', category: 'Analytics', priority: 'Medium', dueOffsetDays: 2, estimatedMinutes: 10 },
    ],
  },
];

export const STARTER_WORKFLOW_PRESETS: Array<
  Omit<WorkflowAutomation, 'id' | 'executionCount' | 'createdAt' | 'updatedAt'>
> = [
  {
    name: 'Project Created → Starter Production Checklist',
    description: 'When a new project is created, create a structured production checklist task and notify you in-app.',
    trigger: 'project_created',
    conditions: [],
    actions: [
      {
        id: 'act-1',
        type: 'create_checklist_tasks',
        taskTitleTemplate: 'Kickoff checklist: {{title}}',
        taskCategory: 'Planning',
        taskPriority: 'High',
        dueOffsetDays: 2,
        checklistItems: [
          'Confirm target audience and primary hook',
          'Draft or attach Script Studio outline',
          'Prepare Design Studio cover / thumbnail',
          'Submit to Review Center before publishing',
        ],
      },
      {
        id: 'act-2',
        type: 'send_in_app_notification',
        notificationMessage: 'Starter kickoff checklist created for "{{title}}".',
      },
    ],
    enabled: true,
    requiresServerWorkerForBackground: false,
  },
  {
    name: 'Content Published → Queue Repurposing Task',
    description: 'When content is confirmed published, automatically queue a short-form repurposing task.',
    trigger: 'content_published',
    conditions: [],
    actions: [
      {
        id: 'act-rep-1',
        type: 'create_repurposing_task',
        taskTitleTemplate: 'Repurpose "{{title}}" into short-form hooks & carousel',
        taskCategory: 'Repurposing',
        taskPriority: 'Medium',
        dueOffsetDays: 2,
        repurposeTargetFormat: 'reels-tiktok-hook-list',
      },
      {
        id: 'act-rep-2',
        type: 'send_in_app_notification',
        notificationMessage: 'Repurposing follow-up queued for published piece "{{title}}".',
      },
    ],
    enabled: true,
    requiresServerWorkerForBackground: false,
  },
  {
    name: 'Content Approved → Mark Project Ready & Notify',
    description: 'When Review Center approves a piece, append an approval note and update project status to Ready to Publish.',
    trigger: 'content_approved',
    conditions: [],
    actions: [
      {
        id: 'act-app-1',
        type: 'add_project_note',
        noteTemplate: 'Approved in Review Center ({{date}}): ready for publishing package verification.',
      },
      {
        id: 'act-app-2',
        type: 'change_project_status',
        targetProjectStatus: 'Ready to Publish',
      },
      {
        id: 'act-app-3',
        type: 'send_in_app_notification',
        notificationMessage: '"{{title}}" approved — project status updated to Ready to Publish.',
      },
    ],
    enabled: false,
    requiresServerWorkerForBackground: false,
  },
];

// ---------------------------------------------------------------------------
// Date & ID Helpers
// ---------------------------------------------------------------------------

export function getTodayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return getTodayIsoDate();
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addMonthsToIsoDate(isoDate: string, months: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return getTodayIsoDate();
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1 + months, parts[2]));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createProductivityId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

// ---------------------------------------------------------------------------
// 1. Task Engine & Deterministic Recurring Task Generator
// ---------------------------------------------------------------------------

export function createCreatorTask(
  input: Partial<CreatorTask> & { title: string }
): CreatorTask {
  const nowIso = new Date().toISOString();
  const status: CreatorTaskStatus = input.status || 'To Do';
  return {
    id: input.id || createProductivityId('task'),
    title: input.title.trim(),
    description: input.description?.trim() || '',
    status,
    priority: input.priority || 'Medium',
    category: input.category || 'Planning',
    dueDate: input.dueDate || undefined,
    dueTime: input.dueTime || undefined,
    projectId: input.projectId ?? null,
    campaignId: input.campaignId ?? null,
    contentRefId: input.contentRefId ?? null,
    contentRefType: input.contentRefType ?? null,
    tags: Array.isArray(input.tags)
      ? Array.from(new Set(input.tags.map((t) => t.trim()).filter(Boolean)))
      : [],
    checklist: Array.isArray(input.checklist) ? input.checklist : [],
    estimatedMinutes:
      typeof input.estimatedMinutes === 'number' && input.estimatedMinutes > 0
        ? Math.round(input.estimatedMinutes)
        : undefined,
    actualMinutes:
      typeof input.actualMinutes === 'number' && input.actualMinutes >= 0
        ? Math.round(input.actualMinutes)
        : undefined,
    recurrence: input.recurrence,
    recurrenceParentId: input.recurrenceParentId ?? null,
    recurrenceOccurrenceKey: input.recurrenceOccurrenceKey ?? null,
    workflowOriginId: input.workflowOriginId ?? null,
    templateOriginId: input.templateOriginId ?? null,
    completedAt: status === 'Completed' ? input.completedAt || nowIso : undefined,
    createdAt: input.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export type TaskDueBucket = 'overdue' | 'today' | 'upcoming' | 'no-date' | 'completed';

export function classifyTaskBucket(task: CreatorTask, todayIso: string = getTodayIsoDate()): TaskDueBucket {
  if (task.status === 'Completed') return 'completed';
  if (!task.dueDate) return 'no-date';
  if (task.dueDate < todayIso) return 'overdue';
  if (task.dueDate === todayIso) return 'today';
  return 'upcoming';
}

export interface TaskFilterOptions {
  search?: string;
  status?: CreatorTaskStatus | 'All';
  priority?: CreatorTaskPriority | 'All';
  category?: CreatorTaskCategory | 'All';
  projectId?: string | 'All';
  campaignId?: string | 'All';
  bucket?: TaskDueBucket | 'All';
  sortBy?: 'dueDate' | 'priority' | 'updatedAt' | 'title' | 'status';
  sortDir?: 'asc' | 'desc';
}

const PRIORITY_WEIGHT: Record<CreatorTaskPriority, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function filterAndSortTasks(
  tasks: CreatorTask[],
  options: TaskFilterOptions,
  todayIso: string = getTodayIsoDate()
): CreatorTask[] {
  const q = (options.search || '').trim().toLowerCase();
  const filtered = tasks.filter((task) => {
    if (options.status && options.status !== 'All' && task.status !== options.status) return false;
    if (options.priority && options.priority !== 'All' && task.priority !== options.priority) return false;
    if (options.category && options.category !== 'All' && task.category !== options.category) return false;
    if (options.projectId && options.projectId !== 'All' && task.projectId !== options.projectId) return false;
    if (options.campaignId && options.campaignId !== 'All' && task.campaignId !== options.campaignId) return false;
    if (options.bucket && options.bucket !== 'All') {
      if (classifyTaskBucket(task, todayIso) !== options.bucket) return false;
    }
    if (q) {
      const hay = `${task.title} ${task.description} ${task.category} ${task.tags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sortBy = options.sortBy || 'dueDate';
  const dir = options.sortDir === 'desc' ? -1 : 1;

  return [...filtered].sort((a, b) => {
    if (sortBy === 'priority') {
      return (PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]) * dir;
    }
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title) * dir;
    }
    if (sortBy === 'updatedAt') {
      return b.updatedAt.localeCompare(a.updatedAt) * dir;
    }
    if (sortBy === 'status') {
      return (TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status)) * dir;
    }
    // dueDate: dated tasks first
    const da = a.dueDate || '9999-12-31';
    const db = b.dueDate || '9999-12-31';
    if (da !== db) return da.localeCompare(db) * dir;
    return (PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
  });
}

export interface RecurringGenerationResult {
  generatedTasks: CreatorTask[];
  updatedParents: Record<string, string>; // parentId -> lastGeneratedDate
  notice: string;
}

/**
 * Deterministically materializes recurring task occurrences up to horizonDate.
 * Uses `recurrenceOccurrenceKey = "${parentId}::${occurrenceDate}"` so calling this
 * repeatedly never creates duplicate occurrences.
 */
export function generateDeterministicRecurringTasks(
  tasks: CreatorTask[],
  todayIso: string = getTodayIsoDate(),
  horizonDays = 7
): RecurringGenerationResult {
  const existingKeys = new Set<string>();
  for (const t of tasks) {
    if (t.recurrenceOccurrenceKey) existingKeys.add(t.recurrenceOccurrenceKey);
    if (t.recurrence?.enabled && t.dueDate) {
      existingKeys.add(`${t.id}::${t.dueDate}`);
    }
  }

  const horizonDate = addDaysToIsoDate(todayIso, Math.max(0, horizonDays));
  const generatedTasks: CreatorTask[] = [];
  const updatedParents: Record<string, string> = {};

  for (const parent of tasks) {
    const rule = parent.recurrence;
    if (!rule || !rule.enabled) continue;
    if (parent.recurrenceParentId) continue; // Do not recurse on generated children

    const interval = Math.max(1, Math.floor(rule.interval || 1));
    const anchorDate = rule.lastGeneratedDate || parent.dueDate || todayIso;
    let cursor = anchorDate;
    let guard = 0;

    while (guard < 24) {
      guard += 1;
      if (rule.frequency === 'daily') {
        cursor = addDaysToIsoDate(cursor, interval);
      } else if (rule.frequency === 'weekly') {
        cursor = addDaysToIsoDate(cursor, 7 * interval);
      } else if (rule.frequency === 'biweekly') {
        cursor = addDaysToIsoDate(cursor, 14 * interval);
      } else {
        cursor = addMonthsToIsoDate(cursor, interval);
      }

      if (cursor > horizonDate) break;
      if (rule.endDate && cursor > rule.endDate) break;

      const occurrenceKey = `${parent.id}::${cursor}`;
      if (existingKeys.has(occurrenceKey)) {
        updatedParents[parent.id] = cursor;
        continue;
      }

      existingKeys.add(occurrenceKey);
      updatedParents[parent.id] = cursor;

      generatedTasks.push(
        createCreatorTask({
          title: parent.title,
          description: parent.description,
          status: 'To Do',
          priority: parent.priority,
          category: parent.category,
          dueDate: cursor,
          dueTime: parent.dueTime,
          projectId: parent.projectId,
          campaignId: parent.campaignId,
          contentRefId: parent.contentRefId,
          contentRefType: parent.contentRefType,
          tags: [...parent.tags],
          checklist: parent.checklist.map((item) => ({
            ...item,
            id: createProductivityId('chk'),
            completed: false,
          })),
          estimatedMinutes: parent.estimatedMinutes,
          recurrenceParentId: parent.id,
          recurrenceOccurrenceKey: occurrenceKey,
        })
      );
    }
  }

  return {
    generatedTasks,
    updatedParents,
    notice:
      generatedTasks.length > 0
        ? `Generated ${generatedTasks.length} upcoming recurring task occurrence(s) through ${horizonDate}. Recurring checks run in-app when you open or trigger them.`
        : 'All recurring tasks are up to date through the current horizon. Recurring checks run in-app when you open or trigger them.',
  };
}

// ---------------------------------------------------------------------------
// 2. Creator Command Center Overview Aggregator
// ---------------------------------------------------------------------------

export interface CommandCenterActivityItem {
  id: string;
  timestamp: string;
  category: 'task' | 'project' | 'review' | 'workflow' | 'campaign';
  title: string;
  detail: string;
}

export interface CommandCenterOverview {
  todayIso: string;
  todaysPriorities: CreatorTask[];
  overdueTasks: CreatorTask[];
  upcomingDeadlines: CreatorTask[];
  activeProjects: Project[];
  projectsNeedingAttention: Array<{ project: Project; reasons: string[] }>;
  contentAwaitingReview: ReviewContentItem[];
  contentReadyToPublish: ReviewContentItem[];
  upcomingScheduledPosts: Array<{
    id: string;
    title: string;
    platform: string;
    date: string;
    source: 'planner' | 'review';
    status: string;
  }>;
  incompleteProductionTasks: CreatorTask[];
  recentActivity: CommandCenterActivityItem[];
  summary: {
    openTasksCount: number;
    completedTasksToday: number;
    overdueCount: number;
    activeProjectsCount: number;
    activeCampaignsCount: number;
    awaitingReviewCount: number;
    readyToPublishCount: number;
    unreadNotificationsCount: number;
  };
}

export function buildCommandCenterOverview(params: {
  tasks: CreatorTask[];
  projects: Project[];
  reviewItems: ReviewContentItem[];
  plannerItems: PlannerItem[];
  campaigns: CreatorCampaign[];
  workflowExecutions: WorkflowExecutionRecord[];
  notifications: CreatorNotification[];
  todayIso?: string;
}): CommandCenterOverview {
  const todayIso = params.todayIso || getTodayIsoDate();
  const next7Days = addDaysToIsoDate(todayIso, 7);
  const sevenDaysAgo = addDaysToIsoDate(todayIso, -7);

  const openTasks = params.tasks.filter((t) => t.status !== 'Completed');
  const overdueTasks = filterAndSortTasks(
    openTasks.filter((t) => Boolean(t.dueDate && t.dueDate < todayIso)),
    { sortBy: 'dueDate', sortDir: 'asc' },
    todayIso
  );

  const todaysPriorities = filterAndSortTasks(
    openTasks.filter(
      (t) =>
        t.dueDate === todayIso ||
        t.priority === 'Urgent' ||
        (t.priority === 'High' && (!t.dueDate || t.dueDate <= next7Days))
    ),
    { sortBy: 'priority', sortDir: 'asc' },
    todayIso
  ).slice(0, 8);

  const upcomingDeadlines = filterAndSortTasks(
    openTasks.filter((t) => Boolean(t.dueDate && t.dueDate > todayIso && t.dueDate <= next7Days)),
    { sortBy: 'dueDate', sortDir: 'asc' },
    todayIso
  );

  const incompleteProductionTasks = filterAndSortTasks(
    openTasks.filter((t) =>
      ['Scripting', 'Filming / Video', 'Design', 'Review', 'Publishing'].includes(t.category)
    ),
    { sortBy: 'dueDate', sortDir: 'asc' },
    todayIso
  ).slice(0, 8);

  const activeProjects = params.projects.filter((p) => p.status !== 'Published' && !p.isArchived);

  const projectsNeedingAttention: Array<{ project: Project; reasons: string[] }> = [];
  for (const project of activeProjects) {
    const reasons: string[] = [];
    const projOverdue = overdueTasks.filter((t) => t.projectId === project.id);
    if (projOverdue.length > 0) {
      reasons.push(`${projOverdue.length} overdue task${projOverdue.length > 1 ? 's' : ''}`);
    }
    const projChanges = params.reviewItems.filter(
      (r) => r.projectId === project.id && r.status === 'Changes Requested'
    );
    if (projChanges.length > 0) {
      reasons.push('Changes requested in Review Center');
    }
    const updatedDay = project.updatedAt ? project.updatedAt.slice(0, 10) : '';
    if (updatedDay && updatedDay < sevenDaysAgo && project.status === 'In Progress') {
      reasons.push('No update in 7+ days');
    }
    if (reasons.length > 0) {
      projectsNeedingAttention.push({ project, reasons });
    }
  }

  const contentAwaitingReview = params.reviewItems.filter(
    (r) => r.status === 'In Review' || r.status === 'Changes Requested'
  );
  const contentReadyToPublish = params.reviewItems.filter(
    (r) => r.status === 'Ready to Publish' || r.status === 'Approved'
  );

  const upcomingScheduledPosts: CommandCenterOverview['upcomingScheduledPosts'] = [];
  for (const p of params.plannerItems) {
    if (p.plannedDate && p.plannedDate >= todayIso && p.status !== 'Published') {
      upcomingScheduledPosts.push({
        id: `planner-${p.id}`,
        title: p.title,
        platform: p.platform,
        date: p.plannedDate,
        source: 'planner',
        status: p.status,
      });
    }
  }
  for (const r of params.reviewItems) {
    if (r.plannedPublishDate && r.plannedPublishDate >= todayIso && r.status !== 'Published') {
      upcomingScheduledPosts.push({
        id: `review-${r.id}`,
        title: r.title,
        platform: r.targetPlatform,
        date: r.plannedPublishDate,
        source: 'review',
        status: r.status,
      });
    }
  }
  upcomingScheduledPosts.sort((a, b) => a.date.localeCompare(b.date));

  const recentActivity: CommandCenterActivityItem[] = [];
  for (const task of params.tasks.slice(0, 15)) {
    recentActivity.push({
      id: `act-task-${task.id}`,
      timestamp: task.updatedAt,
      category: 'task',
      title: task.title,
      detail: `Task · ${task.status} (${task.priority})`,
    });
  }
  for (const exec of params.workflowExecutions.slice(0, 10)) {
    recentActivity.push({
      id: `act-wf-${exec.id}`,
      timestamp: exec.executedAt,
      category: 'workflow',
      title: exec.workflowName,
      detail: `Automation (${exec.status}): ${exec.summary}`,
    });
  }
  for (const rev of params.reviewItems.slice(0, 10)) {
    recentActivity.push({
      id: `act-rev-${rev.id}`,
      timestamp: rev.updatedAt,
      category: 'review',
      title: rev.title,
      detail: `Review Center · ${rev.status}`,
    });
  }
  for (const proj of params.projects.slice(0, 10)) {
    recentActivity.push({
      id: `act-proj-${proj.id}`,
      timestamp: proj.updatedAt,
      category: 'project',
      title: proj.title,
      detail: `Project · ${proj.status} (${proj.workflowStage})`,
    });
  }
  recentActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  const completedTasksToday = params.tasks.filter(
    (t) => t.status === 'Completed' && t.completedAt && t.completedAt.slice(0, 10) === todayIso
  ).length;

  return {
    todayIso,
    todaysPriorities,
    overdueTasks,
    upcomingDeadlines,
    activeProjects,
    projectsNeedingAttention,
    contentAwaitingReview,
    contentReadyToPublish,
    upcomingScheduledPosts: upcomingScheduledPosts.slice(0, 10),
    incompleteProductionTasks,
    recentActivity: recentActivity.slice(0, 12),
    summary: {
      openTasksCount: openTasks.length,
      completedTasksToday,
      overdueCount: overdueTasks.length,
      activeProjectsCount: activeProjects.length,
      activeCampaignsCount: params.campaigns.filter((c) => c.status === 'Active').length,
      awaitingReviewCount: contentAwaitingReview.length,
      readyToPublishCount: contentReadyToPublish.length,
      unreadNotificationsCount: params.notifications.filter((n) => !n.read).length,
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Workflow Automation Engine (Deterministic, Idempotent, Non-Destructive)
// ---------------------------------------------------------------------------

export interface WorkflowEventPayload {
  trigger: WorkflowTriggerType;
  entityId: string;
  entityTitle: string;
  projectId?: string | null;
  campaignId?: string | null;
  platform?: string;
  contentType?: string;
  projectStatus?: string;
  reviewStatus?: string;
  taskPriority?: string;
  tags?: string[];
  eventStamp?: string;
}

export interface WorkflowExecutionBundle {
  tasksToAdd: CreatorTask[];
  taskStatusUpdates: Array<{ projectId: string; targetStatus: CreatorTaskStatus }>;
  projectNotesToAdd: Array<{ projectId: string; note: string }>;
  plannerItemsToAdd: Array<{
    title: string;
    platform: ContentPlatform;
    scheduledDate: string;
    projectId?: string | null;
    notes: string;
  }>;
  projectStatusChanges: Array<{ projectId: string; status: ProjectStatus }>;
  notificationsToAdd: CreatorNotification[];
  executions: WorkflowExecutionRecord[];
  updatedWorkflows: WorkflowAutomation[];
}

export function evaluateWorkflowConditions(
  conditions: WorkflowCondition[],
  event: WorkflowEventPayload
): boolean {
  if (!conditions || conditions.length === 0) return true;
  for (const cond of conditions) {
    const expected = cond.value.trim().toLowerCase();
    if (!expected) continue;
    let actual = '';
    switch (cond.field) {
      case 'content_type':
        actual = (event.contentType || '').toLowerCase();
        break;
      case 'platform':
        actual = (event.platform || '').toLowerCase();
        break;
      case 'project_status':
        actual = (event.projectStatus || '').toLowerCase();
        break;
      case 'review_status':
        actual = (event.reviewStatus || '').toLowerCase();
        break;
      case 'task_priority':
        actual = (event.taskPriority || '').toLowerCase();
        break;
      case 'campaign_id':
        actual = (event.campaignId || '').toLowerCase();
        break;
      case 'tag':
        actual = (event.tags || []).join(',').toLowerCase();
        break;
    }

    if (cond.operator === 'equals' && actual !== expected) return false;
    if (cond.operator === 'not_equals' && actual === expected) return false;
    if (cond.operator === 'contains' && !actual.includes(expected)) return false;
  }
  return true;
}

export function buildWorkflowIdempotencyKey(
  workflowId: string,
  event: WorkflowEventPayload,
  mode: 'event' | 'manual'
): string {
  if (mode === 'manual') {
    return `${workflowId}::manual::${event.entityId}::${event.eventStamp || Date.now()}`;
  }
  return `${workflowId}::${event.trigger}::${event.entityId}::${event.eventStamp || getTodayIsoDate()}`;
}

function interpolateTemplate(template: string, event: WorkflowEventPayload, todayIso: string): string {
  return template
    .replace(/\{\{title\}\}/gi, event.entityTitle || 'Untitled')
    .replace(/\{\{platform\}\}/gi, event.platform || 'General')
    .replace(/\{\{date\}\}/gi, todayIso);
}

function normalizeToContentPlatform(platform?: string): ContentPlatform {
  if (!platform) return 'YouTube';
  const p = platform.toLowerCase();
  if (p.includes('youtube')) return 'YouTube';
  if (p.includes('tiktok')) return 'TikTok';
  if (p.includes('instagram')) return 'Instagram';
  if (p.includes('linkedin')) return 'LinkedIn';
  if (p === 'x' || p.includes('twitter')) return 'X / Twitter';
  if (p.includes('newsletter')) return 'Newsletter';
  if (p.includes('podcast')) return 'Podcast';
  return 'YouTube';
}

export function executeWorkflowsForEvent(params: {
  workflows: WorkflowAutomation[];
  existingExecutions: WorkflowExecutionRecord[];
  event: WorkflowEventPayload;
  mode: 'event' | 'manual';
  targetWorkflowId?: string;
  todayIso?: string;
}): WorkflowExecutionBundle {
  const todayIso = params.todayIso || getTodayIsoDate();
  const nowIso = new Date().toISOString();
  const existingKeys = new Set(params.existingExecutions.map((e) => e.idempotencyKey));

  const tasksToAdd: CreatorTask[] = [];
  const taskStatusUpdates: WorkflowExecutionBundle['taskStatusUpdates'] = [];
  const projectNotesToAdd: WorkflowExecutionBundle['projectNotesToAdd'] = [];
  const plannerItemsToAdd: WorkflowExecutionBundle['plannerItemsToAdd'] = [];
  const projectStatusChanges: WorkflowExecutionBundle['projectStatusChanges'] = [];
  const notificationsToAdd: CreatorNotification[] = [];
  const executions: WorkflowExecutionRecord[] = [];
  const workflowMap = new Map<string, WorkflowAutomation>(
    params.workflows.map((w) => [w.id, { ...w }])
  );

  const candidates = params.workflows.filter((wf) => {
    if (params.targetWorkflowId) return wf.id === params.targetWorkflowId;
    return wf.enabled && wf.trigger === params.event.trigger;
  });

  for (const wf of candidates) {
    const idempotencyKey = buildWorkflowIdempotencyKey(wf.id, params.event, params.mode);

    if (params.mode === 'event' && existingKeys.has(idempotencyKey)) {
      const skippedExec: WorkflowExecutionRecord = {
        id: createProductivityId('wfexec'),
        workflowId: wf.id,
        workflowName: wf.name,
        trigger: params.event.trigger,
        mode: params.mode,
        idempotencyKey: `${idempotencyKey}::dup-check`,
        status: 'skipped',
        summary: 'Skipped duplicate execution (already ran for this event key).',
        actionsExecuted: 0,
        createdEntityIds: [],
        executedAt: nowIso,
      };
      executions.push(skippedExec);
      continue;
    }

    if (!evaluateWorkflowConditions(wf.conditions, params.event)) {
      if (params.mode === 'manual') {
        const skippedExec: WorkflowExecutionRecord = {
          id: createProductivityId('wfexec'),
          workflowId: wf.id,
          workflowName: wf.name,
          trigger: params.event.trigger,
          mode: params.mode,
          idempotencyKey,
          status: 'skipped',
          summary: 'Conditions did not match the selected target item.',
          actionsExecuted: 0,
          createdEntityIds: [],
          executedAt: nowIso,
        };
        executions.push(skippedExec);
      }
      continue;
    }

    if (!wf.actions || wf.actions.length === 0) {
      const errExec: WorkflowExecutionRecord = {
        id: createProductivityId('wfexec'),
        workflowId: wf.id,
        workflowName: wf.name,
        trigger: params.event.trigger,
        mode: params.mode,
        idempotencyKey,
        status: 'error',
        summary: 'Workflow has no configured actions.',
        actionsExecuted: 0,
        createdEntityIds: [],
        errorDetail: 'Add at least one action to this workflow before running.',
        executedAt: nowIso,
      };
      executions.push(errExec);
      const current = workflowMap.get(wf.id)!;
      workflowMap.set(wf.id, {
        ...current,
        lastRunAt: nowIso,
        lastRunStatus: 'error',
        lastError: errExec.errorDetail,
        updatedAt: nowIso,
      });
      continue;
    }

    const createdEntityIds: string[] = [];
    let actionsExecuted = 0;

    try {
      for (const action of wf.actions) {
        if (action.type === 'create_task') {
          const title = interpolateTemplate(
            action.taskTitleTemplate || 'Follow-up: {{title}}',
            params.event,
            todayIso
          );
          const task = createCreatorTask({
            title,
            description: `Created by workflow "${wf.name}".`,
            status: 'To Do',
            priority: action.taskPriority || 'Medium',
            category: action.taskCategory || 'Planning',
            dueDate: addDaysToIsoDate(todayIso, action.dueOffsetDays ?? 2),
            projectId: params.event.projectId ?? null,
            campaignId: params.event.campaignId ?? null,
            workflowOriginId: wf.id,
          });
          tasksToAdd.push(task);
          createdEntityIds.push(task.id);
          actionsExecuted += 1;
        } else if (action.type === 'create_checklist_tasks') {
          const title = interpolateTemplate(
            action.taskTitleTemplate || 'Checklist: {{title}}',
            params.event,
            todayIso
          );
          const items = (action.checklistItems || []).filter((s) => s.trim().length > 0);
          const task = createCreatorTask({
            title,
            description: `Checklist generated by workflow "${wf.name}".`,
            status: 'To Do',
            priority: action.taskPriority || 'High',
            category: action.taskCategory || 'Planning',
            dueDate: addDaysToIsoDate(todayIso, action.dueOffsetDays ?? 2),
            projectId: params.event.projectId ?? null,
            campaignId: params.event.campaignId ?? null,
            checklist: items.map((label) => ({
              id: createProductivityId('chk'),
              label,
              completed: false,
            })),
            workflowOriginId: wf.id,
          });
          tasksToAdd.push(task);
          createdEntityIds.push(task.id);
          actionsExecuted += 1;
        } else if (action.type === 'update_task_status') {
          if (params.event.projectId && action.targetTaskStatus) {
            taskStatusUpdates.push({
              projectId: params.event.projectId,
              targetStatus: action.targetTaskStatus,
            });
            actionsExecuted += 1;
          }
        } else if (action.type === 'add_project_note') {
          if (params.event.projectId) {
            const note = interpolateTemplate(
              action.noteTemplate || 'Workflow milestone logged on {{date}} for {{title}}.',
              params.event,
              todayIso
            );
            projectNotesToAdd.push({ projectId: params.event.projectId, note });
            actionsExecuted += 1;
          }
        } else if (action.type === 'create_planner_item') {
          plannerItemsToAdd.push({
            title: interpolateTemplate(
              action.taskTitleTemplate || 'Planned follow-up: {{title}}',
              params.event,
              todayIso
            ),
            platform: normalizeToContentPlatform(params.event.platform),
            scheduledDate: addDaysToIsoDate(todayIso, action.dueOffsetDays ?? 3),
            projectId: params.event.projectId ?? null,
            notes: `Added by workflow "${wf.name}" on ${todayIso}.`,
          });
          actionsExecuted += 1;
        } else if (action.type === 'change_project_status') {
          if (params.event.projectId && action.targetProjectStatus) {
            projectStatusChanges.push({
              projectId: params.event.projectId,
              status: action.targetProjectStatus,
            });
            actionsExecuted += 1;
          }
        } else if (action.type === 'send_in_app_notification') {
          const notif: CreatorNotification = {
            id: createProductivityId('notif'),
            title: wf.name,
            message: interpolateTemplate(
              action.notificationMessage || 'Automation triggered for "{{title}}".',
              params.event,
              todayIso
            ),
            category: 'workflow',
            read: false,
            linkPage: 'productivity',
            linkTab: 'automations',
            relatedEntityId: params.event.entityId,
            createdAt: nowIso,
          };
          notificationsToAdd.push(notif);
          createdEntityIds.push(notif.id);
          actionsExecuted += 1;
        } else if (action.type === 'create_repurposing_task') {
          const fmtLabel =
            REPURPOSE_FORMAT_META[action.repurposeTargetFormat || 'reels-tiktok-hook-list'].label;
          const task = createCreatorTask({
            title: interpolateTemplate(
              action.taskTitleTemplate || `Repurpose "{{title}}" → ${fmtLabel}`,
              params.event,
              todayIso
            ),
            description: `Repurposing task queued by workflow "${wf.name}" targeting ${fmtLabel}.`,
            status: 'To Do',
            priority: action.taskPriority || 'Medium',
            category: 'Repurposing',
            dueDate: addDaysToIsoDate(todayIso, action.dueOffsetDays ?? 2),
            projectId: params.event.projectId ?? null,
            campaignId: params.event.campaignId ?? null,
            tags: ['repurpose', action.repurposeTargetFormat || 'reels-tiktok-hook-list'],
            workflowOriginId: wf.id,
          });
          tasksToAdd.push(task);
          createdEntityIds.push(task.id);
          actionsExecuted += 1;
        } else if (action.type === 'generate_ai_suggestion_prompt') {
          const promptText = interpolateTemplate(
            action.aiPromptTemplate || 'Suggest next creative & distribution steps for "{{title}}".',
            params.event,
            todayIso
          );
          const notif: CreatorNotification = {
            id: createProductivityId('notif'),
            title: `AI Prompt Ready · ${wf.name}`,
            message: `Prepared prompt (review & run in Smart Assistant): "${promptText}"`,
            category: 'workflow',
            read: false,
            linkPage: 'productivity',
            linkTab: 'smart-assistant',
            relatedEntityId: params.event.entityId,
            createdAt: nowIso,
          };
          notificationsToAdd.push(notif);
          createdEntityIds.push(notif.id);
          actionsExecuted += 1;
        }
      }

      existingKeys.add(idempotencyKey);
      const exec: WorkflowExecutionRecord = {
        id: createProductivityId('wfexec'),
        workflowId: wf.id,
        workflowName: wf.name,
        trigger: params.event.trigger,
        mode: params.mode,
        idempotencyKey,
        status: 'success',
        summary: `Executed ${actionsExecuted} action(s) for "${params.event.entityTitle}".`,
        actionsExecuted,
        createdEntityIds,
        executedAt: nowIso,
      };
      executions.push(exec);

      const current = workflowMap.get(wf.id)!;
      workflowMap.set(wf.id, {
        ...current,
        executionCount: (current.executionCount || 0) + 1,
        lastRunAt: nowIso,
        lastRunStatus: 'success',
        lastError: undefined,
        updatedAt: nowIso,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected workflow execution error';
      const errExec: WorkflowExecutionRecord = {
        id: createProductivityId('wfexec'),
        workflowId: wf.id,
        workflowName: wf.name,
        trigger: params.event.trigger,
        mode: params.mode,
        idempotencyKey,
        status: 'error',
        summary: `Failed while executing "${wf.name}".`,
        actionsExecuted,
        createdEntityIds,
        errorDetail: msg,
        executedAt: nowIso,
      };
      executions.push(errExec);
      const current = workflowMap.get(wf.id)!;
      workflowMap.set(wf.id, {
        ...current,
        lastRunAt: nowIso,
        lastRunStatus: 'error',
        lastError: msg,
        updatedAt: nowIso,
      });
    }
  }

  return {
    tasksToAdd,
    taskStatusUpdates,
    projectNotesToAdd,
    plannerItemsToAdd,
    projectStatusChanges,
    notificationsToAdd,
    executions,
    updatedWorkflows: Array.from(workflowMap.values()),
  };
}

// ---------------------------------------------------------------------------
// 4. Content Repurposing & Cross-Platform Adaptation Utilities
// ---------------------------------------------------------------------------

export interface RepurposeSourceOption {
  sourceType: RepurposeSourceType;
  sourceId: string;
  title: string;
  projectId?: string | null;
  platform?: string;
  language: ContentLanguage;
  bodyText: string;
  provenanceLabel: string;
}

export function extractRepurposeSources(params: {
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  designs: DesignProject[];
  assets: MediaAsset[];
  reviewItems: ReviewContentItem[];
  projects: Project[];
}): RepurposeSourceOption[] {
  const sources: RepurposeSourceOption[] = [];

  for (const s of params.scripts) {
    const sectionsText = (s.sections || [])
      .map((sec) => `${sec.title ? `${sec.title}: ` : ''}${sec.content || sec.dialogue || ''}`)
      .filter(Boolean)
      .join('\n\n');
    const text = [
      s.description || '',
      sectionsText,
      s.cta ? `CTA: ${s.cta}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    if (text.trim()) {
      sources.push({
        sourceType: 'script',
        sourceId: s.id,
        title: s.title,
        projectId: s.projectId,
        platform: s.platform,
        language: s.language || 'English',
        bodyText: text,
        provenanceLabel: `Script Studio (${s.status})`,
      });
    }
  }

  for (const v of params.videoProjects) {
    const scenesSummary = v.scenes
      .map((sc, idx) => `Scene ${idx + 1} (${sc.title}): ${sc.narration || sc.notes || sc.captionText || ''}`)
      .filter(Boolean)
      .join('\n');
    sources.push({
      sourceType: 'video',
      sourceId: v.id,
      title: v.title,
      projectId: v.projectId,
      platform: v.platform,
      language: v.language || 'English',
      bodyText: scenesSummary || v.description || v.title,
      provenanceLabel: `Video Studio (${v.status})`,
    });
  }

  for (const d of params.designs) {
    const textLayers = d.elements
      .filter((el) => el.type === 'text' && el.text)
      .map((el) => el.text)
      .join(' | ');
    sources.push({
      sourceType: 'design',
      sourceId: d.id,
      title: d.title,
      projectId: d.projectId,
      platform: d.platform,
      language: d.language || 'English',
      bodyText: [d.description, textLayers ? `Canvas Copy: ${textLayers}` : ''].filter(Boolean).join('\n') || d.title,
      provenanceLabel: `Design Studio (${d.status})`,
    });
  }

  for (const r of params.reviewItems) {
    const activePkg = r.packages?.[r.activePackagePlatform] || r.packages?.[r.targetPlatform];
    const body = [
      activePkg?.title ? `Title: ${activePkg.title}` : '',
      activePkg?.caption || '',
      activePkg?.cta ? `CTA: ${activePkg.cta}` : '',
      r.reviewNotes ? `Notes: ${r.reviewNotes}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    sources.push({
      sourceType: 'published-content',
      sourceId: r.id,
      title: r.title,
      projectId: r.projectId,
      platform: r.targetPlatform,
      language: r.language || 'English',
      bodyText: body || r.title,
      provenanceLabel: r.status === 'Published' ? 'Published Content (Verified)' : `Review Center (${r.status})`,
    });
  }

  for (const a of params.assets.filter((item) => !item.deletedAt && !item.isArchived).slice(0, 40)) {
    const body = [a.name, a.description, a.notes, a.textExcerpt, a.tags?.length ? `Tags: ${a.tags.join(', ')}` : '']
      .filter(Boolean)
      .join('\n');
    sources.push({
      sourceType: 'media',
      sourceId: a.id,
      title: a.name,
      projectId: a.assignedProjectId || null,
      language: 'English',
      bodyText: body,
      provenanceLabel: `Media Library (${a.category})`,
    });
  }

  for (const p of params.projects) {
    const body = [
      p.description || '',
      p.objective ? `Objective: ${p.objective}` : '',
      p.targetAudience ? `Audience: ${p.targetAudience}` : '',
      p.script?.hook ? `Hook: ${p.script.hook}` : '',
      p.script?.mainBody ? `Main Body: ${p.script.mainBody}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    sources.push({
      sourceType: 'project',
      sourceId: p.id,
      title: p.title,
      projectId: p.id,
      platform: p.primaryPlatform,
      language: p.language || 'English',
      bodyText: body || p.title,
      provenanceLabel: `Project (${p.status})`,
    });
  }

  return sources;
}

/**
 * Honest, editable creator-facing drafting heuristics.
 * Explicitly avoids fabricating official platform API limits or policies.
 */
export function validatePlatformAdaptationVariant(
  variant: Pick<PlatformAdaptationVariant, 'platform' | 'headline' | 'body' | 'cta' | 'hashtags'>
): string[] {
  const warnings: string[] = [];
  const bodyLen = variant.body.trim().length;

  if (bodyLen === 0) {
    warnings.push('Body text is empty — add copy before marking ready.');
  }
  if ((variant.platform === 'X' || variant.platform === 'Threads') && bodyLen > 500) {
    warnings.push(
      'Guideline note: Copy is over 500 characters; consider splitting into a concise thread or trimming for faster scanning.'
    );
  }
  if (variant.platform === 'YouTube Shorts' && bodyLen > 1200) {
    warnings.push('Guideline note: Keep Shorts descriptions crisp so key takeaways stay visible above the fold.');
  }
  if (!variant.cta.trim()) {
    warnings.push('Optional check: No CTA included yet.');
  }
  if (variant.hashtags.length > 15) {
    warnings.push('Guideline note: Over 15 hashtags can look cluttered — consider keeping only the highest-signal tags.');
  }
  return warnings;
}

export function createRepurposedItemFromAi(params: {
  source: RepurposeSourceOption;
  targetFormat: RepurposeTargetFormat;
  tone: string;
  ai: AiRepurposeResponse;
  campaignId?: string | null;
}): RepurposedContentItem {
  const nowIso = new Date().toISOString();
  return {
    id: createProductivityId('rep'),
    title: params.ai.title || `${params.source.title} — ${REPURPOSE_FORMAT_META[params.targetFormat].label}`,
    sourceType: params.source.sourceType,
    sourceId: params.source.sourceId,
    sourceTitle: params.source.title,
    sourceProjectId: params.source.projectId ?? null,
    campaignId: params.campaignId ?? null,
    targetFormat: params.targetFormat,
    language: params.source.language,
    tone: params.tone,
    content: params.ai.repurposedContent,
    hookSuggestions: params.ai.hookSuggestions || [],
    ctaSuggestions: params.ai.ctaSuggestions || [],
    hashtags: params.ai.hashtags || [],
    provenance: 'ai-draft',
    aiModel: params.ai.model,
    versions: [
      {
        id: createProductivityId('repv'),
        label: 'Initial AI Draft',
        content: params.ai.repurposedContent,
        createdAt: nowIso,
        origin: 'ai-generated',
      },
    ],
    platformVariants: {},
    notes: (params.ai.adaptationNotes || []).join('\n'),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function exportRepurposedContentMarkdown(item: RepurposedContentItem): string {
  const lines: string[] = [
    `# ${item.title}`,
    '',
    `- **Source**: ${item.sourceTitle} (${item.sourceType})`,
    `- **Target Format**: ${REPURPOSE_FORMAT_META[item.targetFormat]?.label || item.targetFormat}`,
    `- **Status / Provenance**: ${item.provenance === 'ai-draft' ? 'AI-Generated Draft (Unverified)' : item.provenance === 'user-edited' ? 'Creator Edited' : 'Verified Ready'}`,
    `- **Language**: ${item.language}`,
    `- **Updated**: ${item.updatedAt}`,
    '',
    '## Draft Content',
    '',
    item.content,
    '',
  ];

  if (item.hookSuggestions.length > 0) {
    lines.push('## Hook Ideas', ...item.hookSuggestions.map((h) => `- ${h}`), '');
  }
  if (item.ctaSuggestions.length > 0) {
    lines.push('## CTA Options', ...item.ctaSuggestions.map((c) => `- ${c}`), '');
  }
  if (item.hashtags.length > 0) {
    lines.push('## Hashtags', item.hashtags.join(' '), '');
  }

  const variants = Object.values(item.platformVariants || {}).filter(Boolean) as PlatformAdaptationVariant[];
  if (variants.length > 0) {
    lines.push('## Platform-Specific Adaptations', '');
    for (const v of variants) {
      lines.push(
        `### ${v.platform}`,
        v.headline ? `**Headline**: ${v.headline}` : '',
        v.hook ? `**Hook**: ${v.hook}` : '',
        '',
        v.body,
        '',
        v.cta ? `**CTA**: ${v.cta}` : '',
        v.hashtags.length > 0 ? `**Hashtags**: ${v.hashtags.join(' ')}` : '',
        v.mediaRecommendation ? `**Media Note**: ${v.mediaRecommendation}` : '',
        ''
      );
    }
  }

  return lines.filter((l) => l !== undefined).join('\n');
}

export function exportRepurposedContentJson(item: RepurposedContentItem): string {
  return JSON.stringify(item, null, 2);
}

// ---------------------------------------------------------------------------
// 5. Campaign Manager Utilities (Real Analytics Aggregation, Zero Fake ROI)
// ---------------------------------------------------------------------------

export interface CampaignProgressSummary {
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  overdueTasks: number;
  linkedProjectsCount: number;
  linkedReviewCount: number;
  publishedCount: number;
  linkedAssetsCount: number;
  progressPct: number | null;
}

export function computeCampaignProgress(params: {
  campaign: CreatorCampaign;
  tasks: CreatorTask[];
  reviewItems: ReviewContentItem[];
  todayIso?: string;
}): CampaignProgressSummary {
  const todayIso = params.todayIso || getTodayIsoDate();
  const projectSet = new Set(params.campaign.projectIds);
  const reviewSet = new Set(params.campaign.reviewItemIds);

  const campaignTasks = params.tasks.filter(
    (t) => t.campaignId === params.campaign.id || (t.projectId && projectSet.has(t.projectId))
  );
  const completedTasks = campaignTasks.filter((t) => t.status === 'Completed').length;
  const openTasks = campaignTasks.length - completedTasks;
  const overdueTasks = campaignTasks.filter(
    (t) => t.status !== 'Completed' && Boolean(t.dueDate && t.dueDate < todayIso)
  ).length;

  const linkedReviews = params.reviewItems.filter(
    (r) => reviewSet.has(r.id) || projectSet.has(r.projectId)
  );
  const publishedCount = linkedReviews.filter((r) => r.status === 'Published').length;

  const progressPct =
    campaignTasks.length > 0 ? Math.round((completedTasks / campaignTasks.length) * 100) : null;

  return {
    totalTasks: campaignTasks.length,
    completedTasks,
    openTasks,
    overdueTasks,
    linkedProjectsCount: params.campaign.projectIds.length,
    linkedReviewCount: linkedReviews.length,
    publishedCount,
    linkedAssetsCount: params.campaign.mediaAssetIds.length + params.campaign.designIds.length,
    progressPct,
  };
}

export interface CampaignAnalyticsAggregation {
  matchedSnapshotsCount: number;
  totalViews: number | null;
  totalReach: number | null;
  totalImpressions: number | null;
  totalEngagement: number | null;
  roiAvailable: boolean;
  roiPct: number | null;
  roiNote: string;
  sourcesUsed: string[];
}

/**
 * Aggregates ONLY real Analytics Lab snapshots linked to the campaign.
 * Strictly refuses to fabricate ROI unless both user-entered actualSpend > 0
 * AND user-entered verifiedRevenue are provided.
 */
export function computeCampaignAnalyticsSummary(
  campaign: CreatorCampaign,
  snapshots: ContentAnalyticsSnapshot[]
): CampaignAnalyticsAggregation {
  const projectSet = new Set(campaign.projectIds);
  const reviewSet = new Set(campaign.reviewItemIds);

  const matched = snapshots.filter(
    (s) =>
      s.campaignId === campaign.id ||
      (s.projectId && projectSet.has(s.projectId)) ||
      (s.reviewItemId && reviewSet.has(s.reviewItemId))
  );

  let viewsSum = 0;
  let hasViews = false;
  let reachSum = 0;
  let hasReach = false;
  let impSum = 0;
  let hasImp = false;
  let engSum = 0;
  let hasEng = false;
  const sources = new Set<string>();

  for (const snap of matched) {
    sources.add(snap.source);
    if (typeof snap.metrics.views === 'number') {
      viewsSum += snap.metrics.views;
      hasViews = true;
    }
    if (typeof snap.metrics.reach === 'number') {
      reachSum += snap.metrics.reach;
      hasReach = true;
    }
    if (typeof snap.metrics.impressions === 'number') {
      impSum += snap.metrics.impressions;
      hasImp = true;
    }
    const engParts = [snap.metrics.likes, snap.metrics.comments, snap.metrics.shares, snap.metrics.saves].filter(
      (n): n is number => typeof n === 'number'
    );
    if (engParts.length > 0) {
      engSum += engParts.reduce((acc, v) => acc + v, 0);
      hasEng = true;
    }
  }

  const hasCost = typeof campaign.actualSpend === 'number' && campaign.actualSpend > 0;
  const hasRev = typeof campaign.verifiedRevenue === 'number' && campaign.verifiedRevenue >= 0;
  let roiAvailable = false;
  let roiPct: number | null = null;
  let roiNote = 'ROI unavailable: enter both actual campaign spend and verified revenue to calculate ROI.';

  if (hasCost && hasRev) {
    roiAvailable = true;
    roiPct = Math.round(((campaign.verifiedRevenue! - campaign.actualSpend!) / campaign.actualSpend!) * 1000) / 10;
    roiNote = `Calculated from user-entered actual spend (${campaign.actualSpend} ${campaign.budgetCurrency || 'USD'}) and verified revenue (${campaign.verifiedRevenue} ${campaign.budgetCurrency || 'USD'}).`;
  }

  return {
    matchedSnapshotsCount: matched.length,
    totalViews: hasViews ? viewsSum : null,
    totalReach: hasReach ? reachSum : null,
    totalImpressions: hasImp ? impSum : null,
    totalEngagement: hasEng ? engSum : null,
    roiAvailable,
    roiPct,
    roiNote,
    sourcesUsed: Array.from(sources),
  };
}

export function duplicateCampaignSafely(campaign: CreatorCampaign): CreatorCampaign {
  const nowIso = new Date().toISOString();
  return {
    ...campaign,
    id: createProductivityId('camp'),
    name: `${campaign.name} (Copy)`,
    status: 'Planning',
    actualSpend: undefined,
    verifiedRevenue: undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

// ---------------------------------------------------------------------------
// 6. Creator Knowledge Hub Converters
// ---------------------------------------------------------------------------

export function convertNoteToIdea(note: KnowledgeNote): IdeaItem {
  const nowIso = new Date().toISOString();
  return {
    id: createProductivityId('idea'),
    title: note.title,
    topic: note.category,
    targetAudience: 'Core Creator Audience',
    goal: `Turn "${note.title}" into publishable content`,
    platform: 'YouTube',
    language: 'English',
    contentFormat: 'Long-form Video',
    hook: note.content.slice(0, 220) || `Derived from Knowledge Hub (${note.category})`,
    suggestedOutline: note.content
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 5),
    isSaved: true,
    isSampleData: false,
    description: note.content,
    contentAngle: `Knowledge Hub (${note.category})`,
    tags: Array.from(new Set([...note.tags, 'knowledge-hub'])),
    status: 'draft',
    notes: `${note.content}\n\n[Linked Knowledge Note: ${note.title}]`,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function convertNoteToProject(
  note: KnowledgeNote,
  todayIso: string = getTodayIsoDate()
): Project {
  const targetDate = addDaysToIsoDate(todayIso, 7);
  return {
    id: createProductivityId('proj'),
    title: note.title,
    description: note.content || `Created from Knowledge Hub (${note.category})`,
    projectType: 'Long-form',
    targetAudience: 'Core Creator Audience',
    objective: `Develop content based on "${note.title}"`,
    primaryPlatform: 'YouTube',
    contentFormat: 'Long-form Video',
    language: 'English',
    tone: 'Clear & Authoritative',
    targetDuration: '8 min',
    aspectRatio: '16:9',
    status: 'Draft',
    workflowStage: 'Planning',
    targetDate,
    createdAt: todayIso,
    updatedAt: todayIso,
    draftCount: 1,
    completionPercent: 10,
    thumbnailGradient: 'from-cyan-500/25 via-indigo-500/20 to-slate-900',
    script: {
      hook: note.category === 'Reusable Hooks' ? note.content.slice(0, 200) : '',
      intro: '',
      mainBody: note.content,
      outro: note.category === 'CTA Examples' ? note.content.slice(0, 160) : '',
      versions: [],
    },
    scenes: [],
    captionStyle: {
      fontSize: 'md',
      position: 'bottom',
      highContrastBg: true,
    },
    design: {
      templateId: 'editorial-clean',
      headline: note.title,
      subheadline: note.category,
      ctaLabel: 'Watch Now',
      aspectRatio: '16:9',
      bgGradient: 'midnight',
      accentColor: '#22D3EE',
      textAlign: 'left',
      fontStyle: 'sans',
      paddingScale: 'balanced',
    },
    publish: {
      caption: note.content.slice(0, 260),
      hashtags: note.tags.map((t) => (t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`)),
      scheduledDate: targetDate,
      scheduledTime: '14:00',
      isConfirmedDate: false,
      publicationStatus: 'Draft',
      checklist: {
        hookVerified: false,
        captionsReviewed: false,
        aspectRatioChecked: false,
        thumbnailSelected: false,
        metadataComplete: false,
      },
    },
    tags: Array.from(new Set([...note.tags, 'from-knowledge-hub'])),
    isSampleData: false,
  };
}

export function convertNoteToTask(note: KnowledgeNote): CreatorTask {
  return createCreatorTask({
    title: `Action from note: ${note.title}`,
    description: note.content.slice(0, 400),
    status: 'To Do',
    priority: 'Medium',
    category: 'Planning',
    projectId: note.linkedProjectIds[0] ?? null,
    campaignId: note.linkedCampaignIds[0] ?? null,
    tags: Array.from(new Set([...note.tags, 'knowledge-hub'])),
  });
}

export function convertNoteToPlannerItem(
  note: KnowledgeNote,
  todayIso: string = getTodayIsoDate()
): PlannerItem {
  const nowIso = new Date().toISOString();
  const plannedDate = addDaysToIsoDate(todayIso, 3);
  return {
    id: createProductivityId('plan'),
    projectId: note.linkedProjectIds[0] || undefined,
    title: note.title,
    objective: `Content planned from Knowledge Hub (${note.category})`,
    platform: 'YouTube',
    contentFormat: 'Long-form Video',
    status: 'Draft',
    plannedDate,
    plannedTime: '14:00',
    isConfirmedDate: false,
    weekLabel: 'Upcoming',
    notes: `${note.content.slice(0, 300)}\n[From Knowledge Hub: ${note.category}]`,
    isSampleData: false,
    tags: [...note.tags],
    priority: 'medium',
    checklist: [],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function convertNoteToScriptBrief(note: KnowledgeNote): StudioScript {
  const nowIso = new Date().toISOString();
  return {
    id: createProductivityId('script'),
    title: `${note.title} — Script Brief`,
    description: `Created from Knowledge Hub (${note.category}, ${note.verificationStatus}).`,
    scriptType: 'YouTube Video',
    platform: 'YouTube',
    targetAudience: 'Core Creator Audience',
    language: 'English',
    tone: 'Clear & Insightful',
    objective: `Expand Knowledge Hub note "${note.title}" into a production script.`,
    status: 'draft',
    estimatedDurationSec: 180,
    sections: [
      {
        id: createProductivityId('sec'),
        type: 'hook',
        title: 'Opening Hook',
        order: 0,
        content: note.category === 'Reusable Hooks' ? note.content.slice(0, 240) : `Hook angle for: ${note.title}`,
      },
      {
        id: createProductivityId('sec'),
        type: 'main-content',
        title: 'Core Brief & Talking Points',
        order: 1,
        content: note.content,
      },
    ],
    scenes: [],
    cta: note.category === 'CTA Examples' ? note.content.slice(0, 160) : '',
    productionNotes: `Source Knowledge Note (${note.verificationStatus}): ${note.title}${
      note.sourceUrl ? ` — ${note.sourceUrl}` : ''
    }`,
    tags: Array.from(new Set([...note.tags, 'knowledge-hub'])),
    projectId: note.linkedProjectIds[0] ?? null,
    mediaAssetIds: [],
    versions: [],
    createdAt: nowIso,
    updatedAt: nowIso,
    isSampleData: false,
  };
}

// ---------------------------------------------------------------------------
// 7. Productivity Insights Engine (Real Tracked Data Only)
// ---------------------------------------------------------------------------

export function computeProductivityInsights(params: {
  tasks: CreatorTask[];
  projects: Project[];
  campaigns: CreatorCampaign[];
  workflows: WorkflowAutomation[];
  workflowExecutions: WorkflowExecutionRecord[];
  reviewItems: ReviewContentItem[];
  repurposedItems: RepurposedContentItem[];
  filter?: ProductivityInsightsFilter;
  todayIso?: string;
}): ProductivityInsightsSummary {
  const todayIso = params.todayIso || getTodayIsoDate();
  const filter = params.filter || {};

  const matchesDate = (iso?: string): boolean => {
    if (!filter.dateFrom && !filter.dateTo) return true;
    if (!iso) return false;
    const day = iso.slice(0, 10);
    if (filter.dateFrom && day < filter.dateFrom) return false;
    if (filter.dateTo && day > filter.dateTo) return false;
    return true;
  };

  const filteredTasks = params.tasks.filter((t) => {
    if (filter.projectId && filter.projectId !== 'all' && t.projectId !== filter.projectId) return false;
    return matchesDate(t.updatedAt || t.createdAt);
  });

  const filteredProjects = params.projects.filter((p) => {
    if (filter.projectId && filter.projectId !== 'all' && p.id !== filter.projectId) return false;
    return matchesDate(p.updatedAt || p.createdAt);
  });

  const completedTasks = filteredTasks.filter((t) => t.status === 'Completed');
  const remainingTasks = filteredTasks.filter((t) => t.status !== 'Completed');
  const overdueTasks = remainingTasks.filter((t) => Boolean(t.dueDate && t.dueDate < todayIso));

  const completionRatePct =
    filteredTasks.length > 0 ? Math.round((completedTasks.length / filteredTasks.length) * 100) : null;

  // Average completion time ONLY from tasks with real tracked actualMinutes > 0
  const trackedCompleted = completedTasks.filter(
    (t) => typeof t.actualMinutes === 'number' && t.actualMinutes > 0
  );
  const avgCompletionMinutesTracked =
    trackedCompleted.length > 0
      ? Math.round(
          trackedCompleted.reduce((acc, t) => acc + (t.actualMinutes || 0), 0) / trackedCompleted.length
        )
      : null;

  const estimatedTotalMinutes = filteredTasks.reduce(
    (acc, t) => acc + (typeof t.estimatedMinutes === 'number' ? t.estimatedMinutes : 0),
    0
  );
  const actualTotalMinutes = filteredTasks.reduce(
    (acc, t) => acc + (typeof t.actualMinutes === 'number' ? t.actualMinutes : 0),
    0
  );

  const filteredReviews = params.reviewItems.filter((r) => {
    if (filter.projectId && filter.projectId !== 'all' && r.projectId !== filter.projectId) return false;
    return matchesDate(r.updatedAt || r.createdAt);
  });
  const filteredRepurposed = params.repurposedItems.filter((r) => {
    if (filter.projectId && filter.projectId !== 'all' && r.sourceProjectId !== filter.projectId) return false;
    return matchesDate(r.updatedAt || r.createdAt);
  });

  const productionActivityCount =
    completedTasks.length + filteredReviews.length + filteredRepurposed.length;

  const campaignProgressList = params.campaigns.map((c) => {
    const prog = computeCampaignProgress({
      campaign: c,
      tasks: params.tasks,
      reviewItems: params.reviewItems,
      todayIso,
    });
    return {
      campaignId: c.id,
      campaignName: c.name,
      status: c.status,
      totalTasks: prog.totalTasks,
      completedTasks: prog.completedTasks,
      progressPct: prog.progressPct,
    };
  });

  const filteredExecs = params.workflowExecutions.filter((e) => matchesDate(e.executedAt));
  const workflowExecutionStats = {
    totalRuns: filteredExecs.length,
    successRuns: filteredExecs.filter((e) => e.status === 'success').length,
    skippedRuns: filteredExecs.filter((e) => e.status === 'skipped').length,
    errorRuns: filteredExecs.filter((e) => e.status === 'error').length,
    enabledWorkflows: params.workflows.filter((w) => w.enabled).length,
  };

  const categoryMap = new Map<CreatorTaskCategory, { openCount: number; completedCount: number }>();
  for (const t of filteredTasks) {
    const cur = categoryMap.get(t.category) || { openCount: 0, completedCount: 0 };
    if (t.status === 'Completed') cur.completedCount += 1;
    else cur.openCount += 1;
    categoryMap.set(t.category, cur);
  }
  const workloadByCategory = Array.from(categoryMap.entries())
    .map(([category, counts]) => ({ category, ...counts }))
    .sort((a, b) => b.openCount + b.completedCount - (a.openCount + a.completedCount));

  const workloadByPriority = TASK_PRIORITIES.map((priority) => ({
    priority,
    openCount: remainingTasks.filter((t) => t.priority === priority).length,
  }));

  const projectTitleMap = new Map(params.projects.map((p) => [p.id, p.title]));
  const projectWorkMap = new Map<string, { openCount: number; completedCount: number }>();
  for (const t of filteredTasks) {
    const key = t.projectId || '__unassigned__';
    const cur = projectWorkMap.get(key) || { openCount: 0, completedCount: 0 };
    if (t.status === 'Completed') cur.completedCount += 1;
    else cur.openCount += 1;
    projectWorkMap.set(key, cur);
  }
  const workloadByProject = Array.from(projectWorkMap.entries())
    .map(([projectId, counts]) => ({
      projectId,
      projectTitle:
        projectId === '__unassigned__'
          ? 'Unassigned / General'
          : projectTitleMap.get(projectId) || 'Linked Project',
      ...counts,
    }))
    .sort((a, b) => b.openCount - a.openCount);

  const dataBasisNotes: string[] = [
    `Tracked tasks: ${filteredTasks.length} (${completedTasks.length} completed, ${remainingTasks.length} open).`,
    trackedCompleted.length > 0
      ? `Average task completion time is calculated from ${trackedCompleted.length} completed task(s) with logged actual duration.`
      : 'Average task completion time is not shown because no completed tasks have logged actual duration yet.',
    estimatedTotalMinutes > 0
      ? `Estimated effort (${estimatedTotalMinutes} min) is user-entered and tracked separately from actual logged duration (${actualTotalMinutes} min).`
      : 'No task effort estimates have been entered yet.',
  ];

  return {
    totalTasks: filteredTasks.length,
    completedTasks: completedTasks.length,
    remainingTasks: remainingTasks.length,
    overdueTasks: overdueTasks.length,
    completionRatePct,
    projectsCompleted: filteredProjects.filter((p) => p.status === 'Published').length,
    projectsInProgress: filteredProjects.filter(
      (p) => p.status === 'In Progress' || p.status === 'Ready to Publish'
    ).length,
    projectsDraft: filteredProjects.filter((p) => p.status === 'Draft').length,
    productionActivityCount,
    avgCompletionMinutesTracked,
    trackedCompletedTaskCount: trackedCompleted.length,
    estimatedTotalMinutes,
    actualTotalMinutes,
    campaignProgressList,
    workflowExecutionStats,
    workloadByCategory,
    workloadByPriority,
    workloadByProject,
    dataBasisNotes,
  };
}

// ---------------------------------------------------------------------------
// 8. Smart Productivity Assistant Context Builder (Honors Phase 12 Privacy)
// ---------------------------------------------------------------------------

export function buildProductivityAssistantContext(params: {
  settings: UserSettings;
  includeWorkspaceContextOverride?: boolean;
  tasks: CreatorTask[];
  projects: Project[];
  reviewItems: ReviewContentItem[];
  campaigns: CreatorCampaign[];
  scripts: StudioScript[];
  workflows: WorkflowAutomation[];
  knowledgeNotes: KnowledgeNote[];
  todayIso?: string;
}): {
  contextIncluded: boolean;
  privacyNotice: string;
  contextSummary: AiProductivityAssistRequest['contextSummary'];
} {
  const todayIso = params.todayIso || getTodayIsoDate();
  const privacyAllowsDefault = params.settings.privacy?.includeProjectContextInAiByDefault !== false;
  const scope = params.settings.ai?.defaultContextScope;
  const scopeAllowsAny = !scope || Object.values(scope).some(Boolean);

  const contextIncluded =
    typeof params.includeWorkspaceContextOverride === 'boolean'
      ? params.includeWorkspaceContextOverride
      : privacyAllowsDefault && scopeAllowsAny;

  if (!contextIncluded) {
    return {
      contextIncluded: false,
      privacyNotice:
        'Workspace context is excluded per your Privacy / AI Context settings. The assistant will answer using general guidance only.',
      contextSummary: {
        todayIso,
        tasksSummary: [],
        projectsSummary: [],
        reviewSummary: [],
        campaignsSummary: [],
        repurposeCandidateTitles: [],
        activeWorkflowCount: 0,
        knowledgeNotesCount: 0,
      },
    };
  }

  return {
    contextIncluded: true,
    privacyNotice:
      'Workspace summary (tasks, projects, review queue, and campaigns) is included with this request. No secrets, private tokens, or raw media files are sent.',
    contextSummary: {
      todayIso,
      tasksSummary: params.tasks.slice(0, 30).map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        category: t.category,
        dueDate: t.dueDate,
        projectId: t.projectId,
        estimatedMinutes: t.estimatedMinutes,
      })),
      projectsSummary: params.projects.slice(0, 20).map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        stage: p.workflowStage,
        platform: p.primaryPlatform,
        updatedAt: p.updatedAt,
      })),
      reviewSummary: params.reviewItems.slice(0, 20).map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        platform: r.targetPlatform,
        plannedPublishDate: r.plannedPublishDate,
      })),
      campaignsSummary: params.campaigns.slice(0, 12).map((c) => ({
        id: c.id,
        name: c.name,
        status: c.status,
        startDate: c.startDate,
        endDate: c.endDate,
        linkedProjectsCount: c.projectIds.length,
      })),
      repurposeCandidateTitles: [
        ...params.scripts.slice(0, 6).map((s) => `Script: ${s.title}`),
        ...params.reviewItems
          .filter((r) => r.status === 'Published')
          .slice(0, 6)
          .map((r) => `Published: ${r.title}`),
      ],
      activeWorkflowCount: params.workflows.filter((w) => w.enabled).length,
      knowledgeNotesCount: params.knowledgeNotes.filter((n) => !n.isArchived).length,
    },
  };
}
