import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  X,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileSearch,
  Link2,
  Clapperboard,
} from 'lucide-react';
import type {
  ContentLanguage,
  MediaCollection,
  MediaFolder,
  Project,
} from '../../types/creatorflow';
import type {
  AiMediaAnalyzeAssetResponse,
  AiMediaAssetSummary,
  AiMediaProductionMatchResponse,
} from '../../types/ai';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import {
  analyzeAiMediaAsset,
  matchAiMediaToProduction,
} from '../../services/aiClientService';
import {
  getLocalMediaBlob,
  readSmallImageBlobAsBase64,
} from '../../services/localMediaBlobStore';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { useBackLayer } from '../../lib/androidBackHandler';

interface MediaAiAssistantModalProps {
  open: boolean;
  initialTab: 'analyze' | 'match';
  selectedAsset: ExtendedMediaAsset | null;
  assets: ExtendedMediaAsset[];
  projects: Project[];
  folders: MediaFolder[];
  collections: MediaCollection[];
  language: ContentLanguage;
  onClose: () => void;
  onApplyAssetSuggestions: (
    assetId: string,
    patch: Partial<ExtendedMediaAsset>,
    suggestedFolderName?: string
  ) => void;
  onLinkAssetToScene: (assetId: string, projectId: string, sceneId: string) => void;
}

function toSummary(
  asset: ExtendedMediaAsset,
  folders: MediaFolder[]
): AiMediaAssetSummary {
  const folder = folders.find((f) => f.id === asset.folderId);
  return {
    id: asset.id,
    name: asset.name,
    originalFileName: asset.originalFileName,
    category: asset.category,
    mimeType: asset.mimeType,
    formatLabel: asset.formatLabel,
    sizeLabel: asset.sizeLabel,
    durationOrDimensions: asset.durationOrDimensions,
    width: asset.width,
    height: asset.height,
    durationSec: asset.durationSec,
    description: asset.description,
    notes: asset.notes,
    tags: asset.tags,
    folderName: folder?.name,
    textExcerpt: asset.textExcerpt,
  };
}

