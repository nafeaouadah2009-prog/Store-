import React, { useEffect, useRef } from 'react';
import { LogIn, LogOut, ShieldCheck, X } from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import { PageId, UserSettings } from '../../types/creatorflow';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import { ICON_STROKE_WIDTH } from '../../styles/designTokens';
import { useBackLayer } from '../../lib/androidBackHandler';
import { NavItem } from '../ui/NavigationPrimitives';
import { Avatar } from '../ui/DataDisplay';

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  projectCount: number;
  mediaCount: number;
  openTaskCount?: number;
  userProfile: UserSettings['profile'];
  isRtl: boolean;
  authUser?: AppwriteAuthUser | null;
  onOpenAuthModal?: () => void;
  onSignOut?: () => Promise<void>;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  isOpen,
  onClose,
  activePage,
  onSelectPage,
  projectCount,
  mediaCount,
  openTaskCount,
  userProfile,
  isRtl,
  authUser,
  onOpenAuthModal,
  onSignOut,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus cleanly into the drawer once mounted
    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && drawerRef.current) {
        const focusable = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previouslyFocusedRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getBadgeCount = (badgeKey?: 'projects' | 'media' | 'tasks') => {
    if (badgeKey === 'projects') return projectCount;
    if (badgeKey === 'media') return mediaCount;
    if (badgeKey === 'tasks') {
      return openTaskCount && openTaskCount > 0 ? openTaskCount : undefined;
    }
    return undefined;
  };

  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    onClose();
  };

  return (
    <div
      id="cf-mobile-nav-drawer"
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'قائمة التنقل الرئيسية' : 'Workspace Navigation Menu'}
      data-cf-ui="true"
      className="fixed inset-0 z-50 lg:hidden flex"
    >
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-[var(--cf-bg-overlay)] backdrop-blur-[2px] cf-backdrop-enter"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Logical inline-start slide-over panel */}
      <div
        ref={drawerRef}
        className="relative z-10 flex h-full w-[296px] max-w-[86vw] flex-col justify-between bg-[var(--cf-bg-sidebar)] border-e border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-lg)] cf-drawer-enter pb-[env(safe-area-inset-bottom)]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-[var(--cf-border-subtle)]">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-start rounded-[var(--cf-radius-md)] min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)]">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 17L12 5l7 12H5Z" />
                <path d="M9.2 13.5h5.6" />
              </svg>
            </div>
            <span className="font-editorial text-[17px] font-semibold tracking-tight text-[var(--cf-text-primary)] whitespace-nowrap shrink-0">
              CreatorFlow
            </span>
          </button>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق قائمة التنقل' : 'Close navigation menu'}
            className="inline-flex items-center justify-center rounded-[var(--cf-radius-md)] min-h-[44px] min-w-[44px] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <X className="h-5 w-5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable 15-destination grouped navigation */}
        <nav
          aria-label={isRtl ? 'أقسام مساحة العمل' : 'Mobile Workspace Navigation'}
          className="flex-1 overflow-y-auto px-3 py-3 space-y-5"
        >
          {NAVIGATION_GROUPS.map((group) => (
            <div key={group.id} className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium text-[var(--cf-text-muted)]">
                {isRtl ? group.titleAr : group.title}
              </div>
              {group.items.map((item) => (
                <NavItem
                  key={item.id}
                  label={isRtl ? item.labelAr : item.label}
                  icon={item.icon}
                  active={activePage === item.id}
                  collapsed={false}
                  badgeCount={getBadgeCount(item.badgeKey)}
                  onClick={() => handleSelect(item.id)}
                  className="min-h-[44px] py-2.5"
                />
              ))}
            </div>
          ))}
        </nav>

        {/* Drawer Footer: Account Session + Creator Profile */}
        <div className="border-t border-[var(--cf-border-subtle)] p-3 space-y-2.5 bg-[var(--cf-bg-sidebar)]">
          <div className="rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] px-3 py-2.5 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              {authUser ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--cf-success-text)] font-medium truncate">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                  <span className="truncate">{authUser.email || 'Signed In'}</span>
                </span>
              ) : (
                <span className="text-[var(--cf-text-secondary)] font-medium truncate">
                  {isRtl ? 'وضع الضيف · تخزين محلي' : 'Guest Mode · Local Storage'}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
              {authUser ? (
                <>
                  {onOpenAuthModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAuthModal();
                      }}
                      className="text-xs font-medium text-[var(--cf-primary-text)] hover:underline min-h-[36px] inline-flex items-center cursor-pointer"
                    >
                      {isRtl ? 'معلومات الجلسة' : 'Session Info'}
                    </button>
                  )}
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        void onSignOut();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cf-danger-text)] hover:underline min-h-[36px] cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                      <span>{isRtl ? 'تسجيل الخروج' : 'Sign Out'}</span>
                    </button>
                  )}
                </>
              ) : (
                onOpenAuthModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuthModal();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline min-h-[36px] cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                    <span>{isRtl ? 'تسجيل الدخول / إنشاء حساب' : 'Sign In / Create Account'}</span>
                  </button>
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSelect('settings')}
            className="w-full flex items-center gap-2.5 p-2 min-h-[48px] rounded-[var(--cf-radius-md)] text-start hover:bg-[var(--cf-bg-surface)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <Avatar
              name={userProfile.displayName}
              src={userProfile.avatarPreviewUrl}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[var(--cf-text-primary)]">
                {userProfile.displayName}
              </div>
              <div className="truncate text-[11px] text-[var(--cf-text-muted)]">
                {userProfile.handle}
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
