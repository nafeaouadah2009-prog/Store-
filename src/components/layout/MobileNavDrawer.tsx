import React, { useEffect, useRef } from 'react';
import {
  Globe,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  X,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import {
  InterfaceLanguage,
  PageId,
  UserSettings,
  WORKFLOW_STAGES,
  WorkflowStage,
} from '../../types/creatorflow';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import {
  CREATIVE_ACCENT_TOKENS,
  ICON_STROKE_WIDTH,
  PAGE_ACCENT_MAP,
  STAGE_ACCENT_MAP,
} from '../../styles/designTokens';
import { useBackLayer } from '../../lib/androidBackHandler';
import { useI18n } from '../../i18n';
import { STAGE_TO_PAGE } from '../ui/WorkflowProgressBar';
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
  locale?: InterfaceLanguage;
  onChangeLocale?: (next: InterfaceLanguage) => void;
  effectiveTheme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  activeStage?: WorkflowStage;
  onNavigateStage?: (stage: WorkflowStage) => void;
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
  locale: localeProp,
  onChangeLocale,
  effectiveTheme = 'dark',
  onToggleTheme,
  activeStage,
  onNavigateStage,
  authUser,
  onOpenAuthModal,
  onSignOut,
}) => {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const i18n = useI18n();
  const dict = i18n.dict;
  const locale: InterfaceLanguage = localeProp ?? (isRtl ? 'ar-SA' : 'en-US');

  useBackLayer(isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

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
      <div
        className="fixed inset-0 bg-[var(--cf-bg-overlay)] backdrop-blur-[2px] cf-backdrop-enter"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={drawerRef}
        className="relative z-10 flex h-full w-[304px] max-w-[88vw] flex-col justify-between bg-[var(--cf-bg-sidebar)] border-e border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-lg)] cf-drawer-enter pb-[env(safe-area-inset-bottom)]"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--cf-border-subtle)]">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-start rounded-[var(--cf-radius-md)] min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] cf-brand-surface text-white shadow-[var(--cf-shadow-xs)]">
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
            aria-label={dict.nav.closeMenu}
            className="inline-flex items-center justify-center rounded-[var(--cf-radius-md)] min-h-[44px] min-w-[44px] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
          >
            <X className="h-5 w-5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content: Account Summary + Quick Language/Theme + 8-Stage Strip + Grouped Tools */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {/* Quick Account & Session Card */}
          <div className="rounded-[var(--cf-radius-lg)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleSelect('settings')}
                className="flex items-center gap-2.5 min-w-0 text-start cursor-pointer"
              >
                <Avatar
                  name={userProfile.displayName}
                  src={userProfile.avatarPreviewUrl}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--cf-text-primary)]">
                    {userProfile.displayName}
                  </div>
                  <div className="truncate text-[11px] text-[var(--cf-text-muted)]">
                    {authUser ? authUser.email : dict.common.guestMode}
                  </div>
                </div>
              </button>
              {authUser ? (
                <ShieldCheck
                  className="h-4 w-4 text-[var(--cf-success)] shrink-0"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              ) : (
                <UserRound
                  className="h-4 w-4 text-[var(--cf-text-muted)] shrink-0"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[var(--cf-border-subtle)]">
              {onChangeLocale && (
                <button
                  type="button"
                  onClick={() => onChangeLocale(locale === 'ar-SA' ? 'en-US' : 'ar-SA')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2.5 min-h-[38px] text-xs font-semibold text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-card)] cursor-pointer"
                >
                  <Globe className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  <span>{locale === 'ar-SA' ? 'English' : 'العربية'}</span>
                </button>
              )}

              {onToggleTheme && (
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] px-2.5 min-h-[38px] text-xs font-semibold text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-card)] cursor-pointer"
                >
                  {effectiveTheme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-[var(--cf-accent)] shrink-0" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  )}
                  <span>
                    {effectiveTheme === 'dark'
                      ? dict.common.lightMode
                      : dict.common.darkMode}
                  </span>
                </button>
              )}
            </div>

            {onOpenAuthModal && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuthModal();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-primary-text)] hover:underline min-h-[36px] cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  <span>
                    {authUser
                      ? isRtl
                        ? 'إدارة الجلسة السحابية'
                        : 'Manage Cloud Session'
                      : `${dict.common.signIn} / ${dict.common.createAccount}`}
                  </span>
                </button>
                {authUser && onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      void onSignOut();
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--cf-danger-text)] hover:underline min-h-[36px] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                    <span>{dict.common.signOut}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 8-Stage Creative Pipeline Quick Strip */}
          <div className="space-y-2">
            <div className="px-1 text-[11px] font-semibold text-[var(--cf-text-muted)]">
              {dict.nav.pipelineTitle}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {WORKFLOW_STAGES.map((stage, idx) => {
                const targetPage = STAGE_TO_PAGE[stage];
                const isStageCurrent = activeStage === stage || activePage === targetPage;
                const stageAccent = CREATIVE_ACCENT_TOKENS[STAGE_ACCENT_MAP[stage]];
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => {
                      if (onNavigateStage) {
                        onNavigateStage(stage);
                      } else {
                        handleSelect(targetPage);
                      }
                      onClose();
                    }}
                    className={`flex items-center gap-1.5 rounded-[var(--cf-radius-md)] border px-2.5 py-2 text-start text-xs font-medium min-h-[40px] transition-colors cursor-pointer ${
                      isStageCurrent
                        ? `${stageAccent.softSurface} font-semibold shadow-[var(--cf-shadow-xs)]`
                        : 'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full shrink-0 ${stageAccent.dot}`} aria-hidden="true" />
                    <span className="font-mono text-[10px] opacity-65 shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="truncate">{i18n.getStageLabel(stage, true)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Full 15-Destination Grouped Navigation */}
          <nav
            aria-label={isRtl ? 'أقسام مساحة العمل' : 'Mobile Workspace Navigation'}
            className="space-y-4"
          >
            {NAVIGATION_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1">
                <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--cf-text-muted)]">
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
                    stageNumber={item.stageNumber}
                    accent={PAGE_ACCENT_MAP[item.id]}
                    onClick={() => handleSelect(item.id)}
                    className="min-h-[44px] py-2.5"
                  />
                ))}
              </div>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
};