export const MediaAiAssistantModal: React.FC<MediaAiAssistantModalProps> = ({
  open,
  initialTab,
  selectedAsset,
  assets,
  projects,
  folders,
  collections,
  language,
  onClose,
  onApplyAssetSuggestions,
  onLinkAssetToScene,
}) => {
  const [tab, setTab] = useState<'analyze' | 'match'>(initialTab);
  const [includeImagePixels, setIncludeImagePixels] = useState(true);
  const [hasLocalRasterBlob, setHasLocalRasterBlob] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [analyzeResult, setAnalyzeResult] =
    useState<AiMediaAnalyzeAssetResponse | null>(null);

  // User-editable review state before applying
  const [editDesc, setEditDesc] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editFolderName, setEditFolderName] = useState('');
  const [editProjectId, setEditProjectId] = useState('');
  const [appliedNotice, setAppliedNotice] = useState(false);

  // Production Match state
  const [matchProjectId, setMatchProjectId] = useState(projects[0]?.id || '');
  const [matching, setMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchResult, setMatchResult] =
    useState<AiMediaProductionMatchResponse | null>(null);
  const [linkedMatches, setLinkedMatches] = useState<Record<string, boolean>>({});

  useBackLayer(open, onClose);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    setAnalyzeError(null);
    setAnalyzeResult(null);
    setAppliedNotice(false);
    setMatchError(null);
    setMatchResult(null);
    setLinkedMatches({});
    if (projects.length > 0 && !projects.some((p) => p.id === matchProjectId)) {
      setMatchProjectId(projects[0].id);
    }

    let active = true;
    async function checkRasterBlob() {
      if (
        selectedAsset &&
        selectedAsset.category === 'image' &&
        selectedAsset.localBlobKey
      ) {
        const blob = await getLocalMediaBlob(selectedAsset.localBlobKey);
        if (active && blob && blob.size > 0 && blob.size <= 4 * 1024 * 1024) {
          setHasLocalRasterBlob(true);
          return;
        }
      }
      if (active) setHasLocalRasterBlob(false);
    }
    void checkRasterBlob();
    return () => {
      active = false;
    };
  }, [open, selectedAsset?.id]);

  if (!open) return null;

  const handleRunAnalyze = async () => {
    if (!selectedAsset) return;
    setAnalyzing(true);
    setAnalyzeError(null);
    setAppliedNotice(false);
    try {
      let imageInlineData:
        | { mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'; base64Data: string }
        | undefined;
      if (includeImagePixels && hasLocalRasterBlob && selectedAsset.localBlobKey) {
        const blob = await getLocalMediaBlob(selectedAsset.localBlobKey);
        if (blob) {
          const encoded = await readSmallImageBlobAsBase64(blob);
          if (encoded) imageInlineData = encoded;
        }
      }

      const res = await analyzeAiMediaAsset({
        asset: toSummary(selectedAsset, folders),
        projects: projects.map((p) => ({
          id: p.id,
          title: p.title,
          primaryPlatform: p.primaryPlatform,
          description: p.description,
        })),
        folders: folders.map((f) => ({ id: f.id, name: f.name })),
        collections: collections.map((c) => ({ id: c.id, name: c.name })),
        imageInlineData,
        language,
      });

      setAnalyzeResult(res);
      setEditDesc(res.suggestedDescription);
      setEditTags(res.suggestedTags.join(', '));
      setEditFolderName(res.suggestedFolderName);
      setEditProjectId(res.suggestedProjectId || '');
    } catch (err) {
      setAnalyzeError(
        err instanceof Error ? err.message : 'AI media analysis failed.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyReviewedSuggestions = () => {
    if (!selectedAsset || !analyzeResult) return;
    const parsedTags = Array.from(
      new Set(
        editTags
          .split(',')
          .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
          .filter(Boolean)
      )
    );
    const existingTags = selectedAsset.tags || [];
    const mergedTags = Array.from(new Set([...existingTags, ...parsedTags]));

    onApplyAssetSuggestions(
      selectedAsset.id,
      {
        description: editDesc.trim(),
        tags: mergedTags,
        ...(editProjectId ? { assignedProjectId: editProjectId } : {}),
        updatedAt: new Date().toISOString(),
      },
      editFolderName.trim() || undefined
    );
    setAppliedNotice(true);
  };

  const handleRunProductionMatch = async () => {
    const proj = projects.find((p) => p.id === matchProjectId);
    if (!proj) return;
    if (!proj.scenes || proj.scenes.length === 0) {
      setMatchError(
        'Selected project has no storyboard scenes yet. Add scenes in Video Studio first.'
      );
      return;
    }

    setMatching(true);
    setMatchError(null);
    setLinkedMatches({});
    try {
      const activeAssets = assets.filter((a) => !a.deletedAt && !a.isArchived);
      const res = await matchAiMediaToProduction({
        assets: activeAssets.map((a) => toSummary(a, folders)),
        projectContext: {
          id: proj.id,
          title: proj.title,
          primaryPlatform: proj.primaryPlatform,
          description: proj.description,
          contentFormat: proj.contentFormat,
        },
        scenes: proj.scenes.map((s) => ({
          id: s.id,
          order: s.order,
          title: s.title,
          visualDescription: s.visualDescription,
          narration: s.narration,
          assignedAssetId: s.assignedAssetId,
        })),
        language,
      });
      setMatchResult(res);
    } catch (err) {
      setMatchError(
        err instanceof Error ? err.message : 'Production media matching failed.'
      );
    } finally {
      setMatching(false);
    }
  };

  const modalInput =
    'w-full rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-border-focus)]';

  return (
    <div
      data-cf-ui="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="AI Media Library Assistant"
    >
      <div className="w-full max-w-3xl max-h-[90vh] rounded-[var(--cf-radius-xl)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] shadow-[var(--cf-shadow-lg)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--cf-border-subtle)]">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--cf-text-primary)] me-2">
              <Sparkles className="w-4 h-4 text-[var(--cf-primary)]" />
              AI Media Assistant
            </span>
            <button
              type="button"
              onClick={() => setTab('analyze')}
              className={`px-3 py-1.5 rounded-[var(--cf-radius-md)] text-xs font-semibold cursor-pointer border transition-colors ${
                tab === 'analyze'
                  ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border-[var(--cf-primary-border)]'
                  : 'border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              Asset Tag &amp; Organize
            </button>
            <button
              type="button"
              onClick={() => setTab('match')}
              className={`px-3 py-1.5 rounded-[var(--cf-radius-md)] text-xs font-semibold cursor-pointer border transition-colors ${
                tab === 'match'
                  ? 'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]'
                  : 'border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              Production Scene Matcher
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Media Assistant"
            className="p-1.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {tab === 'analyze' ? (
            !selectedAsset ? (
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-6 text-center text-xs text-[var(--cf-text-muted)]">
                Select an asset in Media Library first to generate descriptions, tags, folder recommendations, and project matches.
              </div>
            ) : (
              <>
                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                        {selectedAsset.name}
                      </p>
                      <p className="text-[11px] text-[var(--cf-text-muted)] font-mono">
                        {selectedAsset.category} · {selectedAsset.formatLabel} ·{' '}
                        {selectedAsset.sizeLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => void handleRunAnalyze()}
                      className={STUDIO_TOKENS.btnPrimary}
                    >
                      {analyzing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5" />
                      )}
                      <span>{analyzing ? 'Analyzing…' : 'Analyze Asset'}</span>
                    </button>
                  </div>

                  {hasLocalRasterBlob ? (
                    <label className="flex items-center gap-2 text-xs text-[var(--cf-info-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeImagePixels}
                        onChange={(e) => setIncludeImagePixels(e.target.checked)}
                        className="rounded border-[var(--cf-border-default)]"
                      />
                      <Eye className="w-3.5 h-3.5 text-[var(--cf-info)] shrink-0" />
                      <span>
                        Include local raster image pixels (&le;4 MB) for Gemini Vision inspection
                      </span>
                    </label>
                  ) : (
                    <p className="text-[11px] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                      <FileSearch className="w-3.5 h-3.5 text-[var(--cf-warning)] shrink-0" />
                      <span>
                        Metadata-only analysis mode (filename, format, specs, notes, tags, and text excerpts). AI will NOT claim to see raw binary pixels/video/audio.
                      </span>
                    </p>
                  )}
                </div>

                {analyzeError && (
                  <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] border border-[var(--cf-danger-border)] p-3 text-xs text-[var(--cf-danger-text)] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[var(--cf-danger)] shrink-0" />
                    <span>{analyzeError}</span>
                  </div>
                )}

                {analyzeResult && (
                  <div className="space-y-4">
                    <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-info-soft)] border border-[var(--cf-info-border)] p-3 text-[11px] text-[var(--cf-info-text)] leading-relaxed">
                      <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded bg-[var(--cf-bg-elevated)] border border-[var(--cf-info-border)] text-[var(--cf-info-text)] me-2">
                        {analyzeResult.analysisMode}
                      </span>
                      {analyzeResult.disclaimer}
                    </div>

                    {/* Editable Review Form */}
                    <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
                        Review &amp; Edit Before Applying
                      </h4>

                      <div>
                        <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                          Suggested Description
                        </label>
                        <textarea
                          rows={2}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className={modalInput}
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                          Suggested Tags (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={editTags}
                          onChange={(e) => setEditTags(e.target.value)}
                          className={modalInput}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                            Suggested Folder
                          </label>
                          <input
                            type="text"
                            value={editFolderName}
                            onChange={(e) => setEditFolderName(e.target.value)}
                            className={modalInput}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                            Suggested Project Match
                          </label>
                          <select
                            value={editProjectId}
                            onChange={(e) => setEditProjectId(e.target.value)}
                            className={modalInput}
                          >
                            <option value="">Keep current project link</option>
                            {projects.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.title}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {analyzeResult.suggestedProjectReason && (
                        <p className="text-[11px] text-[var(--cf-text-muted)]">
                          Match rationale: {analyzeResult.suggestedProjectReason}
                        </p>
                      )}

                      {analyzeResult.suggestedKeywords.length > 0 && (
                        <div>
                          <span className="text-[11px] text-[var(--cf-text-secondary)] block mb-1">
                            Search Keywords
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {analyzeResult.suggestedKeywords.map((kw) => (
                              <span
                                key={kw}
                                className="px-2 py-0.5 rounded-md bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-secondary)]"
                              >
                                {kw}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-2 flex-wrap">
                        {appliedNotice ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--cf-success-text)]">
                            <CheckCircle2 className="w-4 h-4 text-[var(--cf-success)]" />
                            Applied reviewed metadata to asset.
                          </span>
                        ) : (
                          <span className="text-[11px] text-[var(--cf-text-muted)]">
                            Model: {analyzeResult.model}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={handleApplyReviewedSuggestions}
                          className="px-4 py-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-success-soft)] hover:bg-[var(--cf-success-border)] border border-[var(--cf-success-border)] text-xs font-semibold text-[var(--cf-success-text)] cursor-pointer transition-colors"
                        >
                          Apply Changes to Asset
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )
          ) : (
            /* Production Scene Matcher Tab */
            <>
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                    Select Project Storyboard to Audit
                  </label>
                  <select
                    value={matchProjectId}
                    onChange={(e) => setMatchProjectId(e.target.value)}
                    className={modalInput}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.scenes.length} scenes)
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  disabled={matching || !matchProjectId}
                  onClick={() => void handleRunProductionMatch()}
                  className={STUDIO_TOKENS.btnPrimary}
                >
                  {matching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Clapperboard className="w-3.5 h-3.5" />
                  )}
                  <span>{matching ? 'Matching…' : 'Find Missing & Match Scenes'}</span>
                </button>
              </div>

              {matchError && (
                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] border border-[var(--cf-danger-border)] p-3 text-xs text-[var(--cf-danger-text)] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[var(--cf-danger)] shrink-0" />
                  <span>{matchError}</span>
                </div>
              )}

              {matchResult && (
                <div className="space-y-4">
                  <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-info-soft)] border border-[var(--cf-info-border)] p-3 text-[11px] text-[var(--cf-info-text)]">
                    {matchResult.disclaimer}
                  </div>

                  <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                    {matchResult.summary}
                  </p>

                  {/* Scene Matches */}
                  <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-info-text)]">
                      Recommended Scene-to-Asset Matches ({matchResult.sceneMatches.length})
                    </h4>
                    {matchResult.sceneMatches.length === 0 ? (
                      <p className="text-xs text-[var(--cf-text-muted)]">
                        No existing library assets directly matched the storyboard scenes.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {matchResult.sceneMatches.map((m) => {
                          const key = `${m.sceneId}:${m.recommendedAssetId}`;
                          const isLinked = Boolean(linkedMatches[key]);
                          return (
                            <div
                              key={key}
                              className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
                                  Scene: {m.sceneTitle} →{' '}
                                  <span className="text-[var(--cf-info-text)]">
                                    {m.recommendedAssetName}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                                  {m.rationale}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={isLinked}
                                onClick={() => {
                                  onLinkAssetToScene(
                                    m.recommendedAssetId,
                                    matchProjectId,
                                    m.sceneId
                                  );
                                  setLinkedMatches((prev) => ({
                                    ...prev,
                                    [key]: true,
                                  }));
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary-border)] border border-[var(--cf-primary-border)] text-[11px] font-semibold text-[var(--cf-primary-text)] cursor-pointer disabled:opacity-60 shrink-0"
                              >
                                <Link2 className="w-3 h-3" />
                                {isLinked ? 'Linked' : 'Link to Scene'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Missing Assets Checklist */}
                  <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-2.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-warning-text)]">
                      Missing Production Assets ({matchResult.missingAssets.length})
                    </h4>
                    {matchResult.missingAssets.length === 0 ? (
                      <p className="text-xs text-[var(--cf-text-muted)]">
                        Your library appears to cover all planned scenes.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {matchResult.missingAssets.map((item, idx) => (
                          <div
                            key={`${item.label}-${idx}`}
                            className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] p-3 flex items-start justify-between gap-2"
                          >
                            <div>
                              <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
                                {item.label}{' '}
                                <span className="text-[10px] font-mono uppercase text-[var(--cf-text-muted)]">
                                  ({item.category})
                                </span>
                              </p>
                              <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                                {item.reason}
                                {item.targetSceneTitle
                                  ? ` · Target scene: ${item.targetSceneTitle}`
                                  : ''}
                              </p>
                            </div>
                            <span
                              className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md shrink-0 border ${
                                item.priority === 'high'
                                  ? 'bg-[var(--cf-danger-soft)] border-[var(--cf-danger-border)] text-[var(--cf-danger-text)]'
                                  : item.priority === 'medium'
                                  ? 'bg-[var(--cf-warning-soft)] border-[var(--cf-warning-border)] text-[var(--cf-warning-text)]'
                                  : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]'
                              }`}
                            >
                              {item.priority}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
