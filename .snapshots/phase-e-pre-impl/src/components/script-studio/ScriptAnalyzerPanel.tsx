import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Loader2,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type {
  ScriptAnalysisReport,
  StudioScript,
} from '../../types/creatorflow';
import type { AiModelId, AiProjectContextPayload } from '../../types/ai';
import { analyzeAiScript } from '../../services/aiClientService';
import { computeTotalSceneDurationSec } from '../../utils/scriptStudioUtils';

interface ScriptAnalyzerPanelProps {
  script: StudioScript;
  preferredModel: AiModelId;
  projectContext?: AiProjectContextPayload | null;
  onSaveAnalysisReport: (report: ScriptAnalysisReport) => void;
  onApplySectionSuggestion: (sectionTitle: string, suggestedRewrite: string) => void;
}

export const ScriptAnalyzerPanel: React.FC<ScriptAnalyzerPanelProps> = ({
  script,
  preferredModel,
  projectContext,
  onSaveAnalysisReport,
  onApplySectionSuggestion,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [appliedTitles, setAppliedTitles] = useState<Record<string, boolean>>({});

  const report = script.lastAnalysis || null;

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setAppliedTitles({});
    try {
      const res = await analyzeAiScript({
        scriptTitle: script.title,
        scriptFormat: script.scriptType,
        platform: script.platform,
        targetAudience: script.targetAudience || undefined,
        objective: script.objective || undefined,
        tone: script.tone || undefined,
        language: script.language,
        targetDurationSec: script.estimatedDurationSec,
        sections: [...script.sections]
          .sort((a, b) => a.order - b.order)
          .map((s) => ({
            title: s.title,
            type: s.type,
            content: s.content,
            onScreenText: s.onScreenText,
            visualDirections: s.visualDirections,
          })),
        scenesCount: script.scenes.length,
        totalSceneDurationSec: computeTotalSceneDurationSec(script.scenes),
        cta: script.cta || undefined,
        projectContext,
        model: preferredModel,
      });

      const savedReport: ScriptAnalysisReport = {
        analyzedAt: new Date().toLocaleString([], {
          year: 'numeric',
          month: 'short',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
        overallScore: res.overallScore,
        summary: res.summary,
        criteria: res.criteria,
        strengths: res.strengths,
        weaknesses: res.weaknesses,
        improvementSuggestions: res.improvementSuggestions,
        sectionsNeedingAttention: res.sectionsNeedingAttention,
        structuralSuggestions: res.structuralSuggestions,
        missingInformation: res.missingInformation,
        productionConsiderations: res.productionConsiderations,
        disclaimer: res.disclaimer,
        modelUsed: res.model,
      };
      onSaveAnalysisReport(savedReport);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Script analysis failed. Please retry.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-4 min-w-0">
      <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-[var(--cf-text-primary)] flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[var(--cf-primary)]" />
            AI Script Analyzer (13 Editorial Criteria)
          </h2>
          <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
            Evaluate clarity, pacing, structure, readability, CTA, platform fit, and production feasibility with individual 1-click rewrite suggestions.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunAnalysis}
          disabled={isAnalyzing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-bold text-white disabled:opacity-60 shrink-0 shadow-sm cursor-pointer"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing Script...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              {report ? 'Re-Analyze Script' : 'Analyze Current Script'}
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!report ? (
        <div className="rounded-2xl border border-dashed border-[var(--cf-border-strong)] bg-[var(--cf-bg-elevated)] p-8 text-center space-y-2">
          <ClipboardCheck className="w-8 h-8 text-[var(--cf-text-muted)] mx-auto" />
          <div className="text-sm font-semibold text-[var(--cf-text-primary)]">No analysis run yet</div>
          <p className="text-xs text-[var(--cf-text-muted)] max-w-md mx-auto">
            Click &ldquo;Analyze Current Script&rdquo; to receive candid qualitative feedback across 13 writing and production criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Honest Qualitative Disclaimer */}
          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-3 flex items-start gap-2.5 text-xs text-cyan-900 dark:text-cyan-100">
            <Info className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0 mt-0.5" />
            <span>{report.disclaimer}</span>
          </div>

          {/* Summary & Overall Score */}
          <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div className="space-y-1">
              <div className="text-xs text-[var(--cf-text-muted)]">
                Analyzed {report.analyzedAt} {report.modelUsed ? `· ${report.modelUsed}` : ''}
              </div>
              <p className="text-sm text-[var(--cf-text-primary)] leading-relaxed">{report.summary}</p>
            </div>
            <div className="shrink-0 rounded-2xl border border-[var(--cf-primary)]/30 bg-[var(--cf-primary-soft)] px-5 py-3 text-center">
              <div className="text-[10px] uppercase tracking-wider text-[var(--cf-primary)] font-semibold">
                Editorial Score
              </div>
              <div className="text-2xl font-extrabold text-[var(--cf-text-primary)]">
                {report.overallScore.toFixed(1)}
                <span className="text-xs font-normal text-[var(--cf-text-muted)]"> / 5.0</span>
              </div>
            </div>
          </div>

          {/* 13 Criteria Grid */}
          <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">13-Criterion Breakdown</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.criteria.map((c) => {
                const pct = Math.round((c.score / 5) * 100);
                const barColor =
                  c.score >= 4
                    ? 'bg-emerald-500'
                    : c.score === 3
                      ? 'bg-amber-500'
                      : 'bg-rose-500';
                return (
                  <div
                    key={c.key}
                    className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--cf-text-primary)]">{c.label}</span>
                      <span className="font-mono font-semibold text-[var(--cf-primary)]">{c.score}/5</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--cf-border-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[var(--cf-text-muted)] leading-relaxed">
                      {c.assessment}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sections Needing Attention with Individual 1-Click Apply */}
          {report.sectionsNeedingAttention.length > 0 && (
            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-3 shadow-sm">
              <h3 className="text-sm font-semibold text-[var(--cf-text-primary)]">
                Specific Sections Needing Attention ({report.sectionsNeedingAttention.length})
              </h3>
              <div className="space-y-2.5">
                {report.sectionsNeedingAttention.map((sec, idx) => {
                  const wasApplied = Boolean(appliedTitles[sec.sectionTitle]);
                  return (
                    <div
                      key={`${sec.sectionTitle}-${idx}`}
                      className="rounded-xl border border-amber-500/25 bg-[var(--cf-bg-inset)] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-700 dark:text-amber-200">
                          {sec.sectionTitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onApplySectionSuggestion(
                              sec.sectionTitle,
                              sec.suggestedRewrite
                            );
                            setAppliedTitles((prev) => ({
                              ...prev,
                              [sec.sectionTitle]: true,
                            }));
                          }}
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            wasApplied
                              ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-200'
                              : 'bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-white'
                          }`}
                        >
                          {wasApplied ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Applied (Backup Saved)
                            </>
                          ) : (
                            <>
                              <ArrowRightCircle className="w-3.5 h-3.5" />
                              Apply Suggested Rewrite
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-[var(--cf-text-muted)]">
                        <strong className="text-[var(--cf-text-secondary)]">Issue:</strong> {sec.issue}
                      </p>
                      <div className="rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] p-2.5 text-xs text-[var(--cf-text-primary)] whitespace-pre-wrap">
                        {sec.suggestedRewrite}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Strengths / Weaknesses / Structural / Missing / Production */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-2 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Strengths
              </h3>
              <ul className="list-disc ps-4 space-y-1 text-xs text-[var(--cf-text-secondary)]">
                {report.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-2 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Weaknesses
              </h3>
              <ul className="list-disc ps-4 space-y-1 text-xs text-[var(--cf-text-secondary)]">
                {report.weaknesses.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-2 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                Actionable Improvements & Structural Suggestions
              </h3>
              <ul className="list-disc ps-4 space-y-1 text-xs text-[var(--cf-text-secondary)]">
                {[...report.improvementSuggestions, ...report.structuralSuggestions].map(
                  (item, i) => (
                    <li key={i}>{item}</li>
                  )
                )}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-2 shadow-sm">
              <h3 className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                Missing Info & Production Considerations
              </h3>
              <ul className="list-disc ps-4 space-y-1 text-xs text-[var(--cf-text-secondary)]">
                {[...report.missingInformation, ...report.productionConsiderations].map(
                  (item, i) => (
                    <li key={i}>{item}</li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
