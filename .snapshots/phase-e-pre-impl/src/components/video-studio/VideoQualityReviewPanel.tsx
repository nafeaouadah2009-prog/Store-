import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  MediaAsset,
  VideoProductionProject,
  VideoQualityCheckReport,
  VideoQualityIssue,
} from '../../types/creatorflow';
import type { AiModelId, AiUsageRecord } from '../../types/ai';
import { runAiVideoQualityReview } from '../../services/aiClientService';
import {
  computeVideoMediaAudit,
  createVideoEntityId,
  runDeterministicQualityCheck,
  VIDEO_QUALITY_HONEST_DISCLAIMER,
} from '../../utils/videoStudioUtils';

interface VideoQualityReviewPanelProps {
  project: VideoProductionProject;
  mediaAssets: MediaAsset[];
  onChangeProject: (patch: Partial<VideoProductionProject>) => void;
  onJumpToScene: (sceneId: string) => void;
  aiModel?: AiModelId;
  onRecordAiUsage?: (record: AiUsageRecord) => void;
  onToast?: (msg: string) => void;
}

const VALID_ISSUE_CATEGORIES = new Set<VideoQualityIssue['category']>([
  'missing-scenes',
  'incomplete-scenes',
  'missing-media',
  'visual-clarity',
  'missing-narration',
  'timing',
  'tasks',
  'transitions',
  'on-screen-text',
  'pacing',
  'dependencies',
  'export-settings',
]);

function normalizeIssueCategory(raw: string): VideoQualityIssue['category'] {
  if (VALID_ISSUE_CATEGORIES.has(raw as VideoQualityIssue['category'])) {
    return raw as VideoQualityIssue['category'];
  }
  return 'dependencies';
}

