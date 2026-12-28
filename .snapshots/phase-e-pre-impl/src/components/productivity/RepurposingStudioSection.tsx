import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  GitCompare,
  Layers,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ContentLanguage,
  CreatorCampaign,
  CrossPlatformTarget,
  DesignProject,
  MediaAsset,
  PlatformAdaptationVariant,
  Project,
  RepurposeTargetFormat,
  RepurposedContentItem,
  ReviewContentItem,
  StudioScript,
  UserSettings,
  VideoProductionProject,
} from '../../types/creatorflow';
import {
  CROSS_PLATFORM_TARGETS,
  REPURPOSE_FORMAT_META,
  createProductivityId,
  createRepurposedItemFromAi,
  exportRepurposedContentJson,
  exportRepurposedContentMarkdown,
  extractRepurposeSources,
  validatePlatformAdaptationVariant,
} from '../../utils/productivityUtils';
import {
  requestAiContentRepurpose,
  requestAiPlatformAdaptation,
} from '../../services/aiClientService';
import { Alert } from '../ui/FeedbackPrimitives';
import { StatusBadge } from '../ui/DataDisplay';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface RepurposingStudioSectionProps {
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  designs: DesignProject[];
  mediaAssets: MediaAsset[];
  reviewItems: ReviewContentItem[];
  projects: Project[];
  campaigns: CreatorCampaign[];
  repurposedItems: RepurposedContentItem[];
  settings: UserSettings;
  onUpsertRepurposedItem: (item: RepurposedContentItem) => void;
  onDeleteRepurposedItem: (id: string) => void;
}

