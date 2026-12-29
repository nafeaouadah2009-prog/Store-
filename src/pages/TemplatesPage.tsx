import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  Eye,
  FileText,
  LayoutGrid,
  LayoutTemplate,
  Layers,
  List,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  PageId,
  TemplateItem,
  ViewStateMode,
} from '../types/creatorflow';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  ModalDialog,
  PageHeader,
  SearchInput,
  SegmentedControl,
} from '../components/ui';
import { STUDIO_TOKENS } from '../styles/designTokens';
import { useI18n } from '../i18n';

interface TemplatesPageProps {
  templates: TemplateItem[];
  onUseTemplate: (template: TemplateItem) => void;
  onNavigate: (page: PageId) => void;
  viewState: ViewStateMode;
  onResetViewState: () => void;
}

type TemplateSortOption = 'default' | 'title-asc' | 'scenes-desc' | 'scenes-asc';
type TemplateLayoutMode = 'grid' | 'list';

function AspectRatioFrame({ ratio, compact = false }: { ratio: string; compact?: boolean }) {
  const dims =
    ratio === '9:16'
      ? compact
        ? 'w-4 h-6'
        : 'w-5 h-8'
      : ratio === '1:1'
      ? compact
        ? 'w-5 h-5'
        : 'w-7 h-7'
      : ratio === '4:5'
      ? compact
        ? 'w-5 h-6'
        : 'w-6 h-7'
      : compact
      ? 'w-7 h-4'
      : 'w-9 h-5';

  return (
    <div
      aria-hidden="true"
      className="flex h-10 w-12 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]"
    >
      <div
        className={`${dims} rounded-[3px] border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)]`}
      />
    </div>
  );
}

