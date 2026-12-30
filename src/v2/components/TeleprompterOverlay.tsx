import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlipHorizontal2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import { useBackLayer } from '../../lib/androidBackHandler';
import { getV2Copy } from '../i18n';
import type { V2Language } from '../types';

interface TeleprompterOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  language: V2Language;
  title: string;
  hook: string;
  body: string;
  cta: string;
}

type FontSizeOption = 'sm' | 'md' | 'lg';

export const TeleprompterOverlay: React.FC<TeleprompterOverlayProps> = ({
  isOpen,
  onClose,
  language,
  title,
  hook,
  body,
  cta,
}) => {
  const copy = getV2Copy(language);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const floatScrollRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [fontSize, setFontSize] = useState<FontSizeOption>('md');
  const [mirrored, setMirrored] = useState(false);
  const [countdownEnabled, setCountdownEnabled] = useState(true);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);

  // Android hardware Back closes Teleprompter before Builder or Sheets
  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      setCountdownValue(null);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const scriptSections = useMemo(() => {
    return [hook.trim(), body.trim(), cta.trim()].filter(Boolean);
  }, [body, cta, hook]);

  // Reset scroll to top on open
  useEffect(() => {
    if (!isOpen) return;
    floatScrollRef.current = 0;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [isOpen]);

  // Optional 3-2-1 countdown timer
  useEffect(() => {
    if (countdownValue === null) return;
    if (countdownValue <= 0) {
      setCountdownValue(null);
      setIsPlaying(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdownValue((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdownValue]);

  // Smooth requestAnimationFrame scroll loop
  useEffect(() => {
    if (!isOpen || !isPlaying) {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const el = scrollContainerRef.current;
    if (!el) return;

    floatScrollRef.current = el.scrollTop;
    lastFrameTimeRef.current = performance.now();

    const step = (now: number) => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const deltaMs = Math.min(64, Math.max(0, now - lastFrameTimeRef.current));
      lastFrameTimeRef.current = now;

      // Speed scale 1..10 maps cleanly to ~16px/s .. ~145px/s
      const pxPerSec = 10 + speed * 13.5;
      floatScrollRef.current += (pxPerSec * deltaMs) / 1000;

      const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
      if (floatScrollRef.current >= maxScroll) {
        container.scrollTop = maxScroll;
        setIsPlaying(false);
        return;
      }

      container.scrollTop = floatScrollRef.current;
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isOpen, isPlaying, speed]);

  const handleTogglePlay = useCallback(() => {
    if (countdownValue !== null) {
      setCountdownValue(null);
      return;
    }
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    const container = scrollContainerRef.current;
    if (
      container &&
      container.scrollTop >= container.scrollHeight - container.clientHeight - 4
    ) {
      container.scrollTop = 0;
      floatScrollRef.current = 0;
    }
    if (countdownEnabled) {
      setCountdownValue(3);
    } else {
      setIsPlaying(true);
    }
  }, [countdownEnabled, countdownValue, isPlaying]);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setCountdownValue(null);
    floatScrollRef.current = 0;
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  if (!isOpen) return null;

  const fontSizeClass =
    fontSize === 'sm'
      ? 'text-2xl sm:text-3xl leading-[1.65]'
      : fontSize === 'lg'
      ? 'text-4xl sm:text-5xl leading-[1.5]'
      : 'text-3xl sm:text-4xl leading-[1.58]';

  return (
    <div
      dir={copy.dir}
      role="dialog"
      aria-modal="true"
      aria-label={copy.teleprompter.title}
      className="fixed inset-0 z-50 bg-[#050608] text-[#F5F6FA] flex flex-col"
    >
      {/* Top Safe Bar */}
      <header className="cf-safe-top px-4 pb-3 border-b border-[rgba(255,255,255,0.08)] bg-[#050608] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#FF8367]">
            {copy.teleprompter.title}
          </p>
          <h2 className="text-sm font-bold text-[#F5F6FA] truncate">
            {title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={copy.teleprompter.closeLabel}
          className="min-h-[44px] min-w-[44px] rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#F5F6FA] hover:border-[#FF5A36] cursor-pointer shrink-0"
        >
          <X className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
        </button>
      </header>

      {/* Main Script Reading Viewport */}
      <div className="relative flex-1 overflow-hidden">
        {/* Subtle Eye-Line Reading Band near top third */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[24%] h-24 border-y border-[rgba(255,90,54,0.22)] bg-[rgba(255,90,54,0.05)] z-10"
        />

        <div
          ref={scrollContainerRef}
          onScroll={() => {
            if (!isPlaying && scrollContainerRef.current) {
              floatScrollRef.current = scrollContainerRef.current.scrollTop;
            }
          }}
          className="h-full overflow-y-auto px-6 sm:px-10 pt-[26%] pb-[55vh]"
        >
          <div
            style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
            className="max-w-2xl mx-auto space-y-8"
          >
            {scriptSections.length === 0 ? (
              <p className="text-xl text-[#8E92A4] text-center leading-relaxed pt-8">
                {copy.teleprompter.emptyScriptText}
              </p>
            ) : (
              scriptSections.map((block, index) => (
                <p
                  key={`${index}-${block.slice(0, 12)}`}
                  className={`cf-heading font-bold text-[#F5F6FA] whitespace-pre-wrap ${fontSizeClass}`}
                >
                  {block}
                </p>
              ))
            )}
          </div>
        </div>

        {/* 3-2-1 Countdown Overlay */}
        {countdownValue !== null && countdownValue > 0 && (
          <div
            aria-live="assertive"
            className="absolute inset-0 z-20 flex items-center justify-center bg-[rgba(5,6,8,0.82)]"
          >
            <span className="cf-heading text-7xl font-extrabold text-[#FF5A36] tabular-nums">
              {countdownValue}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Teleprompter Controls */}
      <footer className="bg-[#0D0E12] border-t border-[rgba(255,255,255,0.08)] px-4 pt-3 cf-safe-bottom shrink-0 space-y-3">
        <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* Speed Slider */}
          <label className="flex items-center gap-2.5 flex-1 min-w-[160px] bg-[#161821] border border-[rgba(255,255,255,0.07)] rounded-2xl px-3 min-h-[44px]">
            <span className="text-xs font-semibold text-[#8E92A4] whitespace-nowrap">
              {copy.teleprompter.speedLabel}
            </span>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              aria-label={copy.teleprompter.speedLabel}
              className="flex-1 accent-[#FF5A36] cursor-pointer"
            />
            <span className="text-xs font-bold text-[#F5F6FA] tabular-nums w-4 text-center">
              {speed}
            </span>
          </label>

          {/* Font Size S / M / L */}
          <div
            role="group"
            aria-label={copy.teleprompter.fontSizeLabel}
            className="flex items-center gap-1 rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.07)] p-1 shrink-0"
          >
            {(['sm', 'md', 'lg'] as const).map((sz) => {
              const active = fontSize === sz;
              const label =
                sz === 'sm'
                  ? copy.teleprompter.sizeSmall
                  : sz === 'md'
                  ? copy.teleprompter.sizeMedium
                  : copy.teleprompter.sizeLarge;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`min-h-[36px] min-w-[36px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF5A36] text-[#FFFFFF]'
                      : 'text-[#8E92A4] hover:text-[#F5F6FA]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Playback Row */}
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              aria-label={copy.teleprompter.resetLabel}
              title={copy.teleprompter.resetLabel}
              className="min-h-[46px] min-w-[46px] rounded-2xl bg-[#161821] border border-[rgba(255,255,255,0.08)] flex items-center justify-center text-[#C6C9D8] hover:text-[#F5F6FA] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMirrored((prev) => !prev)}
              aria-pressed={mirrored}
              aria-label={copy.teleprompter.mirrorLabel}
              title={copy.teleprompter.mirrorLabel}
              className={`min-h-[46px] px-3 rounded-2xl border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                mirrored
                  ? 'bg-[rgba(255,90,54,0.16)] border-[#FF5A36] text-[#F5F6FA]'
                  : 'bg-[#161821] border-[rgba(255,255,255,0.08)] text-[#C6C9D8]'
              }`}
            >
              <FlipHorizontal2 className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              <span className="hidden sm:inline">{copy.teleprompter.mirrorLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setCountdownEnabled((prev) => !prev)}
              aria-pressed={countdownEnabled}
              aria-label={copy.teleprompter.countdownToggle}
              title={copy.teleprompter.countdownToggle}
              className={`min-h-[46px] px-3 rounded-2xl border inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                countdownEnabled
                  ? 'bg-[rgba(255,90,54,0.16)] border-[#FF5A36] text-[#F5F6FA]'
                  : 'bg-[#161821] border-[rgba(255,255,255,0.08)] text-[#C6C9D8]'
              }`}
            >
              <Timer className="h-4 w-4" strokeWidth={1.85} aria-hidden="true" />
              <span className="tabular-nums">3s</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="min-h-[48px] px-6 rounded-2xl cf-coral-cta text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                <span>{copy.teleprompter.pauseLabel}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                <span>{copy.teleprompter.playLabel}</span>
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
