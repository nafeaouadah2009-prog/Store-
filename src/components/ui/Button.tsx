import React from 'react';
import { Loader2 } from 'lucide-react';
import { ICON_STROKE_WIDTH } from '../../styles/designTokens';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'ghost'
  | 'destructive';

export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] active:bg-[var(--cf-primary-active)] text-[var(--cf-primary-foreground)] border border-transparent shadow-[var(--cf-shadow-xs)]',
  secondary:
    'bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] text-[var(--cf-text-primary)] border border-[var(--cf-border-default)] hover:border-[var(--cf-border-strong)] shadow-[var(--cf-shadow-xs)]',
  tertiary:
    'bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary-border)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)]',
  ghost:
    'bg-transparent hover:bg-[var(--cf-bg-surface)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] border border-transparent',
  destructive:
    'bg-[var(--cf-danger)] hover:bg-[var(--cf-danger-hover)] text-white border border-transparent shadow-[var(--cf-shadow-xs)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 py-1.5 text-xs gap-1.5 rounded-[var(--cf-radius-sm)]',
  md: 'min-h-[40px] px-4 py-2 text-xs font-semibold gap-2 rounded-[var(--cf-radius-md)]',
  lg: 'min-h-[44px] px-5 py-2.5 text-sm font-semibold gap-2 rounded-[var(--cf-radius-md)]',
};

const ICON_BTN_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] min-w-[36px] p-1.5 rounded-[var(--cf-radius-sm)]',
  md: 'min-h-[40px] min-w-[40px] p-2 rounded-[var(--cf-radius-md)]',
  lg: 'min-h-[44px] min-w-[44px] p-2.5 rounded-[var(--cf-radius-md)]',
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

/**
 * Standardized CreatorFlow action button supporting primary, secondary,
 * tertiary, ghost, destructive, loading, and disabled states across
 * Light Mode, Dark Mode, LTR, and RTL.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'secondary',
      size = 'md',
      loading = false,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      type = 'button',
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-cf-ui="true"
        className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 cursor-pointer select-none transition-all duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${
          VARIANT_CLASSES[variant]
        } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {loading ? (
          <Loader2
            className="h-3.5 w-3.5 animate-spin shrink-0"
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
        ) : (
          leftIcon && <span className="inline-flex shrink-0">{leftIcon}</span>
        )}
        <span className="truncate">{loading && loadingText ? loadingText : children}</span>
        {!loading && rightIcon && (
          <span className="inline-flex shrink-0">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  variant?: Extract<ButtonVariant, 'secondary' | 'tertiary' | 'ghost' | 'destructive'>;
  size?: ButtonSize;
  loading?: boolean;
  icon: React.ReactNode;
}

/**
 * Accessible icon-only action control enforcing an explicit aria-label
 * and >= 36–44px touch targets.
 */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      variant = 'ghost',
      size = 'md',
      loading = false,
      disabled,
      type = 'button',
      icon,
      className = '',
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-cf-ui="true"
        className={`inline-flex items-center justify-center shrink-0 cursor-pointer select-none transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
          VARIANT_CLASSES[variant]
        } ${ICON_BTN_SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {loading ? (
          <Loader2
            className="h-4 w-4 animate-spin"
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
        ) : (
          icon
        )}
      </button>
    );
  }
);

IconButton.displayName = 'IconButton';
