import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  HardDrive,
  Copy,
  Cloud,
  Database,
  AlertTriangle,
  Trash2,
  Eye,
  Info,
} from 'lucide-react';
import type { Project } from '../../types/creatorflow';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import {
  getLocalStorageQuotaSnapshot,
  type LocalStorageQuotaSnapshot,
} from '../../services/localMediaBlobStore';
import {
  computeStorageDashboardStats,
  detectDuplicateGroups,
  formatBytes,
} from '../../utils/mediaLibraryUtils';
import { useBackLayer } from '../../lib/androidBackHandler';

interface MediaStorageAndDuplicatesModalProps {
  open: boolean;
  initialTab: 'storage' | 'duplicates';
  assets: ExtendedMediaAsset[];
  projects: Project[];
  onClose: () => void;
  onInspectAsset: (assetId: string) => void;
  onTrashAsset: (assetId: string) => void;
}

export const MediaStorageAndDuplicatesModal: React.FC<
  MediaStorageAndDuplicatesModalProps
> = ({
  open,
  initialTab,
  assets,
  projects,
  onClose,
  onInspectAsset,
  onTrashAsset,
}) => {
  const [tab, setTab] = useState<'storage' | 'duplicates'>(initialTab);
  const [quota, setQuota] = useState<LocalStorageQuotaSnapshot>({
    indexedDbSupported: true,
    indexedDbBlobCount: 0,
    indexedDbTotalBytes: 0,
    browserEstimateUsageBytes: null,
    browserEstimateQuotaBytes: null,
  });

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
    let active = true;
    void getLocalStorageQuotaSnapshot().then((snap) => {
      if (active) setQuota(snap);
    });
    return () => {
      active = false;
    };
  }, [open, assets.length]);

  const stats = useMemo(
    () => computeStorageDashboardStats(assets, projects, quota),
    [assets, projects, quota]
  );

  const duplicateGroups = useMemo(() => detectDuplicateGroups(assets), [assets]);
  const exactGroups = duplicateGroups.filter((g) => g.matchType === 'exact-hash');
  const potentialGroups = duplicateGroups.filter((g) => g.matchType === 'potential-name');

  if (!open) return null;

  return (
    <div
      data-cf-ui="true"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Storage Management and Duplicate Detection"
    >
      <div className="w-full max-w-4xl max-h-[90vh] rounded-[var(--cf-radius-xl)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-default)] shadow-[var(--cf-shadow-lg)] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--cf-border-subtle)]">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTab('storage')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--cf-radius-md)] text-xs font-semibold cursor-pointer border transition-colors ${
                tab === 'storage'
                  ? 'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]'
                  : 'border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              Storage Dashboard
            </button>
            <button
              type="button"
              onClick={() => setTab('duplicates')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--cf-radius-md)] text-xs font-semibold cursor-pointer border transition-colors ${
                tab === 'duplicates'
                  ? 'bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border-[var(--cf-warning-border)]'
                  : 'border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              Duplicates ({duplicateGroups.length})
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'storage' ? (
            <>
              {/* Honest Transparency Notice */}
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-info-soft)] border border-[var(--cf-info-border)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--cf-info-text)]">
                <Info className="w-4 h-4 text-[var(--cf-info)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Real Tracked Storage Telemetry</p>
                  <p className="opacity-90 mt-0.5 leading-relaxed">
                    Byte totals reflect actual files recorded in your workspace catalog and browser IndexedDB. Appwrite Cloud account plan quota is not exposed by the Appwrite client SDK and is therefore reported honestly as unavailable rather than estimated.
                  </p>
                </div>
              </div>

              {/* Top KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3.5">
                  <p className="text-[11px] text-[var(--cf-text-muted)]">Active Files</p>
                  <p className="text-xl font-bold text-[var(--cf-text-primary)] font-mono mt-1 tabular-nums">
                    {stats.totalActiveFiles}
                  </p>
                  <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    {stats.archivedFiles} archived · {stats.trashedFiles} in trash
                  </p>
                </div>

                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3.5">
                  <p className="text-[11px] text-[var(--cf-text-muted)] flex items-center gap-1">
                    <Cloud className="w-3 h-3 text-[var(--cf-info)]" />
                    Private Cloud
                  </p>
                  <p className="text-xl font-bold text-[var(--cf-info-text)] font-mono mt-1 tabular-nums">
                    {formatBytes(stats.cloudStoredBytes)}
                  </p>
                  <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    {stats.cloudFileCount} file(s) · Plan quota: N/A (SDK)
                  </p>
                </div>

                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3.5">
                  <p className="text-[11px] text-[var(--cf-text-muted)] flex items-center gap-1">
                    <Database className="w-3 h-3 text-[var(--cf-primary)]" />
                    Browser IndexedDB
                  </p>
                  <p className="text-xl font-bold text-[var(--cf-primary-text)] font-mono mt-1 tabular-nums">
                    {formatBytes(stats.localIndexedDbBytes)}
                  </p>
                  <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    {stats.localIndexedDbCount} local binary blob(s)
                  </p>
                </div>

                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3.5">
                  <p className="text-[11px] text-[var(--cf-text-muted)]">Browser Origin Estimate</p>
                  <p className="text-xl font-bold text-[var(--cf-text-primary)] font-mono mt-1 tabular-nums">
                    {stats.browserEstimateUsageBytes !== null
                      ? formatBytes(stats.browserEstimateUsageBytes)
                      : 'Unavailable'}
                  </p>
                  <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    {stats.browserEstimateQuotaBytes !== null
                      ? `of ~${formatBytes(stats.browserEstimateQuotaBytes)} browser limit`
                      : 'Blocked by browser privacy settings'}
                  </p>
                </div>
              </div>

              {/* Category Breakdown & By Project */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
                    Usage by File Category
                  </h4>
                  {(
                    [
                      ['image', 'Images'],
                      ['video', 'Videos'],
                      ['audio', 'Audio'],
                      ['document', 'Documents'],
                      ['other', 'Other'],
                    ] as const
                  ).map(([key, label]) => {
                    const row = stats.byCategory[key];
                    const pct =
                      stats.catalogKnownBytes > 0
                        ? Math.round((row.bytes / stats.catalogKnownBytes) * 100)
                        : 0;
                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--cf-text-secondary)]">
                            {label} ({row.count})
                          </span>
                          <span className="font-mono text-[var(--cf-text-muted)] tabular-nums">
                            {formatBytes(row.bytes)}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--cf-border-subtle)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--cf-primary)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  {stats.unknownSizeFileCount > 0 && (
                    <p className="text-[11px] text-[var(--cf-text-muted)] pt-1">
                      Note: {stats.unknownSizeFileCount} catalog fixture(s) have no binary byte count yet.
                    </p>
                  )}
                </div>

                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-2.5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
                    Storage Usage by Project
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
                    {stats.byProject.map((p) => (
                      <div
                        key={p.projectId}
                        className="flex items-center justify-between text-xs py-1 border-b border-[var(--cf-border-subtle)] last:border-0"
                      >
                        <span className="text-[var(--cf-text-primary)] truncate pe-2">
                          {p.projectTitle}
                        </span>
                        <span className="font-mono text-[var(--cf-text-muted)] shrink-0 tabular-nums">
                          {p.count} files · {formatBytes(p.bytes)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Largest Files */}
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-4 space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-text-secondary)]">
                  Largest Tracked Files
                </h4>
                {stats.largestFiles.length === 0 ? (
                  <p className="text-xs text-[var(--cf-text-muted)]">
                    No files with recorded byte sizes yet. Upload files to track exact sizes here.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--cf-border-subtle)]">
                    {stats.largestFiles.map((file) => (
                      <div
                        key={file.id}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="text-[var(--cf-text-primary)] font-medium truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-[var(--cf-text-muted)] font-mono tabular-nums">
                            {file.category} · {formatBytes(file.sizeBytes || 0)} ·{' '}
                            {file.storageFileId ? 'Appwrite Cloud' : 'Local IndexedDB'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onInspectAsset(file.id);
                              onClose();
                            }}
                            className="p-1.5 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-[var(--cf-info-text)] cursor-pointer"
                            title="Inspect file"
                            aria-label={`Inspect ${file.name}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onTrashAsset(file.id)}
                            className="p-1.5 rounded-lg bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger-border)] border border-[var(--cf-danger-border)] text-[var(--cf-danger-text)] cursor-pointer"
                            title="Move to Trash"
                            aria-label={`Move ${file.name} to Trash`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Duplicates Tab */
            <div className="space-y-5">
              <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-warning-soft)] border border-[var(--cf-warning-border)] p-3.5 flex items-start gap-2.5 text-xs text-[var(--cf-warning-text)]">
                <AlertTriangle className="w-4 h-4 text-[var(--cf-warning)] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Manual Review Only — Never Auto-Deleted</p>
                  <p className="opacity-90 mt-0.5 leading-relaxed">
                    Exact content matches are verified via SHA-256 cryptographic hashes. Potential filename matches are listed separately and are NOT guaranteed identical content. Review each copy before moving unwanted copies to Trash.
                  </p>
                </div>
              </div>

              {duplicateGroups.length === 0 ? (
                <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-8 text-center">
                  <p className="text-sm font-semibold text-[var(--cf-text-primary)]">
                    No Duplicates Detected
                  </p>
                  <p className="text-xs text-[var(--cf-text-muted)] mt-1">
                    No active assets share identical SHA-256 content hashes or duplicate filenames.
                  </p>
                </div>
              ) : (
                <>
                  {exactGroups.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-success-text)]">
                        Exact Content Duplicates — Verified SHA-256 ({exactGroups.length})
                      </h4>
                      {exactGroups.map((group) => (
                        <div
                          key={group.id}
                          className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-success-border)] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
                                {group.label} ({group.assets.length} copies)
                              </p>
                              <p className="text-[11px] text-[var(--cf-success-text)]">
                                {group.reason}
                                {group.reclaimableBytes > 0
                                  ? ` · Reclaimable: ${formatBytes(group.reclaimableBytes)}`
                                  : ''}
                              </p>
                            </div>
                          </div>
                          <div className="divide-y divide-[var(--cf-border-subtle)]">
                            {group.assets.map((copy, idx) => (
                              <div
                                key={copy.id}
                                className="py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="text-[var(--cf-text-primary)] truncate">
                                    {idx === 0 ? '[Primary] ' : '[Copy] '}
                                    {copy.name}
                                  </p>
                                  <p className="text-[11px] text-[var(--cf-text-muted)] font-mono tabular-nums">
                                    Uploaded {copy.createdAt} · {copy.sizeLabel} ·{' '}
                                    {copy.storageFileId ? 'Cloud' : 'Local'}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onInspectAsset(copy.id);
                                      onClose();
                                    }}
                                    className="px-2 py-1 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-[11px] font-medium text-[var(--cf-info-text)] cursor-pointer"
                                  >
                                    Inspect
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onTrashAsset(copy.id)}
                                    className="px-2 py-1 rounded-lg bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger-border)] border border-[var(--cf-danger-border)] text-[11px] font-medium text-[var(--cf-danger-text)] cursor-pointer"
                                  >
                                    Move to Trash
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {potentialGroups.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--cf-warning-text)]">
                        Potential Duplicates — Same Filename Only ({potentialGroups.length})
                      </h4>
                      {potentialGroups.map((group) => (
                        <div
                          key={group.id}
                          className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-inset)] border border-[var(--cf-warning-border)] p-3.5 space-y-2.5"
                        >
                          <div>
                            <p className="text-xs font-semibold text-[var(--cf-text-primary)]">
                              {group.label} ({group.assets.length} files)
                            </p>
                            <p className="text-[11px] text-[var(--cf-warning-text)]">{group.reason}</p>
                          </div>
                          <div className="divide-y divide-[var(--cf-border-subtle)]">
                            {group.assets.map((copy) => (
                              <div
                                key={copy.id}
                                className="py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="text-[var(--cf-text-primary)] truncate">
                                    {copy.name}
                                  </p>
                                  <p className="text-[11px] text-[var(--cf-text-muted)] font-mono tabular-nums">
                                    {copy.createdAt} · {copy.sizeLabel} · {copy.formatLabel}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onInspectAsset(copy.id);
                                      onClose();
                                    }}
                                    className="px-2 py-1 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] border border-[var(--cf-border-default)] text-[11px] font-medium text-[var(--cf-info-text)] cursor-pointer"
                                  >
                                    Inspect
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onTrashAsset(copy.id)}
                                    className="px-2 py-1 rounded-lg bg-[var(--cf-danger-soft)] hover:bg-[var(--cf-danger-border)] border border-[var(--cf-danger-border)] text-[11px] font-medium text-[var(--cf-danger-text)] cursor-pointer"
                                  >
                                    Trash
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
