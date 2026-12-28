import React from 'react';
import { Info } from 'lucide-react';
import {
  ICON_STROKE_WIDTH,
  SEMANTIC_STATUS_TONES,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';

/**
 * Standardized Card primitive supporting standard, elevated, interactive,
 * and informational surface treatments without nesting heavy shadows.
 */
export type CardVariant = 'standard' | 'elevated' | 'interactive' | 'subtle' | 'info';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const CARD_VARIANT_CLASSES: Record<CardVariant, string> = {
  standard: SURFACE_TOKENS.card,
  elevated: SURFACE_TOKENS.cardElevated,
  interactive: `${SURFACE_TOKENS.cardInteractive} cursor-pointer`,
  subtle: SURFACE_TOKENS.cardSubtle,
  info: 'rounded-[var(--cf-radius-lg)] border border-[var(--cf-info-border)] bg-[var(--cf-info-soft)] text-[var(--cf-text-primary)]',
};

const CARD_PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

export const Card: React.FC<CardProps> = ({
  variant = 'standard',
  padding = 'md',
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      data-cf-ui="true"
      className={`${CARD_VARIANT_CLASSES[variant]} ${CARD_PADDING_CLASSES[padding]} min-w-0 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export interface InfoCardProps {
  title: string;
  description: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const InfoCard: React.FC<InfoCardProps> = ({
  title,
  description,
  icon,
  action,
  className = '',
}) => {
  return (
    <Card variant="info" padding="sm" className={className}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] bg-[var(--cf-bg-elevated)] border border-[var(--cf-info-border)] text-[var(--cf-info-text)]"
            aria-hidden="true"
          >
            {icon || <Info className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} />}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] leading-snug">
              {title}
            </h3>
            <div className="mt-0.5 text-xs text-[var(--cf-text-secondary)] leading-relaxed">
              {description}
            </div>
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
    </Card>
  );
};

/**
 * Standardized Page Header enforcing CreatorFlow editorial hierarchy
 * and single-line action clusters without visual clutter.
 */
interface PageHeaderProps {
  eyebrow?: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  actions,
}) => {
  return (
    <div
      data-cf-ui="true"
      className="flex flex-col lg:flex-row lg:items-end justify-between gap-4"
    >
      <div className="min-w-0">
        {eyebrow && <div className={STUDIO_TOKENS.eyebrow}>{eyebrow}</div>}
        <h1 className={`${eyebrow ? 'mt-1.5' : ''} ${STUDIO_TOKENS.pageTitle}`}>
          {title}
        </h1>
        {subtitle && <p className={STUDIO_TOKENS.pageSubtitle}>{subtitle}</p>}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
};

/**
 * Single-elevation Studio Panel container with optional header bar.
 * Never nests heavy card shadows; uses 1px semantic hairline borders.
 */
interface SectionPanelProps {
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'none';
  children: React.ReactNode;
}

export const SectionPanel: React.FC<SectionPanelProps> = ({
  title,
  subtitle,
  headerAction,
  className = '',
  padding = 'md',
  children,
}) => {
  const paddingClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
      ? 'p-4 sm:p-5'
      : 'p-5 sm:p-6';

  return (
    <section
      data-cf-ui="true"
      className={`${STUDIO_TOKENS.surfacePrimary} ${paddingClass} ${className}`}
    >
      {(title || headerAction) && (
        <div
          className={`${STUDIO_TOKENS.panelHeader} ${
            padding === 'none' ? 'px-5 sm:px-6 pt-5 sm:pt-6' : 'mb-4'
          }`}
        >
          <div className="min-w-0">
            {title && <h2 className={STUDIO_TOKENS.sectionTitle}>{title}</h2>}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[var(--cf-text-muted)]">
                {subtitle}
              </p>
            )}
          </div>
          {headerAction && (
            <div className="flex items-center gap-2 shrink-0">
              {headerAction}
            </div>
          )}
        </div>
      )}
      {children}
    </section>
  );
};

/**
 * Zero-Pill dot-separated metadata row for clean typographic scannability.
 */
interface MetadataRowProps {
  items: (string | number | null | undefined)[];
  className?: string;
  highlightFirst?: boolean;
}

export const MetadataRow: React.FC<MetadataRowProps> = ({
  items,
  className = '',
  highlightFirst = false,
}) => {
  const cleanItems = items.filter(
    (item): item is string | number =>
      item !== null && item !== undefined && String(item).trim().length > 0
  );

  if (cleanItems.length === 0) return null;

  return (
    <div
      data-cf-ui="true"
      className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--cf-text-muted)] ${className}`}
    >
      {cleanItems.map((item, idx) => (
        <React.Fragment key={`${idx}-${String(item)}`}>
          {idx > 0 && (
            <span className="text-[var(--cf-border-strong)]" aria-hidden="true">
              ·
            </span>
          )}
          <span
            className={
              idx === 0 && highlightFirst
                ? 'text-[var(--cf-accent-text)] font-medium'
                : undefined
            }
          >
            {item}
          </span>
        </React.Fragment>
      ))}
    </div>
  );
};

/**
 * Tabular-nums KPI Metric Tile.
 */
interface KpiTileProps {
  label: string;
  value: string | number;
  caption?: string;
  tone?: keyof typeof SEMANTIC_STATUS_TONES;
  icon?: React.ReactNode;
  className?: string;
}

export const KpiTile: React.FC<KpiTileProps> = ({
  label,
  value,
  caption,
  tone = 'active',
  icon,
  className = '',
}) => {
  return (
    <div
      data-cf-ui="true"
      className={`${STUDIO_TOKENS.surfacePrimary} p-4 sm:p-5 min-w-0 overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-[var(--cf-text-muted)] truncate">
          {label}
        </div>
        {icon && (
          <span className="text-[var(--cf-text-muted)] shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 min-w-0">
        <span className={STUDIO_TOKENS.kpiValue}>{value}</span>
        {caption && (
          <span
            className={`text-xs font-medium leading-snug break-words ${SEMANTIC_STATUS_TONES[tone]}`}
          >
            {caption}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * Accessible Segmented Control for view toggles and filter switches.
 */
interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  ariaLabel: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      data-cf-ui="true"
      className={`inline-flex flex-wrap items-center gap-1 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-1 max-w-full ${className}`}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[var(--cf-radius-sm)] text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
              selected
                ? 'bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]'
                : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
            }`}
          >
            {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
