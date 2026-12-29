import React from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  FolderKanban,
  FolderPlus,
  Globe,
  ImagePlus,
  Lightbulb,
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
  InterfaceLanguage,
  PageId,
  Project,
  UserSettings,
} from '../../types/creatorflow';
import {
  NAV_GROUP_MAP,
  PAGE_DESTINATION_MAP,
} from '../../config/navigation';
import {
  CREATIVE_ACCENT_TOKENS,
  ICON_STROKE_WIDTH,
  PAGE_ACCENT_MAP,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
} from '../../styles/designTokens';
import { useI18n } from '../../i18n';
import { DropdownMenu, type DropdownMenuItem } from '../ui/DropdownMenu';
import { Tooltip } from '../ui/Tooltip';
import { Avatar } from '../ui/DataDisplay';

export type QuickCreateAction = 'project' | 'idea' | 'script' | 'media';

export interface TopHeaderProps {
  activePage: PageId;
  activeProjectTitle?: string;
  projects?: Project[];
  activeProjectId?: string;
  onSelectProject?: (projectId: string) => void;
  onOpenMobileMenu: () => void;
  mobileMenuOpen?: boolean;
  onPrimaryAction: () => void;
  onQuickCreate?: (action: QuickCreateAction) => void;
  onOpenAiToolkit?: () => void;
  onNavigate?: (page: PageId) => void;
  isRtl?: boolean;
  locale?: InterfaceLanguage;
  onChangeLocale?: (next: InterfaceLanguage) => void;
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
  onQuickCreate,
  onOpenAiToolkit,
  onNavigate,
  isRtl: isRtlProp,
  locale: localeProp,
  onChangeLocale,
  effectiveTheme = 'dark',
  onToggleTheme,
  notifications = [],
  onMarkAllNotificationsRead,
  userProfile,
  authUser,
  onOpenAuthModal,
  onSignOut,
}) => {
  const i18n = useI18n();
  const isRtl = typeof isRtlProp === 'boolean' ? isRtlProp : i18n.isRtl;
  const locale: InterfaceLanguage = localeProp ?? (isRtl ? 'ar-SA' : 'en-US');
  const dict = i18n.dict;

  const currentMeta = PAGE_DESTINATION_MAP[activePage];
  const currentGroup = NAV_GROUP_MAP[currentMeta.groupId];
  const canSwitchProject = Boolean(onSelectProject && projects.length > 0);
  const pageTitle = isRtl ? currentMeta.labelAr : currentMeta.label;
  const groupTitle = isRtl ? currentGroup.titleAr : currentGroup.title;
  const primaryCta = dict.common.create;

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
                  label: dict.nav.markAllRead,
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
            label: dict.nav.noNotifications,
            description: dict.nav.noNotificationsDesc,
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

  const quickCreateItems: DropdownMenuItem[] = [
    {
      id: 'quick-create-project',
      label: dict.common.newProject,
      description: isRtl
        ? 'ابدأ مشروع محتوى متكامل عبر 8 مراحل'
        : 'Start an 8-stage content production project',
      icon: (
        <FolderPlus
          className="h-3.5 w-3.5 text-[var(--cf-cyan)]"
          strokeWidth={ICON_STROKE_WIDTH}
        />
      ),
      onSelect: () =>
        onQuickCreate ? onQuickCreate('project') : onPrimaryAction(),
    },
    {
      id: 'quick-create-idea',
      label: dict.common.newIdea,
      description: isRtl
        ? 'ولّد أو التقط فكرة محتوى جديدة في مختبر الأفكار'
        : 'Capture or generate a new hook in Idea Lab',
      icon: (
        <Lightbulb
          className="h-3.5 w-3.5 text-[var(--cf-orange)]"
          strokeWidth={ICON_STROKE_WIDTH}
        />
      ),
      onSelect: () =>
        onQuickCreate ? onQuickCreate('idea') : onNavigate?.('idea-lab'),
    },
    {
      id: 'quick-create-script',
      label: dict.common.newScript,
      description: isRtl
        ? 'افتح استوديو النصوص لكتابة السكربت والمقدمة'
        : 'Draft hook, intro, body, and outro in Script Studio',
      icon: (
        <FileText
          className="h-3.5 w-3.5 text-[var(--cf-electric)]"
          strokeWidth={ICON_STROKE_WIDTH}
        />
      ),
      onSelect: () =>
        onQuickCreate ? onQuickCreate('script') : onNavigate?.('script-studio'),
    },
    {
      id: 'quick-create-media',
      label: dict.common.uploadMedia,
      description: isRtl
        ? 'أضف مقاطع أو صور أو أصولاً إلى مكتبة الوسائط'
        : 'Add clips, images, or audio to Media Library',
      icon: (
        <ImagePlus
          className="h-3.5 w-3.5 text-[var(--cf-pink)]"
          strokeWidth={ICON_STROKE_WIDTH}
        />
      ),
      onSelect: () =>
        onQuickCreate ? onQuickCreate('media') : onNavigate?.('media-library'),
    },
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
              : `${dict.common.signIn} / ${dict.common.createAccount}`,
            description: authUser
              ? authUser.email
              : `${dict.common.guestMode} · ${dict.common.localOnly}`,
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
            label: dict.common.signOut,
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

  const nextLocale: InterfaceLanguage = locale === 'ar-SA' ? 'en-US' : 'ar-SA';
  const localeToggleTooltip =
    locale === 'ar-SA' ? dict.common.switchToEnglish : dict.common.switchToArabic;

  return (
    <header
      data-cf-ui="true"
      className={`sticky top-0 z-20 flex h-[54px] sm:h-[60px] items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8 ${SURFACE_TOKENS.header}`}
    >
      {/* Start Zone: Mobile Drawer Trigger + Mobile Brand Mark + Contextual Breadcrumb + Active Project Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={dict.nav.openMenu}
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
          className="lg:hidden flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--cf-radius-md)] cf-brand-surface text-white shadow-[var(--cf-shadow-xs)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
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
            className="hidden sm:inline-flex items-center gap-2 font-semibold text-[14px] sm:text-[15px] text-[var(--cf-text-primary)] whitespace-nowrap truncate min-w-0"
          >
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${CREATIVE_ACCENT_TOKENS[PAGE_ACCENT_MAP[activePage]].dot}`}
              aria-hidden="true"
            />
            <span className="truncate">{pageTitle}</span>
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
                    headerLabel={dict.nav.switchProject}
                    menuWidthClass="w-72"
                    align="start"
                    items={projects.map((proj) => ({
                      id: proj.id,
                      label: proj.title,
                      description: `${proj.primaryPlatform} · ${i18n.getStageLabel(proj.workflowStage, true)} · ${i18n.getStatusLabel(proj.status)}`,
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
                        title={`${dict.common.activeProject}: ${activeProjectTitle}`}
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

      {/* End Zone: Instant AR/EN Switcher + Theme + Notifications + AI + Predictable "+ Create" + Account */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Visible Instant AR / EN Language Switcher */}
        {onChangeLocale && (
          <Tooltip content={localeToggleTooltip} placement="bottom">
            <button
              type="button"
              onClick={() => onChangeLocale(nextLocale)}
              aria-label={localeToggleTooltip}
              className="inline-flex items-center justify-center gap-1 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] px-2 sm:px-2.5 min-h-[38px] sm:min-h-[40px] text-xs font-semibold text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] active:scale-[0.96] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)]"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0" strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
              <span>{locale === 'ar-SA' ? 'EN' : 'عربي'}</span>
            </button>
          </Tooltip>
        )}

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

        {/* Real Notifications Popover */}
        <div className="hidden sm:inline-flex">
          <DropdownMenu
            align="end"
            menuWidthClass="w-80"
            headerLabel={
              unreadCount > 0
                ? `${dict.nav.notifications} (${unreadCount})`
                : dict.nav.notifications
            }
            items={notificationItems}
            trigger={({ toggle, buttonProps }) => (
              <Tooltip content={dict.nav.notifications} placement="bottom">
                <button
                  type="button"
                  onClick={toggle}
                  {...buttonProps}
                  aria-label={
                    unreadCount > 0
                      ? `${dict.nav.notifications} (${unreadCount})`
                      : dict.nav.notifications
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

        {/* Shared AI Toolkit Trigger */}
        {onOpenAiToolkit && activePage !== 'ai-assistant' && (
          <>
            <button
              type="button"
              onClick={onOpenAiToolkit}
              aria-label={isRtl ? dict.nav.aiToolkit : 'Open AI Toolkit'}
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
                content={isRtl ? dict.nav.aiToolkit : 'Open AI Toolkit'}
                placement="bottom"
              >
                <button
                  type="button"
                  onClick={onOpenAiToolkit}
                  aria-label={isRtl ? dict.nav.aiToolkit : 'Open AI Toolkit'}
                  className={`${STUDIO_TOKENS.btnSecondary} px-2.5 xl:px-3.5`}
                >
                  <Sparkles
                    className="h-3.5 w-3.5 text-[var(--cf-primary)] shrink-0"
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                  <span className="hidden xl:inline">{dict.nav.aiToolkit}</span>
                </button>
              </Tooltip>
            </div>
          </>
        )}

        {/* Predictable "+ Create" Menu (consistent across every page) */}
        <DropdownMenu
          align="end"
          menuWidthClass="w-72"
          headerLabel={dict.common.quickCreate}
          items={quickCreateItems}
          trigger={({ toggle, buttonProps }) => (
            <button
              type="button"
              onClick={toggle}
              {...buttonProps}
              aria-label={primaryCta}
              className={`${STUDIO_TOKENS.btnPrimary} px-2.5 sm:px-3.5 min-h-[38px] sm:min-h-[40px]`}
            >
              <Plus
                className="h-3.5 w-3.5 shrink-0"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{primaryCta}</span>
              <ChevronDown
                className="hidden sm:inline h-3.5 w-3.5 opacity-80 shrink-0"
                strokeWidth={ICON_STROKE_WIDTH}
                aria-hidden="true"
              />
            </button>
          )}
        />

        {/* Real Account / Profile Menu */}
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
