import React from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Info,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { ViewStateMode } from '../../types/creatorflow';
import { ICON_STROKE_WIDTH, STUDIO_TOKENS } from '../../styles/designTokens';

interface DemoDataBannerProps {
  label: string;
  description: string;
  viewState?: ViewStateMode;
  onChangeViewState?: (mode: ViewStateMode) => void;
  onResetSampleData?: () => void;
}

export const DemoDataBanner: React.FC<DemoDataBannerProps> = ({
  label,
  description,
  viewState,
  onChangeViewState,
  onResetSampleData,
}) => {
  const [expanded, setExpanded] = React.useState(false);
  const hasActions = Boolean((viewState && onChangeViewState) || onResetSampleData);

  return (
    <div
      data-cf-ui="true"
      className="rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-3.5 py-2 max-w-full min-w-0 shadow-[var(--cf-shadow-xs)]"
    >
      <div className="flex items-center justify-between gap-2.5 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] bg-[var(--cf-accent-soft)] text-[var(--cf-accent-text)]">
            <Info className="w-3.5 h-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
          </div>
          <div className="text-xs leading-snug text-[var(--cf-text-secondary)] min-w-0 truncate">
            <span className="font-semibold text-[var(--cf-accent-text)]">{label}</span>
            <span className="hidden sm:inline mx-2 text-[var(--cf-border-strong)]" aria-hidden="true">
              ·
            </span>
            <span className="hidden sm:inline text-[var(--cf-text-muted)]">{description}</span>
          </div>
        </div>

        {(hasActions || description) && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] rounded-[var(--cf-radius-sm)] transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <span>{expanded ? 'Hide details' : hasActions ? 'Options' : 'Details'}</span>
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-[var(--cf-border-subtle)] flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <p className="text-xs leading-relaxed text-[var(--cf-text-muted)] min-w-0 sm:hidden">
            {description}
          </p>

          {hasActions && (
            <div className="flex flex-wrap items-center gap-2.5 max-w-full min-w-0 xl:shrink-0">
              {viewState && onChangeViewState && (
                <div
                  className="flex flex-wrap items-center gap-1 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] p-1 border border-[var(--cf-border-subtle)] max-w-full"
                  role="group"
                  aria-label="Inspect UI data state"
                >
                  <span className="px-2 text-[11px] font-medium text-[var(--cf-text-muted)] whitespace-nowrap shrink-0">
                    Preview State:
                  </span>
                  {(['populated', 'loading', 'empty', 'error'] as ViewStateMode[]).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={viewState === mode}
                        onClick={() => onChangeViewState(mode)}
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-[var(--cf-radius-xs)] transition-colors duration-150 whitespace-nowrap shrink-0 capitalize cursor-pointer min-h-[36px] focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
                          viewState === mode
                            ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                            : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                        }`}
                      >
                        {mode}
                      </button>
                    )
                  )}
                </div>
              )}

              {onResetSampleData && (
                <button
                  type="button"
                  onClick={onResetSampleData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] bg-[var(--cf-bg-surface)] hover:bg-[var(--cf-bg-interactive)] border border-[var(--cf-border-default)] rounded-[var(--cf-radius-md)] transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
                >
                  <RotateCcw
                    className="h-3.5 w-3.5 text-[var(--cf-accent-text)]"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                  <span>Restore Sample Data</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface MilestoneBannerProps {
  title: string;
  message: string;
  onDismiss?: () => void;
}

export const MilestoneBanner: React.FC<MilestoneBannerProps> = ({
  title,
  message,
  onDismiss,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      data-cf-ui="true"
      className="cf-animate-in rounded-[var(--cf-radius-lg)] border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-primary-border)] text-[var(--cf-primary)]">
          <Award className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-semibold text-[var(--cf-text-primary)]">
            {title}
          </div>
          <div className="text-xs text-[var(--cf-text-secondary)] mt-0.5 break-words sm:truncate">
            {message}
          </div>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss milestone notification"
          className="inline-flex items-center justify-center rounded-[var(--cf-radius-sm)] p-2 min-h-[36px] min-w-[36px] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-elevated)] hover:text-[var(--cf-text-primary)] transition-colors shrink-0 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

interface LoadingSkeletonProps {
  rows?: number;
  label?: string;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  rows = 4,
  label = 'Preparing studio workspace...',
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      data-cf-ui="true"
      className={`${STUDIO_TOKENS.surfacePrimary} p-5 sm:p-6 space-y-5 cf-animate-in`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cf-border-subtle)] pb-4">
        <div className="space-y-2">
          <div className="h-4 w-44 sm:w-52 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-interactive)] animate-pulse" />
          <div className="h-3 w-32 sm:w-36 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-surface)] animate-pulse" />
        </div>
        <span className="text-xs text-[var(--cf-accent-text)] font-mono">
          {label}
        </span>
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-16 w-full rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] px-4 sm:px-5 flex items-center justify-between gap-4 animate-pulse"
          >
            <div className="space-y-2.5 flex-1 max-w-md">
              <div className="h-3.5 w-3/5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-interactive)]" />
              <div className="h-2.5 w-2/5 rounded-[var(--cf-radius-xs)] bg-[var(--cf-bg-elevated)]" />
            </div>
            <div className="h-8 w-20 sm:w-24 rounded-[var(--cf-radius-sm)] bg-[var(--cf-bg-interactive)] shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
};

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <div
      data-cf-ui="true"
      className={`${STUDIO_TOKENS.surfacePrimary} px-5 sm:px-6 py-12 sm:py-14 text-center max-w-full cf-animate-in`}
    >
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[var(--cf-radius-lg)] bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)] text-[var(--cf-primary)]">
        {icon || (
          <svg
            className="h-7 w-7"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 26L13.5 23.5L25.2 11.8C26.3 10.7 26.3 8.9 25.2 7.8L24.2 6.8C23.1 5.7 21.3 5.7 20.2 6.8L8.5 18.5L6 26Z"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M18.5 8.5L23.5 13.5"
              stroke="currentColor"
              strokeOpacity="0.6"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
          </svg>
        )}
      </div>

      <h3 className="font-editorial text-xl font-medium text-[var(--cf-text-primary)] tracking-tight">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-[var(--cf-text-muted)] leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className={STUDIO_TOKENS.btnSecondary}
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

interface ErrorStateProps {
  title: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  retryLabel = 'Restore View',
  onRetry,
}) => {
  return (
    <div
      role="alert"
      data-cf-ui="true"
      className="cf-animate-in rounded-[var(--cf-radius-lg)] border border-[var(--cf-danger-border)] bg-[var(--cf-danger-soft)] px-5 sm:px-6 py-6 sm:py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
    >
      <div className="flex items-start gap-4 min-w-0">
        <div className="p-2.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-danger-border)] text-[var(--cf-danger-text)] shrink-0">
          <AlertTriangle className="h-5 w-5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-[var(--cf-text-primary)]">
            {title}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[var(--cf-text-secondary)] leading-relaxed max-w-xl">
            {message}
          </p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`${STUDIO_TOKENS.btnDanger} self-start sm:self-center`}
        >
          <RefreshCw className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
};

export interface SuccessStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const SuccessState: React.FC<SuccessStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      data-cf-ui="true"
      className="cf-animate-in rounded-[var(--cf-radius-lg)] border border-[var(--cf-success-border)] bg-[var(--cf-success-soft)] px-5 sm:px-6 py-8 text-center max-w-full"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[var(--cf-radius-lg)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-success-border)] text-[var(--cf-success-text)]">
        <CheckCircle2 className="h-6 w-6" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
      </div>
      <h3 className="font-editorial text-lg sm:text-xl font-medium text-[var(--cf-text-primary)] tracking-tight">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--cf-text-secondary)] leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className={STUDIO_TOKENS.btnPrimary}
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className={STUDIO_TOKENS.btnSecondary}
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
