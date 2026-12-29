import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import {
  ICON_STROKE_WIDTH,
  SEMANTIC_TONE_CLASSES,
} from '../../styles/designTokens';
import { Button } from './Button';
import { ModalDialog } from './ModalDialog';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const ALERT_ICONS: Record<
  AlertTone,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Restrained inline alert using all-around hairline borders and soft
 * semantic tint surfaces paired with a semantic icon (no thick accent stripes).
 */
export const Alert: React.FC<AlertProps> = ({
  tone = 'info',
  title,
  description,
  action,
  onDismiss,
  className = '',
}) => {
  const Icon = ALERT_ICONS[tone];
  const toneStyles = SEMANTIC_TONE_CLASSES[tone];

  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      data-cf-ui="true"
      className={`rounded-[var(--cf-radius-md)] border px-4 py-3 flex items-start justify-between gap-3 ${toneStyles.surface} ${className}`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <Icon
          className={`mt-0.5 h-4 w-4 shrink-0 ${toneStyles.icon}`}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          {title && (
            <div className="text-xs sm:text-sm font-semibold text-[var(--cf-text-primary)] leading-snug">
              {title}
            </div>
          )}
          {description && (
            <div
              className={`${
                title ? 'mt-0.5' : ''
              } text-xs text-[var(--cf-text-secondary)] leading-relaxed`}
            >
              {description}
            </div>
          )}
        </div>
      </div>

      {(action || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss alert"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--cf-radius-xs)] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'destructive';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Standardized accessible confirmation dialog built on ModalDialog.
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'default',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  return (
    <ModalDialog
      isOpen={isOpen}
      title={title}
      onClose={onCancel}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'destructive' ? 'destructive' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-[var(--cf-text-secondary)] leading-relaxed">
        {description}
      </div>
    </ModalDialog>
  );
};
