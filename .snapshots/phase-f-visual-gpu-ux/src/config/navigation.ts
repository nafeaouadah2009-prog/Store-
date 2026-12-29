import type React from 'react';
import {
  BarChart3,
  Bot,
  Calendar,
  CalendarRange,
  Clapperboard,
  Compass,
  FileText,
  FolderKanban,
  Image,
  LayoutDashboard,
  LayoutTemplate,
  Lightbulb,
  Palette,
  Send,
  Settings,
} from 'lucide-react';
import type { PageId } from '../types/creatorflow';

export type NavGroupId =
  | 'workspace'
  | 'create'
  | 'plan-publish'
  | 'grow'
  | 'preferences';

export type NavIconComponent = React.ComponentType<{
  className?: string;
  strokeWidth?: number;
}>;

export interface NavDestination {
  id: PageId;
  label: string;
  labelAr: string;
  shortLabel: string;
  shortLabelAr: string;
  groupId: NavGroupId;
  icon: NavIconComponent;
  primaryCta: string;
  primaryCtaAr: string;
  mobileCta: string;
  mobileCtaAr: string;
  badgeKey?: 'projects' | 'media' | 'tasks';
  stageNumber?: number;
}

export interface NavGroupDefinition {
  id: NavGroupId;
  title: string;
  titleAr: string;
  items: NavDestination[];
}

/**
 * Single source of truth for all 15 CreatorFlow routes and their logical
 * grouping across Desktop Sidebar, Top Header breadcrumbs, Mobile Drawer,
 * Mobile Bottom Navigation, and Browser History navigation.
 */
