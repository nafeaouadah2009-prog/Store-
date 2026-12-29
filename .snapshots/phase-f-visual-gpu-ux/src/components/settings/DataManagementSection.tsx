import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  History,
  Info,
  Upload,
} from 'lucide-react';
import type {
  BackupHistoryEntry,
  WorkspaceBackupManifest,
  WorkspaceBackupValidationResult,
} from '../../types/creatorflow';
import type { WorkspaceSnapshot } from '../../services/workspaceSyncService';
import {
  buildIdeasCsvExport,
  buildPlannerCsvExport,
  buildProjectsCsvExport,
  buildWorkspaceBackupManifest,
  validateWorkspaceBackupJson,
} from '../../utils/settingsDataControlUtils';
import { buildAnalyticsCsvExport } from '../../utils/analyticsLabUtils';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface DataManagementSectionProps {
  workspace: WorkspaceSnapshot;
  sourceMode: 'guest' | 'authenticated';
  accountLabel: string;
  backupHistory: BackupHistoryEntry[];
  onRecordBackupHistory: (entry: {
    action: BackupHistoryEntry['action'];
    fileName: string;
    summary: string;
    recordCount: number;
  }) => void;
  onRestoreBackup: (manifest: WorkspaceBackupManifest, mode: 'replace' | 'merge') => void;
  onStatusMessage: (msg: string, tone?: 'success' | 'error') => void;
}

function triggerFileDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const DataManagementSection: React.FC<DataManagementSectionProps> = ({
  workspace,
  sourceMode,
  accountLabel,
  backupHistory,
  onRecordBackupHistory,
  onRestoreBackup,
  onStatusMessage,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFileName, setImportFileName] = useState<string>('');
  const [validation, setValidation] = useState<WorkspaceBackupValidationResult | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [confirmOverwriteChecked, setConfirmOverwriteChecked] = useState(false);

  const manifestPreview = buildWorkspaceBackupManifest(workspace, {
    sourceMode,
    accountLabel,
  });

  const totalRecords = manifestPreview.includedCategories.reduce((sum, c) => sum + c.count, 0);

  const handleDownloadJsonBackup = () => {
    const manifest = buildWorkspaceBackupManifest(workspace, {
      sourceMode,
      accountLabel,
    });
    const stamp = new Date().toISOString().slice(0, 10);
    const fileName = `creatorflow-backup-v2-${stamp}.json`;
    triggerFileDownload(JSON.stringify(manifest, null, 2), fileName, 'application/json');
    onRecordBackupHistory({
      action: 'export-json',
      fileName,
      summary: `Exported JSON workspace backup (${totalRecords} records across ${manifest.includedCategories.length} categories; ${manifest.externalReferences.length} external media references).`,
      recordCount: totalRecords,
    });
    onStatusMessage(`Downloaded workspace backup "${fileName}".`);
  };

  const handleExportCsv = (kind: 'projects' | 'ideas' | 'planner' | 'analytics') => {
    const stamp = new Date().toISOString().slice(0, 10);
    let csv = '';
    let count = 0;
    let fileName = '';
    if (kind === 'projects') {
      csv = buildProjectsCsvExport(workspace);
      count = workspace.projects?.length || 0;
      fileName = `creatorflow-projects-${stamp}.csv`;
    } else if (kind === 'ideas') {
      csv = buildIdeasCsvExport(workspace);
      count = workspace.ideas?.length || 0;
      fileName = `creatorflow-ideas-${stamp}.csv`;
    } else if (kind === 'planner') {
      csv = buildPlannerCsvExport(workspace);
      count = workspace.plannerItems?.length || 0;
      fileName = `creatorflow-planner-${stamp}.csv`;
    } else {
      csv = buildAnalyticsCsvExport(workspace.analyticsSnapshots || []);
      count = workspace.analyticsSnapshots?.length || 0;
      fileName = `creatorflow-analytics-${stamp}.csv`;
    }
    triggerFileDownload(csv, fileName, 'text/csv;charset=utf-8');
    onRecordBackupHistory({
      action: 'export-csv',
      fileName,
      summary: `Exported ${count} ${kind} row(s) as formula-safe CSV.`,
      recordCount: count,
    });
    onStatusMessage(`Exported "${fileName}" (${count} rows).`);
  };

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportFileName(file.name);
    setConfirmOverwriteChecked(false);
    try {
      const text = await file.text();
      const result = validateWorkspaceBackupJson(text);
      setValidation(result);
    } catch (err) {
      setValidation({
        valid: false,
        compatible: false,
        schemaVersion: null,
        exportedAt: null,
        sourceMode: null,
        errors: [err instanceof Error ? err.message : 'Unable to read selected file.'],
        warnings: [],
        categoryCounts: {},
        externalReferenceCount: 0,
        parsedBackup: null,
      });
    }
  };

  const handleApplyRestore = () => {
    if (!validation?.valid || !validation.parsedBackup) return;
    if (restoreMode === 'replace' && !confirmOverwriteChecked) {
      onStatusMessage(
        'Please confirm the explicit overwrite checkbox before replacing your workspace.',
        'error'
      );
      return;
    }
    const incomingTotal = Object.values(validation.categoryCounts).reduce((a, b) => a + b, 0);
    onRestoreBackup(validation.parsedBackup, restoreMode);
    onRecordBackupHistory({
      action: restoreMode === 'replace' ? 'import-restore' : 'import-merge',
      fileName: importFileName || 'backup.json',
      summary:
        restoreMode === 'replace'
          ? `Restored workspace from "${importFileName}" (${incomingTotal} records).`
          : `Merged backup "${importFileName}" safely without overwriting existing records.`,
      recordCount: incomingTotal,
    });
    onStatusMessage(
      restoreMode === 'replace'
        ? `Workspace safely restored from "${importFileName}".`
        : `Merged records from "${importFileName}" into your current workspace.`
    );
    setValidation(null);
    setImportFileName('');
    setConfirmOverwriteChecked(false);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--cf-border-subtle)] pb-4">
        <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
          Data Management &amp; Backup Center
        </h3>
        <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
          Inspect workspace record counts, export verified JSON backups and tabular CSVs, and safely validate/restore backups.
        </p>
      </div>

      {/* Workspace Data Summary */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold text-[var(--cf-text-primary)] tabular-nums">
          Workspace Data Summary ({totalRecords} structured records)
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {manifestPreview.includedCategories.slice(0, 10).map((cat) => (
            <div
              key={cat.key}
              className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3"
            >
              <div className="text-[11px] text-[var(--cf-text-muted)] truncate" title={cat.label}>
                {cat.label}
              </div>
              <div className="mt-1 text-base font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
                {cat.count}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Export Controls + Honest Scope Disclosure */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-[var(--cf-text-primary)]">
              Export Workspace Backup &amp; CSVs
            </h4>
            <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
              JSON backups preserve relationships across Projects, Scripts, Ideas, Planner, Designs, Review, Publishing History, and Analytics Lab.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadJsonBackup}
            className={STUDIO_TOKENS.btnPrimary}
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>Download Full JSON Backup (v2.0)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-[var(--cf-text-muted)] me-1">Tabular CSV exports:</span>
          {(
            [
              { id: 'projects', label: 'Projects CSV' },
              { id: 'ideas', label: 'Ideas CSV' },
              { id: 'planner', label: 'Planner CSV' },
              { id: 'analytics', label: 'Analytics Snapshots CSV' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleExportCsv(item.id)}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-3 space-y-1">
            <div className="font-semibold text-[var(--cf-success-text)] flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Included in JSON Backup</span>
            </div>
            <p className="text-[var(--cf-text-secondary)] leading-relaxed">
              All structured records, IDs, relationships (Projects, Scripts, Scenes, Ideas, Planner, Designs, Brand Kits, Review Center, Publishing History, Analytics Lab, AI chat history, Settings) and media metadata references.
            </p>
          </div>
          <div className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3 space-y-1">
            <div className="font-semibold text-[var(--cf-warning-text)] flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5" />
              <span>Excluded / Separate Download Required</span>
            </div>
            <p className="text-[var(--cf-text-secondary)] leading-relaxed">
              Binary media files ({manifestPreview.externalReferences.length} external reference(s)) in Appwrite Storage (<code className="font-mono text-[var(--cf-text-primary)]">creatorflow_media</code>) or local IndexedDB are NOT embedded in JSON backups. Download raw media files individually from Storage Management or Media Library. Passwords, session tokens, and API keys are never exported.
            </p>
          </div>
        </div>
      </div>

      {/* Safe Backup Import & Validation Preview */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold text-[var(--cf-text-primary)]">
              Import &amp; Validate Workspace Backup
            </h4>
            <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
              Select a CreatorFlow v2.0 JSON backup file to validate schema compatibility and preview contents before applying.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleSelectBackupFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={STUDIO_TOKENS.btnSecondary}
            >
              <Upload className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
              <span>Select Backup JSON File</span>
            </button>
          </div>
        </div>

        {validation && (
          <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {validation.valid ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--cf-success)]" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[var(--cf-danger)]" />
                )}
                <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                  {importFileName} — {validation.valid ? 'Valid & Compatible Backup' : 'Validation Failed'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
                Schema: {validation.schemaVersion || 'Unknown'} · Exported:{' '}
                {validation.exportedAt ? new Date(validation.exportedAt).toLocaleString() : 'Unknown'}
              </span>
            </div>

            {validation.errors.length > 0 && (
              <ul className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger-text)] list-disc ps-5 space-y-1">
                {validation.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            )}

            {validation.warnings.length > 0 && (
              <ul className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3 text-xs text-[var(--cf-warning-text)] list-disc ps-5 space-y-1">
                {validation.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            )}

            {validation.valid && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  {Object.entries(validation.categoryCounts)
                    .filter(([, count]) => count > 0)
                    .map(([k, count]) => (
                      <div
                        key={k}
                        className="rounded-[var(--cf-radius-sm)] bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1.5 flex items-center justify-between"
                      >
                        <span className="text-[var(--cf-text-muted)] truncate">{k}</span>
                        <span className="font-mono font-semibold tabular-nums text-[var(--cf-accent-text)]">
                          {count}
                        </span>
                      </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRestoreMode('merge');
                      setConfirmOverwriteChecked(false);
                    }}
                    className={`p-3 rounded-[var(--cf-radius-md)] border text-start cursor-pointer transition-colors ${
                      restoreMode === 'merge'
                        ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)]'
                    }`}
                  >
                    <div className="text-xs font-semibold">Safe Merge (Recommended)</div>
                    <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                      Keeps all existing records and appends missing records from the backup by ID.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestoreMode('replace')}
                    className={`p-3 rounded-[var(--cf-radius-md)] border text-start cursor-pointer transition-colors ${
                      restoreMode === 'replace'
                        ? 'border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)]'
                    }`}
                  >
                    <div className="text-xs font-semibold">Full Replace Restore</div>
                    <p className="text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                      Replaces current workspace records with the backup snapshot. Requires explicit confirmation.
                    </p>
                  </button>
                </div>

                {restoreMode === 'replace' && (
                  <label className="flex items-center gap-2.5 min-h-[36px] text-xs text-[var(--cf-danger-text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={confirmOverwriteChecked}
                      onChange={(e) => setConfirmOverwriteChecked(e.target.checked)}
                      className="h-4 w-4 accent-[var(--cf-danger)]"
                    />
                    <span>
                      I understand this will replace my current workspace records with the imported backup.
                    </span>
                  </label>
                )}

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setValidation(null);
                      setImportFileName('');
                    }}
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    Cancel Import
                  </button>
                  <button
                    type="button"
                    disabled={restoreMode === 'replace' && !confirmOverwriteChecked}
                    onClick={handleApplyRestore}
                    className={
                      restoreMode === 'replace' ? STUDIO_TOKENS.btnDanger : STUDIO_TOKENS.btnPrimary
                    }
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>
                      {restoreMode === 'replace' ? 'Confirm Full Replace' : 'Merge Backup Safely'}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Backup History */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <History className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>Backup &amp; Restore History</span>
        </div>
        {backupHistory.length === 0 ? (
          <p className="text-xs text-[var(--cf-text-muted)]">
            No backups or exports recorded yet. Exporting a JSON backup or CSV logs an entry here.
          </p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
            {backupHistory.slice(0, 12).map((item) => (
              <div
                key={item.id}
                className="rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-medium text-[var(--cf-text-primary)] truncate">
                    {item.fileName}
                  </div>
                  <div className="text-[11px] text-[var(--cf-text-muted)]">{item.summary}</div>
                </div>
                <span className="text-[10px] font-mono tabular-nums text-[var(--cf-text-muted)] shrink-0">
                  {new Date(item.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
