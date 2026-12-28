import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  Send,
  Shield,
  Sparkles,
} from 'lucide-react';
import type {
  CreatorCampaign,
  CreatorTask,
  KnowledgeNote,
  Project,
  ReviewContentItem,
  StudioScript,
  UserSettings,
  WorkflowAutomation,
} from '../../types/creatorflow';
import type {
  AiProductivityAssistRequest,
  AiProductivityAssistResponse,
} from '../../types/ai';
import {
  SMART_ASSISTANT_PRESETS,
  buildProductivityAssistantContext,
} from '../../utils/productivityUtils';
import { requestAiProductivityAssistant } from '../../services/aiClientService';
import { Alert } from '../ui/FeedbackPrimitives';
import { StatusBadge } from '../ui/DataDisplay';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

interface SmartProductivityAssistantSectionProps {
  settings: UserSettings;
  tasks: CreatorTask[];
  projects: Project[];
  reviewItems: ReviewContentItem[];
  campaigns: CreatorCampaign[];
  scripts: StudioScript[];
  workflows: WorkflowAutomation[];
  knowledgeNotes: KnowledgeNote[];
  onConfirmSuggestedAction: (
    action: AiProductivityAssistResponse['suggestedActions'][number]
  ) => void;
}

export const SmartProductivityAssistantSection: React.FC<
  SmartProductivityAssistantSectionProps
