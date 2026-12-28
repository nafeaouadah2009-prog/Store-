/**
 * CreatorFlow — Phase 15.1 Premium Design System Tokens
 *
 * Semantic, theme-aware design tokens consumed across Light Mode, Dark Mode,
 * English LTR, and Arabic RTL. All existing STUDIO_TOKENS and
 * SEMANTIC_STATUS_TONES exports remain 100% backward-compatible with all 15
 * workspace pages while adopting calm, refined SaaS surfaces and typography.
 */

export const ICON_STROKE_WIDTH = 1.75;

export const ICON_SIZES = {
  xs: 'h-3.5 w-3.5 shrink-0',
  sm: 'h-4 w-4 shrink-0',
  md: 'h-[18px] w-[18px] shrink-0',
  lg: 'h-5 w-5 shrink-0',
  xl: 'h-6 w-6 shrink-0',
} as const;

export type IconSize = keyof typeof ICON_SIZES;

export const RADIUS_TOKENS = {
  xs: 'rounded-[var(--cf-radius-xs)]',
  sm: 'rounded-[var(--cf-radius-sm)]',
  md: 'rounded-[var(--cf-radius-md)]',
  lg: 'rounded-[var(--cf-radius-lg)]',
  xl: 'rounded-[var(--cf-radius-xl)]',
  full: 'rounded-full',
} as const;

export const ELEVATION_TOKENS = {
  none: 'shadow-none',
  xs: 'shadow-[var(--cf-shadow-xs)]',
  sm: 'shadow-[var(--cf-shadow-sm)]',
  md: 'shadow-[var(--cf-shadow-md)]',
  lg: 'shadow-[var(--cf-shadow-lg)]',
} as const;

export const SPACING_TOKENS = {
  pagePadding: 'px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7',
  pageContainer: 'w-full max-w-[1440px] mx-auto',
  sectionGap: 'space-y-6',
  cardPadding: 'p-5 sm:p-6',
  cardPaddingCompact: 'p-4 sm:p-5',
  gridGap: 'gap-4 sm:gap-5',
  formStack: 'space-y-4',
  modalHeaderPadding: 'px-5 sm:px-6 py-4',
  modalBodyPadding: 'px-5 sm:px-6 py-5',
  modalFooterPadding: 'px-5 sm:px-6 py-4',
  mobileSafeBottom: 'pb-[max(0.25rem,env(safe-area-inset-bottom))]',
} as const;

export const LAYOUT_TOKENS = {
  sidebarExpandedWidth: 'lg:w-[256px]',
  sidebarCollapsedWidth: 'lg:w-[76px]',
  sidebarExpandedOffset: 'lg:ps-[256px]',
  sidebarCollapsedOffset: 'lg:ps-[76px]',
  headerHeight: 'h-14 sm:h-[60px]',
  mobileBottomNavClearance: 'pb-20 lg:pb-0',
} as const;

export const TYPOGRAPHY_TOKENS = {
  display: 'cf-text-display',
  pageTitle: 'cf-text-page-title',
  pageSubtitle: 'mt-1.5 text-sm text-[var(--cf-text-muted)] leading-relaxed max-w-2xl',
  sectionTitle: 'cf-text-section-title',
  cardTitle: 'cf-text-card-title',
  body: 'text-sm text-[var(--cf-text-primary)] leading-relaxed',
  secondary: 'text-xs sm:text-sm text-[var(--cf-text-secondary)] leading-relaxed',
  caption: 'text-xs text-[var(--cf-text-muted)] leading-normal',
  label: 'block text-xs font-medium text-[var(--cf-text-secondary)] mb-1.5',
  kpi: 'cf-text-kpi',
  eyebrow:
    'inline-flex items-center gap-1.5 text-xs font-medium text-[var(--cf-accent-text)]',
} as const;

export const MOTION_TOKENS = {
  transitionFast: 'transition-colors duration-150',
  transitionAll: 'transition-all duration-150',
  fadeIn: 'cf-animate-in',
  scaleIn: 'cf-animate-scale',
  toastIn: 'cf-animate-toast',
  interactiveCard:
    'transition-[border-color,background-color,box-shadow] duration-150',
} as const;

export const SURFACE_TOKENS = {
  canvas: 'bg-[var(--cf-bg-canvas)] text-[var(--cf-text-primary)]',
  sidebar: 'bg-[var(--cf-bg-sidebar)] border-[var(--cf-border-subtle)]',
  header:
    'bg-[var(--cf-bg-header)] border-b border-[var(--cf-border-subtle)] backdrop-blur-sm',
  card: 'rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] shadow-[var(--cf-shadow-xs)]',
  cardElevated:
    'rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] shadow-[var(--cf-shadow-sm)]',
  cardInteractive:
    'rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] hover:border-[var(--cf-border-default)] transition-colors duration-150',
  cardSubtle:
    'rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-surface)]',
  cardInset:
    'rounded-[var(--cf-radius-md)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]',
  popover:
    'rounded-[var(--cf-radius-lg)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] shadow-[var(--cf-shadow-md)]',
  modal:
    'rounded-[var(--cf-radius-xl)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-elevated)] shadow-[var(--cf-shadow-lg)]',
} as const;

export type SemanticTone =
  | 'neutral'
  | 'primary'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger';

export const SEMANTIC_TONE_CLASSES: Record<
  SemanticTone,
  {
    surface: string;
    text: string;
    icon: string;
    bar: string;
  }
