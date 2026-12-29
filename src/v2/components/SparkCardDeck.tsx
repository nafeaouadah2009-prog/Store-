import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { Clock, Flame, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { getNicheLabel, getV2Copy } from '../i18n';
import type { SparkIdea, V2Language } from '../types';

export interface SparkCardDeckHandle {
  swipe: (direction: 'left' | 'right') => void;
}

interface SparkCardDeckProps {
  cards: SparkIdea[];
  language: V2Language;
  loading: boolean;
  onCommitRight: (idea: SparkIdea) => void;
  onCommitLeft: (idea: SparkIdea) => void;
  onRequestRefresh: () => void;
  onOpenRemix: () => void;
}

const SWIPE_THRESHOLD_PX = 92;

export const SparkCardDeck = forwardRef<SparkCardDeckHandle, SparkCardDeckProps>(
  (
    {
      cards,
      language,
      loading,
      onCommitRight,
      onCommitLeft,
      onRequestRefresh,
      onOpenRemix,
    },
    ref
  ) => {
    const copy = getV2Copy(language);
    const topCard = cards[0] ?? null;
    const nextCard = cards[1] ?? null;

    const cardRef = useRef<HTMLDivElement | null>(null);
    const buildStampRef = useRef<HTMLDivElement | null>(null);
    const skipStampRef = useRef<HTMLDivElement | null>(null);

    const dragRef = useRef({
      active: false,
      lockedHorizontal: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      dx: 0,
      dy: 0,
    });
    const committingIdRef = useRef<string | null>(null);
    const commitTimerRef = useRef<number | null>(null);

    const resetCardVisuals = useCallback((animated: boolean) => {
      const el = cardRef.current;
      if (el) {
        el.style.transition = animated
          ? 'transform 280ms cubic-bezier(0.22, 1.28, 0.36, 1), opacity 220ms ease'
          : 'none';
        el.style.transform = 'translate3d(0px, 0px, 0px) rotate(0deg)';
        el.style.opacity = '1';
      }
      if (buildStampRef.current) {
        buildStampRef.current.style.opacity = '0';
      }
      if (skipStampRef.current) {
        skipStampRef.current.style.opacity = '0';
      }
    }, []);

    useEffect(() => {
      committingIdRef.current = null;
      resetCardVisuals(false);
    }, [topCard?.id, resetCardVisuals]);

    useEffect(() => {
      return () => {
        if (commitTimerRef.current !== null) {
          window.clearTimeout(commitTimerRef.current);
        }
      };
    }, []);

    const performCommit = useCallback(
      (direction: 'left' | 'right') => {
        if (!topCard) return;
        if (committingIdRef.current === topCard.id) return;
        committingIdRef.current = topCard.id;

        try {
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(12);
          }
        } catch {
          // Safe no-op when vibration is unavailable
        }

        const el = cardRef.current;
        const flyX = direction === 'right' ? 420 : -420;
        const flyRot = direction === 'right' ? 16 : -16;

        if (buildStampRef.current) {
          buildStampRef.current.style.opacity = direction === 'right' ? '1' : '0';
        }
        if (skipStampRef.current) {
          skipStampRef.current.style.opacity = direction === 'left' ? '1' : '0';
        }

        if (el) {
          el.style.transition =
            'transform 210ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 200ms ease';
          el.style.transform = `translate3d(${flyX}px, 24px, 0px) rotate(${flyRot}deg)`;
          el.style.opacity = '0';
        }

        const committedIdea = topCard;
        if (commitTimerRef.current !== null) {
          window.clearTimeout(commitTimerRef.current);
        }
        commitTimerRef.current = window.setTimeout(() => {
          commitTimerRef.current = null;
          if (direction === 'right') {
            onCommitRight(committedIdea);
          } else {
            onCommitLeft(committedIdea);
          }
        }, 190);
      },
      [onCommitLeft, onCommitRight, topCard]
    );

    useImperativeHandle(
      ref,
      () => ({
        swipe: (direction: 'left' | 'right') => {
          performCommit(direction);
        },
      }),
      [performCommit]
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!topCard || committingIdRef.current) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      dragRef.current = {
        active: true,
        lockedHorizontal: false,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dx: 0,
        dy: 0,
      };
      if (cardRef.current) {
        cardRef.current.style.transition = 'none';
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      drag.dx = dx;
      drag.dy = dy;

      if (!drag.lockedHorizontal) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 0.9) {
          drag.lockedHorizontal = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore pointer capture rejection
          }
        } else {
          return;
        }
      }

      const el = cardRef.current;
      if (el) {
        const rotateDeg = Math.max(-14, Math.min(14, dx * 0.045));
        const translateY = Math.max(-24, Math.min(28, dy * 0.18));
        el.style.transform = `translate3d(${dx}px, ${translateY}px, 0px) rotate(${rotateDeg}deg)`;
      }

      if (buildStampRef.current) {
        const ratio = Math.min(1, Math.max(0, (dx - 22) / 72));
        buildStampRef.current.style.opacity = String(ratio);
      }
      if (skipStampRef.current) {
        const ratio = Math.min(1, Math.max(0, (-dx - 22) / 72));
        skipStampRef.current.style.opacity = String(ratio);
      }
    };

    const handlePointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== e.pointerId) return;
      drag.active = false;

      if (drag.lockedHorizontal) {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore release failure
        }
      }

      if (!drag.lockedHorizontal) {
        resetCardVisuals(false);
        return;
      }

      if (drag.dx >= SWIPE_THRESHOLD_PX) {
        performCommit('right');
      } else if (drag.dx <= -SWIPE_THRESHOLD_PX) {
        performCommit('left');
      } else {
        resetCardVisuals(true);
      }
    };

    if (!topCard) {
      if (loading) {
        return (
          <div
            aria-busy="true"
            className="relative w-full min-h-[340px] sm:min-h-[370px] rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.08)] p-6 flex flex-col justify-between shadow-xl"
          >
            <div className="flex items-center justify-between">
              <div className="h-7 w-24 rounded-xl bg-[#1E212E] animate-pulse" />
              <div className="h-6 w-14 rounded-xl bg-[#1E212E] animate-pulse" />
            </div>

            <div className="space-y-4 my-auto py-4">
              <div className="h-7 w-4/5 rounded-xl bg-[#1E212E] animate-pulse" />
              <div className="h-7 w-3/5 rounded-xl bg-[#1E212E] animate-pulse" />
              <div className="space-y-2 pt-2">
                <div className="h-4 w-full rounded-lg bg-[#1A1D28] animate-pulse" />
                <div className="h-4 w-5/6 rounded-lg bg-[#1A1D28] animate-pulse" />
              </div>
              <div className="pt-2 flex items-center gap-2 text-xs text-[#8E92A4]">
                <Sparkles className="h-4 w-4 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
                <span>{copy.spark.deckLoadingTitle}</span>
              </div>
            </div>

            <div className="h-4 w-44 rounded-lg bg-[#1A1D28] animate-pulse" />
          </div>
        );
      }

      return (
        <div className="w-full min-h-[340px] sm:min-h-[370px] rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.08)] p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-5 shadow-xl">
          <div className="h-12 w-12 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#FF5A36]">
            <Flame className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="space-y-2 max-w-xs">
            <h2 className="text-lg font-bold text-[#F5F6FA]">
              {copy.spark.deckEmptyTitle}
            </h2>
            <p className="text-sm text-[#8E92A4] leading-relaxed">
              {copy.spark.deckEmptyBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRequestRefresh}
              className="min-h-[46px] px-5 rounded-2xl cf-coral-cta text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>{copy.spark.deckEmptyCta}</span>
            </button>
            <button
              type="button"
              onClick={onOpenRemix}
              className="min-h-[46px] px-4 rounded-2xl bg-[#101219] border border-[rgba(255,255,255,0.09)] text-sm font-semibold text-[#F5F6FA] inline-flex items-center gap-2 cursor-pointer"
            >
              <Wand2 className="h-4 w-4 text-[#FF5A36]" strokeWidth={1.75} aria-hidden="true" />
              <span>{copy.spark.remixBtn}</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="relative w-full min-h-[340px] sm:min-h-[370px] select-none">
        {/* Background Peeking Card for Tactile Depth (no backdrop-filter for 60fps WebView) */}
        {nextCard && (
          <div
            aria-hidden="true"
            style={{
              transform: 'scale(0.95) translate3d(0px, 12px, 0px)',
              opacity: 0.65,
            }}
            className="absolute inset-0 rounded-3xl bg-[#14161F] border border-[rgba(255,255,255,0.06)] p-6 pointer-events-none flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-xs text-[#8E92A4]">
              <span>{copy.formats[nextCard.format]}</span>
              <span className="tabular-nums">
                {copy.spark.secondsSuffix(nextCard.estimatedSeconds)}
              </span>
            </div>
            <div className="my-auto">
              <p className="text-lg font-bold text-[#8E92A4] line-clamp-2">
                {nextCard.title}
              </p>
            </div>
            <div className="text-xs text-[#8E92A4]" />
          </div>
        )}

        {/* Active Top Swipe Card */}
        <div
          ref={cardRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerRelease}
          onPointerCancel={handlePointerRelease}
          style={{ touchAction: 'pan-y' }}
          className="relative z-10 w-full min-h-[340px] sm:min-h-[370px] rounded-3xl bg-[#161821] border border-[rgba(255,255,255,0.09)] p-6 sm:p-7 flex flex-col justify-between shadow-2xl cursor-grab active:cursor-grabbing will-change-transform"
        >
          {/* Live Swipe Stamp: BUILD (Drag Right) */}
          <div
            ref={buildStampRef}
            style={{ opacity: 0 }}
            aria-hidden="true"
            className="pointer-events-none absolute top-5 start-5 z-20 rounded-xl border border-[#22C55E] bg-[rgba(34,197,94,0.18)] px-3.5 py-1.5 text-xs font-extrabold tracking-wider text-[#4ADE80]"
          >
            {copy.spark.stampBuild}
          </div>

          {/* Live Swipe Stamp: SKIP (Drag Left) */}
          <div
            ref={skipStampRef}
            style={{ opacity: 0 }}
            aria-hidden="true"
            className="pointer-events-none absolute top-5 end-5 z-20 rounded-xl border border-[rgba(255,255,255,0.28)] bg-[rgba(24,27,36,0.92)] px-3.5 py-1.5 text-xs font-extrabold tracking-wider text-[#C6C9D8]"
          >
            {copy.spark.stampSkip}
          </div>

          {/* Card Top Row: Format + Duration + Source */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-xs font-semibold">
              <span className="rounded-xl bg-[rgba(255,90,54,0.14)] border border-[rgba(255,90,54,0.28)] px-2.5 py-1 text-[#FF8367]">
                {copy.formats[topCard.format]}
              </span>
              <span className="inline-flex items-center gap-1 text-[#8E92A4] tabular-nums">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{copy.spark.secondsSuffix(topCard.estimatedSeconds)}</span>
              </span>
            </div>

            <span className="text-[11px] font-semibold text-[#8E92A4]">
              {copy.sources[topCard.source]}
            </span>
          </div>

          {/* Card Core Content */}
          <div className="my-auto py-5 space-y-3.5">
            <h2
              className={`font-bold text-[#F5F6FA] ${
                language === 'ar'
                  ? 'text-xl sm:text-2xl leading-[1.45]'
                  : 'text-xl sm:text-2xl leading-snug'
              }`}
            >
              {topCard.title}
            </h2>

            <p className="text-sm sm:text-base text-[#C6C9D8] leading-relaxed">
              {topCard.hookPreview}
            </p>

            {topCard.angle && (
              <p className="text-xs text-[#8E92A4] leading-relaxed border-t border-[rgba(255,255,255,0.06)] pt-3">
                {topCard.angle}
              </p>
            )}
          </div>

          {/* Quiet Footer Hint & Unboxed Context */}
          <div className="flex items-center justify-between gap-3 text-[11px] text-[#8E92A4]">
            <span className="truncate">
              {[
                copy.platforms[topCard.platform],
                getNicheLabel(topCard.niche, language),
              ].join(' · ')}
            </span>
            <span className="shrink-0">{copy.spark.swipeHint}</span>
          </div>
        </div>
      </div>
    );
  }
);

SparkCardDeck.displayName = 'SparkCardDeck';
