import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { STUDIO_TOKENS } from '../../styles/designTokens';
import type {
  AccountGrowthSnapshot,
  AnalyticsAiReportRecord,
  AnalyticsExperiment,
  AnalyticsExperimentStatus,
  AnalyticsExperimentVariable,
  AnalyticsGoal,
  AnalyticsGoalMetricKind,
  AnalyticsSavedReport,
  ContentAnalyticsSnapshot,
  Project,
  PublishingPlatformId,
} from '../../types/creatorflow';
import {
  ANALYTICS_EXPERIMENT_VARIABLES,
  buildAnalyticsCsvExport,
  buildAnalyticsReportJsonExport,
  buildAnalyticsReportPdfBytes,
  buildSavedAnalyticsReport,
  computeSnapshotEngagement,
  formatAnalyticsNumber,
  type AnalyticsDashboardSummary,
  type EvaluatedGoalProgress,
  type RankedContentEntry,
  type TrackableContentRecord,
} from '../../utils/analyticsLabUtils';
import { PUBLISHING_PLATFORMS } from '../../utils/reviewPublishUtils';

interface ExperimentsGoalsReportsPanelProps {
  experiments: AnalyticsExperiment[];
  goals: AnalyticsGoal[];
  evaluatedGoals: EvaluatedGoalProgress[];
  savedReports: AnalyticsSavedReport[];
  savedAiReports: AnalyticsAiReportRecord[];
  catalog: TrackableContentRecord[];
  snapshotsInRange: ContentAnalyticsSnapshot[];
  growthSnapshots: AccountGrowthSnapshot[];
  projects: Project[];
  summary: AnalyticsDashboardSummary;
  rankedTop: RankedContentEntry[];
  onSaveExperiment: (exp: AnalyticsExperiment) => void;
  onDeleteExperiment: (id: string) => void;
  onSaveGoal: (goal: AnalyticsGoal) => void;
  onDeleteGoal: (id: string) => void;
  onSaveReport: (report: AnalyticsSavedReport) => void;
  onDeleteReport: (id: string) => void;
  isArabic: boolean;
}

const GOAL_KIND_META: Record<
  AnalyticsGoalMetricKind,
  { label: string; defaultUnit: string }
> = {
  'published-posts': { label: 'Confirmed Published Posts', defaultUnit: 'posts' },
  'produced-videos': { label: 'Produced Videos', defaultUnit: 'videos' },
  'total-views': { label: 'Total Views', defaultUnit: 'views' },
  'total-engagement': { label: 'Total Engagement', defaultUnit: 'interactions' },
  'engagement-rate': { label: 'Engagement Rate (%)', defaultUnit: '%' },
  'followers-target': { label: 'Follower Target', defaultUnit: 'followers' },
  'campaign-completion': { label: 'Campaign Completion (%)', defaultUnit: '%' },
  'publishing-consistency': { label: 'Publishing Consistency (active days)', defaultUnit: 'days' },
  'custom-manual': { label: 'Custom Manual Goal', defaultUnit: 'units' },
};