> = {
  neutral: {
    surface:
      'bg-[var(--cf-bg-surface)] border-[var(--cf-border-subtle)] text-[var(--cf-text-secondary)]',
    text: 'text-[var(--cf-text-muted)]',
    icon: 'text-[var(--cf-text-muted)]',
    bar: 'bg-[var(--cf-border-strong)]',
  },
  primary: {
    surface:
      'bg-[var(--cf-primary-soft)] border-[var(--cf-primary-border)] text-[var(--cf-primary-text)]',
    text: 'text-[var(--cf-primary-text)]',
    icon: 'text-[var(--cf-primary)]',
    bar: 'bg-[var(--cf-primary)]',
  },
  info: {
    surface:
      'bg-[var(--cf-info-soft)] border-[var(--cf-info-border)] text-[var(--cf-info-text)]',
    text: 'text-[var(--cf-info-text)]',
    icon: 'text-[var(--cf-info)]',
    bar: 'bg-[var(--cf-info)]',
  },
  success: {
    surface:
      'bg-[var(--cf-success-soft)] border-[var(--cf-success-border)] text-[var(--cf-success-text)]',
    text: 'text-[var(--cf-success-text)]',
    icon: 'text-[var(--cf-success)]',
    bar: 'bg-[var(--cf-success)]',
  },
  warning: {
    surface:
      'bg-[var(--cf-warning-soft)] border-[var(--cf-warning-border)] text-[var(--cf-warning-text)]',
    text: 'text-[var(--cf-warning-text)]',
    icon: 'text-[var(--cf-warning)]',
    bar: 'bg-[var(--cf-warning)]',
  },
  danger: {
    surface:
      'bg-[var(--cf-danger-soft)] border-[var(--cf-danger-border)] text-[var(--cf-danger-text)]',
    text: 'text-[var(--cf-danger-text)]',
    icon: 'text-[var(--cf-danger)]',
    bar: 'bg-[var(--cf-danger)]',
  },
};

/**
 * Backward-compatible STUDIO_TOKENS map upgraded to Phase 15.1 semantic tokens.
 * Consumed by all 15 existing pages with zero breaking API changes.
 */
export const STUDIO_TOKENS = {
  // Surfaces (Restrained single-elevation dual-theme hierarchy)
  canvas: SURFACE_TOKENS.canvas,
  surfacePrimary: SURFACE_TOKENS.card,
  surfaceInteractive: SURFACE_TOKENS.cardInteractive,
  surfaceSubtle: SURFACE_TOKENS.cardSubtle,
  surfaceInset: SURFACE_TOKENS.cardInset,
  surfaceGlass: SURFACE_TOKENS.popover,

  // Dividers & Section Headers
  divider: 'border-[var(--cf-border-subtle)]',
  panelHeader:
    'flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--cf-border-subtle)]',

  // Typography Hierarchy
  eyebrow: TYPOGRAPHY_TOKENS.eyebrow,
  pageTitle: TYPOGRAPHY_TOKENS.pageTitle,
  pageSubtitle: TYPOGRAPHY_TOKENS.pageSubtitle,
  sectionTitle: TYPOGRAPHY_TOKENS.sectionTitle,
  kpiValue: TYPOGRAPHY_TOKENS.kpi,
  labelField: TYPOGRAPHY_TOKENS.label,

  // Form Controls (min-h-[40px], theme-aware inset surface, clean focus ring)
  inputField:
    'w-full rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-3.5 py-2.5 text-sm text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] transition-colors duration-150 focus:border-[var(--cf-border-focus)] focus:outline-none min-h-[40px]',
  selectField:
    'max-w-full min-w-0 rounded-[var(--cf-radius-md)] border border-[var(--cf-border-default)] bg-[var(--cf-bg-inset)] px-3.5 py-2 text-xs font-medium text-[var(--cf-text-primary)] transition-colors duration-150 focus:border-[var(--cf-border-focus)] focus:outline-none min-h-[40px]',

  // Action Controls (restrained primary Indigo CTA, clean neutral secondary, single-line)
  btnPrimary:
    'inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] active:scale-[0.99] px-4 py-2 text-xs font-semibold text-[var(--cf-primary-foreground)] shadow-[var(--cf-shadow-xs)] transition-all duration-150 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed',
  btnSecondary:
    'inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-bg-elevated)] hover:bg-[var(--cf-bg-surface)] active:scale-[0.99] border border-[var(--cf-border-default)] hover:border-[var(--cf-border-strong)] px-4 py-2 text-xs font-semibold text-[var(--cf-text-primary)] transition-all duration-150 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed',
  btnTertiary:
    'inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-primary-soft)] hover:bg-[var(--cf-primary-border)] active:scale-[0.99] border border-[var(--cf-primary-border)] px-4 py-2 text-xs font-semibold text-[var(--cf-primary-text)] transition-all duration-150 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed',
  btnGhost:
    'inline-flex items-center justify-center gap-1.5 rounded-[var(--cf-radius-md)] px-3 py-2 text-xs font-medium text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-surface)] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed',
  btnDanger:
    'inline-flex items-center justify-center gap-2 rounded-[var(--cf-radius-md)] bg-[var(--cf-danger)] hover:bg-[var(--cf-danger-hover)] active:scale-[0.99] px-4 py-2 text-xs font-semibold text-white transition-all duration-150 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed',
  btnIcon:
    'inline-flex items-center justify-center rounded-[var(--cf-radius-md)] p-2 min-h-[40px] min-w-[40px] text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-surface)] hover:text-[var(--cf-text-primary)] transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--cf-border-focus)] disabled:opacity-50 disabled:cursor-not-allowed',
} as const;

export const SEMANTIC_STATUS_TONES = {
  nominal: 'text-[var(--cf-success-text)]',
  active: 'text-[var(--cf-accent-text)]',
  progress: 'text-[var(--cf-primary-text)]',
  warning: 'text-[var(--cf-warning-text)]',
  danger: 'text-[var(--cf-danger-text)]',
  muted: 'text-[var(--cf-text-muted)]',
} as const;
