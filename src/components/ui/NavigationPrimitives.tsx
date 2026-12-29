import React from 'react';
import { ChevronRight } from 'lucide-react';
import {
  CREATIVE_ACCENT_TOKENS,
  type CreativeAccentKey,
  ICON_STROKE_WIDTH,
} from '../../styles/designTokens';
import { Tooltip } from './Tooltip';

export interface NavItemProps {
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  active?: boolean;
  collapsed?: boolean;
  badgeCount?: number;
  stageNumber?: number;
  accent?: CreativeAccentKey;
  tooltipPlacement?: 'left' | 'right' | 'top' | 'bottom' | 'start' | 'end';
  onClick: () => void;
  className?: string;
}

/**
 * Standardized sidebar navigation item supporting collapsed tooltips,
 * coordinated multi-accent active states, pressed feedback, accessible aria-current,
 * and seamless RTL/LTR alignment.
 */
export const NavItem: React.FC<NavItemProps> = ({
  label,
  icon: Icon,
  active = false,
  collapsed = false,
  badgeCount,
  stageNumber,
  accent = 'purple',
  tooltipPlacement = 'end',
  onClick,
  className = '',
}) => {
  const accentStyle = CREATIVE_ACCENT_TOKENS[accent];

  const buttonEl = (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      data-cf-ui="true"
      className={`group relative w-full flex items-center ${
        collapsed ? 'justify-center px-2' : 'justify-between px-3'
      } gap-2.5 rounded-[var(--cf-radius-md)] py-2 text-[13px] transition-all duration-150 active:scale-[0.985] whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
        active
          ? `${accentStyle.softSurface} border font-semibold shadow-[var(--cf-shadow-xs)]`
          : 'border border-transparent text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] font-medium'
      } ${className}`}
    >
      {/* Subtle logical inline-start active rail (compositor opacity/scale) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute start-1 top-1/2 -translate-y-1/2 w-[3px] rounded-full ${accentStyle.dot} transition-all duration-150 ${
          active ? 'h-4 opacity-100 scale-y-100' : 'h-2 opacity-0 scale-y-50'
        }`}
      />

      <span className="flex items-center gap-2.5 min-w-0">
        <Icon
          className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
            active
              ? accentStyle.icon
              : 'text-[var(--cf-text-muted)] group-hover:text-[var(--cf-text-primary)]'
          }`}
          strokeWidth={active ? 2 : ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        {!collapsed && <span className="truncate">{label}</span>}
      </span>

      {!collapsed && (typeof badgeCount === 'number' || typeof stageNumber === 'number') && (
        <span
          className={`text-[11px] font-mono tabular-nums ms-2 shrink-0 ${
            active ? `${accentStyle.text} font-semibold` : 'text-[var(--cf-text-muted)]'
          }`}
        >
          {typeof badgeCount === 'number' ? badgeCount : `0${stageNumber}`}
        </span>
      )}
    </button>
  );

  if (collapsed) {
    return (
      <Tooltip
        content={
          typeof badgeCount === 'number' ? `${label} · ${badgeCount}` : label
        }
        placement={tooltipPlacement}
      >
        {buttonEl}
      </Tooltip>
    );
  }

  return buttonEl;
};

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
  current?: boolean;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({
  items,
  className = '',
}) => {
  return (
    <nav
      aria-label="Breadcrumb"
      data-cf-ui="true"
      className={`flex items-center gap-1.5 text-sm min-w-0 ${className}`}
    >
      <ol className="flex items-center gap-1.5 min-w-0">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1 || item.current;
          return (
            <li key={`${idx}-${item.label}`} className="flex items-center gap-1.5 min-w-0">
              {idx > 0 && (
                <ChevronRight
                  className="h-3.5 w-3.5 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              )}
              {item.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] transition-colors whitespace-nowrap truncate cursor-pointer"
                >
                  {item.label}
                </button>
              ) : (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={`whitespace-nowrap truncate ${
                    isLast
                      ? 'font-semibold text-[var(--cf-text-primary)]'
                      : 'text-[var(--cf-text-muted)]'
                  }`}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export interface TabOption<T extends string = string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  disabled?: boolean;
}

export interface TabsProps<T extends string = string> {
  ariaLabel: string;
  options: TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'underline' | 'segmented';
  className?: string;
}

/**
 * Accessible horizontal tabs supporting both hairline underline and
 * restrained segmented variants with single-line labels.
 */
export function Tabs<T extends string = string>({
  ariaLabel,
  options,
  value,
  onChange,
  variant = 'underline',
  className = '',
}: TabsProps<T>) {
  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    const enabledIndices = options
      .map((opt, i) => (opt.disabled ? -1 : i))
      .filter((i) => i >= 0);
    if (enabledIndices.length === 0) return;

    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    let targetIndex: number | null = null;

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      const forward = isRtl ? event.key === 'ArrowLeft' : event.key === 'ArrowRight';
      const pos = enabledIndices.indexOf(currentIndex);
      if (pos >= 0) {
        const nextPos =
          (pos + (forward ? 1 : -1) + enabledIndices.length) % enabledIndices.length;
        targetIndex = enabledIndices[nextPos];
      }
    } else if (event.key === 'Home') {
      targetIndex = enabledIndices[0];
    } else if (event.key === 'End') {
      targetIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIndex !== null) {
      event.preventDefault();
      const targetOpt = options[targetIndex];
      if (targetOpt) {
        onChange(targetOpt.value);
        const tablist = event.currentTarget.closest('[role="tablist"]');
        const tabs = tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
        tabs?.[targetIndex]?.focus();
      }
    }
  };

  if (variant === 'segmented') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        data-cf-ui="true"
        className={`inline-flex flex-wrap items-center gap-1 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)] p-1 max-w-full ${className}`}
      >
        {options.map((opt, idx) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              disabled={opt.disabled}
              onClick={() => onChange(opt.value)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`inline-flex items-center gap-1.5 rounded-[var(--cf-radius-sm)] px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 min-h-[36px] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed ${
                active
                  ? 'bg-[var(--cf-bg-elevated)] text-[var(--cf-text-primary)] shadow-[var(--cf-shadow-xs)] border border-[var(--cf-border-subtle)]'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] border border-transparent'
              }`}
            >
              {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
              <span>{opt.label}</span>
              {typeof opt.count === 'number' && (
                <span className="font-mono tabular-nums text-[11px] text-[var(--cf-text-muted)]">
                  {opt.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-cf-ui="true"
      className={`flex items-center gap-1 overflow-x-auto border-b border-[var(--cf-border-subtle)] max-w-full ${className}`}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
            className={`relative inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed border-b-2 -mb-px ${
              active
                ? 'border-[var(--cf-primary)] text-[var(--cf-primary-text)] font-semibold'
                : 'border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:border-[var(--cf-border-default)]'
            }`}
          >
            {opt.icon && <span aria-hidden="true">{opt.icon}</span>}
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span className="font-mono tabular-nums text-[11px] text-[var(--cf-text-muted)]">
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export interface MobileNavItemProps {
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  active?: boolean;
  /** Subtle highlight when a secondary destination inside a drawer is active (does not set aria-current) */
  highlighted?: boolean;
  accent?: CreativeAccentKey;
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaLabel?: string;
  onClick: () => void;
  className?: string;
}

export const MobileNavItem: React.FC<MobileNavItemProps> = ({
  label,
  icon: Icon,
  active = false,
  highlighted = false,
  accent = 'purple',
  ariaExpanded,
  ariaControls,
  ariaLabel,
  onClick,
  className = '',
}) => {
  const isEmphasized = active || highlighted;
  const accentStyle = CREATIVE_ACCENT_TOKENS[accent];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      aria-label={ariaLabel}
      data-cf-ui="true"
      className={`relative flex flex-col items-center justify-center rounded-[var(--cf-radius-md)] py-1.5 px-1 min-h-[46px] min-w-0 transition-all duration-150 active:scale-[0.96] whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] ${
        isEmphasized
          ? `${accentStyle.softSurface} border font-semibold`
          : 'border border-transparent text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] font-medium'
      } ${className}`}
    >
      {/* Subtle top active bar */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-0.5 inset-x-3 h-[2.5px] rounded-full ${accentStyle.dot} transition-all duration-150 ${
          isEmphasized ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50'
        }`}
      />
      <Icon
        className={`h-[18px] w-[18px] shrink-0 transition-colors duration-150 ${
          isEmphasized ? accentStyle.icon : ''
        }`}
        strokeWidth={isEmphasized ? 2 : ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className="mt-1 text-[10px] leading-none truncate max-w-full px-0.5">
        {label}
      </span>
    </button>
  );
};
