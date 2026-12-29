import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import {
  ELEVATION_TOKENS,
  ICON_SIZES,
  ICON_STROKE_WIDTH,
  LAYOUT_TOKENS,
  MOTION_TOKENS,
  RADIUS_TOKENS,
  SEMANTIC_STATUS_TONES,
  SEMANTIC_TONE_CLASSES,
  SPACING_TOKENS,
  STUDIO_TOKENS,
  SURFACE_TOKENS,
  TYPOGRAPHY_TOKENS,
} from '../src/styles/designTokens';
import * as UI from '../src/components/ui';

describe('Phase 15.1 — Premium Design System Foundation', () => {
  it('defines complete semantic token groups and preserves backward-compatible STUDIO_TOKENS', () => {
    // Preserve all existing STUDIO_TOKENS keys consumed by all 15 pages
    expect(STUDIO_TOKENS.canvas).toContain('--cf-bg-canvas');
    expect(STUDIO_TOKENS.surfacePrimary).toContain('--cf-bg-elevated');
    expect(STUDIO_TOKENS.surfaceInteractive).toContain('--cf-bg-surface');
    expect(STUDIO_TOKENS.surfaceSubtle).toContain('--cf-bg-surface');
    expect(STUDIO_TOKENS.surfaceInset).toContain('--cf-bg-inset');
    expect(STUDIO_TOKENS.inputField).toContain('--cf-bg-inset');
    expect(STUDIO_TOKENS.selectField).toContain('--cf-bg-inset');
    expect(STUDIO_TOKENS.btnPrimary).toContain('--cf-primary');
    expect(STUDIO_TOKENS.btnSecondary).toContain('--cf-bg-elevated');
    expect(STUDIO_TOKENS.btnTertiary).toContain('--cf-primary-soft');
    expect(STUDIO_TOKENS.btnGhost).toContain('--cf-text-muted');
    expect(STUDIO_TOKENS.btnDanger).toContain('--cf-danger');
    expect(STUDIO_TOKENS.btnIcon).toContain('min-h-[40px]');

    // Semantic status tones and extended token maps
    expect(Object.keys(SEMANTIC_STATUS_TONES)).toEqual([
      'nominal',
      'active',
      'progress',
      'warning',
      'danger',
      'muted',
    ]);
    expect(Object.keys(SEMANTIC_TONE_CLASSES)).toEqual([
      'neutral',
      'primary',
      'info',
      'success',
      'warning',
      'danger',
    ]);
    expect(ICON_STROKE_WIDTH).toBe(1.75);
    expect(Object.keys(ICON_SIZES)).toEqual(['xs', 'sm', 'md', 'lg', 'xl']);
    expect(RADIUS_TOKENS.md).toContain('--cf-radius-md');
    expect(ELEVATION_TOKENS.sm).toContain('--cf-shadow-sm');
    expect(SPACING_TOKENS.pagePadding).toContain('px-4');
    expect(LAYOUT_TOKENS.sidebarExpandedOffset).toBe('lg:ps-[256px]');
    expect(TYPOGRAPHY_TOKENS.kpi).toBe('cf-text-kpi');
    expect(SURFACE_TOKENS.modal).toContain('--cf-shadow-lg');
    expect(MOTION_TOKENS.fadeIn).toBe('cf-animate-in');
  });

  it('declares Tailwind v4 dark custom-variant, Light & Dark CSS custom properties, Arabic RTL rules, and reduced motion in src/index.css', () => {
    const cssPath = path.resolve(process.cwd(), 'src/index.css');
    const css = fs.readFileSync(cssPath, 'utf8');

    expect(css).toContain('@custom-variant dark (&:where(.dark, .dark *));');
    expect(css).toContain(':root.dark,');
    expect(css).toContain('--cf-bg-canvas: #FAF9FC;');
    expect(css).toContain('--cf-bg-canvas: #0A0B0F;');
    expect(css).toContain('--cf-bg-sidebar:');
    expect(css).toContain('--cf-primary: #7C3AED;');
    expect(css).toContain('--cf-primary: #8B5CF6;');
    expect(css).toContain('--cf-electric: #7C3AED;');
    expect(css).toContain('--cf-cyan: #06B6D4;');
    expect(css).toContain('--cf-coral: #F43F5E;');
    expect(css).toContain('--cf-orange: #F97316;');
    expect(css).toContain('--cf-pink: #EC4899;');
    expect(css).toContain('--cf-mint: #10B981;');
    expect(css).toContain('--font-sans-ar:');
    expect(css).toContain('html[dir="rtl"] body');
    expect(css).toContain('inset-inline-start: 1rem;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.cf-text-display');
    expect(css).toContain('.cf-text-kpi');
  });

  it('exports the full standardized reusable UI component foundation from src/components/ui', () => {
    const requiredExports = [
      'Button',
      'IconButton',
      'StudioIcon',
      'Card',
      'InfoCard',
      'PageHeader',
      'SectionPanel',
      'MetadataRow',
      'KpiTile',
      'SegmentedControl',
      'FieldMessage',
      'FormField',
      'Input',
      'SearchInput',
      'Textarea',
      'Select',
      'DatePicker',
      'Checkbox',
      'RadioGroup',
      'Switch',
      'NavItem',
      'Breadcrumbs',
      'Tabs',
      'MobileNavItem',
      'Alert',
      'ConfirmDialog',
      'DemoDataBanner',
      'MilestoneBanner',
      'LoadingSkeleton',
      'EmptyState',
      'ErrorState',
      'SuccessState',
      'ModalDialog',
      'DropdownMenu',
      'Tooltip',
      'ToastProvider',
      'useToast',
      'StatusBadge',
      'PriorityBadge',
      'ProgressBar',
      'Avatar',
      'Table',
      'TableHead',
      'TableBody',
      'TableRow',
      'TableHeaderCell',
      'TableCell',
      'ListItem',
      'StatDisplay',
      'WorkflowProgressBar',
    ] as const;

    for (const exportName of requiredExports) {
      expect(UI[exportName], `Expected UI.${exportName} to be exported`).toBeDefined();
    }
  });
});