export const NAVIGATION_GROUPS: NavGroupDefinition[] = [
  {
    id: 'workspace',
    title: 'Workspace',
    titleAr: 'مساحة العمل',
    items: [
      {
        id: 'dashboard',
        label: 'Home',
        labelAr: 'الرئيسية',
        shortLabel: 'Home',
        shortLabelAr: 'الرئيسية',
        groupId: 'workspace',
        icon: LayoutDashboard,
        primaryCta: 'New Project',
        primaryCtaAr: 'مشروع جديد',
        mobileCta: 'New',
        mobileCtaAr: 'جديد',
      },
      {
        id: 'projects',
        label: 'My Projects',
        labelAr: 'مشاريعي',
        shortLabel: 'Projects',
        shortLabelAr: 'المشاريع',
        groupId: 'workspace',
        icon: FolderKanban,
        primaryCta: 'New Project',
        primaryCtaAr: 'مشروع جديد',
        mobileCta: 'New',
        mobileCtaAr: 'جديد',
        badgeKey: 'projects',
      },
      {
        id: 'productivity',
        label: 'Productivity Hub',
        labelAr: 'مركز الإنتاجية والمهام',
        shortLabel: 'Hub',
        shortLabelAr: 'الإنتاجية',
        groupId: 'workspace',
        icon: Compass,
        primaryCta: 'New Project',
        primaryCtaAr: 'مشروع جديد',
        mobileCta: 'New',
        mobileCtaAr: 'جديد',
        badgeKey: 'tasks',
      },
    ],
  },
  {
    id: 'create',
    title: 'Create',
    titleAr: 'الإنشاء والإنتاج',
    items: [
      {
        id: 'ai-assistant',
        label: 'AI Assistant',
        labelAr: 'المساعد الذكي للمحتوى',
        shortLabel: 'AI',
        shortLabelAr: 'الذكاء',
        groupId: 'create',
        icon: Bot,
        primaryCta: 'Open Script Studio',
        primaryCtaAr: 'فتح استوديو النصوص',
        mobileCta: 'Script',
        mobileCtaAr: 'نص',
      },
      {
        id: 'idea-lab',
        label: 'Idea Lab',
        labelAr: 'مختبر الأفكار الإبداعية',
        shortLabel: 'Ideas',
        shortLabelAr: 'الأفكار',
        groupId: 'create',
        icon: Lightbulb,
        primaryCta: 'New Project from Idea',
        primaryCtaAr: 'مشروع من فكرة',
        mobileCta: 'To Project',
        mobileCtaAr: 'لمشروع',
        stageNumber: 1,
      },
      {
        id: 'script-studio',
        label: 'Script Studio',
        labelAr: 'استوديو كتابة النصوص',
        shortLabel: 'Script',
        shortLabelAr: 'النصوص',
        groupId: 'create',
        icon: FileText,
        primaryCta: 'Send to Video Studio',
        primaryCtaAr: 'إرسال لاستوديو الفيديو',
        mobileCta: 'Video',
        mobileCtaAr: 'فيديو',
        stageNumber: 3,
      },
      {
        id: 'video-studio',
        label: 'Video Studio',
        labelAr: 'استوديو إنتاج الفيديو',
        shortLabel: 'Video',
        shortLabelAr: 'الفيديو',
        groupId: 'create',
        icon: Clapperboard,
        primaryCta: 'Open Design Studio',
        primaryCtaAr: 'فتح استوديو التصميم',
        mobileCta: 'Design',
        mobileCtaAr: 'تصميم',
        stageNumber: 4,
      },
      {
        id: 'design-studio',
        label: 'Design Studio',
        labelAr: 'استوديو التصميم البصري',
        shortLabel: 'Design',
        shortLabelAr: 'التصميم',
        groupId: 'create',
        icon: Palette,
        primaryCta: 'Open Publish Center',
        primaryCtaAr: 'فتح مركز النشر',
        mobileCta: 'Publish',
        mobileCtaAr: 'نشر',
        stageNumber: 5,
      },
    ],
  },
  {
    id: 'plan-publish',
    title: 'Plan & Publish',
    titleAr: 'التخطيط والنشر',
    items: [
      {
        id: 'planner',
        label: 'Content Planner',
        labelAr: 'مخطط المحتوى الاستراتيجي',
        shortLabel: 'Planner',
        shortLabelAr: 'المخطط',
        groupId: 'plan-publish',
        icon: CalendarRange,
        primaryCta: 'Open Calendar',
        primaryCtaAr: 'فتح التقويم',
        mobileCta: 'Calendar',
        mobileCtaAr: 'التقويم',
        stageNumber: 2,
      },
      {
        id: 'calendar',
        label: 'Content Calendar',
        labelAr: 'تقويم النشر والجدولة',
        shortLabel: 'Calendar',
        shortLabelAr: 'التقويم',
        groupId: 'plan-publish',
        icon: Calendar,
        primaryCta: 'Schedule Item',
        primaryCtaAr: 'جدولة عنصر',
        mobileCta: 'Schedule',
        mobileCtaAr: 'جدولة',
      },
      {
        id: 'publish-center',
        label: 'Publish Center',
        labelAr: 'مركز المراجعة والنشر',
        shortLabel: 'Publish',
        shortLabelAr: 'النشر',
        groupId: 'plan-publish',
        icon: Send,
        primaryCta: 'View Analytics Lab',
        primaryCtaAr: 'عرض التحليلات',
        mobileCta: 'Analytics',
        mobileCtaAr: 'تحليلات',
        stageNumber: 6,
      },
    ],
  },
  {
    id: 'grow',
    title: 'Grow',
    titleAr: 'النمو والمكتبة',
    items: [
      {
        id: 'analytics',
        label: 'Analytics Lab',
        labelAr: 'مختبر تحليلات الأداء',
        shortLabel: 'Analytics',
        shortLabelAr: 'التحليلات',
        groupId: 'grow',
        icon: BarChart3,
        primaryCta: 'New Project',
        primaryCtaAr: 'مشروع جديد',
        mobileCta: 'New',
        mobileCtaAr: 'جديد',
        stageNumber: 8,
      },
      {
        id: 'media-library',
        label: 'Media Library',
        labelAr: 'مكتبة الوسائط والأصول',
        shortLabel: 'Media',
        shortLabelAr: 'الوسائط',
        groupId: 'grow',
        icon: Image,
        primaryCta: 'Open Video Studio',
        primaryCtaAr: 'فتح استوديو الفيديو',
        mobileCta: 'Video',
        mobileCtaAr: 'فيديو',
        badgeKey: 'media',
      },
      {
        id: 'templates',
        label: 'Templates',
        labelAr: 'مكتبة القوالب الجاهزة',
        shortLabel: 'Templates',
        shortLabelAr: 'القوالب',
        groupId: 'grow',
        icon: LayoutTemplate,
        primaryCta: 'New Project',
        primaryCtaAr: 'مشروع جديد',
        mobileCta: 'New',
        mobileCtaAr: 'جديد',
      },
    ],
  },
  {
    id: 'preferences',
    title: 'Preferences',
    titleAr: 'التفضيلات',
    items: [
      {
        id: 'settings',
        label: 'Settings',
        labelAr: 'إعدادات الحساب والسحابة',
        shortLabel: 'Settings',
        shortLabelAr: 'الإعدادات',
        groupId: 'preferences',
        icon: Settings,
        primaryCta: 'Back to Home',
        primaryCtaAr: 'العودة للرئيسية',
        mobileCta: 'Home',
        mobileCtaAr: 'الرئيسية',
      },
    ],
  },
];

