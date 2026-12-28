import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  FileText,
  Film,
  History,
  Palette,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  AnalyticsMetricFields,
  AnalyticsMetricKey,
  ContentAnalyticsSnapshot,
  PageId,
} from '../../types/creatorflow';
import {
  ANALYTICS_METRIC_META,
  ANALYTICS_SOURCE_LABELS,
  computeEngagementRate,
  computeSnapshotEngagement,
  formatAnalyticsNumber,
  getAvailableMetricKeysForSnapshot,
  isValidIsoDate,
  type TrackableContentRecord,
} from '../../utils/analyticsLabUtils';
import { validateSafeHttpUrl } from '../../utils/reviewPublishUtils';

interface ContentPerformanceWorkspaceProps {
  filteredCatalog: TrackableContentRecord[];
  selectedContentId: string | null;
  onSelectContent: (contentId: string) => void;
  onAddManualSnapshot: (snapshot: ContentAnalyticsSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onNavigateModule: (page: PageId, projectId?: string | null) => void;
  isArabic: boolean;
}

const ALL_METRIC_KEYS = Object.keys(ANALYTICS_METRIC_META) as AnalyticsMetricKey[];

export const ContentPerformanceWorkspace: React.FC<ContentPerformanceWorkspaceProps> = ({
  filteredCatalog,
  selectedContentId,
  onSelectContent,
  onAddManualSnapshot,
  onDeleteSnapshot,
  onNavigateModule,
  isArabic,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [recordedDate, setRecordedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [metricDrafts, setMetricDrafts] = useState<Partial<Record<AnalyticsMetricKey, string>>>({});
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const selectedRecord = useMemo(() => {
    if (!filteredCatalog.length) return null;
    if (selectedContentId) {
      const found = filteredCatalog.find((c) => c.contentId === selectedContentId);
      if (found) return found;
    }
    return filteredCatalog[0];
  }, [filteredCatalog, selectedContentId]);

  const sortedHistory = useMemo(() => {
    if (!selectedRecord) return [];
    return [...selectedRecord.allSnapshots].sort((a, b) =>
      a.recordedAt.localeCompare(b.recordedAt)
    );
  }, [selectedRecord]);

  const latestSnap = selectedRecord?.latestSnapshot;
  const previousSnap = sortedHistory.length >= 2 ? sortedHistory[sortedHistory.length - 2] : null;

  const availableKeys = useMemo(
    () => (latestSnap ? getAvailableMetricKeysForSnapshot(latestSnap.metrics) : []),
    [latestSnap]
  );

  const isVideoLike = useMemo(() => {
    if (!selectedRecord) return false;
    return /video|short|reel|tiktok|youtube/i.test(
      `${selectedRecord.contentFormat} ${selectedRecord.platform}`
    );
  }, [selectedRecord]);

  const editableMetricKeys = useMemo(() => {
    return ALL_METRIC_KEYS.filter((k) => {
      const meta = ANALYTICS_METRIC_META[k];
      return !meta.videoFocused || isVideoLike;
    });
  }, [isVideoLike]);

  const handleSaveManualSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    setFormError(null);
    setFormSuccess(null);

    if (!isValidIsoDate(recordedDate)) {
      setFormError(
        isArabic
          ? 'يرجى إدخال تاريخ صالح بصيغة YYYY-MM-DD.'
          : 'Please enter a valid snapshot date (YYYY-MM-DD).'
      );
      return;
    }

    const parsedMetrics: AnalyticsMetricFields = {};
    let enteredCount = 0;

    for (const key of editableMetricKeys) {
      const raw = (metricDrafts[key] || '').trim();
      if (!raw) continue;
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0) {
        setFormError(
          isArabic
            ? `قيمة غير صالحة للمقياس "${ANALYTICS_METRIC_META[key].label}": يجب أن تكون رقماً غير سالب.`
            : `Invalid value for ${ANALYTICS_METRIC_META[key].label}: must be a non-negative number.`
        );
        return;
      }
      if (key === 'completionRatePct' && num > 100) {
        setFormError(
          isArabic
            ? 'نسبة الإكمال يجب أن تكون بين 0 و 100.'
            : 'Completion Rate (%) must be between 0 and 100.'
        );
        return;
      }
      parsedMetrics[key] = num;
      enteredCount += 1;
    }

    if (enteredCount === 0) {
      setFormError(
        isArabic
          ? 'أدخل قيمة مقياس واحد على الأقل لتسجيل اللقطة.'
          : 'Enter at least one metric value before saving a snapshot.'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const newSnapshot: ContentAnalyticsSnapshot = {
      id: `asnap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      contentId: selectedRecord.contentId,
      projectId: selectedRecord.projectId,
      reviewItemId: selectedRecord.reviewItemId,
      contentTitle: selectedRecord.title,
      platform: selectedRecord.platform,
      contentFormat: selectedRecord.contentFormat,
      campaignId: selectedRecord.campaignId,
      contentStatus: selectedRecord.status,
      publishedAt: selectedRecord.publishedAt,
      recordedAt: recordedDate,
      source: 'manual',
      notes: notes.trim() || undefined,
      metrics: parsedMetrics,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onAddManualSnapshot(newSnapshot);
    setMetricDrafts({});
    setNotes('');
    setShowAddForm(false);
    setFormSuccess(
      isArabic
        ? 'تمت إضافة لقطة الأداء التاريخية مع الحفاظ على جميع اللقطات السابقة.'
        : 'Historical snapshot appended cleanly without overwriting previous measurements.'
    );
  };

  if (filteredCatalog.length === 0) {
    return (
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-10 text-center space-y-2`}>
        <p className="text-sm font-medium text-[var(--cf-text-primary)]">
          {isArabic
            ? 'لا توجد عناصر محتوى تطابق الفلاتر الحالية'
            : 'No content items match the active filters'}
        </p>
        <p className="text-xs text-[var(--cf-text-muted)]">
          {isArabic
            ? 'جرّب توسيع الفلاتر أو إنشاء مشروع/عنصر مراجعة أو استيراد بيانات أداء.'
            : 'Adjust your filters or import content analytics snapshots to begin inspecting item performance.'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left List of Content Items */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-5 p-4 flex flex-col gap-3`}>
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--cf-border-subtle)]">
          <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
            {isArabic ? 'عناصر المحتوى' : 'Content Items'}{' '}
            <span className="font-mono text-[var(--cf-text-muted)] text-xs">
              ({filteredCatalog.length})
            </span>
          </h3>
          <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">
            {isArabic ? 'انقر للتفاصيل' : 'Click to inspect'}
          </span>
        </div>

        <div className="space-y-2 max-h-[680px] overflow-y-auto pe-1">
          {filteredCatalog.map((item) => {
            const isSelected = selectedRecord?.contentId === item.contentId;
            const eng = item.latestSnapshot
              ? computeSnapshotEngagement(item.latestSnapshot.metrics)
              : null;
            return (
              <button
                key={item.contentId}
                type="button"
                onClick={() => {
                  onSelectContent(item.contentId);
                  setFormSuccess(null);
                  setFormError(null);
                }}
                className={`w-full text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)]'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium text-sm text-[var(--cf-text-primary)] line-clamp-1">
                    {item.title}
                  </div>
                  <span className="text-[11px] font-mono text-[var(--cf-text-muted)] shrink-0">
                    {item.snapshotCount > 0
                      ? `${item.snapshotCount} ${isArabic ? 'لقطة' : 'snap'}`
                      : isArabic
                      ? 'بلا بيانات'
                      : 'No data'}
                  </span>
                </div>

                <div className="mt-1 text-[11px] text-[var(--cf-text-muted)] font-mono flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="text-[var(--cf-info-text)]">{item.platform}</span>
                  <span>·</span>
                  <span>{item.contentFormat}</span>
                  <span>·</span>
                  <span
                    className={
                      item.isConfirmedPublished
                        ? 'text-[var(--cf-success-text)]'
                        : 'text-[var(--cf-text-muted)]'
                    }
                  >
                    {item.isConfirmedPublished
                      ? isArabic
                        ? `منشور ${item.publishedAt?.slice(0, 10) || ''}`
                        : `Published ${item.publishedAt?.slice(0, 10) || ''}`
                      : item.status}
                  </span>
                </div>

                <div className="mt-2 pt-2 border-t border-[var(--cf-border-subtle)] flex items-center justify-between text-[11px] font-mono tabular-nums text-[var(--cf-text-secondary)]">
                  <span>
                    {isArabic ? 'المشاهدات:' : 'Views:'}{' '}
                    <strong
                      className={
                        item.latestSnapshot?.metrics.views !== undefined
                          ? 'text-[var(--cf-text-primary)]'
                          : 'text-[var(--cf-text-muted)]'
                      }
                    >
                      {item.latestSnapshot?.metrics.views !== undefined
                        ? formatAnalyticsNumber(item.latestSnapshot.metrics.views)
                        : '—'}
                    </strong>
                  </span>
                  <span>
                    {isArabic ? 'التفاعل:' : 'Eng:'}{' '}
                    <strong
                      className={
                        eng !== null
                          ? 'text-[var(--cf-text-primary)]'
                          : 'text-[var(--cf-text-muted)]'
                      }
                    >
                      {eng !== null ? formatAnalyticsNumber(eng) : '—'}
                    </strong>
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Content Performance Inspector */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-7 p-5 space-y-5`}>
        {selectedRecord && (
          <>
            {/* Header & Metadata */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[var(--cf-border-subtle)]">
              <div className="space-y-1.5">
                <h3 className="font-editorial text-xl font-medium text-[var(--cf-text-primary)]">
                  {selectedRecord.title}
                </h3>
                <div className="text-xs text-[var(--cf-text-muted)] font-mono flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[var(--cf-info-text)]">{selectedRecord.platform}</span>
                  <span>·</span>
                  <span>{selectedRecord.contentFormat}</span>
                  <span>·</span>
                  <span>
                    {isArabic ? 'المشروع:' : 'Project:'} {selectedRecord.projectTitle}
                  </span>
                  <span>·</span>
                  <span
                    className={
                      selectedRecord.isConfirmedPublished
                        ? 'text-[var(--cf-success-text)]'
                        : 'text-[var(--cf-warning-text)]'
                    }
                  >
                    {selectedRecord.isConfirmedPublished
                      ? `${isArabic ? 'نشر مؤكد' : 'Confirmed Published'} (${selectedRecord.publishedAt?.slice(0, 10)})`
                      : `${selectedRecord.status} (${isArabic ? 'غير مؤكد النشر' : 'Not confirmed published'})`}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowAddForm((prev) => !prev);
                  setFormError(null);
                  setFormSuccess(null);
                }}
                className={STUDIO_TOKENS.btnPrimary}
              >
                <Plus className="w-3.5 h-3.5" />
                {isArabic ? 'تسجيل لقطة أداء' : 'Add Performance Snapshot'}
              </button>
            </div>

            {/* Cross-Module Quick Links */}
            <div className="flex flex-wrap items-center gap-2">
              {selectedRecord.projectId && (
                <button
                  type="button"
                  onClick={() => onNavigateModule('projects', selectedRecord.projectId)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  {isArabic ? 'فتح المشروع' : 'Open Project'}
                </button>
              )}
              {selectedRecord.scriptId && (
                <button
                  type="button"
                  onClick={() => onNavigateModule('script-studio', selectedRecord.projectId)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {isArabic ? 'استوديو السكربت' : 'Script Studio'}
                </button>
              )}
              {selectedRecord.designId && (
                <button
                  type="button"
                  onClick={() => onNavigateModule('design-studio', selectedRecord.projectId)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  <Palette className="w-3.5 h-3.5" />
                  {isArabic ? 'استوديو التصميم' : 'Design Studio'}
                </button>
              )}
              {selectedRecord.videoProjectId && (
                <button
                  type="button"
                  onClick={() => onNavigateModule('video-studio', selectedRecord.projectId)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  <Film className="w-3.5 h-3.5" />
                  {isArabic ? 'استوديو الفيديو' : 'Video Studio'}
                </button>
              )}
              {selectedRecord.reviewItemId && (
                <button
                  type="button"
                  onClick={() => onNavigateModule('publish-center', selectedRecord.projectId)}
                  className={STUDIO_TOKENS.btnGhost}
                >
                  <Send className="w-3.5 h-3.5" />
                  {isArabic ? 'حزمة النشر والمراجعة' : 'Review & Publish Package'}
                </button>
              )}
              {(() => {
                const safePublishedUrl = selectedRecord.publishedUrl
                  ? validateSafeHttpUrl(selectedRecord.publishedUrl)
                  : null;
                if (!safePublishedUrl?.valid || !safePublishedUrl.normalizedUrl) return null;
                return (
                  <a
                    href={safePublishedUrl.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {isArabic ? 'الرابط المنشور' : 'Published URL'}
                  </a>
                );
              })()}
            </div>

            {formSuccess && (
              <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3.5 py-2.5 text-xs text-[var(--cf-success-text)]">
                {formSuccess}
              </div>
            )}

            {/* Inline Add Manual Performance Snapshot Form */}
            {showAddForm && (
              <form
                onSubmit={handleSaveManualSnapshot}
                className={`${STUDIO_TOKENS.surfaceInset} p-4 space-y-4`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                      {isArabic ? 'إضافة لقطة أداء يدوية جديدة' : 'Record New Manual Snapshot'}
                    </h4>
                    <p className="text-[11px] text-[var(--cf-text-muted)]">
                      {isArabic
                        ? 'تُحفظ هذه اللقطة كنقطة تاريخية إضافية دون استبدال القياسات السابقة. اترك المقاييس غير المعروفة فارغة.'
                        : 'Appends a new historical measurement without overwriting earlier snapshots. Leave unavailable fields blank.'}
                    </p>
                  </div>
                </div>

                {formError && (
                  <div className="rounded-lg border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-3 py-2 text-xs text-[var(--cf-danger-text)]">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className={STUDIO_TOKENS.labelField}>
                      {isArabic ? 'تاريخ القياس' : 'Measurement Date'}
                    </label>
                    <input
                      type="date"
                      value={recordedDate}
                      onChange={(e) => setRecordedDate(e.target.value)}
                      className={STUDIO_TOKENS.inputField}
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={STUDIO_TOKENS.labelField}>
                      {isArabic ? 'ملاحظات اختيارية' : 'Optional Snapshot Note'}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        isArabic
                          ? 'مثال: بعد 48 ساعة من النشر...'
                          : 'e.g. 48-hour check-in from native platform studio'
                      }
                      className={STUDIO_TOKENS.inputField}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {editableMetricKeys.map((key) => {
                    const meta = ANALYTICS_METRIC_META[key];
                    return (
                      <div key={key}>
                        <label className="block text-[11px] text-[var(--cf-text-secondary)] mb-1">
                          {meta.label}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step={meta.unit === 'percent' || meta.unit === 'minutes' ? '0.1' : '1'}
                          value={metricDrafts[key] ?? ''}
                          onChange={(e) =>
                            setMetricDrafts((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="—"
                          className={`${STUDIO_TOKENS.inputField} font-mono tabular-nums`}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className={STUDIO_TOKENS.btnGhost}
                  >
                    {isArabic ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                    {isArabic ? 'حفظ اللقطة التاريخية' : 'Save Historical Snapshot'}
                  </button>
                </div>
              </form>
            )}

            {/* Available Metrics Grid */}
            {!latestSnap ? (
              <div className={`${STUDIO_TOKENS.surfaceInset} p-6 text-center space-y-2`}>
                <Calendar className="w-7 h-7 text-[var(--cf-text-muted)] mx-auto" />
                <div className="text-sm font-medium text-[var(--cf-text-primary)]">
                  {isArabic
                    ? 'لم تُسجَّل مقاييس أداء لهذا المحتوى بعد'
                    : 'No performance metrics recorded for this item yet'}
                </div>
                <p className="text-xs text-[var(--cf-text-muted)]">
                  {isArabic
                    ? 'انقر على "تسجيل لقطة أداء" لإدخال الأرقام الفعلية من المنصة، أو استوردها من ملف CSV/JSON.'
                    : 'Click "Add Performance Snapshot" to log real platform numbers or import them via CSV/JSON.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cf-text-muted)] font-mono">
                  <span>
                    {isArabic ? 'أحدث لقطة:' : 'Latest snapshot:'}{' '}
                    <strong className="text-[var(--cf-text-primary)]">
                      {latestSnap.recordedAt.slice(0, 10)}
                    </strong>
                  </span>
                  <span>
                    {isArabic ? 'المصدر:' : 'Source:'}{' '}
                    <strong className="text-[var(--cf-info-text)]">
                      {ANALYTICS_SOURCE_LABELS[latestSnap.source].label}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {availableKeys.map((key) => {
                    const meta = ANALYTICS_METRIC_META[key];
                    const curVal = latestSnap.metrics[key]!;
                    const prevVal = previousSnap?.metrics[key];
                    const delta =
                      prevVal !== undefined ? Number((curVal - prevVal).toFixed(1)) : null;
                    return (
                      <div key={key} className={`${STUDIO_TOKENS.surfaceInset} p-3 space-y-1`}>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">{meta.label}</div>
                        <div className="text-lg font-bold font-mono tabular-nums text-[var(--cf-text-primary)]">
                          {formatAnalyticsNumber(curVal, meta.unit)}
                        </div>
                        {delta !== null && (
                          <div
                            className={`text-[11px] font-mono tabular-nums ${
                              delta >= 0
                                ? 'text-[var(--cf-success-text)]'
                                : 'text-[var(--cf-danger-text)]'
                            }`}
                          >
                            {delta >= 0 ? '+' : ''}
                            {formatAnalyticsNumber(delta, meta.unit)}{' '}
                            {isArabic ? 'عن اللقطة السابقة' : 'vs prev'}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {(() => {
                    const er = computeEngagementRate(latestSnap.metrics);
                    if (!er) return null;
                    return (
                      <div className={`${STUDIO_TOKENS.surfaceInset} p-3 space-y-1`}>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          {isArabic ? 'معدل التفاعل' : 'Engagement Rate'}
                        </div>
                        <div className="text-lg font-bold font-mono tabular-nums text-[var(--cf-info-text)]">
                          {formatAnalyticsNumber(er.ratePct, 'percent')}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--cf-text-muted)]">
                          {isArabic ? `المقام: ${er.denominator}` : `Basis: ${er.denominator}`}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Historical Snapshot Timeline Table */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
                    <History className="w-3.5 h-3.5 text-[var(--cf-info-text)]" />
                    <span>
                      {isArabic
                        ? `سجل اللقطات التاريخية (${sortedHistory.length})`
                        : `Historical Measurement Timeline (${sortedHistory.length})`}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] font-mono text-[11px]">
                          <th className="py-2 pe-2 text-start font-medium">
                            {isArabic ? 'التاريخ' : 'Date'}
                          </th>
                          <th className="py-2 px-2 text-start font-medium">
                            {isArabic ? 'المصدر' : 'Source'}
                          </th>
                          <th className="py-2 px-2 text-end font-medium">
                            {isArabic ? 'المشاهدات' : 'Views'}
                          </th>
                          <th className="py-2 px-2 text-end font-medium">
                            {isArabic ? 'الوصول' : 'Reach'}
                          </th>
                          <th className="py-2 px-2 text-end font-medium">
                            {isArabic ? 'التفاعل' : 'Engagement'}
                          </th>
                          <th className="py-2 ps-2 text-end font-medium">
                            {isArabic ? 'حذف' : 'Action'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--cf-border-subtle)] font-mono tabular-nums">
                        {[...sortedHistory].reverse().map((snap) => {
                          const eng = computeSnapshotEngagement(snap.metrics);
                          return (
                            <tr key={snap.id} className="hover:bg-[var(--cf-bg-inset)]">
                              <td className="py-2 pe-2 text-[var(--cf-text-primary)]">
                                {snap.recordedAt.slice(0, 10)}
                                {snap.notes && (
                                  <div className="font-sans text-[11px] text-[var(--cf-text-muted)] truncate max-w-[180px]">
                                    {snap.notes}
                                  </div>
                                )}
                              </td>
                              <td className="py-2 px-2 text-[var(--cf-info-text)]">
                                {ANALYTICS_SOURCE_LABELS[snap.source].shortLabel}
                              </td>
                              <td className="py-2 px-2 text-end text-[var(--cf-text-primary)]">
                                {snap.metrics.views !== undefined
                                  ? formatAnalyticsNumber(snap.metrics.views)
                                  : '—'}
                              </td>
                              <td className="py-2 px-2 text-end text-[var(--cf-text-secondary)]">
                                {snap.metrics.reach !== undefined
                                  ? formatAnalyticsNumber(snap.metrics.reach)
                                  : '—'}
                              </td>
                              <td className="py-2 px-2 text-end text-[var(--cf-text-secondary)]">
                                {eng !== null ? formatAnalyticsNumber(eng) : '—'}
                              </td>
                              <td className="py-2 ps-2 text-end">
                                <button
                                  type="button"
                                  onClick={() => onDeleteSnapshot(snap.id)}
                                  title={isArabic ? 'حذف اللقطة' : 'Delete snapshot'}
                                  className="p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
