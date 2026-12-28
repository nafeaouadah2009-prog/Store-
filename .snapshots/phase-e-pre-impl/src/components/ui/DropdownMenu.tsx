import React, { useEffect, useId, useRef, useState } from 'react';
import { SURFACE_TOKENS } from '../../styles/designTokens';
import { useBackLayer } from '../../lib/androidBackHandler';

export interface DropdownMenuItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

interface DropdownMenuProps {
  trigger: (props: {
    isOpen: boolean;
    toggle: () => void;
    buttonProps: {
      'aria-haspopup': 'menu';
      'aria-expanded': boolean;
      'aria-controls': string;
    };
  }) => React.ReactNode;
  items: DropdownMenuItem[];
  headerLabel?: string;
  align?: 'start' | 'end';
  menuWidthClass?: string;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({
  trigger,
  items,
  headerLabel,
  align = 'start',
  menuWidthClass = 'w-64',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useBackLayer(isOpen, () => setIsOpen(false));

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        const triggerBtn = containerRef.current?.querySelector<HTMLElement>(
          '[aria-haspopup="menu"]'
        );
        triggerBtn?.focus();
        return;
      }
      if (
        event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Home' ||
        event.key === 'End'
      ) {
        const focusable = menuRef.current?.querySelectorAll<HTMLButtonElement>(
          'button[role="menuitem"]:not(:disabled)'
        );
        if (!focusable || focusable.length === 0) return;
        event.preventDefault();
        if (event.key === 'Home') {
          focusable[0]?.focus();
          return;
        }
        if (event.key === 'End') {
          focusable[focusable.length - 1]?.focus();
          return;
        }
        const activeIndex = Array.from(focusable).indexOf(
          document.activeElement as HTMLButtonElement
        );
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIndex =
          activeIndex === -1
            ? delta > 0
              ? 0
              : focusable.length - 1
            : (activeIndex + delta + focusable.length) % focusable.length;
        focusable[nextIndex]?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-flex min-w-0">
      {trigger({
        isOpen,
        toggle: () => setIsOpen((prev) => !prev),
        buttonProps: {
          'aria-haspopup': 'menu',
          'aria-expanded': isOpen,
          'aria-controls': menuId,
        },
      })}

      {isOpen && (
        <div
          id={menuId}
          ref={menuRef}
          role="menu"
          data-cf-ui="true"
          className={`absolute top-full mt-2 z-40 ${menuWidthClass} max-w-[calc(100vw-2rem)] ${SURFACE_TOKENS.popover} p-1.5 cf-animate-scale ${
            align === 'end' ? 'end-0' : 'start-0'
          }`}
        >
          {headerLabel && (
            <div className="px-3 py-2 text-[11px] font-medium text-[var(--cf-text-muted)] border-b border-[var(--cf-border-subtle)] mb-1">
              {headerLabel}
            </div>
          )}
          <div className="max-h-72 overflow-y-auto space-y-0.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  item.onSelect();
                  setIsOpen(false);
                }}
                className={`w-full flex items-start gap-2.5 rounded-[var(--cf-radius-md)] px-3 py-2 min-h-[38px] text-start text-xs transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-45 disabled:cursor-not-allowed ${
                  item.danger
                    ? 'text-[var(--cf-danger-text)] hover:bg-[var(--cf-danger-soft)]'
                    : item.active
                    ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary-text)] border border-[var(--cf-primary-border)] font-semibold'
                    : 'text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] border border-transparent'
                }`}
              >
                {item.icon && (
                  <span className="mt-0.5 shrink-0 text-[var(--cf-text-muted)]">
                    {item.icon}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium truncate">
                    {item.label}
                  </span>
                  {item.description && (
                    <span className="block text-[11px] text-[var(--cf-text-muted)] truncate mt-0.5">
                      {item.description}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
