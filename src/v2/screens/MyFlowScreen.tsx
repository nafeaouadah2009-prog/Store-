import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { getNicheLabel, getV2Copy } from '../i18n';
import type {
  SparkIdea,
  SparkIdeaStatus,
  V2CreatorProfile,
} from '../types';

interface MyFlowScreenProps {
  profile: V2CreatorProfile;
  ideas: SparkIdea[];
  onGoToSpark: () => void;
  onOpenCopilot: (idea?: SparkIdea | null) => void;
  onUpdateIdeaStatus: (id: string, nextStatus: SparkIdeaStatus) => void;
  onUpdateIdeaNotes: (id: string, notes: string) => void;
  onDeleteIdea: (id: string) => void;
}

type FlowFilter = 'all' | SparkIdeaStatus;

const STATUS_OPTIONS: readonly SparkIdeaStatus[] = ['building', 'ready', 'posted'];

function formatRelativeDate(
  iso: string,
  language: 'ar' | 'en',
  copy: ReturnType<typeof getV2Copy>
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return copy.flow.todayLabel;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfItem = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfItem.getTime()) / 86_400_000
  );
  if (diffDays <= 0) return copy.flow.todayLabel;
  if (diffDays === 1) return copy.flow.yesterdayLabel;
  if (diffDays < 7) return copy.flow.daysAgoLabel(diffDays);
  return date.toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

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
  const [filter, setFilter] = useState<FlowFilter>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [phase3HintOpen, setPhase3HintOpen] = useState(false);

  const previewIdea = useMemo(
    () => ideas.find((item) => item.id === previewId) ?? null,
    [ideas, previewId]
  );

  // Android hardware Back closes Idea Preview bottom sheet cleanly
  useBackLayer(Boolean(previewIdea), () => {
    setPreviewId(null);
    setPhase3HintOpen(false);
  });

  useEffect(() => {
    if (!previewIdea) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewId(null);
        setPhase3HintOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [previewIdea]);

  const filterTabs: Array<{ id: FlowFilter; label: string }> = [
    { id: 'all', label: copy.flow.filterAll },
    { id: 'building', label: copy.statuses.building },
    { id: 'ready', label: copy.statuses.ready },
    { id: 'posted', label: copy.statuses.posted },
  ];

  const filteredIdeas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.hookPreview.toLowerCase().includes(q) ||
        item.angle.toLowerCase().includes(q)
      );
    });
  }, [filter, ideas, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#F5F6FA] tracking-tight truncate">
            {copy.flow.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#8E92A4] mt-0.5 truncate">
            {copy.flow.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                if (prev) setSearchQuery('');
                return !prev;
              });
            }}
            aria-label={copy.flow.searchToggleLabel}
            aria-pressed={searchOpen}
            className={`min-h-[44px] min-w-[44px] rounded-2xl border flex items-center justify-center transition-colors cursor-pointer ${
              searchOpen
                ? 'bg-[rgba(255,90,54,0.14)] border-[#FF5A36] text-[#F5F6FA]'
                : 'bg-[#161821] border-[rgba(255,255,255,0.09)] text-[#8E92A4] hover:text-[#F5F6FA]'
            }`}
          >
            {searchOpen ? (
              <X className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            )}
          </button>

          <AiAssistButton language={profile.language} onClick={() => onOpenCopilot(previewIdea)} />
        </div>
      </header>

      {/* Lightweight Collapsible Search Bar */}
      {searchOpen && (
        <div>
          <input
            type="search"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.flow.searchPlaceholder}
            className="w-full min-h-[46px] rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.09)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
          />
        </div>
      )}

      {/* Status Filter Pills */}
      <div
        role="tablist"
        aria-label={copy.flow.title}
        className="flex items-center gap-2 overflow-x-auto pb-0.5"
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
              className={`min-h-[42px] px-4 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[rgba(255,90,54,0.16)] border-[#FF5A36] text-[#F5F6FA]'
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
          {searchQuery.trim() ? copy.flow.noSearchMatches : copy.flow.noFilterMatches}
        </section>
      ) : (
        <div className="space-y-3">
          {filteredIdeas.map((idea) => {
            const isSuccessStage = idea.status === 'ready' || idea.status === 'posted';
            return (
              <button
                key={idea.id}
                type="button"
                onClick={() => {
                  setPhase3HintOpen(false);
                  setPreviewId(idea.id);
                }}
                className="w-full text-start rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] hover:border-[rgba(255,255,255,0.18)] p-4 sm:p-5 transition-colors cursor-pointer block space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-sm sm:text-base font-bold text-[#F5F6FA] leading-snug line-clamp-2 flex-1">
                    {idea.title}
                  </h2>

                  <span
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold shrink-0 ${
                      isSuccessStage
                        ? 'bg-[rgba(34,197,94,0.14)] text-[#4ADE80]'
                        : 'bg-[rgba(255,90,54,0.12)] text-[#FF8367]'
                    }`}
                  >
                    {isSuccessStage && (
                      <CheckCircle2 className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                    )}
                    <span>{copy.statuses[idea.status]}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-[#8E92A4]">
                  <span className="truncate">
                    {[
                      copy.formats[idea.format],
                      copy.flow.secondsShort(idea.estimatedSeconds),
                      copy.platforms[idea.platform],
                    ].join(' · ')}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatRelativeDate(idea.updatedAt, profile.language, copy)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Idea Preview Bottom Sheet */}
      {previewIdea && (
        <div
          dir={copy.dir}
          role="dialog"
          aria-modal="true"
          aria-label={previewIdea.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPreviewId(null);
              setPhase3HintOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.74)] backdrop-blur-sm"
        >
          <div className="w-full max-w-xl bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="pt-3 pb-1 flex justify-center sm:hidden" aria-hidden="true">
              <div className="w-10 h-1 rounded-full bg-[rgba(255,255,255,0.18)]" />
            </div>

            {/* Sheet Header */}
            <div className="px-5 pt-3 pb-3.5 border-b border-[rgba(255,255,255,0.07)] flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#8E92A4]">
                  <span className="font-semibold text-[#FF8367]">
                    {copy.formats[previewIdea.format]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                    <span>{copy.flow.secondsShort(previewIdea.estimatedSeconds)}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.platforms[previewIdea.platform]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{getNicheLabel(previewIdea.niche, profile.language)}</span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[#F5F6FA] leading-snug">
                  {previewIdea.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPreviewId(null);
                  setPhase3HintOpen(false);
                }}
                aria-label={copy.flow.closePreview}
                className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {/* Sheet Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 cf-safe-bottom">
              {previewIdea.hookPreview && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#8E92A4]">
                    {copy.flow.previewHookLabel}
                  </p>
                  <p className="rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3.5 text-sm text-[#F5F6FA] leading-relaxed">
                    {previewIdea.hookPreview}
                  </p>
                </div>
              )}

              {previewIdea.angle && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#8E92A4]">
                    {copy.flow.previewAngleLabel}
                  </p>
                  <p className="text-sm text-[#C6C9D8] leading-relaxed">
                    {previewIdea.angle}
                  </p>
                </div>
              )}

              {/* Status Switcher */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#8E92A4]">
                  {copy.flow.previewStatusLabel}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {STATUS_OPTIONS.map((statusOption) => {
                    const active = previewIdea.status === statusOption;
                    const isGreen = statusOption === 'ready' || statusOption === 'posted';
                    return (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => onUpdateIdeaStatus(previewIdea.id, statusOption)}
                        className={`min-h-[44px] rounded-2xl border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? isGreen
                              ? 'bg-[rgba(34,197,94,0.16)] border-[#22C55E] text-[#4ADE80]'
                              : 'bg-[rgba(255,90,54,0.16)] border-[#FF5A36] text-[#F5F6FA]'
                            : 'bg-[#101219] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
                        }`}
                      >
                        {copy.statuses[statusOption]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Production Notes */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#8E92A4]">
                  {copy.flow.previewNotesLabel}
                </label>
                <textarea
                  rows={2}
                  value={previewIdea.notes || ''}
                  onChange={(e) => onUpdateIdeaNotes(previewIdea.id, e.target.value)}
                  placeholder={copy.flow.notesPlaceholder}
                  className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.07)] p-3.5 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
                />
              </div>

              {phase3HintOpen && (
                <div className="rounded-2xl bg-[rgba(255,90,54,0.1)] border border-[rgba(255,90,54,0.28)] px-4 py-3 text-xs text-[#F5F6FA] leading-relaxed">
                  {copy.flow.previewPhase3Hint}
                </div>
              )}

              {/* Actions */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPhase3HintOpen(true)}
                  className="w-full min-h-[48px] rounded-2xl cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{copy.flow.previewContinueBtn}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" strokeWidth={2.2} aria-hidden="true" />
                </button>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = previewIdea;
                      setPreviewId(null);
                      setPhase3HintOpen(false);
                      onOpenCopilot(target);
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.09)] text-xs font-semibold text-[#F5F6FA] hover:border-[#FF5A36] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
                    <span>{copy.flow.askAi}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onDeleteIdea(previewIdea.id);
                      setPreviewId(null);
                      setPhase3HintOpen(false);
                    }}
                    className="min-h-[44px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#FCA5A5] hover:border-[rgba(239,68,68,0.45)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{copy.flow.deleteIdea}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
