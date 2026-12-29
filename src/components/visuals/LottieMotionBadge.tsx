import React, { useEffect, useRef, useState } from 'react';
import type { AnimationItem } from 'lottie-web';
import type { CreativeAccentKey } from '../../styles/designTokens';

export type LottiePreset = 'spark' | 'pipeline' | 'pulse-ring';

export interface LottieMotionBadgeProps {
  preset?: LottiePreset;
  accent?: CreativeAccentKey;
  size?: number;
  reducedMotion?: boolean;
  className?: string;
}

const ACCENT_RGB: Record<CreativeAccentKey, [number, number, number]> = {
  purple: [0.545, 0.361, 0.965],
  cyan: [0.024, 0.714, 0.831],
  coral: [0.957, 0.247, 0.369],
  orange: [0.976, 0.451, 0.086],
  pink: [0.925, 0.282, 0.6],
  mint: [0.063, 0.725, 0.506],
};

function buildInlineLottieData(
  preset: LottiePreset,
  rgb: [number, number, number]
): Record<string, unknown> {
  const [r, g, b] = rgb;
  const secondaryRgb: [number, number, number] =
    preset === 'pipeline'
      ? [0.024, 0.714, 0.831]
      : preset === 'spark'
      ? [0.976, 0.451, 0.086]
      : [0.925, 0.282, 0.6];

  return {
    v: '5.7.4',
    fr: 30,
    ip: 0,
    op: 60,
    w: 64,
    h: 64,
    nm: `cf-${preset}`,
    ddd: 0,
    assets: [],
    layers: [
      {
        ddd: 0,
        ind: 1,
        ty: 4,
        nm: 'OuterRing',
        sr: 1,
        ks: {
          o: {
            a: 1,
            k: [
              { t: 0, s: [45] },
              { t: 30, s: [95] },
              { t: 60, s: [45] },
            ],
          },
          r: {
            a: 1,
            k: [
              { t: 0, s: [0] },
              { t: 60, s: [preset === 'pulse-ring' ? 180 : 360] },
            ],
          },
          p: { a: 0, k: [32, 32, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [92, 92, 100] },
              { t: 30, s: [106, 106, 100] },
              { t: 60, s: [92, 92, 100] },
            ],
          },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              {
                ty: 'el',
                p: { a: 0, k: [0, 0] },
                s: { a: 0, k: [44, 44] },
                nm: 'RingEllipse',
              },
              {
                ty: 'st',
                c: { a: 0, k: [r, g, b, 1] },
                o: { a: 0, k: 100 },
                w: { a: 0, k: 4 },
                lc: 2,
                nm: 'RingStroke',
              },
              {
                ty: 'tm',
                s: { a: 0, k: 0 },
                e: { a: 0, k: preset === 'spark' ? 76 : 86 },
                o: { a: 0, k: 0 },
              },
              {
                ty: 'tr',
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
                o: { a: 0, k: 100 },
              },
            ],
            nm: 'RingGroup',
          },
        ],
        ip: 0,
        op: 60,
        st: 0,
      },
      {
        ddd: 0,
        ind: 2,
        ty: 4,
        nm: 'InnerCore',
        sr: 1,
        ks: {
          o: { a: 0, k: 95 },
          r: {
            a: 1,
            k: [
              { t: 0, s: [45] },
              { t: 60, s: [-135] },
            ],
          },
          p: { a: 0, k: [32, 32, 0] },
          a: { a: 0, k: [0, 0, 0] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [88, 88, 100] },
              { t: 30, s: [110, 110, 100] },
              { t: 60, s: [88, 88, 100] },
            ],
          },
        },
        shapes: [
          {
            ty: 'gr',
            it: [
              {
                ty: 'sr',
                sy: 1,
                pt: { a: 0, k: preset === 'pipeline' ? 3 : 4 },
                p: { a: 0, k: [0, 0] },
                or: { a: 0, k: 13 },
                ir: { a: 0, k: 5.5 },
                r: { a: 0, k: 0 },
                nm: 'CoreStar',
              },
              {
                ty: 'fl',
                c: { a: 0, k: [...secondaryRgb, 1] },
                o: { a: 0, k: 100 },
                nm: 'CoreFill',
              },
              {
                ty: 'tr',
                p: { a: 0, k: [0, 0] },
                a: { a: 0, k: [0, 0] },
                s: { a: 0, k: [100, 100] },
                r: { a: 0, k: 0 },
                o: { a: 0, k: 100 },
              },
            ],
            nm: 'CoreGroup',
          },
        ],
        ip: 0,
        op: 60,
        st: 0,
      },
    ],
  };
}

/**
 * Lightweight self-contained Lottie motion glyph using inline procedural
 * animation JSON (zero external CDN requests) with static SVG fallback and
 * reduced-motion + IntersectionObserver battery pause.
 */
export const LottieMotionBadge: React.FC<LottieMotionBadgeProps> = ({
  preset = 'spark',
  accent = 'purple',
  size = 28,
  reducedMotion = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [lottieReady, setLottieReady] = useState(false);

  const systemReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shouldPause = reducedMotion || systemReduced;

  useEffect(() => {
    if (shouldPause || typeof window === 'undefined' || !containerRef.current) {
      setLottieReady(false);
      return;
    }

    let cancelled = false;
    let anim: AnimationItem | null = null;
    let observer: IntersectionObserver | null = null;

    const mountLottie = async () => {
      try {
        const lottieModule = await import('lottie-web/build/player/lottie_light');
        const lottie = lottieModule.default || lottieModule;
        if (cancelled || !containerRef.current || !lottie?.loadAnimation) {
          return;
        }

        const rgb = ACCENT_RGB[accent] || ACCENT_RGB.purple;
        anim = lottie.loadAnimation({
          container: containerRef.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          animationData: buildInlineLottieData(preset, rgb),
        });
        anim.setSpeed(0.85);
        setLottieReady(true);

        if (typeof IntersectionObserver !== 'undefined') {
          observer = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!anim) return;
              if (entry?.isIntersecting) {
                anim.play();
              } else {
                anim.pause();
              }
            },
            { threshold: 0.1 }
          );
          observer.observe(containerRef.current);
        }
      } catch {
        if (!cancelled) {
          setLottieReady(false);
        }
      }
    };

    void mountLottie();

    return () => {
      cancelled = true;
      observer?.disconnect();
      try {
        anim?.destroy();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [accent, preset, shouldPause]);

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        ref={containerRef}
        className={`h-full w-full ${lottieReady && !shouldPause ? 'block' : 'hidden'}`}
      />
      {(!lottieReady || shouldPause) && (
        <svg viewBox="0 0 32 32" className="h-full w-full" fill="none">
          <circle
            cx="16"
            cy="16"
            r="11"
            stroke="var(--cf-electric)"
            strokeWidth="2.2"
            strokeDasharray="52 16"
          />
          <path
            d="M16 9.5L18.2 13.8L22.5 16L18.2 18.2L16 22.5L13.8 18.2L9.5 16L13.8 13.8Z"
            fill="var(--cf-cyan)"
          />
        </svg>
      )}
    </span>
  );
};
