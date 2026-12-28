import React from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Compass,
  FolderKanban,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AppwriteAuthUser } from '../../lib/appwriteClient';
import {
  CreatorNotification,
  PageId,
  Project,
  UserSettings,
} from '../../types/creatorflow';
import {
  NAV_GROUP_MAP,
  PAGE_DESTINATION_MAP,
} from '../../config/navigation';
import {
  ICON_STROKE_WIDTH,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';
import { DropdownMenu, type DropdownMenuItem } from '../ui/DropdownMenu';
import { Tooltip } from '../ui/Tooltip';
import { Avatar } from '../ui/DataDisplay';

export interface TopHeaderProps {
  activePage: PageId;
  activeProjectTitle?: string;
  projects?: Project[];
  activeProjectId?: string;
  onSelectProject?: (projectId: string) => void;
  onOpenMobileMenu: () => void;
  mobileMenuOpen?: boolean;
  onPrimaryAction: () => void;
  onOpenAiToolkit?: () => void;
  onNavigate?: (page: PageId) => void;
  isRtl?: boolean;
  effectiveTheme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  notifications?: CreatorNotification[];
  onMarkAllNotificationsRead?: () => void;
  userProfile?: UserSettings['profile'];
  authUser?: AppwriteAuthUser | null;
  onOpenAuthModal?: () => void;
  onSignOut?: () => Promise<void>;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  activePage,
  activeProjectTitle,
  projects = [],
  activeProjectId,
  onSelectProject,
  onOpenMobileMenu,
  mobileMenuOpen = false,
  onPrimaryAction,
  onOpenAiToolkit,
  onNavigate,
  isRtl = false,
  effectiveTheme = 'dark',
  onToggleTheme,
  notifications = [],
  onMarkAllNotificationsRead,
  userProfile,
  authUser,
  onOpenAuthModal,
  onSignOut,
}) => {
  const currentMeta = PAGE_DESTINATION_MAP[activePage];
  const currentGroup = NAV_GROUP_MAP[currentMeta.groupId];
  const canSwitchProject = Boolean(onSelectProject && projects.length > 0);
  const pageTitle = isRtl ? currentMeta.labelAr : currentMeta.label;
  const groupTitle = isRtl ? currentGroup.titleAr : currentGroup.title;
  const primaryCta = isRtl ? currentMeta.primaryCtaAr : currentMeta.primaryCta;
  const mobileCta = isRtl ? currentMeta.mobileCtaAr : currentMeta.mobileCta;

  const unreadNotifications = notifications.filter((n) => !n.read);
  const unreadCount = unreadNotifications.length;

  const notificationItems: DropdownMenuItem[] =
    notifications.length > 0
      ? [
          ...notifications.slice(0, 6).map((notif) => ({
            id: notif.id,
            label: notif.title,
            description: notif.message,
            active: !notif.read,
            onSelect: () => {
              if (notif.linkPage && onNavigate) {
                onNavigate(notif.linkPage);
              } else if (onNavigate) {
                onNavigate('productivity');
              }
            },
          })),
          ...(unreadCount > 0 && onMarkAllNotificationsRead
            ? [
                {
                  id: 'mark-all-read',
                  label: isRtl ? 'تحديد الكل كمقروء' : 'Mark all as read',
                  icon: (
                    <CheckCheck
                      className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  ),
                  onSelect: onMarkAllNotificationsRead,
                },
              ]
            : []),
          ...(onNavigate
            ? [
                {
                  id: 'open-productivity-hub',
                  label: isRtl ? 'فتح مركز الإنتاجية' : 'Open Productivity Hub',
                  icon: (
                    <Compass
                      className="h-3.5 w-3.5"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  ),
                  onSelect: () => onNavigate('productivity'),
                },
              ]
            : []),
        ]
      : [
          {
            id: 'empty-notifications',
            label: isRtl ? 'لا توجد إشعارات حالياً' : 'No notifications yet',
            description: isRtl
              ? 'ستظهر تنبيهات المهام وسير العمل هنا عند إنشائها.'
              : 'Workflow and task notifications will appear here when triggered.',
            disabled: true,
            onSelect: () => {},
          },
          ...(onNavigate
            ? [
                {
                  id: 'open-productivity-hub-empty',
                  label: isRtl ? 'فتح مركز الإنتاجية' : 'Open Productivity Hub',
                  icon: (
                    <Compass
                      className="h-3.5 w-3.5"
                      strokeWidth={ICON_STROKE_WIDTH}
                    />
                  ),
                  onSelect: () => onNavigate('productivity'),
                },
              ]
            : []),
        ];

  const accountItems: DropdownMenuItem[] = [
    ...(onNavigate
      ? [
          {
            id: 'account-settings',
            label: isRtl ? 'إعدادات الحساب ومساحة العمل' : 'Account & Workspace Settings',
            description: userProfile?.handle,
            icon: (
              <Settings className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            ),
            onSelect: () => onNavigate('settings'),
          },
        ]
      : []),
    ...(onOpenAuthModal
      ? [
          {
            id: 'account-auth',
            label: authUser
              ? isRtl
                ? 'معلومات جلسة السحابة'
                : 'Cloud Session Info'
              : isRtl
              ? 'تسجيل الدخول / إنشاء حساب'
              : 'Sign In / Create Account',
            description: authUser
              ? authUser.email
              : isRtl
              ? 'وضع الضيف · حفظ محلي'
              : 'Guest Mode · Local persistence',
            icon: authUser ? (
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--cf-success)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            ) : (
              <LogIn
                className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                strokeWidth={ICON_STROKE_WIDTH}
              />
            ),
            onSelect: onOpenAuthModal,
          },
        ]
      : []),
    ...(authUser && onSignOut
      ? [
          {
            id: 'account-sign-out',
            label: isRtl ? 'تسجيل الخروج' : 'Sign Out',
            danger: true,
            icon: (
              <LogOut className="h-3.5 w-3.5" strokeWidth={ICON_STROKE_WIDTH} />
            ),
            onSelect: () => {
              void onSignOut();
            },
          },
        ]
      : []),
  ];

  const themeToggleLabel =
    effectiveTheme === 'dark'
      ? isRtl
        ? 'التبديل إلى الوضع الفاتح'
        : 'Switch to Light Mode'
      : isRtl
      ? 'التبديل إلى الوضع الداكن'
      : 'Switch to Dark Mode';

  return (
    <header
      data-cf-ui="true"
      className={`sticky top-0 z-20 flex h-[54px] sm:h-[60px] items-center justify-between gap-2.5 sm:gap-4 px-3 sm:px-6 lg:px-8 ${SURFACE_TOKENS.header}`}
    >
      {/* Start Zone: Mobile Drawer Trigger + Mobile Brand Mark + Contextual Breadcrumb + Active Project Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={isRtl ? 'فتح قائمة التنقل' : 'Open navigation menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="cf-mobile-nav-drawer"
          className="lg:hidden inline-flex items-center justify-center rounded-[var(--cf-radius-md)] min-h-[40px] min-w-[40px] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] active:scale-[0.96] transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
        >
          <Menu className="h-5 w-5" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
        </button>

        {/* Mobile / Tablet Brand Identity (hidden on desktop where Sidebar shows logo) */}
        <button
          type="button"
          onClick={() => onNavigate?.('dashboard')}
          aria-label={isRtl ? 'الرئيسية - CreatorFlow' : 'CreatorFlow Home'}
          className="lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] bg-[var(--cf-primary)] text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-[17px] w-[17px]"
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
        </button>

        <nav
          aria-label={isRtl ? 'مسار الصفحة' : 'Breadcrumb'}
          className="flex items-center gap-1.5 sm:gap-2 text-sm min-w-0 flex-1"
        >
          <span className="hidden sm:inline text-xs font-medium text-[var(--cf-text-muted)] whitespace-nowrap shrink-0">
            {groupTitle}
          </span>
          <ChevronRight
            className="hidden sm:inline h-3.5 w-3.5 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />

          <span
            aria-current="page"
            title={pageTitle}
            className="hidden sm:inline font-semibold text-[14px] sm:text-[15px] text-[var(--cf-text-primary)] whitespace-nowrap truncate min-w-0"
          >
            {pageTitle}
          </span>
          <span
            aria-current="page"
            title={activePage === 'dashboard' ? 'CreatorFlow' : pageTitle}
            className="sm:hidden font-semibold text-[14px] text-[var(--cf-text-primary)] whitespace-nowrap truncate min-w-0 tracking-tight"
          >
            {activePage === 'dashboard' ? 'CreatorFlow' : pageTitle}
          </span>

          {activeProjectTitle && (
            <>
              <ChevronRight
                className="hidden lg:inline h-3.5 w-3.5 text-[var(--cf-text-muted)] shrink-0 rtl:rotate-180"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              {canSwitchProject ? (
                <div className="hidden lg:inline-flex min-w-0">
                  <DropdownMenu
                    headerLabel={
                      isRtl ? 'تبديل المشروع النشط' : 'Switch Active Project'
                    }
                    menuWidthClass="w-72"
                    align="start"
                    items={projects.map((proj) => ({
                      id: proj.id,
                      label: proj.title,
                      description: `${proj.primaryPlatform} · ${proj.workflowStage} · ${proj.status}`,
                      active: proj.id === activeProjectId,
                      icon:
                        proj.id === activeProjectId ? (
                          <Check
                            className="h-3.5 w-3.5 text-[var(--cf-primary)]"
                            strokeWidth={ICON_STROKE_WIDTH}
                          />
                        ) : (
                          <FolderKanban
                            className="h-3.5 w-3.5"
                            strokeWidth={ICON_STROKE_WIDTH}
                          />
                        ),
                      onSelect: () => onSelectProject?.(proj.id),
                    }))}
                    trigger={({ toggle, buttonProps }) => (
                      <button
                        type="button"
                        onClick={toggle}
                        {...buttonProps}
                        className="inline-flex items-center gap-1.5 rounded-[var(--cf-radius-sm)] px-2 py-1 text-xs font-medium text-[var(--cf-primary-text)] hover:bg-[var(--cf-bg-surface)] transition-colors max-w-[230px] xl:max-w-[280px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
                        title={`${isRtl ? 'المشروع النشط' : 'Active project'}: ${activeProjectTitle}`}
                      >
                        <span className="truncate">{activeProjectTitle}</span>
                        <ChevronDown
                          className="h-3.5 w-3.5 shrink-0 text-[var(--cf-text-muted)]"
                          strokeWidth={ICON_STROKE_WIDTH}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                  />
                </div>
              ) : (
                <span className="hidden lg:inline text-xs font-medium text-[var(--cf-primary-text)] truncate max-w-[220px]">
                  {activeProjectTitle}
                </span>
              )}
            </>
          )}
        </nav>
      </div>

      {/* End Zone: Real Workspace Controls + Contextual Primary Action */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Real Theme Switcher */}
        {onToggleTheme && (
          <Tooltip content={themeToggleLabel} placement="bottom">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={themeToggleLabel}
              className="inline-flex items-center justify-center rounded-[var(--cf-radius-md)] min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] active:scale-[0.96] transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
            >
              {effectiveTheme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              )}
            </button>
          </Tooltip>
        )}

        {/* Real Notifications Popover (wired strictly to creatorNotifications, zero fake counts) */}
        <div className="hidden sm:inline-flex">
          <DropdownMenu
            align="end"
            menuWidthClass="w-80"
            headerLabel={
              unreadCount > 0
                ? isRtl
                  ? `الإشعارات (${unreadCount} غير مقروء)`
                  : `Notifications (${unreadCount} unread)`
                : isRtl
                ? 'الإشعارات'
                : 'Notifications'
            }
            items={notificationItems}
            trigger={({ toggle, buttonProps }) => (
              <Tooltip
                content={isRtl ? 'إشعارات مساحة العمل' : 'Workspace notifications'}
                placement="bottom"
              >
                <button
                  type="button"
                  onClick={toggle}
                  {...buttonProps}
                  aria-label={
                    unreadCount > 0
                      ? isRtl
                        ? `الإشعارات، ${unreadCount} غير مقروء`
                        : `Notifications, ${unreadCount} unread`
                      : isRtl
                      ? 'الإشعارات'
                      : 'Notifications'
                  }
                  className="relative inline-flex items-center justify-center rounded-[var(--cf-radius-md)] min-h-[40px] min-w-[40px] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] active:scale-[0.96] transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
                >
                  <Bell className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -end-0.5 inline-flex items-center justify-center min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--cf-primary)] text-[10px] font-mono tabular-nums font-semibold text-[var(--cf-primary-foreground)]">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              </Tooltip>
            )}
          />
        </div>

        {/* Shared AI Toolkit Trigger (mobile compact icon + desktop button) */}
        {onOpenAiToolkit && activePage !== 'ai-assistant' && (
          <>
            <button
              type="button"
              onClick={onOpenAiToolkit}
              aria-label={isRtl ? 'أدوات الذكاء الاصطناعي' : 'Open AI Toolkit'}
              className="sm:hidden inline-flex items-center justify-center rounded-[var(--cf-radius-md)] min-h-[38px] min-w-[38px] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[var(--cf-primary)] hover:bg-[var(--cf-bg-surface)] active:scale-[0.96] transition-all duration-150 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
            >
              <Sparkles
                className="h-[17px] w-[17px]"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </button>
            <div className="hidden sm:inline-flex">
              <Tooltip
                content={isRtl ? 'فتح أدوات الذكاء الاصطناعي' : 'Open AI Toolkit'}
                placement="bottom"
              >
                <button
                  type="button"
                  onClick={onOpenAiToolkit}
                  aria-label={isRtl ? 'أدوات الذكاء الاصطناعي' : 'Open AI Toolkit'}
                  className={`${STUDIO_TOKENS.btnSecondary} px-2.5 xl:px-3.5`}
                >
                  <Sparkles
                    className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                  <span className="hidden xl:inline">
                    {isRtl ? 'أدوات الذكاء' : 'AI Toolkit'}
                  </span>
                </button>
              </Tooltip>
            </div>
          </>
        )}

        {/* Contextual Primary CTA */}
        <button
          type="button"
          onClick={onPrimaryAction}
          aria-label={primaryCta}
          className={`${STUDIO_TOKENS.btnPrimary} px-2.5 sm:px-4 min-h-[38px] sm:min-h-[40px]`}
        >
          <Plus
            className="h-3.5 w-3.5 shrink-0"
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">{primaryCta}</span>
          <span className="hidden min-[380px]:inline sm:hidden">{mobileCta}</span>
        </button>

        {/* Real Account / Profile Menu (mobile avatar + tablet & desktop) */}
        {userProfile && accountItems.length > 0 && (
          <div className="inline-flex md:ps-1 md:border-s md:border-[var(--cf-border-subtle)]">
            <DropdownMenu
              align="end"
              menuWidthClass="w-64"
              headerLabel={userProfile.displayName}
              items={accountItems}
              trigger={({ toggle, buttonProps }) => (
                <button
                  type="button"
                  onClick={toggle}
                  {...buttonProps}
                  aria-label={
                    isRtl
                      ? `قائمة حساب ${userProfile.displayName}`
                      : `${userProfile.displayName} account menu`
                  }
                  className="inline-flex items-center gap-1 rounded-[var(--cf-radius-md)] p-1 md:pe-1.5 min-h-[38px] min-w-[38px] md:min-h-[40px] justify-center hover:bg-[var(--cf-bg-surface)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
                >
                  <Avatar
                    name={userProfile.displayName}
                    src={userProfile.avatarPreviewUrl}
                    size="sm"
                  />
                  <ChevronDown
                    className="hidden md:inline h-3.5 w-3.5 text-[var(--cf-text-muted)] shrink-0"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                </button>
              )}
            />
          </div>
        )}
      </div>
    </header>
  );
};
