import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  FolderKanban,
  ShieldCheck,
} from 'lucide-react';
import type {
  IdeaItem,
  MediaAsset,
  PlannerItem,
  Project,
} from '../../types/creatorflow';
import type { AiContextScope } from '../../types/ai';
import { buildScopedProjectContext } from '../../services/aiContextBuilder';

interface AiContextSelectorProps {
  projects: Project[];
  selectedProjectId: string | null;
  onChangeProjectId: (projectId: string | null) => void;
  scope: AiContextScope;
  onChangeScope: (scope: AiContextScope) => void;
  ideas: IdeaItem[];
  plannerItems: PlannerItem[];
  mediaAssets: MediaAsset[];
  compact?: boolean;
}

const SCOPE_OPTIONS: Array<{
  key: keyof AiContextScope;
  label: string;
}> = [
  { key: 'includeBrief', label: 'Brief & Audience' },
  { key: 'includeScript', label: 'Script' },
  { key: 'includeScenes', label: 'Scenes' },
  { key: 'includePlanner', label: 'Planner' },
  { key: 'includeIdeas', label: 'Ideas' },
  { key: 'includeMediaMetadata', label: 'Media Metadata' },
];

export const AiContextSelector: React.FC<AiContextSelectorProps> = ({
  projects,
  selectedProjectId,
  onChangeProjectId,
  scope,
  onChangeScope,
  ideas,
  plannerItems,
  mediaAssets,
  compact = false,
}) => {
  const [expanded, setExpanded] = useState(false);

  const visibleProjects = projects.filter(
    (p) => !p.isArchived || p.id === selectedProjectId
  );
  const selectedProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId) || null
    : null;

  const built = buildScopedProjectContext({
    project: selectedProject,
    scope,
    ideas,
    plannerItems,
    mediaAssets,
  });

  const toggleScope = (key: keyof AiContextScope) => {
    onChangeScope({ ...scope, [key]: !scope[key] });
  };

  return (
    <div
      data-cf-ui="true"
      className="rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
          <FolderKanban
            className="h-3.5 w-3.5 text-[var(--cf-accent-text)] shrink-0"
            aria-hidden="true"
          />
          <label
            htmlFor={compact ? 'ai-ctx-select-compact' : 'ai-ctx-select'}
            className="text-[11px] font-medium text-[var(--cf-text-muted)] shrink-0"
          >
            Project Context:
          </label>
          <select
            id={compact ? 'ai-ctx-select-compact' : 'ai-ctx-select'}
            value={selectedProjectId ?? '__none__'}
            onChange={(e) =>
              onChangeProjectId(
                e.target.value === '__none__' ? null : e.target.value
              )
            }
            className="min-w-0 max-w-[240px] min-h-[36px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--cf-text-primary)] focus:border-[var(--cf-border-focus)] focus:outline-none"
          >
            <option value="__none__">None (General Creator AI)</option>
            {visibleProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.primaryPlatform})
              </option>
            ))}
          </select>
        </div>

        {selectedProject && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 min-h-[36px] rounded-lg border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--cf-text-secondary)] hover:border-[var(--cf-accent-border)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Scope ({built.includedSections.length})</span>
            {expanded ? (
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Transparent Context Status Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--cf-text-muted)]">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <ShieldCheck
            className="h-3.5 w-3.5 text-[var(--cf-success-text)] shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">
            {selectedProject
              ? `Sharing only "${selectedProject.title}": ${built.includedSections.join(', ')}`
              : 'No project data sent — general prompt only'}
          </span>
        </span>
        {selectedProject && (
          <span className="font-mono tabular-nums text-[var(--cf-text-muted)] shrink-0">
            ~{built.estimatedTokens} est. tokens
          </span>
        )}
      </div>

      {/* Granular Scope Toggles */}
      {selectedProject && expanded && (
        <div className="pt-2 border-t border-[var(--cf-border-subtle)] flex flex-wrap gap-2">
          {SCOPE_OPTIONS.map((opt) => {
            const checked = scope[opt.key];
            return (
              <label
                key={opt.key}
                className={`inline-flex items-center gap-1.5 min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] cursor-pointer transition-colors ${
                  checked
                    ? 'border-[var(--cf-accent-border)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleScope(opt.key)}
                  className="h-3.5 w-3.5 rounded border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] accent-[var(--cf-primary)]"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};
