import React, { useEffect, useState } from 'react';
import {
  FileText,
  Film,
  Image as ImageIcon,
  Music,
  FileCode2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Loader2,
  AlertCircle,
  Download,
  HardDrive,
} from 'lucide-react';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import { getLocalMediaBlob } from '../../services/localMediaBlobStore';
import { extractSafeExtension } from '../../utils/mediaLibraryUtils';

interface MediaPreviewPlayerProps {
  asset: ExtendedMediaAsset;
  authUserId?: string | null;
  onGetCloudViewUrl?: (fileId: string) => Promise<string | null>;
  onDownloadAsset?: (asset: ExtendedMediaAsset) => void;
  compact?: boolean;
}

export const MediaPreviewPlayer: React.FC<MediaPreviewPlayerProps> = ({
  asset,
  authUserId,
  onGetCloudViewUrl,
  onDownloadAsset,
  compact = false,
}) => {
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState<string | null>(asset.textExcerpt || null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);

  const ext = extractSafeExtension(asset.originalFileName || asset.name);
  const isPdf = asset.mimeType === 'application/pdf' || ext === 'pdf';
  const isPlainText =
    asset.mimeType === 'text/plain' ||
    asset.mimeType === 'application/json' ||
    ext === 'txt' ||
    ext === 'json';
  const isDocx =
    ext === 'docx' ||
    asset.mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | null = null;

    setZoom(100);
    setErrorMsg(null);
    setMediaUrl(null);
    setTextPreview(asset.textExcerpt || null);

    async function loadPreview() {
      // 1. Prefer local IndexedDB binary blob when present (Guest Mode & local cache)
      if (asset.localBlobKey) {
        setLoading(true);
        try {
          const blob = await getLocalMediaBlob(asset.localBlobKey);
          if (!active) return;
          if (blob) {
            if (isPlainText) {
              const txt = await blob.slice(0, 32768).text();
              if (active) setTextPreview(txt);
            } else if (!isDocx) {
              objectUrlToRevoke = URL.createObjectURL(blob);
              setMediaUrl(objectUrlToRevoke);
            }
            setLoading(false);
            return;
          }
        } catch {
          if (active) {
            setErrorMsg('Local browser binary data could not be loaded from IndexedDB.');
          }
        }
        if (active) setLoading(false);
      }

      // 2. Otherwise use verified owner Appwrite Storage URL when authenticated
      if (asset.storageFileId && authUserId && onGetCloudViewUrl && !isDocx) {
        setLoading(true);
        try {
          const viewUrl = await onGetCloudViewUrl(asset.storageFileId);
          if (!active) return;
          if (viewUrl) {
            setMediaUrl(viewUrl);
          }
        } catch (err) {
          if (active) {
            setErrorMsg(
              err instanceof Error
                ? err.message
                : 'Unable to load private cloud preview.'
            );
          }
        } finally {
          if (active) setLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      active = false;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [
    asset.id,
    asset.localBlobKey,
    asset.storageFileId,
    asset.textExcerpt,
    authUserId,
    isDocx,
    isPlainText,
    onGetCloudViewUrl,
  ]);

  const heightClass = compact ? 'h-40' : 'min-h-[210px] max-h-[340px]';

  if (loading) {
    return (
      <div
        className={`${heightClass} rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] flex flex-col items-center justify-center gap-2 text-xs text-[var(--cf-text-muted)]`}
      >
        <Loader2 className="w-5 h-5 text-[var(--cf-info)] animate-spin" />
        <span>Loading file preview…</span>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div
        className={`${heightClass} rounded-[var(--cf-radius-md)] bg-[var(--cf-danger-soft)] border border-[var(--cf-danger-border)] p-4 flex flex-col items-center justify-center text-center gap-2`}
      >
        <AlertCircle className="w-6 h-6 text-[var(--cf-danger)]" />
        <p className="text-xs text-[var(--cf-danger-text)]">{errorMsg}</p>
      </div>
    );
  }

  // Image real preview + zoom controls (protected dark media stage)
  if (asset.category === 'image' && mediaUrl) {
    return (
      <div className="space-y-2">
        <div
          data-design-canvas-stage="true"
          className={`${heightClass} rounded-[var(--cf-radius-md)] bg-slate-950 border border-[var(--cf-border-subtle)] overflow-auto flex items-center justify-center p-2`}
        >
          <img
            src={mediaUrl}
            alt={asset.name}
            style={{ width: `${zoom}%`, maxWidth: zoom === 100 ? '100%' : 'none' }}
            className="rounded-lg object-contain max-h-[300px] transition-all"
          />
        </div>
        {!compact && (
          <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[var(--cf-text-muted)]">
            <span className="font-mono tabular-nums">
              {asset.width && asset.height
                ? `${asset.width}×${asset.height}px`
                : asset.durationOrDimensions || 'Image'}{' '}
              · {asset.sizeLabel}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(50, z - 25))}
                aria-label="Zoom out"
                className="p-1 rounded-lg bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono w-10 text-center tabular-nums text-[var(--cf-text-primary)]">
                {zoom}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(250, z + 25))}
                aria-label="Zoom in"
                className="p-1 rounded-lg bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                aria-label="Reset zoom"
                className="p-1 rounded-lg bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Video real HTML5 playback (protected dark video stage)
  if (asset.category === 'video' && mediaUrl) {
    return (
      <div className="space-y-1.5">
        <div
          data-design-canvas-stage="true"
          className="rounded-[var(--cf-radius-md)] bg-black border border-[var(--cf-border-subtle)] overflow-hidden"
        >
          <video
            key={mediaUrl}
            src={mediaUrl}
            controls
            playsInline
            preload="metadata"
            className="w-full max-h-[280px] object-contain"
          />
        </div>
        {!compact && (
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--cf-text-muted)] px-1 tabular-nums">
            <span>{asset.durationOrDimensions || 'Video stream'}</span>
            <span>{asset.sizeLabel}</span>
          </div>
        )}
      </div>
    );
  }

  // Audio real HTML5 playback
  if (asset.category === 'audio' && mediaUrl) {
    return (
      <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-success-soft)] border border-[var(--cf-success-border)] p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-success-border)] flex items-center justify-center shrink-0">
            <Music className="w-5 h-5 text-[var(--cf-success)]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
              {asset.name}
            </p>
            <p className="text-[11px] font-mono text-[var(--cf-text-muted)] tabular-nums">
              {asset.durationOrDimensions || 'Audio'} · {asset.sizeLabel}
            </p>
          </div>
        </div>
        <audio key={mediaUrl} src={mediaUrl} controls preload="metadata" className="w-full h-9" />
      </div>
    );
  }

  // PDF document preview
  if (isPdf && mediaUrl) {
    return (
      <div className="space-y-2">
        <div className="h-[260px] rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] overflow-hidden">
          <iframe
            src={mediaUrl}
            title={`PDF preview: ${asset.name}`}
            sandbox="allow-same-origin"
            className="w-full h-full border-0"
          />
        </div>
        <p className="text-[11px] text-[var(--cf-text-muted)] px-1">
          Inline browser PDF preview. If your browser blocks embedded PDFs, use Download below.
        </p>
      </div>
    );
  }

  // Plain text / JSON safe text preview (React text node — never HTML injection)
  if (isPlainText && textPreview !== null) {
    return (
      <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3 space-y-2">
        <div className="flex items-center justify-between text-[11px] text-[var(--cf-text-muted)] border-b border-[var(--cf-border-subtle)] pb-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono uppercase">
            <FileCode2 className="w-3.5 h-3.5 text-[var(--cf-warning)]" />
            {ext.toUpperCase() || 'TEXT'} Preview
          </span>
          <span className="font-mono tabular-nums">{asset.sizeLabel}</span>
        </div>
        <pre className="text-[11px] leading-relaxed text-[var(--cf-text-secondary)] font-mono whitespace-pre-wrap break-words max-h-[220px] overflow-auto">
          {textPreview.slice(0, 4000)}
          {textPreview.length > 4000 ? '\n… (truncated preview — download for full file)' : ''}
        </pre>
      </div>
    );
  }

  // Honest Unsupported Preview / Metadata-only Fallback (protected dark preview stage)
  const hasDownloadableBytes = Boolean(asset.localBlobKey || (asset.storageFileId && authUserId));
  return (
    <div
      data-design-canvas-stage="true"
      className={`rounded-[var(--cf-radius-md)] bg-slate-900 bg-gradient-to-br ${
        asset.previewTint || 'from-slate-800/80 to-slate-950/90'
      } border border-white/10 p-5 flex flex-col items-center justify-center text-center gap-2`}
    >
      {asset.category === 'video' ? (
        <Film className="w-9 h-9 text-violet-300" />
      ) : asset.category === 'audio' ? (
        <Music className="w-9 h-9 text-emerald-300" />
      ) : asset.category === 'document' ? (
        <FileText className="w-9 h-9 text-amber-300" />
      ) : asset.category === 'other' ? (
        <FileCode2 className="w-9 h-9 text-slate-200" />
      ) : (
        <ImageIcon className="w-9 h-9 text-cyan-300" />
      )}
      <p className="text-xs font-semibold text-white truncate max-w-full">{asset.name}</p>
      <p className="text-[11px] font-mono text-slate-200 tabular-nums">
        {asset.durationOrDimensions || asset.formatLabel} · {asset.sizeLabel}
      </p>
      <p className="text-[11px] text-slate-200/90 max-w-xs leading-relaxed">
        {isDocx
          ? 'Browser inline preview is not natively supported for DOCX files. Download the file to open it locally.'
          : asset.isSampleData
          ? 'Demo catalog placeholder — no binary file stored yet. Upload a real file to preview or play it here.'
          : !hasDownloadableBytes
          ? asset.storageFileId && !authUserId
            ? 'Stored in private Appwrite Cloud. Sign in to verify ownership and preview or download this asset.'
            : 'Metadata-only record — binary bytes are not stored in this browser.'
          : 'Inline preview is unavailable for this format. Use Download to open on your device.'}
      </p>
      {hasDownloadableBytes && onDownloadAsset && (
        <button
          type="button"
          onClick={() => onDownloadAsset(asset)}
          className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-xs font-medium text-cyan-300 cursor-pointer transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          Download File
        </button>
      )}
      {!hasDownloadableBytes && (
        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-300 mt-1">
          <HardDrive className="w-3 h-3" />
          {asset.storageProvider === 'appwrite'
            ? 'Private Cloud (Sign-In Required)'
            : 'No Local Binary Attached'}
        </span>
      )}
    </div>
  );
};
