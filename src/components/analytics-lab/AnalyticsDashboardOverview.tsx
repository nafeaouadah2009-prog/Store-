import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Info,
  Plus,
  TrendingUp,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type { AnalyticsDataSource, ContentAnalyticsSnapshot } from '../../types/creatorflow';
import {
  ANALYTICS_SOURCE_LABELS,
  formatAnalyticsNumber,
  type AnalyticsDashboardSummary,
  type MetricAggregateCard,
  type TrackableContentRecord,
} from '../../utils/analyticsLabUtils';

interface AnalyticsDashboardOverviewProps {
  summary: AnalyticsDashboardSummary;
  filteredCatalog: TrackableContentRecord[];
  snapshotsInRange: ContentAnalyticsSnapshot[];
  isArabic: boolean;
  onOpenImport: () => void;
  onOpenContentInspector: (contentId: string) => void;
  onOpenPlatforms: () => void;
}

type TrendMetricChoice = 'views' | 'reach' | 'impressions' | 'engagement';

function formatSourcesText(sources: AnalyticsDataSource[], isArabic: boolean): string {
  if (sources.length === 0) {
    return isArabic ? 'لا يوجد مصدر بيانات مسجل' : 'No recorded data source';
  }
  return sources.map((s) => ANALYTICS_SOURCE_LABELS[s].shortLabel).join(' + ');
}

function formatShortDateTime(iso: string | null, isArabic: boolean): string {
  if (!iso) return isArabic ? 'لم يُحدّث بعد' : 'Not updated yet';
  return iso.slice(0, 10);
}

