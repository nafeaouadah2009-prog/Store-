import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { ICON_STROKE_WIDTH } from '../../styles/designTokens';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastRecord extends ToastInput {
  id: string;
  tone: ToastTone;
  durationMs: number;
}

interface ToastContextValue {
  notify: (toast: ToastInput) => string;
  dismiss: (id: string) => void;
  clearAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const MAX_TOASTS = 4;

const TONE_STYLES: Record<
  ToastTone,
  {
    container: string;
    iconWrap: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  info: {
    container: 'border-[var(--cf-info-border)] bg-[var(--cf-bg-elevated)]',
    iconWrap:
      'bg-[var(--cf-info-soft)] text-[var(--cf-info-text)] border-[var(--cf-info-border)]',
    Icon: Info,
  },
  success: {
    container: 'border-[var(--cf-success-border)] bg-[var(--cf-bg-elevated)]',
    iconWrap:
      'bg-[var(--cf-success-soft)] text-[var(--cf-success-text)] border-[var(--cf-success-border)]',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'border-[var(--cf-warning-border)] bg-[var(--cf-bg-elevated)]',
    iconWrap:
      'bg-[var(--cf-warning-soft)] text-[var(--cf-warning-text)] border-[var(--cf-warning-border)]',
    Icon: AlertTriangle,
  },
  error: {
    container: 'border-[var(--cf-danger-border)] bg-[var(--cf-bg-elevated)]',
    iconWrap:
      'bg-[var(--cf-danger-soft)] text-[var(--cf-danger-text)] border-[var(--cf-danger-border)]',
    Icon: XCircle,
  },
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  const notify = useCallback(
    ({ title, message, tone = 'info', durationMs = 4500 }: ToastInput) => {
      const id = `cf-toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const record: ToastRecord = { id, title, message, tone, durationMs };

      setToasts((prev) => {
        const next = [record, ...prev];
        if (next.length > MAX_TOASTS) {
          const evicted = next.slice(MAX_TOASTS);
          evicted.forEach((item) => {
            const t = timersRef.current.get(item.id);
            if (t !== undefined) {
              window.clearTimeout(t);
              timersRef.current.delete(item.id);
            }
          });
          return next.slice(0, MAX_TOASTS);
        }
        return next;
      });

      if (durationMs > 0) {
        const timerId = window.setTimeout(() => {
          dismiss(id);
        }, durationMs);
        timersRef.current.set(id, timerId);
      }

      return id;
    },
    [dismiss]
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      timersRef.current.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ notify, dismiss, clearAll }),
    [notify, dismiss, clearAll]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Accessible Global Notification Stack (RTL-aware logical end alignment) */}
      {toasts.length > 0 && (
        <div
          aria-label="Workspace notifications"
          className="pointer-events-none fixed bottom-20 end-4 lg:bottom-6 lg:end-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm"
        >
          {toasts.map((toast) => {
            const style = TONE_STYLES[toast.tone];
            const Icon = style.Icon;
            return (
              <div
                key={toast.id}
                role={toast.tone === 'error' ? 'alert' : 'status'}
                aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
                data-cf-ui="true"
                className={`pointer-events-auto cf-animate-toast rounded-[var(--cf-radius-lg)] border px-4 py-3.5 shadow-[var(--cf-shadow-md)] flex items-start gap-3 ${style.container}`}
              >
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--cf-radius-sm)] border ${style.iconWrap}`}
                >
                  <Icon
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[var(--cf-text-primary)] leading-snug">
                    {toast.title}
                  </div>
                  {toast.message && (
                    <p className="mt-0.5 text-xs text-[var(--cf-text-secondary)] leading-relaxed">
                      {toast.message}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label={`Dismiss notification: ${toast.title}`}
                  className="rounded-[var(--cf-radius-sm)] p-1.5 text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors shrink-0 cursor-pointer"
                >
                  <X
                    className="h-3.5 w-3.5"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Graceful no-op fallback for isolated unit tests
    return {
      notify: () => '',
      dismiss: () => undefined,
      clearAll: () => undefined,
    };
  }
  return ctx;
}
