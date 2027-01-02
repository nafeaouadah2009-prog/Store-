import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Flame,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import { AiAssistButton } from '../components/AiCopilotSheet';
import { RemixSheet } from '../components/RemixSheet';
import {
  SparkCardDeck,
  type SparkCardDeckHandle,
} from '../components/SparkCardDeck';
import { SparkSlotMachineModal } from '../components/SparkSlotMachineModal';
import { TwistIdeaSheet } from '../components/TwistIdeaSheet';
import { getV2Copy } from '../i18n';
import { generateSparkBatch } from '../services/sparkAiService';
import {
  SPARK_FORMAT_OPTIONS,
  type SparkFormat,
  type SparkIdea,
  type SparkStats,
  type V2CreatorProfile,
} from '../types';

interface SparkScreenProps {
  profile: V2CreatorProfile;
  sparkQueue: SparkIdea[];
  seenIdeaTitles: string[];
  sparkStats: SparkStats;
  onReplaceQueue: (ideas: SparkIdea[], seenTitlesToAdd?: string[]) => void;
  onAppendToQueue: (ideas: SparkIdea[], seenTitlesToAdd?: string[]) => void;
  onPrependToQueue: (idea: SparkIdea) => void;
  onUpdateQueuedIdea: (updated: SparkIdea) => void;
  onConsumeTopAndSave: (idea: SparkIdea) => void;
  onConsumeTopAsSkip: (idea: SparkIdea) => void;
  onRestoreSkippedIdea: (idea: SparkIdea) => void;
  onBuildAndOpen: (idea: SparkIdea) => void;
  onOpenIdea: (id: string) => void;
  onOpenCopilot: (idea?: SparkIdea | null) => void;
  onGoToFlow: () => void;
  onActiveTopCardChange?: (idea: SparkIdea | null) => void;
}

type FormatFilter = 'all' | SparkFormat;

