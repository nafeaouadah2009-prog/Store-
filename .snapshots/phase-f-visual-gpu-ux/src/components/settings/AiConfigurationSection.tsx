import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ContentLanguage, UserSettings } from '../../types/creatorflow';
import {
  DEFAULT_AI_SETTINGS,
  type AiContextScope,
  type AiModelId,
  type AiProviderStatus,
  type AiUsageRecord,
} from '../../types/ai';
import { aggregateLocalUsageRecords } from '../../services/aiClientService';
import { AI_TONE_PRESETS } from '../../services/aiToolkitRegistry';
import { STUDIO_TOKENS } from '../../styles/designTokens';

interface AiConfigurationSectionProps {
  formState: UserSettings;
  onChangeFormState: (updater: (prev: UserSettings) => UserSettings) => void;
  aiProviderStatus: AiProviderStatus | null;
  aiUsageRecords: AiUsageRecord[];
  onRefreshAiStatus?: () => void;
}

export const AiConfigurationSection: React.FC<AiConfigurationSectionProps> = ({
  formState,
  onChangeFormState,
  aiProviderStatus,
  aiUsageRecords,
  onRefreshAiStatus,
}) => {
  const aiConfig = formState.ai || DEFAULT_AI_SETTINGS;
  const localUsage = aggregateLocalUsageRecords(aiUsageRecords);
  const serverUsage = aiProviderStatus?.sessionUsage;
  const remainingRate = aiProviderStatus?.rateLimit.remainingThisMinute ?? null;
  const maxRate = aiProviderStatus?.rateLimit.maxRequestsPerMinute ?? 30;
  const lowQuotaWarning = remainingRate !== null && remainingRate <= 5;

  const updateAiConfig = (patch: Partial<typeof aiConfig>) => {
    onChangeFormState((prev) => ({
      ...prev,
      ai: {
        ...(prev.ai || DEFAULT_AI_SETTINGS),
        ...patch,
      },
    }));
  };

  const toggleDefaultScope = (key: keyof AiContextScope) => {
    updateAiConfig({
      defaultContextScope: {
        ...aiConfig.defaultContextScope,
        [key]: !aiConfig.defaultContextScope[key],
      },
    });
  };

  const availableModels =
    aiProviderStatus?.availableModels && aiProviderStatus.availableModels.length > 0
      ? aiProviderStatus.availableModels
      : [
          {
            id: 'gemini-3.1-flash-lite' as AiModelId,
            label: 'Gemini 3.1 Flash-Lite (Fast Default)',
            description: 'Fast structured generation and chat',
          },
          {
            id: 'gemini-4-hydrogen' as AiModelId,
            label: 'Gemini 4 Hydrogen (Standard)',
            description: 'Deeper reasoning and long-form scripting',
          },
        ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-4">
        <div>
          <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
            AI Configuration &amp; Usage
          </h3>
          <p className="text-xs text-[var(--cf-text-muted)] mt-0.5">
            Inspect live server-side AI availability, configure response style, language, and project context defaults. Server secrets are never exposed to the browser.
          </p>
        </div>
        {onRefreshAiStatus && (
          <button type="button" onClick={onRefreshAiStatus} className={STUDIO_TOKENS.btnSecondary}>
            <RefreshCw className="h-3.5 w-3.5 text-[var(--cf-accent-text)]" />
            <span>Check Server Status</span>
          </button>
        )}
      </div>

      {/* Live Server Configuration Banner */}
      <div
        className={`rounded-[var(--cf-radius-md)] border p-4 space-y-2.5 ${
          aiProviderStatus?.configured
            ? 'border-[var(--cf-success-border)] bg-[var(--cf-success-soft)]'
            : 'border-[var(--cf-warning-border)] bg-[var(--cf-warning-soft)]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
            {aiProviderStatus?.configured ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--cf-success)]" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-[var(--cf-warning)]" />
            )}
            <span>
              Provider: {aiProviderStatus?.provider || 'Google Gemini'} —{' '}
              {aiProviderStatus === null
                ? 'Checking server...'
                : aiProviderStatus.configured
                ? 'Available (Server-Side Key Configured)'
                : aiProviderStatus.configurationNote?.includes('VITE_API_BASE_URL')
                ? 'Backend URL Not Configured (VITE_API_BASE_URL)'
                : aiProviderStatus.configurationNote?.includes('offline')
                ? 'Offline — Connectivity Required'
                : 'API Key Missing on Server'}
            </span>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-[var(--cf-text-secondary)]">
            Prompt Registry v{aiProviderStatus?.promptRegistryVersion || '3.6.0'} ·{' '}
            {aiProviderStatus?.registeredToolCount ?? 20} Tools
          </span>
        </div>
        <p className="text-xs text-[var(--cf-text-secondary)] leading-relaxed">
          {aiProviderStatus?.configurationNote ||
            'Checking /api/ai/status for live server-side provider availability...'}
        </p>
        {lowQuotaWarning && (
          <p className="text-xs text-[var(--cf-warning-text)] font-medium">
            Rate-limit notice: {remainingRate} of {maxRate} requests remain in the current 1-minute window.
          </p>
        )}
        <div className="flex items-center gap-2 text-[11px] text-[var(--cf-text-muted)] pt-1">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--cf-accent-text)] shrink-0" />
          <span>
            <code className="font-mono text-[var(--cf-text-primary)]">GEMINI_API_KEY</code> stays strictly on the Node.js server and is never sent to or stored in browser storage.
          </span>
        </div>
      </div>

      {/* Genuine Usage Metrics (No Fake Quotas or Billing) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Tracked Requests</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
            {localUsage.totalRequests}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">
            {localUsage.chatRequests} chat · {localUsage.toolRequests} tools
          </div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Provider-Reported Tokens</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-accent-text)]">
            {(serverUsage?.verifiedTotalTokens || localUsage.verifiedTotalTokens).toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">Verified Gemini metadata</div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Estimated Tokens</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
            {(serverUsage?.estimatedTotalTokens || localUsage.estimatedTotalTokens).toLocaleString()}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">Fallback estimate only</div>
        </div>

        <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-3.5">
          <div className="text-[11px] text-[var(--cf-text-muted)]">Server Rate Limit</div>
          <div className="mt-1 text-lg font-semibold font-mono tabular-nums text-[var(--cf-text-primary)]">
            {remainingRate !== null ? `${remainingRate}/${maxRate}` : `—/${maxRate}`}
          </div>
          <div className="text-[11px] text-[var(--cf-text-muted)]">Requests left / min</div>
        </div>
      </div>

      {/* Model, Language, Tone & Response Style */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ai-model-select" className={STUDIO_TOKENS.labelField}>
            Preferred Server Model
          </label>
          <select
            id="ai-model-select"
            value={aiConfig.preferredModel}
            onChange={(e) => updateAiConfig({ preferredModel: e.target.value as AiModelId })}
            className={STUDIO_TOKENS.inputField}
          >
            {availableModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ai-default-lang" className={STUDIO_TOKENS.labelField}>
            Default AI Output Language
          </label>
          <select
            id="ai-default-lang"
            value={formState.defaults.defaultLanguage}
            onChange={(e) =>
              onChangeFormState((prev) => ({
                ...prev,
                defaults: {
                  ...prev.defaults,
                  defaultLanguage: e.target.value as ContentLanguage,
                },
              }))
            }
            className={STUDIO_TOKENS.inputField}
          >
            <option value="English">English</option>
            <option value="Arabic">Arabic (العربية)</option>
          </select>
        </div>

        <div>
          <label htmlFor="ai-tone-select" className={STUDIO_TOKENS.labelField}>
            Content Generation Tone
          </label>
          <select
            id="ai-tone-select"
            value={aiConfig.defaultTone}
            onChange={(e) => updateAiConfig({ defaultTone: e.target.value })}
            className={STUDIO_TOKENS.inputField}
          >
            {AI_TONE_PRESETS.map((tone) => (
              <option key={tone} value={tone}>
                {tone}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ai-style-select" className={STUDIO_TOKENS.labelField}>
            Response Verbosity &amp; Style
          </label>
          <select
            id="ai-style-select"
            value={aiConfig.responseLength || 'balanced'}
            onChange={(e) =>
              updateAiConfig({
                responseLength: e.target.value as 'concise' | 'balanced' | 'detailed',
              })
            }
            className={STUDIO_TOKENS.inputField}
          >
            <option value="concise">Concise &amp; Actionable</option>
            <option value="balanced">Balanced Studio Guidance</option>
            <option value="detailed">Detailed Deep-Dive</option>
          </select>
        </div>
      </div>

      {/* Default AI Context Scope */}
      <div className="rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--cf-text-primary)]">
          <Sparkles className="h-4 w-4 text-[var(--cf-accent-text)]" />
          <span>Default Project Context Shared with AI Tools</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(
            [
              { key: 'includeProjectOverview', label: 'Project Overview & Goal' },
              { key: 'includeScript', label: 'Current Script Draft' },
              { key: 'includeScenes', label: 'Video Studio Scenes' },
              { key: 'includeDesign', label: 'Design Concept Metadata' },
              { key: 'includePublishPlan', label: 'Publish & Caption Draft' },
            ] as Array<{ key: keyof AiContextScope; label: string }>
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-3 p-3 min-h-[44px] rounded-[var(--cf-radius-sm)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] hover:border-[var(--cf-border-default)] transition-colors cursor-pointer"
            >
              <span className="text-xs text-[var(--cf-text-primary)]">{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(aiConfig.defaultContextScope[item.key])}
                onChange={() => toggleDefaultScope(item.key)}
                className="h-4 w-4 accent-[var(--cf-primary)] cursor-pointer shrink-0"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
