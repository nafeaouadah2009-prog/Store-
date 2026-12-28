import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  Folder,
  Heart,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  AlertTriangle,
  X,
} from 'lucide-react';
import type {
  DesignProject,
  MediaCollection,
  MediaFolder,
  PageId,
  PlannerItem,
  Project,
  StudioScript,
  VideoProductionProject,
} from '../../types/creatorflow';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import {
  buildMediaAssetReferenceString,
  computeMediaAssociations,
  formatBytes,
} from '../../utils/mediaLibraryUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import { MediaPreviewPlayer } from './MediaPreviewPlayer';

interface MediaInspectorPanelProps {
  asset: ExtendedMediaAsset | null;
  projects: Project[];
  scripts: StudioScript[];
  videoProjects: VideoProductionProject[];
  designs: DesignProject[];
  plannerItems: PlannerItem[];
  folders: MediaFolder[];
  collections: MediaCollection[];
  activeProjectId: string;
  authUserId?: string | null;
  onUpdateAsset: (assetId: string, patch: Partial<ExtendedMediaAsset>) => void;
  onAssignAssetToProject: (assetId: string, projectId: string, sceneId?: string) => void;
  onDownloadAsset: (asset: ExtendedMediaAsset) => Promise<void>;
  onGetCloudViewUrl?: (fileId: string) => Promise<string | null>;
  onUploadLocalToCloud?: (asset: ExtendedMediaAsset) => Promise<void>;
  onTrashAsset: (assetId: string) => void;
  onRestoreAsset: (assetId: string) => void;
  onPermanentlyDeleteAsset: (asset: ExtendedMediaAsset) => Promise<void>;
  onOpenAiAssistant: (asset: ExtendedMediaAsset) => void;
  onNavigate: (page: PageId) => void;
  onCloseMobile?: () => void;
}

