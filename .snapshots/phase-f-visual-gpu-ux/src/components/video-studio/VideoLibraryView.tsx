import React, { useMemo, useState } from 'react';
import {
  Archive,
  Copy,
  Film,
  Grid2x2,
  LayoutList,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type {
  ContentLanguage,
  ContentPlatform,
  VideoProductionProject,
  VideoProductionTemplate,
  VideoProjectStatus,
} from '../../types/creatorflow';
import { EmptyState } from '../ui/StateViews';
import {
  computeVideoProductionProgress,
  filterAndSortVideoProjects,
  formatVideoDuration,
  VIDEO_FORMAT_TYPES,
  VIDEO_PROJECT_STATUSES,
} from '../../utils/videoStudioUtils';

interface VideoLibraryViewProps {
  videoProjects: VideoProductionProject[];
  videoTemplates: VideoProductionTemplate[];
  onOpenProject: (id: string) => void;
  onCreateBlank: () => void;
  onCreateFromTemplate: (template: VideoProductionTemplate) => void;
  onOpenAiPlanner: () => void;
  onDuplicateProject: (id: string) => void;
  onToggleArchiveProject: (id: string) => void;
  onRequestDeleteProject: (project: VideoProductionProject) => void;
  onDuplicateTemplate: (template: VideoProductionTemplate) => void;
  onDeleteCustomTemplate: (template: VideoProductionTemplate) => void;
}

type LibraryTab = 'all' | 'recent' | VideoProjectStatus | 'templates';

const PLATFORMS: ContentPlatform[] = ['YouTube', 'TikTok', 'Instagram', 'X / Twitter', 'LinkedIn'];
const LANGUAGES: ContentLanguage[] = ['English', 'Arabic'];

export const VideoLibraryView: React.FC<VideoLibraryViewProps> = ({
  videoProjects,
  videoTemplates,
  onOpenProject,
  onCreateBlank,
  onCreateFromTemplate,
  onOpenAiPlanner,
  onDuplicateProject,
  onToggleArchiveProject,
  onRequestDeleteProject,
  onDuplicateTemplate,
  onDeleteCustomTemplate,
}) => {
  const [activeTab, setActiveTab] = useState<LibraryTab>('all');
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'title' | 'duration'>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [templateSearch, setTemplateSearch] = useState('');

  const counts = useMemo(() => {
    const active = videoProjects.filter((p) => p.status !== 'archived');
    return {
      all: active.length,
      recent: active.length,
      draft: videoProjects.filter((p) => p.status === 'draft').length,
      'in-production': videoProjects.filter((p) => p.status === 'in-production').length,
      'ready-for-review': videoProjects.filter((p) => p.status === 'ready-for-review').length,
      completed: videoProjects.filter((p) => p.status === 'completed').length,
      archived: videoProjects.filter((p) => p.status === 'archived').length,
      templates: videoTemplates.length,
    };
  }, [videoProjects, videoTemplates]);

  const filteredProjects = useMemo(() => {
    if (activeTab === 'templates') return [];
    return filterAndSortVideoProjects(videoProjects, {
      tab: activeTab,
      search,
      platform: platformFilter,
      videoType: formatFilter,
      language: languageFilter,
      sortBy,
    });
  }, [videoProjects, activeTab, search, platformFilter, formatFilter, languageFilter, sortBy]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return videoTemplates.filter((t) => {
      if (!q) return true;
      return [t.name, t.category, t.description, t.platform, t.language, ...(t.tags || [])]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [videoTemplates, templateSearch]);

  const tabs: Array<{ id: LibraryTab; label: string; count: number }> = [
    { id: 'all', label: 'My Video Projects', count: counts.all },
    { id: 'recent', label: 'Recent', count: counts.recent },
    { id: 'draft', label: 'Draft', count: counts.draft },
    { id: 'in-production', label: 'In Production', count: counts['in-production'] },
    { id: 'ready-for-review', label: 'Ready for Review', count: counts['ready-for-review'] },
    { id: 'completed', label: 'Completed', count: counts.completed },
    { id: 'archived', label: 'Archived', count: counts.archived },
    { id: 'templates', label: 'Video Templates', count: counts.templates },
  ];

  const getStatusMeta = (status: VideoProjectStatus) =>
    VIDEO_PROJECT_STATUSES.find((s) => s.id === status) || VIDEO_PROJECT_STATUSES[0];

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--cf-text-primary)]">Video Production Library</h2>
          <p className="text-xs text-[var(--cf-text-muted)]">
            Manage video concepts, storyboards, shot lists, voiceover plans, checklists, and animatic renders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAiPlanner}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-700 dark:text-violet-200 transition hover:bg-violet-500/25"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Video Planner
          </button>
          <button
            type="button"
            onClick={onCreateBlank}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
          >
            <Plus className="h-3.5 w-3.5" />
            New Video Project
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-[var(--cf-primary)]/45 bg-[var(--cf-primary-soft)] text-[var(--cf-primary)] font-semibold'
                  : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[var(--cf-text-muted)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              {tab.label}
              <span className="ms-1.5 rounded-md bg-[var(--cf-bg-inset)] px-1.5 py-0.5 text-[10px] text-[var(--cf-text-secondary)]">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === 'templates' ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cf-text-muted)]" />
              <input
                type="text"
                value={templateSearch}
                onChange={(e) => setTemplateSearch(e.target.value)}
                placeholder="Search templates (YouTube, Reels, Arabic, Podcast...)"
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] py-2 ps-9 pe-3 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </div>
            <p className="text-xs text-[var(--cf-text-muted)]">
              {filteredTemplates.length} reusable blueprints · Deleting a custom template never affects existing projects.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredTemplates.map((tmpl) => (
              <div
                key={tmpl.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 transition hover:border-[var(--cf-primary)]/45 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg border border-[var(--cf-primary)]/30 bg-[var(--cf-primary-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--cf-primary)]">
                      {tmpl.category}
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--cf-text-muted)]">
                      <span>{tmpl.aspectRatio}</span>
                      <span>·</span>
                      <span>{tmpl.language}</span>
                      {!tmpl.isBuiltIn && (
                        <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:text-violet-300">
                          Custom
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">{tmpl.name}</h3>
                  <p className="text-xs leading-relaxed text-[var(--cf-text-muted)]">{tmpl.description}</p>
                  <div className="flex flex-wrap gap-2 text-[11px] text-[var(--cf-text-muted)]">
                    <span>{tmpl.platform}</span>
                    <span>·</span>
                    <span>{tmpl.sceneBlueprints.length} scenes</span>
                    <span>·</span>
                    <span>~{formatVideoDuration(tmpl.estimatedDurationSec)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--cf-border-subtle)] pt-3">
                  <button
                    type="button"
                    onClick={() => onCreateFromTemplate(tmpl)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-primary)] transition hover:opacity-90"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Use Template
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateTemplate(tmpl)}
                      title="Duplicate as custom template"
                      aria-label={`Duplicate template ${tmpl.name}`}
                      className="rounded-lg border border-[var(--cf-border-subtle)] p-1.5 text-[var(--cf-text-muted)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)] transition"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {!tmpl.isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomTemplate(tmpl)}
                        title="Delete custom template"
                        aria-label={`Delete custom template ${tmpl.name}`}
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search, Filters & View Mode */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--cf-text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search video projects, tags, format..."
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] py-2 ps-9 pe-3 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by platform"
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            >
              <option value="all">All Platforms</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by video format"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            >
              <option value="all">All Formats</option>
              {VIDEO_FORMAT_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            >
              <option value="all">All Languages</option>
              {LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <select
                aria-label="Sort video projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-2 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="updated">Updated</option>
                <option value="created">Created</option>
                <option value="title">Title A-Z</option>
                <option value="duration">Duration</option>
              </select>
              <div className="flex rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  className={`rounded-lg p-1.5 transition ${
                    viewMode === 'grid'
                      ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary)]'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  <Grid2x2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                  className={`rounded-lg p-1.5 transition ${
                    viewMode === 'list'
                      ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary)]'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <EmptyState
              title="No matching video projects"
              description="Start a new video project from scratch, apply one of the 12 production templates, or clear your active filters."
              actionLabel="New Video Project"
              onAction={onCreateBlank}
            />
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map((vp) => {
                const progress = computeVideoProductionProgress(vp);
                const statusMeta = getStatusMeta(vp.status);
                return (
                  <div
                    key={vp.id}
                    className="group flex flex-col justify-between rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 transition hover:border-[var(--cf-primary)]/45 shadow-xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        <span className="text-[11px] text-[var(--cf-text-muted)]">
                          {vp.aspectRatio} · {vp.platform}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProject(vp.id)}
                        className="block w-full text-start"
                      >
                        <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] transition group-hover:text-[var(--cf-primary)]">
                          {vp.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-[var(--cf-text-muted)]">
                          {vp.description || `${vp.videoType} · ${vp.productionMethod}`}
                        </p>
                      </button>

                      <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-center text-[11px]">
                        <div>
                          <div className="font-semibold text-[var(--cf-text-primary)]">{progress.totalScenes}</div>
                          <div className="text-[var(--cf-text-muted)]">Scenes</div>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--cf-text-primary)]">
                            {formatVideoDuration(progress.totalDurationSec)}
                          </div>
                          <div className="text-[var(--cf-text-muted)]">Runtime</div>
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--cf-primary)]">
                            {progress.overallPercent}%
                          </div>
                          <div className="text-[var(--cf-text-muted)]">Ready</div>
                        </div>
                      </div>

                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cf-bg-inset)]">
                        <div
                          className="h-full rounded-full bg-[var(--cf-primary)] transition-all"
                          style={{ width: `${progress.overallPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--cf-border-subtle)] pt-3">
                      <button
                        type="button"
                        onClick={() => onOpenProject(vp.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-primary)] transition hover:opacity-90"
                      >
                        <Film className="h-3.5 w-3.5" />
                        Open Studio
                      </button>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateProject(vp.id)}
                          title="Duplicate project"
                          aria-label={`Duplicate ${vp.title}`}
                          className="rounded-lg border border-[var(--cf-border-subtle)] p-1.5 text-[var(--cf-text-muted)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)] transition"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleArchiveProject(vp.id)}
                          title={vp.status === 'archived' ? 'Restore from archive' : 'Archive project'}
                          aria-label={vp.status === 'archived' ? `Restore ${vp.title}` : `Archive ${vp.title}`}
                          className="rounded-lg border border-[var(--cf-border-subtle)] p-1.5 text-[var(--cf-text-muted)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)] transition"
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteProject(vp)}
                          title="Delete project"
                          aria-label={`Delete ${vp.title}`}
                          className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredProjects.map((vp) => {
                const progress = computeVideoProductionProgress(vp);
                const statusMeta = getStatusMeta(vp.status);
                return (
                  <div
                    key={vp.id}
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 sm:flex-row sm:items-center sm:justify-between shadow-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProject(vp.id)}
                          className="truncate text-sm font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary)] transition"
                        >
                          {vp.title}
                        </button>
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[10px] font-medium ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--cf-text-muted)]">
                        {vp.platform} · {vp.videoType} · {vp.aspectRatio} · {progress.totalScenes} scenes ·{' '}
                        {formatVideoDuration(progress.totalDurationSec)} · {progress.overallPercent}% ready
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenProject(vp.id)}
                        className="rounded-xl bg-[var(--cf-primary-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--cf-primary)] hover:opacity-90 transition"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateProject(vp.id)}
                        aria-label={`Duplicate ${vp.title}`}
                        className="rounded-lg border border-[var(--cf-border-subtle)] p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] transition"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchiveProject(vp.id)}
                        aria-label={`Archive ${vp.title}`}
                        className="rounded-lg border border-[var(--cf-border-subtle)] p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] transition"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteProject(vp)}
                        aria-label={`Delete ${vp.title}`}
                        className="rounded-lg border border-rose-500/30 p-1.5 text-rose-600 dark:text-rose-300 hover:bg-rose-500/15 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