function downloadTextFile(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export const RepurposingStudioSection: React.FC<RepurposingStudioSectionProps> = ({
  scripts,
  videoProjects,
  designs,
  mediaAssets,
  reviewItems,
  projects,
  campaigns,
  repurposedItems,
  settings,
  onUpsertRepurposedItem,
  onDeleteRepurposedItem,
}) => {
  const sources = useMemo(
    () =>
      extractRepurposeSources({
        scripts,
        videoProjects,
        designs,
        assets: mediaAssets,
        reviewItems,
        projects,
      }),
    [scripts, videoProjects, designs, mediaAssets, reviewItems, projects]
  );

  const [selectedSourceKey, setSelectedSourceKey] = useState<string>(
    sources[0] ? `${sources[0].sourceType}::${sources[0].sourceId}` : ''
  );
  const [targetFormat, setTargetFormat] =
    useState<RepurposeTargetFormat>('short-video-script');
  const [tone, setTone] = useState('Clear, Practical & Engaging');
  const [language, setLanguage] = useState<ContentLanguage>(
    settings.localization?.language === 'ar-SA' ? 'Arabic' : 'English'
  );
  const [instructions, setInstructions] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');

  // Draft editing state (never modifies source)
  const [activeItem, setActiveItem] = useState<RepurposedContentItem | null>(
    repurposedItems[0] || null
  );
  const [compareOpen, setCompareOpen] = useState(false);

  // Cross-platform adaptation state (9 platforms)
  const [selectedPlatforms, setSelectedPlatforms] = useState<CrossPlatformTarget[]>([
    'Instagram',
    'TikTok',
    'LinkedIn',
    'X',
  ]);
  const [activePlatformTab, setActivePlatformTab] =
    useState<CrossPlatformTarget>('Instagram');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isAdapting, setIsAdapting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const selectedSource = useMemo(
    () =>
      sources.find((s) => `${s.sourceType}::${s.sourceId}` === selectedSourceKey) ||
      sources[0],
    [sources, selectedSourceKey]
  );

  const handleGenerateRepurpose = async () => {
    if (!selectedSource) {
      setErrorMsg(
        'Create or select a Script, Video, Design, Project, or Media source first.'
      );
      return;
    }
    setErrorMsg(null);
    setStatusNotice(null);
    setIsGenerating(true);

    try {
      const res = await requestAiContentRepurpose({
        sourceType: selectedSource.sourceType,
        sourceTitle: selectedSource.title,
        sourceContent: selectedSource.bodyText,
        targetFormat,
        tone,
        language,
        additionalInstructions: instructions.trim() || undefined,
        model: settings.ai?.preferredModel,
      });

      const created = createRepurposedItemFromAi({
        source: { ...selectedSource, language },
        targetFormat,
        tone,
        ai: res,
        campaignId: selectedCampaignId || null,
      });

      if (
        activeItem &&
        activeItem.sourceId === selectedSource.sourceId &&
        activeItem.targetFormat === targetFormat
      ) {
        const merged: RepurposedContentItem = {
          ...activeItem,
          content: res.repurposedContent,
          hookSuggestions: res.hookSuggestions,
          ctaSuggestions: res.ctaSuggestions,
          hashtags: res.hashtags,
          provenance: 'ai-draft',
          aiModel: res.model,
          versions: [
            {
              id: createProductivityId('repv'),
              label: `AI Regenerated v${activeItem.versions.length + 1}`,
              content: res.repurposedContent,
              createdAt: new Date().toISOString(),
              origin: 'ai-generated',
            },
            ...activeItem.versions,
          ],
          updatedAt: new Date().toISOString(),
        };
        setActiveItem(merged);
        setStatusNotice(
          'Regenerated AI draft. Review and edit below, then click Save Draft.'
        );
      } else {
        setActiveItem(created);
        setStatusNotice(
          'AI draft generated. Your original source content was preserved untouched. Edit below and click Save Draft.'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to generate repurposed content.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAdaptPlatforms = async () => {
    const baseTitle = activeItem?.title || selectedSource?.title || '';
    const baseBody = activeItem?.content || selectedSource?.bodyText || '';
    if (!baseBody.trim() || selectedPlatforms.length === 0) {
      setErrorMsg(
        'Select source content and at least one target platform to adapt.'
      );
      return;
    }
    setErrorMsg(null);
    setStatusNotice(null);
    setIsAdapting(true);

    try {
      const res = await requestAiPlatformAdaptation({
        sourceTitle: baseTitle,
        sourceContent: baseBody,
        platforms: selectedPlatforms,
        tone,
        language,
        model: settings.ai?.preferredModel,
      });

      const nowIso = new Date().toISOString();
      const baseItem: RepurposedContentItem =
        activeItem ||
        ({
          id: createProductivityId('rep'),
          title: `${selectedSource?.title || 'Content'} — Multi-Platform Adaptation`,
          sourceType: selectedSource?.sourceType || 'project',
          sourceId: selectedSource?.sourceId || 'manual',
          sourceTitle: selectedSource?.title || 'Manual Content',
          sourceProjectId: selectedSource?.projectId ?? null,
          campaignId: selectedCampaignId || null,
          targetFormat,
          language,
          tone,
          content: baseBody,
          hookSuggestions: [],
          ctaSuggestions: [],
          hashtags: [],
          provenance: 'ai-draft',
          versions: [
            {
              id: createProductivityId('repv'),
              label: 'Base Snapshot',
              content: baseBody,
              createdAt: nowIso,
              origin: 'manual-edit',
            },
          ],
          platformVariants: {},
          notes: '',
          createdAt: nowIso,
          updatedAt: nowIso,
        } as RepurposedContentItem);

      const nextVariants: Partial<
        Record<CrossPlatformTarget, PlatformAdaptationVariant>
      > = {
        ...baseItem.platformVariants,
      };
      for (const v of res.variants) {
        const draftVariant: PlatformAdaptationVariant = {
          id: createProductivityId('pvar'),
          platform: v.platform,
          headline: v.headline,
          body: v.body,
          hook: v.hook,
          cta: v.cta,
          hashtags: v.hashtags,
          tone,
          formatNote: v.formatNote,
          mediaRecommendation: v.mediaRecommendation,
          language,
          provenance: 'ai-draft',
          warnings: [
            ...v.warnings,
            ...validatePlatformAdaptationVariant({
              platform: v.platform,
              headline: v.headline,
              body: v.body,
              cta: v.cta,
              hashtags: v.hashtags,
            }),
          ],
          updatedAt: nowIso,
        };
        nextVariants[v.platform] = draftVariant;
      }

      const updated: RepurposedContentItem = {
        ...baseItem,
        platformVariants: nextVariants,
        updatedAt: nowIso,
      };
      setActiveItem(updated);
      if (res.variants[0]) {
        setActivePlatformTab(res.variants[0].platform);
      }
      setStatusNotice(
        `Generated ${res.variants.length} independent platform variant(s). Edit each platform tab freely and click Save Draft.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Failed to adapt content across platforms.'
      );
    } finally {
      setIsAdapting(false);
    }
  };

  const handleSaveActiveItem = () => {
    if (!activeItem) return;
    const nowIso = new Date().toISOString();
    const toSave: RepurposedContentItem = {
      ...activeItem,
      updatedAt: nowIso,
    };
    onUpsertRepurposedItem(toSave);
    setActiveItem(toSave);
    setStatusNotice(
      'Repurposed content and platform variants saved to workspace.'
    );
  };

  const updateActiveVariant = (
    platform: CrossPlatformTarget,
    patch: Partial<PlatformAdaptationVariant>
  ) => {
    if (!activeItem) return;
    const current = activeItem.platformVariants[platform] || {
      id: createProductivityId('pvar'),
      platform,
      headline: activeItem.title,
      body: '',
      hook: '',
      cta: '',
      hashtags: [],
      tone,
      formatNote: '',
      mediaRecommendation: '',
      language: activeItem.language,
      provenance: 'user-edited' as const,
      warnings: [],
      updatedAt: new Date().toISOString(),
    };
    const merged: PlatformAdaptationVariant = {
      ...current,
      ...patch,
      provenance: patch.provenance || 'user-edited',
      updatedAt: new Date().toISOString(),
    };
    merged.warnings = validatePlatformAdaptationVariant(merged);

    setActiveItem({
      ...activeItem,
      platformVariants: {
        ...activeItem.platformVariants,
        [platform]: merged,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const togglePlatformSelection = (p: CrossPlatformTarget) => {
    setSelectedPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const activeVariant = activeItem?.platformVariants?.[activePlatformTab];

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Top Generator Controls */}
      <div className={`${SURFACE_TOKENS.card} p-5 space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              Content Repurposing &amp; Cross-Platform Adaptation Studio
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Transform existing workspace content into 11 formats and adapt independently for 9 platforms. Drafts are saved locally and exported as Markdown/JSON (no automated external social posting).
            </p>
          </div>
          <StatusBadge label="Original source preserved read-only" tone="info" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label className={STUDIO_TOKENS.labelField}>
              1. Source Material ({sources.length} available)
            </label>
            <select
              value={selectedSourceKey}
              onChange={(e) => setSelectedSourceKey(e.target.value)}
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              {sources.length === 0 ? (
                <option value="">No source items found in workspace</option>
              ) : (
                sources.map((s) => (
                  <option
                    key={`${s.sourceType}::${s.sourceId}`}
                    value={`${s.sourceType}::${s.sourceId}`}
                  >
                    [{s.provenanceLabel}] {s.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-4">
            <label className={STUDIO_TOKENS.labelField}>
              2. Target Format (11 formats)
            </label>
            <select
              value={targetFormat}
              onChange={(e) =>
                setTargetFormat(e.target.value as RepurposeTargetFormat)
              }
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              {Object.values(REPURPOSE_FORMAT_META).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className={STUDIO_TOKENS.labelField}>Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as ContentLanguage)}
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              <option value="English">English</option>
              <option value="Arabic">Arabic (العربية)</option>
            </select>
          </div>

          <div className="md:col-span-4">
            <label className={STUDIO_TOKENS.labelField}>Tone / Voice</label>
            <input
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className={`${STUDIO_TOKENS.inputField} text-xs`}
            />
          </div>

          <div className="md:col-span-5">
            <label className={STUDIO_TOKENS.labelField}>
              Optional Instructions (angle, audience, constraints)
            </label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Focus on solo creators; keep under 45 seconds..."
              className={`${STUDIO_TOKENS.inputField} text-xs`}
            />
          </div>

          <div className="md:col-span-3">
            <label className={STUDIO_TOKENS.labelField}>
              Link Campaign (optional)
            </label>
            <select
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              <option value="">None</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[var(--cf-text-muted)]">
            {REPURPOSE_FORMAT_META[targetFormat].description}
          </p>
          <button
            type="button"
            disabled={isGenerating || !selectedSource}
            onClick={handleGenerateRepurpose}
            className={STUDIO_TOKENS.btnPrimary}
          >
            {isGenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            )}
            <span>
              {isGenerating
                ? 'Repurposing with Gemini...'
                : 'Generate Repurposed Draft'}
            </span>
          </button>
        </div>

        {errorMsg && (
          <Alert
            tone="danger"
            description={errorMsg}
            onDismiss={() => setErrorMsg(null)}
          />
        )}
        {statusNotice && (
          <Alert
            tone="success"
            description={statusNotice}
            onDismiss={() => setStatusNotice(null)}
          />
        )}
      </div>

      {/* Workspace Split: Saved Drafts Library + Active Editor & Cross-Platform Variants */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Saved Repurposed Library */}
        <div className="lg:col-span-4 space-y-2.5">
          <h4 className="text-xs font-semibold text-[var(--cf-text-secondary)]">
            Saved Repurposed Drafts ({repurposedItems.length})
          </h4>
          <div
            className={`${SURFACE_TOKENS.card} divide-y divide-[var(--cf-border-subtle)] max-h-[620px] overflow-y-auto`}
          >
            {repurposedItems.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] p-6 text-center">
                No saved repurposed drafts yet. Generate one above and click Save Draft.
              </p>
            ) : (
              repurposedItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActiveItem(item)}
                  className={`p-3.5 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                    activeItem?.id === item.id
                      ? 'bg-[var(--cf-primary-soft)]'
                      : 'hover:bg-[var(--cf-bg-surface)]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--cf-text-muted)]">
                      {REPURPOSE_FORMAT_META[item.targetFormat]?.label ||
                        item.targetFormat}{' '}
                      · {Object.keys(item.platformVariants || {}).length} platform(s)
                    </div>
                    <StatusBadge
                      label={
                        item.provenance === 'ai-draft'
                          ? 'AI-Generated Draft'
                          : item.provenance === 'user-edited'
                          ? 'Creator Edited'
                          : 'Verified Ready'
                      }
                      tone={
                        item.provenance === 'verified-ready'
                          ? 'success'
                          : item.provenance === 'user-edited'
                          ? 'info'
                          : 'warning'
                      }
                      showDefaultIcon={false}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete ${item.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteRepurposedItem(item.id);
                      if (activeItem?.id === item.id) setActiveItem(null);
                    }}
                    className="p-1.5 rounded-[var(--cf-radius-sm)] text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)] cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Active Draft Editor + Cross-Platform Adaptation */}
        <div className="lg:col-span-8 space-y-5">
          {!activeItem ? (
            <div className={`${SURFACE_TOKENS.card} p-10 text-center`}>
              <Layers
                className="h-8 w-8 text-[var(--cf-text-muted)] mx-auto mb-2.5"
                strokeWidth={ICON_STROKE_WIDTH}
              />
              <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                Select or generate a draft
              </p>
              <p className="text-xs text-[var(--cf-text-muted)] mt-1">
                Pick a source above and run Gemini Repurposing, or choose a saved draft.
              </p>
            </div>
          ) : (
            <>
              <div className={`${SURFACE_TOKENS.card} p-4 sm:p-5 space-y-3.5`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <input
                      type="text"
                      value={activeItem.title}
                      onChange={(e) =>
                        setActiveItem({
                          ...activeItem,
                          title: e.target.value,
                          provenance:
                            activeItem.provenance === 'ai-draft'
                              ? 'user-edited'
                              : activeItem.provenance,
                        })
                      }
                      className="w-full rounded-[var(--cf-radius-sm)] border border-transparent hover:border-[var(--cf-border-default)] focus:border-[var(--cf-border-focus)] bg-transparent px-1.5 py-0.5 text-sm font-semibold text-[var(--cf-text-primary)] focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-2 px-1.5 text-[11px] text-[var(--cf-text-muted)]">
                      <span>
                        Source:{' '}
                        <strong className="text-[var(--cf-text-secondary)]">
                          {activeItem.sourceTitle}
                        </strong>{' '}
                        ({activeItem.sourceType})
                      </span>
                      <StatusBadge
                        label={
                          activeItem.provenance === 'ai-draft'
                            ? 'AI Draft · Review Before Use'
                            : activeItem.provenance === 'user-edited'
                            ? 'Creator Edited'
                            : 'Verified Ready'
                        }
                        tone={
                          activeItem.provenance === 'verified-ready'
                            ? 'success'
                            : activeItem.provenance === 'user-edited'
                            ? 'info'
                            : 'warning'
                        }
                        showDefaultIcon={false}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCompareOpen((v) => !v)}
                      className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-2.5 py-1`}
                    >
                      <GitCompare className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>{compareOpen ? 'Hide Source' : 'Compare Source'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${activeItem.title
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')}.md`,
                          exportRepurposedContentMarkdown(activeItem),
                          'text/markdown'
                        )
                      }
                      className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-2.5 py-1`}
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>MD</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `${activeItem.title
                            .toLowerCase()
                            .replace(/[^a-z0-9]+/g, '-')}.json`,
                          exportRepurposedContentJson(activeItem),
                          'application/json'
                        )
                      }
                      className={`${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-2.5 py-1`}
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>JSON</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveActiveItem}
                      className={`${STUDIO_TOKENS.btnPrimary} min-h-[34px] px-3 py-1`}
                    >
                      <Save className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
                      <span>Save Draft</span>
                    </button>
                  </div>
                </div>

                {/* Optional Side-by-Side Source Comparison */}
                <div
                  className={
                    compareOpen ? 'grid grid-cols-1 md:grid-cols-2 gap-3.5' : ''
                  }
                >
                  {compareOpen && (
                    <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                      <div className="text-[11px] font-semibold text-[var(--cf-text-muted)] mb-1.5">
                        Original Source (Read-Only)
                      </div>
                      <pre className="text-xs text-[var(--cf-text-secondary)] whitespace-pre-wrap font-sans max-h-72 overflow-y-auto leading-relaxed">
                        {sources.find((s) => s.sourceId === activeItem.sourceId)
                          ?.bodyText ||
                          'Original source text unavailable in current filter.'}
                      </pre>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] text-[var(--cf-text-muted)]">
                        Editable Draft ({activeItem.versions.length} version(s))
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveItem({
                            ...activeItem,
                            provenance:
                              activeItem.provenance === 'verified-ready'
                                ? 'user-edited'
                                : 'verified-ready',
                          })
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--cf-success-text)] hover:underline cursor-pointer"
                      >
                        <CheckCircle2
                          className="h-3 w-3"
                          strokeWidth={ICON_STROKE_WIDTH}
                        />
                        <span>
                          {activeItem.provenance === 'verified-ready'
                            ? 'Verified Ready'
                            : 'Mark Verified Ready'}
                        </span>
                      </button>
                    </div>
                    <textarea
                      rows={10}
                      value={activeItem.content}
                      onChange={(e) =>
                        setActiveItem({
                          ...activeItem,
                          content: e.target.value,
                          provenance:
                            activeItem.provenance === 'ai-draft'
                              ? 'user-edited'
                              : activeItem.provenance,
                        })
                      }
                      className={`${STUDIO_TOKENS.inputField} min-h-[210px] text-xs leading-relaxed`}
                    />
                  </div>
                </div>

                {/* Hooks & Hashtags */}
                {(activeItem.hookSuggestions.length > 0 ||
                  activeItem.hashtags.length > 0) && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {activeItem.hookSuggestions.length > 0 && (
                      <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                        <div className="text-[11px] font-semibold text-[var(--cf-text-primary)] mb-1.5">
                          Suggested Hooks
                        </div>
                        <ul className="space-y-1 text-xs text-[var(--cf-text-secondary)] list-disc ps-4">
                          {activeItem.hookSuggestions.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {activeItem.hashtags.length > 0 && (
                      <div className={`${SURFACE_TOKENS.cardInset} p-3.5`}>
                        <div className="text-[11px] font-semibold text-[var(--cf-text-primary)] mb-1.5">
                          Suggested Hashtags
                        </div>
                        <p className="text-xs text-[var(--cf-primary-text)] break-words">
                          {activeItem.hashtags.join(' ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Cross-Platform Content Adaptation (9 Platforms) */}
              <div className={`${SURFACE_TOKENS.card} p-4 sm:p-5 space-y-3.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className={STUDIO_TOKENS.sectionTitle}>
                      Cross-Platform Content Adaptation (9 Platforms)
                    </h4>
                    <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                      Select target platforms, generate tailored variants, and edit or copy each platform independently.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isAdapting || selectedPlatforms.length === 0}
                    onClick={handleAdaptPlatforms}
                    className={STUDIO_TOKENS.btnPrimary}
                  >
                    {isAdapting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw
                        className="h-3.5 w-3.5"
                        strokeWidth={ICON_STROKE_WIDTH}
                      />
                    )}
                    <span>
                      {isAdapting
                        ? 'Adapting...'
                        : `Adapt for ${selectedPlatforms.length} Platform(s)`}
                    </span>
                  </button>
                </div>

                {/* Platform checkboxes */}
                <div className="flex flex-wrap gap-1.5">
                  {CROSS_PLATFORM_TARGETS.map((p) => {
                    const checked = selectedPlatforms.includes(p);
                    const hasVariant = Boolean(activeItem.platformVariants?.[p]);
                    return (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => togglePlatformSelection(p)}
                        className={`rounded-[var(--cf-radius-sm)] border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] font-semibold'
                            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {p}
                        {hasVariant ? ' ✓' : ''}
                      </button>
                    );
                  })}
                </div>

                {/* Independent Platform Editor Tabs */}
                <div className="flex flex-wrap gap-1 border-b border-[var(--cf-border-subtle)] pb-2">
                  {CROSS_PLATFORM_TARGETS.map((p) => {
                    const active = activePlatformTab === p;
                    const exists = Boolean(activeItem.platformVariants?.[p]);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setActivePlatformTab(p)}
                        className={`rounded-[var(--cf-radius-sm)] px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] font-semibold'
                            : exists
                            ? 'text-[var(--cf-primary-text)] hover:bg-[var(--cf-primary-soft)]'
                            : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)]'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                {activeVariant ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className={STUDIO_TOKENS.labelField}>
                          {activePlatformTab} Headline / Title
                        </label>
                        <input
                          type="text"
                          value={activeVariant.headline}
                          onChange={(e) =>
                            updateActiveVariant(activePlatformTab, {
                              headline: e.target.value,
                            })
                          }
                          className={`${STUDIO_TOKENS.inputField} text-xs`}
                        />
                      </div>
                      <div>
                        <label className={STUDIO_TOKENS.labelField}>Opening Hook</label>
                        <input
                          type="text"
                          value={activeVariant.hook}
                          onChange={(e) =>
                            updateActiveVariant(activePlatformTab, {
                              hook: e.target.value,
                            })
                          }
                          className={`${STUDIO_TOKENS.inputField} text-xs`}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-medium text-[var(--cf-text-secondary)]">
                          {activePlatformTab} Body Copy ({activeVariant.body.length}{' '}
                          chars)
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              [
                                activeVariant.hook,
                                activeVariant.body,
                                activeVariant.cta,
                                activeVariant.hashtags.join(' '),
                              ]
                                .filter(Boolean)
                                .join('\n\n')
                            );
                            setStatusNotice(
                              `Copied ${activePlatformTab} variant to clipboard.`
                            );
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer"
                        >
                          <Copy className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} />
                          <span>Copy Variant</span>
                        </button>
                      </div>
                      <textarea
                        rows={5}
                        value={activeVariant.body}
                        onChange={(e) =>
                          updateActiveVariant(activePlatformTab, {
                            body: e.target.value,
                          })
                        }
                        className={`${STUDIO_TOKENS.inputField} min-h-[120px] text-xs`}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className={STUDIO_TOKENS.labelField}>CTA</label>
                        <input
                          type="text"
                          value={activeVariant.cta}
                          onChange={(e) =>
                            updateActiveVariant(activePlatformTab, {
                              cta: e.target.value,
                            })
                          }
                          className={`${STUDIO_TOKENS.inputField} text-xs`}
                        />
                      </div>
                      <div>
                        <label className={STUDIO_TOKENS.labelField}>
                          Media Recommendation
                        </label>
                        <input
                          type="text"
                          value={activeVariant.mediaRecommendation}
                          onChange={(e) =>
                            updateActiveVariant(activePlatformTab, {
                              mediaRecommendation: e.target.value,
                            })
                          }
                          className={`${STUDIO_TOKENS.inputField} text-xs`}
                        />
                      </div>
                    </div>

                    {activeVariant.warnings.length > 0 && (
                      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-warning-text)]">
                          <AlertTriangle
                            className="h-3.5 w-3.5"
                            strokeWidth={ICON_STROKE_WIDTH}
                          />
                          <span>Editorial Guideline Notes (Optional — Editable)</span>
                        </div>
                        {activeVariant.warnings.map((w, i) => (
                          <p key={i} className="text-xs text-[var(--cf-text-secondary)]">
                            • {w}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={`${SURFACE_TOKENS.cardInset} p-6 text-center space-y-2.5`}>
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      No variant for {activePlatformTab} yet. Select {activePlatformTab}{' '}
                      above and click Adapt, or create a manual draft.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        updateActiveVariant(activePlatformTab, {
                          headline: activeItem.title,
                          body: activeItem.content,
                        })
                      }
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      Create Manual {activePlatformTab} Draft
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
