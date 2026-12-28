import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  Film,
  FileText,
  Image as ImageIcon,
  Layers,
  Music,
  Palette,
  Video,
} from 'lucide-react';
import type {
  DesignProject,
  MediaAsset,
  Project,
  PublishingPlatformId,
  ReviewContentItem,
  StudioScript,
  VideoProject,
} from '../../types/creatorflow';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import { getLocalMediaBlob } from '../../services/localMediaBlobStore';
import { renderDesignThumbnailDataUrl } from '../../utils/designCanvasRenderer';
import {
  PUBLISHING_PLATFORM_SPECS,
  validateSafeHttpUrl,
} from '../../utils/reviewPublishUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface ContentPreviewFrameProps {
  item: ReviewContentItem;
  platform: PublishingPlatformId;
  project?: Project;
  script?: StudioScript;
  videoProject?: VideoProject;
  design?: DesignProject;
  mediaAssets: ExtendedMediaAsset[];
  onGetCloudViewUrl?: (asset: MediaAsset) => Promise<string | null>;
}

export const ContentPreviewFrame: React.FC<ContentPreviewFrameProps> = ({
  item,
  platform,
  project,
  script,
  videoProject,
  design,
  mediaAssets,
  onGetCloudViewUrl,
}) => {
  const spec = PUBLISHING_PLATFORM_SPECS[platform];
  const pkg = item.packages[platform];
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [designPreviewUrl, setDesignPreviewUrl] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const attachedIds = useMemo(
    () =>
      Array.from(
        new Set([
          ...(pkg?.coverAssetId ? [pkg.coverAssetId] : []),
          ...(pkg?.thumbnailAssetId ? [pkg.thumbnailAssetId] : []),
          ...(pkg?.mediaAssetIds || []),
          ...(item.mediaAssetIds || []),
        ])
      ),
    [item.mediaAssetIds, pkg?.coverAssetId, pkg?.mediaAssetIds, pkg?.thumbnailAssetId]
  );

  const resolvedAssets = useMemo(
    () =>
      attachedIds
        .map((id) => mediaAssets.find((m) => m.id === id && !m.deletedAt))
        .filter((m): m is ExtendedMediaAsset => Boolean(m)),
    [attachedIds, mediaAssets]
  );

  useEffect(() => {
    setActiveSlideIndex(0);
  }, [item.id, platform, attachedIds.length]);

  useEffect(() => {
    let cancelled = false;
    const objectUrls: string[] = [];

    async function loadPreviewUrls() {
      const nextMap: Record<string, string> = {};
      for (const asset of resolvedAssets) {
        if (asset.localBlobKey) {
          try {
            const blob = await getLocalMediaBlob(asset.localBlobKey);
            if (blob && !cancelled) {
              const objUrl = URL.createObjectURL(blob);
              objectUrls.push(objUrl);
              nextMap[asset.id] = objUrl;
              continue;
            }
          } catch {
            // Fall through to cloud URL lookup
          }
        }
        if (onGetCloudViewUrl && asset.storageFileId) {
          try {
            const cloudUrl = await onGetCloudViewUrl(asset);
            if (cloudUrl && !cancelled) {
              nextMap[asset.id] = cloudUrl;
            }
          } catch {
            // Ignore unavailable remote preview
          }
        }
      }
      if (!cancelled) {
        setResolvedUrls(nextMap);
      }
    }

    void loadPreviewUrls();

    return () => {
      cancelled = true;
      for (const url of objectUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [resolvedAssets, onGetCloudViewUrl]);

  useEffect(() => {
    let cancelled = false;
    if (!design) {
      setDesignPreviewUrl(null);
      return;
    }
    if (design.thumbnailDataUrl) {
      setDesignPreviewUrl(design.thumbnailDataUrl);
      return;
    }
    renderDesignThumbnailDataUrl(design, 640)
      .then((rendered) => {
        if (!cancelled) setDesignPreviewUrl(rendered);
      })
      .catch(() => {
        if (!cancelled) setDesignPreviewUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [design]);

  const title = (pkg?.title || item.title || '').trim();
  const caption = (pkg?.caption || '').trim();
  const cta = (pkg?.cta || '').trim();
  const hashtags = pkg?.hashtags || [];
  const safeLink = pkg?.linkUrl ? validateSafeHttpUrl(pkg.linkUrl) : null;

  const isVertical =
    platform === 'TikTok' ||
    platform === 'YouTube Shorts' ||
    item.contentFormat === 'Short-form Vertical';
  const isWide = platform === 'YouTube' || item.contentFormat === 'Long-form Video';

  const visualAssets = resolvedAssets.filter(
    (a) => a.category === 'image' || a.category === 'video'
  );
  const audioAssets = resolvedAssets.filter((a) => a.category === 'audio');
  const currentVisual = visualAssets[activeSlideIndex] || null;
  const currentVisualUrl = currentVisual ? resolvedUrls[currentVisual.id] : undefined;

  const hookSection = script?.sections?.find((s) => s.type === 'hook' || s.type === 'opening');
  const scriptHook = (
    hookSection?.content ||
    hookSection?.dialogue ||
    project?.script?.hook ||
    ''
  ).trim();

  const renderMediaStage = () => {
    if (currentVisual && currentVisualUrl) {
      if (currentVisual.category === 'video') {
        return (
          <div className="relative w-full h-full bg-black flex items-center justify-center">
            <video
              src={currentVisualUrl}
              controls
              playsInline
              className="w-full h-full object-contain max-h-[380px]"
            />
          </div>
        );
      }
      return (
        <img
          src={currentVisualUrl}
          alt={pkg?.altText || currentVisual.name}
          className="w-full h-full object-cover max-h-[380px]"
        />
      );
    }

    if (designPreviewUrl) {
      return (
        <div className="relative w-full h-full bg-slate-950 flex items-center justify-center">
          <img
            src={designPreviewUrl}
            alt={design?.title || 'Design Studio Visual'}
            className="w-full h-full object-contain max-h-[380px]"
          />
          <span className="absolute top-2.5 start-2.5 rounded-lg bg-slate-950/90 border border-white/15 px-2 py-0.5 text-[10px] font-mono text-cyan-300">
            Design Studio · {design?.width}×{design?.height}
          </span>
        </div>
      );
    }

    if (currentVisual) {
      return (
        <div className="flex flex-col items-center justify-center p-6 text-center space-y-2 bg-slate-950 min-h-[210px] w-full">
          {currentVisual.category === 'video' ? (
            <Film className="h-8 w-8 text-violet-300" />
          ) : (
            <ImageIcon className="h-8 w-8 text-cyan-300" />
          )}
          <div className="text-xs font-semibold text-white">{currentVisual.name}</div>
          <div className="text-[11px] text-slate-300 max-w-xs">
            Metadata reference ({currentVisual.formatLabel} · {currentVisual.sizeLabel}). Binary
            preview is available once uploaded to local storage or Appwrite Cloud.
          </div>
        </div>
      );
    }

    if (videoProject && videoProject.scenes.length > 0) {
      const firstScene = videoProject.scenes[0];
      return (
        <div className="flex flex-col justify-between p-5 bg-slate-950 min-h-[210px] w-full space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-violet-300">
            <span className="inline-flex items-center gap-1.5">
              <Video className="h-3.5 w-3.5" />
              Video Studio Storyboard ({videoProject.scenes.length} scenes)
            </span>
            <span>{videoProject.aspectRatio}</span>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-white">
              Scene 1: {firstScene.title}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed line-clamp-3">
              {firstScene.visualDescription || firstScene.narration || 'Storyboard scene linked.'}
            </p>
          </div>
          <div className="text-[11px] text-amber-300 flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>No exported MP4/image attached yet — showing saved storyboard data.</span>
          </div>
        </div>
      );
    }

    if (audioAssets.length > 0) {
      const firstAudio = audioAssets[0];
      const audioUrl = resolvedUrls[firstAudio.id];
      return (
        <div className="p-5 bg-slate-950 w-full space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <Music className="h-4 w-4" />
            <span>{firstAudio.name}</span>
          </div>
          {audioUrl ? (
            <audio src={audioUrl} controls className="w-full" />
          ) : (
            <div className="text-[11px] text-slate-300">
              Audio metadata linked ({firstAudio.formatLabel} · {firstAudio.sizeLabel}).
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center justify-center p-6 text-center space-y-2 bg-slate-950 min-h-[180px] w-full">
        <Layers className="h-7 w-7 text-slate-400" />
        <div className="text-xs font-semibold text-slate-100">
          No visual or media asset attached yet
        </div>
        <p className="text-[11px] text-slate-300 max-w-xs">
          Attach a Media Library file or link a Design Studio canvas in Platform Packaging to
          inspect the real visual here.
        </p>
      </div>
    );
  };

  return (
    <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
        <div>
          <h3 className="font-editorial text-sm font-medium text-[var(--cf-text-primary)]">
            {spec.label} Realistic Preview
          </h3>
          <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
            Rendered strictly from your saved copy, linked Media Library files, and Design Studio
            canvases.
          </p>
        </div>
        <span className="rounded-lg bg-[var(--cf-info-soft)] border border-[var(--cf-info-border)] px-2.5 py-1 text-[11px] font-mono text-[var(--cf-info-text)]">
          {item.contentFormat} · {spec.shortLabel}
        </span>
      </div>

      {/* Realistic Platform Card Frame */}
      <div
        className={`mx-auto rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] overflow-hidden shadow-[var(--cf-shadow-md)] ${
          isVertical ? 'max-w-[340px]' : isWide ? 'max-w-[640px]' : 'max-w-[480px]'
        }`}
      >
        {/* Creator Preview Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-[var(--cf-primary)] flex items-center justify-center text-xs font-bold text-[var(--cf-primary-foreground)] shrink-0">
              CF
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                Creator Preview · {spec.label}
              </div>
              <div className="text-[10px] font-mono text-[var(--cf-text-muted)]">
                {item.plannedPublishDate
                  ? `Target: ${item.plannedPublishDate}${
                      item.plannedPublishTime ? ` · ${item.plannedPublishTime}` : ''
                    }`
                  : 'Unscheduled draft preview'}
              </div>
            </div>
          </div>
          <span className="text-[10px] font-mono text-[var(--cf-text-muted)] uppercase">
            {item.status}
          </span>
        </div>

        {/* Media / Visual Viewport (Protected Dark Media Stage) */}
        <div
          data-design-canvas-stage="true"
          className={`relative border-b border-[var(--cf-border-subtle)] overflow-hidden ${
            isVertical ? 'aspect-[9/14]' : isWide ? 'aspect-video' : 'aspect-[4/3]'
          } flex items-center justify-center bg-slate-950`}
        >
          {renderMediaStage()}
        </div>

        {/* Carousel Slide Selector (only when multiple real visual assets exist) */}
        {visualAssets.length > 1 && (
          <div className="flex items-center justify-between px-4 py-2 bg-[var(--cf-bg-elevated)] border-b border-[var(--cf-border-subtle)] text-[11px]">
            <span className="text-[var(--cf-text-muted)] font-mono">
              Slide {activeSlideIndex + 1} of {visualAssets.length}
            </span>
            <div className="flex items-center gap-1.5">
              {visualAssets.map((a, idx) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setActiveSlideIndex(idx)}
                  aria-label={`View slide ${idx + 1}: ${a.name}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === activeSlideIndex
                      ? 'w-5 bg-[var(--cf-primary)]'
                      : 'w-2 bg-[var(--cf-border-strong)]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* Saved Title, Caption, CTA, Hashtags, Link */}
        <div className="p-4 space-y-2.5 text-start bg-[var(--cf-bg-elevated)]">
          {title && (
            <div className="text-sm font-semibold text-[var(--cf-text-primary)] leading-snug">
              {title}
            </div>
          )}

          {caption ? (
            <div className="text-xs text-[var(--cf-text-secondary)] whitespace-pre-wrap leading-relaxed">
              {caption}
            </div>
          ) : (
            <div className="text-xs italic text-[var(--cf-text-muted)]">
              No caption saved yet for {spec.label}.
            </div>
          )}

          {cta && (
            <div className="rounded-lg bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] px-3 py-1.5 text-xs text-[var(--cf-primary-text)]">
              <strong>CTA:</strong> {cta}
            </div>
          )}

          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {hashtags.map((tag) => (
                <span key={tag} className="text-[11px] font-mono text-[var(--cf-info-text)]">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {safeLink && safeLink.valid && safeLink.normalizedUrl && (
            <a
              href={safeLink.normalizedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] text-[var(--cf-info-text)] hover:underline pt-1"
            >
              <ExternalLink className="h-3 w-3" />
              <span className="truncate max-w-[320px]">{safeLink.normalizedUrl}</span>
            </a>
          )}
        </div>
      </div>

      {/* Linked Source Context Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3">
          <div className="flex items-center gap-1.5 text-[var(--cf-text-muted)] mb-1">
            <FileText className="h-3.5 w-3.5 text-[var(--cf-info)]" />
            <span>Linked Script Hook</span>
          </div>
          <div className="text-[var(--cf-text-primary)] line-clamp-2">
            {scriptHook || 'No linked script hook saved.'}
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3">
          <div className="flex items-center gap-1.5 text-[var(--cf-text-muted)] mb-1">
            <Palette className="h-3.5 w-3.5 text-[var(--cf-primary)]" />
            <span>Linked Design</span>
          </div>
          <div className="text-[var(--cf-text-primary)] truncate">
            {design ? `${design.title} (${design.width}×${design.height})` : 'None linked'}
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3">
          <div className="flex items-center gap-1.5 text-[var(--cf-text-muted)] mb-1">
            <ImageIcon className="h-3.5 w-3.5 text-[var(--cf-success)]" />
            <span>Attached Media</span>
          </div>
          <div className="text-[var(--cf-text-primary)]">
            {resolvedAssets.length} active file{resolvedAssets.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>
    </div>
  );
};
