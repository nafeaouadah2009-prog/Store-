import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  History,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  AccountGrowthSnapshot,
  AnalyticsImportBatch,
  AnalyticsMetricFields,
  ContentAnalyticsSnapshot,
  ContentFormat,
  PublishingPlatformId,
} from '../../types/creatorflow';
import {
  SAMPLE_CONTENT_CSV_TEMPLATE,
  SAMPLE_GROWTH_CSV_TEMPLATE,
  autoDetectContentCsvMapping,
  autoDetectGrowthCsvMapping,
  isValidIsoDate,
  parseCsvText,
  validateAndPreviewContentCsv,
  validateAndPreviewGrowthCsv,
  validateAndPreviewJsonImport,
  type ContentCsvFieldKey,
  type GrowthCsvFieldKey,
  type TrackableContentRecord,
} from '../../utils/analyticsLabUtils';
import { PUBLISHING_PLATFORMS } from '../../utils/reviewPublishUtils';

interface AnalyticsImportPanelProps {
  catalog: TrackableContentRecord[];
  existingSnapshots: ContentAnalyticsSnapshot[];
  existingGrowth: AccountGrowthSnapshot[];
  importBatches: AnalyticsImportBatch[];
  onCommitContentImport: (
    snapshots: ContentAnalyticsSnapshot[],
    batch: AnalyticsImportBatch
  ) => void;
  onCommitGrowthImport: (
    growthSnapshots: AccountGrowthSnapshot[],
    batch: AnalyticsImportBatch
  ) => void;
  onAddManualSnapshot: (snapshot: ContentAnalyticsSnapshot) => void;
  isArabic: boolean;
}

const CONTENT_CSV_FIELDS: Array<{ key: ContentCsvFieldKey; label: string; required?: boolean }> = [
  { key: 'contentTitle', label: 'Content Title', required: true },
  { key: 'platform', label: 'Platform', required: true },
  { key: 'recordedAt', label: 'Recorded Date (YYYY-MM-DD)', required: true },
  { key: 'contentFormat', label: 'Content Format' },
  { key: 'publishedAt', label: 'Published Date' },
  { key: 'views', label: 'Views' },
  { key: 'reach', label: 'Reach' },
  { key: 'impressions', label: 'Impressions' },
  { key: 'likes', label: 'Likes' },
  { key: 'comments', label: 'Comments' },
  { key: 'shares', label: 'Shares' },
  { key: 'saves', label: 'Saves' },
  { key: 'clicks', label: 'Clicks' },
  { key: 'watchTimeMinutes', label: 'Watch Time (min)' },
  { key: 'avgViewDurationSec', label: 'Avg Duration (sec)' },
  { key: 'completionRatePct', label: 'Completion Rate (%)' },
  { key: 'notes', label: 'Notes' },
];

const GROWTH_CSV_FIELDS: Array<{ key: GrowthCsvFieldKey; label: string; required?: boolean }> = [
  { key: 'platform', label: 'Platform', required: true },
  { key: 'recordedAt', label: 'Recorded Date (YYYY-MM-DD)', required: true },
  { key: 'followers', label: 'Followers' },
  { key: 'following', label: 'Following' },
  { key: 'totalPostsCount', label: 'Total Posts' },
  { key: 'profileVisits', label: 'Profile Visits' },
  { key: 'notes', label: 'Notes' },
];

const CONTENT_FORMATS: ContentFormat[] = [
  'Long-form Video',
  'Short-form Vertical',
  'Carousel / Thread',
  'Editorial Article',
  'Audio Episode',
  'Social Visual',
];

function triggerTextDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const AnalyticsImportPanel: React.FC<AnalyticsImportPanelProps> = ({
  catalog,
  existingSnapshots,
  existingGrowth,
  importBatches,
  onCommitContentImport,
  onCommitGrowthImport,
  onAddManualSnapshot,
  isArabic,
}) => {
  const [mode, setMode] = useState<'csv' | 'json' | 'manual'>('csv');

  // CSV state
  const [csvTarget, setCsvTarget] = useState<'content' | 'account-growth'>('content');
  const [csvFileName, setCsvFileName] = useState('pasted-data.csv');
  const [csvRawText, setCsvRawText] = useState('');
  const [contentMapping, setContentMapping] = useState<Partial<Record<ContentCsvFieldKey, string>>>(
    {}
  );
  const [growthMapping, setGrowthMapping] = useState<Partial<Record<GrowthCsvFieldKey, string>>>({});
  const [activeBatchId, setActiveBatchId] = useState(() => `batch-${Date.now()}`);

  // JSON state
  const [jsonFileName, setJsonFileName] = useState('analytics-import.json');
  const [jsonRawText, setJsonRawText] = useState('');

  // Quick Manual Entry state
  const [manualContentId, setManualContentId] = useState<string>(
    catalog[0]?.contentId || '__custom__'
  );
  const [manualTitle, setManualTitle] = useState('');
  const [manualPlatform, setManualPlatform] = useState<PublishingPlatformId>('YouTube');
  const [manualFormat, setManualFormat] = useState<ContentFormat>('Long-form Video');
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualViews, setManualViews] = useState('');
  const [manualReach, setManualReach] = useState('');
  const [manualImpressions, setManualImpressions] = useState('');
  const [manualLikes, setManualLikes] = useState('');
  const [manualComments, setManualComments] = useState('');
  const [manualShares, setManualShares] = useState('');
  const [manualSaves, setManualSaves] = useState('');
  const [manualClicks, setManualClicks] = useState('');
  const [manualWatchTime, setManualWatchTime] = useState('');
  const [manualCompletion, setManualCompletion] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const [importBanner, setImportBanner] = useState<string | null>(null);

  const parsedCsv = useMemo(() => parseCsvText(csvRawText), [csvRawText]);

  const handleLoadCsv = (text: string, name: string) => {
    setCsvRawText(text);
    setCsvFileName(name);
    setActiveBatchId(`batch-${Date.now()}`);
    setImportBanner(null);
    const { headers } = parseCsvText(text);
    setContentMapping(autoDetectContentCsvMapping(headers));
    setGrowthMapping(autoDetectGrowthCsvMapping(headers));
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleLoadCsv(text, file.name);
    e.target.value = '';
  };

  const handleJsonFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setJsonRawText(text);
    setJsonFileName(file.name);
    setActiveBatchId(`batch-${Date.now()}`);
    setImportBanner(null);
    e.target.value = '';
  };

  const csvContentPreview = useMemo(() => {
    if (csvTarget !== 'content' || parsedCsv.headers.length === 0) return null;
    return validateAndPreviewContentCsv({
      headers: parsedCsv.headers,
      rows: parsedCsv.rows,
      mapping: contentMapping,
      existingSnapshots,
      catalog,
      batchId: activeBatchId,
    });
  }, [csvTarget, parsedCsv, contentMapping, existingSnapshots, catalog, activeBatchId]);

  const csvGrowthPreview = useMemo(() => {
    if (csvTarget !== 'account-growth' || parsedCsv.headers.length === 0) return null;
    return validateAndPreviewGrowthCsv({
      headers: parsedCsv.headers,
      rows: parsedCsv.rows,
      mapping: growthMapping,
      existingGrowth,
      batchId: activeBatchId,
    });
  }, [csvTarget, parsedCsv, growthMapping, existingGrowth, activeBatchId]);

  const jsonPreview = useMemo(() => {
    if (!jsonRawText.trim()) return null;
    return validateAndPreviewJsonImport({
      rawJson: jsonRawText,
      existingSnapshots,
      catalog,
      batchId: activeBatchId,
    });
  }, [jsonRawText, existingSnapshots, catalog, activeBatchId]);

  const confirmCsvImport = () => {
    const nowIso = new Date().toISOString();
    if (
      csvTarget === 'content' &&
      csvContentPreview &&
      csvContentPreview.validSnapshots.length > 0
    ) {
      const batch: AnalyticsImportBatch = {
        id: activeBatchId,
        format: 'csv',
        fileName: csvFileName,
        targetKind: 'content',
        importedAt: nowIso,
        totalRows: csvContentPreview.totalRows,
        importedCount: csvContentPreview.validSnapshots.length,
        skippedDuplicates: csvContentPreview.duplicateRows.length,
        errorCount: csvContentPreview.errors.length,
        summary: `Imported ${csvContentPreview.validSnapshots.length} content snapshots (${csvContentPreview.duplicateRows.length} duplicates skipped, ${csvContentPreview.errors.length} validation errors).`,
      };
      onCommitContentImport(csvContentPreview.validSnapshots, batch);
      setImportBanner(batch.summary);
      setCsvRawText('');
    } else if (
      csvTarget === 'account-growth' &&
      csvGrowthPreview &&
      csvGrowthPreview.validSnapshots.length > 0
    ) {
      const batch: AnalyticsImportBatch = {
        id: activeBatchId,
        format: 'csv',
        fileName: csvFileName,
        targetKind: 'account-growth',
        importedAt: nowIso,
        totalRows: csvGrowthPreview.totalRows,
        importedCount: csvGrowthPreview.validSnapshots.length,
        skippedDuplicates: csvGrowthPreview.duplicateRows.length,
        errorCount: csvGrowthPreview.errors.length,
        summary: `Imported ${csvGrowthPreview.validSnapshots.length} follower snapshots (${csvGrowthPreview.duplicateRows.length} duplicates skipped, ${csvGrowthPreview.errors.length} validation errors).`,
      };
      onCommitGrowthImport(csvGrowthPreview.validSnapshots, batch);
      setImportBanner(batch.summary);
      setCsvRawText('');
    }
  };

  const confirmJsonImport = () => {
    if (!jsonPreview || jsonPreview.validSnapshots.length === 0) return;
    const nowIso = new Date().toISOString();
    const batch: AnalyticsImportBatch = {
      id: activeBatchId,
      format: 'json',
      fileName: jsonFileName,
      targetKind: 'content',
      importedAt: nowIso,
      totalRows: jsonPreview.totalRows,
      importedCount: jsonPreview.validSnapshots.length,
      skippedDuplicates: jsonPreview.duplicateRows.length,
      errorCount: jsonPreview.errors.length,
      summary: `Imported ${jsonPreview.validSnapshots.length} JSON snapshots (${jsonPreview.duplicateRows.length} duplicates skipped, ${jsonPreview.errors.length} errors).`,
    };
    onCommitContentImport(jsonPreview.validSnapshots, batch);
    setImportBanner(batch.summary);
    setJsonRawText('');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);
    setImportBanner(null);

    if (!isValidIsoDate(manualDate)) {
      setManualError(isArabic ? 'تاريخ القياس غير صالح.' : 'Invalid measurement date.');
      return;
    }

    const linkedItem =
      manualContentId !== '__custom__'
        ? catalog.find((c) => c.contentId === manualContentId)
        : null;

    const finalTitle = linkedItem ? linkedItem.title : manualTitle.trim();
    if (!finalTitle) {
      setManualError(isArabic ? 'عنوان المحتوى مطلوب.' : 'Content title is required.');
      return;
    }

    const rawPairs: Array<[keyof AnalyticsMetricFields, string]> = [
      ['views', manualViews],
      ['reach', manualReach],
      ['impressions', manualImpressions],
      ['likes', manualLikes],
      ['comments', manualComments],
      ['shares', manualShares],
      ['saves', manualSaves],
      ['clicks', manualClicks],
      ['watchTimeMinutes', manualWatchTime],
      ['completionRatePct', manualCompletion],
    ];

    const metrics: AnalyticsMetricFields = {};
    let count = 0;
    for (const [k, raw] of rawPairs) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const n = Number(trimmed);
      if (!Number.isFinite(n) || n < 0) {
        setManualError(`Invalid non-negative value for ${k}.`);
        return;
      }
      if (k === 'completionRatePct' && n > 100) {
        setManualError('Completion rate (%) must be between 0 and 100.');
        return;
      }
      metrics[k] = n;
      count += 1;
    }

    if (count === 0) {
      setManualError(
        isArabic ? 'أدخل قيمة مقياس واحد على الأقل.' : 'Enter at least one numeric metric.'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    onAddManualSnapshot({
      id: `asnap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      contentId:
        linkedItem?.contentId ||
        `manual-${manualPlatform.toLowerCase().replace(/\s+/g, '-')}-${finalTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 32)}`,
      projectId: linkedItem?.projectId ?? null,
      reviewItemId: linkedItem?.reviewItemId ?? null,
      contentTitle: finalTitle,
      platform: linkedItem ? linkedItem.platform : manualPlatform,
      contentFormat: linkedItem ? linkedItem.contentFormat : manualFormat,
      campaignId: linkedItem?.campaignId ?? null,
      contentStatus: linkedItem?.status,
      publishedAt: linkedItem?.publishedAt,
      recordedAt: manualDate,
      source: 'manual',
      metrics,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    setManualViews('');
    setManualReach('');
    setManualImpressions('');
    setManualLikes('');
    setManualComments('');
    setManualShares('');
    setManualSaves('');
    setManualClicks('');
    setManualWatchTime('');
    setManualCompletion('');
    setManualTitle('');
    setImportBanner(
      isArabic
        ? `تم حفظ لقطة الأداء اليدوية لـ "${finalTitle}" بتاريخ ${manualDate}.`
        : `Saved manual performance snapshot for "${finalTitle}" (${manualDate}).`
    );
  };

  const activePreview = csvTarget === 'content' ? csvContentPreview : csvGrowthPreview;

  return (
    <div className="space-y-5">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'csv', label: isArabic ? 'استيراد CSV' : 'CSV Import', icon: FileSpreadsheet },
            {
              id: 'json',
              label: isArabic ? 'استيراد JSON' : 'Structured JSON Import',
              icon: FileJson,
            },
            { id: 'manual', label: isArabic ? 'إدخال يدوي سريع' : 'Quick Manual Entry', icon: Plus },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id);
                setImportBanner(null);
              }}
              className={mode === tab.id ? STUDIO_TOKENS.btnPrimary : STUDIO_TOKENS.btnSecondary}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {importBanner && (
        <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-3 text-xs text-[var(--cf-success-text)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportBanner(null)}
            className="hover:opacity-75 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CSV Import Mode */}
      {mode === 'csv' && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-5`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[var(--cf-border-subtle)]">
            <div>
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'استيراد بيانات التحليلات عبر CSV' : 'Validated CSV Analytics Import'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'اربط الأعمدة، راجع الأخطاء والصفوف المكررة، وعاين البيانات قبل الحفظ. لا يتم تجاهل أي صف غير صالح بصمت.'
                  : 'Map columns, inspect exact row-level errors and duplicates, and preview every record before confirming.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={csvTarget}
                onChange={(e) => setCsvTarget(e.target.value as 'content' | 'account-growth')}
                className={STUDIO_TOKENS.selectField}
                aria-label="CSV Import Type"
              >
                <option value="content">
                  {isArabic ? 'مقاييس أداء المحتوى' : 'Content Performance Metrics'}
                </option>
                <option value="account-growth">
                  {isArabic ? 'سجل نمو المتابعين' : 'Account Follower Growth'}
                </option>
              </select>
              <button
                type="button"
                onClick={() =>
                  triggerTextDownload(
                    csvTarget === 'content'
                      ? 'creatorflow-content-analytics-template.csv'
                      : 'creatorflow-follower-growth-template.csv',
                    csvTarget === 'content'
                      ? SAMPLE_CONTENT_CSV_TEMPLATE
                      : SAMPLE_GROWTH_CSV_TEMPLATE,
                    'text/csv;charset=utf-8'
                  )
                }
                className={STUDIO_TOKENS.btnSecondary}
              >
                <Download className="w-3.5 h-3.5" />
                {isArabic ? 'تنزيل قالب CSV' : 'Download Sample CSV'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 space-y-3">
              <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] p-6 text-center hover:border-[var(--cf-primary-border)] transition-colors cursor-pointer">
                <Upload className="w-6 h-6 text-[var(--cf-info-text)] mb-2" />
                <span className="text-xs font-medium text-[var(--cf-text-primary)]">
                  {isArabic ? 'اختر ملف CSV من جهازك' : 'Choose a CSV file from your device'}
                </span>
                <span className="text-[11px] text-[var(--cf-text-muted)] mt-1">
                  {isArabic
                    ? 'يدعم صادرات YouTube Studio وInstagram وTikTok وLinkedIn'
                    : 'Works with exports from YouTube, Instagram, TikTok, LinkedIn, X'}
                </span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="hidden"
                />
              </label>

              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'أو الصق محتوى CSV مباشرة:' : 'Or paste raw CSV text:'}
                </label>
                <textarea
                  rows={5}
                  value={csvRawText}
                  onChange={(e) => handleLoadCsv(e.target.value, 'pasted-analytics.csv')}
                  placeholder={
                    csvTarget === 'content'
                      ? 'content_title,platform,recorded_date,views,reach,likes,comments'
                      : 'platform,recorded_date,followers,following,profile_visits'
                  }
                  className={`${STUDIO_TOKENS.inputField} font-mono text-xs`}
                />
              </div>
            </div>

            {/* Column Mapping */}
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                {isArabic ? 'تعيين الأعمدة' : 'Column Mapping'}{' '}
                <span className="font-mono text-[var(--cf-text-muted)] font-normal">
                  ({parsedCsv.headers.length} {isArabic ? 'عمود مكتشف' : 'columns detected'})
                </span>
              </div>

              {parsedCsv.headers.length === 0 ? (
                <div className={`${STUDIO_TOKENS.surfaceInset} p-6 text-xs text-[var(--cf-text-muted)]`}>
                  {isArabic
                    ? 'ارفع ملف CSV أو الصق النص لاكتشاف الأعمدة تلقائياً.'
                    : 'Upload or paste CSV data to auto-detect headers and configure column mappings.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pe-1">
                  {csvTarget === 'content'
                    ? CONTENT_CSV_FIELDS.map((field) => (
                        <div
                          key={field.key}
                          className="flex items-center justify-between gap-2 bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                        >
                          <span className="text-[11px] text-[var(--cf-text-secondary)] truncate">
                            {field.label}
                            {field.required && (
                              <span className="text-[var(--cf-danger-text)] ms-0.5">*</span>
                            )}
                          </span>
                          <select
                            value={contentMapping[field.key] || ''}
                            onChange={(e) =>
                              setContentMapping((prev) => ({
                                ...prev,
                                [field.key]: e.target.value || undefined,
                              }))
                            }
                            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-2 py-1 text-[11px] text-[var(--cf-text-primary)] max-w-[150px]"
                          >
                            <option value="">{isArabic ? '— تجاهل —' : '— Ignore —'}</option>
                            {parsedCsv.headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))
                    : GROWTH_CSV_FIELDS.map((field) => (
                        <div
                          key={field.key}
                          className="flex items-center justify-between gap-2 bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] rounded-lg px-2.5 py-1.5"
                        >
                          <span className="text-[11px] text-[var(--cf-text-secondary)] truncate">
                            {field.label}
                            {field.required && (
                              <span className="text-[var(--cf-danger-text)] ms-0.5">*</span>
                            )}
                          </span>
                          <select
                            value={growthMapping[field.key] || ''}
                            onChange={(e) =>
                              setGrowthMapping((prev) => ({
                                ...prev,
                                [field.key]: e.target.value || undefined,
                              }))
                            }
                            className="rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-surface)] px-2 py-1 text-[11px] text-[var(--cf-text-primary)] max-w-[150px]"
                          >
                            <option value="">{isArabic ? '— تجاهل —' : '— Ignore —'}</option>
                            {parsedCsv.headers.map((h) => (
                              <option key={h} value={h}>
                                {h}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                </div>
              )}
            </div>
          </div>

          {/* Validation Summary, Exact Errors & Preview Before Confirm */}
          {activePreview && (
            <div className={`${STUDIO_TOKENS.surfaceInset} p-4 space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-mono flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-[var(--cf-text-secondary)]">
                    {isArabic ? 'إجمالي الصفوف:' : 'Total rows:'} {activePreview.totalRows}
                  </span>
                  <span className="text-[var(--cf-success-text)]">
                    {isArabic ? 'صالح للاستيراد:' : 'Valid:'} {activePreview.validSnapshots.length}
                  </span>
                  <span className="text-[var(--cf-warning-text)]">
                    {isArabic ? 'مكرر (سيُتخطى):' : 'Duplicates:'}{' '}
                    {activePreview.duplicateRows.length}
                  </span>
                  <span className="text-[var(--cf-danger-text)]">
                    {isArabic ? 'أخطاء تحقق:' : 'Errors:'} {activePreview.errors.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCsvRawText('')}
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    {isArabic ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={activePreview.validSnapshots.length === 0}
                    onClick={confirmCsvImport}
                    className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isArabic
                      ? `تأكيد استيراد ${activePreview.validSnapshots.length} سجل`
                      : `Confirm Import (${activePreview.validSnapshots.length} records)`}
                  </button>
                </div>
              </div>

              {activePreview.errors.length > 0 && (
                <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 space-y-1.5">
                  <div className="text-xs font-semibold text-[var(--cf-danger-text)] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {isArabic
                      ? 'صفوف بأخطاء تحقق (لن تُستورد حتى تُصحح):'
                      : 'Validation Errors (never silently discarded):'}
                  </div>
                  <ul className="space-y-1 text-[11px] font-mono text-[var(--cf-danger-text)] max-h-36 overflow-y-auto">
                    {activePreview.errors.slice(0, 20).map((err, idx) => (
                      <li key={idx}>
                        Row {err.rowNumber} · [{err.field}] — {err.message}
                        {err.rawValue ? ` (value: "${err.rawValue}")` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activePreview.duplicateRows.length > 0 && (
                <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3 text-[11px] font-mono text-[var(--cf-warning-text)] space-y-1">
                  <div className="font-sans font-semibold text-xs">
                    {isArabic ? 'صفوف مكررة مكتشفة:' : 'Duplicate Rows Detected (skipped):'}
                  </div>
                  {activePreview.duplicateRows.slice(0, 8).map((dup, idx) => (
                    <div key={idx}>
                      Row {dup.rowNumber} · {dup.recordedAt} — {dup.reason}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* JSON Import Mode */}
      {mode === 'json' && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--cf-border-subtle)]">
            <div>
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'استيراد JSON منظم' : 'Structured JSON Analytics Import'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'يدعم مصفوفة JSON من السجلات أو كائن يحتوي على records / snapshots.'
                  : 'Accepts a JSON array of records or an object containing a "records" or "snapshots" array.'}
              </p>
            </div>
            <label className={STUDIO_TOKENS.btnSecondary}>
              <Upload className="w-3.5 h-3.5" />
              {isArabic ? 'اختيار ملف JSON' : 'Upload JSON File'}
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleJsonFileChange}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={7}
            value={jsonRawText}
            onChange={(e) => {
              setJsonRawText(e.target.value);
              setActiveBatchId(`batch-${Date.now()}`);
            }}
            placeholder={`[\n  {\n    "contentTitle": "My Video Title",\n    "platform": "YouTube",\n    "recordedAt": "2026-12-10",\n    "metrics": { "views": 1840, "likes": 142, "comments": 19 }\n  }\n]`}
            className={`${STUDIO_TOKENS.inputField} font-mono text-xs`}
          />

          {jsonPreview && (
            <div className={`${STUDIO_TOKENS.surfaceInset} p-4 space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[var(--cf-success-text)]">
                    Valid: {jsonPreview.validSnapshots.length}
                  </span>
                  <span className="text-[var(--cf-warning-text)]">
                    Duplicates: {jsonPreview.duplicateRows.length}
                  </span>
                  <span className="text-[var(--cf-danger-text)]">
                    Errors: {jsonPreview.errors.length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setJsonRawText('')}
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    {isArabic ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={jsonPreview.validSnapshots.length === 0}
                    onClick={confirmJsonImport}
                    className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-40`}
                  >
                    {isArabic
                      ? `تأكيد استيراد (${jsonPreview.validSnapshots.length})`
                      : `Confirm JSON Import (${jsonPreview.validSnapshots.length})`}
                  </button>
                </div>
              </div>

              {jsonPreview.errors.length > 0 && (
                <ul className="text-[11px] font-mono text-[var(--cf-danger-text)] space-y-1 max-h-32 overflow-y-auto">
                  {jsonPreview.errors.slice(0, 15).map((err, i) => (
                    <li key={i}>
                      Row {err.rowNumber} · [{err.field}] — {err.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick Manual Entry Mode */}
      {mode === 'manual' && (
        <form onSubmit={handleManualSubmit} className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
          <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {isArabic ? 'تسجيل لقطة أداء يدوية' : 'Log Manual Content Snapshot'}
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              {isArabic
                ? 'اربط القياس بمحتوى حالي في مساحة العمل أو أنشئ سجلاً جديداً.'
                : 'Link to an existing workspace content item or enter a standalone published piece.'}
            </p>
          </div>

          {manualError && (
            <div className="rounded-lg border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3 py-2 text-xs text-[var(--cf-danger-text)]">
              {manualError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className={STUDIO_TOKENS.labelField}>
                {isArabic ? 'عنصر المحتوى' : 'Target Content Item'}
              </label>
              <select
                value={manualContentId}
                onChange={(e) => setManualContentId(e.target.value)}
                className={`${STUDIO_TOKENS.selectField} w-full`}
              >
                {catalog.map((c) => (
                  <option key={c.contentId} value={c.contentId}>
                    {c.title} ({c.platform})
                  </option>
                ))}
                <option value="__custom__">
                  {isArabic ? '+ عنوان محتوى خارجي / مخصص' : '+ Custom / External Content Title'}
                </option>
              </select>
            </div>

            <div>
              <label className={STUDIO_TOKENS.labelField}>
                {isArabic ? 'تاريخ القياس' : 'Recorded Date'}
              </label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className={STUDIO_TOKENS.inputField}
                required
              />
            </div>

            {manualContentId === '__custom__' && (
              <>
                <div>
                  <label className={STUDIO_TOKENS.labelField}>
                    {isArabic ? 'المنصة' : 'Platform'}
                  </label>
                  <select
                    value={manualPlatform}
                    onChange={(e) => setManualPlatform(e.target.value as PublishingPlatformId)}
                    className={`${STUDIO_TOKENS.selectField} w-full`}
                  >
                    {PUBLISHING_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className={STUDIO_TOKENS.labelField}>
                    {isArabic ? 'العنوان' : 'Title'}
                  </label>
                  <input
                    type="text"
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder={isArabic ? 'عنوان المنشور أو الفيديو' : 'Post or video title'}
                    className={STUDIO_TOKENS.inputField}
                  />
                </div>
                <div>
                  <label className={STUDIO_TOKENS.labelField}>
                    {isArabic ? 'النوع' : 'Format'}
                  </label>
                  <select
                    value={manualFormat}
                    onChange={(e) => setManualFormat(e.target.value as ContentFormat)}
                    className={`${STUDIO_TOKENS.selectField} w-full`}
                  >
                    {CONTENT_FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Views', val: manualViews, set: setManualViews },
              { label: 'Reach', val: manualReach, set: setManualReach },
              { label: 'Impressions', val: manualImpressions, set: setManualImpressions },
              { label: 'Likes', val: manualLikes, set: setManualLikes },
              { label: 'Comments', val: manualComments, set: setManualComments },
              { label: 'Shares', val: manualShares, set: setManualShares },
              { label: 'Saves', val: manualSaves, set: setManualSaves },
              { label: 'Clicks', val: manualClicks, set: setManualClicks },
              { label: 'Watch Time (min)', val: manualWatchTime, set: setManualWatchTime },
              { label: 'Completion (%)', val: manualCompletion, set: setManualCompletion },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                  {f.label}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={f.val}
                  onChange={(e) => f.set(e.target.value)}
                  placeholder="—"
                  className={`${STUDIO_TOKENS.inputField} font-mono tabular-nums`}
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
              <Plus className="w-3.5 h-3.5" />
              {isArabic ? 'حفظ اللقطة اليدوية' : 'Save Manual Snapshot'}
            </button>
          </div>
        </form>
      )}

      {/* Lightweight Import Batch History */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--cf-text-primary)]">
          <History className="w-4 h-4 text-[var(--cf-info-text)]" />
          <span>{isArabic ? 'سجل دفعات الاستيراد' : 'Import History Log'}</span>
        </div>
        {importBatches.length === 0 ? (
          <p className="text-xs text-[var(--cf-text-muted)]">
            {isArabic
              ? 'لم تُنفّذ أي عمليات استيراد CSV أو JSON بعد.'
              : 'No CSV or JSON imports have been executed yet.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--cf-border-subtle)] text-xs">
            {importBatches.slice(0, 12).map((b) => (
              <div
                key={b.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-medium text-[var(--cf-text-primary)]">{b.fileName}</span>
                  <span className="mx-2 text-[var(--cf-text-muted)]">·</span>
                  <span className="font-mono uppercase text-[var(--cf-info-text)]">{b.format}</span>
                  <span className="mx-2 text-[var(--cf-text-muted)]">·</span>
                  <span className="text-[var(--cf-text-muted)]">{b.summary}</span>
                </div>
                <span className="font-mono text-[11px] text-[var(--cf-text-muted)] shrink-0">
                  {b.importedAt.slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
