import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  Download,
  File,
  Film,
  HardDrive,
  Image as ImageIcon,
  Info,
  Loader2,
  Music,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { WorkspaceSnapshot } from '../../services/workspaceSyncService';
import {
  analyzeWorkspaceStorageUsage,
  formatBytesHuman,
  type StorageAssetUsageDetail,
} from '../../utils/settingsDataControlUtils';
import type { ExtendedMediaAsset } from '../../services/appwriteDatabaseService';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface StorageManagementSectionProps {
  workspace: WorkspaceSnapshot;
  isAuthenticated: boolean;
  onDownloadMediaAsset?: (asset: ExtendedMediaAsset) => Promise<void>;
  onDeleteMediaAsset?: (asset: ExtendedMediaAsset) => Promise<void>;
  onStatusMessage: (msg: string, tone?: 'success' | 'error') => void;
}

export const StorageManagementSection: React.FC<StorageManagementSectionProps> = ({
  workspace,
  isAuthenticated,
  onDownloadMediaAsset,
  onDeleteMediaAsset,
  onStatusMessage,
}) => {
  const [filter, setFilter] = useState<'all' | 'cloud' | 'local' | 'unused' | 'large'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const inventory = useMemo(
    () => analyzeWorkspaceStorageUsage(workspace, 'creatorflow_workspace_v2'),
    [workspace]
  );

  const filteredAssets = useMemo(() => {
    return inventory.assets.filter((item) => {
      if (filter === 'cloud') return item.storageLocation === 'appwrite-cloud';
      if (filter === 'local') return item.storageLocation === 'local-indexeddb';
      if (filter === 'unused') return item.isUnused;
      if (filter === 'large') return item.isLargeFile;
      return true;
    });
  }, [inventory.assets, filter]);

  const handleDownload = async (item: StorageAssetUsageDetail) => {
    if (!onDownloadMediaAsset) return;
    setBusyId(item.asset.id);
    try {
      await onDownloadMediaAsset(item.asset);
      onStatusMessage(`Started download for "${item.asset.name}".`);
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : `Unable to download "${item.asset.name}".`,
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async (item: StorageAssetUsageDetail) => {
    if (!onDeleteMediaAsset) return;
    setBusyId(item.asset.id);
    try {
      await onDeleteMediaAsset(item.asset);
      setConfirmDeleteId(null);
      onStatusMessage(`Removed "${item.asset.name}" and cleaned up references safely.`);
    } catch (err) {
      onStatusMessage(
        err instanceof Error ? err.message : `Failed to delete "${item.asset.name}".`,
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const categoryIcon = (cat: string) => {
    if (cat === 'image') return <ImageIcon className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />;
    if (cat === 'video') return <Film className="h-3.5 w-3.5 text-[var(--cf-primary)]" />;
    if (cat === 'audio') return <Music className="h-3.5 w-3.5 text-[var(--cf-success)]" />;
    return <File className="h-3.5 w-3.5 text-[var(--cf-text-muted)]" />;
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          Storage Management
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          Inspect real tracked media files in Appwrite Storage (<code className="font-mono text-[var(--cf-text-secondary)]">creatorflow_media</code>) and local Guest Mode browser storage, identify unused or large assets, and protect active project references.
        </p>
      </div>

      {/* Honest Storage Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Tracked Media Assets</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
            {inventory.totalFiles}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {inventory.cloudFilesCount} cloud · {inventory.localFilesCount} local
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Known Tracked File Size</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-accent-text)]">
            {formatBytesHuman(inventory.knownTotalBytes)}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {inventory.filesWithUnknownSize > 0
              ? `${inventory.filesWithUnknownSize} item(s) without byte size`
              : 'Measured from file records'}
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Browser localStorage Key</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
            {formatBytesHuman(inventory.localStorageKeyBytes)}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">creatorflow_workspace_v2</div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Cleanup Candidates</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-warning-text)]">
            {inventory.unusedCount} unused
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {inventory.largeFilesCount} large (&ge; 2 MB)
          </div>
        </div>
      </div>

      {/* Transparent Storage Scope Notice */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5 text-[11px] text-[var(--cf-text-muted)] flex items-start gap-2.5">
        <Info className="h-4 w-4 text-[var(--cf-accent-text)] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Totals above reflect actual known byte sizes of files tracked in your Media Library and measured{' '}
          <code className="font-mono text-[var(--cf-text-primary)]">localStorage</code> footprint. Appwrite client SDK does not expose account-wide billing storage quotas, so CreatorFlow does not invent total cloud quota percentages.
        </p>
      </div>

      {/* Category Breakdown */}
      {Object.keys(inventory.byCategory).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(inventory.byCategory).map(([cat, stats]) => (
            <div
              key={cat}
              className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] px-3 py-1.5 text-xs flex items-center gap-2"
            >
              {categoryIcon(cat)}
              <span className="capitalize text-[var(--cf-text-primary)] font-medium">{cat}</span>
              <span className="font-mono tabular-nums text-[var(--cf-text-muted)]">
                {stats.count} ({formatBytesHuman(stats.knownBytes)})
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: `All (${inventory.totalFiles})` },
            { id: 'cloud', label: `Appwrite Cloud (${inventory.cloudFilesCount})` },
            { id: 'local', label: `Local Browser (${inventory.localFilesCount})` },
            { id: 'unused', label: `Unused (${inventory.unusedCount})` },
            { id: 'large', label: `Large ≥2MB (${inventory.largeFilesCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3 py-1.5 min-h-[36px] rounded-[var(--cf-radius-sm)] text-xs font-medium border cursor-pointer transition-colors ${
              filter === tab.id
                ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Asset List with Reference Protection */}
      {filteredAssets.length === 0 ? (
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-6 text-center text-xs text-[var(--cf-text-muted)]">
          No media assets match the selected filter.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto pe-1">
          {filteredAssets.map((item) => {
            const isDeleting = busyId === item.asset.id;
            const isConfirming = confirmDeleteId === item.asset.id;
            const canDownload =
              item.storageLocation === 'local-indexeddb' ||
              (item.storageLocation === 'appwrite-cloud' && isAuthenticated);

            return (
              <div
                key={item.asset.id}
                className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-[var(--cf-radius-sm)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] shrink-0">
                      {categoryIcon(item.asset.category)}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                          {item.asset.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]">
                          {item.storageLocation === 'appwrite-cloud' ? (
                            <>
                              <Cloud className="h-3 w-3 text-[var(--cf-accent-text)]" /> Appwrite
                            </>
                          ) : item.storageLocation === 'local-indexeddb' ? (
                            <>
                              <HardDrive className="h-3 w-3 text-[var(--cf-primary)]" /> Local
                            </>
                          ) : (
                            'Metadata / Sample'
                          )}
                        </span>
                        {item.isUnused ? (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-warning-soft)] border border-[var(--cf-warning-border)] text-[var(--cf-warning-text)]">
                            Unused
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-success-soft)] border border-[var(--cf-success-border)] text-[var(--cf-success-text)]">
                            In use ({item.referencedBy.length})
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--cf-text-muted)]">
                        {item.asset.formatLabel} ·{' '}
                        {item.sizeBytesKnown !== null
                          ? formatBytesHuman(item.sizeBytesKnown)
                          : item.asset.sizeLabel || 'Size unknown'}{' '}
                        · Added {item.asset.createdAt}
                      </p>
                      {item.referencedBy.length > 0 && (
                        <p className="text-[11px] text-[var(--cf-accent-text)]">
                          Protected references:{' '}
                          {item.referencedBy
                            .slice(0, 3)
                            .map((r) => `${r.module}: ${r.label}`)
                            .join(' · ')}
                          {item.referencedBy.length > 3
                            ? ` +${item.referencedBy.length - 3} more`
                            : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canDownload && onDownloadMediaAsset && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleDownload(item)}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        <Download className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                        <span>Download</span>
                      </button>
                    )}
                    {onDeleteMediaAsset && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(isConfirming ? null : item.asset.id)}
                        className="inline-flex items-center gap-1 rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] hover:opacity-90 px-3 py-2 min-h-[40px] text-xs font-semibold text-[var(--cf-danger-text)] cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                {isConfirming && (
                  <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2 text-xs text-[var(--cf-danger-text)]">
                      {item.referencedBy.length > 0 ? (
                        <ShieldAlert className="h-4 w-4 text-[var(--cf-warning)] shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-[var(--cf-danger)] shrink-0 mt-0.5" />
                      )}
                      <div>
                        {item.referencedBy.length > 0 ? (
                          <span>
                            <strong>Warning — Active References:</strong> This file is linked to{' '}
                            {item.referencedBy.length} active project/scene/design/review item(s). Confirming will detach those links safely and delete the file.
                          </span>
                        ) : (
                          <span>
                            Confirm deleting <strong>{item.asset.name}</strong> from{' '}
                            {item.storageLocation === 'appwrite-cloud'
                              ? 'Appwrite Storage and Media Library'
                              : 'this browser workspace'}
                            .
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleConfirmDelete(item)}
                        className={STUDIO_TOKENS.btnDanger}
                      >
                        {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>Confirm Delete</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
