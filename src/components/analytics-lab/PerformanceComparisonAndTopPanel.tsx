import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  GitCompare,
  Layers,
  Users,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  AccountGrowthSnapshot,
  ContentAnalyticsSnapshot,
  PageId,
  PlannerItem,
  VideoProductionProject,
} from '../../types/creatorflow';
import {
  ANALYTICS_METRIC_META,
  ANALYTICS_SOURCE_LABELS,
  RANKING_METRIC_LABELS,
  compareSelectedContent,
  computeSnapshotEngagement,
  formatAnalyticsNumber,
  rankTopPerformingContent,
  type RankingMetricOption,
  type TrackableContentRecord,
} from '../../utils/analyticsLabUtils';

interface PerformanceComparisonAndTopPanelProps {
  filteredCatalog: TrackableContentRecord[];
  snapshotsInRange: ContentAnalyticsSnapshot[];
  growthSnapshots: AccountGrowthSnapshot[];
  videoProjects: VideoProductionProject[];
  plannerItems: PlannerItem[];
  onOpenContentInspector: (contentId: string) => void;
  onNavigateModule: (page: PageId, projectId?: string | null) => void;
  isArabic: boolean;
}

const RANKING_OPTIONS = Object.keys(RANKING_METRIC_LABELS) as RankingMetricOption[];

export const PerformanceComparisonAndTopPanel: React.FC<
  PerformanceComparisonAndTopPanelProps