export const MediaInspectorPanel: React.FC<MediaInspectorPanelProps> = ({
  asset,
  projects,
  scripts,
  videoProjects,
  designs,
  plannerItems,
  folders,
  collections,
  activeProjectId,
  authUserId,
  onUpdateAsset,
  onAssignAssetToProject,
  onDownloadAsset,
  onGetCloudViewUrl,
  onUploadLocalToCloud,
  onTrashAsset,
  onRestoreAsset,
  onPermanentlyDeleteAsset,
  onOpenAiAssistant,
  onNavigate,
  onCloseMobile,
}) => {
  const [nameDraft, setNameDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [targetProjectId, setTargetProjectId] = useState(
    activeProjectId || projects[0]?.id || ''
  );
  const [targetSceneId, setTargetSceneId] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [confirmPermanentDelete, setConfirmPermanentDelete] = useState(false);
  const [upgradingCloud, setUpgradingCloud] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!asset) return;
    setNameDraft(asset.name || '');
    setDescDraft(asset.description || '');
    setNotesDraft(asset.notes || '');
    setTargetProjectId(asset.assignedProjectId || activeProjectId || projects[0]?.id || '');
    setTargetSceneId(asset.assignedSceneId || '');
    setConfirmPermanentDelete(false);
    setCopiedRef(false);
  }, [asset?.id]);

  const associations = useMemo(() => {
    if (!asset) return null;
    return computeMediaAssociations(asset, {
      projects,
      scripts,
      videoProjects,
      designs,
      plannerItems,
    });
  }, [asset, projects, scripts, videoProjects, designs, plannerItems]);

  if (!asset) {
    return (
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-6 text-center space-y-2`}>
        <p className="text-sm font-semibold text-[var(--cf-text-primary)]">No Asset Selected</p>
        <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
          Select any file from the workspace to preview media, edit metadata, manage tags &amp; collections, or inspect cross-module associations.
        </p>
      </div>
    );
  }

  const targetProject =
    projects.find((p) => p.id === targetProjectId) || projects[0] || null;
  const tags = asset.tags || [];
  const collectionIds = asset.collectionIds || [];

  const handleSaveName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed || trimmed === asset.name) return;
    onUpdateAsset(asset.id, {
      name: trimmed,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (!clean) return;
    if (!tags.includes(clean)) {
      onUpdateAsset(asset.id, {
        tags: [...tags, clean],
        updatedAt: new Date().toISOString(),
      });
    }
    setTagInput('');
  };

  const handleRemoveTag = (t: string) => {
    onUpdateAsset(asset.id, {
      tags: tags.filter((item) => item !== t),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleCollection = (colId: string) => {
    const next = collectionIds.includes(colId)
      ? collectionIds.filter((id) => id !== colId)
      : [...collectionIds, colId];
    onUpdateAsset(asset.id, {
      collectionIds: next,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleCopyRef = async () => {
    const refStr = buildMediaAssetReferenceString(asset);
    try {
      await navigator.clipboard.writeText(refStr);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const handleExportMetadataJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      asset: {
        id: asset.id,
        name: asset.name,
        originalFileName: asset.originalFileName || asset.name,
        category: asset.category,
        mimeType: asset.mimeType || null,
        sizeBytes: asset.sizeBytes ?? null,
        sizeLabel: asset.sizeLabel,
        dimensionsOrDuration: asset.durationOrDimensions,
        width: asset.width ?? null,
        height: asset.height ?? null,
        durationSec: asset.durationSec ?? null,
        description: asset.description || '',
        notes: asset.notes || '',
        tags,
        folderId: asset.folderId ?? null,
        collectionIds,
        storageProvider: asset.storageProvider || 'metadata-only',
        storageFileId: asset.storageFileId || null,
        sha256Hash: asset.sha256Hash || null,
        createdAt: asset.createdAt,
        updatedAt: asset.updatedAt || asset.createdAt,
        lastUsedAt: asset.lastUsedAt || null,
      },
      associations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${asset.name.replace(/[^a-z0-9._-]/gi, '_')}-metadata.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleUpgradeToCloud = async () => {
    if (!onUploadLocalToCloud) return;
    setUpgradingCloud(true);
    try {
      await onUploadLocalToCloud(asset);
    } finally {
      setUpgradingCloud(false);
    }
  };

  const handleConfirmPermanentDelete = async () => {
    setDeleting(true);
    try {
      await onPermanentlyDeleteAsset(asset);
      setConfirmPermanentDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  const storageStatusLabel = asset.storageFileId
    ? 'Private Appwrite Cloud'
    : asset.localBlobKey
    ? 'Local Browser IndexedDB'
    : asset.isSampleData
    ? 'Demo Fixture'
    : 'Metadata Only';

  const inputCompact =
    'w-full rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-border-focus)] transition-colors';

  return (
    <div className={`${STUDIO_TOKENS.surfacePrimary} p-4 sm:p-5 space-y-5`}>
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--cf-accent-text)] font-semibold">
            Asset Inspector
          </span>
          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]">
              {storageStatusLabel}
            </span>
            {asset.deletedAt && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--cf-danger-soft)] border border-[var(--cf-danger-border)] text-[var(--cf-danger-text)]">
                IN TRASH
              </span>
            )}
            {asset.isArchived && !asset.deletedAt && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--cf-warning-soft)] border border-[var(--cf-warning-border)] text-[var(--cf-warning-text)]">
                ARCHIVED
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onUpdateAsset(asset.id, {
                isFavorite: !asset.isFavorite,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label={asset.isFavorite ? 'Remove favorite' : 'Mark favorite'}
            className={`p-2 rounded-[var(--cf-radius-md)] border transition-colors cursor-pointer ${
              asset.isFavorite
                ? 'bg-[var(--cf-danger-soft)] border-[var(--cf-danger-border)] text-[var(--cf-danger-text)]'
                : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-default)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${
                asset.isFavorite ? 'fill-rose-500 text-rose-500 dark:fill-rose-400 dark:text-rose-400' : ''
              }`}
            />
          </button>
          <button
            type="button"
            onClick={() => onOpenAiAssistant(asset)}
            title="AI Media Assistant"
            aria-label="Open AI Media Assistant for asset"
            className="p-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary-border)] border border-[var(--cf-primary-border)] text-[var(--cf-primary-text)] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close inspector"
              className="p-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-default)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] lg:hidden cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Real Media Previewer */}
      <MediaPreviewPlayer
        asset={asset}
        authUserId={authUserId}
        onGetCloudViewUrl={onGetCloudViewUrl}
        onDownloadAsset={(a) => void onDownloadAsset(a)}
      />

      {/* Quick Action Row */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => void onDownloadAsset(asset)}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--cf-radius-md)] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary-border)] border border-[var(--cf-primary-border)] text-xs font-semibold text-[var(--cf-primary-text)] cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download
        </button>
        <button
          type="button"
          onClick={() => void handleCopyRef()}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-xs font-medium text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
        >
          {copiedRef ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--cf-success)]" />
              Copied Ref
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
              Copy Ref
            </>
          )}
        </button>
      </div>

      {/* Upgrade Guest IndexedDB File to Cloud */}
      {authUserId && asset.localBlobKey && !asset.storageFileId && onUploadLocalToCloud && (
        <button
          type="button"
          disabled={upgradingCloud}
          onClick={() => void handleUpgradeToCloud()}
          className={`${STUDIO_TOKENS.btnTertiary} w-full`}
        >
          {upgradingCloud ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <CloudUpload className="w-3.5 h-3.5" />
          )}
          <span>Upload Local File to Private Appwrite Cloud</span>
        </button>
      )}

      {/* Editable Metadata */}
      <div className="space-y-3 border-t border-[var(--cf-border-subtle)] pt-4">
        <div>
          <label className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1">
            Asset Name
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={handleSaveName}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveName();
              }}
              className={`flex-1 min-w-0 ${inputCompact}`}
            />
            {nameDraft.trim() && nameDraft.trim() !== asset.name && (
              <button
                type="button"
                onClick={handleSaveName}
                className="px-2.5 py-1.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-[var(--cf-primary-foreground)] text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={descDraft}
            onChange={(e) => setDescDraft(e.target.value)}
            onBlur={() => {
              if (descDraft !== (asset.description || '')) {
                onUpdateAsset(asset.id, {
                  description: descDraft,
                  updatedAt: new Date().toISOString(),
                });
              }
            }}
            placeholder="Describe this asset for search & team context…"
            className={`${inputCompact} py-2 resize-none`}
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1">
            Production Notes
          </label>
          <textarea
            rows={2}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            onBlur={() => {
              if (notesDraft !== (asset.notes || '')) {
                onUpdateAsset(asset.id, {
                  notes: notesDraft,
                  updatedAt: new Date().toISOString(),
                });
              }
            }}
            placeholder="License info, color grade notes, usage constraints…"
            className={`${inputCompact} py-2 resize-none`}
          />
        </div>

        {/* Folder Selector */}
        <div>
          <label className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1 flex items-center gap-1">
            <Folder className="w-3 h-3 text-[var(--cf-info)]" />
            Folder
          </label>
          <select
            value={asset.folderId || ''}
            onChange={(e) =>
              onUpdateAsset(asset.id, {
                folderId: e.target.value || null,
                updatedAt: new Date().toISOString(),
              })
            }
            className={`${inputCompact} py-2`}
          >
            <option value="">Root (No folder)</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.parentId ? '↳ ' : ''}
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1 flex items-center gap-1">
            <Tag className="w-3 h-3 text-[var(--cf-primary)]" />
            Tags
          </label>
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] text-[11px] text-[var(--cf-primary-text)]"
              >
                #{t}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(t)}
                  aria-label={`Remove tag ${t}`}
                  className="hover:opacity-75 cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
            {tags.length === 0 && (
              <span className="text-[11px] text-[var(--cf-text-muted)]">No tags yet</span>
            )}
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              placeholder="Add tag & press Enter…"
              className={`flex-1 min-w-0 ${inputCompact}`}
            />
            <button
              type="button"
              onClick={handleAddTag}
              aria-label="Add tag"
              className="px-2.5 py-1.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] text-[var(--cf-text-primary)] text-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Collections */}
        {collections.filter((c) => !c.isArchived).length > 0 && (
          <div>
            <label className="block text-[11px] font-medium text-[var(--cf-text-secondary)] mb-1.5">
              Collections
            </label>
            <div className="flex flex-wrap gap-1.5">
              {collections
                .filter((c) => !c.isArchived)
                .map((col) => {
                  const active = collectionIds.includes(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => handleToggleCollection(col.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--cf-info-soft)] border-[var(--cf-info-border)] text-[var(--cf-info-text)]'
                          : 'bg-[var(--cf-bg-inset)] border-[var(--cf-border-default)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {col.name}
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Read-Only File Provenance */}
      <div className="space-y-1.5 text-[11px] border-t border-[var(--cf-border-subtle)] pt-4">
        <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)] mb-2">
          File Specifications
        </h4>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--cf-text-muted)]">Original Name</span>
          <span
            className="text-[var(--cf-text-primary)] font-mono truncate max-w-[60%]"
            title={asset.originalFileName || asset.name}
          >
            {asset.originalFileName || asset.name}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--cf-text-muted)]">Category / MIME</span>
          <span className="text-[var(--cf-text-primary)] font-mono truncate">
            {asset.category} {asset.mimeType ? `· ${asset.mimeType}` : ''}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--cf-text-muted)]">Size</span>
          <span className="text-[var(--cf-text-primary)] font-mono tabular-nums">
            {asset.sizeBytes
              ? `${formatBytes(asset.sizeBytes)} (${asset.sizeBytes.toLocaleString()} B)`
              : asset.sizeLabel}
          </span>
        </div>
        {(asset.width || asset.durationOrDimensions) && (
          <div className="flex justify-between gap-2">
            <span className="text-[var(--cf-text-muted)]">Dimensions / Duration</span>
            <span className="text-[var(--cf-text-primary)] font-mono">
              {asset.durationOrDimensions || `${asset.width}×${asset.height}`}
            </span>
          </div>
        )}
        <div className="flex justify-between gap-2">
          <span className="text-[var(--cf-text-muted)]">Uploaded / Modified</span>
          <span className="text-[var(--cf-text-primary)] font-mono tabular-nums">
            {asset.createdAt} / {(asset.updatedAt || asset.createdAt).slice(0, 10)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-[var(--cf-text-muted)]">Last Used</span>
          <span className="text-[var(--cf-text-primary)] font-mono tabular-nums">
            {asset.lastUsedAt ? asset.lastUsedAt.slice(0, 10) : 'Never used'}
          </span>
        </div>
        {asset.storageFileId && (
          <div className="flex justify-between gap-2">
            <span className="text-[var(--cf-text-muted)]">Appwrite File ID</span>
            <span className="text-[var(--cf-text-secondary)] font-mono truncate max-w-[58%]">
              {asset.storageFileId}
            </span>
          </div>
        )}
        {asset.sha256Hash && (
          <div className="flex justify-between gap-2">
            <span className="text-[var(--cf-text-muted)]">SHA-256</span>
            <span className="text-[var(--cf-text-secondary)] font-mono">
              {asset.sha256Hash.slice(0, 16)}…
            </span>
          </div>
        )}
      </div>

      {/* Cross-Module Associations */}
      {associations && (
        <div className="space-y-2.5 border-t border-[var(--cf-border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[var(--cf-info)]" />
              CreatorFlow Usage ({associations.totalReferences})
            </h4>
          </div>

          {associations.totalReferences === 0 ? (
            <p className="text-[11px] text-[var(--cf-text-muted)]">
              Not currently linked to any project, script, scene, design, planner item, or publish kit.
            </p>
          ) : (
            <div className="space-y-1.5 text-[11px]">
              {associations.projects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-[var(--cf-text-secondary)] truncate">
                    Project: {p.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('projects')}
                    aria-label={`Open project ${p.title}`}
                    className="text-[var(--cf-info-text)] hover:opacity-80 shrink-0 ms-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {associations.scenes.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-[var(--cf-text-secondary)] truncate">
                    Scene: {s.title} ({s.parentTitle})
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('video-studio')}
                    aria-label={`Open scene ${s.title}`}
                    className="text-[var(--cf-primary-text)] hover:opacity-80 shrink-0 ms-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {associations.designs.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-[var(--cf-text-secondary)] truncate">
                    Design: {d.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('design-studio')}
                    aria-label={`Open design ${d.title}`}
                    className="text-[var(--cf-info-text)] hover:opacity-80 shrink-0 ms-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {associations.scripts.map((sc) => (
                <div
                  key={sc.id}
                  className="flex items-center justify-between bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-[var(--cf-text-secondary)] truncate">
                    Script: {sc.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('script-studio')}
                    aria-label={`Open script ${sc.title}`}
                    className="text-[var(--cf-success-text)] hover:opacity-80 shrink-0 ms-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {associations.plannerItems.map((pi) => (
                <div
                  key={pi.id}
                  className="flex items-center justify-between bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-[var(--cf-text-secondary)] truncate">
                    Planner: {pi.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('planner')}
                    aria-label={`Open planner item ${pi.title}`}
                    className="text-[var(--cf-warning-text)] hover:opacity-80 shrink-0 ms-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {associations.publishProjects.map((pp) => (
                <div
                  key={`pub-${pp.id}`}
                  className="flex items-center justify-between bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                >
                  <span className="text-[var(--cf-text-secondary)] truncate">
                    Publish Kit: {pp.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('publish-center')}
                    aria-label={`Open publish kit ${pp.title}`}
                    className="text-[var(--cf-info-text)] hover:opacity-80 shrink-0 ms-2 cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Quick Assign to Project & Scene */}
          <div className="pt-2 space-y-2">
            <select
              value={targetProject?.id || ''}
              onChange={(e) => {
                setTargetProjectId(e.target.value);
                setTargetSceneId('');
              }}
              aria-label="Target project"
              className={inputCompact}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>

            {targetProject && targetProject.scenes.length > 0 && (
              <select
                value={targetSceneId}
                onChange={(e) => setTargetSceneId(e.target.value)}
                aria-label="Target storyboard scene"
                className={inputCompact}
              >
                <option value="">Project-level link only</option>
                {targetProject.scenes.map((scene) => (
                  <option key={scene.id} value={scene.id}>
                    Scene {scene.order}: {scene.title}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              disabled={!targetProject}
              onClick={() => {
                if (!targetProject) return;
                onAssignAssetToProject(
                  asset.id,
                  targetProject.id,
                  targetSceneId || undefined
                );
              }}
              className={`${STUDIO_TOKENS.btnTertiary} w-full`}
            >
              Link to Project / Scene
            </button>
          </div>
        </div>
      )}

      {/* Export Metadata & Lifecycle Controls */}
      <div className="space-y-2 border-t border-[var(--cf-border-subtle)] pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMetadataJson}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-[11px] font-medium text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-[var(--cf-warning)]" />
            Export JSON
          </button>

          {!asset.deletedAt && (
            <button
              type="button"
              onClick={() =>
                onUpdateAsset(asset.id, {
                  isArchived: !asset.isArchived,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-[11px] font-medium text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
            >
              <Archive className="w-3.5 h-3.5 text-[var(--cf-text-muted)]" />
              {asset.isArchived ? 'Unarchive' : 'Archive'}
            </button>
          )}
        </div>

        {/* Trash / Restore / Safe Permanent Delete */}
        {!asset.deletedAt ? (
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => onTrashAsset(asset.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger-border)] border border-[var(--cf-danger-border)] text-xs font-medium text-[var(--cf-danger-text)] cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Move to Trash
            </button>
          </div>
        ) : (
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => onRestoreAsset(asset.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--cf-radius-md)] bg-[var(--cf-success-soft)] hover:bg-[var(--cf-success-border)] border border-[var(--cf-success-border)] text-xs font-semibold text-[var(--cf-success-text)] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore from Trash
            </button>

            {!confirmPermanentDelete ? (
              <button
                type="button"
                onClick={() => setConfirmPermanentDelete(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger-border)] border border-[var(--cf-danger-border)] text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Permanently…
              </button>
            ) : (
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] border border-[var(--cf-danger-border)] p-3 space-y-2">
                <div className="flex items-start gap-2 text-[11px] text-[var(--cf-danger-text)]">
                  <AlertTriangle className="w-4 h-4 text-[var(--cf-danger)] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Permanent deletion cannot be undone.</p>
                    {associations && associations.totalReferences > 0 ? (
                      <p className="mt-0.5 opacity-90">
                        This asset is still referenced in {associations.totalReferences}{' '}
                        workspace item(s). Proceeding will cleanly unlink those references and remove the stored file.
                      </p>
                    ) : (
                      <p className="mt-0.5 opacity-90">
                        Removes the stored binary file (Appwrite / IndexedDB) and catalog metadata.
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleConfirmPermanentDelete()}
                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-[var(--cf-danger)] hover:bg-[var(--cf-danger-hover)] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {deleting ? 'Deleting…' : 'Unlink & Delete Permanently'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPermanentDelete(false)}
                    className="py-1.5 px-2.5 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] text-[var(--cf-text-secondary)] text-[11px] font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
