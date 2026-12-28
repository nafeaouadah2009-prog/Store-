import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Film,
  Image as ImageIcon,
  Link2,
  Music,
  Plus,
  Trash2,
  Unlink,
  Upload,
} from 'lucide-react';
import type {
  MediaAsset,
  VideoProductionProject,
  VideoScene,
} from '../../types/creatorflow';
import {
  computeVideoMediaAudit,
  createVideoEntityId,
} from '../../utils/videoStudioUtils';

interface VideoMediaIntegrationPanelProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  onChangeProject: (patch: Partial<VideoProductionProject>) => void;
  onUpdateScenes: (scenes: VideoScene[]) => void;
  onUploadMediaAsset: (file: File, projectId?: string) => Promise<MediaAsset | null>;
}

export const VideoMediaIntegrationPanel: React.FC<VideoMediaIntegrationPanelProps> = ({
  project,
  mediaAssets,
  onChangeProject,
  onUpdateScenes,
  onUploadMediaAsset,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [targetSceneId, setTargetSceneId] = useState<string>(project.scenes[0]?.id || '');
  const [newReqLabel, setNewReqLabel] = useState('');
  const [newReqCategory, setNewReqCategory] = useState<'image' | 'video' | 'audio'>('video');
  const [uploading, setUploading] = useState(false);
  const [previewAssetId, setPreviewAssetId] = useState<string | null>(null);
  const [brokenPreviewIds, setBrokenPreviewIds] = useState<Record<string, boolean>>({});

  const audit = useMemo(
    () => computeVideoMediaAudit(project, mediaAssets),
    [project, mediaAssets]
  );

  const previewAsset = mediaAssets.find((a) => a.id === previewAssetId) || null;

  const attachAssetToProject = (assetId: string) => {
    if (!project.projectMediaAssetIds.includes(assetId)) {
      onChangeProject({
        projectMediaAssetIds: [...project.projectMediaAssetIds, assetId],
      });
    }
  };

  const attachAssetToScene = (sceneId: string, asset: MediaAsset) => {
    attachAssetToProject(asset.id);
    onUpdateScenes(
      project.scenes.map((sc) => {
        if (sc.id !== sceneId) return sc;
        const existingIds = sc.mediaAssetIds || [];
        return {
          ...sc,
          assignedAssetId: asset.id,
          ...(asset.category === 'image' ? { associatedImageId: asset.id } : {}),
          ...(asset.category === 'video' ? { associatedVideoId: asset.id } : {}),
          mediaAssetIds: existingIds.includes(asset.id) ? existingIds : [...existingIds, asset.id],
        };
      })
    );
  };

  // Detaches association cleanly WITHOUT deleting the original Media Library asset
  const detachAssetFromScene = (sceneId: string, assetId: string) => {
    onUpdateScenes(
      project.scenes.map((sc) => {
        if (sc.id !== sceneId) return sc;
        return {
          ...sc,
          assignedAssetId: sc.assignedAssetId === assetId ? undefined : sc.assignedAssetId,
          associatedImageId: sc.associatedImageId === assetId ? undefined : sc.associatedImageId,
          associatedVideoId: sc.associatedVideoId === assetId ? undefined : sc.associatedVideoId,
          mediaAssetIds: (sc.mediaAssetIds || []).filter((id) => id !== assetId),
        };
      })
    );
  };

  const detachAssetFromProject = (assetId: string) => {
    onChangeProject({
      projectMediaAssetIds: project.projectMediaAssetIds.filter((id) => id !== assetId),
      requiredMediaItems: project.requiredMediaItems.map((item) =>
        item.fulfilledAssetId === assetId ? { ...item, fulfilledAssetId: null } : item
      ),
    });
    onUpdateScenes(
      project.scenes.map((sc) => ({
        ...sc,
        assignedAssetId: sc.assignedAssetId === assetId ? undefined : sc.assignedAssetId,
        associatedImageId: sc.associatedImageId === assetId ? undefined : sc.associatedImageId,
        associatedVideoId: sc.associatedVideoId === assetId ? undefined : sc.associatedVideoId,
        mediaAssetIds: (sc.mediaAssetIds || []).filter((id) => id !== assetId),
      }))
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const created = await onUploadMediaAsset(file, project.projectId || undefined);
      if (created) {
        if (targetSceneId) {
          attachAssetToScene(targetSceneId, created);
        } else {
          attachAssetToProject(created.id);
        }
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const addRequiredMedia = () => {
    if (!newReqLabel.trim()) return;
    onChangeProject({
      requiredMediaItems: [
        ...project.requiredMediaItems,
        {
          id: createVideoEntityId('reqm'),
          label: newReqLabel.trim(),
          category: newReqCategory,
          sceneId: targetSceneId || null,
          fulfilledAssetId: null,
        },
      ],
    });
    setNewReqLabel('');
  };

  const getCategoryIcon = (cat: MediaAsset['category']) => {
    if (cat === 'image') return <ImageIcon className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-300" />;
    if (cat === 'video') return <Film className="h-3.5 w-3.5 text-violet-600 dark:text-violet-300" />;
    return <Music className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" />;
  };

  return (
    <div className="space-y-5">
      {/* Audit Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Linked Assets</div>
          <div className="mt-1 font-mono text-xl font-bold text-cyan-700 dark:text-cyan-300">
            {audit.attachedAssetIds.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Scenes Missing Media</div>
          <div className="mt-1 font-mono text-xl font-bold text-amber-700 dark:text-amber-300">
            {audit.scenesMissingMedia.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Missing Required Items</div>
          <div className="mt-1 font-mono text-xl font-bold text-rose-700 dark:text-rose-300">
            {audit.missingRequiredItems.length}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Unused Project Assets</div>
          <div className="mt-1 font-mono text-xl font-bold text-[var(--cf-text-primary)]">
            {audit.unusedProjectAssets.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Browse & Upload Media Library */}
        <div className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                Media Library Browser
              </h3>
              <p className="text-[11px] text-[var(--cf-text-muted)]">
                Attach existing library media or upload a new file. Detaching never deletes the original asset.
              </p>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,audio/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--cf-primary-hover)] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Upload Asset'}
              </button>
            </div>
          </div>

          {project.scenes.length > 0 && (
            <label className="block space-y-1">
              <span className="text-[11px] text-[var(--cf-text-muted)]">Attach Target Scene</span>
              <select
                value={targetSceneId}
                onChange={(e) => setTargetSceneId(e.target.value)}
                className="w-full rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                {project.scenes.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    Scene #{sc.order}: {sc.title}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="max-h-72 space-y-2 overflow-y-auto pe-1">
            {mediaAssets.map((asset) => {
              const isLinked = audit.attachedAssetIds.includes(asset.id);
              return (
                <div
                  key={asset.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewAssetId(asset.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-start"
                  >
                    {getCategoryIcon(asset.category)}
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[var(--cf-text-primary)]">
                        {asset.name}
                      </div>
                      <div className="text-[10px] text-[var(--cf-text-muted)]">
                        {asset.formatLabel} · {asset.sizeLabel}
                        {asset.durationOrDimensions ? ` · ${asset.durationOrDimensions}` : ''}
                      </div>
                    </div>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    {targetSceneId && (
                      <button
                        type="button"
                        onClick={() => attachAssetToScene(targetSceneId, asset)}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/12 px-2 py-1 text-[11px] font-medium text-cyan-800 transition hover:bg-cyan-500/20 dark:text-cyan-200"
                      >
                        <Link2 className="h-3 w-3" />
                        Link Scene
                      </button>
                    )}
                    {isLinked && (
                      <button
                        type="button"
                        onClick={() => detachAssetFromProject(asset.id)}
                        title="Detach from video project (keeps original asset)"
                        aria-label={`Detach ${asset.name}`}
                        className="rounded-lg border border-[var(--cf-border-subtle)] p-1 text-[var(--cf-text-muted)] transition hover:text-amber-600 dark:hover:text-amber-200"
                      >
                        <Unlink className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {previewAsset && (
            <div className="rounded-xl border border-cyan-500/35 bg-[var(--cf-bg-inset)] p-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-[var(--cf-text-primary)]">{previewAsset.name}</strong>
                <button
                  type="button"
                  onClick={() => setPreviewAssetId(null)}
                  className="text-[11px] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]"
                >
                  Close
                </button>
              </div>
              {previewAsset.previewUrl &&
              previewAsset.category === 'image' &&
              !brokenPreviewIds[previewAsset.id] ? (
                <img
                  src={previewAsset.previewUrl}
                  alt={previewAsset.name}
                  onError={() =>
                    setBrokenPreviewIds((prev) => ({ ...prev, [previewAsset.id]: true }))
                  }
                  className="mt-2 max-h-40 rounded-lg object-contain"
                />
              ) : previewAsset.previewUrl && previewAsset.category === 'video' ? (
                <video
                  src={previewAsset.previewUrl}
                  controls
                  className="mt-2 max-h-40 w-full rounded-lg"
                />
              ) : previewAsset.previewUrl && previewAsset.category === 'audio' ? (
                <audio src={previewAsset.previewUrl} controls className="mt-2 w-full" />
              ) : (
                <p className="mt-1.5 text-[11px] text-[var(--cf-text-muted)]">
                  Metadata record ({previewAsset.formatLabel} · {previewAsset.sizeLabel}). Upload a local media file to preview inline.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right: Media Preparation Checklist & Scene Media Organization */}
        <div className="space-y-4 xl:col-span-6">
          <div className="space-y-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
              Media Preparation &amp; Missing Assets
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newReqLabel}
                onChange={(e) => setNewReqLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addRequiredMedia();
                  }
                }}
                placeholder="Required asset (e.g., B-roll desk setup, intro music)..."
                className="flex-1 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:border-[var(--cf-primary)] focus:outline-none"
              />
              <select
                aria-label="Required media category"
                value={newReqCategory}
                onChange={(e) =>
                  setNewReqCategory(e.target.value as 'image' | 'video' | 'audio')
                }
                className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
              >
                <option value="video">Video</option>
                <option value="image">Image</option>
                <option value="audio">Audio</option>
              </select>
              <button
                type="button"
                onClick={addRequiredMedia}
                className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/35 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-500/20 dark:text-cyan-200"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>

            {project.requiredMediaItems.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)]">
                No required media items listed yet. Add needed B-roll, graphics, or audio tracks to audit readiness.
              </p>
            ) : (
              <div className="space-y-2">
                {project.requiredMediaItems.map((req) => (
                  <div
                    key={req.id}
                    className="flex flex-col gap-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-2">
                      {!req.fulfilledAssetId && (
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                      <span className="font-medium text-[var(--cf-text-primary)]">{req.label}</span>
                      <span className="rounded border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--cf-text-secondary)]">
                        {req.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label={`Fulfill ${req.label}`}
                        value={req.fulfilledAssetId || ''}
                        onChange={(e) =>
                          onChangeProject({
                            requiredMediaItems: project.requiredMediaItems.map((item) =>
                              item.id === req.id
                                ? { ...item, fulfilledAssetId: e.target.value || null }
                                : item
                            ),
                          })
                        }
                        className="rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2 py-1 text-[11px] text-[var(--cf-text-primary)] focus:border-[var(--cf-primary)] focus:outline-none"
                      >
                        <option value="">Missing — Link asset...</option>
                        {mediaAssets.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeProject({
                            requiredMediaItems: project.requiredMediaItems.filter(
                              (i) => i.id !== req.id
                            ),
                          })
                        }
                        aria-label={`Remove required media ${req.label}`}
                        className="text-[var(--cf-text-muted)] transition hover:text-rose-600 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Media Organized by Scene */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
              Assets Organized by Scene
            </h3>
            <div className="max-h-64 space-y-2 overflow-y-auto pe-1">
              {project.scenes.map((sc) => {
                const ids = Array.from(
                  new Set(
                    [
                      sc.assignedAssetId,
                      sc.associatedImageId,
                      sc.associatedVideoId,
                      ...(sc.mediaAssetIds || []),
                    ].filter((x): x is string => Boolean(x))
                  )
                );
                return (
                  <div
                    key={sc.id}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--cf-text-primary)]">
                        Scene #{sc.order}: {sc.title}
                      </span>
                      <span className="text-[10px] text-[var(--cf-text-muted)]">
                        {ids.length} asset{ids.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    {ids.length === 0 ? (
                      <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300/90">
                        No media linked yet.
                      </p>
                    ) : (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {ids.map((id) => {
                          const asset = mediaAssets.find((m) => m.id === id);
                          return (
                            <span
                              key={id}
                              className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/12 px-2 py-0.5 text-[11px] text-cyan-800 dark:text-cyan-100"
                            >
                              {asset?.name || id}
                              <button
                                type="button"
                                onClick={() => detachAssetFromScene(sc.id, id)}
                                aria-label={`Unlink ${asset?.name || id} from scene ${sc.order}`}
                                className="text-cyan-700 hover:text-rose-600 dark:text-cyan-300 dark:hover:text-rose-300"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
