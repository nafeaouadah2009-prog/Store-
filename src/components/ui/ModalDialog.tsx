import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { ICON_STROKE_WIDTH, SURFACE_TOKENS } from '../../styles/designTokens';
import { useBackLayer } from '../../lib/androidBackHandler';

type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

interface ModalDialogProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  size?: ModalSize;
  maxWidthClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const ModalDialog: React.FC<ModalDialogProps> = ({
  isOpen,
  title,
  subtitle,
  onClose,
  size = 'md',
  maxWidthClass,
  footer,
  children,
}) => {
  const titleId = useId();
  const subtitleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const FOCUSABLE_SELECTOR =
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const getFocusableElements = (): HTMLElement[] => {
      if (!panelRef.current) return [];
      return Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    };

    const focusTimer = window.setTimeout(() => {
      const focusables = getFocusableElements();
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panelRef.current?.focus();
      }
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key === 'Tab') {
        const focusables = getFocusableElements();
        if (focusables.length === 0) {
          event.preventDefault();
          panelRef.current?.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !panelRef.current?.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !panelRef.current?.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="cf-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[var(--cf-bg-overlay)] backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={subtitle ? subtitleId : undefined}
        >
          <div
            className="fixed inset-0"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            data-cf-ui="true"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 w-full ${
              maxWidthClass || SIZE_CLASSES[size]
            } ${SURFACE_TOKENS.modal} max-h-[90dvh] flex flex-col outline-none`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--cf-border-subtle)] px-5 sm:px-6 py-4 shrink-0">
              <div className="min-w-0">
                <h2
                  id={titleId}
                  className="font-editorial text-lg sm:text-xl font-medium text-[var(--cf-text-primary)] tracking-tight"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p
                    id={subtitleId}
                    className="mt-1 text-xs text-[var(--cf-text-muted)] leading-relaxed"
                  >
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={
                  typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
                    ? 'إغلاق النافذة'
                    : 'Close dialog'
                }
                className="inline-flex items-center justify-center rounded-[var(--cf-radius-md)] p-2 min-h-[40px] min-w-[40px] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
              >
                <X className="h-4 w-4" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 sm:px-6 py-5 overflow-y-auto flex-1">
              {children}
            </div>

            {footer && (
              <div className="px-5 sm:px-6 py-4 border-t border-[var(--cf-border-subtle)] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined'
    ? createPortal(modalContent, document.body)
    : isOpen
    ? modalContent
    : null;
};
