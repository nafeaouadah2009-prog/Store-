import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlipHorizontal2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { StudioScript } from '../../types/creatorflow';
import {
  computeScriptMetrics,
  formatDurationLabel,
} from '../../utils/scriptStudioUtils';
import { useBackLayer } from '../../lib/androidBackHandler';

interface TeleprompterModalProps {
  isOpen: boolean;
  script: StudioScript;
  onClose: () => void;
}

export const TeleprompterModal: React.FC<TeleprompterModalProps> = ({
  isOpen,
  script,
  onClose,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1.0); // 0.4 - 3.0
  const [fontSize, setFontSize] = useState(38); // 22 - 64
  const [maxWidth, setMaxWidth] = useState(780); // 480 - 1080
  const [lineHeight, setLineHeight] = useState(1.65); // 1.3 - 2.2
  const [mirrored, setMirrored] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const lastFrameRef = useRef<number | null>(null);
  const carryPixelsRef = useRef<number>(0);

  const orderedSections = useMemo(
    () => [...script.sections].sort((a, b) => a.order - b.order),
    [script.sections]
  );
  const metrics = useMemo(() => computeScriptMetrics(script), [script]);
  const dir = script.language === 'Arabic' ? 'rtl' : 'ltr';

  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === ' ' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'r' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setIsPlaying(false);
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (ts: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = ts;
      }
      const dtSec = Math.min(0.1, (ts - lastFrameRef.current) / 1000);
      lastFrameRef.current = ts;

      const el = scrollRef.current;
      if (el) {
        // ~48px/sec at 1.0x speed
        carryPixelsRef.current += dtSec * 48 * speed;
        if (carryPixelsRef.current >= 1) {
          const whole = Math.floor(carryPixelsRef.current);
          carryPixelsRef.current -= whole;
          el.scrollTop += whole;
        }
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
          setIsPlaying(false);
          return;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, isPlaying, speed]);

  if (!isOpen) return null;

  const handleReset = () => {
    setIsPlaying(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToSection = (sectionId: string) => {
    const node = sectionRefs.current[sectionId];
    if (node && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: Math.max(0, node.offsetTop - 96),
        behavior: 'smooth',
      });
    }
  };

  return (
    <div
      data-design-canvas-stage="true"
      className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Teleprompter Reading Mode"
    >
      {/* Top Controls Bar */}
      <div className="border-b border-white/10 bg-slate-900/95 px-3 sm:px-5 py-3 flex flex-col gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Teleprompter Mode
              </span>
              <span className="text-xs text-slate-400 truncate max-w-[260px] sm:max-w-md">
                {script.title}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {metrics.wordCount} words · Est. {formatDurationLabel(metrics.estimatedSpeakingSec)} · Reading & delivery view (does not record camera/audio).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-4 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold transition cursor-pointer"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Start Scroll'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setMirrored((m) => !m)}
              className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                mirrored
                  ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
              }`}
              title="Mirror text horizontally for beam-splitter glass teleprompters"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              Mirror
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] p-1.5 rounded-xl bg-white/10 hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 cursor-pointer"
              aria-label="Exit teleprompter"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sliders Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
          <label className="flex flex-col gap-1">
            <span className="text-slate-400 flex justify-between">
              <span>Scroll Speed</span>
              <span className="text-cyan-300 font-mono">{speed.toFixed(1)}x</span>
            </span>
            <input
              type="range"
              min={0.4}
              max={3.0}
              step={0.1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-400 flex justify-between">
              <span>Font Size</span>
              <span className="text-cyan-300 font-mono">{fontSize}px</span>
            </span>
            <input
              type="range"
              min={22}
              max={64}
              step={2}
              value={fontSize}
              onChange={(e) => setFontSize(Number(e.target.value))}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-400 flex justify-between">
              <span>Column Width</span>
              <span className="text-cyan-300 font-mono">{maxWidth}px</span>
            </span>
            <input
              type="range"
              min={480}
              max={1080}
              step={40}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Number(e.target.value))}
              className="accent-cyan-400"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-slate-400 flex justify-between">
              <span>Line Spacing</span>
              <span className="text-cyan-300 font-mono">{lineHeight.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={1.3}
              max={2.2}
              step={0.05}
              value={lineHeight}
              onChange={(e) => setLineHeight(Number(e.target.value))}
              className="accent-cyan-400"
            />
          </label>
        </div>

        {/* Section Jump Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="text-[10px] uppercase tracking-wider text-slate-500 shrink-0 me-1">
            Jump:
          </span>
          {orderedSections.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleJumpToSection(sec.id)}
              className="shrink-0 min-h-[32px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-[11px] text-slate-200 border border-white/10 cursor-pointer"
            >
              {sec.order}. {sec.title}
            </button>
          ))}
        </div>
      </div>

      {/* Reading Eye-Line Guide + Scrollable Script */}
      <div className="relative flex-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[24%] h-px bg-cyan-400/40 z-10"
        />
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto px-4 sm:px-8 py-24 scroll-smooth"
        >
          <div
            dir={dir}
            style={{
              maxWidth: `${maxWidth}px`,
              fontSize: `${fontSize}px`,
              lineHeight,
            }}
            className={`mx-auto space-y-12 pb-[60vh] ${mirrored ? 'scale-x-[-1]' : ''}`}
          >
            {orderedSections.map((sec) => (
              <div
                key={sec.id}
                ref={(el) => {
                  sectionRefs.current[sec.id] = el;
                }}
                className="space-y-3"
              >
                <div className="text-xs font-semibold uppercase tracking-widest text-cyan-400/80">
                  {sec.order}. {sec.title}
                </div>
                <div className="whitespace-pre-wrap font-medium text-white">
                  {sec.content?.trim() || '(Empty section)'}
                </div>
                {sec.dialogue?.trim() && (
                  <div className="whitespace-pre-wrap text-amber-200/95">
                    {sec.dialogue.trim()}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