export const AnalyticsDashboardOverview: React.FC<AnalyticsDashboardOverviewProps> = ({
  summary,
  filteredCatalog,
  snapshotsInRange,
  isArabic,
  onOpenImport,
  onOpenContentInspector,
  onOpenPlatforms,
}) => {
  const [trendMetric, setTrendMetric] = useState<TrendMetricChoice>('views');

  const kpiCards: Array<{
    id: string;
    label: string;
    valueText: string;
    subNote: string;
    sourceText: string;
    periodText: string;
    updatedText: string;
    deltaPct: number | null;
    isMissing: boolean;
  }> = useMemo(() => {
    const buildMetricCard = (
      id: string,
      label: string,
      card: MetricAggregateCard
    ) => {
      const hasData = card.value !== null;
      return {
        id,
        label,
        valueText: hasData
          ? formatAnalyticsNumber(card.value)
          : isArabic
          ? 'لا توجد بيانات'
          : 'No data',
        subNote: hasData
          ? isArabic
            ? `${card.availableCount} عنصر ببيانات · ${card.missingCount} بدون بيانات`
            : `${card.availableCount} with data · ${card.missingCount} missing`
          : isArabic
          ? 'غير متوفر لهذه الفترة (لا يُستبدل بـ 0)'
          : 'Unavailable for this period (not substituted with 0)',
        sourceText: formatSourcesText(card.sources, isArabic),
        periodText: card.periodLabel,
        updatedText: formatShortDateTime(card.lastUpdatedAt, isArabic),
        deltaPct: card.deltaPct,
        isMissing: !hasData,
      };
    };

    const er = summary.engagementRate;
    const growth = summary.audienceGrowth;

    return [
      {
        id: 'tracked',
        label: isArabic ? 'المحتوى المتابع' : 'Tracked Content',
        valueText: String(summary.trackedContentCount),
        subNote: isArabic
          ? `${summary.snapshotCountInRange} لقطة أداء ضمن الفترة`
          : `${summary.snapshotCountInRange} performance snapshots in range`,
        sourceText: isArabic ? 'مساحة عمل CreatorFlow' : 'CreatorFlow Workspace',
        periodText: summary.range.label,
        updatedText: formatShortDateTime(summary.lastUpdatedAt, isArabic),
        deltaPct: null,
        isMissing: false,
      },
      {
        id: 'published',
        label: isArabic ? 'المنشورات المؤكدة' : 'Confirmed Published',
        valueText: String(summary.confirmedPublishedCount),
        subNote: isArabic
          ? 'سجلات نشر مؤكدة فقط (يستثني المسودات والمخطط)'
          : 'Confirmed published records only (excludes planned/drafts)',
        sourceText: isArabic ? 'سجل النشر المؤكد' : 'Publish History (Confirmed)',
        periodText: summary.range.label,
        updatedText: formatShortDateTime(summary.lastUpdatedAt, isArabic),
        deltaPct: null,
        isMissing: false,
      },
      buildMetricCard('views', isArabic ? 'إجمالي المشاهدات' : 'Total Views', summary.views),
      buildMetricCard('reach', isArabic ? 'إجمالي الوصول' : 'Total Reach', summary.reach),
      buildMetricCard(
        'impressions',
        isArabic ? 'مرات الظهور' : 'Total Impressions',
        summary.impressions
      ),
      buildMetricCard(
        'engagement',
        isArabic ? 'إجمالي التفاعل' : 'Total Engagement',
        summary.engagement
      ),
      {
        id: 'engagement-rate',
        label: isArabic ? 'معدل التفاعل' : 'Engagement Rate',
        valueText:
          er.value !== null
            ? formatAnalyticsNumber(er.value, 'percent')
            : isArabic
            ? 'لا توجد بيانات كافية'
            : 'Insufficient data',
        subNote:
          er.value !== null
            ? isArabic
              ? `محسوب على ${er.validContentCount} عنصر (${er.denominatorUsed})`
              : `Computed across ${er.validContentCount} item(s) via ${er.denominatorUsed}`
            : isArabic
            ? 'يتطلب بيانات تفاعل ومقام صالح (وصول/مشاهدات/ظهور)'
            : 'Requires both engagement and valid reach/views/impressions',
        sourceText: formatSourcesText(er.sources, isArabic),
        periodText: er.periodLabel,
        updatedText: formatShortDateTime(er.lastUpdatedAt, isArabic),
        deltaPct: null,
        isMissing: er.value === null,
      },
      {
        id: 'audience-growth',
        label: isArabic ? 'نمو الجمهور (المتابعون)' : 'Audience Growth (Followers)',
        valueText:
          growth.followerDelta !== null
            ? `${growth.followerDelta >= 0 ? '+' : ''}${formatAnalyticsNumber(growth.followerDelta)}`
            : growth.latestFollowers !== null
            ? formatAnalyticsNumber(growth.latestFollowers)
            : isArabic
            ? 'لا توجد لقطات متابعين'
            : 'No follower snapshots',
        subNote:
          growth.followerDelta !== null
            ? isArabic
              ? `من ${formatAnalyticsNumber(growth.earliestFollowers)} إلى ${formatAnalyticsNumber(growth.latestFollowers)} (${growth.snapshotCount} لقطات)`
              : `${formatAnalyticsNumber(growth.earliestFollowers)} → ${formatAnalyticsNumber(growth.latestFollowers)} (${growth.snapshotCount} snapshots)`
            : growth.latestFollowers !== null
            ? isArabic
              ? 'أضف لقطة تاريخية ثانية لحساب صافي التغيير'
              : 'Log a second historical follower snapshot to calculate net growth'
            : isArabic
            ? 'يُقاس فقط من سجل المتابعين التاريخي (لا يُستنتج من التفاعل)'
            : 'Measured strictly from follower history (never inferred from engagement)',
        sourceText: formatSourcesText(growth.sources, isArabic),
        periodText: growth.periodLabel,
        updatedText: formatShortDateTime(growth.lastUpdatedAt, isArabic),
        deltaPct: null,
        isMissing: growth.latestFollowers === null,
      },
    ];
  }, [summary, isArabic]);

  // Build SVG polyline data for the selected trend metric
  const trendSeries = useMemo(() => {
    const validPoints = summary.trends
      .map((pt, idx) => ({
        idx,
        date: pt.date,
        value: pt[trendMetric],
        publishedCount: pt.publishedCount,
      }))
      .filter((pt) => pt.value !== null) as Array<{
      idx: number;
      date: string;
      value: number;
      publishedCount: number;
    }>;

    const maxVal = validPoints.reduce((acc, p) => Math.max(acc, p.value), 0);
    return { validPoints, maxVal };
  }, [summary.trends, trendMetric]);

  const publishingBars = useMemo(() => {
    const activeDays = summary.trends.filter(
      (pt) => pt.publishedCount > 0 || pt.snapshotCount > 0
    );
    const slice = activeDays.length > 0 ? activeDays.slice(-14) : summary.trends.slice(-10);
    const maxPublished = slice.reduce(
      (m, d) => Math.max(m, d.publishedCount, d.snapshotCount),
      1
    );
    return { slice, maxPublished };
  }, [summary.trends]);

  return (
    <div className="space-y-6">
      {/* Honest Data Source & Integrity Banner */}
      <div
        className={`${STUDIO_TOKENS.surfaceSubtle} p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3`}
      >
        <div className="flex items-start gap-3">
          <Database className="w-4 h-4 text-[var(--cf-info-text)] shrink-0 mt-0.5" />
          <div className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
            <span className="font-semibold text-[var(--cf-text-primary)]">
              {isArabic ? 'مصادر البيانات الحالية:' : 'Active Data Sources:'}
            </span>{' '}
            <span className="font-mono text-[var(--cf-info-text)]">
              {formatSourcesText(summary.sourcesUsed, isArabic)}
            </span>
            <span className="mx-2 text-[var(--cf-text-muted)]">·</span>
            <span className="text-[var(--cf-text-muted)]">
              {isArabic
                ? 'لا توجد حسابات منصات مرتبطة بـ API رسمي حالياً. جميع المقاييس هنا مصدرها إدخالاتك اليدوية أو ملفات CSV/JSON المُتحقق منها.'
                : 'No official social platform APIs are currently connected. All metrics come strictly from your manual snapshots and validated CSV/JSON imports.'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={onOpenImport} className={STUDIO_TOKENS.btnPrimary}>
            <Plus className="w-3.5 h-3.5" />
            {isArabic ? 'إدخال / استيراد بيانات' : 'Log or Import Data'}
          </button>
          <button
            type="button"
            onClick={onOpenPlatforms}
            className={STUDIO_TOKENS.btnSecondary}
          >
            {isArabic ? 'حالة المنصات' : 'Platform Status'}
          </button>
        </div>
      </div>

      {/* Primary KPI Grid — Every Metric Shows Source, Period, Updated Date & Honest Missing State */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.id}
            className={`${STUDIO_TOKENS.surfacePrimary} p-4 flex flex-col justify-between gap-3`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-[var(--cf-text-muted)]">{card.label}</span>
              {card.deltaPct !== null && (
                <span
                  className={`inline-flex items-center gap-0.5 text-[11px] font-mono tabular-nums ${
                    card.deltaPct >= 0
                      ? 'text-[var(--cf-success-text)]'
                      : 'text-[var(--cf-danger-text)]'
                  }`}
                >
                  {card.deltaPct >= 0 ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {card.deltaPct >= 0 ? '+' : ''}
                  {card.deltaPct}%
                </span>
              )}
            </div>

            <div>
              <div
                className={
                  card.isMissing
                    ? 'text-lg font-medium text-[var(--cf-text-muted)]'
                    : `${STUDIO_TOKENS.kpiValue} text-[var(--cf-text-primary)]`
                }
              >
                {card.valueText}
              </div>
              <p className="mt-1 text-[11px] text-[var(--cf-text-muted)] leading-snug">
                {card.subNote}
              </p>
            </div>

            <div className="pt-2.5 border-t border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono">
              <span className="text-[var(--cf-info-text)]">{card.sourceText}</span>
              <span>·</span>
              <span>{card.periodText}</span>
              <span>·</span>
              <span>{card.updatedText}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row: Performance Trend + Publishing Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Performance Trends */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-7 p-5 flex flex-col gap-4`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--cf-border-subtle)]">
            <div>
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'اتجاهات الأداء المسجلة' : 'Recorded Performance Trends'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? `الفترة: ${summary.range.startDate} إلى ${summary.range.endDate}`
                  : `Period: ${summary.range.startDate} to ${summary.range.endDate}`}
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'views', label: isArabic ? 'المشاهدات' : 'Views' },
                  { id: 'reach', label: isArabic ? 'الوصول' : 'Reach' },
                  { id: 'impressions', label: isArabic ? 'الظهور' : 'Impressions' },
                  { id: 'engagement', label: isArabic ? 'التفاعل' : 'Engagement' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTrendMetric(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    trendMetric === opt.id
                      ? 'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border border-[var(--cf-info-border)]'
                      : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-inset)] border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {trendSeries.validPoints.length === 0 ? (
            <div className={`${STUDIO_TOKENS.surfaceInset} p-8 text-center space-y-3`}>
              <TrendingUp className="w-8 h-8 text-[var(--cf-text-muted)] mx-auto" />
              <div className="text-sm font-medium text-[var(--cf-text-primary)]">
                {isArabic
                  ? 'لا توجد نقاط بيانات لهذا المقياس ضمن الفترة المحددة'
                  : 'No recorded data points for this metric in the selected range'}
              </div>
              <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
                {isArabic
                  ? 'سجّل لقطات أداء يدوية أو استورد ملف CSV/JSON لرؤية الاتجاهات الحقيقية دون أي أرقام افتراضية.'
                  : 'Log manual performance snapshots or import a validated CSV/JSON dataset to plot real historical trends.'}
              </p>
              <button
                type="button"
                onClick={onOpenImport}
                className={STUDIO_TOKENS.btnSecondary}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {isArabic ? 'استيراد أو تسجيل لقطة' : 'Import or Log Snapshot'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 600 200"
                  className="w-full h-48 min-w-[360px]"
                  role="img"
                  aria-label={`Recorded ${trendMetric} trend chart with ${trendSeries.validPoints.length} data points and peak ${formatAnalyticsNumber(trendSeries.maxVal)}`}
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = 175 - ratio * 150;
                    const labelVal = Math.round(trendSeries.maxVal * ratio);
                    return (
                      <g key={ratio}>
                        <line
                          x1="52"
                          y1={y}
                          x2="584"
                          y2={y}
                          stroke="var(--cf-border-default)"
                          strokeOpacity="0.65"
                          strokeDasharray="3 3"
                        />
                        <text
                          x="46"
                          y={y + 4}
                          textAnchor="end"
                          fill="var(--cf-text-muted)"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {formatAnalyticsNumber(labelVal)}
                        </text>
                      </g>
                    );
                  })}

                  {trendSeries.validPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="var(--cf-info-text)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={trendSeries.validPoints
                        .map((pt, i) => {
                          const x =
                            60 +
                            (i / Math.max(1, trendSeries.validPoints.length - 1)) * 516;
                          const y =
                            175 -
                            (pt.value / Math.max(1, trendSeries.maxVal)) * 150;
                          return `${x.toFixed(1)},${y.toFixed(1)}`;
                        })
                        .join(' ')}
                    />
                  )}

                  {trendSeries.validPoints.map((pt, i) => {
                    const x =
                      trendSeries.validPoints.length === 1
                        ? 318
                        : 60 +
                          (i / Math.max(1, trendSeries.validPoints.length - 1)) * 516;
                    const y =
                      175 -
                      (pt.value / Math.max(1, trendSeries.maxVal)) * 150;
                    return (
                      <g key={`${pt.date}-${i}`}>
                        <circle
                          cx={x}
                          cy={y}
                          r="4"
                          fill="var(--cf-bg-surface)"
                          stroke="var(--cf-info-text)"
                          strokeWidth="2.2"
                        >
                          <title>
                            {pt.date}: {formatAnalyticsNumber(pt.value)}
                          </title>
                        </circle>
                        {(i === 0 ||
                          i === trendSeries.validPoints.length - 1 ||
                          i === Math.floor(trendSeries.validPoints.length / 2)) && (
                          <text
                            x={x}
                            y="194"
                            textAnchor="middle"
                            fill="var(--cf-text-muted)"
                            fontSize="10"
                            fontFamily="monospace"
                          >
                            {pt.date.slice(5)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="text-[11px] text-[var(--cf-text-muted)] flex items-center justify-between font-mono">
                <span>
                  {isArabic
                    ? `${trendSeries.validPoints.length} تاريخ ببيانات فعلية`
                    : `${trendSeries.validPoints.length} date(s) with recorded values`}
                </span>
                <span>
                  {isArabic ? 'الذروة:' : 'Peak:'}{' '}
                  <strong className="text-[var(--cf-text-primary)]">
                    {formatAnalyticsNumber(trendSeries.maxVal)}
                  </strong>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Publishing Activity */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-5 p-5 flex flex-col gap-4`}>
          <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {isArabic ? 'نشاط النشر ولقطات الأداء' : 'Publishing & Snapshot Activity'}
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              {isArabic
                ? 'الأرجواني: منشورات مؤكدة · السماوي: لقطات أداء مسجلة'
                : 'Violet: confirmed published posts · Cyan: logged performance snapshots'}
            </p>
          </div>

          {summary.confirmedPublishedCount === 0 && snapshotsInRange.length === 0 ? (
            <div
              className={`${STUDIO_TOKENS.surfaceInset} p-8 text-center space-y-2.5 flex-1 flex flex-col justify-center`}
            >
              <BarChart3 className="w-7 h-7 text-[var(--cf-text-muted)] mx-auto" />
              <div className="text-sm font-medium text-[var(--cf-text-primary)]">
                {isArabic
                  ? 'لا يوجد نشاط نشر مؤكد أو لقطات مسجلة في هذه الفترة'
                  : 'No confirmed publications or snapshots in this range'}
              </div>
              <p className="text-xs text-[var(--cf-text-muted)]">
                {isArabic
                  ? 'عندما تؤكد نشر محتوى في مركز النشر أو تسجل لقطة أداء هنا، سيظهر النشاط الفعلي فوراً.'
                  : 'Mark content as published in Publish Center or record a snapshot to populate real activity.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 items-end h-40 pt-4">
                {publishingBars.slice.slice(-10).map((day) => {
                  const pubH = Math.max(
                    day.publishedCount > 0 ? 14 : 2,
                    Math.round((day.publishedCount / publishingBars.maxPublished) * 115)
                  );
                  const snapH = Math.max(
                    day.snapshotCount > 0 ? 14 : 2,
                    Math.round((day.snapshotCount / publishingBars.maxPublished) * 115)
                  );
                  return (
                    <div
                      key={day.date}
                      className="flex flex-col items-center gap-1"
                      title={`${day.date}: ${day.publishedCount} confirmed published, ${day.snapshotCount} snapshots`}
                    >
                      <div className="flex items-end gap-0.5 h-32">
                        <div
                          className="w-2 rounded-t bg-violet-500"
                          style={{ height: `${pubH}px` }}
                        />
                        <div
                          className="w-2 rounded-t bg-cyan-500"
                          style={{ height: `${snapH}px` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[var(--cf-text-muted)]">
                        {day.date.slice(8)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-[var(--cf-border-subtle)] flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--cf-primary-text)]">
                  {summary.confirmedPublishedCount}{' '}
                  {isArabic ? 'منشور مؤكد' : 'confirmed published'}
                </span>
                <span className="text-[var(--cf-info-text)]">
                  {snapshotsInRange.length} {isArabic ? 'لقطة مسجلة' : 'logged snapshots'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Performance Changes & Content Snapshot Coverage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-7 p-5 space-y-4`}>
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--cf-border-subtle)]">
            <div>
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'أحدث تغيرات الأداء' : 'Recent Performance Changes'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'مقارنة بين أحدث لقطتين تاريخيتين لنفس المحتوى'
                  : 'Delta between the two most recent historical snapshots of the same content item'}
              </p>
            </div>
          </div>

          {summary.recentChanges.length === 0 ? (
            <div
              className={`${STUDIO_TOKENS.surfaceInset} p-6 text-xs text-[var(--cf-text-muted)] flex items-start gap-2.5`}
            >
              <Info className="w-4 h-4 text-[var(--cf-text-muted)] shrink-0 mt-0.5" />
              <span>
                {isArabic
                  ? 'لا توجد تغيرات متتالية بعد. عند إضافة لقطة أداء جديدة لنفس المحتوى في تاريخ لاحق، ستُعرض الفروقات هنا مع الحفاظ على السجل السابق.'
                  : 'No sequential changes yet. Adding a second historical snapshot for any content item automatically computes real period-over-period deltas here.'}
              </span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="border-b border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] font-mono text-[11px]">
                    <th className="py-2 pe-3 text-start font-medium">
                      {isArabic ? 'المحتوى' : 'Content'}
                    </th>
                    <th className="py-2 px-2 text-start font-medium">
                      {isArabic ? 'المقياس' : 'Metric'}
                    </th>
                    <th className="py-2 px-2 text-end font-medium">
                      {isArabic ? 'السابق' : 'Previous'}
                    </th>
                    <th className="py-2 px-2 text-end font-medium">
                      {isArabic ? 'الحالي' : 'Current'}
                    </th>
                    <th className="py-2 ps-2 text-end font-medium">
                      {isArabic ? 'التغيير' : 'Delta'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cf-border-subtle)]">
                  {summary.recentChanges.slice(0, 8).map((chg, idx) => (
                    <tr
                      key={`${chg.contentId}-${chg.metricLabel}-${idx}`}
                      className="hover:bg-[var(--cf-bg-inset)] cursor-pointer transition-colors"
                      onClick={() => onOpenContentInspector(chg.contentId)}
                    >
                      <td className="py-2.5 pe-3">
                        <div className="font-medium text-[var(--cf-text-primary)] truncate max-w-[220px]">
                          {chg.contentTitle}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)] font-mono">
                          {chg.platform} · {chg.previousDate.slice(0, 10)} →{' '}
                          {chg.currentDate.slice(0, 10)}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-[var(--cf-text-secondary)]">
                        {chg.metricLabel}
                      </td>
                      <td className="py-2.5 px-2 text-end font-mono tabular-nums text-[var(--cf-text-muted)]">
                        {formatAnalyticsNumber(chg.previousValue)}
                      </td>
                      <td className="py-2.5 px-2 text-end font-mono tabular-nums text-[var(--cf-text-primary)]">
                        {formatAnalyticsNumber(chg.currentValue)}
                      </td>
                      <td
                        className={`py-2.5 ps-2 text-end font-mono tabular-nums ${
                          chg.delta >= 0
                            ? 'text-[var(--cf-success-text)]'
                            : 'text-[var(--cf-danger-text)]'
                        }`}
                      >
                        {chg.delta >= 0 ? '+' : ''}
                        {formatAnalyticsNumber(chg.delta)}
                        {chg.deltaPct !== null
                          ? ` (${chg.deltaPct >= 0 ? '+' : ''}${chg.deltaPct}%)`
                          : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Workspace Coverage Summary */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-5 p-5 space-y-4`}>
          <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {isArabic ? 'حالة تغطية البيانات' : 'Data Coverage & Integrity'}
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              {isArabic
                ? 'تمييز واضح بين المحتوى الذي يملك قياسات والمحتوى بانتظار تسجيل البيانات'
                : 'Clear distinction between measured content and items awaiting real analytics'}
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className={`${STUDIO_TOKENS.surfaceInset} p-3 flex items-center justify-between`}>
              <span className="text-[var(--cf-text-secondary)]">
                {isArabic ? 'عناصر المحتوى المطابقة للفلاتر' : 'Filtered content items'}
              </span>
              <span className="font-mono tabular-nums text-[var(--cf-text-primary)] font-semibold">
                {filteredCatalog.length}
              </span>
            </div>
            <div className={`${STUDIO_TOKENS.surfaceInset} p-3 flex items-center justify-between`}>
              <span className="text-[var(--cf-text-secondary)]">
                {isArabic
                  ? 'عناصر تملك لقطة أداء واحدة على الأقل'
                  : 'Items with ≥1 recorded snapshot'}
              </span>
              <span className="font-mono tabular-nums text-[var(--cf-info-text)] font-semibold">
                {filteredCatalog.filter((c) => c.snapshotCount > 0).length}
              </span>
            </div>
            <div className={`${STUDIO_TOKENS.surfaceInset} p-3 flex items-center justify-between`}>
              <span className="text-[var(--cf-text-secondary)]">
                {isArabic
                  ? 'عناصر منشورة مؤكدة بدون مقاييس بعد'
                  : 'Confirmed published awaiting metrics'}
              </span>
              <span className="font-mono tabular-nums text-[var(--cf-warning-text)] font-semibold">
                {
                  filteredCatalog.filter((c) => c.isConfirmedPublished && c.snapshotCount === 0)
                    .length
                }
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--cf-border-subtle)] flex items-start gap-2 text-[11px] text-[var(--cf-text-muted)]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--cf-success-text)] shrink-0 mt-0.5" />
            <span>
              {isArabic
                ? 'المنشورات المجدولة في المخطط أو المحضرة للنشر اليدوي لا تُحتسب كمنشورات مؤكدة حتى يتم تأكيد نشرها وتاريخها.'
                : 'Scheduled planner items and manual publish handoffs are never counted as confirmed published posts until explicitly confirmed with a publish date.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
