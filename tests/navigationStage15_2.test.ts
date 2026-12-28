import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALL_NAV_DESTINATIONS,
  ALL_PAGE_IDS,
  MOBILE_PRIMARY_TAB_IDS,
  NAV_GROUP_MAP,
  NAVIGATION_GROUPS,
  PAGE_DESTINATION_MAP,
  getLocalizedGroupTitle,
  getLocalizedPageTitle,
  getPageFromHash,
  isValidPageId,
} from '../src/config/navigation';
import type { PageId } from '../src/types/creatorflow';

const EXPECTED_ALL_15_PAGES: PageId[] = [
  'dashboard',
  'projects',
  'productivity',
  'ai-assistant',
  'idea-lab',
  'script-studio',
  'video-studio',
  'design-studio',
  'planner',
  'calendar',
  'publish-center',
  'analytics',
  'media-library',
  'templates',
  'settings',
];

describe('Phase 15.2 — Premium Navigation & Sidebar Architecture', () => {
  it('defines all 15 unique destinations across 5 logical groups without duplicates', () => {
    expect(NAVIGATION_GROUPS.map((g) => g.id)).toEqual([
      'workspace',
      'create',
      'plan-publish',
      'grow',
      'preferences',
    ]);

    expect(ALL_NAV_DESTINATIONS).toHaveLength(15);
    expect(ALL_PAGE_IDS).toHaveLength(15);
    expect(new Set(ALL_PAGE_IDS).size).toBe(15);

    for (const expectedId of EXPECTED_ALL_15_PAGES) {
      expect(ALL_PAGE_IDS).toContain(expectedId);
      expect(isValidPageId(expectedId)).toBe(true);
      const dest = PAGE_DESTINATION_MAP[expectedId];
      expect(dest.label.trim().length).toBeGreaterThan(0);
      expect(dest.labelAr.trim().length).toBeGreaterThan(0);
      expect(dest.shortLabel.trim().length).toBeGreaterThan(0);
      expect(dest.shortLabelAr.trim().length).toBeGreaterThan(0);
      expect(dest.primaryCta.trim().length).toBeGreaterThan(0);
      expect(dest.primaryCtaAr.trim().length).toBeGreaterThan(0);
      expect(dest.mobileCta.trim().length).toBeGreaterThan(0);
      expect(dest.mobileCtaAr.trim().length).toBeGreaterThan(0);
      expect(dest.icon).toBeDefined();
      expect(NAV_GROUP_MAP[dest.groupId]).toBeDefined();
    }
  });

  it('resolves English LTR and Arabic RTL page and group titles accurately', () => {
    expect(getLocalizedPageTitle('dashboard', false)).toBe('Home');
    expect(getLocalizedPageTitle('dashboard', true)).toBe('الرئيسية');
    expect(getLocalizedGroupTitle('script-studio', false)).toBe('Create');
    expect(getLocalizedGroupTitle('script-studio', true)).toBe('الإنشاء والإنتاج');
    expect(getLocalizedPageTitle('publish-center', false)).toBe('Publish Center');
    expect(getLocalizedPageTitle('publish-center', true)).toBe('مركز المراجعة والنشر');
  });

  it('parses browser hash routes safely and rejects unknown routes', () => {
    for (const pageId of EXPECTED_ALL_15_PAGES) {
      expect(getPageFromHash(`#/${pageId}`)).toBe(pageId);
      expect(getPageFromHash(`#${pageId}`)).toBe(pageId);
    }

    expect(getPageFromHash('')).toBeNull();
    expect(getPageFromHash('#/')).toBeNull();
    expect(getPageFromHash('#/non-existent-route')).toBeNull();
    expect(isValidPageId('fake-page')).toBe(false);
    expect(isValidPageId(null)).toBe(false);
  });

  it('keeps MobileBottomNav primary tabs valid and unique while drawer exposes all 15 routes', () => {
    expect(MOBILE_PRIMARY_TAB_IDS).toHaveLength(4);
    expect(new Set(MOBILE_PRIMARY_TAB_IDS).size).toBe(4);
    for (const id of MOBILE_PRIMARY_TAB_IDS) {
      expect(isValidPageId(id)).toBe(true);
    }
    const drawerRouteIds = NAVIGATION_GROUPS.flatMap((g) => g.items.map((i) => i.id));
    expect(drawerRouteIds).toHaveLength(15);
    expect(new Set(drawerRouteIds).size).toBe(15);
  });

  it('includes reduced-motion overrides for drawer, backdrop, and route transitions in src/index.css', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    expect(css).toContain('.cf-drawer-enter');
    expect(css).toContain('.cf-backdrop-enter');
    expect(css).toContain('.cf-route-enter');
    expect(css).toContain('html[dir="rtl"] .cf-drawer-enter');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
