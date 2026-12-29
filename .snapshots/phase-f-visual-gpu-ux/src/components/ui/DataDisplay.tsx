import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
} from 'lucide-react';
import {
  ICON_STROKE_WIDTH,
  SEMANTIC_TONE_CLASSES,
  type SemanticTone,
} from '../../styles/designTokens';

export interface StatusBadgeProps {
  label: string;
  tone?: SemanticTone;
  icon?: React.ReactNode;
  showDefaultIcon?: boolean;
  className?: string;
}

const DEFAULT_STATUS_ICONS: Record<
  SemanticTone,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  neutral: Circle,
  primary: Clock,
  info: Clock,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

/**
 * Restrained semantic status indicator that pairs color with an icon
 * and explicit label for accessible scanning across both themes.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  icon,
  showDefaultIcon = true,
  className = '',
}) => {
  const toneClass = SEMANTIC_TONE_CLASSES[tone];
  const DefaultIcon = DEFAULT_STATUS_ICONS[tone];

  return (
    <span
      data-cf-ui="true"
      className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-xs)] border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 ${toneClass.surface} ${className}`}
    >
      {icon ? (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      ) : showDefaultIcon ? (
        <DefaultIcon
          className="h-3 w-3 shrink-0"
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      ) : null}
      <span>{label}</span>
    </span>
  );
};

export type PriorityLevel = 'low' | 'medium' | 'high' | 'urgent';

const PRIORITY_META: Record<
  PriorityLevel,
  {
    label: string;
    tone: SemanticTone;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  low: { label: 'Low', tone: 'neutral', Icon: ArrowDown },
  medium: { label: 'Medium', tone: 'info', Icon: ArrowRight },
  high: { label: 'High', tone: 'warning', Icon: ArrowUp },
  urgent: { label: 'Urgent', tone: 'danger', Icon: Flame },
};

export interface PriorityBadgeProps {
  priority: PriorityLevel;
  label?: string;
  className?: string;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({
  priority,
  label,
  className = '',
}) => {
  const meta = PRIORITY_META[priority];
  const Icon = meta.Icon;

  return (
    <StatusBadge
      label={label || meta.label}
      tone={meta.tone}
      icon={<Icon className="h-3 w-3" strokeWidth={ICON_STROKE_WIDTH} />}
      className={className}
    />
  );
};

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  tone?: SemanticTone;
  size?: 'sm' | 'md';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  label,
  showValue = false,
  tone = 'primary',
  size = 'md',
  className = '',
}) => {
  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const pct = Math.round((clamped / safeMax) * 100);
  const toneClass = SEMANTIC_TONE_CLASSES[tone];

  return (
    <div data-cf-ui="true" className={`w-full min-w-0 ${className}`}>
      {(label || showValue) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          {label ? (
            <span className="font-medium text-[var(--cf-text-secondary)] truncate">
              {label}
            </span>
          ) : (
            <span />
          )}
          {showValue && (
            <span className="font-mono tabular-nums font-medium text-[var(--cf-text-primary)] shrink-0">
              {pct}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label || 'Progress'}
        className={`w-full overflow-hidden rounded-full bg-[var(--cf-bg-surface)] ${
          size === 'sm' ? 'h-1.5' : 'h-2'
        }`}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-200 ${toneClass.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const AVATAR_SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
};

/**
 * Resilient user avatar with automatic initials fallback when no image
 * is provided or if image loading fails.
 */
export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'sm',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CF';

  const showImage = Boolean(src && !imgFailed);

  return (
    <span
      data-cf-ui="true"
      aria-label={name}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--cf-primary-border)] bg-[var(--cf-primary-soft)] font-semibold text-[var(--cf-primary-text)] select-none ${AVATAR_SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={src || undefined}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  );
};

export interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  wrapperClassName?: string;
}

export const Table: React.FC<TableProps> = ({
  wrapperClassName = '',
  className = '',
  children,
  ...props
}) => (
  <div
    data-cf-ui="true"
    className={`w-full overflow-x-auto rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] ${wrapperClassName}`}
  >
    <table
      className={`w-full border-collapse text-start text-sm ${className}`}
      {...props}
    >
      {children}
    </table>
  </div>
);

