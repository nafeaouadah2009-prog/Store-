import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  CloudUpload,
  Database,
  DownloadCloud,
  GitMerge,
  HardDrive,
  History,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import type {
  CloudHealthReport,
  GuestCloudMergePreview,
  ServiceProbeState,
  SyncActivityEntry,
  SyncConflictResolution,
} from '../../types/creatorflow';
import type { SyncReport } from '../../services/workspaceSyncService';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface CloudSyncSectionProps {
  authUser: AppwriteAuthUser | null;
  cloudHealth: CloudHealthReport | null;
  checkingHealth: boolean;
  syncRunning: boolean;
  pendingOpsCount: number;
  lastSuccessfulSyncAt: string | null;
  lastSyncAttemptAt: string | null;
  lastSyncError: string | null;
  syncActivity: SyncActivityEntry[];
  mergePreview: GuestCloudMergePreview | null;
  onCheckConnection: () => Promise<void>;
  onSyncNow: () => Promise<SyncReport | null>;
  onPreviewMerge: () => Promise<GuestCloudMergePreview | null>;
  onApplyMergeWithResolutions: (
    resolutions: Record<string, SyncConflictResolution>
  ) => Promise<void>;
  onOpenAuthModal?: () => void;
}

function statusBadge(state: ServiceProbeState | undefined) {
  if (!state) {
    return (
      <span className="text-[11px] font-mono px-2 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-muted)] border border-[var(--cf-border-subtle)]">
        Not checked yet
      </span>
    );
  }
  if (state === 'connected') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] border border-[var(--cf-success-border)]">
        <CheckCircle2 className="h-3 w-3" /> Verified
      </span>
    );
  }
  if (state === 'unauthenticated') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border border-[var(--cf-info-border)]">
        Guest Mode
      </span>
    );
  }
  if (state === 'unconfigured') {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border border-[var(--cf-warning-border)]">
        Unconfigured
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border border-[var(--cf-danger-border)]">
      <AlertTriangle className="h-3 w-3" /> Error
    </span>
  );
}

