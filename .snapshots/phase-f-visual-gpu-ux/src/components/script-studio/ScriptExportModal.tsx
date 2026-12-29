import React, { useMemo, useState } from 'react';
import { Download, FileCode, FileText, Printer } from 'lucide-react';
import type { StudioScript } from '../../types/creatorflow';
import {
  buildEscapedPrintableHtml,
  buildScriptJsonExport,
  buildScriptTxtExport,
  DEFAULT_SCRIPT_EXPORT_OPTIONS,
  type ScriptExportOptions,
} from '../../utils/scriptStudioUtils';
import { ModalDialog } from '../ui/ModalDialog';

interface ScriptExportModalProps {
  isOpen: boolean;
  script: StudioScript;
  onClose: () => void;
  onNotify: (title: string, message: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const ScriptExportModal: React.FC<ScriptExportModalProps> = ({
  isOpen,
  script,
  onClose,
  onNotify,
}) => {
  const [opts, setOpts] = useState<ScriptExportOptions>({
    ...DEFAULT_SCRIPT_EXPORT_OPTIONS,
    selectedSectionIds: [],
  });

  const orderedSections = useMemo(
    () => [...script.sections].sort((a, b) => a.order - b.order),
    [script.sections]
  );

  const previewTxt = useMemo(
    () => buildScriptTxtExport(script, opts),
    [script, opts]
  );

  const safeFileBase = useMemo(
    () =>
      (script.title || 'script')
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48) || 'creatorflow-script',
    [script.title]
  );

  const triggerBlobDownload = (content: string, mime: string, ext: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileBase}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxt = () => {
    triggerBlobDownload(previewTxt, 'text/plain;charset=utf-8', 'txt');
    onNotify('Exported TXT', `Downloaded "${safeFileBase}.txt".`, 'success');
  };

  const handleDownloadJson = () => {
    const json = buildScriptJsonExport(script, opts);
    triggerBlobDownload(json, 'application/json;charset=utf-8', 'json');
    onNotify('Exported JSON', `Downloaded "${safeFileBase}.json".`, 'success');
  };

  /**
   * Print-Friendly / Save-as-PDF via isolated hidden iframe using strictly
   * HTML-escaped content (no window.open popup, no unsafe raw HTML injection).
   */
  const handlePrintOrSavePdf = () => {
    const html = buildEscapedPrintableHtml(script, opts);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.srcdoc = html;
    document.body.appendChild(iframe);

    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        onNotify(
          'Print / Save as PDF Opened',
          'Choose "Save as PDF" in the browser print dialog to export a clean PDF document.',
          'info'
        );
      } catch {
        onNotify(
          'Print Blocked',
          'Your browser blocked printing in this frame. Use TXT or JSON export instead.',
          'warning'
        );
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1500);
      }
    };
  };

  const toggleSection = (sectionId: string) => {
    const current = opts.selectedSectionIds || [];
    const next = current.includes(sectionId)
      ? current.filter((id) => id !== sectionId)
      : [...current, sectionId];
    setOpts({ ...opts, selectedSectionIds: next });
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title="Export Script"
      subtitle="Export real script content, production cues, and scene breakdowns to TXT, structured JSON, or a Print-Friendly / Save-as-PDF document."
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Include Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
              Content Layers to Include
            </div>
            {(
              [
                { key: 'includeMetadata', label: 'Script Metadata & Word/Time Summary' },
                { key: 'includeNarration', label: 'Spoken Narration' },
                { key: 'includeDialogue', label: 'Dialogue Lines' },
                { key: 'includeOnScreenText', label: 'On-Screen Text & Captions' },
                { key: 'includeVisualAndCamera', label: 'Visual, Camera, Audio & Transitions' },
                { key: 'includeProductionNotes', label: 'CTA & Production Notes' },
                { key: 'includeScenes', label: `Scene Breakdown (${script.scenes.length} scenes)` },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center gap-2 text-xs text-[var(--cf-text-primary)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={opts[opt.key]}
                  onChange={(e) =>
                    setOpts({ ...opts, [opt.key]: e.target.checked })
                  }
                  className="rounded accent-indigo-500"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cf-text-muted)]">
                Sections Scope
              </span>
              <button
                type="button"
                onClick={() => setOpts({ ...opts, selectedSectionIds: [] })}
                className="text-[11px] font-semibold text-[var(--cf-primary)] hover:underline cursor-pointer"
              >
                All ({orderedSections.length})
              </button>
            </div>
            <p className="text-[11px] text-[var(--cf-text-muted)]">
              Leave unchecked to export every section, or select specific sections below:
            </p>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pe-1">
              {orderedSections.map((sec) => {
                const checked = (opts.selectedSectionIds || []).includes(sec.id);
                return (
                  <label
                    key={sec.id}
                    className="flex items-center gap-2 text-xs text-[var(--cf-text-primary)] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSection(sec.id)}
                      className="rounded accent-indigo-500"
                    />
                    <span className="truncate">
                      {sec.order}. {sec.title}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live TXT Preview */}
        <div className="space-y-1">
          <div className="text-[11px] font-semibold text-[var(--cf-text-muted)]">Export Preview</div>
          <pre className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 text-[11px] text-[var(--cf-text-primary)] max-h-52 overflow-y-auto whitespace-pre-wrap font-mono">
            {previewTxt}
          </pre>
        </div>

        {/* Export Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cf-border-subtle)]">
          <span className="text-[11px] text-[var(--cf-text-muted)]">
            Print / PDF opens your browser’s native print dialog (choose &ldquo;Save as PDF&rdquo;).
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-semibold text-[var(--cf-text-primary)] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-300" />
              Download .TXT
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] border border-[var(--cf-border-subtle)] text-xs font-semibold text-[var(--cf-text-primary)] cursor-pointer"
            >
              <FileCode className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
              Download .JSON
            </button>
            <button
              type="button"
              onClick={handlePrintOrSavePdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save as PDF
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};