export const ALL_NAV_DESTINATIONS: NavDestination[] = NAVIGATION_GROUPS.flatMap(
  (group) => group.items
);

export const ALL_PAGE_IDS: PageId[] = ALL_NAV_DESTINATIONS.map((item) => item.id);

export const PAGE_DESTINATION_MAP: Record<PageId, NavDestination> =
  ALL_NAV_DESTINATIONS.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<PageId, NavDestination>);

export const NAV_GROUP_MAP: Record<NavGroupId, NavGroupDefinition> =
  NAVIGATION_GROUPS.reduce((acc, group) => {
    acc[group.id] = group;
    return acc;
  }, {} as Record<NavGroupId, NavGroupDefinition>);

/**
 * Primary high-frequency routes displayed directly in MobileBottomNav.
 * All remaining 11 destinations are immediately reachable via the 5th "All Tools" drawer trigger.
 */
export const MOBILE_PRIMARY_TAB_IDS: PageId[] = [
  'dashboard',
  'projects',
  'script-studio',
  'planner',
];

export function isValidPageId(value: string | null | undefined): value is PageId {
  if (!value) return false;
  return Object.prototype.hasOwnProperty.call(PAGE_DESTINATION_MAP, value);
}

/**
 * Reads the initial or current route from window.location.hash (e.g. `#/script-studio`)
 * without disturbing Appwrite query parameters (`?auth_action=...`).
 */
export function getPageFromHash(hash: string): PageId | null {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return null;
  const candidate = cleaned.split(/[/?]/)[0];
  return isValidPageId(candidate) ? candidate : null;
}

export function getInitialPageFromWindow(): PageId {
  if (typeof window === 'undefined') return 'dashboard';
  const statePage =
    window.history.state && typeof window.history.state.page === 'string'
      ? window.history.state.page
      : null;
  if (isValidPageId(statePage)) return statePage;
  const hashPage = getPageFromHash(window.location.hash);
  if (hashPage) return hashPage;
  return 'dashboard';
}

export function buildPageHistoryUrl(page: PageId): string {
  if (typeof window === 'undefined') return `#/${page}`;
  return `${window.location.pathname}${window.location.search}#/${page}`;
}

export function getLocalizedPageTitle(page: PageId, isRtl: boolean): string {
  const meta = PAGE_DESTINATION_MAP[page];
  return isRtl ? meta.labelAr : meta.label;
}

export function getLocalizedGroupTitle(page: PageId, isRtl: boolean): string {
  const meta = PAGE_DESTINATION_MAP[page];
  const group = NAV_GROUP_MAP[meta.groupId];
  return isRtl ? group.titleAr : group.title;
}