export const CloudSyncSection: React.FC<CloudSyncSectionProps> = ({
  authUser,
  cloudHealth,
  checkingHealth,
  syncRunning,
  pendingOpsCount,
  lastSuccessfulSyncAt,
  lastSyncAttemptAt,
  lastSyncError,
  syncActivity,
  mergePreview,
  onCheckConnection,
  onSyncNow,
  onPreviewMerge,
  onApplyMergeWithResolutions,
  onOpenAuthModal,
}) => {
  const [resolutions, setResolutions] = useState<Record<string, SyncConflictResolution>>({});
  const [resolving, setResolving] = useState(false);

  const handleChooseResolution = (conflictId: string, choice: SyncConflictResolution) => {
    setResolutions((prev) => ({ ...prev, [conflictId]: choice }));
  };

  const handleApplyResolvedMerge = async () => {
    if (!mergePreview) return;
    setResolving(true);
    try {
      const fullMap: Record<string, SyncConflictResolution> = {};
      for (const c of mergePreview.conflicts) {
        fullMap[c.id] = resolutions[c.id] || c.recommendedResolution;
      }
      await onApplyMergeWithResolutions(fullMap);
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
            Cloud Status &amp; Synchronization Control
          </h3>
          <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
            Live Appwrite Cloud health checks, non-destructive Guest-to-Cloud merge preview, conflict resolution, and sync history.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={checkingHealth}
            onClick={() => void onCheckConnection()}
            className={STUDIO_TOKENS.btnSecondary}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[var(--cf-accent-text)] ${
                checkingHealth ? 'animate-spin' : ''
              }`}
            />
            <span>{checkingHealth ? 'Checking...' : 'Check Connection'}</span>
          </button>
          {authUser ? (
            <>
              <button
                type="button"
                disabled={syncRunning}
                onClick={() => void onPreviewMerge()}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <GitMerge className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                <span>Preview Cloud Merge</span>
              </button>
              <button
                type="button"
                disabled={syncRunning}
                onClick={() => void onSyncNow()}
                className={STUDIO_TOKENS.btnPrimary}
              >
                {syncRunning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="h-3.5 w-3.5" />
                )}
                <span>{lastSyncError ? 'Retry Sync' : 'Sync Now'}</span>
              </button>
            </>
          ) : (
            onOpenAuthModal && (
              <button type="button" onClick={onOpenAuthModal} className={STUDIO_TOKENS.btnPrimary}>
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In to Sync</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Live Service Probes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--cf-accent-text)]" />
              Authentication
            </span>
            {statusBadge(cloudHealth?.auth.status)}
          </div>
          <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
            {cloudHealth?.auth.detail ||
              'Click "Check Connection" to verify live Appwrite Auth status.'}
          </p>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-text-primary)]">
              <Database className="h-4 w-4 text-[var(--cf-primary)]" />
              TablesDB ({cloudHealth?.databaseId || 'creatorflow_db'})
            </span>
            {statusBadge(cloudHealth?.database.status)}
          </div>
          <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
            {cloudHealth?.database.detail ||
              'Not probed yet. Status is measured from real backend responses.'}
          </p>
          {typeof cloudHealth?.database.latencyMs === 'number' && (
            <p className="text-[10px] font-mono tabular-nums text-[var(--cf-text-muted)]">
              Measured latency: {cloudHealth.database.latencyMs} ms
            </p>
          )}
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-text-primary)]">
              <HardDrive className="h-4 w-4 text-[var(--cf-accent-text)]" />
              Storage ({cloudHealth?.bucketId || 'creatorflow_media'})
            </span>
            {statusBadge(cloudHealth?.storage.status)}
          </div>
          <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
            {cloudHealth?.storage.detail || 'Not probed yet.'}
          </p>
          {typeof cloudHealth?.storage.latencyMs === 'number' && (
            <p className="text-[10px] font-mono tabular-nums text-[var(--cf-text-muted)]">
              Measured latency: {cloudHealth.storage.latencyMs} ms
            </p>
          )}
        </div>
      </div>

      {/* Sync Telemetry Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Active Mode</div>
          <div className="mt-1 text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
            {authUser ? (
              <>
                <Cloud className="h-3.5 w-3.5 text-[var(--cf-success)]" />
                <span>Authenticated Cloud</span>
              </>
            ) : (
              <>
                <CloudOff className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
                <span>Guest Mode (Local)</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Last Successful Sync</div>
          <div className="mt-1 text-xs font-mono tabular-nums text-[var(--cf-text-primary)] truncate">
            {lastSuccessfulSyncAt
              ? new Date(lastSuccessfulSyncAt).toLocaleString()
              : 'No confirmed sync yet'}
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Last Attempt</div>
          <div className="mt-1 text-xs font-mono tabular-nums text-[var(--cf-text-primary)] truncate">
            {lastSyncAttemptAt ? new Date(lastSyncAttemptAt).toLocaleString() : '—'}
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Pending Local Edits</div>
          <div className="mt-1 text-xs font-mono tabular-nums text-[var(--cf-accent-text)]">
            {pendingOpsCount > 0 ? `${pendingOpsCount} unsynced change(s)` : '0 pending'}
          </div>
        </div>
      </div>

      {lastSyncError && (
        <div
          role="alert"
          className="rounded-[var(--cf-radius-md)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3.5 text-xs text-[var(--cf-danger-text)] flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--cf-danger)] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Last Synchronization Error</p>
              <p className="mt-0.5 opacity-90">{lastSyncError}</p>
            </div>
          </div>
          {authUser && (
            <button
              type="button"
              disabled={syncRunning}
              onClick={() => void onSyncNow()}
              className={STUDIO_TOKENS.btnDanger}
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Merge Preview & Interactive Conflict Resolution */}
      {mergePreview && (
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-primary-border)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
            <div>
              <h4 className="text-xs font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
                <GitMerge className="h-4 w-4 text-[var(--cf-accent-text)]" />
                <span>Guest / Local vs. Cloud Merge Preview</span>
              </h4>
              <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5 tabular-nums">
                Inspected at {new Date(mergePreview.checkedAt).toLocaleTimeString()} · New from cloud:{' '}
                <strong className="text-[var(--cf-accent-text)]">{mergePreview.newFromCloud}</strong> · Local-only:{' '}
                <strong className="text-[var(--cf-primary-text)]">{mergePreview.newFromLocal}</strong> · Duplicates prevented:{' '}
                <strong className="text-[var(--cf-success-text)]">{mergePreview.matchedDuplicatesPrevented}</strong>
              </p>
            </div>
            <button
              type="button"
              disabled={resolving}
              onClick={() => void handleApplyResolvedMerge()}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {resolving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <DownloadCloud className="h-3.5 w-3.5" />
              )}
              <span>
                {mergePreview.conflicts.length > 0
                  ? 'Apply Selected Resolutions & Merge'
                  : 'Apply Safe Non-Destructive Merge'}
              </span>
            </button>
          </div>

          {mergePreview.conflicts.length === 0 ? (
            <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--cf-success)] shrink-0" />
              <span>
                No conflicting edits detected between local and cloud records. Merging will preserve all local and cloud items without duplicates.
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[var(--cf-warning-text)]">
                {mergePreview.conflicts.length} item(s) have differences between local and cloud versions. Choose how to resolve each item before merging:
              </p>
              {mergePreview.conflicts.map((conflict) => {
                const chosen = resolutions[conflict.id] || conflict.recommendedResolution;
                return (
                  <div
                    key={conflict.id}
                    className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[var(--cf-accent-text)]">
                          {conflict.entityType}
                        </span>
                        <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                          {conflict.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--cf-warning-text)]">
                        Differs in: {conflict.diffFields.join(', ')}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                      <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5">
                        <div className="font-semibold text-[var(--cf-primary-text)]">Local Version</div>
                        <div className="text-[var(--cf-text-secondary)] mt-0.5">{conflict.localSummary}</div>
                        <div className="text-[var(--cf-text-muted)] font-mono mt-1">
                          Updated: {conflict.localUpdatedAt || 'Unknown'}
                        </div>
                      </div>
                      <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-2.5">
                        <div className="font-semibold text-[var(--cf-accent-text)]">Cloud Version</div>
                        <div className="text-[var(--cf-text-secondary)] mt-0.5">{conflict.cloudSummary}</div>
                        <div className="text-[var(--cf-text-muted)] font-mono mt-1">
                          Updated: {conflict.cloudUpdatedAt || 'Unknown'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {(
                        [
                          { id: 'keep-local', label: 'Keep Local Version' },
                          { id: 'keep-cloud', label: 'Keep Cloud Version' },
                          ...(conflict.entityType !== 'settings'
                            ? [{ id: 'keep-both' as const, label: 'Keep Both Copies' }]
                            : []),
                        ] as Array<{ id: SyncConflictResolution; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleChooseResolution(conflict.id, opt.id)}
                          className={`px-3 py-1.5 min-h-[36px] rounded-[var(--cf-radius-sm)] text-xs font-medium border cursor-pointer transition-colors ${
                            chosen === opt.id
                              ? 'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]'
                              : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)]'
                          }`}
                        >
                          {opt.label}
                          {conflict.recommendedResolution === opt.id ? ' (Newer)' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Recent Sync Activity Log */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <History className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>Recent Synchronization Activity</span>
        </div>
        {syncActivity.length === 0 ? (
          <p className="text-xs text-[var(--cf-text-muted)]">
            No synchronization events recorded in this session yet. Run a connection check or sync to log verified backend results.
          </p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pe-1">
            {syncActivity.slice(0, 15).map((entry) => (
              <div
                key={entry.id}
                className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${
                        entry.status === 'success'
                          ? 'bg-[var(--cf-success)]'
                          : entry.status === 'partial'
                          ? 'bg-[var(--cf-warning)]'
                          : 'bg-[var(--cf-danger)]'
                      }`}
                    />
                    <span className="font-medium text-[var(--cf-text-primary)] truncate">
                      {entry.summary}
                    </span>
                  </div>
                  {entry.errorDetail && (
                    <p className="text-[11px] text-[var(--cf-danger-text)] mt-0.5 ps-4">
                      {entry.errorDetail}
                    </p>
                  )}
                </div>
                <span className="text-[10px] font-mono tabular-nums text-[var(--cf-text-muted)] shrink-0">
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
