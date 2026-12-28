export const CREATORFLOW_TABLES = {
  PROJECTS: 'projects',
  USER_SETTINGS: 'user_settings',
  PROJECT_SCRIPTS: 'project_scripts',
  SCRIPT_VERSIONS: 'script_versions',
  MEDIA_ASSETS: 'media_assets',
  VIDEO_SCENES: 'video_scenes',
  IDEAS: 'ideas',
  PLANNER_ITEMS: 'planner_items',
  ASSISTANT_MESSAGES: 'assistant_messages',
  RENDER_JOBS: 'render_jobs',
  REVIEW_RECORDS: 'review_records',
  ANALYTICS_RECORDS: 'analytics_records',
  PRODUCTIVITY_RECORDS: 'productivity_records',
} as const;

export type CreatorFlowTableId =
  (typeof CREATORFLOW_TABLES)[keyof typeof CREATORFLOW_TABLES];

export type AppwriteColumnDefinition =
  | {
      key: string;
      type: 'varchar';
      size: number;
      required: boolean;
      xdefault?: string | null;
      array?: boolean;
      description?: string;
    }
  | {
      key: string;
      type: 'text';
      required: boolean;
      xdefault?: string | null;
      array?: boolean;
      description?: string;
    }
  | {
      key: string;
      type: 'enum';
      elements: string[];
      required: boolean;
      xdefault?: string | null;
      array?: boolean;
      description?: string;
    }
  | {
      key: string;
      type: 'integer';
      required: boolean;
      min?: number;
      max?: number;
      xdefault?: number | null;
      description?: string;
    }
  | {
      key: string;
      type: 'bigint';
      required: boolean;
      min?: number;
      max?: number;
      xdefault?: number | null;
      description?: string;
    }
  | {
      key: string;
      type: 'boolean';
      required: boolean;
      xdefault?: boolean | null;
      description?: string;
    }
  | {
      key: string;
      type: 'datetime';
      required: boolean;
      xdefault?: string | null;
      description?: string;
    };

export interface AppwriteIndexDefinition {
  key: string;
  type: 'key' | 'unique' | 'fulltext';
  columns: string[];
  orders?: ('ASC' | 'DESC')[];
}

export interface AppwriteTableDefinition {
  tableId: CreatorFlowTableId;
  name: string;
  rowSecurity: boolean;
  description: string;
  columns: AppwriteColumnDefinition[];
  indexes: AppwriteIndexDefinition[];
}

export const PROJECT_TYPES = [
  'Shorts / Reels',
  'Explainer',
  'Faceless',
  'Long-form',
  'Promotional',
  'Social Post',
];

export const CONTENT_PLATFORMS = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

export const CONTENT_FORMATS = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

export const CONTENT_LANGUAGES = ['English', 'Arabic'];
export const ASPECT_RATIOS = ['9:16', '16:9', '1:1', '4:5'];
export const PROJECT_STATUSES = [
  'Draft',
  'In Progress',
  'Ready to Publish',
  'Published',
];
export const WORKFLOW_STAGES = [
  'Idea',
  'Planning',
  'Script',
  'Production',
  'Design',
  'Review',
  'Publish',
  'Analytics',
];
export const MEDIA_CATEGORIES = ['image', 'video', 'audio'];
export const ASSET_PURPOSES = [
  'media',
  'thumbnail',
  'project_file',
  'render_output',
];
export const ASSISTANT_ROLES = ['user', 'assistant'];
export const TRANSFER_TARGETS = ['script-hook', 'script-body', 'idea-lab'];
export const RENDER_JOB_STATUSES = [
  'queued',
  'processing',
  'completed',
  'failed',
];
export const REVIEW_WORKFLOW_STATUSES = [
  'Draft',
  'In Review',
  'Changes Requested',
  'Approved',
  'Ready to Publish',
  'Published',
];