> = ({
  settings,
  tasks,
  projects,
  reviewItems,
  campaigns,
  scripts,
  workflows,
  knowledgeNotes,
  onConfirmSuggestedAction,
}) => {
  const defaultAllowsContext =
    settings.privacy?.includeProjectContextInAiByDefault !== false;
  const [includeContext, setIncludeContext] =
    useState<boolean>(defaultAllowsContext);
  const [question, setQuestion] = useState('');
  const [activeIntent, setActiveIntent] =
    useState<NonNullable<AiProductivityAssistRequest['presetIntent']>>(
      'custom'
    );
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [response, setResponse] =
    useState<AiProductivityAssistResponse | null>(null);
  const [appliedActionIds, setAppliedActionIds] = useState<string[]>([]);

  const contextPayload = useMemo(
    () =>
      buildProductivityAssistantContext({
        settings,
        includeWorkspaceContextOverride: includeContext,
        tasks,
        projects,
        reviewItems,
        campaigns,
        scripts,
        workflows,
        knowledgeNotes,
      }),
    [
      settings,
      includeContext,
      tasks,
      projects,
      reviewItems,
      campaigns,
      scripts,
      workflows,
      knowledgeNotes,
    ]
  );

  const runAssistant = async (
    queryText: string,
    intent: NonNullable<AiProductivityAssistRequest['presetIntent']>
  ) => {
    if (!queryText.trim()) return;
    setErrorMsg(null);
    setIsLoading(true);
    setActiveIntent(intent);
    setQuestion(queryText);

    try {
      const res = await requestAiProductivityAssistant({
        question: queryText.trim(),
        presetIntent: intent,
        language:
          settings.localization?.language === 'ar-SA' ? 'Arabic' : 'English',
        contextIncluded: contextPayload.contextIncluded,
        contextSummary: contextPayload.contextSummary,
        model: settings.ai?.preferredModel,
      });
      setResponse(res);
      setAppliedActionIds([]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Smart Productivity Assistant request failed.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const pendingActionsCount = response
    ? response.suggestedActions.filter((a) => !appliedActionIds.includes(a.id))
        .length
    : 0;

  return (
    <div data-cf-ui="true" className="space-y-5">
      {/* Privacy & Context Transparency Banner */}
      <div
        className={`${SURFACE_TOKENS.card} p-4 flex flex-wrap items-center justify-between gap-3`}
      >
        <div className="flex items-start gap-2.5 max-w-2xl">
          <Shield
            className="h-4 w-4 text-[var(--cf-primary)] shrink-0 mt-0.5"
            strokeWidth={ICON_STROKE_WIDTH}
          />
          <div className="text-xs">
            <div className="font-semibold text-[var(--cf-text-primary)]">
              Privacy-Aware Workspace Context (Honors Settings Center)
            </div>
            <p className="text-[var(--cf-text-muted)] mt-0.5">
              {contextPayload.privacyNotice}
            </p>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--cf-text-primary)] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={includeContext}
            onChange={(e) => setIncludeContext(e.target.checked)}
          />
          <span>Share workspace summary with Gemini</span>
        </label>
      </div>

      {/* Step 1: Available Assistant Prompts & Custom Query */}
      <div className={`${SURFACE_TOKENS.card} p-4 sm:p-5 space-y-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={STUDIO_TOKENS.sectionTitle}>
              Available Analysis Prompts
            </h3>
            <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
              Select a preset or ask a custom question. Suggestions are read-only until you explicitly confirm an action.
            </p>
          </div>
          <StatusBadge label="Human-confirmed execution" tone="info" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {SMART_ASSISTANT_PRESETS.map((preset) => {
            const selected = activeIntent === preset.id && Boolean(response);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isLoading}
                onClick={() => runAssistant(preset.question, preset.id)}
                className={`text-start rounded-[var(--cf-radius-md)] border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 min-h-[40px] ${
                  selected
                    ? 'border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] font-semibold'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] hover:border-[var(--cf-border-default)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Custom Question Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAssistant(question, 'custom');
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your tasks, schedule, stalled projects, campaigns, or workflow bottlenecks..."
            className={`flex-1 ${STUDIO_TOKENS.inputField} text-xs`}
          />
          <button
            type="submit"
            disabled={isLoading || !question.trim()}
            className={STUDIO_TOKENS.btnPrimary}
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            )}
            <span>Ask Assistant</span>
          </button>
        </form>

        {errorMsg && (
          <Alert
            tone="danger"
            description={errorMsg}
            onDismiss={() => setErrorMsg(null)}
          />
        )}
      </div>

      {/* Step 2: Suggestions & Confirmed Execution Results */}
      {response ? (
        <div className={`${SURFACE_TOKENS.card} p-5 space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cf-border-subtle)] pb-3">
            <div className="flex items-center gap-2">
              <Sparkles
                className="h-4 w-4 text-[var(--cf-primary)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
              <h3 className={STUDIO_TOKENS.sectionTitle}>
                AI Suggestion &amp; Analysis
              </h3>
              <StatusBadge label="Suggestion" tone="warning" showDefaultIcon={false} />
            </div>
            <span className="text-[11px] font-mono tabular-nums text-[var(--cf-text-muted)]">
              {response.provider} · {response.model} · {response.latencyMs}ms
            </span>
          </div>

          <div className="text-sm text-[var(--cf-text-primary)] whitespace-pre-wrap leading-relaxed">
            {response.answer}
          </div>

          {response.priorities.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[var(--cf-text-secondary)]">
                Grounded Priorities &amp; Explanations
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {response.priorities.map((p, idx) => (
                  <div
                    key={idx}
                    className={`${SURFACE_TOKENS.cardInset} p-3.5 space-y-1`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                        {p.title}
                      </span>
                      {p.effortEstimate && (
                        <span className="text-[11px] font-mono text-[var(--cf-primary-text)] shrink-0">
                          {p.effortEstimate}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--cf-text-muted)]">
                      {p.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {response.suggestedActions.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--cf-text-secondary)]">
                  Proposed Actions — Nothing Changes Until You Confirm
                </span>
                <div className="flex items-center gap-1.5">
                  <StatusBadge
                    label={`${pendingActionsCount} pending`}
                    tone="warning"
                    showDefaultIcon={false}
                  />
                  <StatusBadge
                    label={`${appliedActionIds.length} executed`}
                    tone="success"
                    showDefaultIcon={false}
                  />
                </div>
              </div>
              <div className="space-y-2">
                {response.suggestedActions.map((act) => {
                  const applied = appliedActionIds.includes(act.id);
                  return (
                    <div
                      key={act.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--cf-radius-md)] border px-3.5 py-3 ${
                        applied
                          ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[var(--cf-text-primary)]">
                            {act.title}
                          </span>
                          <StatusBadge
                            label={applied ? 'Executed in workspace' : 'Awaiting confirmation'}
                            tone={applied ? 'success' : 'neutral'}
                            showDefaultIcon={false}
                          />
                        </div>
                        <div className="text-[11px] text-[var(--cf-text-muted)]">
                          {act.description}
                          {act.dueDate ? ` · Due ${act.dueDate}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={applied}
                        onClick={() => {
                          onConfirmSuggestedAction(act);
                          setAppliedActionIds((prev) => [...prev, act.id]);
                        }}
                        className={
                          applied
                            ? `${STUDIO_TOKENS.btnSecondary} min-h-[34px] px-3 py-1`
                            : `${STUDIO_TOKENS.btnPrimary} min-h-[34px] px-3 py-1`
                        }
                      >
                        {applied ? (
                          <>
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-[var(--cf-success)]"
                              strokeWidth={ICON_STROKE_WIDTH}
                            />
                            <span>Confirmed</span>
                          </>
                        ) : (
                          <>
                            <Plus
                              className="h-3.5 w-3.5"
                              strokeWidth={ICON_STROKE_WIDTH}
                            />
                            <span>Confirm &amp; Apply</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {response.assumptionsAndLimits.length > 0 && (
            <div className={`${SURFACE_TOKENS.cardInset} p-3.5 text-xs text-[var(--cf-text-muted)] space-y-1`}>
              <div className="font-semibold text-[var(--cf-text-primary)]">
                Assumptions &amp; Data Limits
              </div>
              {response.assumptionsAndLimits.map((note, idx) => (
                <div key={idx}>• {note}</div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[var(--cf-text-muted)]">
            {response.disclaimer}
          </p>
        </div>
      ) : (
        <div className={`${SURFACE_TOKENS.card} p-10 text-center`}>
          <Sparkles
            className="h-7 w-7 text-[var(--cf-text-muted)] mx-auto mb-2"
            strokeWidth={ICON_STROKE_WIDTH}
          />
          <p className="text-xs text-[var(--cf-text-muted)]">
            Select one of the 9 creator intelligence prompts above or type a custom question to analyze your real workspace state with Gemini.
          </p>
        </div>
      )}
    </div>
  );
};
