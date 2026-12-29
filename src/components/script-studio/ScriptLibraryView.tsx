import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Clock,
  Copy,
  FileText,
  FolderOpen,
  FolderPlus,
  Grid,
  Lightbulb,
  List,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import { CREATIVE_ACCENT_TOKENS } from '../../styles/designTokens';
import type {
  ContentPlatform,
  IdeaItem,
  Project,
  ScriptCollection,
  ScriptFormatType,
  ScriptStatus,
  ScriptTemplate,
  StudioScript,
} from '../../types/creatorflow';
import {
  computeScriptMetrics,
  filterAndSortScripts,
  formatDurationLabel,
  SCRIPT_FORMAT_TYPES,
  SCRIPT_STATUS_META,
  type ScriptSortOption,
  type ScriptWorkspaceTab,
} from '../../utils/scriptStudioUtils';
import { EmptyState } from '../ui/StateViews';
import { ScriptTemplatesPanel } from './ScriptTemplatesPanel';

interface ScriptLibraryViewProps {
  scripts: StudioScript[];
  collections: ScriptCollection[];
  templates: ScriptTemplate[];
  projects: Project[];
  ideas: IdeaItem[];
  activeScriptId: string | null;
  onOpenScript: (scriptId: string) => void;
  onCreateBlankScript: (opts?: { collectionId?: string | null }) => void;
  onOpenAiGenerator: () => void;
  onOpenWizard?: () => void;
  onDuplicateScript: (script: StudioScript) => void;
  onToggleArchiveScript: (script: StudioScript) => void;
  onDeleteScript: (scriptId: string) => void;
  onCreateCollection: (collection: ScriptCollection) => void;
  onDeleteCollection: (collectionId: string) => void;
  onUseTemplate: (template: ScriptTemplate) => void;
  onDuplicateTemplate: (template: ScriptTemplate) => void;
  onUpdateTemplate: (template: ScriptTemplate) => void;
  onDeleteTemplate: (templateId: string) => void;
}

const PLATFORMS: ContentPlatform[] = [
  'YouTube',
  'TikTok',
  'Instagram',
  'LinkedIn',
  'X / Twitter',
  'Newsletter',
  'Podcast',
];

const COLLECTION_COLORS: Array<ScriptCollection['color']> = [
  'cyan',
  'violet',
  'emerald',
  'amber',
  'rose',
  'indigo',
];

const COLOR_DOT_CLASS: Record<ScriptCollection['color'], string> = {
  cyan: 'bg-cyan-400',
  violet: 'bg-violet-400',
  emerald: 'bg-emerald-400',
  amber: 'bg-amber-400',
  rose: 'bg-rose-400',
  indigo: 'bg-indigo-400',
};

