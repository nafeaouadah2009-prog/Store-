import React, { useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  FlaskConical,
  Info,
  Lightbulb,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  AccountGrowthSnapshot,
  AnalyticsAiReportRecord,
  AnalyticsExperiment,
  AnalyticsExperimentVariable,
  ContentAnalyticsSnapshot,
  ContentLanguage,
  PageId,
  Project,
} from '../../types/creatorflow';
import type { AnalyticsAiFocusArea } from '../../types/ai';
import { analyzePerformanceWithAi } from '../../services/aiClientService';
import {
  ANALYTICS_EXPERIMENT_VARIABLES,
  ANALYTICS_SOURCE_LABELS,
  computeEngagementRate,
  computeSnapshotEngagement,
  type AnalyticsDashboardSummary,
  type EvaluatedGoalProgress,
} from '../../utils/analyticsLabUtils';

interface AiPerformanceAnalystPanelProps {
  summary: AnalyticsDashboardSummary;
  snapshotsInRange: ContentAnalyticsSnapshot[];
  growthSnapshots: AccountGrowthSnapshot[];
  evaluatedGoals: EvaluatedGoalProgress[];
  projects: Project[];
  savedAiReports: AnalyticsAiReportRecord[];
  onSaveAiReport: (report: AnalyticsAiReportRecord) => void;
  onDeleteAiReport: (reportId: string) => void;
  onCreateExperimentFromAi: (exp: AnalyticsExperiment) => void;
  onNavigateModule: (page: PageId, projectId?: string | null) => void;
  language: ContentLanguage;
  isArabic: boolean;
}

const FOCUS_OPTIONS: Array<{ id: AnalyticsAiFocusArea; en: string; ar: string }> = [
  { id: 'comprehensive', en: 'Comprehensive Performance Review', ar: 'مراجعة أداء شاملة' },
  { id: 'format-comparison', en: 'Format & Platform Comparison', ar: 'مقارنة الأنماط والمنصات' },
  { id: 'top-performers', en: 'Top Performers Patterns', ar: 'أنماط أفضل المحتوى' },
  { id: 'growth-trends', en: 'Growth & Publishing Consistency', ar: 'النمو وانتظام النشر' },
  { id: 'experiments', en: 'Experiment Hypotheses & Tests', ar: 'فرضيات وتجارب مقترحة' },
  { id: 'content-improvements', en: 'Content Quality Improvements', ar: 'تحسينات المحتوى' },
];

function inferExperimentVariable(raw: string): AnalyticsExperimentVariable {
  const lower = raw.toLowerCase();
  for (const v of ANALYTICS_EXPERIMENT_VARIABLES) {
    if (lower.includes(v.toLowerCase().split(' ')[0])) return v;
  }
  return 'Other';
}

function mapImprovementAreaToPage(area: string): PageId {
  const lower = area.toLowerCase();
  if (lower.includes('script') || lower.includes('hook')) return 'script-studio';
  if (lower.includes('video') || lower.includes('pace') || lower.includes('retention')) {
    return 'video-studio';
  }
  if (lower.includes('thumb') || lower.includes('design') || lower.includes('visual')) {
    return 'design-studio';
  }
  if (lower.includes('schedule') || lower.includes('cadence') || lower.includes('plan')) {
    return 'planner';
  }
  return 'publish-center';
}

