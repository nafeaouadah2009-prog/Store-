import React, { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  content: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end';
  disabled?: boolean;
  children: React.ReactElement;
}

interface TooltipCoords {
  top: number;
  left: number;
  transform: string;
}

const GAP_PX = 8;

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  placement = 'top',
  disabled = false,
  children,
}) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tooltipId = useId();

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;

    const rect = el.getBoundingClientRect();
    const isRtl =
      document.documentElement.dir === 'rtl' ||
      getComputedStyle(el).direction === 'rtl';

    let resolved: 'top' | 'bottom' | 'left' | 'right';
    if (placement === 'start') {
      resolved = isRtl ? 'right' : 'left';
    } else if (placement === 'end') {
      resolved = isRtl ? 'left' : 'right';
    } else {
      resolved = placement;
    }

    if (resolved === 'top') {
      setCoords({
        top: rect.top - GAP_PX,
        left: rect.left + rect.width / 2,
        transform: 'translate(-50%, -100%)',
      });
    } else if (resolved === 'bottom') {
      setCoords({
        top: rect.bottom + GAP_PX,
        left: rect.left + rect.width / 2,
        transform: 'translate(-50%, 0)',
      });
    } else if (resolved === 'left') {
      setCoords({
        top: rect.top + rect.height / 2,
        left: rect.left - GAP_PX,
        transform: 'translate(-100%, -50%)',
      });
    } else {
      setCoords({
        top: rect.top + rect.height / 2,
        left: rect.right + GAP_PX,
        transform: 'translate(0, -50%)',
      });
    }
  }, [placement]);

  useLayoutEffect(() => {
    if (!visible) return;
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [visible, updatePosition]);

  if (disabled || !content) {
    return children;
  }

  return (
    <span
      ref={triggerRef}
      className="relative inline-flex max-w-full"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocusCapture={() => setVisible(true)}
      onBlurCapture={() => setVisible(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setVisible(false);
      }}
    >
      {children}
      {visible &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            id={tooltipId}
            role="tooltip"
            data-cf-ui="true"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: coords.transform,
            }}
            className="pointer-events-none z-[100] whitespace-nowrap rounded-[var(--cf-radius-sm)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-tooltip)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--cf-text-tooltip)] shadow-[var(--cf-shadow-md)]"
          >
            {content}
          </span>,
          document.body
        )}
    </span>
  );
};
