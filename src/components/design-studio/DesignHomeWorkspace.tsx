import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  Clock,
  Copy,
  Edit3,
  FileCode2,
  FileText,
  Film,
  FolderKanban,
  FolderPlus,
  Grid,
  Heart,
  Layers,
  LayoutTemplate,
  List,
  Palette,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { CREATIVE_ACCENT_TOKENS } from '../../styles/designTokens';
import type {
  BrandKit,
  ContentLanguage,
  DesignCategory,
  DesignCollection,
  DesignDimensionPresetId,
  DesignProject,
  DesignTemplate,
  Project,
  StudioScript,
  VideoProductionProject,
} from '../../types/creatorflow';
import {
  createBlankDesignProject,
  createDesignFromScript,
  createDesignFromStudioProject,
  createDesignFromTemplate,
  createDesignFromVideoProject,
  createDesignId,
  DESIGN_CATEGORIES,
  DESIGN_DIMENSION_PRESETS,
  getPresetById,
  parseImportedDesignJson,
} from '../../utils/designStudioUtils';
import { ModalDialog } from '../ui/ModalDialog';
import { DesignMiniPreview } from './DesignMiniPreview';

type HomeTab =
  | 'all'
  | 'recent'
  | 'drafts'
  | 'completed'
  | 'archived'
  | 'favorites'
  | 'templates'
  | 'collections';

interface DesignHomeWorkspaceProps {
  designs: DesignProject[];
  templates: DesignTemplate[];
  collections: DesignCollection[];
  brandKits: BrandKit[];
  projects: Project[];
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  onOpenDesign: (designId: string) => void;
  onCreateDesign: (design: DesignProject) => void;
  onDuplicateDesign: (designId: string) => void;
  onRenameDesign: (designId: string, newTitle: string) => void;
  onToggleFavorite: (designId: string) => void;
  onToggleArchive: (designId: string) => void;
  onDeleteDesign: (designId: string) => void;
  onDuplicateTemplate: (templateId: string) => void;
  onRenameTemplate: (templateId: string, name: string, description: string) => void;
  onDeleteTemplate: (templateId: string) => void;
  onCreateCollection: (col: DesignCollection) => void;
  onRenameCollection: (collectionId: string, name: string, description: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onOpenBrandKits: () => void;
  onOpenWizard?: () => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const DesignHomeWorkspace: React.FC<DesignHomeWorkspaceProps> = ({
  designs,
  templates,
  collections,
  brandKits,
  projects,
  scripts,
  videoProjects,
  onOpenDesign,
  onCreateDesign,
  onDuplicateDesign,
  onRenameDesign,
  onToggleFavorite,
  onToggleArchive,
  onDeleteDesign,
  onDuplicateTemplate,
  onRenameTemplate,
  onDeleteTemplate,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onOpenBrandKits,
  onOpenWizard,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<HomeTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [collectionFilter, setCollectionFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'title' | 'size'>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modals
  const [showNewBlankModal, setShowNewBlankModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPresetId, setNewPresetId] = useState<DesignDimensionPresetId>('yt-thumbnail');
  const [customW, setCustomW] = useState(1200);
  const [customH, setCustomH] = useState(1200);
  const [newLanguage, setNewLanguage] = useState<ContentLanguage>('English');
  const [newProjectId, setNewProjectId] = useState<string>('');
  const [newCollectionId, setNewCollectionId] = useState<string>('');

  const [showFromContentModal, setShowFromContentModal] = useState(false);
  const [contentSourceTab, setContentSourceTab] = useState<'video' | 'script' | 'project'>('video');

  const [renameTarget, setRenameTarget] = useState<DesignProject | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<DesignProject | null>(null);

  const [showNewCollectionModal, setShowNewCollectionModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState<DesignCollection | null>(null);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  const [editingTemplate, setEditingTemplate] = useState<DesignTemplate | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplDesc, setTplDesc] = useState('');
  const [confirmDeleteCollectionId, setConfirmDeleteCollectionId] = useState<string | null>(null);
  const [confirmDeleteTemplateId, setConfirmDeleteTemplateId] = useState<string | null>(null);

  const jsonImportRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const active = designs.filter((d) => d.status !== 'archived');
    return {
      total: active.length,
      drafts: designs.filter((d) => d.status === 'draft' || d.status === 'in-progress').length,
      completed: designs.filter((d) => d.status === 'completed').length,
      favorites: active.filter((d) => d.isFavorite).length,
      archived: designs.filter((d) => d.status === 'archived').length,
      templates: templates.length,
    };
  }, [designs, templates.length]);

  const filteredDesigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = designs.filter((d) => {
      if (activeTab === 'archived') return d.status === 'archived';
      if (d.status === 'archived') return false;
      if (activeTab === 'drafts') return d.status === 'draft' || d.status === 'in-progress';
      if (activeTab === 'completed') return d.status === 'completed';
      if (activeTab === 'favorites') return Boolean(d.isFavorite);
      return true;
    });

    if (categoryFilter !== 'all') {
      list = list.filter((d) => d.category === categoryFilter);
    }
    if (collectionFilter !== 'all') {
      list = list.filter((d) => d.collectionId === collectionFilter);
    }
    if (q) {
      list = list.filter((d) => {
        const proj = projects.find((p) => p.id === d.projectId);
        return (
          d.title.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.platform.toLowerCase().includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q)) ||
          (proj?.title.toLowerCase().includes(q) ?? false)
        );
      });
    }