export const SparkScreen: React.FC<SparkScreenProps> = ({
  profile,
  sparkQueue,
  seenIdeaTitles,
  sparkStats,
  onReplaceQueue,
  onAppendToQueue,
  onPrependToQueue,
  onUpdateQueuedIdea,
  onConsumeTopAndSave,
  onConsumeTopAsSkip,
  onRestoreSkippedIdea,
  onBuildAndOpen,
  onOpenIdea,
  onOpenCopilot,
  onGoToFlow,
  onActiveTopCardChange,
}) => {
  const copy = getV2Copy(profile.language);
  const deckRef = useRef<SparkCardDeckHandle>(null);

  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [fetching, setFetching] = useState(false);
  const [engineMode, setEngineMode] = useState<'ai' | 'fallback' | null>(null);
  const [lastSkippedIdea, setLastSkippedIdea] = useState<SparkIdea | null>(null);

  const [mixerOpen, setMixerOpen] = useState(false);
  const [remixOpen, setRemixOpen] = useState(false);
  const [twistOpen, setTwistOpen] = useState(false);

  const [savedToastIdeaId, setSavedToastIdeaId] = useState<string | null>(null);
  const [deckAddedToastMessage, setDeckAddedToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fetchingRef = useRef(false);
  const contextKeyRef = useRef(
    `${profile.language}|${profile.niche}|${profile.platform}|${profile.tone}`
  );

  const visibleCards = useMemo(() => {
    if (formatFilter === 'all') return sparkQueue;
    return sparkQueue.filter((item) => item.format === formatFilter);
  }, [formatFilter, sparkQueue]);

  const topCard = visibleCards[0] ?? null;

  useEffect(() => {
    onActiveTopCardChange?.(topCard);
  }, [onActiveTopCardChange, topCard]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const triggerSavedToast = useCallback((ideaId: string) => {
    setDeckAddedToastMessage(null);
    setSavedToastIdeaId(ideaId);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSavedToastIdeaId(null);
    }, 3600);
  }, []);

  const triggerDeckAddedToast = useCallback((message?: string) => {
    setSavedToastIdeaId(null);
    setDeckAddedToastMessage(message || copy.spark.addedToDeckToast);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setDeckAddedToastMessage(null);
    }, 2800);
  }, [copy.spark.addedToDeckToast]);

  const fetchBatch = useCallback(
    async (mode: 'replace' | 'append', filterOverride?: FormatFilter) => {
      if (fetchingRef.current) return;
      fetchingRef.current = true;
      setFetching(true);
      const activeFilter = filterOverride ?? formatFilter;
      try {
        const res = await generateSparkBatch(profile, {
          formatFilter: activeFilter,
          seenTitles: seenIdeaTitles,
          count: 5,
        });
        setEngineMode(res.mode);
        const newTitles = res.ideas.map((i) => i.title);
        if (mode === 'replace') {
          onReplaceQueue(res.ideas, newTitles);
        } else {
          onAppendToQueue(res.ideas, newTitles);
        }
      } finally {
        fetchingRef.current = false;
        setFetching(false);
      }
    },
    [formatFilter, onAppendToQueue, onReplaceQueue, profile, seenIdeaTitles]
  );

  // Refresh deck cleanly if creator changed niche, platform, tone, or language in Profile
  useEffect(() => {
    const nextKey = `${profile.language}|${profile.niche}|${profile.platform}|${profile.tone}`;
    if (contextKeyRef.current !== nextKey) {
      contextKeyRef.current = nextKey;
      setLastSkippedIdea(null);
      void fetchBatch('replace', formatFilter);
    }
  }, [
    fetchBatch,
    formatFilter,
    profile.language,
    profile.niche,
    profile.platform,
    profile.tone,
  ]);

  // Initial load or silent background prefetch when <= 2 cards remain
  useEffect(() => {
    if (visibleCards.length === 0) {
      void fetchBatch('append', formatFilter);
    } else if (visibleCards.length <= 2 && sparkQueue.length <= 3) {
      void fetchBatch('append', formatFilter);
    }
  }, [visibleCards.length, sparkQueue.length, formatFilter, fetchBatch]);

  const handleSelectFilter = (nextFilter: FormatFilter) => {
    setFormatFilter(nextFilter);
    if (nextFilter !== 'all') {
      const hasMatches = sparkQueue.some((item) => item.format === nextFilter);
      if (!hasMatches) {
        void fetchBatch('append', nextFilter);
      }
    }
  };

  const handleCommitRight = useCallback(
    (idea: SparkIdea) => {
      onConsumeTopAndSave(idea);
      triggerSavedToast(idea.id);
    },
    [onConsumeTopAndSave, triggerSavedToast]
  );

  const handleCommitLeft = useCallback(
    (idea: SparkIdea) => {
      setLastSkippedIdea(idea);
      onConsumeTopAsSkip(idea);
    },
    [onConsumeTopAsSkip]
  );

  const handleUndoSkip = () => {
    if (!lastSkippedIdea) return;
    onRestoreSkippedIdea(lastSkippedIdea);
    setLastSkippedIdea(null);
  };

  const filterChips: Array<{ id: FormatFilter; label: string }> = [
    { id: 'all', label: copy.formats.all },
    ...SPARK_FORMAT_OPTIONS.map((fmt) => ({
      id: fmt,
      label: copy.formats[fmt],
    })),
  ];

  return (
    <div className="space-y-4">
      {/* Clean Single-Row Top Header (fits 360px cleanly with zero truncation) */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <Zap className="h-5 w-5 text-[#FF5A36] shrink-0" strokeWidth={2.1} aria-hidden="true" />
            <h1 className="cf-heading text-lg font-extrabold text-[#F5F6FA] whitespace-nowrap">
              {copy.spark.sparkTitle}
            </h1>
          </div>
          <div
            aria-label={copy.profile.statsStreak}
            className="inline-flex items-center gap-1 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.08)] px-2.5 py-1 text-xs font-bold text-[#F5F6FA] shrink-0 tabular-nums"
          >
            <Flame className="h-3.5 w-3.5 text-[#FF5A36] shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>{copy.spark.streakLabel(sparkStats.streakCount)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMixerOpen(true)}
            className="min-h-[40px] px-2.5 sm:px-3 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.09)] text-[#F5F6FA] hover:border-[#FF5A36] transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#FF5A36] shrink-0" strokeWidth={1.85} aria-hidden="true" />
            <span>{copy.spark.mixerBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setRemixOpen(true)}
            className="min-h-[40px] px-2.5 sm:px-3 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.09)] text-[#F5F6FA] hover:border-[#FF5A36] transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#FF5A36] shrink-0" strokeWidth={1.85} aria-hidden="true" />
            <span>{copy.spark.remixBtn}</span>
          </button>

          <AiAssistButton
            language={profile.language}
            className="!min-h-[40px] !px-2.5 sm:!px-3"
            onClick={() => onOpenCopilot(topCard)}
          />
        </div>
      </header>

      {/* Thin Horizontal Format Filter Strip */}
      <div
        role="tablist"
        aria-label={copy.spark.filterAriaLabel}
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
      >
        {filterChips.map((chip) => {
          const active = formatFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectFilter(chip.id)}
              className={`min-h-[38px] px-3.5 rounded-2xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[rgba(255,90,54,0.16)] border-[#FF5A36] text-[#F5F6FA]'
                  : 'bg-[#161821] border-[rgba(255,255,255,0.07)] text-[#8E92A4] hover:text-[#F5F6FA]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Subtle Non-Intrusive Starter Mode Indicator Pill */}
      {engineMode === 'fallback' && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenCopilot(topCard)}
            className="min-h-[32px] px-3 rounded-xl bg-[#161821] border border-[rgba(255,255,255,0.08)] text-[11px] font-medium text-[#8E92A4] hover:text-[#F5F6FA] hover:border-[rgba(255,255,255,0.18)] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
            <span>{copy.spark.starterPill}</span>
          </button>

          <button
            type="button"
            disabled={fetching}
            onClick={() => void fetchBatch('replace', formatFilter)}
            aria-label={copy.spark.refreshBtn}
            className="min-h-[32px] px-2.5 rounded-xl text-[11px] font-medium text-[#8E92A4] hover:text-[#F5F6FA] inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw
              className={`h-3 w-3 ${fetching ? 'animate-spin' : ''}`}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{copy.spark.refreshBtn}</span>
          </button>
        </div>
      )}

      {/* Hero Center Stage: Swipeable Spark Deck */}
      <section className="pt-1">
        <SparkCardDeck
          ref={deckRef}
          cards={visibleCards}
          language={profile.language}
          loading={fetching}
          onCommitRight={handleCommitRight}
          onCommitLeft={handleCommitLeft}
          onRequestRefresh={() => void fetchBatch('replace', formatFilter)}
          onOpenRemix={() => setRemixOpen(true)}
        />
      </section>

      {/* Bottom Action Dock (Thumb Reach Above BottomNav) */}
      <section
        aria-label={copy.tabs.spark}
        className="pt-2 flex items-center justify-center gap-3 sm:gap-4"
      >
        <button
          type="button"
          onClick={handleUndoSkip}
          disabled={!lastSkippedIdea}
          aria-label={copy.spark.actionUndo}
          title={copy.spark.actionUndo}
          className="h-12 w-12 rounded-full bg-[#161821] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#8E92A4] hover:text-[#F5F6FA] disabled:opacity-35 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!topCard}
          onClick={() => deckRef.current?.swipe('left')}
          aria-label={copy.spark.actionSkip}
          title={copy.spark.actionSkip}
          className="h-14 w-14 rounded-full bg-[#161821] border border-[rgba(255,255,255,0.1)] flex items-center justify-center text-[#C6C9D8] hover:border-[rgba(255,255,255,0.28)] hover:text-[#F5F6FA] active:scale-95 disabled:opacity-40 transition-all cursor-pointer shrink-0"
        >
          <X className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!topCard}
          onClick={() => setTwistOpen(true)}
          aria-label={copy.spark.actionTwist}
          title={copy.spark.actionTwist}
          className="h-14 w-14 rounded-full bg-[#161821] border border-[rgba(255,90,54,0.34)] flex items-center justify-center text-[#FF8367] hover:border-[#FF5A36] active:scale-95 disabled:opacity-40 transition-all cursor-pointer shrink-0"
        >
          <Sparkles className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={!topCard}
          onClick={() => {
            if (!topCard) return;
            onBuildAndOpen(topCard);
          }}
          className="min-h-[56px] px-6 rounded-full cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-95 disabled:opacity-45 disabled:shadow-none transition-all cursor-pointer whitespace-nowrap"
        >
          <span>{copy.spark.actionBuild}</span>
          <ArrowRight className="h-4 w-4 rtl:rotate-180 shrink-0" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </section>

      {/* Actionable Toast after Right Swipe: Saved to My Flow + Open Builder CTA */}
      {savedToastIdeaId && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 inset-x-4 z-40 mx-auto max-w-md rounded-2xl bg-[#161821] border border-[rgba(34,197,94,0.4)] px-4 py-3 shadow-2xl flex items-center justify-between gap-2.5"
        >
          <span className="text-xs sm:text-sm font-semibold text-[#F5F6FA] truncate">
            {copy.spark.savedToast}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const targetId = savedToastIdeaId;
                setSavedToastIdeaId(null);
                onOpenIdea(targetId);
              }}
              className="min-h-[36px] px-3 rounded-xl bg-[rgba(34,197,94,0.16)] text-xs font-bold text-[#4ADE80] hover:bg-[rgba(34,197,94,0.25)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copy.spark.openBuilderCta}
            </button>
            <button
              type="button"
              onClick={() => {
                setSavedToastIdeaId(null);
                onGoToFlow();
              }}
              className="min-h-[36px] px-2.5 rounded-xl bg-[#101219] border border-[rgba(255,255,255,0.08)] text-xs font-semibold text-[#C6C9D8] hover:text-[#F5F6FA] transition-colors cursor-pointer whitespace-nowrap"
            >
              {copy.spark.viewToastCta}
            </button>
          </div>
        </div>
      )}

      {deckAddedToastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 inset-x-4 z-40 mx-auto max-w-md rounded-2xl bg-[#161821] border border-[rgba(255,90,54,0.38)] px-4 py-3 shadow-2xl text-xs sm:text-sm font-semibold text-[#F5F6FA]"
        >
          {deckAddedToastMessage}
        </div>
      )}

      {/* Spark Slot Machine Mixer Modal */}
      <SparkSlotMachineModal
        isOpen={mixerOpen}
        onClose={() => setMixerOpen(false)}
        profile={profile}
        onAddToDeck={(idea) => {
          onPrependToQueue(idea);
          triggerDeckAddedToast(copy.mixer.addedToDeckToast);
        }}
        onBuildNow={(idea) => {
          onBuildAndOpen(idea);
        }}
        onEngineModeDetected={(mode) => setEngineMode(mode)}
      />

      {/* Remix Mode Sheet */}
      <RemixSheet
        isOpen={remixOpen}
        onClose={() => setRemixOpen(false)}
        profile={profile}
        onSaveAndBuild={(idea) => {
          onBuildAndOpen(idea);
        }}
        onAddToDeck={(idea) => {
          onPrependToQueue(idea);
          triggerDeckAddedToast(copy.spark.addedToDeckToast);
        }}
        onEngineModeDetected={(mode) => setEngineMode(mode)}
      />

      {/* Twist Idea Sheet */}
      <TwistIdeaSheet
        isOpen={twistOpen}
        onClose={() => setTwistOpen(false)}
        idea={topCard}
        profile={profile}
        onApplyTwist={(twisted) => {
          onUpdateQueuedIdea(twisted);
        }}
        onEngineModeDetected={(mode) => setEngineMode(mode)}
      />
    </div>
  );
};
