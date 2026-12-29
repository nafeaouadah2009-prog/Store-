import React, { useMemo, useState } from 'react';
import {
  Clock,
  GitCompare,
  History,
  Plus,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import type {
  ScriptVersionSnapshot,
  StudioScript,
} from '../../types/creatorflow';
import {
  computeLineDiff,
  createScriptVersionSnapshot,
  formatSnapshotAsComparableText,
} from '../../utils/scriptStudioUtils';

interface ScriptVersionsPanelProps {
  script: StudioScript;
  onSaveSnapshot: (label: string, description: string) => void;
  onRestoreSnapshot: (snapshot: ScriptVersionSnapshot) => void;
}

export const ScriptVersionsPanel: React.FC<ScriptVersionsPanelProps> = ({
  script,
  onSaveSnapshot,
  onRestoreSnapshot,
}) => {
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');
  const [leftVersionId, setLeftVersionId] = useState<string>(
    script.versions[0]?.id || 'current'
  );
  const [rightVersionId, setRightVersionId] = useState<string>('current');
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  const currentAsSnapshot = useMemo(
    () =>
      createScriptVersionSnapshot(script, {
        label: 'Current Working Draft',
        description: 'Live active editor state',
      }),
    [script]
  );

  const versionLookup = useMemo(() => {
    const map = new Map<string, ScriptVersionSnapshot>();
    map.set('current', currentAsSnapshot);
    script.versions.forEach((v) => map.set(v.id, v));
    return map;
  }, [currentAsSnapshot, script.versions]);

  const leftSnap = versionLookup.get(leftVersionId) || script.versions[0] || currentAsSnapshot;
  const rightSnap = versionLookup.get(rightVersionId) || currentAsSnapshot;

  const diffLines = useMemo(() => {
    const a = formatSnapshotAsComparableText(leftSnap);
    const b = formatSnapshotAsComparableText(rightSnap);
    return computeLineDiff(a, b);
  }, [leftSnap, rightSnap]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel =
      label.trim() || `Version v${script.versions.length + 1}`;
    onSaveSnapshot(cleanLabel, description.trim());
    setLabel('');
    setDescription('');
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-100">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
        <span>
          Version history is never overwritten silently. Restoring a previous version automatically saves a fresh safety backup of your current draft first.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Create Snapshot + History List */}
        <div className="lg:col-span-5 space-y-4">
          <form
            onSubmit={handleCreate}
            className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 shadow-sm"
          >
            <h2 className="text-sm font-bold text-[var(--cf-text-primary)] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[var(--cf-primary)]" />
              Save New Version Snapshot
            </h2>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Snapshot Label
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={`e.g., v${script.versions.length + 1} — Tighter hook & client notes`}
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-2 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[var(--cf-text-muted)] mb-1">
                Description (Optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What changed in this revision?"
                className="w-full rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-3 py-1.5 text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white transition cursor-pointer"
            >
              Save Snapshot
            </button>
          </form>

          <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] flex items-center gap-1.5">
                <History className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                Saved Versions ({script.versions.length})
              </h3>
            </div>

            {script.versions.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-4 text-center">
                No snapshots yet. Save your first milestone above or run an AI refinement to create an automatic backup.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pe-1">
                {script.versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                            {ver.label}
                          </span>
                          {ver.isAutoBackup && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-700 dark:text-violet-200 border border-violet-500/25">
                              Auto-Backup
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)] flex items-center gap-1.5 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>{ver.savedAt}</span>
                          {ver.wordCount !== undefined && (
                            <span>· {ver.wordCount} words</span>
                          )}
                        </div>
                        {ver.description && (
                          <p className="text-[11px] text-[var(--cf-text-muted)] mt-1">
                            {ver.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setLeftVersionId(ver.id);
                          setRightVersionId('current');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-[11px] font-medium text-[var(--cf-text-secondary)] cursor-pointer"
                      >
                        <GitCompare className="w-3 h-3" />
                        Compare vs Current
                      </button>

                      {confirmRestoreId === ver.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onRestoreSnapshot(ver);
                              setConfirmRestoreId(null);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Confirm Restore
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRestoreId(null)}
                            className="px-2 py-1 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-muted)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmRestoreId(ver.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[11px] font-medium text-amber-700 dark:text-amber-200 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Restore
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Side-by-Side Version Comparison */}
        <div className="lg:col-span-7 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--cf-text-primary)] flex items-center gap-2">
              <GitCompare className="w-4 h-4 text-[var(--cf-primary)]" />
              Version Comparison
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs w-full sm:w-auto min-w-0">
              <select
                aria-label="Baseline version"
                value={leftSnap.id === currentAsSnapshot.id ? 'current' : leftSnap.id}
                onChange={(e) => setLeftVersionId(e.target.value)}
                className="w-full sm:w-auto max-w-full min-w-0 min-h-[34px] rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="current">Current Working Draft</option>
                {script.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({v.savedAt})
                  </option>
                ))}
              </select>
              <span className="text-[var(--cf-text-muted)] rtl:rotate-180 inline-block">→</span>
              <select
                aria-label="Comparison target version"
                value={rightSnap.id === currentAsSnapshot.id ? 'current' : rightSnap.id}
                onChange={(e) => setRightVersionId(e.target.value)}
                className="w-full sm:w-auto max-w-full min-w-0 min-h-[34px] rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] px-2.5 py-1 text-xs text-[var(--cf-text-primary)]"
              >
                <option value="current">Current Working Draft</option>
                {script.versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({v.savedAt})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                Base: {leftSnap.label}
              </div>
              <pre className="text-xs text-[var(--cf-text-secondary)] whitespace-pre-wrap font-sans max-h-56 overflow-y-auto leading-relaxed">
                {formatSnapshotAsComparableText(leftSnap) || '(Empty)'}
              </pre>
            </div>
            <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-1.5">
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                Target: {rightSnap.label}
              </div>
              <pre className="text-xs text-[var(--cf-text-primary)] whitespace-pre-wrap font-sans max-h-56 overflow-y-auto leading-relaxed">
                {formatSnapshotAsComparableText(rightSnap) || '(Empty)'}
              </pre>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
              Unified Line Diff
            </div>
            <div className="rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] p-3 max-h-60 overflow-y-auto font-mono text-[11px] space-y-0.5">
              {diffLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.kind === 'added'
                      ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 px-1.5 rounded'
                      : line.kind === 'removed'
                        ? 'bg-rose-500/15 text-rose-800 dark:text-rose-200 px-1.5 rounded'
                        : 'text-[var(--cf-text-muted)] px-1.5'
                  }
                >
                  {line.kind === 'added' ? '+ ' : line.kind === 'removed' ? '- ' : '  '}
                  {line.text || ' '}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
