import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Layers,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { getNicheLabel, getV2Copy } from '../i18n';
import type { V2CreatorProfile, V2Idea, V2IdeaStatus } from '../types';

interface MyFlowScreenProps {
  profile: V2CreatorProfile;
  ideas: V2Idea[];
  onGoToSpark: () => void;
  onOpenCopilot: (idea?: V2Idea | null) => void;
  onUpdateIdeaStatus: (id: string, nextStatus: V2IdeaStatus) => void;
  onUpdateIdeaNotes: (id: string, notes: string) => void;
  onDeleteIdea: (id: string) => void;
}

type FlowFilter = 'All' | V2IdeaStatus;

const NEXT_STATUS_MAP: Record<V2IdeaStatus, V2IdeaStatus> = {
  Building: 'Ready',
  Ready: 'Posted',
  Posted: 'Building',
};

export const MyFlowScreen: React.FC<MyFlowScreenProps> = ({
  profile,
  ideas,
  onGoToSpark,
  onOpenCopilot,
  onUpdateIdeaStatus,
  onUpdateIdeaNotes,
  onDeleteIdea,
}) => {
  const copy = getV2Copy(profile.language);
  const [filter, setFilter] = useState<FlowFilter>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filterTabs: Array<{ id: FlowFilter; label: string }> = [
    { id: 'All', label: copy.flow.filterAll },
    { id: 'Building', label: copy.statuses.Building },
    { id: 'Ready', label: copy.statuses.Ready },
    { id: 'Posted', label: copy.statuses.Posted },
  ];

  const filteredIdeas = useMemo(() => {
    if (filter === 'All') return ideas;
    return ideas.filter((item) => item.status === filter);
  }, [ideas, filter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#F5F6FA] tracking-tight truncate">
            {copy.flow.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#8E92A4] mt-0.5 truncate">
            {copy.flow.subtitle}
          </p>
        </div>

        <AiAssistButton language={profile.language} onClick={() => onOpenCopilot(null)} />
      </header>

      {/* Filter Segmented Bar */}
      <div
        role="tablist"
        aria-label={copy.flow.title}
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`min-h-[44px] px-4 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                  : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Empty State vs List */}
      {ideas.length === 0 ? (
        <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-7 sm:p-9 text-center space-y-5">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] text-[#FF5A36]">
            <Layers className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="space-y-2 max-w-sm mx-auto">
            <h2 className="text-lg font-bold text-[#F5F6FA]">
              {copy.flow.emptyTitle}
            </h2>
            <p className="text-sm text-[#8E92A4] leading-relaxed">
              {copy.flow.emptyBody}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToSpark}
            className="min-h-[46px] px-6 rounded-2xl cf-coral-cta text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Flame className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>{copy.flow.emptyCta}</span>
          </button>
        </section>
      ) : filteredIdeas.length === 0 ? (
        <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-6 text-center text-sm text-[#8E92A4]">
          {copy.flow.noFilterMatches}
        </section>
      ) : (
        <div className="space-y-3">
          {filteredIdeas.map((idea) => {
            const isExpanded = expandedId === idea.id;
            const isSuccessStage = idea.status === 'Ready' || idea.status === 'Posted';
            return (
              <article
                key={idea.id}
                className="rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : idea.id)}
                    className="min-w-0 flex-1 text-start cursor-pointer"
                  >
                    <h2 className="text-base font-semibold text-[#F5F6FA] leading-snug">
                      {idea.title}
                    </h2>
                    <p className="text-xs text-[#8E92A4] mt-1">
                      {[
                        copy.statuses[idea.status],
                        copy.platforms[idea.platform],
                        getNicheLabel(idea.niche, profile.language),
                      ].join(' · ')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateIdeaStatus(idea.id, NEXT_STATUS_MAP[idea.status])
                    }
                    title={copy.flow.advanceStatus}
                    className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                      isSuccessStage
                        ? 'bg-[rgba(34,197,94,0.14)] border-[rgba(34,197,94,0.34)] text-[#4ADE80]'
                        : 'bg-[#101219] border-[rgba(255,255,255,0.09)] text-[#F5F6FA] hover:border-[#FF5A36]'
                    }`}
                  >
                    {isSuccessStage ? (
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{copy.statuses[idea.status]}</span>
                  </button>
                </div>

                {idea.hook && (
                  <p className="text-sm text-[#C6C9D8] leading-relaxed">
                    {idea.hook}
                  </p>
                )}

                {isExpanded && (
                  <div className="pt-3 border-t border-[rgba(255,255,255,0.07)] space-y-3">
                    <textarea
                      rows={3}
                      value={idea.notes || ''}
                      onChange={(e) => onUpdateIdeaNotes(idea.id, e.target.value)}
                      placeholder={copy.flow.notesPlaceholder}
                      className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3.5 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCopilot(idea)}
                        className="min-h-[44px] px-4 rounded-2xl bg-[rgba(255,90,54,0.14)] border border-[rgba(255,90,54,0.34)] text-xs font-semibold text-[#FF8367] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>{copy.flow.askAi}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteIdea(idea.id)}
                        className="min-h-[44px] px-3.5 rounded-2xl text-xs font-medium text-[#8E92A4] hover:text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>{copy.flow.deleteIdea}</span>
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
