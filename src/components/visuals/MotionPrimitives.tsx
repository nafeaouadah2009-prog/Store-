import React from 'react';
import { MotionConfig, motion } from 'motion/react';

export interface CreatorMotionRootProps {
  reducedMotion?: boolean;
  children: React.ReactNode;
}

/**
 * Root Framer Motion configuration bound to both OS `prefers-reduced-motion`
 * and CreatorFlow's in-app reduced-motion setting.
 */
export const CreatorMotionRoot: React.FC<CreatorMotionRootProps> = ({
  reducedMotion = false,
  children,
}) => {
  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
      {children}
    </MotionConfig>
  );
};

export interface AnimatedPageContainerProps {
  pageKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Crisp compositor-only route entrance transition for workspace pages.
 */
export const AnimatedPageContainer: React.FC<AnimatedPageContainerProps> = ({
  pageKey,
  children,
  className = '',
}) => {
  return (
    <motion.div
      key={pageKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`cf-route-enter ${className}`}
    >
      {children}
    </motion.div>
  );
};

export interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerGrid: React.FC<StaggerGridProps> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.045,
            delayChildren: 0.02,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface StaggerCardProps {
  children: React.ReactNode;
  className?: string;
}

export const StaggerCard: React.FC<StaggerCardProps> = ({
  children,
  className = '',
}) => {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 10 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface AnimatedAmbientBackdropProps {
  reducedMotion?: boolean;
  lowPowerMode?: boolean;
}

/**
 * Battery-conscious multi-accent ambient studio wash placed safely behind
 * workspace surfaces without backdrop-filter blur traps on Android WebViews.
 */
export const AnimatedAmbientBackdrop: React.FC<AnimatedAmbientBackdropProps> = ({
  reducedMotion = false,
  lowPowerMode = false,
}) => {
  const animateClass =
    reducedMotion || lowPowerMode ? '' : 'cf-ambient-drift';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div
        className={`absolute -top-28 -start-24 h-[340px] w-[340px] rounded-full opacity-[0.14] dark:opacity-[0.16] ${animateClass}`}
        style={{
          background:
            'radial-gradient(circle, var(--cf-electric) 0%, transparent 70%)',
        }}
      />
      <div
        className={`absolute top-[22%] -end-24 h-[300px] w-[300px] rounded-full opacity-[0.11] dark:opacity-[0.13] ${animateClass}`}
        style={{
          background:
            'radial-gradient(circle, var(--cf-cyan) 0%, transparent 70%)',
          animationDelay: '-6s',
        }}
      />
      <div
        className="absolute -bottom-28 start-[28%] h-[280px] w-[280px] rounded-full opacity-[0.09] dark:opacity-[0.11]"
        style={{
          background:
            'radial-gradient(circle, var(--cf-pink) 0%, var(--cf-coral) 40%, transparent 72%)',
        }}
      />
    </div>
  );
};
