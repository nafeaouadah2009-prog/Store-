import React, { useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FolderOpen,
  Layers,
  Link as LinkIcon,
  Palette,
  Paperclip,
  X,
} from 'lucide-react';
import type {
  DesignProject,
  PageId,
  PlatformPublishingPackage,
  PublishingPlatformId,
  ReviewContentItem,
} from '../../types/creatorflow';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import {
  createDefaultPlatformPackage,
  PUBLISHING_PLATFORM_SPECS,
  PUBLISHING_PLATFORMS,
  validateSafeHttpUrl,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface PlatformPackagingPanelProps {
  item: ReviewContentItem;
  designs: DesignProject[];
  mediaAssets: ExtendedMediaAsset[];
  onUpdateItem: (updated: ReviewContentItem) => void;
  onNavigate: (page: PageId) => void;
}

export const PlatformPackagingPanel: React.FC<PlatformPackagingPanelProps> = ({
  item,
  designs,
  mediaAssets,
  onUpdateItem,
  onNavigate,
}) => {
  const platform = item.activePackagePlatform || item.targetPlatform;
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const pkg = item.packages[platform];
  const [urlError, setUrlError] = useState<string | null>(null);

  const activeMedia = mediaAssets.filter((m) => !m.deletedAt && !m.isArchived);
  const currentMediaIds = pkg?.mediaAssetIds ?? item.mediaAssetIds ?? [];
  const attachedAssets = currentMediaIds
    .map((id) => activeMedia.find((m) => m.id === id))
    .filter((m): m is ExtendedMediaAsset => Boolean(m));

  const updatePackage = (
    patch: Partial<PlatformPublishingPackage>,
    options?: { syncItemMedia?: boolean; syncDesignId?: string | null }
  ) => {
    const nowIso = new Date().toISOString();
    const base =
      pkg ||
      createDefaultPlatformPackage(platform, {
        title: item.title,
        mediaAssetIds: item.mediaAssetIds,
        designId: item.designId,
        nowIso,
      });

    const nextPkg: PlatformPublishingPackage = {
      ...base,
      ...patch,
      updatedAt: nowIso,
    };

    onUpdateItem({
      ...item,
      designId:
        options?.syncDesignId !== undefined ? options.syncDesignId : item.designId,
      mediaAssetIds: options?.syncItemMedia
        ? Array.from(new Set([...(item.mediaAssetIds || []), ...(nextPkg.mediaAssetIds || [])]))
        : item.mediaAssetIds,
      packages: {
        ...item.packages,
        [platform]: nextPkg,
      },
      updatedAt: nowIso,
    });
  };

  const handleSelectPlatform = (nextPlatform: PublishingPlatformId) => {
    setUrlError(null);
    const nowIso = new Date().toISOString();
    const nextPackages = item.packages[nextPlatform]
      ? item.packages
      : {
          ...item.packages,
          [nextPlatform]: createDefaultPlatformPackage(nextPlatform, {
            title: pkg?.title || item.title,
            caption: pkg?.caption || '',
            cta: pkg?.cta || '',
            hashtags: pkg?.hashtags || [],
            designId: pkg?.designId ?? item.designId,
            mediaAssetIds: pkg?.mediaAssetIds ?? item.mediaAssetIds,
            nowIso,
          }),
        };

    onUpdateItem({
      ...item,
      activePackagePlatform: nextPlatform,
      packages: nextPackages,
      updatedAt: nowIso,
    });
  };

  const handleToggleMedia = (assetId: string) => {
    const exists = currentMediaIds.includes(assetId);
    const nextIds = exists
      ? currentMediaIds.filter((id) => id !== assetId)
      : [...currentMediaIds, assetId];
    updatePackage(
      {
        mediaAssetIds: nextIds,
        coverAssetId:
          pkg?.coverAssetId && nextIds.includes(pkg.coverAssetId)
            ? pkg.coverAssetId
            : nextIds[0] ?? null,
      },
      { syncItemMedia: !exists }
    );
  };

  const handleLinkUrlChange = (raw: string) => {
    const check = validateSafeHttpUrl(raw);
    if (!check.valid) {
      setUrlError(check.error || 'Invalid URL.');
    } else {
      setUrlError(null);
    }
    updatePackage({ linkUrl: raw });
  };

  const title = pkg?.title ?? item.title;

  return (
    <div className="space-y-5">
      <section className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-base font-medium text-[var(--cf-text-primary)] flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--cf-info-text)]" />
              <span>Multi-Platform Packaging (8 Target Platforms)</span>
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Each platform stores an independent saved package (title, media selection, cover,
              Design Studio link, alt text, and notes).
            </p>
          </div>

          <a
            href={spec.officialUploadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={STUDIO_TOKENS.btnSecondary}
          >
            <ExternalLink className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
            <span>{spec.officialUploadLabel}</span>
          </a>
        </div>

        {/* 8 Platform Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PUBLISHING_PLATFORMS.map((p) => {
            const pSpec = PUBLISHING_PLATFORM_SPECS[p];
            const isSelected = p === platform;
            const hasSaved = Boolean(item.packages[p]);
            const isPrimary = p === item.targetPlatform;
            return (
              <button
                key={p}
                type="button"
                onClick={() => handleSelectPlatform(p)}
                className={`rounded-xl border p-3 text-start transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-text-primary)] shadow-xs'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:border-[var(--cf-border-strong)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold truncate">{pSpec.label}</span>
                  {isPrimary && (
                    <span className="text-[10px] font-mono text-[var(--cf-info-text)] shrink-0">
                      Primary
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[10px] font-mono text-[var(--cf-text-muted)]">
                  {hasSaved
                    ? `${item.packages[p]?.mediaAssetIds?.length ?? 0} media · saved`
                    : 'Click to configure'}
                </div>
              </button>
            );
          })}
        </div>

        {/* Platform Spec Hint */}
        <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-4 py-3 text-xs text-[var(--cf-text-secondary)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-[var(--cf-info-text)]">{spec.label} Specs:</strong>{' '}
            {spec.specHint}
          </div>
          <span className="font-mono text-[11px] text-[var(--cf-text-muted)]">
            Ratios: {spec.recommendedAspectRatios.join(' / ')}
          </span>
        </div>

        {/* Package Title + Set Primary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-9 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="pkg-title" className="font-medium text-[var(--cf-text-primary)]">
                {spec.label} Title / Headline
              </label>
              {spec.maxTitleLength && (
                <span
                  className={`font-mono ${
                    title.length > spec.maxTitleLength
                      ? 'text-[var(--cf-danger-text)]'
                      : 'text-[var(--cf-text-muted)]'
                  }`}
                >
                  {title.length}/{spec.maxTitleLength}
                </span>
              )}
            </div>
            <input
              id="pkg-title"
              type="text"
              value={title}
              onChange={(e) => updatePackage({ title: e.target.value })}
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              disabled={item.targetPlatform === platform}
              onClick={() =>
                onUpdateItem({
                  ...item,
                  targetPlatform: platform,
                  updatedAt: new Date().toISOString(),
                })
              }
              className={`w-full justify-center ${STUDIO_TOKENS.btnSecondary} disabled:opacity-50`}
            >
              {item.targetPlatform === platform ? 'Primary Platform' : 'Set as Primary'}
            </button>
          </div>
        </div>

        {/* Linked Design Studio Canvas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--cf-border-subtle)]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label
                htmlFor="pkg-design"
                className="font-medium text-[var(--cf-text-primary)] flex items-center gap-1.5"
              >
                <Palette className="h-3.5 w-3.5 text-[var(--cf-primary-text)]" />
                <span>Linked Design Studio Canvas</span>
              </label>
              <button
                type="button"
                onClick={() => onNavigate('design-studio')}
                className="text-[11px] font-medium text-[var(--cf-info-text)] hover:underline cursor-pointer"
              >
                Open Design Studio
              </button>
            </div>
            <select
              id="pkg-design"
              value={pkg?.designId ?? item.designId ?? ''}
              onChange={(e) => {
                const nextDesignId = e.target.value || null;
                updatePackage({ designId: nextDesignId }, { syncDesignId: nextDesignId });
              }}
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="">No Design Studio visual linked</option>
              {designs
                .filter((d) => d.status !== 'archived')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} ({d.width}×{d.height})
                  </option>
                ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pkg-cover"
              className="block text-xs font-medium text-[var(--cf-text-primary)]"
            >
              Primary Cover / Thumbnail Asset
            </label>
            <select
              id="pkg-cover"
              value={pkg?.coverAssetId ?? ''}
              onChange={(e) =>
                updatePackage({
                  coverAssetId: e.target.value || null,
                  thumbnailAssetId: e.target.value || null,
                })
              }
              className={`w-full ${STUDIO_TOKENS.selectField}`}
            >
              <option value="">Auto (first attached media or design)</option>
              {attachedAssets.map((a) => (
                <option key={a.id} value={a.id}>
                  [{a.category.toUpperCase()}] {a.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Media Library Attachment Selector */}
        <div className="space-y-3 pt-3 border-t border-[var(--cf-border-subtle)]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
              <span>Attached Media Library Assets ({attachedAssets.length})</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('media-library')}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cf-info-text)] hover:underline cursor-pointer"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Open Media Library</span>
            </button>
          </div>

          {attachedAssets.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachedAssets.map((asset) => (
                <span
                  key={asset.id}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-info-border)] px-2.5 py-1.5 text-xs text-[var(--cf-text-primary)]"
                >
                  <span className="font-mono text-[10px] uppercase text-[var(--cf-info-text)]">
                    {asset.category}
                  </span>
                  <span className="truncate max-w-[200px]">{asset.name}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleMedia(asset.id)}
                    aria-label={`Remove ${asset.name}`}
                    className="text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <select
            defaultValue=""
            aria-label="Attach Media Library asset to platform package"
            onChange={(e) => {
              if (e.target.value) handleToggleMedia(e.target.value);
              e.target.value = '';
            }}
            className={`w-full ${STUDIO_TOKENS.selectField}`}
          >
            <option value="">Attach asset from Media Library…</option>
            {activeMedia
              .filter((m) => !currentMediaIds.includes(m.id))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  [{m.category.toUpperCase()}] {m.name} ({m.sizeLabel})
                </option>
              ))}
          </select>
        </div>

        {/* Metadata Fields: Destination Link, Alt Text, Visibility, Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--cf-border-subtle)]">
          <div className="space-y-1.5">
            <label
              htmlFor="pkg-link"
              className="text-xs font-medium text-[var(--cf-text-primary)] flex items-center gap-1.5"
            >
              <LinkIcon className="h-3.5 w-3.5 text-[var(--cf-info-text)]" />
              <span>Destination / Bio / Description URL (optional)</span>
            </label>
            <input
              id="pkg-link"
              type="url"
              value={pkg?.linkUrl ?? ''}
              onChange={(e) => handleLinkUrlChange(e.target.value)}
              placeholder="https://..."
              className={STUDIO_TOKENS.inputField}
            />
            {urlError && (
              <div className="text-[11px] text-[var(--cf-danger-text)] flex items-center gap-1">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span>{urlError}</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pkg-visibility"
              className="block text-xs font-medium text-[var(--cf-text-primary)]"
            >
              Audience / Visibility Reminder
            </label>
            <input
              id="pkg-visibility"
              type="text"
              value={pkg?.visibilityNote ?? ''}
              onChange={(e) => updatePackage({ visibilityNote: e.target.value })}
              placeholder="e.g., Public · Pin first comment with link"
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pkg-alt"
              className="block text-xs font-medium text-[var(--cf-text-primary)]"
            >
              Accessibility Alt Text
            </label>
            <input
              id="pkg-alt"
              type="text"
              value={pkg?.altText ?? ''}
              onChange={(e) => updatePackage({ altText: e.target.value })}
              placeholder="Describe the key visual for screen readers..."
              className={STUDIO_TOKENS.inputField}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pkg-notes"
              className="block text-xs font-medium text-[var(--cf-text-primary)]"
            >
              Platform-Specific Upload Notes
            </label>
            <input
              id="pkg-notes"
              type="text"
              value={pkg?.platformNotes ?? ''}
              onChange={(e) => updatePackage({ platformNotes: e.target.value })}
              placeholder="e.g., Add chapter timestamps, select cover at 0:04..."
              className={STUDIO_TOKENS.inputField}
            />
          </div>
        </div>
      </section>
    </div>
  );
};