    const sorted = [...list].sort((a, b) => {
      if (activeTab === 'recent') {
        return (b.lastOpenedAt || b.updatedAt).localeCompare(a.lastOpenedAt || a.updatedAt);
      }
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'size') return b.width * b.height - a.width * a.height;
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
    return sorted;
  }, [activeTab, categoryFilter, collectionFilter, designs, projects, searchQuery, sortBy]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.platform.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, searchQuery, templates]);

  const handleCreateBlankSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const preset = getPresetById(newPresetId);
    const width = newPresetId === 'custom' ? Math.max(120, Math.min(4096, customW)) : preset.width;
    const height = newPresetId === 'custom' ? Math.max(120, Math.min(4096, customH)) : preset.height;
    const design = createBlankDesignProject({
      title: newTitle.trim() || `${preset.label} Design`,
      presetId: newPresetId,
      width,
      height,
      language: newLanguage,
      projectId: newProjectId || null,
      collectionId: newCollectionId || null,
    });
    onCreateDesign(design);
    setShowNewBlankModal(false);
    setNewTitle('');
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedDesignJson(text);
      onCreateDesign(imported);
      onNotify('Design imported', `"${imported.title}" opened in the canvas editor.`, 'success');
    } catch (err) {
      onNotify(
        'Import failed',
        err instanceof Error ? err.message : 'Invalid design JSON file.',
        'error'
      );
    }
  };

  const handleSaveCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = colName.trim();
    if (!trimmed) return;
    if (editingCollection) {
      onRenameCollection(editingCollection.id, trimmed, colDesc.trim());
    } else {
      const now = new Date().toISOString().slice(0, 10);
      onCreateCollection({
        id: createDesignId('dcol'),
        name: trimmed,
        description: colDesc.trim(),
        color: 'cyan',
        createdAt: now,
        updatedAt: now,
      });
    }
    setShowNewCollectionModal(false);
    setEditingCollection(null);
    setColName('');
    setColDesc('');
  };

  const handleSaveTemplateEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate || !tplName.trim()) return;
    onRenameTemplate(editingTemplate.id, tplName.trim(), tplDesc.trim());
    setEditingTemplate(null);
  };

  const formatDate = (iso?: string) => {
    if (!iso) return 'Recently';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const tabs: Array<{ id: HomeTab; label: string; count?: number }> = [
    { id: 'all', label: 'My Designs', count: stats.total },
    { id: 'recent', label: 'Recent' },
    { id: 'drafts', label: 'Drafts', count: stats.drafts },
    { id: 'completed', label: 'Completed', count: stats.completed },
    { id: 'favorites', label: 'Favorites', count: stats.favorites },
    { id: 'archived', label: 'Archived', count: stats.archived },
    { id: 'templates', label: 'Templates', count: stats.templates },
    { id: 'collections', label: 'Collections', count: collections.length },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Studio Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-cyan-600 dark:text-cyan-400">
            Visual Design Studio
          </p>
          <h1 className="mt-1 font-editorial text-2xl sm:text-3xl font-medium text-[var(--cf-text-primary)] tracking-tight">
            Design Studio
          </h1>
          <p className="mt-1 text-sm text-[var(--cf-text-secondary)] max-w-2xl">
            Create thumbnails, social graphics, story covers, and brand visuals on a live interactive canvas with real PNG, JPG, SVG, PDF, and JSON exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={jsonImportRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJsonFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => jsonImportRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-xs font-medium text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
            Import JSON
          </button>
          <button
            type="button"
            onClick={onOpenBrandKits}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-xs font-medium text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Palette className="w-3.5 h-3.5 text-[var(--cf-primary-text)]" />
            Brand Kits ({brandKits.length})
          </button>
          <button
            type="button"
            onClick={() => setShowFromContentModal(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            From Content
          </button>
          {onOpenWizard && (
            <button
              type="button"
              onClick={onOpenWizard}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[40px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${CREATIVE_ACCENT_TOKENS.pink.softSurface}`}
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              Guided Wizard
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewBlankModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Blank Design
          </button>
        </div>
      </div>

      {/* Quick Start Preset Strip */}
      <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
            Quick Start Canvas Formats
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className="text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            Browse all {templates.length} templates
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {(['yt-thumbnail', 'ig-square', 'ig-portrait', 'ig-story', 'tiktok-cover', 'linkedin-post'] as DesignDimensionPresetId[]).map(
            (pid) => {
              const preset = getPresetById(pid);
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => {
                    const created = createBlankDesignProject({ presetId: pid });
                    onCreateDesign(created);
                  }}
                  className="text-start p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--cf-text-primary)] group-hover:text-cyan-700 dark:group-hover:text-cyan-300 truncate">
                      {preset.label.replace(' Post', '').replace(' Channel', '')}
                    </span>
                    <Plus className="w-3.5 h-3.5 text-[var(--cf-text-muted)] group-hover:text-cyan-600 dark:group-hover:text-cyan-300 shrink-0" />
                  </div>
                  <p className="mt-1 text-[11px] font-mono text-[var(--cf-text-muted)]">
                    {preset.width}×{preset.height} · {preset.aspectRatioLabel}
                  </p>
                </button>
              );
            }
          )}
        </div>
      </div>

      {/* Workspace Navigation Tabs + Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[var(--cf-border-subtle)]">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'all') setCollectionFilter('all');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'border-[var(--cf-primary)] text-[var(--cf-text-primary)] bg-[var(--cf-bg-elevated)]'
                    : 'border-transparent text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">({tab.count})</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search, Filter, Sort, Grid/List Bar */}
        {activeTab !== 'collections' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--cf-text-muted)] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeTab === 'templates'
                    ? 'Search templates by format, platform, or tag...'
                    : 'Search designs by title, project, platform, or tag...'
                }
                className="w-full ps-9 pe-3 py-2 min-h-[40px] rounded-xl bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="px-3 py-2 min-h-[40px] rounded-xl bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
              >
                <option value="all">All Categories</option>
                {DESIGN_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {activeTab !== 'templates' && (
                <>
                  {collections.length > 0 && (
                    <select
                      value={collectionFilter}
                      onChange={(e) => setCollectionFilter(e.target.value)}
                      aria-label="Filter by collection"
                      className="px-3 py-2 min-h-[40px] rounded-xl bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
                    >
                      <option value="all">All Collections</option>
                      {collections.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'updated' | 'title' | 'size')}
                    aria-label="Sort designs"
                    className="px-3 py-2 min-h-[40px] rounded-xl bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
                  >
                    <option value="updated">Last Modified</option>
                    <option value="title">Title (A–Z)</option>
                    <option value="size">Canvas Resolution</option>
                  </select>

                  <div className="inline-flex rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-2 rounded-lg cursor-pointer transition-colors ${
                        viewMode === 'grid'
                          ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                          : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                      }`}
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      aria-label="List view"
                      className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-2 rounded-lg cursor-pointer transition-colors ${
                        viewMode === 'list'
                          ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                          : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* TAB: COLLECTIONS */}
      {activeTab === 'collections' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--cf-text-secondary)]">
              Organize visual assets into collections. Deleting a collection unlinks designs safely without deleting them.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingCollection(null);
                setColName('');
                setColDesc('');
                setShowNewCollectionModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              New Collection
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {collections.map((col) => {
              const count = designs.filter(
                (d) => d.collectionId === col.id && d.status !== 'archived'
              ).length;
              const isConfirmingDelete = confirmDeleteCollectionId === col.id;
              return (
                <div
                  key={col.id}
                  className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-base text-[var(--cf-text-primary)]">{col.name}</h3>
                      <span className="font-mono text-xs text-cyan-700 dark:text-cyan-300 shrink-0">
                        {count} designs
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                      {col.description || 'Custom visual asset collection.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--cf-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => {
                        setCollectionFilter(col.id);
                        setActiveTab('all');
                      }}
                      className="text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
                    >
                      View Designs
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCollection(col);
                          setColName(col.name);
                          setColDesc(col.description);
                          setShowNewCollectionModal(true);
                        }}
                        aria-label={`Edit ${col.name}`}
                        className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCollection(col.id);
                              setConfirmDeleteCollectionId(null);
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCollectionId(null)}
                            className="px-2 py-1 rounded-lg border border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-secondary)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCollectionId(col.id)}
                          aria-label={`Delete ${col.name}`}
                          className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'templates' ? (
        /* TAB: TEMPLATES */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTemplates.map((tpl) => {
            const isConfirmingTplDelete = confirmDeleteTemplateId === tpl.id;
            return (
              <div
                key={tpl.id}
                className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] overflow-hidden flex flex-col hover:border-[var(--cf-border-strong)] transition-colors"
              >
                <div className="aspect-[16/10] w-full border-b border-[var(--cf-border-subtle)]">
                  <DesignMiniPreview
                    width={tpl.width}
                    height={tpl.height}
                    background={tpl.background}
                    elements={tpl.elements}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--cf-text-muted)]">
                      <span>{tpl.category}</span>
                      <span>
                        {tpl.width}×{tpl.height}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-[var(--cf-text-primary)] line-clamp-1">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--cf-text-secondary)] line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => onCreateDesign(createDesignFromTemplate(tpl))}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
                    >
                      <LayoutTemplate className="w-3.5 h-3.5" />
                      Use Template
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateTemplate(tpl.id)}
                      title="Duplicate template"
                      className="p-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {!tpl.isBuiltIn && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTemplate(tpl);
                            setTplName(tpl.name);
                            setTplDesc(tpl.description);
                          }}
                          title="Edit custom template"
                          className="p-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {isConfirmingTplDelete ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTemplate(tpl.id);
                              setConfirmDeleteTemplateId(null);
                            }}
                            className="px-2 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTemplateId(tpl.id)}
                            title="Delete custom template"
                            className="p-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : filteredDesigns.length === 0 ? (
        /* EMPTY STATE */
        <div className="rounded-2xl border border-dashed border-[var(--cf-border-strong)] bg-[var(--cf-bg-elevated)] p-10 text-center">
          <Layers className="w-9 h-9 text-[var(--cf-text-muted)] mx-auto" />
          <h3 className="mt-3 text-base font-medium text-[var(--cf-text-primary)]">
            No designs match this view
          </h3>
          <p className="mt-1 text-xs text-[var(--cf-text-secondary)] max-w-md mx-auto">
            Start from a blank canvas, choose one of the 12 built-in editable templates, or generate a cover from an existing Video Project or Script.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setShowNewBlankModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New Blank Design
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('templates')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs font-medium text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Explore Templates
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* DESIGNS GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDesigns.map((d) => {
            const linkedProject = projects.find((p) => p.id === d.projectId);
            return (
              <div
                key={d.id}
                className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] overflow-hidden flex flex-col hover:border-[var(--cf-primary)]/50 transition-colors group"
              >
                <button
                  type="button"
                  onClick={() => onOpenDesign(d.id)}
                  className="aspect-[16/10] w-full border-b border-[var(--cf-border-subtle)] relative overflow-hidden cursor-pointer text-start"
                >
                  <DesignMiniPreview
                    width={d.width}
                    height={d.height}
                    background={d.background}
                    elements={d.elements}
                    thumbnailDataUrl={d.thumbnailDataUrl}
                  />
                  <span className="absolute bottom-2 end-2 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700/80 text-[10px] font-mono text-slate-100">
                    {d.width}×{d.height}
                  </span>
                </button>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenDesign(d.id)}
                        className="text-start text-sm font-semibold text-[var(--cf-text-primary)] group-hover:text-[var(--cf-primary-text)] transition-colors line-clamp-1 cursor-pointer"
                      >
                        {d.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(d.id)}
                        aria-label={d.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                        className={`inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-2 rounded-lg cursor-pointer shrink-0 ${
                          d.isFavorite
                            ? 'text-rose-500 dark:text-rose-400'
                            : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${d.isFavorite ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-[var(--cf-text-secondary)]">
                      {d.category} · <span className="capitalize">{d.status.replace('-', ' ')}</span>
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--cf-text-muted)]">
                      <span className="truncate">
                        {linkedProject ? linkedProject.title : d.platform}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {formatDate(d.updatedAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-2.5 border-t border-[var(--cf-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => onOpenDesign(d.id)}
                      className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-primary)] hover:border-[var(--cf-primary)] hover:text-white text-xs font-medium text-[var(--cf-text-primary)] transition-colors cursor-pointer"
                    >
                      Open Editor
                    </button>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRenameTarget(d);
                          setRenameValue(d.title);
                        }}
                        aria-label={`Rename ${d.title}`}
                        title="Rename design"
                        className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicateDesign(d.id)}
                        aria-label={`Duplicate ${d.title}`}
                        title="Duplicate design"
                        className="inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleArchive(d.id)}
                        title={d.status === 'archived' ? 'Restore from archive' : 'Archive design'}
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-amber-600 dark:hover:text-amber-300 hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                      >
                        {d.status === 'archived' ? (
                          <RotateCcw className="w-3.5 h-3.5" />
                        ) : (
                          <Archive className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(d)}
                        title="Delete design"
                        className="p-1.5 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* DESIGNS LIST VIEW */
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] divide-y divide-[var(--cf-border-subtle)] overflow-hidden">
          {filteredDesigns.map((d) => {
            const linkedProject = projects.find((p) => p.id === d.projectId);
            return (
              <div
                key={d.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--cf-bg-hover)] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenDesign(d.id)}
                    className="w-24 h-14 rounded-lg border border-[var(--cf-border-subtle)] overflow-hidden shrink-0 cursor-pointer"
                  >
                    <DesignMiniPreview
                      width={d.width}
                      height={d.height}
                      background={d.background}
                      elements={d.elements}
                      thumbnailDataUrl={d.thumbnailDataUrl}
                    />
                  </button>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenDesign(d.id)}
                      className="text-sm font-semibold text-[var(--cf-text-primary)] hover:text-[var(--cf-primary-text)] truncate block cursor-pointer"
                    >
                      {d.title}
                    </button>
                    <p className="text-xs text-[var(--cf-text-secondary)] truncate mt-0.5">
                      {d.category} · <span className="font-mono">{d.width}×{d.height}</span> ·{' '}
                      {linkedProject ? linkedProject.title : d.platform} · {formatDate(d.updatedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenDesign(d.id)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-primary)] hover:border-[var(--cf-primary)] hover:text-white text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(d.id)}
                    className={`p-2 rounded-lg cursor-pointer ${
                      d.isFavorite
                        ? 'text-rose-500 dark:text-rose-400'
                        : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${d.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateDesign(d.id)}
                    className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(d)}
                    className="p-2 rounded-lg text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: New Blank Design */}
      <ModalDialog
        isOpen={showNewBlankModal}
        title="Create Blank Design"
        subtitle="Select a social, video, or custom canvas dimension preset to start editing."
        onClose={() => setShowNewBlankModal(false)}
        size="lg"
      >
        <form onSubmit={handleCreateBlankSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5">
              Design Title
            </label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Episode 12 YouTube Thumbnail"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-sm text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5">
              Canvas Dimension Preset ({DESIGN_DIMENSION_PRESETS.length} formats)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pe-1">
              {DESIGN_DIMENSION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setNewPresetId(preset.id);
                    if (preset.id !== 'custom') {
                      setCustomW(preset.width);
                      setCustomH(preset.height);
                    }
                  }}
                  className={`text-start px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                    newPresetId === preset.id
                      ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)] text-[var(--cf-text-primary)]'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)]'
                  }`}
                >
                  <div className="font-medium text-[var(--cf-text-primary)]">{preset.label}</div>
                  <div className="font-mono text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    {preset.id === 'custom'
                      ? 'Custom W × H'
                      : `${preset.width} × ${preset.height}px (${preset.aspectRatioLabel})`}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {newPresetId === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  Width (px)
                </label>
                <input
                  type="number"
                  min={120}
                  max={4096}
                  value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value) || 1200)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-sm text-[var(--cf-text-primary)] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                  Height (px)
                </label>
                <input
                  type="number"
                  min={120}
                  max={4096}
                  value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value) || 1200)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-sm text-[var(--cf-text-primary)] font-mono"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                Language / Script
              </label>
              <select
                value={newLanguage}
                onChange={(e) => setNewLanguage(e.target.value as ContentLanguage)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
              >
                <option value="English">English (LTR)</option>
                <option value="Arabic">Arabic (RTL — عربي)</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                Link Project
              </label>
              <select
                value={newProjectId}
                onChange={(e) => setNewProjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
              >
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cf-text-secondary)] mb-1">
                Collection
              </label>
              <select
                value={newCollectionId}
                onChange={(e) => setNewCollectionId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
              >
                <option value="">Uncategorized</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNewBlankModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs font-medium text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              Create & Open Canvas
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Create Design From Content (Video / Script / Studio Project) */}
      <ModalDialog
        isOpen={showFromContentModal}
        title="Create Visual From Existing Content"
        subtitle="Generate a pre-linked thumbnail, social graphic, or promotional visual directly from your CreatorFlow workspace."
        onClose={() => setShowFromContentModal(false)}
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--cf-border-subtle)] pb-2">
            <button
              type="button"
              onClick={() => setContentSourceTab('video')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                contentSourceTab === 'video'
                  ? 'bg-[var(--cf-primary)] text-white'
                  : 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              Video Projects ({videoProjects.length})
            </button>
            <button
              type="button"
              onClick={() => setContentSourceTab('script')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                contentSourceTab === 'script'
                  ? 'bg-[var(--cf-primary)] text-white'
                  : 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Scripts ({scripts.length})
            </button>
            <button
              type="button"
              onClick={() => setContentSourceTab('project')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                contentSourceTab === 'project'
                  ? 'bg-[var(--cf-primary)] text-white'
                  : 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              Studio Projects ({projects.length})
            </button>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
            {contentSourceTab === 'video' &&
              (videoProjects.length === 0 ? (
                <p className="text-xs text-[var(--cf-text-muted)] py-6 text-center">
                  No Video Studio projects yet.
                </p>
              ) : (
                videoProjects.map((vp) => (
                  <div
                    key={vp.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--cf-text-primary)] truncate">
                        {vp.title}
                      </p>
                      <p className="text-xs text-[var(--cf-text-secondary)]">
                        {vp.platform} · {vp.aspectRatio} · {vp.scenes.length} scenes
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onCreateDesign(createDesignFromVideoProject(vp));
                        setShowFromContentModal(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25 shrink-0 cursor-pointer transition-colors"
                    >
                      Create Thumbnail
                    </button>
                  </div>
                ))
              ))}

            {contentSourceTab === 'script' &&
              (scripts.length === 0 ? (
                <p className="text-xs text-[var(--cf-text-muted)] py-6 text-center">
                  No Script Studio scripts yet.
                </p>
              ) : (
                scripts.map((sc) => (
                  <div
                    key={sc.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--cf-text-primary)] truncate">
                        {sc.title}
                      </p>
                      <p className="text-xs text-[var(--cf-text-secondary)]">
                        {sc.platform} · {sc.language} · {sc.sections.length} sections
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onCreateDesign(createDesignFromScript(sc));
                        setShowFromContentModal(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25 shrink-0 cursor-pointer transition-colors"
                    >
                      Create Visual
                    </button>
                  </div>
                ))
              ))}

            {contentSourceTab === 'project' &&
              projects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--cf-text-primary)] truncate">
                      {proj.title}
                    </p>
                    <p className="text-xs text-[var(--cf-text-secondary)]">
                      {proj.primaryPlatform} · {proj.aspectRatio} · {proj.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const created = {
                        ...createDesignFromStudioProject(proj),
                        id: createDesignId('des'),
                        title: `${proj.title} — Promo Visual`,
                      };
                      onCreateDesign(created);
                      setShowFromContentModal(false);
                    }}
                    className="px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25 shrink-0 cursor-pointer transition-colors"
                  >
                    Create Promo
                  </button>
                </div>
              ))}
          </div>
        </div>
      </ModalDialog>

      {/* Modal: Rename Design */}
      <ModalDialog
        isOpen={Boolean(renameTarget)}
        title="Rename Design"
        onClose={() => setRenameTarget(null)}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (renameTarget && renameValue.trim()) {
              onRenameDesign(renameTarget.id, renameValue.trim());
              setRenameTarget(null);
            }
          }}
          className="space-y-4"
        >
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-sm text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            required
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              className="px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              Save Title
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Delete Design Confirmation */}
      <ModalDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Design"
        subtitle="This permanently removes the design canvas and its local snapshots. Linked Projects, Scripts, and Videos are not deleted."
        onClose={() => setDeleteTarget(null)}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--cf-text-secondary)]">
            Delete <strong className="text-[var(--cf-text-primary)]">{deleteTarget?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (deleteTarget) {
                  onDeleteDesign(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              Delete Design
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Modal: Create / Edit Collection */}
      <ModalDialog
        isOpen={showNewCollectionModal}
        title={editingCollection ? 'Edit Collection' : 'New Design Collection'}
        onClose={() => setShowNewCollectionModal(false)}
        size="sm"
      >
        <form onSubmit={handleSaveCollection} className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">
              Collection Name
            </label>
            <input
              type="text"
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              required
              placeholder="e.g. Launch Campaign Visuals"
              className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-sm text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={colDesc}
              onChange={(e) => setColDesc(e.target.value)}
              placeholder="Optional description..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowNewCollectionModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              {editingCollection ? 'Update' : 'Create Collection'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Edit Custom Template */}
      <ModalDialog
        isOpen={Boolean(editingTemplate)}
        title="Edit Custom Template"
        onClose={() => setEditingTemplate(null)}
        size="sm"
      >
        <form onSubmit={handleSaveTemplateEdit} className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">
              Template Name
            </label>
            <input
              type="text"
              value={tplName}
              onChange={(e) => setTplName(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-sm text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--cf-text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={tplDesc}
              onChange={(e) => setTplDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingTemplate(null)}
              className="px-4 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              Save Template
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