export const STORAGE_BUCKET_SPEC = {
  defaultBucketId: 'creatorflow_media',
  name: 'CreatorFlow Private Media & Exports',
  fileSecurity: true,
  enabled: true,
  /** 50,000,000 bytes max bucket limit (user uploads enforced at 25 MB in service layer) */
  maximumFileSizeBytes: 50_000_000,
  /** Excludes svg and executable types intentionally to prevent stored XSS and arbitrary code execution */
  allowedFileExtensions: [
    'png',
    'jpg',
    'jpeg',
    'webp',
    'gif',
    'mp4',
    'webm',
    'mov',
    'mp3',
    'wav',
    'm4a',
    'ogg',
    'pdf',
    'txt',
    'docx',
    'json',
  ],
  allowedMimeTypes: [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/mp4',
    'audio/x-m4a',
    'audio/ogg',
    'application/pdf',
    'text/plain',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/json',
  ],
} as const;

export const CREATORFLOW_SCHEMA: AppwriteTableDefinition[] = [
  {
    tableId: CREATORFLOW_TABLES.PROJECTS,
    name: 'Projects',
    rowSecurity: true,
    description: 'User-owned CreatorFlow studio projects and workspace configs.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'title', type: 'varchar', size: 255, required: true },
      { key: 'description', type: 'text', required: false, xdefault: '' },
      { key: 'project_type', type: 'enum', elements: PROJECT_TYPES, required: true },
      { key: 'target_audience', type: 'text', required: false, xdefault: '' },
      { key: 'objective', type: 'text', required: false, xdefault: '' },
      { key: 'primary_platform', type: 'enum', elements: CONTENT_PLATFORMS, required: true },
      { key: 'content_format', type: 'enum', elements: CONTENT_FORMATS, required: true },
      { key: 'language', type: 'enum', elements: CONTENT_LANGUAGES, required: false, xdefault: 'English' },
      { key: 'tone', type: 'varchar', size: 255, required: false, xdefault: '' },
      { key: 'target_duration', type: 'varchar', size: 32, required: false, xdefault: '01:00' },
      { key: 'aspect_ratio', type: 'enum', elements: ASPECT_RATIOS, required: false, xdefault: '16:9' },
      { key: 'status', type: 'enum', elements: PROJECT_STATUSES, required: false, xdefault: 'Draft' },
      { key: 'workflow_stage', type: 'enum', elements: WORKFLOW_STAGES, required: false, xdefault: 'Idea' },
      { key: 'target_date', type: 'varchar', size: 32, required: false, xdefault: '' },
      { key: 'draft_count', type: 'integer', required: false, min: 0, max: 100000, xdefault: 1 },
      { key: 'completion_percent', type: 'integer', required: false, min: 0, max: 100, xdefault: 0 },
      {
        key: 'thumbnail_gradient',
        type: 'varchar',
        size: 255,
        required: false,
        xdefault: 'from-violet-600/40 via-indigo-900/50 to-cyan-600/30',
      },
      { key: 'thumbnail_file_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'caption_style', type: 'text', required: false, xdefault: '{}' },
      { key: 'design_config', type: 'text', required: false, xdefault: '{}' },
      { key: 'publish_config', type: 'text', required: false, xdefault: '{}' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'is_sample_data', type: 'boolean', required: false, xdefault: false },
      { key: 'created_at', type: 'varchar', size: 32, required: false, xdefault: '' },
      { key: 'updated_at', type: 'varchar', size: 32, required: false, xdefault: '' },
    ],
    indexes: [
      { key: 'idx_projects_user_id', type: 'key', columns: ['user_id'] },
      { key: 'idx_projects_user_status', type: 'key', columns: ['user_id', 'status'] },
      { key: 'idx_projects_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.USER_SETTINGS,
    name: 'User Settings',
    rowSecurity: true,
    description: '1:1 user studio preferences, appearance, localization, and migration metadata.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'profile', type: 'text', required: false, xdefault: '{}' },
      { key: 'appearance', type: 'text', required: false, xdefault: '{}' },
      { key: 'defaults', type: 'text', required: false, xdefault: '{}' },
      { key: 'localization', type: 'text', required: false, xdefault: '{}' },
      { key: 'notifications', type: 'text', required: false, xdefault: '{}' },
      { key: 'account', type: 'text', required: false, xdefault: '{}' },
      { key: 'last_active_project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'migrated_local_v2_at', type: 'datetime', required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_user_settings_user_id', type: 'unique', columns: ['user_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.PROJECT_SCRIPTS,
    name: 'Project Scripts',
    rowSecurity: true,
    description: '1:1 active script sections linked to an owned project.',
    columns: [
      { key: 'project_id', type: 'varchar', size: 64, required: true },
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'hook', type: 'text', required: false, xdefault: '' },
      { key: 'intro', type: 'text', required: false, xdefault: '' },
      { key: 'main_body', type: 'text', required: false, xdefault: '' },
      { key: 'outro', type: 'text', required: false, xdefault: '' },
    ],
    indexes: [
      { key: 'idx_project_scripts_proj', type: 'unique', columns: ['project_id'] },
      { key: 'idx_project_scripts_user', type: 'key', columns: ['user_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.SCRIPT_VERSIONS,
    name: 'Script Versions',
    rowSecurity: true,
    description: 'Immutable script revision snapshots for Script Studio.',
    columns: [
      { key: 'project_id', type: 'varchar', size: 64, required: true },
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'label', type: 'varchar', size: 255, required: true },
      { key: 'hook', type: 'text', required: false, xdefault: '' },
      { key: 'intro', type: 'text', required: false, xdefault: '' },
      { key: 'main_body', type: 'text', required: false, xdefault: '' },
      { key: 'outro', type: 'text', required: false, xdefault: '' },
      { key: 'saved_at', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_script_versions_proj', type: 'key', columns: ['project_id'] },
      { key: 'idx_script_versions_user', type: 'key', columns: ['user_id'] },
      { key: 'idx_script_versions_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.MEDIA_ASSETS,
    name: 'Media Assets',
    rowSecurity: true,
    description: 'User-owned media metadata linked to private Appwrite Storage files.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'assigned_project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'assigned_scene_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'name', type: 'varchar', size: 255, required: true },
      { key: 'category', type: 'enum', elements: MEDIA_CATEGORIES, required: true },
      { key: 'asset_purpose', type: 'enum', elements: ASSET_PURPOSES, required: false, xdefault: 'media' },
      { key: 'storage_bucket', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'storage_file_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'mime_type', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'size_bytes', type: 'bigint', required: false, min: 0, xdefault: 0 },
      { key: 'format_label', type: 'varchar', size: 255, required: false, xdefault: '' },
      { key: 'size_label', type: 'varchar', size: 64, required: false, xdefault: '0 KB' },
      { key: 'duration_or_dimensions', type: 'varchar', size: 128, required: false, xdefault: '' },
      { key: 'preview_tint', type: 'varchar', size: 128, required: false, xdefault: 'from-cyan-600/30 to-blue-900/40' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'is_sample_data', type: 'boolean', required: false, xdefault: false },
      { key: 'created_at', type: 'varchar', size: 32, required: false, xdefault: '' },
    ],
    indexes: [
      { key: 'idx_media_user_cat', type: 'key', columns: ['user_id', 'category'] },
      { key: 'idx_media_project', type: 'key', columns: ['assigned_project_id'] },
      { key: 'idx_media_file_id', type: 'key', columns: ['storage_file_id'] },
      { key: 'idx_media_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.VIDEO_SCENES,
    name: 'Video Scenes',
    rowSecurity: true,
    description: 'Storyboard scenes for Video Studio ordered per project.',
    columns: [
      { key: 'project_id', type: 'varchar', size: 64, required: true },
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'assigned_asset_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'scene_order', type: 'integer', required: true, min: 1, max: 10000 },
      { key: 'title', type: 'varchar', size: 255, required: true },
      { key: 'narration', type: 'text', required: false, xdefault: '' },
      { key: 'visual_description', type: 'text', required: false, xdefault: '' },
      { key: 'duration_sec', type: 'integer', required: false, min: 0, max: 86400, xdefault: 15 },
      { key: 'notes', type: 'text', required: false, xdefault: '' },
      { key: 'caption_text', type: 'text', required: false, xdefault: '' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_scenes_proj_order', type: 'key', columns: ['project_id', 'scene_order'] },
      { key: 'idx_scenes_user', type: 'key', columns: ['user_id'] },
      { key: 'idx_scenes_asset', type: 'key', columns: ['assigned_asset_id'] },
      { key: 'idx_scenes_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.IDEAS,
    name: 'Ideas',
    rowSecurity: true,
    description: 'Idea Lab concepts and saved outlines.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'converted_project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'title', type: 'varchar', size: 255, required: true },
      { key: 'topic', type: 'text', required: false, xdefault: '' },
      { key: 'target_audience', type: 'text', required: false, xdefault: '' },
      { key: 'goal', type: 'text', required: false, xdefault: '' },
      { key: 'platform', type: 'enum', elements: CONTENT_PLATFORMS, required: true },
      { key: 'language', type: 'enum', elements: CONTENT_LANGUAGES, required: false, xdefault: 'English' },
      { key: 'content_format', type: 'enum', elements: CONTENT_FORMATS, required: true },
      { key: 'hook', type: 'text', required: false, xdefault: '' },
      { key: 'suggested_outline', type: 'text', required: false, xdefault: '[]' },
      { key: 'is_saved', type: 'boolean', required: false, xdefault: false },
      { key: 'is_sample_data', type: 'boolean', required: false, xdefault: false },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_ideas_user_saved', type: 'key', columns: ['user_id', 'is_saved'] },
      { key: 'idx_ideas_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.PLANNER_ITEMS,
    name: 'Planner Items',
    rowSecurity: true,
    description: 'Content Planner and Calendar scheduled entries.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'title', type: 'varchar', size: 255, required: true },
      { key: 'objective', type: 'text', required: false, xdefault: '' },
      { key: 'platform', type: 'enum', elements: CONTENT_PLATFORMS, required: true },
      { key: 'content_format', type: 'enum', elements: CONTENT_FORMATS, required: true },
      { key: 'status', type: 'enum', elements: PROJECT_STATUSES, required: false, xdefault: 'Draft' },
      { key: 'planned_date', type: 'varchar', size: 32, required: false, xdefault: '' },
      { key: 'planned_time', type: 'varchar', size: 16, required: false, xdefault: '10:00' },
      { key: 'is_confirmed_date', type: 'boolean', required: false, xdefault: false },
      { key: 'week_label', type: 'varchar', size: 64, required: false, xdefault: 'Week 1' },
      { key: 'notes', type: 'text', required: false, xdefault: '' },
      { key: 'is_sample_data', type: 'boolean', required: false, xdefault: false },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_planner_user_date', type: 'key', columns: ['user_id', 'planned_date'] },
      { key: 'idx_planner_project', type: 'key', columns: ['project_id'] },
      { key: 'idx_planner_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.ASSISTANT_MESSAGES,
    name: 'Assistant Messages',
    rowSecurity: true,
    description: 'AI Assistant conversation history scoped to user and project.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'role', type: 'enum', elements: ASSISTANT_ROLES, required: true },
      { key: 'content', type: 'text', required: true },
      { key: 'stage_tag', type: 'enum', elements: WORKFLOW_STAGES, required: false, xdefault: null },
      { key: 'transferable_text', type: 'text', required: false, xdefault: null },
      { key: 'transfer_target', type: 'enum', elements: TRANSFER_TARGETS, required: false, xdefault: null },
      { key: 'timestamp', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_assistant_user_proj', type: 'key', columns: ['user_id', 'project_id'] },
      { key: 'idx_assistant_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.RENDER_JOBS,
    name: 'Render Jobs',
    rowSecurity: true,
    description: 'Video Studio server-side render queue and output file tracking.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'project_id', type: 'varchar', size: 64, required: true },
      { key: 'status', type: 'enum', elements: RENDER_JOB_STATUSES, required: false, xdefault: 'queued' },
      { key: 'spec_snapshot', type: 'text', required: false, xdefault: '{}' },
      { key: 'output_storage_bucket', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'output_storage_file_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'duration_sec', type: 'integer', required: false, min: 0, max: 86400, xdefault: 0 },
      { key: 'error_message', type: 'text', required: false, xdefault: null },
      { key: 'completed_at', type: 'datetime', required: false, xdefault: null },
    ],
    indexes: [
      { key: 'idx_render_jobs_user_proj', type: 'key', columns: ['user_id', 'project_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.REVIEW_RECORDS,
    name: 'Review & Publishing Records',
    rowSecurity: true,
    description:
      'Owner-scoped review checklists, multi-platform publishing packages, approval history, and manual publish logs.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      { key: 'project_id', type: 'varchar', size: 64, required: true },
      { key: 'title', type: 'varchar', size: 255, required: true },
      {
        key: 'status',
        type: 'enum',
        elements: REVIEW_WORKFLOW_STATUSES,
        required: false,
        xdefault: 'Draft',
      },
      { key: 'target_platform', type: 'varchar', size: 64, required: false, xdefault: 'YouTube' },
      { key: 'content_format', type: 'varchar', size: 64, required: false, xdefault: 'Long-form Video' },
      { key: 'review_payload', type: 'text', required: false, xdefault: '{}' },
      { key: 'planned_publish_date', type: 'varchar', size: 32, required: false, xdefault: '' },
      { key: 'published_at', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'published_url', type: 'varchar', size: 512, required: false, xdefault: null },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'created_at', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'updated_at', type: 'varchar', size: 64, required: false, xdefault: '' },
    ],
    indexes: [
      { key: 'idx_review_user_id', type: 'key', columns: ['user_id'] },
      { key: 'idx_review_user_status', type: 'key', columns: ['user_id', 'status'] },
      { key: 'idx_review_user_project', type: 'key', columns: ['user_id', 'project_id'] },
      { key: 'idx_review_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.ANALYTICS_RECORDS,
    name: 'Analytics & Performance Records',
    rowSecurity: true,
    description:
      'Owner-scoped historical content metric snapshots, platform account profiles, follower growth logs, lightweight import batch summaries, experiments, goals, and saved reports.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      {
        key: 'record_kind',
        type: 'enum',
        elements: [
          'content-snapshot',
          'platform-account',
          'growth-snapshot',
          'import-batch',
          'experiment',
          'goal',
          'ai-report',
          'saved-report',
        ],
        required: true,
      },
      { key: 'platform', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'content_id', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'title', type: 'varchar', size: 255, required: false, xdefault: '' },
      { key: 'source', type: 'varchar', size: 32, required: false, xdefault: 'manual' },
      { key: 'recorded_at', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'payload_json', type: 'text', required: false, xdefault: '{}' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'created_at', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'updated_at', type: 'varchar', size: 64, required: false, xdefault: '' },
    ],
    indexes: [
      { key: 'idx_analytics_user_kind', type: 'key', columns: ['user_id', 'record_kind'] },
      { key: 'idx_analytics_user_platform', type: 'key', columns: ['user_id', 'platform'] },
      { key: 'idx_analytics_user_project', type: 'key', columns: ['user_id', 'project_id'] },
      { key: 'idx_analytics_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
  {
    tableId: CREATORFLOW_TABLES.PRODUCTIVITY_RECORDS,
    name: 'Productivity & Intelligence Records',
    rowSecurity: true,
    description:
      'Owner-scoped tasks, workflow automations, workflow execution logs, campaigns, knowledge hub notes/folders, repurposed content drafts, productivity templates, and in-app notifications.',
    columns: [
      { key: 'user_id', type: 'varchar', size: 64, required: true },
      {
        key: 'record_kind',
        type: 'enum',
        elements: [
          'task',
          'workflow',
          'workflow-execution',
          'campaign',
          'knowledge-note',
          'knowledge-folder',
          'repurposed-content',
          'productivity-template',
          'in-app-notification',
        ],
        required: true,
      },
      { key: 'status', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'project_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'campaign_id', type: 'varchar', size: 64, required: false, xdefault: null },
      { key: 'title', type: 'varchar', size: 255, required: false, xdefault: '' },
      { key: 'payload_json', type: 'text', required: false, xdefault: '{}' },
      { key: 'client_legacy_id', type: 'varchar', size: 128, required: false, xdefault: null },
      { key: 'created_at', type: 'varchar', size: 64, required: false, xdefault: '' },
      { key: 'updated_at', type: 'varchar', size: 64, required: false, xdefault: '' },
    ],
    indexes: [
      { key: 'idx_prod_user_kind', type: 'key', columns: ['user_id', 'record_kind'] },
      { key: 'idx_prod_user_project', type: 'key', columns: ['user_id', 'project_id'] },
      { key: 'idx_prod_user_campaign', type: 'key', columns: ['user_id', 'campaign_id'] },
      { key: 'idx_prod_user_legacy', type: 'unique', columns: ['user_id', 'client_legacy_id'] },
    ],
  },
];

