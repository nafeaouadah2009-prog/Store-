import React from 'react';
import {
  LogIn,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import { PageId, UserSettings } from '../../types/creatorflow';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import { ICON_STROKE_WIDTH, PAGE_ACCENT_MAP } from '../../styles/designTokens';
import { Tooltip } from '../ui/Tooltip';
import { NavItem } from '../ui/NavigationPrimitives';
import { Avatar } from '../ui/DataDisplay';
import { MobileNavDrawer } from './MobileNavDrawer';

export interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  projectCount: number;
  mediaCount: number;
  openTaskCount?: number;
  userProfile: UserSettings['profile'];
  isRtl: boolean;
  locale?: import('../../types/creatorflow').InterfaceLanguage;
  onChangeLocale?: (next: import('../../types/creatorflow').InterfaceLanguage) => void;
  effectiveTheme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  activeStage?: import('../../types/creatorflow').WorkflowStage;
  onNavigateStage?: (stage: import('../../types/creatorflow').WorkflowStage) => void;
  authUser?: AppwriteAuthUser | null;
  onOpenAuthModal?: () => void;
  onSignOut?: () => Promise<void>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
  projectCount,
  mediaCount,
  openTaskCount,
  userProfile,
  isRtl,
  locale,
  onChangeLocale,
  effectiveTheme,
  onToggleTheme,
  activeStage,
  onNavigateStage,
  authUser,
  onOpenAuthModal,
  onSignOut,
}) => {
  const getBadgeCount = (badgeKey?: 'projects' | 'media' | 'tasks') => {
    if (badgeKey === 'projects') return projectCount;
    if (badgeKey === 'media') return mediaCount;
    if (badgeKey === 'tasks') {
      return openTaskCount && openTaskCount > 0 ? openTaskCount : undefined;
    }
    return undefined;
  };

  const handleNavClick = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const collapseLabel = collapsed
    ? isRtl
      ? 'توسيع الشريط الجانبي'
      : 'Expand sidebar'
    : isRtl
    ? 'طي الشريط الجانبي'
    : 'Collapse sidebar';

  return (
    <>
      {/* Desktop Collapsible Sidebar (RTL-aware logical start-0 placement) */}
      <aside
        aria-label={isRtl ? 'الشريط الجانبي لمساحة العمل' : 'Workspace sidebar'}
        data-cf-ui="true"
        className={`hidden lg:fixed lg:inset-y-0 lg:start-0 lg:z-30 lg:flex lg:flex-col bg-[var(--cf-bg-sidebar)] border-e border-[var(--cf-border-subtle)] shadow-[var(--cf-shadow-xs)] transition-[width] duration-200 ease-out select-none ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[256px]'
        }`}
      >
        {/* Top Brand Area & Collapse Control */}
        <div
          className={`flex items-center ${
            collapsed
              ? 'flex-col gap-2.5 px-2.5 py-3.5'
              : 'justify-between gap-2 px-3.5 h-[60px]'
          } border-b border-[var(--cf-border-subtle)] shrink-0`}
        >
          <Tooltip
            content="CreatorFlow"
            placement="end"
            disabled={!collapsed}
          >
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              aria-label={isRtl ? 'الرئيسية - CreatorFlow' : 'CreatorFlow Home'}
              className="flex items-center gap-2.5 text-start rounded-[var(--cf-radius-md)] min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] transition-opacity duration-150 hover:opacity-90"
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
              {!collapsed && (
                <span className="font-editorial text-[17px] font-semibold tracking-tight text-[var(--cf-text-primary)] whitespace-nowrap shrink-0">
                  CreatorFlow
                </span>
              )}
            </button>
          </Tooltip>

          <Tooltip content={collapseLabel} placement="end">
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-label={collapseLabel}
              aria-expanded={!collapsed}
              className="inline-flex items-center justify-center rounded-[var(--cf-radius-sm)] p-1.5 min-h-[36px] min-w-[36px] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] active:scale-[0.96] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
            >
              {collapsed ? (
                <PanelLeftOpen
                  className="h-4 w-4 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              ) : (
                <PanelLeftClose
                  className="h-4 w-4 rtl:rotate-180"
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              )}
            </button>
          </Tooltip>
        </div>

        {/* Scrollable 15-Route Grouped Navigation */}
        <nav
          aria-label={
            isRtl ? 'التنقل الرئيسي لمساحة العمل' : 'Primary Workspace Navigation'
          }
          className={`flex-1 overflow-y-auto overflow-x-visible py-3.5 ${
            collapsed ? 'px-2.5 space-y-2.5' : 'px-3 space-y-5'
          }`}
        >
          {NAVIGATION_GROUPS.map((group, groupIndex) => (
            <div
              key={group.id}
              className={
                collapsed && groupIndex > 0
                  ? 'pt-2.5 border-t border-[var(--cf-border-subtle)] space-y-1'
                  : 'space-y-1'
              }
            >
              {!collapsed && (
                <div className="px-3 pb-1 text-[11px] font-medium text-[var(--cf-text-muted)]">
                  {isRtl ? group.titleAr : group.title}
                </div>
              )}
              {group.items.map((item) => (
                <div key={item.id} className="w-full">
                  <NavItem
                    label={isRtl ? item.labelAr : item.label}
                    icon={item.icon}
                    active={activePage === item.id}
                    collapsed={collapsed}
                    badgeCount={getBadgeCount(item.badgeKey)}
                    stageNumber={item.stageNumber}
                    accent={PAGE_ACCENT_MAP[item.id]}
                    tooltipPlacement="end"
                    onClick={() => handleNavClick(item.id)}
                  />
                </div>
              ))}
            </div>
          ))}
        </nav>

        {/* Bottom Creator Profile & Real Auth Session Controls */}
        <div
          className={`border-t border-[var(--cf-border-subtle)] ${
            collapsed ? 'p-2.5 space-y-1.5' : 'p-3 space-y-2'
          } shrink-0`}
        >
          {!collapsed && (
            <div className="px-3 py-2.5 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-surface)] border border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-muted)] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                {authUser ? (
                  <span className="inline-flex items-center gap-1.5 text-[var(--cf-success-text)] font-medium truncate">
                    <ShieldCheck
                      className="h-3.5 w-3.5 shrink-0"
                      strokeWidth={ICON_STROKE_WIDTH}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {authUser.email || (isRtl ? 'تم تسجيل الدخول' : 'Signed In')}
                    </span>
                  </span>
                ) : (
                  <span className="text-[var(--cf-text-secondary)] font-medium truncate">
                    {isRtl ? 'وضع الضيف · تخزين محلي' : 'Guest Mode · Local Storage'}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--cf-border-subtle)]">
                {authUser ? (
                  <>
                    {onOpenAuthModal && (
                      <button
                        type="button"
                        onClick={onOpenAuthModal}
                        className="text-[11px] font-medium text-[var(--cf-primary-text)] hover:underline cursor-pointer"
                      >
                        {isRtl ? 'الجلسة' : 'Session Info'}
                      </button>
                    )}
                    {onSignOut && (
                      <button
                        type="button"
                        onClick={() => void onSignOut()}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cf-danger-text)] hover:underline cursor-pointer"
                      >
                        <LogOut
                          className="h-3 w-3"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                        <span>{isRtl ? 'خروج' : 'Sign Out'}</span>
                      </button>
                    )}
                  </>
                ) : (
                  onOpenAuthModal && (
                    <button
                      type="button"
                      onClick={onOpenAuthModal}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--cf-primary-text)] hover:underline cursor-pointer"
                    >
                      <LogIn
                        className="h-3 w-3"
                        strokeWidth={ICON_STROKE_WIDTH}
                        aria-hidden="true"
                      />
                      <span>
                        {isRtl
                          ? 'تسجيل الدخول / حساب جديد'
                          : 'Sign In / Create Account'}
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {collapsed && onOpenAuthModal && (
            <Tooltip
              content={
                authUser
                  ? `${isRtl ? 'مسجل الدخول' : 'Signed in'}: ${authUser.email}`
                  : isRtl
                  ? 'تسجيل الدخول / إنشاء حساب'
                  : 'Sign In / Create Account'
              }
              placement="end"
            >
              <button
                type="button"
                onClick={onOpenAuthModal}
                aria-label={
                  authUser
                    ? isRtl
                      ? 'معلومات جلسة الحساب'
                      : 'Account session info'
                    : isRtl
                    ? 'تسجيل الدخول أو إنشاء حساب'
                    : 'Sign in or create account'
                }
                className="w-full flex items-center justify-center p-2 min-h-[40px] rounded-[var(--cf-radius-md)] text-[var(--cf-primary-text)] hover:bg-[var(--cf-bg-surface)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
              >
                {authUser ? (
                  <ShieldCheck
                    className="h-4 w-4 text-[var(--cf-success)]"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                ) : (
                  <LogIn
                    className="h-4 w-4"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                )}
              </button>
            </Tooltip>
          )}

          <Tooltip
            content={`${userProfile.displayName} · ${isRtl ? 'الإعدادات' : 'Settings'}`}
            placement="end"
            disabled={!collapsed}
          >
            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              aria-label={
                collapsed
                  ? `${userProfile.displayName} ${isRtl ? 'الإعدادات' : 'settings'}`
                  : undefined
              }
              className={`w-full flex items-center ${
                collapsed ? 'justify-center p-1.5' : 'gap-2.5 p-2'
              } min-h-[42px] rounded-[var(--cf-radius-md)] text-start hover:bg-[var(--cf-bg-surface)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]`}
            >
              <Avatar
                name={userProfile.displayName}
                src={userProfile.avatarPreviewUrl}
                size="sm"
              />
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[var(--cf-text-primary)]">
                    {userProfile.displayName}
                  </div>
                  <div className="truncate text-[11px] text-[var(--cf-text-muted)]">
                    {userProfile.handle}
                  </div>
                </div>
              )}
            </button>
          </Tooltip>
        </div>
      </aside>

      {/* Accessible Slide-Over Mobile Drawer */}
      <MobileNavDrawer
        isOpen={mobileOpen}
        onClose={onCloseMobile}
        activePage={activePage}
        onSelectPage={onSelectPage}
        projectCount={projectCount}
        mediaCount={mediaCount}
        openTaskCount={openTaskCount}
        userProfile={userProfile}
        isRtl={isRtl}
        locale={locale}
        onChangeLocale={onChangeLocale}
        effectiveTheme={effectiveTheme}
        onToggleTheme={onToggleTheme}
        activeStage={activeStage}
        onNavigateStage={onNavigateStage}
        authUser={authUser}
        onOpenAuthModal={onOpenAuthModal}
        onSignOut={onSignOut}
      />
    </>
  );
};