export const AiPerformanceAnalystPanel: React.FC<AiPerformanceAnalystPanelProps> = ({
  summary,
  snapshotsInRange,
  growthSnapshots,
  evaluatedGoals,
  projects,
  savedAiReports,
  onSaveAiReport,
  onDeleteAiReport,
  onCreateExperimentFromAi,
  onNavigateModule,
  language,
  isArabic,
}) => {
  const [focusArea, setFocusArea] = useState<AnalyticsAiFocusArea>('comprehensive');
  const [linkedProjectId, setLinkedProjectId] = useState<string>('');
  const [creatorQuestion, setCreatorQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<AnalyticsAiReportRecord | null>(
    savedAiReports[0] || null
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handleRunAnalysis = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSavedNotice(null);

    try {
      const selectedProject = projects.find((p) => p.id === linkedProjectId);
      const missingDataNotes: string[] = [];
      if (snapshotsInRange.length === 0) {
        missingDataNotes.push(
          'No content performance snapshots were recorded in the selected date range.'
        );
      }
      if (summary.views.value === null)
        missingDataNotes.push('Views data is unavailable in this period.');
      if (summary.reach.value === null)
        missingDataNotes.push('Reach data is unavailable in this period.');
      if (summary.engagementRate.value === null) {
        missingDataNotes.push(
          'Engagement rate could not be computed due to missing denominator or engagement data.'
        );
      }
      if (summary.audienceGrowth.followerDelta === null) {
        missingDataNotes.push(
          'Historical follower growth delta requires at least two follower snapshots.'
        );
      }
      missingDataNotes.push(
        'Official social platform OAuth/API metrics and audience demographics are not connected.'
      );

      const response = await analyzePerformanceWithAi({
        focusArea,
        periodLabel: summary.range.label,
        startDate: summary.range.startDate,
        endDate: summary.range.endDate,
        projectTitle: selectedProject?.title,
        summaryStats: {
          trackedContentCount: summary.trackedContentCount,
          confirmedPublishedCount: summary.confirmedPublishedCount,
          snapshotCount: summary.snapshotCountInRange,
          totalViews: summary.views.value,
          totalReach: summary.reach.value,
          totalImpressions: summary.impressions.value,
          totalEngagement: summary.engagement.value,
          engagementRatePct: summary.engagementRate.value,
          followerDelta: summary.audienceGrowth.followerDelta,
          sourcesUsed: summary.sourcesUsed.map((s) => ANALYTICS_SOURCE_LABELS[s].label),
        },
        contentRecords: snapshotsInRange.slice(0, 40).map((snap) => ({
          title: snap.contentTitle,
          platform: snap.platform,
          format: snap.contentFormat,
          publishedAt: snap.publishedAt,
          recordedAt: snap.recordedAt,
          source: ANALYTICS_SOURCE_LABELS[snap.source].label,
          views: snap.metrics.views,
          reach: snap.metrics.reach,
          impressions: snap.metrics.impressions,
          engagement: computeSnapshotEngagement(snap.metrics),
          engagementRatePct: computeEngagementRate(snap.metrics)?.ratePct ?? null,
          watchTimeMinutes: snap.metrics.watchTimeMinutes,
          completionRatePct: snap.metrics.completionRatePct,
        })),
        growthRecords: growthSnapshots.slice(0, 25).map((g) => ({
          platform: g.platform,
          recordedAt: g.recordedAt,
          followers: g.followers,
          source: ANALYTICS_SOURCE_LABELS[g.source].label,
        })),
        activeGoals: evaluatedGoals.slice(0, 12).map((g) => ({
          title: g.goal.title,
          currentValue: g.currentValue,
          targetValue: g.goal.targetValue,
          unitLabel: g.goal.unitLabel,
          status: g.status,
        })),
        missingDataNotes,
        creatorQuestion: creatorQuestion.trim() || undefined,
        language,
      });

      const record: AnalyticsAiReportRecord = {
        id: `aai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        periodLabel: response.periodAnalyzed || summary.range.label,
        focusArea,
        linkedProjectId: linkedProjectId || null,
        summary: response.summary,
        observations: response.observations || [],
        hypotheses: response.hypotheses || [],
        formatComparisons: response.formatComparisons || [],
        topPerformersNotes: response.topPerformersNotes || [],
        recommendedExperiments: response.recommendedExperiments || [],
        contentImprovements: response.contentImprovements || [],
        dataLimitations: response.dataLimitations || [],
        disclaimer: response.disclaimer,
        model: response.model,
        promptVersion: response.promptVersion,
      };

      setActiveReport(record);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isArabic
          ? 'تعذر إكمال التحليل الذكي حالياً.'
          : 'Unable to run AI performance analysis right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const isReportSaved = activeReport
    ? savedAiReports.some((r) => r.id === activeReport.id)
    : false;

  const handleSaveCurrent = () => {
    if (!activeReport || isReportSaved) return;
    onSaveAiReport(activeReport);
    setSavedNotice(
      isArabic
        ? 'تم حفظ تقرير التحليل الذكي في سجل التحليلات.'
        : 'AI performance analysis report saved to your workspace.'
    );
  };

  return (
    <div className="space-y-5">
      {/* Control Panel */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-3 border-b border-[var(--cf-border-subtle)]">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--cf-info-text)]" />
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'محلل الأداء بالذكاء الاصطناعي' : 'AI Performance Analyst'}
              </h3>
            </div>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              {isArabic
                ? 'يحلل البيانات المسجلة الفعلية فقط، ويفصل بوضوح بين الملاحظات المثبتة والتحليل بالذكاء الاصطناعي والإجراءات المقترحة وحدود البيانات.'
                : 'Analyzes strictly your actual recorded metrics—separating verified observations from data, AI-generated analysis, suggested actions, and explicit data limitations.'}
            </p>
          </div>
          <span className="text-[11px] font-mono text-[var(--cf-text-muted)] shrink-0">
            {summary.range.label} · {snapshotsInRange.length}{' '}
            {isArabic ? 'لقطة' : 'snapshots'}
          </span>
        </div>

        {/* Sparse Data Honesty Notice */}
        {snapshotsInRange.length < 3 && (
          <div className="rounded-xl border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] px-4 py-3 text-xs text-[var(--cf-text-primary)] flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[var(--cf-info-text)] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[var(--cf-info-text)]">
                {isArabic ? 'ملاحظة حجم العينة:' : 'Sparse Data Notice:'}
              </strong>{' '}
              {snapshotsInRange.length === 0
                ? isArabic
                  ? 'لا توجد لقطات أداء في الفترة المحددة بعد. سيوضح المحلل الذكي غياب البيانات ويقترح خطوات تسجيل عملية دون اختلاق أرقام.'
                  : 'No performance snapshots are recorded in the active period. The AI Analyst will report insufficient data honestly rather than speculating.'
                : isArabic
                ? `يوجد ${snapshotsInRange.length} لقطة أداء فقط في الفترة الحالية. ستُميّز الملاحظات بوضوح كعينة محدودة.`
                : `Only ${snapshotsInRange.length} snapshot(s) exist in the selected range. AI findings will clearly disclose limited sample size.`}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-4">
            <label className={STUDIO_TOKENS.labelField}>
              {isArabic ? 'نطاق التحليل' : 'Analysis Focus'}
            </label>
            <select
              value={focusArea}
              onChange={(e) => setFocusArea(e.target.value as AnalyticsAiFocusArea)}
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              {FOCUS_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {isArabic ? opt.ar : opt.en}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label className={STUDIO_TOKENS.labelField}>
              {isArabic ? 'ربط بمشروع (اختياري)' : 'Link to Project (Optional)'}
            </label>
            <select
              value={linkedProjectId}
              onChange={(e) => setLinkedProjectId(e.target.value)}
              className={`${STUDIO_TOKENS.selectField} w-full`}
            >
              <option value="">{isArabic ? 'جميع المشاريع' : 'Workspace-wide'}</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label className={STUDIO_TOKENS.labelField}>
              {isArabic ? 'سؤال إضافي للمحلل (اختياري)' : 'Optional Creator Question'}
            </label>
            <input
              type="text"
              value={creatorQuestion}
              onChange={(e) => setCreatorQuestion(e.target.value)}
              placeholder={
                isArabic
                  ? 'مثال: أي نمط يحقق أعلى تفاعل نسبي مقارنة بالمشاهدات؟'
                  : 'e.g. Which format generates stronger saves/comments relative to views?'
              }
              className={STUDIO_TOKENS.inputField}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-[var(--cf-text-muted)]">
            {isArabic
              ? 'لن يقوم المحلل بتعديل أي محتوى أو اختلاق بيانات ديموغرافية أو ضمان الانتشار الفيروسي.'
              : 'Advisory only: never modifies your content, fabricates demographics, or guarantees virality.'}
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={handleRunAnalysis}
            className={`${STUDIO_TOKENS.btnPrimary} disabled:opacity-50`}
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {loading
              ? isArabic
                ? 'جاري تحليل البيانات الفعلية...'
                : 'Analyzing Recorded Data...'
              : isArabic
              ? 'تشغيل تحليل الأداء بالذكاء الاصطناعي'
              : 'Run AI Performance Analysis'}
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger-text)] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Active AI Report Output */}
      {activeReport && (
        <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-5`}>
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[var(--cf-border-subtle)]">
            <div>
              <div className="text-[11px] font-mono text-[var(--cf-info-text)]">
                {activeReport.periodLabel} · {activeReport.focusArea} · {activeReport.model}
              </div>
              <p className="mt-1.5 text-sm text-[var(--cf-text-primary)] leading-relaxed">
                {activeReport.summary}
              </p>
            </div>
            <button
              type="button"
              disabled={isReportSaved}
              onClick={handleSaveCurrent}
              className={`${
                isReportSaved ? STUDIO_TOKENS.btnGhost : STUDIO_TOKENS.btnSecondary
              } shrink-0`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {isReportSaved
                ? isArabic
                  ? 'محفوظ'
                  : 'Saved'
                : isArabic
                ? 'حفظ التقرير'
                : 'Save Report'}
            </button>
          </div>

          {savedNotice && (
            <div className="rounded-lg border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-3 py-2 text-xs text-[var(--cf-success-text)]">
              {savedNotice}
            </div>
          )}

          {/* Honest Disclaimer */}
          <div className="rounded-xl border border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)] p-3 text-[11px] text-[var(--cf-warning-text)] flex items-start gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{activeReport.disclaimer}</span>
          </div>

          {/* Strictly Separated: Verified Observations from Data vs AI-Generated Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--cf-success-text)] font-mono flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {isArabic
                  ? '1. ملاحظات موثقة من البيانات'
                  : '1. Verified Observations from Data'}
              </h4>
              <ul className="space-y-1.5 text-xs text-[var(--cf-text-primary)] list-disc ps-4">
                {activeReport.observations.map((obs, idx) => (
                  <li key={idx}>{obs}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--cf-primary-text)] font-mono flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                {isArabic
                  ? '2. تحليل الذكاء الاصطناعي والفرضيات'
                  : '2. AI-Generated Analysis & Hypotheses'}
              </h4>
              <ul className="space-y-1.5 text-xs text-[var(--cf-text-primary)] list-disc ps-4">
                {activeReport.hypotheses.map((hyp, idx) => (
                  <li key={idx}>{hyp}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 3. Suggested Actions & Recommended Experiments */}
          {activeReport.recommendedExperiments.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
                <FlaskConical className="w-4 h-4 text-[var(--cf-info-text)]" />
                <span>
                  {isArabic
                    ? '3. الإجراءات والتجارب المقترحة'
                    : '3. Suggested Actions & Recommended Experiments'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeReport.recommendedExperiments.map((exp, idx) => (
                  <div
                    key={idx}
                    className={`${STUDIO_TOKENS.surfaceInset} p-3.5 flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                        {exp.title}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--cf-info-text)]">
                        {isArabic ? 'المتغير:' : 'Variable:'} {exp.variable}
                      </div>
                      <p className="text-xs text-[var(--cf-text-secondary)]">{exp.hypothesis}</p>
                      <p className="text-[11px] text-[var(--cf-text-muted)]">
                        {exp.suggestedAction}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nowIso = new Date().toISOString();
                        onCreateExperimentFromAi({
                          id: `aexp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                          title: exp.title,
                          hypothesis: exp.hypothesis,
                          variableTested: inferExperimentVariable(exp.variable),
                          platform: 'Multi-Platform',
                          projectId: activeReport.linkedProjectId ?? null,
                          contentIds: [],
                          startDate: nowIso.slice(0, 10),
                          status: 'planned',
                          observations: exp.suggestedAction,
                          conclusion: '',
                          createdAt: nowIso,
                          updatedAt: nowIso,
                        });
                        setSavedNotice(
                          isArabic
                            ? `تمت إضافة تجربة "${exp.title}" إلى تبويب التجارب والأهداف.`
                            : `Created planned experiment "${exp.title}" in Experiments & Goals.`
                        );
                      }}
                      className={STUDIO_TOKENS.btnSecondary}
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      {isArabic ? 'إنشاء كتجربة محتوى' : 'Create Content Experiment'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Content Improvements with Cross-Module Links */}
          {activeReport.contentImprovements.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
                <Lightbulb className="w-4 h-4 text-[var(--cf-warning-text)]" />
                <span>
                  {isArabic ? 'تحسينات مقترحة للمحتوى' : 'Suggested Content Improvements'}
                </span>
              </div>
              <div className="space-y-2">
                {activeReport.contentImprovements.map((imp, idx) => {
                  const targetPage = mapImprovementAreaToPage(imp.area);
                  return (
                    <div
                      key={idx}
                      className={`${STUDIO_TOKENS.surfaceInset} p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                    >
                      <div className="space-y-0.5 text-xs">
                        <span className="font-mono text-[var(--cf-info-text)]">{imp.area}</span>
                        <div className="text-[var(--cf-text-primary)] font-medium">
                          {imp.suggestion}
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          {imp.rationale}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigateModule(targetPage, activeReport.linkedProjectId)}
                        className={`${STUDIO_TOKENS.btnGhost} shrink-0`}
                      >
                        {isArabic ? 'فتح الأداة' : 'Open Studio'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Data Limitations */}
          {activeReport.dataLimitations.length > 0 && (
            <div className="pt-3 border-t border-[var(--cf-border-subtle)] space-y-1.5">
              <div className="text-[11px] font-mono uppercase text-[var(--cf-text-muted)]">
                {isArabic ? 'حدود البيانات المذكورة' : 'Explicit Data Limitations'}
              </div>
              <ul className="space-y-1 text-xs text-[var(--cf-text-muted)] list-disc ps-4">
                {activeReport.dataLimitations.map((lim, idx) => (
                  <li key={idx}>{lim}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Saved AI Reports History */}
      <div className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-3`}>
        <h4 className="text-sm font-semibold text-[var(--cf-text-primary)]">
          {isArabic
            ? `تقارير التحليل الذكي المحفوظة (${savedAiReports.length})`
            : `Saved AI Performance Reports (${savedAiReports.length})`}
        </h4>
        {savedAiReports.length === 0 ? (
          <p className="text-xs text-[var(--cf-text-muted)]">
            {isArabic
              ? 'لا توجد تقارير محفوظة بعد. شغّل التحليل ثم انقر "حفظ التقرير".'
              : 'No saved AI reports yet. Run an analysis and click "Save Report" to keep it for reference.'}
          </p>
        ) : (
          <div className="divide-y divide-[var(--cf-border-subtle)]">
            {savedAiReports.map((rep) => (
              <div
                key={rep.id}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className="text-start flex-1 min-w-0 cursor-pointer"
                >
                  <div className="font-medium text-[var(--cf-text-primary)] truncate">
                    {rep.summary}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--cf-text-muted)] mt-0.5">
                    {rep.periodLabel} · {rep.focusArea} · {rep.createdAt.slice(0, 10)}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteAiReport(rep.id)}
                  className="p-1.5 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                  title={isArabic ? 'حذف التقرير' : 'Delete report'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