export const VideoQualityReviewPanel: React.FC<VideoQualityReviewPanelProps> = ({
  project,
  mediaAssets,
  onChangeProject,
  onJumpToScene,
  aiModel,
  onRecordAiUsage,
  onToast,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const report = project.lastQualityReport || null;

  const counts = useMemo(() => {
    const issues = report?.issues || [];
    return {
      critical: issues.filter((i) => i.severity === 'critical').length,
      warning: issues.filter((i) => i.severity === 'warning').length,
      info: issues.filter((i) => i.severity === 'info').length,
    };
  }, [report]);

  const filteredIssues = useMemo(() => {
    if (!report) return [];
    return report.issues.filter(
      (i) => severityFilter === 'all' || i.severity === severityFilter
    );
  }, [report, severityFilter]);

  const handleRunDeterministicAudit = () => {
    setAiError(null);
    const nextReport = runDeterministicQualityCheck(project, mediaAssets);
    onChangeProject({ lastQualityReport: nextReport });
    onToast?.(`Completed 12-point plan audit (Readiness: ${nextReport.overallReadinessScore}/100).`);
  };

  const handleRunAiReview = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const mediaAudit = computeVideoMediaAudit(project, mediaAssets);
      const res = await runAiVideoQualityReview({
        projectTitle: project.title,
        videoFormat: project.videoType,
        platform: project.platform,
        aspectRatio: project.aspectRatio,
        resolutionPreference: project.resolutionPreference,
        targetDurationSec: project.estimatedDurationSec,
        language: project.language,
        scenes: project.scenes.map((s) => ({
          id: s.id,
          order: s.order,
          title: s.title,
          narration: s.narration,
          visualDescription: s.visualDescription,
          captionText: s.captionText,
          transition: s.transition,
          durationSec: s.durationSec,
          hasMedia: Boolean(
            s.assignedAssetId ||
              s.associatedImageId ||
              s.associatedVideoId ||
              (s.mediaAssetIds && s.mediaAssetIds.length > 0)
          ),
        })),
        shotsCount: project.shots.length,
        incompleteTaskCount: project.checklistTasks.filter((t) => !t.completed).length,
        totalTaskCount: project.checklistTasks.length,
        missingMediaCount: mediaAudit.missingRequiredItems.length,
        model: aiModel,
      });

      const saved: VideoQualityCheckReport = {
        analyzedAt: new Date().toISOString(),
        source: 'ai-enhanced',
        overallReadinessScore: Math.max(0, Math.min(100, Math.round(res.overallReadinessScore))),
        summary: res.summary,
        issues: (res.issues || []).map((issue) => ({
          id: createVideoEntityId('qi'),
          severity: issue.severity,
          category: normalizeIssueCategory(issue.category),
          title: issue.title,
          detail: issue.detail,
          sceneId: issue.sceneId || null,
          recommendation: issue.recommendation,
        })),
        productionDependencies: res.productionDependencies || [],
        recommendations: res.recommendations || [],
        disclaimer: res.disclaimer || VIDEO_QUALITY_HONEST_DISCLAIMER,
        modelUsed: res.model,
      };

      onChangeProject({ lastQualityReport: saved });
      onRecordAiUsage?.({
        id: createVideoEntityId('aiu'),
        kind: 'tool',
        toolId: 'content-review',
        model: res.model,
        status: 'success',
        usage: res.usage,
        latencyMs: res.latencyMs,
        timestamp: new Date().toISOString(),
      });
      onToast?.(`AI production quality review completed (${saved.overallReadinessScore}/100).`);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI quality review failed.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Honest Plan-Only Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
        <div className="text-xs leading-relaxed text-[var(--cf-text-secondary)]">
          <span className="font-semibold text-amber-800 dark:text-amber-200">
            Review Scope Disclosure:{' '}
          </span>
          {VIDEO_QUALITY_HONEST_DISCLAIMER}
        </div>
      </div>

      {/* Controls Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 md:flex-row md:items-center">
        <div>
          <h2 className="flex items-center gap-2 font-editorial text-lg font-medium text-[var(--cf-text-primary)]">
            <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
            <span>Video Review &amp; Quality Check</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
            Run a deterministic 12-point pre-production check anytime offline, or request an AI editorial &amp; pacing audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRunDeterministicAudit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/12 px-4 py-2 text-xs font-semibold text-cyan-800 transition-colors hover:bg-cyan-500/20 dark:text-cyan-200"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Run Instant 12-Point Audit</span>
          </button>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleRunAiReview}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cf-primary)] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[var(--cf-primary-hover)] disabled:opacity-50"
          >
            {aiLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{aiLoading ? 'Reviewing Plan...' : 'AI Quality Review'}</span>
          </button>
        </div>
      </section>

      {aiError && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-800 dark:text-rose-200">
          {aiError}
        </div>
      )}

      {!report ? (
        <div className="space-y-3 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-10 text-center">
          <p className="text-sm font-medium text-[var(--cf-text-primary)]">
            No quality review run for this project yet
          </p>
          <p className="mx-auto max-w-md text-xs text-[var(--cf-text-muted)]">
            Click &ldquo;Run Instant 12-Point Audit&rdquo; to inspect missing scenes, incomplete visual directions, timing mismatches, media gaps, open checklist tasks, and export specs.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Score & Summary */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--cf-text-muted)]">
                  Plan Readiness Score
                </span>
                <span className="rounded-md border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-2 py-0.5 text-[10px] font-medium text-cyan-700 dark:text-cyan-300">
                  {report.source === 'ai-enhanced'
                    ? `AI (${report.modelUsed || 'Gemini'})`
                    : 'Deterministic 12-Point'}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-4xl font-bold text-[var(--cf-text-primary)]">
                  {report.overallReadinessScore}
                </span>
                <span className="font-mono text-sm text-[var(--cf-text-muted)]">/ 100</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--cf-bg-inset)]">
                <div
                  className={`h-full transition-all ${
                    report.overallReadinessScore >= 80
                      ? 'bg-emerald-500'
                      : report.overallReadinessScore >= 55
                      ? 'bg-amber-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${report.overallReadinessScore}%` }}
                />
              </div>
              <p className="text-xs leading-relaxed text-[var(--cf-text-secondary)]">
                {report.summary}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
              <div className="space-y-2.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                  Production Dependencies
                </h3>
                <ul className="space-y-2 text-xs text-[var(--cf-text-secondary)]">
                  {report.productionDependencies.map((dep, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 text-cyan-600 dark:text-cyan-400">•</span>
                      <span>{dep}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Priority Recommendations
                </h3>
                <ul className="space-y-2 text-xs text-[var(--cf-text-secondary)]">
                  {report.recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Filterable Findings */}
          <section className="space-y-4 rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-3">
              <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                Audit Findings ({report.issues.length})
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${report.issues.length})` },
                    { id: 'critical', label: `Critical (${counts.critical})` },
                    { id: 'warning', label: `Warnings (${counts.warning})` },
                    { id: 'info', label: `Info (${counts.info})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSeverityFilter(f.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      severityFilter === f.id
                        ? 'border-[var(--cf-primary)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary)]'
                        : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredIssues.length === 0 ? (
              <div className="py-6 text-center text-xs text-emerald-700 dark:text-emerald-300">
                No issues in this severity bucket.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredIssues.map((issue) => {
                  const Icon =
                    issue.severity === 'critical'
                      ? AlertCircle
                      : issue.severity === 'warning'
                      ? AlertTriangle
                      : Info;
                  const tone =
                    issue.severity === 'critical'
                      ? 'border-rose-500/35 bg-rose-500/10'
                      : issue.severity === 'warning'
                      ? 'border-amber-500/35 bg-amber-500/10'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]';
                  const iconColor =
                    issue.severity === 'critical'
                      ? 'text-rose-600 dark:text-rose-300'
                      : issue.severity === 'warning'
                      ? 'text-amber-600 dark:text-amber-300'
                      : 'text-cyan-600 dark:text-cyan-300';

                  return (
                    <div
                      key={issue.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-start ${tone}`}
                    >
                      <div className="flex items-start gap-3">
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                              {issue.title}
                            </span>
                            <span className="rounded border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-1.5 py-0.5 text-[10px] uppercase text-[var(--cf-text-secondary)]">
                              {issue.category}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--cf-text-secondary)]">{issue.detail}</p>
                          <p className="text-[11px] text-cyan-800 dark:text-cyan-200/90">
                            Next step: {issue.recommendation}
                          </p>
                        </div>
                      </div>

                      {issue.sceneId && (
                        <button
                          type="button"
                          onClick={() => onJumpToScene(issue.sceneId!)}
                          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-cyan-500/40 bg-cyan-500/12 px-3 py-1.5 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-500/20 dark:text-cyan-200"
                        >
                          <span>Jump to Scene</span>
                          <ArrowRight className="h-3 w-3 rtl:rotate-180" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
