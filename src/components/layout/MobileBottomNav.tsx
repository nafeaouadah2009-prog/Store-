import React from 'react';
import { LayoutGrid } from 'lucide-react';
import { PageId } from '../../types/creatorflow';
import {
  MOBILE_PRIMARY_TAB_IDS,
  PAGE_DESTINATION_MAP,
} from '../../config/navigation';
import { PAGE_ACCENT_MAP } from '../../styles/designTokens';
import { MobileNavItem } from '../ui/NavigationPrimitives';

export interface MobileBottomNavProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  onOpenDrawer: () => void;
  drawerOpen?: boolean;
  isRtl?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activePage,
  onSelectPage,
  onOpenDrawer,
  drawerOpen = false,
  isRtl = false,
}) => {
  const isSecondaryDestinationActive =
    !MOBILE_PRIMARY_TAB_IDS.includes(activePage);

  return (
    <nav
      aria-label={isRtl ? 'التنقل السريع للجوال' : 'Mobile Primary Navigation'}
      data-cf-ui="true"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--cf-border-subtle)] bg-[var(--cf-bg-header)] backdrop-blur-md shadow-[var(--cf-shadow-sm)] px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        {MOBILE_PRIMARY_TAB_IDS.map((pageId) => {
          const meta = PAGE_DESTINATION_MAP[pageId];
          return (
            <MobileNavItem
              key={meta.id}
              label={isRtl ? meta.shortLabelAr : meta.shortLabel}
              icon={meta.icon}
              active={activePage === meta.id}
              accent={PAGE_ACCENT_MAP[meta.id]}
              onClick={() => onSelectPage(meta.id)}
            />
          );
        })}

        {/* 5th Tab opens the full 15-destination mobile drawer */}
        <MobileNavItem
          label={isRtl ? 'كل الأدوات' : 'All Tools'}
          icon={LayoutGrid}
          highlighted={drawerOpen || isSecondaryDestinationActive}
          ariaExpanded={drawerOpen}
          ariaControls="cf-mobile-nav-drawer"
          ariaLabel={
            isRtl
              ? 'فتح قائمة جميع الأدوات والأقسام'
              : 'Open all workspace tools menu'
          }
          onClick={onOpenDrawer}
        />
      </div>
    </nav>
  );
};
