import React, { useRef, useState } from 'react';
import {
  Upload,
  X,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Copy,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { formatBytes } from '../../utils/mediaLibraryUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

export interface MediaUploadQueueItem {
  id: string;
  file: File;
  fileName: string;
  sizeBytes: number;
  status: 'validating' | 'uploading' | 'completed' | 'failed' | 'cancelled';
  progressPercent: number;
  destination: 'appwrite-cloud' | 'local-indexeddb';
  errorMessage?: string;
  duplicateWarning?: string;
  createdAssetId?: string;
}

interface MediaUploadQueueProps {
  items: MediaUploadQueueItem[];
  isSignedIn: boolean;
  hasCloudUpload: boolean;
  onSelectFiles: (files: File[]) => void;
  onCancelItem: (queueId: string) => void;
  onRetryItem: (queueId: string) => void;
  onDismissItem: (queueId: string) => void;
  onClearFinished: () => void;
  onInspectAsset?: (assetId: string) => void;
}

const ACCEPTED_EXTENSIONS =
  '.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov,.mp3,.wav,.m4a,.ogg,.pdf,.txt,.docx,.json';

export const MediaUploadQueue: React.FC<MediaUploadQueueProps> = ({
  items,
  isSignedIn,
  hasCloudUpload,
  onSelectFiles,
  onCancelItem,
  onRetryItem,
  onDismissItem,
  onClearFinished,
  onInspectAsset,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFileList = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const files = Array.from(list);
    onSelectFiles(files);
  };

  const finishedCount = items.filter(
    (i) => i.status === 'completed' || i.status === 'cancelled' || i.status === 'failed'
  ).length;

  return (
    <div className="space-y-3">
      {/* Dropzone & Mobile Multi-File Picker */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFileList(e.dataTransfer.files);
        }}
        className={`rounded-[var(--cf-radius-lg)] border-2 border-dashed p-4 sm:p-5 transition-all ${
          dragActive
            ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)]'
            : 'border-[var(--cf-border-strong)] bg-[var(--cf-bg-elevated)] hover:border-[var(--cf-primary-border)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_EXTENSIONS}
          onChange={(e) => {
            handleFileList(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[var(--cf-radius-md)] bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5 text-[var(--cf-primary-text)]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                Drag &amp; drop media files or select from your device
              </p>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5 leading-relaxed">
                Supports PNG, JPG, WebP, GIF, MP4, WebM, MOV, MP3, WAV, M4A, OGG, PDF, TXT, DOCX, JSON (max 25 MB/file). SVG &amp; executables blocked for security.
              </p>
              <p className="text-[11px] text-[var(--cf-text-secondary)] mt-1.5 inline-flex items-center gap-1.5">
                {isSignedIn && hasCloudUpload ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-[var(--cf-info)] shrink-0" />
                    <span>Uploading to Private Appwrite Storage (owner-only permissions)</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5 text-[var(--cf-primary)] shrink-0" />
                    <span>Guest Mode: Binary files stored locally in browser IndexedDB (never bloats localStorage)</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={STUDIO_TOKENS.btnPrimary}
          >
            <Upload className="w-4 h-4" />
            <span>Choose Files</span>
          </button>
        </div>
      </div>

      {/* Active & Recent Queue */}
      {items.length > 0 && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-3.5 space-y-2.5`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
              Upload Queue ({items.length})
            </span>
            {finishedCount > 0 && (
              <button
                type="button"
                onClick={onClearFinished}
                className="text-[11px] font-medium text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
              >
                Clear finished ({finishedCount})
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pe-0.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2">
                    {item.status === 'uploading' || item.status === 'validating' ? (
                      <Loader2 className="w-4 h-4 text-[var(--cf-info)] animate-spin shrink-0" />
                    ) : item.status === 'completed' ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--cf-success)] shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[var(--cf-danger)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--cf-text-primary)] truncate">
                        {item.fileName}
                      </p>
                      <p className="text-[11px] font-mono text-[var(--cf-text-muted)] tabular-nums">
                        {formatBytes(item.sizeBytes)} ·{' '}
                        {item.destination === 'appwrite-cloud'
                          ? 'Appwrite Private Cloud'
                          : 'Browser IndexedDB'}{' '}
                        ·{' '}
                        {item.status === 'validating'
                          ? 'Validating signature & SHA-256…'
                          : item.status === 'uploading'
                          ? `${item.progressPercent}%`
                          : item.status === 'completed'
                          ? 'Confirmed'
                          : item.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Failed'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {(item.status === 'uploading' || item.status === 'validating') && (
                      <button
                        type="button"
                        onClick={() => onCancelItem(item.id)}
                        className="px-2 py-1 rounded-lg bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] text-[11px] font-medium text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                    {(item.status === 'failed' || item.status === 'cancelled') && (
                      <button
                        type="button"
                        onClick={() => onRetryItem(item.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary-border)] border border-[var(--cf-primary-border)] text-[11px] font-semibold text-[var(--cf-primary-text)] cursor-pointer transition-colors"
                      >
                        <RotateCw className="w-3 h-3" />
                        Retry
                      </button>
                    )}
                    {item.status === 'completed' && item.createdAssetId && onInspectAsset && (
                      <button
                        type="button"
                        onClick={() => onInspectAsset(item.createdAssetId!)}
                        className="px-2 py-1 rounded-lg bg-[var(--cf-info-soft)] hover:bg-[var(--cf-info-border)] border border-[var(--cf-info-border)] text-[11px] font-semibold text-[var(--cf-info-text)] cursor-pointer transition-colors"
                      >
                        Inspect
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDismissItem(item.id)}
                      aria-label="Dismiss upload item"
                      className="p-1 rounded-lg text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {(item.status === 'uploading' || item.status === 'validating') && (
                  <div className="w-full h-1.5 rounded-full bg-[var(--cf-border-subtle)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--cf-primary)] transition-all duration-200"
                      style={{ width: `${Math.max(4, item.progressPercent)}%` }}
                    />
                  </div>
                )}

                {item.duplicateWarning && (
                  <p className="text-[11px] text-[var(--cf-warning-text)] flex items-center gap-1.5">
                    <Copy className="w-3 h-3 shrink-0" />
                    <span>{item.duplicateWarning}</span>
                  </p>
                )}

                {item.errorMessage && (
                  <p className="text-[11px] text-[var(--cf-danger-text)]">{item.errorMessage}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