export const TemplatesPage: React.FC<TemplatesPageProps> = ({
  templates,
  onUseTemplate,
  onNavigate,
  viewState,
  onResetViewState,
}) => {
  const { isRtl, formatNumber } = useI18n();
  const [selectedCategory, setSelectedCategory] = useState<'All' | TemplateItem['category']>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<TemplateSortOption>('default');
  const [layoutMode, setLayoutMode] = useState<TemplateLayoutMode>('grid');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(templates[0]?.id || '');
  const [confirmTemplate, setConfirmTemplate] = useState<TemplateItem | null>(null);

  // Derive ONLY actual categories present in the templates dataset (no fabricated categories)
  const categorySummaries = useMemo(() => {
    const counts = new Map<TemplateItem['category'], number>();
    for (const tpl of templates) {
      counts.set(tpl.category, (counts.get(tpl.category) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([category, count]) => ({
      category,
      count,
    }));
  }, [templates]);

  const workspaceStats = useMemo(() => {
    const platforms = new Set(templates.map((t) => t.platform));
    const sceneCounts = templates.map((t) => t.sceneCount);
    const minScenes = sceneCounts.length > 0 ? Math.min(...sceneCounts) : 0;
    const maxScenes = sceneCounts.length > 0 ? Math.max(...sceneCounts) : 0;
    return {
      totalCount: templates.length,
      categoryCount: categorySummaries.length,
      platformCount: platforms.size,
      sceneRangeLabel:
        sceneCounts.length === 0
          ? '0'
          : minScenes === maxScenes
          ? `${minScenes} scenes`
          : `${minScenes}–${maxScenes} scenes`,
    };
  }, [templates, categorySummaries]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = templates.filter((tpl) => {
      const matchesCat = selectedCategory === 'All' || tpl.category === selectedCategory;
      const matchesQuery =
        !q ||
        tpl.title.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.platform.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.contentFormat.toLowerCase().includes(q) ||
        tpl.intendedUse.toLowerCase().includes(q) ||
        tpl.projectType.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });

    if (sortBy === 'title-asc') {
      return [...matched].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'scenes-desc') {
      return [...matched].sort((a, b) => b.sceneCount - a.sceneCount);
    }
    if (sortBy === 'scenes-asc') {
      return [...matched].sort((a, b) => a.sceneCount - b.sceneCount);
    }
    return matched;
  }, [templates, selectedCategory, searchQuery, sortBy]);

  const activeTemplate =
    filteredTemplates.find((t) => t.id === selectedTemplateId) ||
    filteredTemplates[0] ||
    null;

  const hasActiveFilters = selectedCategory !== 'All' || searchQuery.trim().length > 0 || sortBy !== 'default';

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setSortBy('default');
  };

  const handleConfirmApply = () => {
    if (!confirmTemplate) return;
    const target = confirmTemplate;
    setConfirmTemplate(null);
    onUseTemplate(target);
  };

  if (viewState === 'loading') {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (viewState === 'error') {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <ErrorState
          title="Template Blueprints Unavailable"
          message="Simulated error state verifying template gallery resilience."
          onRetry={onResetViewState}
        />
      </div>
    );
  }

  if (viewState === 'empty' || templates.length === 0) {
    return (
      <div data-cf-ui="true" className="space-y-6 cf-animate-in">
        <EmptyState
          icon={<LayoutTemplate className="h-5 w-5" />}
          title="No Production Templates Loaded"
          description="Restore the default CreatorFlow blueprint library to initialize new projects from pre-configured studio structures."
          actionLabel="Load Default Templates"
          onAction={onResetViewState}
        />
      </div>
    );
  }

  return (
    <div data-cf-ui="true" className="space-y-6 cf-animate-in">
      {/* Page Header */}
      <PageHeader
        eyebrow={
          <>
            <LayoutTemplate className="h-3.5 w-3.5" />
            <span>
              {isRtl
                ? 'مخططات المشاريع الكاملة · بدء مشروع جديد فوراً'
                : 'Project Blueprints · Instant Project Initialization'}
            </span>
          </>
        }
        title={isRtl ? 'قوالب المشاريع والسيناريو' : 'Studio Templates'}
        subtitle={
          isRtl
            ? 'اختر مخطط مشروع جاهز لإنشاء مشروع كامل بنص افتتاحي ومشاهد مبدئية (ولقوالب النصوص أو التصاميم أو الفيديو افتح الاستوديو المخصص).'
            : 'Select a full-project blueprint to start a new project with pre-configured aspect ratio, opening hook, and storyboard scenes.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('script-studio')}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <FileText className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
              <span>{isRtl ? 'قوالب النصوص' : 'Script Studio'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('productivity')}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Layers className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
              <span>{isRtl ? 'سير العمل' : 'Productivity Workflows'}</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
            </button>
          </div>
        }
      />

      {/* Real Library Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className={`${STUDIO_TOKENS.surfacePrimary} px-4 py-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'المخططات المتاحة' : 'Available Blueprints'}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--cf-text-primary)]">
            {formatNumber(workspaceStats.totalCount)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)] tabular-nums">
            {isRtl ? `${formatNumber(filteredTemplates.length)} معروض حالياً` : `${filteredTemplates.length} shown now`}
          </p>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} px-4 py-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'الفئات' : 'Categories'}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--cf-text-primary)]">
            {formatNumber(workspaceStats.categoryCount)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)]">
            {isRtl ? 'أنماط محتوى مغطاة' : 'Content formats covered'}
          </p>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} px-4 py-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'المنصات المستهدفة' : 'Target Platforms'}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--cf-text-primary)]">
            {formatNumber(workspaceStats.platformCount)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)]">
            {isRtl ? 'نسب أبعاد أصلية' : 'Native aspect ratios'}
          </p>
        </div>

        <div className={`${STUDIO_TOKENS.surfacePrimary} px-4 py-3.5`}>
          <p className="text-[11px] font-medium text-[var(--cf-text-muted)]">
            {isRtl ? 'بنية المشاهد' : 'Scene Structure'}
          </p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[var(--cf-text-primary)]">
            {workspaceStats.sceneRangeLabel}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--cf-text-muted)]">
            {isRtl ? 'جاهزة في كل مخطط' : 'Pre-built per blueprint'}
          </p>
        </div>
      </div>

      {/* Search, Sort, View Mode & Category Toolbar */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3.5`}>
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex-1 min-w-0">
            <SearchInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder={isRtl ? 'ابحث في القوالب حسب العنوان أو المنصة أو النوع...' : 'Search blueprints by title, platform, format, or use case...'}
              aria-label={isRtl ? 'بحث في القوالب' : 'Search templates'}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label htmlFor="templates-sort-select" className="sr-only">
              {isRtl ? 'ترتيب القوالب' : 'Sort templates'}
            </label>
            <select
              id="templates-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TemplateSortOption)}
              className={STUDIO_TOKENS.selectField}
              aria-label={isRtl ? 'ترتيب القوالب' : 'Sort templates'}
            >
              <option value="default">{isRtl ? 'الترتيب: الافتراضي' : 'Sort: Default Order'}</option>
              <option value="title-asc">{isRtl ? 'الترتيب: أبجدياً' : 'Sort: Title (A–Z)'}</option>
              <option value="scenes-desc">{isRtl ? 'الترتيب: الأكثر مشاهد' : 'Sort: Most Scenes'}</option>
              <option value="scenes-asc">{isRtl ? 'الترتيب: الأقل مشاهد' : 'Sort: Fewest Scenes'}</option>
            </select>

            <SegmentedControl<TemplateLayoutMode>
              ariaLabel={isRtl ? 'طريقة عرض القوالب' : 'Template view layout'}
              value={layoutMode}
              onChange={setLayoutMode}
              options={[
                {
                  value: 'grid',
                  label: isRtl ? 'شبكة' : 'Grid',
                  icon: <LayoutGrid className="h-3.5 w-3.5" />,
                },
                {
                  value: 'list',
                  label: isRtl ? 'قائمة' : 'List',
                  icon: <List className="h-3.5 w-3.5" />,
                },
              ]}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className={STUDIO_TOKENS.btnGhost}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isRtl ? 'إعادة ضبط' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Category Filters (only real categories present in data) */}
        <div
          role="tablist"
          aria-label="Filter templates by category"
          className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-[var(--cf-border-subtle)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => setSelectedCategory('All')}
            className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
              selectedCategory === 'All'
                ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)]'
                : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] border border-transparent'
            }`}
          >
            <span>All</span>
            <span className="tabular-nums opacity-75">({templates.length})</span>
          </button>

          {categorySummaries.map(({ category, count }) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-md)] px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                  active
                    ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)]'
                    : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] border border-transparent'
                }`}
              >
                <span>{category}</span>
                <span className="tabular-nums opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content: Templates Gallery/List + Blueprint Inspector */}
      {filteredTemplates.length === 0 ? (
        <div className={`${STUDIO_TOKENS.surfacePrimary} px-6 py-12 text-center space-y-3`}>
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-muted)]">
            <LayoutTemplate className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
              {isRtl ? 'لم يتم العثور على قوالب مطابقة' : 'No matching blueprints found'}
            </h3>
            <p className="mx-auto max-w-md text-xs text-[var(--cf-text-muted)] leading-relaxed">
              {isRtl
                ? 'لا توجد قوالب تطابق بحثك أو التصنيف المحدد حالياً.'
                : `No templates match ${searchQuery.trim() ? `"${searchQuery.trim()}"` : 'the current filter'}${selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}. Try clearing your search or switching back to all categories.`}
            </p>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={handleResetFilters}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isRtl ? 'إعادة ضبط البحث والفلاتر' : 'Reset Search &amp; Filters'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Templates List / Grid */}
          <div
            className={
              layoutMode === 'grid'
                ? 'lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4'
                : 'lg:col-span-8 space-y-3'
            }
          >
            {filteredTemplates.map((tpl) => {
              const isSelected = activeTemplate?.id === tpl.id;

              if (layoutMode === 'list') {
                return (
                  <article
                    key={tpl.id}
                    data-template-card="true"
                    onClick={() => setSelectedTemplateId(tpl.id)}
                    className={`rounded-[var(--cf-radius-lg)] border p-4 transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? 'border-[var(--cf-primary)] bg-[var(--cf-bg-elevated)] shadow-[var(--cf-shadow-sm)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-border-default)] hover:bg-[var(--cf-bg-surface)]'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <AspectRatioFrame ratio={tpl.aspectRatio} compact />
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                            <span className="font-medium text-[var(--cf-accent-text)]">
                              {tpl.category}
                            </span>
                            <span className="text-[var(--cf-text-subtle)]">·</span>
                            <span className="font-mono tabular-nums text-[var(--cf-text-muted)]">
                              {tpl.aspectRatio}
                            </span>
                            <span className="text-[var(--cf-text-subtle)]">·</span>
                            <span className="font-mono tabular-nums text-[var(--cf-text-muted)]">
                              {tpl.targetDuration}
                            </span>
                            <span className="text-[var(--cf-text-subtle)]">·</span>
                            <span className="font-mono tabular-nums text-[var(--cf-text-muted)]">
                              {tpl.sceneCount} scenes
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] leading-snug">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTemplateId(tpl.id);
                              }}
                              aria-pressed={isSelected}
                              className="text-start hover:text-[var(--cf-primary-text)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] rounded-[var(--cf-radius-xs)]"
                            >
                              {tpl.title}
                            </button>
                          </h3>
                          <p className="text-xs text-[var(--cf-text-secondary)] line-clamp-2 leading-relaxed">
                            {tpl.description}
                          </p>
                          <p className="text-[11px] text-[var(--cf-text-muted)]">
                            {tpl.platform} · {tpl.contentFormat} · {tpl.intendedUse}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 sm:ms-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTemplateId(tpl.id);
                            setConfirmTemplate(tpl);
                          }}
                          className={STUDIO_TOKENS.btnPrimary}
                        >
                          <span>Preview &amp; Use</span>
                          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={tpl.id}
                  data-template-card="true"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`rounded-[var(--cf-radius-lg)] border p-5 flex flex-col justify-between transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? 'border-[var(--cf-primary)] bg-[var(--cf-bg-elevated)] shadow-[var(--cf-shadow-sm)]'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-border-default)] hover:bg-[var(--cf-bg-surface)]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3.5">
                      <AspectRatioFrame ratio={tpl.aspectRatio} />
                      <div className="text-end min-w-0">
                        <p className="text-[11px] font-medium text-[var(--cf-accent-text)] truncate">
                          {tpl.category}
                        </p>
                        <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                          {tpl.aspectRatio} · {tpl.targetDuration}
                        </p>
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-[var(--cf-text-primary)] leading-snug">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTemplateId(tpl.id);
                        }}
                        aria-pressed={isSelected}
                        className="text-start hover:text-[var(--cf-primary-text)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] rounded-[var(--cf-radius-xs)]"
                      >
                        {tpl.title}
                      </button>
                    </h3>
                    <p className="mt-1.5 text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                      {tpl.description}
                    </p>

                    <div className="mt-4 pt-3 border-t border-[var(--cf-border-subtle)] space-y-1 text-[11px] text-[var(--cf-text-muted)]">
                      <p>
                        <span className="text-[var(--cf-text-primary)] font-medium">{tpl.platform}</span>
                        {' · '}
                        <span>{tpl.contentFormat}</span>
                      </p>
                      <p className="leading-relaxed">
                        Best for: <span className="text-[var(--cf-text-secondary)]">{tpl.intendedUse}</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
                      {tpl.sceneCount} storyboard scenes
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedTemplateId(tpl.id);
                        setConfirmTemplate(tpl);
                      }}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      <span>Use Template</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Blueprint Specification Inspector */}
          <aside
            aria-label="Blueprint specification inspector"
            className={`lg:col-span-4 lg:sticky lg:top-20 ${STUDIO_TOKENS.surfacePrimary} p-5 space-y-5`}
          >
            {activeTemplate ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--cf-primary-text)]">
                      Blueprint Inspector
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-[var(--cf-text-primary)] leading-snug">
                      {activeTemplate.title}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--cf-text-muted)]">
                      {activeTemplate.category} · {activeTemplate.platform}
                    </p>
                  </div>
                  <AspectRatioFrame ratio={activeTemplate.aspectRatio} />
                </div>

                {/* Spec Grid */}
                <div className="grid grid-cols-2 gap-3 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 text-xs">
                  <div>
                    <span className="block text-[11px] text-[var(--cf-text-muted)]">Aspect Ratio</span>
                    <span className="mt-0.5 block font-mono font-semibold tabular-nums text-[var(--cf-text-primary)]">
                      {activeTemplate.aspectRatio}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[var(--cf-text-muted)]">Target Duration</span>
                    <span className="mt-0.5 block font-mono font-semibold tabular-nums text-[var(--cf-accent-text)]">
                      {activeTemplate.targetDuration}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[var(--cf-text-muted)]">Project Type</span>
                    <span className="mt-0.5 block font-semibold text-[var(--cf-text-primary)]">
                      {activeTemplate.projectType}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[var(--cf-text-muted)]">Default Scenes</span>
                    <span className="mt-0.5 block font-mono font-semibold tabular-nums text-[var(--cf-success-text)]">
                      {activeTemplate.sceneCount} scenes
                    </span>
                  </div>
                </div>

                {/* Opening Hook Preview */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--cf-text-primary)]">
                    Pre-Configured Opening Hook
                  </span>
                  <blockquote className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3.5 text-xs italic leading-relaxed text-[var(--cf-text-secondary)]">
                    &ldquo;{activeTemplate.sampleHook}&rdquo;
                  </blockquote>
                </div>

                {/* Workflow Integration Path */}
                <div className="space-y-2 text-xs">
                  <span className="block font-semibold text-[var(--cf-text-primary)]">
                    Included Studio Initialization
                  </span>
                  <ul className="space-y-2 text-[var(--cf-text-secondary)]">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--cf-success)] shrink-0 mt-0.5" />
                      <span>
                        Creates a <strong className="text-[var(--cf-text-primary)]">new project</strong> configured for {activeTemplate.platform} ({activeTemplate.aspectRatio}) without modifying existing projects.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <FileText className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0 mt-0.5" />
                      <span>
                        Pre-populates Script Studio with the opening hook and structured beat outline.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Clapperboard className="h-3.5 w-3.5 text-[var(--cf-accent)] shrink-0 mt-0.5" />
                      <span>
                        Initializes {activeTemplate.sceneCount} storyboard scenes ready to refine in Video Studio.
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => setConfirmTemplate(activeTemplate)}
                    className={`${STUDIO_TOKENS.btnPrimary} w-full`}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Preview &amp; Initialize Project</span>
                  </button>
                  <p className="text-[11px] text-center text-[var(--cf-text-muted)]">
                    Opens a confirmation preview before creating the new project.
                  </p>
                </div>
              </>
            ) : null}
          </aside>
        </div>
      )}

      {/* Cross-link Banner to Productivity & Workflow Templates */}
      <div className={`${STUDIO_TOKENS.surfaceSubtle} px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div className="flex items-start sm:items-center gap-2.5 text-xs text-[var(--cf-text-secondary)]">
          <Layers className="h-4 w-4 text-[var(--cf-accent-text)] shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Need repeatable task checklists, weekly publishing routines, campaign templates, or repurposing workflows?
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('productivity')}
          className={`${STUDIO_TOKENS.btnTertiary} self-start sm:self-auto`}
        >
          <span>Open Productivity Templates</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </button>
      </div>

      {/* Preview & Confirm Application Modal */}
      <ModalDialog
        isOpen={Boolean(confirmTemplate)}
        onClose={() => setConfirmTemplate(null)}
        title={
          confirmTemplate
            ? isRtl
              ? `إنشاء مشروع من "${confirmTemplate.title}"`
              : `Create Project from "${confirmTemplate.title}"`
            : isRtl
              ? 'استخدام القالب'
              : 'Use Template'
        }
        subtitle={
          confirmTemplate
            ? `${confirmTemplate.category} · ${confirmTemplate.platform} · ${confirmTemplate.contentFormat}`
            : undefined
        }
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmTemplate(null)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              {isRtl ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleConfirmApply}
              className={STUDIO_TOKENS.btnPrimary}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{isRtl ? 'إنشاء مشروع من القالب' : 'Create Project from Template'}</span>
            </button>
          </div>
        }
      >
        {confirmTemplate && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-xs">
              <div>
                <span className="block text-[11px] text-[var(--cf-text-muted)]">{isRtl ? 'المنصة' : 'Platform'}</span>
                <span className="font-semibold text-[var(--cf-text-primary)]">{confirmTemplate.platform}</span>
              </div>
              <div>
                <span className="block text-[11px] text-[var(--cf-text-muted)]">{isRtl ? 'الأبعاد' : 'Aspect Ratio'}</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--cf-text-primary)]">
                  {confirmTemplate.aspectRatio}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[var(--cf-text-muted)]">{isRtl ? 'المدة' : 'Duration'}</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--cf-accent-text)]">
                  {confirmTemplate.targetDuration}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-[var(--cf-text-muted)]">{isRtl ? 'المشاهد' : 'Scenes'}</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--cf-success-text)]">
                  {formatNumber(confirmTemplate.sceneCount)} {isRtl ? 'مشاهد' : 'scenes'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-text-primary)]">
                <Eye className="h-3.5 w-3.5 text-[var(--cf-primary)]" />
                <span>{isRtl ? 'معاينة الافتتاحية' : 'Opening Hook Preview'}</span>
              </div>
              <p className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-xs italic leading-relaxed text-[var(--cf-text-secondary)]">
                &ldquo;{confirmTemplate.sampleHook}&rdquo;
              </p>
            </div>

            <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-3 text-xs text-[var(--cf-success-text)] flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {isRtl ? (
                  <>
                    <strong>إنشاء آمن دون استبدال:</strong> سيؤدي استخدام هذا المخطط إلى إنشاء مشروع جديد في مساحة عملك وفتحه في استوديو النصوص دون التأثير على مشاريعك الحالية.
                  </>
                ) : (
                  <>
                    <strong>Non-destructive creation:</strong> Applying this blueprint creates a brand-new project in your workspace and opens it in Script Studio. None of your existing projects or original template blueprints will be overwritten.
                  </>
                )}
              </p>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