export const TableHead: React.FC<
  React.HTMLAttributes<HTMLTableSectionElement>
> = ({ className = '', children, ...props }) => (
  <thead
    className={`border-b border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] text-xs font-medium text-[var(--cf-text-muted)] ${className}`}
    {...props}
  >
    {children}
  </thead>
);

export const TableBody: React.FC<
  React.HTMLAttributes<HTMLTableSectionElement>
> = ({ className = '', children, ...props }) => (
  <tbody
    className={`divide-y divide-[var(--cf-border-subtle)] ${className}`}
    {...props}
  >
    {children}
  </tbody>
);

export const TableRow: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <tr
    className={`transition-colors duration-150 hover:bg-[var(--cf-bg-surface)]/70 ${className}`}
    {...props}
  >
    {children}
  </tr>
);

export interface TableHeaderCellProps
  extends React.ThHTMLAttributes<HTMLTableCellElement> {
  numeric?: boolean;
}

export const TableHeaderCell: React.FC<TableHeaderCellProps> = ({
  numeric = false,
  className = '',
  children,
  ...props
}) => (
  <th
    scope="col"
    className={`px-4 py-2.5 font-medium whitespace-nowrap ${
      numeric ? 'text-end' : 'text-start'
    } ${className}`}
    {...props}
  >
    {children}
  </th>
);

export interface TableCellProps
  extends React.TdHTMLAttributes<HTMLTableCellElement> {
  numeric?: boolean;
}

export const TableCell: React.FC<TableCellProps> = ({
  numeric = false,
  className = '',
  children,
  ...props
}) => (
  <td
    className={`px-4 py-3 text-[var(--cf-text-primary)] align-middle ${
      numeric ? 'text-end font-mono tabular-nums' : 'text-start'
    } ${className}`}
    {...props}
  >
    {children}
  </td>
);

export interface ListItemProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  meta?: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

/**
 * Clean single-row or two-line structured list item separated by hairline
 * dividers rather than nested bordered cards.
 */
export const ListItem: React.FC<ListItemProps> = ({
  title,
  subtitle,
  leading,
  trailing,
  meta,
  onClick,
  active = false,
  className = '',
}) => {
  const baseClass = `w-full flex items-center justify-between gap-3 rounded-[var(--cf-radius-md)] px-3.5 py-3 text-start transition-colors duration-150 ${
    active
      ? 'bg-[var(--cf-primary-soft)] border border-[var(--cf-primary-border)]'
      : 'border border-transparent hover:bg-[var(--cf-bg-surface)]'
  } ${onClick ? 'cursor-pointer' : ''} ${className}`;

  const inner = (
    <>
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {leading && <div className="shrink-0">{leading}</div>}
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-[var(--cf-text-primary)] truncate">
            {title}
          </div>
          {subtitle && (
            <div className="mt-0.5 text-xs text-[var(--cf-text-muted)] truncate">
              {subtitle}
            </div>
          )}
          {meta && <div className="mt-1">{meta}</div>}
        </div>
      </div>
      {trailing && (
        <div className="flex items-center gap-2 shrink-0">{trailing}</div>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        data-cf-ui="true"
        className={baseClass}
      >
        {inner}
      </button>
    );
  }

  return (
    <div data-cf-ui="true" className={baseClass}>
      {inner}
    </div>
  );
};

export interface StatDisplayProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: SemanticTone;
  className?: string;
}

/**
 * Unboxed metric summary for dense analytical strips and headers.
 */
export const StatDisplay: React.FC<StatDisplayProps> = ({
  label,
  value,
  helper,
  tone = 'neutral',
  className = '',
}) => {
  const toneClass = SEMANTIC_TONE_CLASSES[tone];

  return (
    <div data-cf-ui="true" className={`min-w-0 ${className}`}>
      <div className="text-xs font-medium text-[var(--cf-text-muted)]">
        {label}
      </div>
      <div className="mt-1 cf-text-kpi">{value}</div>
      {helper && (
        <div className={`mt-1 text-xs font-medium ${toneClass.text}`}>
          {helper}
        </div>
      )}
    </div>
  );
};