function triggerBlobDownload(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ExperimentsGoalsReportsPanel: React.FC<ExperimentsGoalsReportsPanelProps> = ({
  experiments,
  evaluatedGoals,
  savedReports,
  savedAiReports,
  catalog,
  snapshotsInRange,
  growthSnapshots,
  projects,
  summary,
  rankedTop,
  onSaveExperiment,
  onDeleteExperiment,
  onSaveGoal,
  onDeleteGoal,
  onSaveReport,
  onDeleteReport,
  isArabic,
}) => {
  const [subTab, setSubTab] = useState<'experiments' | 'goals' | 'reports'>('experiments');

  // Experiment Form
  const [expTitle, setExpTitle] = useState('');
  const [expHypothesis, setExpHypothesis] = useState('');
  const [expVariable, setExpVariable] = useState<AnalyticsExperimentVariable>('Opening Hook');
  const [expPlatform, setExpPlatform] = useState<PublishingPlatformId | 'Multi-Platform'>('YouTube');
  const [expProjectId, setExpProjectId] = useState('');
  const [expContentIds, setExpContentIds] = useState<string[]>([]);
  const [expStartDate, setExpStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expObservations, setExpObservations] = useState('');

  // Goal Form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalKind, setGoalKind] = useState<AnalyticsGoalMetricKind>('published-posts');
  const [goalTarget, setGoalTarget] = useState('10');
  const [goalPlatform, setGoalPlatform] = useState<PublishingPlatformId | 'All'>('All');
  const [goalProjectId, setGoalProjectId] = useState('');
  const [goalStartDate, setGoalStartDate] = useState(() => summary.range.startDate);
  const [goalEndDate, setGoalEndDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [goalAutoTrack, setGoalAutoTrack] = useState(true);
  const [goalManualVal, setGoalManualVal] = useState('');

  // Report Form
  const [reportTitle, setReportTitle] = useState('');
  const [reportNotes, setReportNotes] = useState('');
  const [attachedAiReportId, setAttachedAiReportId] = useState('');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const handleCreateExperiment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expHypothesis.trim()) return;
    const nowIso = new Date().toISOString();
    onSaveExperiment({
      id: `aexp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: expTitle.trim(),
      hypothesis: expHypothesis.trim(),
      variableTested: expVariable,
      platform: expPlatform,
      projectId: expProjectId || null,
      contentIds: expContentIds,
      startDate: expStartDate,
      status: 'running',
      observations: expObservations.trim(),
      conclusion: '',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setExpTitle('');
    setExpHypothesis('');
    setExpObservations('');
    setExpContentIds([]);
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(goalTarget);
    if (!goalTitle.trim() || !Number.isFinite(targetNum) || targetNum <= 0) return;
    const nowIso = new Date().toISOString();
    const manualNum =
      !goalAutoTrack && goalManualVal.trim() !== '' && Number.isFinite(Number(goalManualVal))
        ? Number(goalManualVal)
        : undefined;

    onSaveGoal({
      id: `agoal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: goalTitle.trim(),
      description: '',
      metricKind: goalKind,
      targetValue: targetNum,
      manualCurrentValue: manualNum,
      useAutoTracking: goalAutoTrack && goalKind !== 'custom-manual',
      unitLabel: GOAL_KIND_META[goalKind].defaultUnit,
      startDate: goalStartDate,
      endDate: goalEndDate,
      platform: goalPlatform,
      projectId: goalProjectId || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    setGoalTitle('');
    setGoalManualVal('');
  };

  const handleGenerateReport = (e: React.FormEvent) => {
    e.preventDefault();
    const activePlatforms = Array.from(new Set(snapshotsInRange.map((s) => s.platform)));
    const attachedAi = savedAiReports.find((r) => r.id === attachedAiReportId) || null;
    const report = buildSavedAnalyticsReport({
      title: reportTitle.trim() || `Analytics Report (${summary.range.label})`,
      summaryNotes: reportNotes,
      summary,
      rankedTop,
      evaluatedGoals,
      platforms: activePlatforms.length > 0 ? activePlatforms : ['YouTube'],
      aiAnalysis: attachedAi,
    });
    onSaveReport(report);
    setReportTitle('');
    setReportNotes('');
    setExportNotice(
      isArabic
        ? `تم إنشاء التقرير "${report.title}" وهو جاهز للتنزيل بصيغ CSV و JSON و PDF.`
        : `Generated report "${report.title}" — ready for CSV, JSON, and PDF export.`
    );
  };

  const handleDownloadCsv = () => {
    const csv = buildAnalyticsCsvExport(snapshotsInRange);
    triggerBlobDownload(
      `creatorflow-analytics-${summary.range.startDate}-to-${summary.range.endDate}.csv`,
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    );
    setExportNotice(
      isArabic ? 'تم تنزيل ملف CSV للقطات الأداء.' : 'Downloaded CSV performance export.'
    );
  };

  const handleDownloadReportJson = (report: AnalyticsSavedReport) => {
    const json = buildAnalyticsReportJsonExport({
      report,
      snapshots: snapshotsInRange,
      growthSnapshots,
    });
    triggerBlobDownload(
      `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`,
      new Blob([json], { type: 'application/json;charset=utf-8' })
    );
    setExportNotice(`Downloaded JSON report: ${report.title}`);
  };

  const handleDownloadReportPdf = (report: AnalyticsSavedReport) => {
    const pdfBytes = buildAnalyticsReportPdfBytes(report);
    const arrayBuffer = new ArrayBuffer(pdfBytes.byteLength);
    new Uint8Array(arrayBuffer).set(pdfBytes);
    triggerBlobDownload(
      `${report.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
      new Blob([arrayBuffer], { type: 'application/pdf' })
    );
    setExportNotice(`Downloaded PDF report: ${report.title}`);
  };

  return (
    <div className="space-y-5">
      {/* Sub-tab Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSubTab('experiments')}
          className={subTab === 'experiments' ? STUDIO_TOKENS.btnPrimary : STUDIO_TOKENS.btnSecondary}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          {isArabic
            ? `تجارب المحتوى (${experiments.length})`
            : `Content Experiments (${experiments.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('goals')}
          className={subTab === 'goals' ? STUDIO_TOKENS.btnPrimary : STUDIO_TOKENS.btnSecondary}
        >
          <Target className="w-3.5 h-3.5" />
          {isArabic
            ? `الأهداف والمستهدفات (${evaluatedGoals.length})`
            : `Goals & Targets (${evaluatedGoals.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('reports')}
          className={subTab === 'reports' ? STUDIO_TOKENS.btnPrimary : STUDIO_TOKENS.btnSecondary}
        >
          <FileText className="w-3.5 h-3.5" />
          {isArabic
            ? `التقارير والتصدير (${savedReports.length})`
            : `Reports & Exports (${savedReports.length})`}
        </button>
      </div>

      {/* SUB-TAB 1: CONTENT EXPERIMENTS */}
      {subTab === 'experiments' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateExperiment}
            className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}
          >
            <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'إنشاء تجربة محتوى جديدة' : 'Create Content Experiment'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'وثّق فرضية واضحة، والمتغير المختبَر، وعناصر المحتوى المرتبطة. النتائج تُعرض كملاحظات فقط لا كإثبات سببي.'
                  : 'Track structured creator experiments. Linked item metrics are explicitly labeled as observations, not proof of causation.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'عنوان التجربة' : 'Experiment Title'}
                </label>
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="e.g. Question Hook vs Direct Stat Hook"
                  className={STUDIO_TOKENS.inputField}
                  required
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المتغير المختبر' : 'Variable Tested'}
                </label>
                <select
                  value={expVariable}
                  onChange={(e) => setExpVariable(e.target.value as AnalyticsExperimentVariable)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  {ANALYTICS_EXPERIMENT_VARIABLES.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المنصة' : 'Platform'}
                </label>
                <select
                  value={expPlatform}
                  onChange={(e) =>
                    setExpPlatform(e.target.value as PublishingPlatformId | 'Multi-Platform')
                  }
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="Multi-Platform">Multi-Platform</option>
                  {PUBLISHING_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'الفرضية' : 'Hypothesis'}
                </label>
                <input
                  type="text"
                  value={expHypothesis}
                  onChange={(e) => setExpHypothesis(e.target.value)}
                  placeholder="e.g. Opening with a concrete workflow result in the first 3 seconds may improve completion rate."
                  className={STUDIO_TOKENS.inputField}
                  required
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'تاريخ البداية' : 'Start Date'}
                </label>
                <input
                  type="date"
                  value={expStartDate}
                  onChange={(e) => setExpStartDate(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>

            {catalog.length > 0 && (
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'ربط عناصر محتوى بالتجربة:' : 'Link Content Items to Compare:'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {catalog.slice(0, 12).map((item) => {
                    const checked = expContentIds.includes(item.contentId);
                    return (
                      <button
                        key={item.contentId}
                        type="button"
                        onClick={() =>
                          setExpContentIds((prev) =>
                            checked
                              ? prev.filter((id) => id !== item.contentId)
                              : [...prev, item.contentId]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer transition-colors ${
                          checked
                            ? 'border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] font-medium'
                            : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {item.title.slice(0, 28)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المشروع المرتبط' : 'Linked Project'}
                </label>
                <select
                  value={expProjectId}
                  onChange={(e) => setExpProjectId(e.target.value)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="">{isArabic ? 'غير مرتبط' : 'None'}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'ملاحظات أولية' : 'Initial Notes'}
                </label>
                <input
                  type="text"
                  value={expObservations}
                  onChange={(e) => setExpObservations(e.target.value)}
                  placeholder="Observation notes..."
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                  <Plus className="w-3.5 h-3.5" />
                  {isArabic ? 'حفظ التجربة' : 'Create Experiment'}
                </button>
              </div>
            </div>
          </form>

          {/* Experiments List */}
          <div className="space-y-3">
            {experiments.length === 0 ? (
              <div
                className={`${STUDIO_TOKENS.surfacePrimary} p-6 text-xs text-[var(--cf-text-muted)] text-center`}
              >
                {isArabic
                  ? 'لا توجد تجارب محتوى مسجلة بعد.'
                  : 'No content experiments logged yet.'}
              </div>
            ) : (
              experiments.map((exp) => {
                const linkedItems = catalog.filter((c) => exp.contentIds.includes(c.contentId));
                return (
                  <div key={exp.id} className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                          {exp.title}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--cf-text-muted)] mt-0.5">
                          {exp.variableTested} · {exp.platform} · {exp.startDate}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={exp.status}
                          onChange={(e) =>
                            onSaveExperiment({
                              ...exp,
                              status: e.target.value as AnalyticsExperimentStatus,
                              updatedAt: new Date().toISOString(),
                            })
                          }
                          className={STUDIO_TOKENS.selectField}
                          aria-label="Experiment status"
                        >
                          <option value="planned">Planned</option>
                          <option value="running">Running</option>
                          <option value="completed">Completed</option>
                          <option value="archived">Archived</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onDeleteExperiment(exp.id)}
                          className="p-2 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                          title="Delete experiment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--cf-text-secondary)]">
                      <strong className="text-[var(--cf-text-primary)]">
                        {isArabic ? 'الفرضية:' : 'Hypothesis:'}
                      </strong>{' '}
                      {exp.hypothesis}
                    </p>

                    {linkedItems.length > 0 && (
                      <div className={`${STUDIO_TOKENS.surfaceInset} p-3 space-y-1.5`}>
                        <div className="text-[11px] font-mono text-[var(--cf-warning-text)]">
                          {isArabic
                            ? 'نتائج ملاحظة للعناصر المرتبطة (لا تُثبت علاقة سببية حتمية):'
                            : 'Observational metrics across linked content (does not prove causation):'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {linkedItems.map((item) => {
                            const eng = item.latestSnapshot
                              ? computeSnapshotEngagement(item.latestSnapshot.metrics)
                              : null;
                            return (
                              <div
                                key={item.contentId}
                                className="flex items-center justify-between border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] rounded-lg px-2.5 py-1.5"
                              >
                                <span className="text-[var(--cf-text-primary)] truncate pe-2">
                                  {item.title}
                                </span>
                                <span className="font-mono text-[11px] text-[var(--cf-info-text)] shrink-0">
                                  {item.latestSnapshot?.metrics.views !== undefined
                                    ? `${formatAnalyticsNumber(item.latestSnapshot.metrics.views)} views`
                                    : 'No views'}{' '}
                                  · {eng !== null ? `${formatAnalyticsNumber(eng)} eng` : 'No eng'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        defaultValue={exp.observations}
                        onBlur={(e) => {
                          if (e.target.value !== exp.observations) {
                            onSaveExperiment({
                              ...exp,
                              observations: e.target.value,
                              updatedAt: new Date().toISOString(),
                            });
                          }
                        }}
                        placeholder={isArabic ? 'سجّل ملاحظات التجربة...' : 'Record observations...'}
                        className={`${STUDIO_TOKENS.inputField} text-xs`}
                      />
                      <input
                        type="text"
                        defaultValue={exp.conclusion}
                        onBlur={(e) => {
                          if (e.target.value !== exp.conclusion) {
                            onSaveExperiment({
                              ...exp,
                              conclusion: e.target.value,
                              updatedAt: new Date().toISOString(),
                            });
                          }
                        }}
                        placeholder={
                          isArabic ? 'الخلاصة والخطوة التالية...' : 'Conclusion & next takeaway...'
                        }
                        className={`${STUDIO_TOKENS.inputField} text-xs`}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: GOALS & TARGETS */}
      {subTab === 'goals' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateGoal}
            className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}
          >
            <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'إنشاء هدف أداء أو إنتاج' : 'Create Creator Goal / Target'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'يُحسب التقدم تلقائياً من البيانات الصالحة المتوفرة فقط، أو يمكنك اختيار التحديث اليدوي.'
                  : 'Progress calculates automatically strictly from valid recorded data, or you can update progress manually.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'عنوان الهدف' : 'Goal Title'}
                </label>
                <input
                  type="text"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="e.g. Publish 12 Confirmed Videos This Quarter"
                  className={STUDIO_TOKENS.inputField}
                  required
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'نوع المقياس' : 'Goal Metric Kind'}
                </label>
                <select
                  value={goalKind}
                  onChange={(e) => setGoalKind(e.target.value as AnalyticsGoalMetricKind)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  {(Object.keys(GOAL_KIND_META) as AnalyticsGoalMetricKind[]).map((k) => (
                    <option key={k} value={k}>
                      {GOAL_KIND_META[k].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'القيمة المستهدفة' : 'Target Value'} (
                  {GOAL_KIND_META[goalKind].defaultUnit})
                </label>
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  className={`${STUDIO_TOKENS.inputField} font-mono`}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المنصة' : 'Platform'}
                </label>
                <select
                  value={goalPlatform}
                  onChange={(e) => setGoalPlatform(e.target.value as PublishingPlatformId | 'All')}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="All">{isArabic ? 'جميع المنصات' : 'All Platforms'}</option>
                  {PUBLISHING_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'المشروع' : 'Project'}
                </label>
                <select
                  value={goalProjectId}
                  onChange={(e) => setGoalProjectId(e.target.value)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="">{isArabic ? 'الكل' : 'All'}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'البداية' : 'Start Date'}
                </label>
                <input
                  type="date"
                  value={goalStartDate}
                  onChange={(e) => setGoalStartDate(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'النهاية' : 'Target Date'}
                </label>
                <input
                  type="date"
                  value={goalEndDate}
                  onChange={(e) => setGoalEndDate(e.target.value)}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div className="flex justify-end">
                <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                  <Plus className="w-3.5 h-3.5" />
                  {isArabic ? 'إضافة الهدف' : 'Add Goal'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--cf-text-secondary)]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={goalAutoTrack && goalKind !== 'custom-manual'}
                  disabled={goalKind === 'custom-manual'}
                  onChange={(e) => setGoalAutoTrack(e.target.checked)}
                />
                <span>
                  {isArabic
                    ? 'تتبع تلقائي من بيانات مساحة العمل الفعلية'
                    : 'Auto-track from real recorded workspace data'}
                </span>
              </label>

              {(!goalAutoTrack || goalKind === 'custom-manual') && (
                <div className="flex items-center gap-2">
                  <span>{isArabic ? 'القيمة الحالية اليدوية:' : 'Manual current value:'}</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={goalManualVal}
                    onChange={(e) => setGoalManualVal(e.target.value)}
                    placeholder="0"
                    className="w-28 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2.5 py-1 text-xs font-mono text-[var(--cf-text-primary)]"
                  />
                </div>
              )}
            </div>
          </form>

          {/* Goals List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluatedGoals.length === 0 ? (
              <div
                className={`${STUDIO_TOKENS.surfacePrimary} md:col-span-2 p-6 text-xs text-[var(--cf-text-muted)] text-center`}
              >
                {isArabic ? 'لا توجد أهداف مضافة بعد.' : 'No creator goals configured yet.'}
              </div>
            ) : (
              evaluatedGoals.map(
                ({ goal, currentValue, progressPct, status, trackingSourceNote }) => {
                  const statusColor =
                    status === 'completed'
                      ? 'text-[var(--cf-success-text)]'
                      : status === 'overdue'
                      ? 'text-[var(--cf-danger-text)]'
                      : status === 'insufficient-data'
                      ? 'text-[var(--cf-warning-text)]'
                      : 'text-[var(--cf-info-text)]';
                  return (
                    <div key={goal.id} className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                            {goal.title}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--cf-text-muted)] mt-0.5">
                            {GOAL_KIND_META[goal.metricKind].label} · {goal.platform} ·{' '}
                            {goal.startDate} → {goal.endDate}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          className="p-1 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                          title="Delete goal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-baseline justify-between font-mono tabular-nums">
                        <div className="text-lg font-bold text-[var(--cf-text-primary)]">
                          {currentValue !== null ? formatAnalyticsNumber(currentValue) : 'No data'}{' '}
                          <span className="text-xs font-normal text-[var(--cf-text-muted)]">
                            / {formatAnalyticsNumber(goal.targetValue)} {goal.unitLabel}
                          </span>
                        </div>
                        <span className={`text-xs uppercase ${statusColor}`}>
                          {status}
                          {progressPct !== null ? ` · ${progressPct}%` : ''}
                        </span>
                      </div>

                      <div className="h-2 rounded-full bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            status === 'completed'
                              ? 'bg-emerald-500'
                              : status === 'overdue'
                              ? 'bg-rose-500'
                              : 'bg-cyan-500'
                          }`}
                          style={{ width: `${Math.min(100, progressPct ?? 0)}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--cf-text-muted)]">
                        <span>{trackingSourceNote}</span>
                        {!goal.useAutoTracking && (
                          <input
                            type="number"
                            min="0"
                            step="any"
                            defaultValue={goal.manualCurrentValue ?? ''}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (Number.isFinite(val) && val >= 0) {
                                onSaveGoal({
                                  ...goal,
                                  manualCurrentValue: val,
                                  updatedAt: new Date().toISOString(),
                                });
                              }
                            }}
                            className="w-24 rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-2 py-1 text-xs font-mono text-[var(--cf-text-primary)]"
                            aria-label="Update manual progress"
                          />
                        )}
                      </div>
                    </div>
                  );
                }
              )
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: REPORTS & WORKING EXPORTS (CSV, JSON, PDF) */}
      {subTab === 'reports' && (
        <div className="space-y-5">
          {exportNotice && (
            <div className="rounded-xl border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-4 py-2.5 text-xs text-[var(--cf-success-text)] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportNotice}</span>
            </div>
          )}

          {/* Direct Raw Data CSV Export */}
          <div
            className={`${STUDIO_TOKENS.surfaceSubtle} p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
          >
            <div>
              <div className="text-xs font-semibold text-[var(--cf-text-primary)]">
                {isArabic
                  ? 'تصدير بيانات اللقطات المفلترة (CSV)'
                  : 'Export Filtered Performance Snapshots (CSV)'}
              </div>
              <div className="text-[11px] text-[var(--cf-text-muted)]">
                {snapshotsInRange.length}{' '}
                {isArabic
                  ? 'لقطة أداء ضمن الفلاتر الحالية — تنزيل فوري لملف CSV صالح لجداول البيانات.'
                  : 'recorded snapshot(s) in the active range — spreadsheet-safe CSV download.'}
              </div>
            </div>
            <button type="button" onClick={handleDownloadCsv} className={STUDIO_TOKENS.btnSecondary}>
              <FileSpreadsheet className="w-3.5 h-3.5" />
              {isArabic ? 'تنزيل CSV' : 'Export CSV'}
            </button>
          </div>

          {/* Generate & Save Structured Performance Report */}
          <form
            onSubmit={handleGenerateReport}
            className={`${STUDIO_TOKENS.surfacePrimary} p-5 space-y-4`}
          >
            <div className="pb-3 border-b border-[var(--cf-border-subtle)]">
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                {isArabic ? 'إنشاء تقرير أداء قابل للتصدير' : 'Generate Structured Analytics Report'}
              </h3>
              <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
                {isArabic
                  ? 'يشمل الفترة، المنصات، المقاييس الرئيسية، أفضل المحتوى، الأهداف، ملاحظات مصادر البيانات، وتقارير التحليل الذكي الاختيارية.'
                  : 'Captures period, platforms, verified KPIs, top content, goal progress, data source notes, and optional AI insights for PDF or JSON export.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'عنوان التقرير' : 'Report Title'}
                </label>
                <input
                  type="text"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder={`CreatorFlow Report — ${summary.range.label}`}
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic
                    ? 'إرفاق تحليل ذكي محفوظ (اختياري)'
                    : 'Attach Saved AI Insights (Optional)'}
                </label>
                <select
                  value={attachedAiReportId}
                  onChange={(e) => setAttachedAiReportId(e.target.value)}
                  className={`${STUDIO_TOKENS.selectField} w-full`}
                >
                  <option value="">{isArabic ? 'بدون تحليل ذكي' : 'None'}</option>
                  {savedAiReports.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.periodLabel} — {r.focusArea} ({r.createdAt.slice(0, 10)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={STUDIO_TOKENS.labelField}>
                  {isArabic ? 'ملاحظات ملخصة' : 'Executive Notes'}
                </label>
                <input
                  type="text"
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder={
                    isArabic ? 'ملخص سريع للفترة...' : 'Key context for this reporting period...'
                  }
                  className={STUDIO_TOKENS.inputField}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className={STUDIO_TOKENS.btnPrimary}>
                <FileText className="w-3.5 h-3.5" />
                {isArabic ? 'توليد وحفظ التقرير' : 'Generate & Save Report'}
              </button>
            </div>
          </form>

          {/* Saved Reports Library */}
          <div className="space-y-3">
            {savedReports.length === 0 ? (
              <div
                className={`${STUDIO_TOKENS.surfacePrimary} p-6 text-xs text-[var(--cf-text-muted)] text-center`}
              >
                {isArabic
                  ? 'لا توجد تقارير محفوظة بعد. ولّد تقريراً أعلاه لتصديره بصيغة PDF أو JSON.'
                  : 'No saved reports yet. Generate a report above to download as PDF or JSON.'}
              </div>
            ) : (
              savedReports.map((rep) => (
                <div key={rep.id} className={`${STUDIO_TOKENS.surfacePrimary} p-4 space-y-3`}>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[var(--cf-text-primary)]">
                        {rep.title}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--cf-text-muted)] mt-0.5">
                        {rep.dateRangeLabel} ({rep.startDate} → {rep.endDate}) ·{' '}
                        {rep.platforms.join(', ')} · {rep.createdAt.slice(0, 10)}
                      </div>
                      {rep.summaryNotes && (
                        <p className="text-xs text-[var(--cf-text-secondary)] mt-1.5">
                          {rep.summaryNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownloadReportPdf(rep)}
                        className={STUDIO_TOKENS.btnPrimary}
                      >
                        <Download className="w-3.5 h-3.5" />
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadReportJson(rep)}
                        className={STUDIO_TOKENS.btnSecondary}
                      >
                        <FileJson className="w-3.5 h-3.5" />
                        JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReport(rep.id)}
                        className="p-2 text-[var(--cf-text-muted)] hover:text-[var(--cf-danger-text)] cursor-pointer"
                        title="Delete report"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums pt-2 border-t border-[var(--cf-border-subtle)]">
                    <div>
                      <span className="text-[var(--cf-text-muted)]">Published: </span>
                      <span className="text-[var(--cf-text-primary)]">
                        {rep.metricsSnapshot.confirmedPublishedCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--cf-text-muted)]">Views: </span>
                      <span className="text-[var(--cf-text-primary)]">
                        {rep.metricsSnapshot.totalViews !== null
                          ? formatAnalyticsNumber(rep.metricsSnapshot.totalViews)
                          : 'No data'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--cf-text-muted)]">Engagement: </span>
                      <span className="text-[var(--cf-text-primary)]">
                        {rep.metricsSnapshot.totalEngagement !== null
                          ? formatAnalyticsNumber(rep.metricsSnapshot.totalEngagement)
                          : 'No data'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[var(--cf-text-muted)]">Followers Δ: </span>
                      <span className="text-[var(--cf-info-text)]">
                        {rep.metricsSnapshot.followerDelta !== null
                          ? `${rep.metricsSnapshot.followerDelta >= 0 ? '+' : ''}${formatAnalyticsNumber(
                              rep.metricsSnapshot.followerDelta
                            )}`
                          : 'No data'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