export const ScriptLibraryView: React.FC<ScriptLibraryViewProps> = ({
  scripts,
  collections,
  templates,
  projects,
  ideas,
  activeScriptId,
  onOpenScript,
  onCreateBlankScript,
  onOpenAiGenerator,
  onOpenWizard,
  onDuplicateScript,
  onToggleArchiveScript,
  onDeleteScript,
  onCreateCollection,
  onDeleteCollection,
  onUseTemplate,
  onDuplicateTemplate,
  onUpdateTemplate,
  onDeleteTemplate,
}) => {
  const [tab, setTab] = useState<ScriptWorkspaceTab>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState<ContentPlatform | 'all'>('all');
  const [scriptType, setScriptType] = useState<ScriptFormatType | 'all'>('all');
  const [status, setStatus] = useState<ScriptStatus | 'all'>('all');
  const [collectionId, setCollectionId] = useState<string | 'all'>('all');
  const [projectId, setProjectId] = useState<string | 'all'>('all');
  const [sortBy, setSortBy] = useState<ScriptSortOption>('updated-desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New collection form state
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColColor, setNewColColor] = useState<ScriptCollection['color']>('cyan');

  const counts = useMemo(() => {
    const active = scripts.filter((s) => s.status !== 'archived');
    return {
      all: active.length,
      recent: active.length,
      drafts: scripts.filter((s) => s.status === 'draft' || s.status === 'in-progress').length,
      completed: scripts.filter((s) => s.status === 'completed').length,
      archived: scripts.filter((s) => s.status === 'archived').length,
      templates: templates.length,
      collections: collections.length,
    };
  }, [scripts, templates.length, collections.length]);

  const filteredScripts = useMemo(
    () =>
      filterAndSortScripts(scripts, {
        tab,
        search,
        platform,
        scriptType,
        status,
        collectionId,
        projectId,
        sortBy,
      }),
    [scripts, tab, search, platform, scriptType, status, collectionId, projectId, sortBy]
  );

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );
  const ideaMap = useMemo(() => new Map(ideas.map((i) => [i.id, i])), [ideas]);
  const collectionMap = useMemo(
    () => new Map(collections.map((c) => [c.id, c])),
    [collections]
  );

  const handleAddCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    onCreateCollection({
      id: `scol-${Date.now()}`,
      name: newColName.trim(),
      description: newColDesc.trim(),
      color: newColColor,
      createdAt: today,
      updatedAt: today,
    });
    setNewColName('');
    setNewColDesc('');
  };

  const TABS: Array<{ id: ScriptWorkspaceTab; label: string; count: number }> = [
    { id: 'all', label: 'My Scripts', count: counts.all },
    { id: 'recent', label: 'Recent', count: counts.recent },
    { id: 'drafts', label: 'Drafts', count: counts.drafts },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'archived', label: 'Archived', count: counts.archived },
    { id: 'templates', label: 'Templates', count: counts.templates },
    { id: 'collections', label: 'Collections', count: counts.collections },
  ];

  return (
    <div className="space-y-4 min-w-0">
      {/* Header Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 sm:p-5 shadow-sm">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--cf-text-primary)] tracking-tight truncate">
              Script Studio
            </h1>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--cf-primary-soft)] text-[var(--cf-primary)] border border-[var(--cf-primary)]/25">
              {counts.all} Active
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--cf-text-muted)] mt-1">
            Write, structure, analyze, rehearse, and sync production-ready scripts from idea to Video Studio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenWizard && (
            <button
              type="button"
              onClick={onOpenWizard}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${CREATIVE_ACCENT_TOKENS.purple.softSurface}`}
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              Guided Wizard
            </button>
          )}
          <button
            type="button"
            onClick={() => onCreateBlankScript()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-semibold text-[var(--cf-text-primary)] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Blank Script
          </button>
          <button
            type="button"
            onClick={onOpenAiGenerator}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white shadow-sm transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Script Generator
          </button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                if (t.id !== 'all') setCollectionId('all');
              }}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                active
                  ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary)] border-[var(--cf-primary)]/35'
                  : 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-muted)] border-[var(--cf-border-subtle)] hover:text-[var(--cf-text-primary)] hover:border-[var(--cf-border-strong)]'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                  active
                    ? 'bg-[var(--cf-primary)]/15 text-[var(--cf-primary)]'
                    : 'bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)]'
                }`}
              >
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Templates Sub-View */}
      {tab === 'templates' ? (
        <ScriptTemplatesPanel
          templates={templates}
          onUseTemplate={onUseTemplate}
          onDuplicateTemplate={onDuplicateTemplate}
          onUpdateTemplate={onUpdateTemplate}
          onDeleteTemplate={onDeleteTemplate}
        />
      ) : tab === 'collections' ? (
        /* Collections Sub-View */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {collections.map((col) => {
              const memberCount = scripts.filter(
                (s) => s.collectionId === col.id && s.status !== 'archived'
              ).length;
              return (
                <div
                  key={col.id}
                  className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 flex flex-col justify-between gap-3 shadow-sm"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${COLOR_DOT_CLASS[col.color]}`}
                        />
                        <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] truncate">
                          {col.name}
                        </h3>
                      </div>
                      <span className="text-[11px] text-[var(--cf-text-muted)] shrink-0">
                        {memberCount} script{memberCount === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--cf-text-muted)] mt-1.5">
                      {col.description || 'No description yet.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-[var(--cf-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => {
                        setCollectionId(col.id);
                        setTab('all');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cf-primary)] hover:underline cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      View Scripts
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCreateBlankScript({ collectionId: col.id })}
                        className="text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer"
                      >
                        + Script
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCollection(col.id)}
                        title="Delete collection (scripts are preserved)"
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddCollection}
            className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 h-fit shadow-sm"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
              <FolderPlus className="w-4 h-4 text-[var(--cf-primary)]" />
              Create Script Collection
            </div>
            <p className="text-xs text-[var(--cf-text-muted)]">
              Group scripts by series, campaign, or format. Deleting a collection never deletes your scripts.
            </p>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Collection Name</label>
              <input
                type="text"
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="e.g., Q3 YouTube Documentary Arc"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Description</label>
              <textarea
                rows={2}
                value={newColDesc}
                onChange={(e) => setNewColDesc(e.target.value)}
                placeholder="What belongs in this collection?"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">Color Tag</label>
              <div className="flex items-center gap-2">
                {COLLECTION_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewColColor(c)}
                    className={`w-6 h-6 rounded-full ${COLOR_DOT_CLASS[c]} transition cursor-pointer ${
                      newColColor === c
                        ? 'ring-2 ring-[var(--cf-primary)] ring-offset-2 ring-offset-[var(--cf-bg-elevated)]'
                        : 'opacity-60 hover:opacity-100'
                    }`}
                    aria-label={`Select color ${c}`}
                  />
                ))}
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white transition cursor-pointer"
            >
              Add Collection
            </button>
          </form>
        </div>
      ) : (
        /* Scripts Grid / List Sub-View */
        <>
          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3 space-y-2.5 shadow-sm">
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search scripts by title, text, tags, audience, or objective..."
                  className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] ps-9 pe-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Sort scripts"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ScriptSortOption)}
                  className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                >
                  <option value="updated-desc">Recently Updated</option>
                  <option value="opened-desc">Recently Opened</option>
                  <option value="title-asc">Title (A–Z)</option>
                  <option value="words-desc">Longest Word Count</option>
                  <option value="duration-desc">Est. Duration</option>
                </select>

                <div className="inline-flex rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`p-1.5 rounded-lg transition cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-primary)] shadow-xs'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    className={`p-1.5 rounded-lg transition cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-primary)] shadow-xs'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
              <select
                aria-label="Filter by platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as ContentPlatform | 'all')}
                className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="all">All Platforms</option>
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by script type"
                value={scriptType}
                onChange={(e) => setScriptType(e.target.value as ScriptFormatType | 'all')}
                className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="all">All Script Types</option>
                {SCRIPT_FORMAT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ScriptStatus | 'all')}
                className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="all">All Statuses</option>
                {(Object.keys(SCRIPT_STATUS_META) as ScriptStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {SCRIPT_STATUS_META[st].label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by collection"
                value={collectionId}
                onChange={(e) => setCollectionId(e.target.value)}
                className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="all">All Collections</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] col-span-2 sm:col-span-1"
              >
                <option value="all">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Script Cards / Rows */}
          {filteredScripts.length === 0 ? (
            <EmptyState
              title="No matching scripts"
              description="Create a blank script from scratch, generate a structured draft with AI, or adjust your active filters."
              actionLabel="Create Blank Script"
              onAction={() => onCreateBlankScript()}
            />
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredScripts.map((script) => {
                const metrics = computeScriptMetrics(script);
                const linkedProj = script.projectId ? projectMap.get(script.projectId) : null;
                const linkedIdea = script.ideaId ? ideaMap.get(script.ideaId) : null;
                const linkedCol = script.collectionId
                  ? collectionMap.get(script.collectionId)
                  : null;
                const statusMeta = SCRIPT_STATUS_META[script.status];
                const isSelected = script.id === activeScriptId;

                return (
                  <div
                    key={script.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition bg-[var(--cf-bg-elevated)] shadow-sm ${
                      isSelected
                        ? 'border-[var(--cf-primary)]/50 ring-1 ring-[var(--cf-primary)]/20'
                        : 'border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-strong)]'
                    }`}
                  >
                    <div className="space-y-2.5 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] border border-[var(--cf-border-subtle)]">
                            {script.platform}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-700 dark:text-violet-300 border border-violet-500/25">
                            {script.scriptType}
                          </span>
                        </div>
                        <span className="text-[10px] text-[var(--cf-text-muted)] shrink-0">
                          {script.updatedAt}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenScript(script.id)}
                        className="text-start block w-full group cursor-pointer"
                      >
                        <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] group-hover:text-[var(--cf-primary)] transition line-clamp-2">
                          {script.title}
                        </h3>
                        <p className="text-xs text-[var(--cf-text-muted)] mt-1 line-clamp-2">
                          {script.description ||
                            script.sections[0]?.content ||
                            'Empty draft — click to open in Script Editor.'}
                        </p>
                      </button>

                      {/* Associations */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        {linkedProj && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 max-w-full truncate">
                            <BookOpen className="w-3 h-3 shrink-0" />
                            <span className="truncate">{linkedProj.title}</span>
                          </span>
                        )}
                        {linkedIdea && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 max-w-full truncate">
                            <Lightbulb className="w-3 h-3 shrink-0" />
                            <span className="truncate">{linkedIdea.title}</span>
                          </span>
                        )}
                        {linkedCol && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] border border-[var(--cf-border-subtle)]">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${COLOR_DOT_CLASS[linkedCol.color]}`}
                            />
                            {linkedCol.name}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2.5 border-t border-[var(--cf-border-subtle)]">
                      <div className="flex items-center justify-between text-[11px] text-[var(--cf-text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" />
                          {metrics.wordCount} words · {metrics.sectionCount} sec
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />~
                          {formatDurationLabel(metrics.estimatedSpeakingSec)}
                          {metrics.sceneCount > 0 ? ` · ${metrics.sceneCount} scenes` : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenScript(script.id)}
                          className="flex-1 py-1.5 px-3 rounded-xl bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-white border border-[var(--cf-primary)]/30 text-xs font-semibold text-[var(--cf-primary)] transition cursor-pointer"
                        >
                          Open Editor
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onDuplicateScript(script)}
                            title="Duplicate script"
                            className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] transition cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleArchiveScript(script)}
                            title={script.status === 'archived' ? 'Restore script' : 'Archive script'}
                            className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-500/10 transition cursor-pointer"
                          >
                            {script.status === 'archived' ? (
                              <RotateCcw className="w-3.5 h-3.5" />
                            ) : (
                              <Archive className="w-3.5 h-3.5" />
                            )}
                          </button>
                          {confirmDeleteId === script.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteScript(script.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-[10px] font-semibold text-rose-700 dark:text-rose-200 cursor-pointer"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(script.id)}
                              title="Delete script"
                              className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] divide-y divide-[var(--cf-border-subtle)] overflow-hidden shadow-sm">
              {filteredScripts.map((script) => {
                const metrics = computeScriptMetrics(script);
                const linkedProj = script.projectId ? projectMap.get(script.projectId) : null;
                const statusMeta = SCRIPT_STATUS_META[script.status];
                return (
                  <div
                    key={script.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--cf-bg-hover)]/60 transition"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenScript(script.id)}
                          className="text-sm font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary)] truncate text-start cursor-pointer"
                        >
                          {script.title}
                        </button>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="text-[11px] text-[var(--cf-text-muted)]">
                          {script.platform} · {script.scriptType}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cf-text-muted)]">
                        <span>{metrics.wordCount} words</span>
                        <span>~{formatDurationLabel(metrics.estimatedSpeakingSec)}</span>
                        <span>{metrics.sceneCount} scenes</span>
                        {linkedProj && (
                          <span className="text-indigo-700 dark:text-indigo-300 font-medium">
                            Project: {linkedProj.title}
                          </span>
                        )}
                        <span>Updated {script.updatedAt}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenScript(script.id)}
                        className="px-3 py-1.5 rounded-xl bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary)] hover:text-white border border-[var(--cf-primary)]/30 text-xs font-semibold text-[var(--cf-primary)] transition cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateScript(script)}
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchiveScript(script)}
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-amber-600 dark:hover:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                        title={script.status === 'archived' ? 'Restore' : 'Archive'}
                      >
                        {script.status === 'archived' ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                      {confirmDeleteId === script.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteScript(script.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-[10px] font-semibold text-rose-700 dark:text-rose-200 cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(script.id)}
                          className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-500/10 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