> = ({
  filteredCatalog,
  snapshotsInRange,
  growthSnapshots,
  videoProjects,
  plannerItems,
  onOpenContentInspector,
  onNavigateModule,
  isArabic,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    filteredCatalog
      .filter((c) => c.latestSnapshot)
      .slice(0, 3)
      .map((c) => c.contentId)
  );
  const [rankingMetric, setRankingMetric] = useState<RankingMetricOption>('views');

  const toggleSelect = (contentId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(contentId)) return prev.filter((id) => id !== contentId);
      if (prev.length >= 4) return [...prev.slice(1), contentId];
      return [...prev, contentId];
    });
  };

  const selectedRecords = useMemo(
    () => filteredCatalog.filter((c) => selectedIds.includes(c.contentId)),
    [filteredCatalog, selectedIds]
  );

  const comparison = useMemo(
    () => compareSelectedContent(selectedRecords),
    [selectedRecords]
  );

  const { ranked, excludedMissingCount } = useMemo(
    () =>
      rankTopPerformingContent({
        catalog: filteredCatalog,
        snapshotsInRange,
        metric: rankingMetric,
      }),
    [filteredCatalog, snapshotsInRange, rankingMetric]
  );

  // Platform & Format breakdown
  const formatBreakdown = useMemo(() => {
    const groups = new Map<
      string,
      {
        label: string;
        itemCount: number;
        withMetrics: number;
        views: number | null;
        engagement: number | null;
      }
    >();
    for (const item of filteredCatalog) {
      const key = `${item.platform} · ${item.contentFormat}`;
      const existing = groups.get(key) || {
        label: key,
        itemCount: 0,
        withMetrics: 0,
        views: null,
        engagement: null,
      };
      existing.itemCount += 1;
      if (item.latestSnapshot) {
        existing.withMetrics += 1;
        if (item.latestSnapshot.metrics.views !== undefined) {
          existing.views = (existing.views ?? 0) + item.latestSnapshot.metrics.views;
        }
        const eng = computeSnapshotEngagement(item.latestSnapshot.metrics);
        if (eng !== null) {
          existing.engagement = (existing.engagement ?? 0) + eng;
        }
      }
      groups.set(key, existing);
    }
    return Array.from(groups.values()).sort((a, b) => (b.views ?? -1) - (a.views ?? -1));
  }, [filteredCatalog]);

  // Growth Tracking (strictly separated: Account Follower Growth vs Content Production Activity)
  const growthByPlatform = useMemo(() => {
    const map = new Map<string, AccountGrowthSnapshot[]>();
    for (const g of growthSnapshots) {
      const list = map.get(g.platform) || [];
      list.push(g);
      map.set(g.platform, list);
    }
    return Array.from(map.entries()).map(([platform, snaps]) => {
      const sorted = [...snaps]
        .filter((s) => s.followers !== undefined)
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
      const earliest = sorted[0]?.followers ?? null;
      const latest = sorted[sorted.length - 1]?.followers ?? null;
      const delta =
        earliest !== null && latest !== null && sorted.length >= 2 ? latest - earliest : null;
      return {
        platform,
        snapshotCount: sorted.length,
        earliest,
        latest,
        delta,
        lastDate: sorted[sorted.length - 1]?.recordedAt || null,
      };
    });
  }, [growthSnapshots]);

  return (
    <div className="space-y-6">
      {/* 1. Top-Performing Content Ranking */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--cf-border-subtle)]">
          <div className="flex items-start gap-2.5">
            <Award className="w-4 h-4 text-[var(--cf-info-text)] shrink-0 mt-1" />
            <div>
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'ترتيب أفضل المحتوى أداءً' : 'Top-Performing Content Ranking'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'يتم الترتيب حصراً على العناصر التي تملك قيمة فعلية صالحة للمقياس المختار (تُستبعد القيم المفقودة).'
                  : 'Ranks strictly items with valid recorded data for the chosen metric—missing values are excluded, never treated as 0.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label className="text-xs text-[var(--cf-text-muted)]">
              {isArabic ? 'الترتيب حسب:' : 'Rank by:'}
            </label>
            <select
              value={rankingMetric}
              onChange={(e) => setRankingMetric(e.target.value as RankingMetricOption)}
              className={STUDIO_TOKENS.selectField}
            >
              {RANKING_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {RANKING_METRIC_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {excludedMissingCount > 0 && (
          <div className="text-[11px] font-mono text-[var(--cf-warning-text)]">
            {isArabic
              ? `تم استبعاد ${excludedMissingCount} عنصر من الترتيب لعدم توفر مقياس "${RANKING_METRIC_LABELS[rankingMetric]}" لها.`
              : `${excludedMissingCount} item(s) excluded from this ranking because "${RANKING_METRIC_LABELS[rankingMetric]}" is not recorded for them.`}
          </div>
        )}

        {ranked.length === 0 ? (
          <div
            className={`${STUDIO_TOKENS.surfaceInset} p-6 text-center text-xs text-[var(--cf-text-muted)]`}
          >
            {isArabic
              ? `لا توجد عناصر محتوى تملك قياس "${RANKING_METRIC_LABELS[rankingMetric]}" ضمن الفترة المحددة.`
              : `No content items have recorded "${RANKING_METRIC_LABELS[rankingMetric]}" in the active date range.`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] font-mono text-[11px]">
                  <th className="py-2 pe-2 text-start font-medium">#</th>
                  <th className="py-2 px-2 text-start font-medium">
                    {isArabic ? 'المحتوى' : 'Content'}
                  </th>
                  <th className="py-2 px-2 text-start font-medium">
                    {isArabic ? 'المنصة / النوع' : 'Platform · Format'}
                  </th>
                  <th className="py-2 px-2 text-start font-medium">
                    {isArabic ? 'المصدر والتاريخ' : 'Source · Date'}
                  </th>
                  <th className="py-2 ps-2 text-end font-medium">
                    {RANKING_METRIC_LABELS[rankingMetric]}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cf-border-subtle)]">
                {ranked.slice(0, 12).map((entry) => (
                  <tr
                    key={entry.contentId}
                    className="hover:bg-[var(--cf-bg-inset)] cursor-pointer transition-colors"
                    onClick={() => onOpenContentInspector(entry.contentId)}
                  >
                    <td className="py-2.5 pe-2 font-mono text-[var(--cf-info-text)] font-semibold">
                      #{entry.rank}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="font-medium text-[var(--cf-text-primary)]">{entry.title}</div>
                      {entry.projectId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateModule('projects', entry.projectId);
                          }}
                          className="text-[11px] text-[var(--cf-text-muted)] hover:text-[var(--cf-info-text)] inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                        >
                          {entry.projectTitle}
                          <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                        </button>
                      )}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[var(--cf-text-secondary)]">
                      {entry.platform} · {entry.contentFormat}
                    </td>
                    <td className="py-2.5 px-2 font-mono text-[var(--cf-text-muted)]">
                      {ANALYTICS_SOURCE_LABELS[entry.source].shortLabel} ·{' '}
                      {entry.recordedAt.slice(0, 10)}
                    </td>
                    <td className="py-2.5 ps-2 text-end font-mono tabular-nums font-bold text-[var(--cf-text-primary)]">
                      {formatAnalyticsNumber(
                        entry.value,
                        rankingMetric === 'engagementRate' || rankingMetric === 'completionRatePct'
                          ? 'percent'
                          : rankingMetric === 'watchTimeMinutes'
                          ? 'minutes'
                          : 'count'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Side-by-Side Content Performance Comparison */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-[var(--cf-primary-text)]" />
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              {isArabic ? 'مقارنة أداء المحتوى' : 'Side-by-Side Performance Comparison'}
            </h3>
          </div>
          <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
            {isArabic
              ? 'اختر من 2 إلى 4 عناصر محتوى لمقارنة المقاييس المتوفرة فعلياً مع تنبيهات توافق المقاييس.'
              : 'Select 2 to 4 content items to compare recorded metrics side-by-side with explicit metric compatibility notes.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {filteredCatalog.slice(0, 16).map((item) => {
            const active = selectedIds.includes(item.contentId);
            return (
              <button
                key={item.contentId}
                type="button"
                onClick={() => toggleSelect(item.contentId)}
                className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] font-medium'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:border-[var(--cf-border-strong)]'
                }`}
              >
                {item.title.slice(0, 32)}
                <span className="ms-1.5 font-mono text-[10px] opacity-80">({item.platform})</span>
              </button>
            );
          })}
        </div>

        {comparison.items.length >= 2 && (
          <>
            <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--cf-warning-text)]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {isArabic ? 'ملاحظات توافق المقاييس' : 'Metric Compatibility & Interpretation Notes'}
              </div>
              <ul className="space-y-1 text-[11px] text-[var(--cf-text-primary)] list-disc ps-5">
                {comparison.compatibilityNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] text-[11px]">
                    <th className="py-2 pe-3 text-start font-sans font-medium">
                      {isArabic ? 'المقياس' : 'Metric'}
                    </th>
                    {comparison.items.map((item) => (
                      <th
                        key={item.contentId}
                        className="py-2 px-2 text-end font-sans font-medium"
                      >
                        <div className="text-[var(--cf-text-primary)] truncate max-w-[160px] ms-auto">
                          {item.title}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--cf-text-muted)]">
                          {item.platform} · {item.contentFormat}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cf-border-subtle)]">
                  {[...comparison.sharedMetricKeys, ...comparison.partialMetricKeys].map((key) => {
                    const meta = ANALYTICS_METRIC_META[key];
                    return (
                      <tr key={key}>
                        <td className="py-2 pe-3 font-sans text-[var(--cf-text-secondary)]">
                          {meta.label}
                        </td>
                        {comparison.items.map((item) => {
                          const v = item.metrics[key];
                          return (
                            <td
                              key={item.contentId}
                              className={`py-2 px-2 text-end ${
                                v !== undefined
                                  ? 'text-[var(--cf-text-primary)]'
                                  : 'text-[var(--cf-text-muted)]'
                              }`}
                            >
                              {v !== undefined ? formatAnalyticsNumber(v, meta.unit) : 'No data'}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                  <tr>
                    <td className="py-2 pe-3 font-sans text-[var(--cf-text-secondary)]">
                      {isArabic ? 'إجمالي التفاعل' : 'Total Engagement'}
                    </td>
                    {comparison.items.map((item) => (
                      <td
                        key={item.contentId}
                        className={`py-2 px-2 text-end ${
                          item.engagement !== null
                            ? 'text-[var(--cf-info-text)]'
                            : 'text-[var(--cf-text-muted)]'
                        }`}
                      >
                        {item.engagement !== null
                          ? formatAnalyticsNumber(item.engagement)
                          : 'No data'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pe-3 font-sans text-[var(--cf-text-secondary)]">
                      {isArabic ? 'معدل التفاعل' : 'Engagement Rate'}
                    </td>
                    {comparison.items.map((item) => (
                      <td
                        key={item.contentId}
                        className={`py-2 px-2 text-end ${
                          item.engagementRate
                            ? 'text-[var(--cf-success-text)]'
                            : 'text-[var(--cf-text-muted)]'
                        }`}
                      >
                        {item.engagementRate
                          ? `${formatAnalyticsNumber(item.engagementRate.ratePct, 'percent')} (${item.engagementRate.denominator})`
                          : 'Insufficient data'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 3. Platform & Format Breakdown + Separated Account Growth vs Production Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-6 p-5 space-y-3`}>
          <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--cf-border-subtle)]">
            <Layers className="w-4 h-4 text-[var(--cf-info-text)]" />
            <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
              {isArabic ? 'مقارنة المنصات والأنماط' : 'Platform & Format Breakdown'}
            </h4>
          </div>
          {formatBreakdown.length === 0 ? (
            <p className="text-xs text-[var(--cf-text-muted)]">
              {isArabic ? 'لا توجد بيانات مطابقة.' : 'No matching records.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[var(--cf-border-subtle)] text-[var(--cf-text-muted)] font-mono text-[11px]">
                    <th className="py-2 pe-2 text-start font-medium">
                      {isArabic ? 'المنصة · النوع' : 'Platform · Format'}
                    </th>
                    <th className="py-2 px-2 text-end font-medium">
                      {isArabic ? 'العناصر' : 'Items'}
                    </th>
                    <th className="py-2 px-2 text-end font-medium">
                      {isArabic ? 'المشاهدات' : 'Views'}
                    </th>
                    <th className="py-2 ps-2 text-end font-medium">
                      {isArabic ? 'التفاعل' : 'Engagement'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cf-border-subtle)] font-mono tabular-nums">
                  {formatBreakdown.map((row) => (
                    <tr key={row.label}>
                      <td className="py-2 pe-2 font-sans text-[var(--cf-text-primary)]">
                        {row.label}
                      </td>
                      <td className="py-2 px-2 text-end text-[var(--cf-text-muted)]">
                        {row.withMetrics}/{row.itemCount}
                      </td>
                      <td className="py-2 px-2 text-end text-[var(--cf-text-primary)]">
                        {row.views !== null ? formatAnalyticsNumber(row.views) : 'No data'}
                      </td>
                      <td className="py-2 ps-2 text-end text-[var(--cf-info-text)]">
                        {row.engagement !== null
                          ? formatAnalyticsNumber(row.engagement)
                          : 'No data'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Growth Tracking: Account Follower Growth strictly separated from Content Production Activity */}
        <div className={`${STUDIO_TOKENS.surfacePrimary} xl:col-span-6 p-5 space-y-4`}>
          <div className="flex items-center gap-2 pb-2.5 border-b border-[var(--cf-border-subtle)]">
            <Users className="w-4 h-4 text-[var(--cf-success-text)]" />
            <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
              {isArabic
                ? 'تتبع النمو: نمو الحساب مقابل نشاط الإنتاج'
                : 'Growth Tracking: Account Followers vs Production Activity'}
            </h4>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase text-[var(--cf-text-muted)]">
              {isArabic
                ? '1) نمو المتابعين (من لقطات الحساب التاريخية فقط)'
                : '1) Account Follower Growth (Historical Account Snapshots Only)'}
            </div>
            {growthByPlatform.length === 0 ? (
              <div className={`${STUDIO_TOKENS.surfaceInset} p-3 text-xs text-[var(--cf-text-muted)]`}>
                {isArabic
                  ? 'لا توجد لقطات متابعين مسجلة. سجّل لقطات متابعين من تبويب "المنصات" أو استورد ملف CSV للمتابعين.'
                  : 'No follower snapshots recorded yet. Log follower history in Platform Analytics or import a Follower Growth CSV.'}
              </div>
            ) : (
              <div className="space-y-2">
                {growthByPlatform.map((g) => (
                  <div
                    key={g.platform}
                    className={`${STUDIO_TOKENS.surfaceInset} p-3 flex items-center justify-between text-xs font-mono tabular-nums`}
                  >
                    <div>
                      <span className="font-sans font-medium text-[var(--cf-text-primary)]">
                        {g.platform}
                      </span>
                      <span className="text-[var(--cf-text-muted)] ms-2">
                        ({g.snapshotCount} {isArabic ? 'لقطات' : 'snaps'})
                      </span>
                    </div>
                    <div className="text-end">
                      <span className="text-[var(--cf-text-primary)] font-semibold">
                        {g.latest !== null ? formatAnalyticsNumber(g.latest) : 'No data'}
                      </span>
                      {g.delta !== null && (
                        <span
                          className={`ms-2 ${
                            g.delta >= 0
                              ? 'text-[var(--cf-success-text)]'
                              : 'text-[var(--cf-danger-text)]'
                          }`}
                        >
                          ({g.delta >= 0 ? '+' : ''}
                          {formatAnalyticsNumber(g.delta)})
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--cf-border-subtle)]">
            <div className="text-[11px] font-mono uppercase text-[var(--cf-text-muted)]">
              {isArabic
                ? '2) نشاط إنتاج المحتوى (منفصل عن نمو المتابعين)'
                : '2) Content Production Activity (Separate from Follower Growth)'}
            </div>
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
                <div className="text-[11px] text-[var(--cf-text-muted)]">
                  {isArabic ? 'مشاريع الفيديو' : 'Video Projects'}
                </div>
                <div className="mt-1 font-mono text-base font-bold text-[var(--cf-text-primary)]">
                  {videoProjects.length}
                </div>
              </div>
              <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
                <div className="text-[11px] text-[var(--cf-text-muted)]">
                  {isArabic ? 'عناصر المخطط' : 'Planner Items'}
                </div>
                <div className="mt-1 font-mono text-base font-bold text-[var(--cf-text-primary)]">
                  {plannerItems.length}
                </div>
              </div>
              <div className={`${STUDIO_TOKENS.surfaceInset} p-3`}>
                <div className="text-[11px] text-[var(--cf-text-muted)]">
                  {isArabic ? 'منشورات مؤكدة' : 'Published'}
                </div>
                <div className="mt-1 font-mono text-base font-bold text-[var(--cf-success-text)]">
                  {filteredCatalog.filter((c) => c.isConfirmedPublished).length}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
