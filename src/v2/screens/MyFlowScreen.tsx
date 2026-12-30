import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Layers,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { getV2Copy } from '../i18n';
import type {
  SparkIdea,
  SparkIdeaStatus,
  V2CreatorProfile,
} from '../types';

interface MyFlowScreenProps {
  profile: V2CreatorProfile;
  ideas: SparkIdea[];
  onGoToSpark: () => void;
  onSelectIdea: (id: string) => void;
  onCreateManualIdea: (title: string, hook: string) => void;
  onOpenCopilot: (idea?: SparkIdea | null) => void;
}

type FlowFilter = 'all' | SparkIdeaStatus;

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
  onSelectIdea,
  onCreateManualIdea,
  onOpenCopilot,
}) => {
  const copy = getV2Copy(profile.language);
  const [filter, setFilter] = useState<FlowFilter>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftHook, setDraftHook] = useState('');

  // Android hardware Back closes New Idea sheet cleanly
  useBackLayer(createOpen, () => setCreateOpen(false));

  useEffect(() => {
    if (!createOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCreateOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [createOpen]);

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
        (item.selectedHook || '').toLowerCase().includes(q) ||
        item.angle.toLowerCase().includes(q)
      );
    });
  }, [filter, ideas, searchQuery]);

  const handleSubmitNewIdea = (e: React.FormEvent) => {
    e.preventDefault();
    const title = draftTitle.trim();
    if (!title) return;
    const hook = draftHook.trim();
    setDraftTitle('');
    setDraftHook('');
    setCreateOpen(false);
    onCreateManualIdea(title, hook);
  };

  return (
    <div className="space-y-5">
      {/* Header: Row 1 has Title + Action Buttons; Row 2 has full-width wrapping subtitle */}
      <header className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h1 className="cf-heading text-xl sm:text-2xl font-bold text-[#F5F6FA] tracking-tight">
            {copy.flow.title}
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="min-h-[42px] px-3 rounded-2xl bg-[rgba(255,90,54,0.14)] border border-[rgba(255,90,54,0.34)] text-xs font-bold text-[#FF8367] hover:border-[#FF5A36] hover:text-[#F5F6FA] transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
              <span>{copy.flow.newIdeaBtn}</span>
            </button>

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
              className={`min-h-[42px] min-w-[42px] rounded-2xl border flex items-center justify-center transition-colors cursor-pointer ${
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

            <AiAssistButton
              language={profile.language}
              className="!min-h-[42px] !px-3"
              onClick={() => onOpenCopilot(null)}
            />
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#8E92A4] leading-relaxed">
          {copy.flow.subtitle}
        </p>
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
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onGoToSpark}
              className="min-h-[46px] px-6 rounded-2xl cf-coral-cta text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Flame className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>{copy.flow.emptyCta}</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="min-h-[46px] px-5 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.1)] text-sm font-semibold text-[#F5F6FA] hover:border-[#FF5A36] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#FF5A36]" strokeWidth={2} aria-hidden="true" />
              <span>{copy.flow.newIdeaBtn}</span>
            </button>
          </div>
        </section>
      ) : filteredIdeas.length === 0 ? (
        <section className="rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-6 text-center text-sm text-[#8E92A4]">
          {searchQuery.trim() ? copy.flow.noSearchMatches : copy.flow.noFilterMatches}
        </section>
      ) : (
        <div className="space-y-3">
          {filteredIdeas.map((idea) => {
            const isSuccessStage = idea.status === 'ready' || idea.status === 'posted';
            const totalShots = idea.shots?.length ?? 0;
            const doneShots = idea.shots?.filter((s) => s.done).length ?? 0;
            const hookLine = (idea.selectedHook || idea.hookPreview || '').trim();

            return (
              <button
                key={idea.id}
                type="button"
                onClick={() => onSelectIdea(idea.id)}
                className="w-full text-start rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] hover:border-[#FF5A36] p-4 sm:p-5 transition-colors cursor-pointer block space-y-2.5"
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

                {hookLine && (
                  <p className="text-xs text-[#C6C9D8] line-clamp-1">
                    {hookLine}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 text-xs text-[#8E92A4]">
                  <span className="truncate">
                    {[
                      copy.formats[idea.format],
                      copy.flow.secondsShort(idea.estimatedSeconds),
                      copy.platforms[idea.platform],
                      totalShots > 0 ? copy.flow.shotsDoneLabel(doneShots, totalShots) : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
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

      {/* Quick Manual Idea Creation Sheet */}
      {createOpen && (
        <div
          dir={copy.dir}
          role="dialog"
          aria-modal="true"
          aria-label={copy.flow.newIdeaTitle}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[rgba(5,6,10,0.74)] backdrop-blur-sm"
        >
          <form
            onSubmit={handleSubmitNewIdea}
            className="w-full max-w-lg bg-[#161821] border-t sm:border border-[rgba(255,255,255,0.08)] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl cf-safe-bottom"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#F5F6FA]">
                {copy.flow.newIdeaTitle}
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label={copy.flow.newIdeaCancel}
                className="min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer"
              >
                <X className="h-5 w-5" strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="flow-new-idea-title"
                className="block text-xs font-semibold text-[#C6C9D8]"
              >
                {copy.flow.newIdeaTitleLabel}
              </label>
              <input
                id="flow-new-idea-title"
                type="text"
                autoFocus
                required
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder={copy.flow.newIdeaTitlePlaceholder}
                className="w-full min-h-[46px] rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] px-4 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="flow-new-idea-hook"
                className="block text-xs font-semibold text-[#C6C9D8]"
              >
                {copy.flow.newIdeaHookLabel}
              </label>
              <textarea
                id="flow-new-idea-hook"
                rows={2}
                value={draftHook}
                onChange={(e) => setDraftHook(e.target.value)}
                placeholder={copy.flow.newIdeaHookPlaceholder}
                className="w-full rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] p-3.5 text-sm text-[#F5F6FA] placeholder:text-[#8E92A4] focus:border-[#FF5A36] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="min-h-[48px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-bold text-[#8E92A4] hover:text-[#F5F6FA] cursor-pointer"
              >
                {copy.flow.newIdeaCancel}
              </button>
              <button
                type="submit"
                disabled={!draftTitle.trim()}
                className="flex-1 min-h-[48px] rounded-2xl cf-coral-cta text-sm font-bold disabled:opacity-45 cursor-pointer"
              >
                {copy.flow.newIdeaCreateBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
