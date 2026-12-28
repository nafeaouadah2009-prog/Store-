import type {
  AspectRatioOption,
  BrandKit,
  ContentLanguage,
  ContentPlatform,
  CustomColorPalette,
  DesignCanvasBackground,
  DesignCategory,
  DesignCollection,
  DesignDimensionPreset,
  DesignDimensionPresetId,
  DesignElement,
  DesignFontFamily,
  DesignIconId,
  DesignImageFilters,
  DesignProject,
  DesignSnapshot,
  DesignTemplate,
  Project,
  StudioScript,
  VideoProductionProject,
} from '../types/creatorflow';

export const DESIGN_DIMENSION_PRESETS: DesignDimensionPreset[] = [
  {
    id: 'ig-square',
    label: 'Instagram Square Post',
    platform: 'Instagram',
    category: 'Social Media Post',
    width: 1080,
    height: 1080,
    aspectRatioLabel: '1:1',
    orientation: 'square',
  },
  {
    id: 'ig-portrait',
    label: 'Instagram Portrait Post',
    platform: 'Instagram',
    category: 'Social Media Post',
    width: 1080,
    height: 1350,
    aspectRatioLabel: '4:5',
    orientation: 'portrait',
  },
  {
    id: 'ig-story',
    label: 'Instagram Story',
    platform: 'Instagram',
    category: 'Instagram Story',
    width: 1080,
    height: 1920,
    aspectRatioLabel: '9:16',
    orientation: 'portrait',
  },
  {
    id: 'ig-reel-cover',
    label: 'Instagram Reel Cover',
    platform: 'Instagram',
    category: 'Reel Cover',
    width: 1080,
    height: 1920,
    aspectRatioLabel: '9:16',
    orientation: 'portrait',
  },
  {
    id: 'fb-post',
    label: 'Facebook Post',
    platform: 'Instagram',
    category: 'Promotional Graphic',
    width: 1200,
    height: 630,
    aspectRatioLabel: '1.91:1',
    orientation: 'landscape',
  },
  {
    id: 'fb-cover',
    label: 'Facebook Cover',
    platform: 'Instagram',
    category: 'Channel Banner',
    width: 1640,
    height: 624,
    aspectRatioLabel: '2.63:1',
    orientation: 'landscape',
  },
  {
    id: 'yt-thumbnail',
    label: 'YouTube Thumbnail',
    platform: 'YouTube',
    category: 'YouTube Thumbnail',
    width: 1280,
    height: 720,
    aspectRatioLabel: '16:9',
    orientation: 'landscape',
  },
  {
    id: 'yt-banner',
    label: 'YouTube Channel Banner',
    platform: 'YouTube',
    category: 'Channel Banner',
    width: 2560,
    height: 1440,
    aspectRatioLabel: '16:9',
    orientation: 'landscape',
  },
  {
    id: 'yt-shorts-cover',
    label: 'YouTube Shorts Cover',
    platform: 'YouTube',
    category: 'Reel Cover',
    width: 1080,
    height: 1920,
    aspectRatioLabel: '9:16',
    orientation: 'portrait',
  },
  {
    id: 'tiktok-cover',
    label: 'TikTok Cover',
    platform: 'TikTok',
    category: 'TikTok Cover',
    width: 1080,
    height: 1920,
    aspectRatioLabel: '9:16',
    orientation: 'portrait',
  },
  {
    id: 'pinterest-pin',
    label: 'Pinterest Pin',
    platform: 'Instagram',
    category: 'Educational Post',
    width: 1000,
    height: 1500,
    aspectRatioLabel: '2:3',
    orientation: 'portrait',
  },
  {
    id: 'linkedin-post',
    label: 'LinkedIn Post',
    platform: 'LinkedIn',
    category: 'Educational Post',
    width: 1200,
    height: 1200,
    aspectRatioLabel: '1:1',
    orientation: 'square',
  },
  {
    id: 'x-post',
    label: 'X Post Graphic',
    platform: 'X / Twitter',
    category: 'Social Media Post',
    width: 1600,
    height: 900,
    aspectRatioLabel: '16:9',
    orientation: 'landscape',
  },
  {
    id: 'custom',
    label: 'Custom Dimensions',
    platform: 'YouTube',
    category: 'Custom',
    width: 1200,
    height: 1200,
    aspectRatioLabel: 'Custom',
    orientation: 'square',
  },
];

export const DESIGN_CATEGORIES: DesignCategory[] = [
  'Social Media Post',
  'YouTube Thumbnail',
  'Instagram Story',
  'Reel Cover',
  'TikTok Cover',
  'Promotional Graphic',
  'Educational Post',
  'Quote Design',
  'Product Announcement',
  'Channel Banner',
  'Event Announcement',
  'Custom',
];

export interface DesignFontOption {
  id: DesignFontFamily;
  label: string;
  cssFamily: string;
  supportsArabic: boolean;
  styleTag: string;
}

export const DESIGN_FONT_OPTIONS: DesignFontOption[] = [
  {
    id: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    supportsArabic: false,
    styleTag: 'Modern Sans',
  },
  {
    id: 'Fraunces',
    label: 'Fraunces',
    cssFamily: '"Fraunces", Georgia, serif',
    supportsArabic: false,
    styleTag: 'Editorial Serif',
  },
  {
    id: 'Outfit',
    label: 'Outfit',
    cssFamily: '"Outfit", sans-serif',
    supportsArabic: false,
    styleTag: 'Geometric Display',
  },
  {
    id: 'Oswald',
    label: 'Oswald',
    cssFamily: '"Oswald", sans-serif',
    supportsArabic: false,
    styleTag: 'Condensed Impact',
  },
  {
    id: 'JetBrains Mono',
    label: 'JetBrains Mono',
    cssFamily: '"JetBrains Mono", monospace',
    supportsArabic: false,
    styleTag: 'Technical Mono',
  },
  {
    id: 'Cairo',
    label: 'Cairo (Arabic + Latin)',
    cssFamily: '"Cairo", "Tajawal", sans-serif',
    supportsArabic: true,
    styleTag: 'Arabic Modern',
  },
  {
    id: 'Tajawal',
    label: 'Tajawal (Arabic + Latin)',
    cssFamily: '"Tajawal", "Cairo", sans-serif',
    supportsArabic: true,
    styleTag: 'Arabic Clean',
  },
];

export function getFontCssStack(font?: DesignFontFamily): string {
  const found = DESIGN_FONT_OPTIONS.find((f) => f.id === font);
  return found ? found.cssFamily : DESIGN_FONT_OPTIONS[0].cssFamily;
}

export const DESIGN_ICON_PATHS: Record<
  DesignIconId,
  { label: string; path: string; fillRule?: 'nonzero' | 'evenodd' }
> = {
  play: {
    label: 'Play Triangle',
    path: 'M6 4.75a1.25 1.25 0 0 1 1.9-1.07l11.5 7.25a1.25 1.25 0 0 1 0 2.14l-11.5 7.25A1.25 1.25 0 0 1 6 19.25V4.75Z',
  },
  spark: {
    label: 'Four-Point Spark',
    path: 'M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z',
  },
  bolt: {
    label: 'Lightning Bolt',
    path: 'M13.5 2L4.5 13.2h6.3L9.8 22l9.7-11.5h-6.4L13.5 2Z',
  },
  'check-circle': {
    label: 'Check Circle',
    path: 'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm-1.2 14.3-3.6-3.6 1.4-1.4 2.2 2.2 4.8-4.8 1.4 1.4-6.2 6.2Z',
    fillRule: 'evenodd',
  },
  megaphone: {
    label: 'Megaphone',
    path: 'M20 4v14l-9-3.2H6a2 2 0 0 1-2-2V9.2a2 2 0 0 1 2-2h5L20 4ZM7 16h2.5l1.2 4H8.2L7 16Z',
  },
  camera: {
    label: 'Camera',
    path: 'M9 4l-1.5 2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2.5L15 4H9Zm3 5a4 4 0 1 1-4 4 4 4 0 0 1 4-4Z',
    fillRule: 'evenodd',
  },
  mic: {
    label: 'Microphone',
    path: 'M12 2a3.5 3.5 0 0 0-3.5 3.5v6a3.5 3.5 0 1 0 7 0v-6A3.5 3.5 0 0 0 12 2Zm-6.5 9.5a1 1 0 1 0-2 0A8.5 8.5 0 0 0 11 19.94V22h2v-2.06a8.5 8.5 0 0 0 7.5-8.44 1 1 0 1 0-2 0 6.5 6.5 0 1 1-13 0Z',
  },
  flame: {
    label: 'Flame',
    path: 'M12.5 2c1.2 3.1-.5 5.2-1.8 6.8-.9 1.1-1.7 2.2-1.7 3.7a3 3 0 0 0 6 0c0-1.6-.8-2.9-1.6-4.1 3.4 1.2 5.6 4.4 5.6 7.8a7 7 0 0 1-14 0c0-4.9 3.6-8.4 7.5-14.2Z',
  },
  bookmark: {
    label: 'Bookmark',
    path: 'M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z',
  },
  'arrow-up-right': {
    label: 'Arrow Up Right',
    path: 'M7 17L16 8M9 7h8v8',
  },
  'star-solid': {
    label: 'Star',
    path: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9L12 2.5Z',
  },
  heart: {
    label: 'Heart',
    path: 'M12 20.5l-1.3-1.2C5.4 14.5 2 11.4 2 7.7A4.7 4.7 0 0 1 6.7 3 5.2 5.2 0 0 1 12 5.9 5.2 5.2 0 0 1 17.3 3 4.7 4.7 0 0 1 22 7.7c0 3.7-3.4 6.8-8.7 11.6L12 20.5Z',
  },
};

export const DEFAULT_IMAGE_FILTERS: DesignImageFilters = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  blur: 0,
};

export const DEFAULT_DESIGN_BACKGROUND: DesignCanvasBackground = {
  kind: 'gradient',
  color: '#0B1120',
  gradientFrom: '#0F172A',
  gradientVia: '#1E1B4B',
  gradientTo: '#082F49',
  gradientAngle: 135,
  imageFit: 'cover',
  imageScale: 1,
  imageOffsetX: 0,
  imageOffsetY: 0,
};

export function createDesignId(prefix = 'des'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function containsArabicText(text?: string): boolean {
  if (!text) return false;
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(text);
}

export function resolveTextDirection(el: Pick<DesignElement, 'text' | 'textDirection'>): 'rtl' | 'ltr' {
  if (el.textDirection === 'rtl') return 'rtl';
  if (el.textDirection === 'ltr') return 'ltr';
  return containsArabicText(el.text) ? 'rtl' : 'ltr';
}

export function isValidHexColor(value: string): boolean {
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(value.trim());
}

export function normalizeHexColor(value: string, fallback = '#22D3EE'): string {
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHexColor(hex, '#0F172A').slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function getPresetById(presetId: DesignDimensionPresetId): DesignDimensionPreset {
  return (
    DESIGN_DIMENSION_PRESETS.find((p) => p.id === presetId) ||
    DESIGN_DIMENSION_PRESETS.find((p) => p.id === 'yt-thumbnail')!
  );
}

export function inferAspectRatioOption(width: number, height: number): AspectRatioOption {
  const ratio = width / Math.max(1, height);
  if (Math.abs(ratio - 1) < 0.12) return '1:1';
  if (ratio > 1.35) return '16:9';
  if (ratio < 0.68) return '9:16';
  return '4:5';
}

export function buildPolygonPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number
): Array<{ x: number; y: number }> {
  const n = Math.max(3, Math.min(12, Math.round(sides || 6)));
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n; i += 1) {
    const angle = (i * 2 * Math.PI) / n - Math.PI / 2;
    pts.push({
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    });
  }
  return pts;
}

export function buildStarPoints(
  cx: number,
  cy: number,
  outerRx: number,
  outerRy: number,
  points = 5
): Array<{ x: number; y: number }> {
  const n = Math.max(4, Math.min(10, Math.round(points)));
  const innerRx = outerRx * 0.44;
  const innerRy = outerRy * 0.44;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < n * 2; i += 1) {
    const angle = (i * Math.PI) / n - Math.PI / 2;
    const rx = i % 2 === 0 ? outerRx : innerRx;
    const ry = i % 2 === 0 ? outerRy : innerRy;
    pts.push({
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
    });
  }
  return pts;
}

export function cloneDesignElements(elements: Array<Omit<DesignElement, 'id'> | DesignElement>): DesignElement[] {
  return elements.map((el) => ({
    ...el,
    id: createDesignId('el'),
    filters: el.filters ? { ...el.filters } : undefined,
  }));
}

export function normalizeDesignProject(input: Partial<DesignProject>): DesignProject {
  const now = new Date().toISOString();
  const preset = getPresetById(input.presetId || 'yt-thumbnail');
  const width = Math.max(120, Math.min(4096, Math.round(Number(input.width) || preset.width)));
  const height = Math.max(120, Math.min(4096, Math.round(Number(input.height) || preset.height)));

  return {
    id: input.id || createDesignId('des'),
    title: String(input.title || 'Untitled Design').trim() || 'Untitled Design',
    description: String(input.description || ''),
    category: input.category || preset.category,
    presetId: input.presetId || preset.id,
    platform: input.platform || preset.platform,
    language: input.language || 'English',
    width,
    height,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      ...(input.background || {}),
    },
    elements: Array.isArray(input.elements)
      ? input.elements.map((el, idx) => ({
          ...el,
          id: el.id || createDesignId(`el-${idx}`),
          name: el.name || `${el.type} ${idx + 1}`,
          x: Number.isFinite(el.x) ? el.x : 80,
          y: Number.isFinite(el.y) ? el.y : 80,
          width: Math.max(16, Number(el.width) || 200),
          height: Math.max(16, Number(el.height) || 80),
          rotation: Number.isFinite(el.rotation) ? el.rotation : 0,
          opacity: Number.isFinite(el.opacity) ? Math.max(0, Math.min(1, el.opacity)) : 1,
          visible: el.visible !== false,
          locked: Boolean(el.locked),
          filters: el.type === 'image' ? { ...DEFAULT_IMAGE_FILTERS, ...(el.filters || {}) } : el.filters,
        }))
      : [],
    status: input.status || 'draft',
    isFavorite: Boolean(input.isFavorite),
    collectionId: input.collectionId ?? null,
    tags: Array.isArray(input.tags) ? Array.from(new Set(input.tags.filter(Boolean))) : [],
    projectId: input.projectId ?? null,
    videoProjectId: input.videoProjectId ?? null,
    scriptId: input.scriptId ?? null,
    plannerItemId: input.plannerItemId ?? null,
    campaignId: input.campaignId ?? null,
    brandKitId: input.brandKitId ?? null,
    templateId: input.templateId ?? null,
    thumbnailDataUrl: input.thumbnailDataUrl,
    snapshots: Array.isArray(input.snapshots) ? input.snapshots : [],
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now,
    lastOpenedAt: input.lastOpenedAt || now,
    isSampleData: Boolean(input.isSampleData),
  };
}

export function createBlankDesignProject(opts?: {
  title?: string;
  presetId?: DesignDimensionPresetId;
  width?: number;
  height?: number;
  category?: DesignCategory;
  platform?: ContentPlatform;
  language?: ContentLanguage;
  projectId?: string | null;
  videoProjectId?: string | null;
  scriptId?: string | null;
  plannerItemId?: string | null;
  campaignId?: string | null;
  collectionId?: string | null;
}): DesignProject {
  const preset = getPresetById(opts?.presetId || 'ig-square');
  const now = new Date().toISOString();
  const width = opts?.width || preset.width;
  const height = opts?.height || preset.height;
  const isArabic = opts?.language === 'Arabic';

  return normalizeDesignProject({
    id: createDesignId('des'),
    title: opts?.title || `${preset.label} Draft`,
    description: '',
    category: opts?.category || preset.category,
    presetId: preset.id,
    platform: opts?.platform || preset.platform,
    language: opts?.language || 'English',
    width,
    height,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'solid',
      color: '#0B1120',
    },
    elements: [
      {
        id: createDesignId('el'),
        name: 'Primary Heading',
        type: 'text',
        x: Math.round(width * 0.1),
        y: Math.round(height * 0.36),
        width: Math.round(width * 0.8),
        height: Math.round(height * 0.22),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: isArabic ? 'عنوان التصميم الرئيسي' : 'Start Your Visual Story',
        fontFamily: isArabic ? 'Cairo' : 'Outfit',
        fontSize: Math.max(44, Math.round(Math.min(width, height) * 0.085)),
        fontWeight: 700,
        textAlign: isArabic ? 'right' : 'left',
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#F8FAFC',
        letterSpacing: 0,
        lineHeight: 1.15,
      },
    ],
    status: 'draft',
    isFavorite: false,
    collectionId: opts?.collectionId ?? null,
    tags: [preset.platform.toLowerCase()],
    projectId: opts?.projectId ?? null,
    videoProjectId: opts?.videoProjectId ?? null,
    scriptId: opts?.scriptId ?? null,
    plannerItemId: opts?.plannerItemId ?? null,
    campaignId: opts?.campaignId ?? null,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    isSampleData: false,
  });
}

export function createDesignFromTemplate(
  template: DesignTemplate,
  overrides?: Partial<Pick<DesignProject, 'title' | 'projectId' | 'videoProjectId' | 'scriptId' | 'plannerItemId' | 'campaignId' | 'collectionId'>>
): DesignProject {
  const now = new Date().toISOString();
  return normalizeDesignProject({
    id: createDesignId('des'),
    title: overrides?.title || `${template.name}`,
    description: template.description,
    category: template.category,
    presetId: template.presetId,
    platform: template.platform,
    language: template.language,
    width: template.width,
    height: template.height,
    background: { ...template.background },
    elements: cloneDesignElements(template.elements),
    status: 'draft',
    isFavorite: false,
    collectionId: overrides?.collectionId ?? null,
    tags: [...template.tags],
    projectId: overrides?.projectId ?? null,
    videoProjectId: overrides?.videoProjectId ?? null,
    scriptId: overrides?.scriptId ?? null,
    plannerItemId: overrides?.plannerItemId ?? null,
    campaignId: overrides?.campaignId ?? null,
    templateId: template.id,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    isSampleData: false,
  });
}

export function createDesignFromVideoProject(video: VideoProductionProject): DesignProject {
  const isVertical = video.aspectRatio === '9:16';
  const preset = getPresetById(isVertical ? 'yt-shorts-cover' : 'yt-thumbnail');
  const isArabic = video.language === 'Arabic';
  const now = new Date().toISOString();
  const w = preset.width;
  const h = preset.height;

  return normalizeDesignProject({
    id: createDesignId('des'),
    title: `${video.title} — ${isVertical ? 'Cover' : 'Thumbnail'}`,
    description: `Visual cover created from Video Project "${video.title}".`,
    category: isVertical ? 'Reel Cover' : 'YouTube Thumbnail',
    presetId: preset.id,
    platform: video.platform,
    language: video.language,
    width: w,
    height: h,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#0F172A',
      gradientVia: '#312E81',
      gradientTo: '#082F49',
      gradientAngle: 130,
    },
    elements: [
      {
        id: createDesignId('el'),
        name: 'Accent Frame',
        type: 'frame',
        x: Math.round(w * 0.04),
        y: Math.round(h * 0.05),
        width: Math.round(w * 0.92),
        height: Math.round(h * 0.9),
        rotation: 0,
        opacity: 0.7,
        visible: true,
        locked: false,
        frameStyle: 'corner-brackets',
        accentColor: '#22D3EE',
        strokeWidth: 4,
      },
      {
        id: createDesignId('el'),
        name: 'Format Kicker',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.14),
        width: Math.round(w * 0.84),
        height: 54,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: `${video.platform.toUpperCase()} · ${video.videoType.toUpperCase()}`,
        fontFamily: isArabic ? 'Cairo' : 'JetBrains Mono',
        fontSize: isVertical ? 30 : 24,
        fontWeight: 600,
        textAlign: isArabic ? 'right' : 'left',
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#22D3EE',
        letterSpacing: isArabic ? 0 : 2,
        lineHeight: 1.2,
      },
      {
        id: createDesignId('el'),
        name: 'Thumbnail Headline',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.28),
        width: Math.round(w * 0.84),
        height: Math.round(h * 0.36),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: video.title,
        fontFamily: isArabic ? 'Cairo' : 'Outfit',
        fontSize: isVertical ? 82 : 76,
        fontWeight: 800,
        textAlign: isArabic ? 'right' : 'left',
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#FFFFFF',
        letterSpacing: 0,
        lineHeight: 1.08,
        textShadowEnabled: true,
        textShadowColor: 'rgba(0,0,0,0.6)',
        textShadowBlur: 18,
        textShadowOffsetX: 0,
        textShadowOffsetY: 6,
      },
      {
        id: createDesignId('el'),
        name: 'Watch Sticker',
        type: 'sticker',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.74),
        width: isVertical ? 420 : 320,
        height: 76,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: isArabic ? 'شاهد الآن' : 'WATCH NOW',
        fillColor: '#22D3EE',
        color: '#060913',
        fontFamily: isArabic ? 'Cairo' : 'Plus Jakarta Sans',
        fontSize: 28,
        fontWeight: 700,
        cornerRadius: 16,
      },
    ],
    status: 'draft',
    tags: [...new Set(['thumbnail', ...video.tags])],
    projectId: video.projectId ?? null,
    videoProjectId: video.id,
    scriptId: video.scriptId ?? null,
    plannerItemId: video.plannerItemId ?? null,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  });
}

export function createDesignFromScript(script: StudioScript): DesignProject {
  const isArabic = script.language === 'Arabic';
  const preset = getPresetById(
    script.platform === 'YouTube'
      ? 'yt-thumbnail'
      : script.platform === 'LinkedIn'
        ? 'linkedin-post'
        : script.platform === 'TikTok'
          ? 'tiktok-cover'
          : 'ig-portrait'
  );
  const w = preset.width;
  const h = preset.height;
  const hookLine =
    script.sections.find((s) => s.type === 'hook' || s.type === 'opening')?.content ||
    script.description ||
    script.objective ||
    'Key takeaway from your script';
  const now = new Date().toISOString();

  return normalizeDesignProject({
    id: createDesignId('des'),
    title: `${script.title} — Visual Card`,
    description: `Generated from Script Studio document "${script.title}".`,
    category: preset.category,
    presetId: preset.id,
    platform: script.platform,
    language: script.language,
    width: w,
    height: h,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#090E1B',
      gradientVia: '#1E1B4B',
      gradientTo: '#0F172A',
      gradientAngle: 145,
    },
    elements: [
      {
        id: createDesignId('el'),
        name: 'Top Accent Bar',
        type: 'shape',
        shapeKind: 'rounded-rect',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.1),
        width: 140,
        height: 10,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fillColor: '#A78BFA',
        strokeColor: 'transparent',
        strokeWidth: 0,
        cornerRadius: 6,
      },
      {
        id: createDesignId('el'),
        name: 'Script Headline',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.18),
        width: Math.round(w * 0.84),
        height: Math.round(h * 0.28),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: script.title,
        fontFamily: isArabic ? 'Cairo' : 'Fraunces',
        fontSize: Math.round(Math.min(w, h) * 0.072),
        fontWeight: 700,
        textAlign: isArabic ? 'right' : 'left',
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.15,
      },
      {
        id: createDesignId('el'),
        name: 'Hook Quote',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.5),
        width: Math.round(w * 0.84),
        height: Math.round(h * 0.24),
        rotation: 0,
        opacity: 0.92,
        visible: true,
        locked: false,
        text: hookLine.slice(0, 180),
        fontFamily: isArabic ? 'Tajawal' : 'Plus Jakarta Sans',
        fontSize: Math.round(Math.min(w, h) * 0.034),
        fontWeight: 500,
        textAlign: isArabic ? 'right' : 'left',
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#CBD5E1',
        lineHeight: 1.45,
      },
      {
        id: createDesignId('el'),
        name: 'CTA Pill',
        type: 'sticker',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.8),
        width: Math.round(w * 0.42),
        height: 68,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: script.cta || (isArabic ? 'اقرأ المزيد' : 'READ FULL GUIDE'),
        fillColor: '#7C3AED',
        color: '#FFFFFF',
        fontFamily: isArabic ? 'Cairo' : 'Plus Jakarta Sans',
        fontSize: 24,
        fontWeight: 700,
        cornerRadius: 14,
      },
    ],
    status: 'draft',
    tags: [...new Set(['script-visual', ...script.tags])],
    projectId: script.projectId ?? null,
    scriptId: script.id,
    plannerItemId: script.plannerItemId ?? null,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  });
}

export function createDesignFromStudioProject(project: Project): DesignProject {
  const isArabic = project.language === 'Arabic';
  const presetId: DesignDimensionPresetId =
    project.aspectRatio === '9:16'
      ? 'ig-reel-cover'
      : project.aspectRatio === '4:5'
        ? 'ig-portrait'
        : project.aspectRatio === '1:1'
          ? 'ig-square'
          : 'yt-thumbnail';
  const preset = getPresetById(presetId);
  const w = preset.width;
  const h = preset.height;
  const now = new Date().toISOString();

  const gradientMap: Record<
    Project['design']['bgGradient'],
    { from: string; via: string; to: string }
  > = {
    midnight: { from: '#070B16', via: '#0F172A', to: '#1E1B4B' },
    'violet-indigo': { from: '#1E1B4B', via: '#311042', to: '#0F172A' },
    'cyan-deep': { from: '#082F49', via: '#0F172A', to: '#1E1B4B' },
    'emerald-slate': { from: '#064E3B', via: '#0F172A', to: '#1E293B' },
  };
  const grad = gradientMap[project.design.bgGradient] || gradientMap['violet-indigo'];
  const fontFamily: DesignFontFamily = isArabic
    ? 'Cairo'
    : project.design.fontStyle === 'editorial'
      ? 'Fraunces'
      : project.design.fontStyle === 'mono'
        ? 'JetBrains Mono'
        : 'Plus Jakarta Sans';

  return normalizeDesignProject({
    id: `des-proj-${project.id}`,
    title: `${project.title} — Primary Visual`,
    description: project.description || `Promotional visual linked to ${project.title}.`,
    category: preset.category,
    presetId,
    platform: project.primaryPlatform,
    language: project.language,
    width: w,
    height: h,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: grad.from,
      gradientVia: grad.via,
      gradientTo: grad.to,
      gradientAngle: 135,
    },
    elements: [
      {
        id: createDesignId('el'),
        name: 'Outer Frame',
        type: 'frame',
        x: Math.round(w * 0.04),
        y: Math.round(h * 0.05),
        width: Math.round(w * 0.92),
        height: Math.round(h * 0.9),
        rotation: 0,
        opacity: 0.45,
        visible: true,
        locked: false,
        frameStyle: 'accent-border',
        accentColor: project.design.accentColor,
        strokeWidth: 3,
      },
      {
        id: createDesignId('el'),
        name: 'Platform Label',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.12),
        width: Math.round(w * 0.84),
        height: 48,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: `${project.primaryPlatform.toUpperCase()} · ${preset.aspectRatioLabel}`,
        fontFamily: isArabic ? 'Cairo' : 'JetBrains Mono',
        fontSize: Math.max(22, Math.round(Math.min(w, h) * 0.028)),
        fontWeight: 600,
        textAlign: isArabic ? 'right' : project.design.textAlign,
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: project.design.accentColor,
        letterSpacing: isArabic ? 0 : 2,
        lineHeight: 1.2,
      },
      {
        id: createDesignId('el'),
        name: 'Headline',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.26),
        width: Math.round(w * 0.84),
        height: Math.round(h * 0.3),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: project.design.headline || project.title,
        fontFamily,
        fontSize: Math.max(46, Math.round(Math.min(w, h) * 0.075)),
        fontWeight: 700,
        textAlign: isArabic ? 'right' : project.design.textAlign,
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.12,
      },
      {
        id: createDesignId('el'),
        name: 'Subheadline',
        type: 'text',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.56),
        width: Math.round(w * 0.8),
        height: Math.round(h * 0.18),
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        text: project.design.subheadline || project.objective || project.description,
        fontFamily: isArabic ? 'Tajawal' : 'Plus Jakarta Sans',
        fontSize: Math.max(24, Math.round(Math.min(w, h) * 0.035)),
        fontWeight: 400,
        textAlign: isArabic ? 'right' : project.design.textAlign,
        textDirection: isArabic ? 'rtl' : 'ltr',
        color: '#CBD5E1',
        lineHeight: 1.4,
      },
      {
        id: createDesignId('el'),
        name: 'Call To Action',
        type: 'sticker',
        x: Math.round(w * 0.08),
        y: Math.round(h * 0.78),
        width: Math.max(240, Math.round(w * 0.28)),
        height: 64,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: project.design.ctaLabel || 'Learn More',
        fillColor: project.design.accentColor,
        color: '#060913',
        fontFamily: isArabic ? 'Cairo' : 'Plus Jakarta Sans',
        fontSize: 24,
        fontWeight: 700,
        cornerRadius: 14,
      },
    ],
    status: project.status === 'Published' ? 'completed' : 'in-progress',
    tags: Array.from(new Set([...(project.tags || []), project.primaryPlatform.toLowerCase()])),
    projectId: project.id,
    createdAt: project.createdAt || now,
    updatedAt: project.updatedAt || now,
    lastOpenedAt: now,
    isSampleData: project.isSampleData,
  });
}

export function deriveInitialDesignsFromProjects(projects: Project[]): DesignProject[] {
  return projects.slice(0, 4).map((p) => createDesignFromStudioProject(p));
}

export function syncDesignToStudioProject(design: DesignProject, project: Project): Project {
  const textEls = design.elements.filter((e) => e.type === 'text' && e.visible);
  const sortedBySize = [...textEls].sort((a, b) => (b.fontSize || 0) - (a.fontSize || 0));
  const headline = sortedBySize[0]?.text || project.design.headline;
  const subheadline = sortedBySize[1]?.text || project.design.subheadline;
  const sticker = design.elements.find((e) => e.type === 'sticker' && e.visible);
  const ctaLabel = sticker?.stickerText || project.design.ctaLabel;
  const accentCandidates = ['#22D3EE', '#A78BFA', '#F472B6', '#34D399'] as const;
  const rawAccent = (sticker?.fillColor || sortedBySize[0]?.color || '').toUpperCase();
  const matchedAccent =
    accentCandidates.find((c) => c === rawAccent) || project.design.accentColor;

  return {
    ...project,
    aspectRatio: inferAspectRatioOption(design.width, design.height),
    updatedAt: new Date().toISOString().slice(0, 10),
    design: {
      ...project.design,
      headline: headline.slice(0, 120),
      subheadline: subheadline.slice(0, 220),
      ctaLabel: ctaLabel.slice(0, 60),
      aspectRatio: inferAspectRatioOption(design.width, design.height),
      accentColor: matchedAccent,
    },
  };
}

export function duplicateDesignProject(design: DesignProject): DesignProject {
  const now = new Date().toISOString();
  return normalizeDesignProject({
    ...design,
    id: createDesignId('des'),
    title: `${design.title} (Copy)`,
    status: 'draft',
    isFavorite: false,
    elements: cloneDesignElements(design.elements),
    snapshots: [],
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    isSampleData: false,
  });
}

export function createSnapshotFromDesign(
  design: DesignProject,
  label?: string
): DesignSnapshot {
  return {
    id: createDesignId('snap'),
    label: label || `Snapshot · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    savedAt: new Date().toISOString(),
    width: design.width,
    height: design.height,
    background: { ...design.background },
    elements: design.elements.map((el) => ({
      ...el,
      filters: el.filters ? { ...el.filters } : undefined,
    })),
  };
}

// ---------------- Safe Deletions ----------------

export function removeDesignTemplateSafely(
  templates: DesignTemplate[],
  designs: DesignProject[],
  templateId: string
): { templates: DesignTemplate[]; designs: DesignProject[] } {
  const target = templates.find((t) => t.id === templateId);
  if (!target || target.isBuiltIn) {
    return { templates, designs };
  }
  return {
    templates: templates.filter((t) => t.id !== templateId),
    designs: designs.map((d) => (d.templateId === templateId ? { ...d, templateId: null } : d)),
  };
}

export function removeDesignCollectionSafely(
  collections: DesignCollection[],
  designs: DesignProject[],
  collectionId: string
): { collections: DesignCollection[]; designs: DesignProject[] } {
  return {
    collections: collections.filter((c) => c.id !== collectionId),
    designs: designs.map((d) =>
      d.collectionId === collectionId ? { ...d, collectionId: null } : d
    ),
  };
}

export function removeBrandKitSafely(
  brandKits: BrandKit[],
  designs: DesignProject[],
  brandKitId: string
): { brandKits: BrandKit[]; designs: DesignProject[] } {
  return {
    brandKits: brandKits.filter((b) => b.id !== brandKitId),
    designs: designs.map((d) =>
      d.brandKitId === brandKitId ? { ...d, brandKitId: null } : d
    ),
  };
}

// ---------------- Canvas Geometry: Alignment, Distribution, Snapping, Layer Ordering ----------------

export type AlignMode = 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom';

export function alignDesignElements(
  elements: DesignElement[],
  selectedIds: string[],
  mode: AlignMode,
  canvasWidth: number,
  canvasHeight: number
): DesignElement[] {
  const selected = elements.filter((e) => selectedIds.includes(e.id) && !e.locked);
  if (selected.length === 0) return elements;

  const useCanvasBounds = selected.length === 1;
  const minX = useCanvasBounds ? 0 : Math.min(...selected.map((e) => e.x));
  const maxX = useCanvasBounds
    ? canvasWidth
    : Math.max(...selected.map((e) => e.x + e.width));
  const minY = useCanvasBounds ? 0 : Math.min(...selected.map((e) => e.y));
  const maxY = useCanvasBounds
    ? canvasHeight
    : Math.max(...selected.map((e) => e.y + e.height));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  return elements.map((el) => {
    if (!selectedIds.includes(el.id) || el.locked) return el;
    switch (mode) {
      case 'left':
        return { ...el, x: Math.round(minX) };
      case 'center-h':
        return { ...el, x: Math.round(centerX - el.width / 2) };
      case 'right':
        return { ...el, x: Math.round(maxX - el.width) };
      case 'top':
        return { ...el, y: Math.round(minY) };
      case 'center-v':
        return { ...el, y: Math.round(centerY - el.height / 2) };
      case 'bottom':
        return { ...el, y: Math.round(maxY - el.height) };
      default:
        return el;
    }
  });
}

export function distributeDesignElements(
  elements: DesignElement[],
  selectedIds: string[],
  axis: 'horizontal' | 'vertical'
): DesignElement[] {
  const selected = elements.filter((e) => selectedIds.includes(e.id) && !e.locked);
  if (selected.length < 3) return elements;

  const sorted = [...selected].sort((a, b) => (axis === 'horizontal' ? a.x - b.x : a.y - b.y));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  const posMap = new Map<string, { x: number; y: number }>();
  if (axis === 'horizontal') {
    const totalWidths = sorted.reduce((acc, e) => acc + e.width, 0);
    const totalSpan = last.x + last.width - first.x;
    const gap = (totalSpan - totalWidths) / (sorted.length - 1);
    let cursor = first.x;
    for (const el of sorted) {
      posMap.set(el.id, { x: Math.round(cursor), y: el.y });
      cursor += el.width + gap;
    }
  } else {
    const totalHeights = sorted.reduce((acc, e) => acc + e.height, 0);
    const totalSpan = last.y + last.height - first.y;
    const gap = (totalSpan - totalHeights) / (sorted.length - 1);
    let cursor = first.y;
    for (const el of sorted) {
      posMap.set(el.id, { x: el.x, y: Math.round(cursor) });
      cursor += el.height + gap;
    }
  }

  return elements.map((el) => {
    const next = posMap.get(el.id);
    return next ? { ...el, ...next } : el;
  });
}

export interface SnapGuideLine {
  orientation: 'vertical' | 'horizontal';
  position: number;
}

export function computeSnapPosition(
  moving: { id: string; x: number; y: number; width: number; height: number },
  others: DesignElement[],
  canvasWidth: number,
  canvasHeight: number,
  threshold = 8
): { x: number; y: number; guides: SnapGuideLine[] } {
  const vTargets: number[] = [0, canvasWidth / 2, canvasWidth];
  const hTargets: number[] = [0, canvasHeight / 2, canvasHeight];

  for (const el of others) {
    if (el.id === moving.id || !el.visible) continue;
    vTargets.push(el.x, el.x + el.width / 2, el.x + el.width);
    hTargets.push(el.y, el.y + el.height / 2, el.y + el.height);
  }

  let bestX = moving.x;
  let bestDx = threshold + 1;
  let guideX: number | null = null;
  const xAnchors = [
    { offset: 0, val: moving.x },
    { offset: moving.width / 2, val: moving.x + moving.width / 2 },
    { offset: moving.width, val: moving.x + moving.width },
  ];
  for (const anchor of xAnchors) {
    for (const target of vTargets) {
      const dist = Math.abs(anchor.val - target);
      if (dist <= threshold && dist < bestDx) {
        bestDx = dist;
        bestX = Math.round(target - anchor.offset);
        guideX = target;
      }
    }
  }

  let bestY = moving.y;
  let bestDy = threshold + 1;
  let guideY: number | null = null;
  const yAnchors = [
    { offset: 0, val: moving.y },
    { offset: moving.height / 2, val: moving.y + moving.height / 2 },
    { offset: moving.height, val: moving.y + moving.height },
  ];
  for (const anchor of yAnchors) {
    for (const target of hTargets) {
      const dist = Math.abs(anchor.val - target);
      if (dist <= threshold && dist < bestDy) {
        bestDy = dist;
        bestY = Math.round(target - anchor.offset);
        guideY = target;
      }
    }
  }

  const guides: SnapGuideLine[] = [];
  if (guideX !== null) guides.push({ orientation: 'vertical', position: guideX });
  if (guideY !== null) guides.push({ orientation: 'horizontal', position: guideY });

  return { x: bestX, y: bestY, guides };
}

export function moveLayerOrder(
  elements: DesignElement[],
  elementId: string,
  direction: 'up' | 'down' | 'front' | 'back'
): DesignElement[] {
  const idx = elements.findIndex((e) => e.id === elementId);
  if (idx === -1) return elements;
  const next = [...elements];
  const [item] = next.splice(idx, 1);

  if (direction === 'front') {
    next.push(item);
  } else if (direction === 'back') {
    next.unshift(item);
  } else if (direction === 'up') {
    next.splice(Math.min(next.length, idx + 1), 0, item);
  } else if (direction === 'down') {
    next.splice(Math.max(0, idx - 1), 0, item);
  }
  return next;
}

export function groupSelectedElements(
  elements: DesignElement[],
  selectedIds: string[]
): { elements: DesignElement[]; groupId: string | null } {
  if (selectedIds.length < 2) return { elements, groupId: null };
  const groupId = createDesignId('grp');
  return {
    groupId,
    elements: elements.map((el) =>
      selectedIds.includes(el.id) ? { ...el, groupId } : el
    ),
  };
}

export function ungroupSelectedElements(
  elements: DesignElement[],
  selectedIds: string[]
): DesignElement[] {
  const groupIds = new Set(
    elements
      .filter((el) => selectedIds.includes(el.id) && el.groupId)
      .map((el) => el.groupId as string)
  );
  if (groupIds.size === 0) return elements;
  return elements.map((el) =>
    el.groupId && groupIds.has(el.groupId) ? { ...el, groupId: null } : el
  );
}

// ---------------- JSON Project Export & Validated Import ----------------

export function serializeDesignToJson(design: DesignProject): string {
  return JSON.stringify(
    {
      schemaVersion: 'creatorflow-design-v1',
      exportedAt: new Date().toISOString(),
      design: {
        ...design,
        // Keep JSON portable and clean
        snapshots: design.snapshots.slice(0, 10),
      },
    },
    null,
    2
  );
}

export function parseImportedDesignJson(rawJson: string): DesignProject {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file. Could not parse design data.');
  }
  const obj = parsed as { schemaVersion?: string; design?: Partial<DesignProject> } & Partial<DesignProject>;
  const candidate = obj?.design && typeof obj.design === 'object' ? obj.design : obj;
  if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.elements)) {
    throw new Error('JSON does not contain a valid CreatorFlow design elements array.');
  }
  const now = new Date().toISOString();
  return normalizeDesignProject({
    ...candidate,
    id: createDesignId('des'),
    title: `${String(candidate.title || 'Imported Design')} (Imported)`,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    isSampleData: false,
  });
}

// ---------------- Built-in Collections, Brand Kits, Palettes & 12 Editable Templates ----------------

export const INITIAL_DESIGN_COLLECTIONS: DesignCollection[] = [
  {
    id: 'dcol-thumbnails',
    name: 'YouTube Thumbnails',
    description: 'High-contrast 16:9 covers built for click clarity.',
    color: 'cyan',
    createdAt: '2026-10-10',
    updatedAt: '2026-10-10',
  },
  {
    id: 'dcol-social',
    name: 'Social & Carousels',
    description: 'Instagram, LinkedIn, and X editorial posts.',
    color: 'violet',
    createdAt: '2026-10-10',
    updatedAt: '2026-10-10',
  },
  {
    id: 'dcol-vertical',
    name: 'Stories, Reels & TikTok',
    description: '9:16 vertical covers and story sequences.',
    color: 'emerald',
    createdAt: '2026-10-10',
    updatedAt: '2026-10-10',
  },
];

export const INITIAL_BRAND_KITS: BrandKit[] = [
  {
    id: 'bkit-studio-default',
    name: 'CreatorFlow Midnight Studio',
    description: 'Deep slate surfaces with electric cyan and violet accents.',
    colors: [
      { id: 'c1', name: 'Midnight Canvas', hex: '#090E1B' },
      { id: 'c2', name: 'Studio Slate', hex: '#1E293B' },
      { id: 'c3', name: 'Signal Cyan', hex: '#22D3EE' },
      { id: 'c4', name: 'Electric Violet', hex: '#7C3AED' },
      { id: 'c5', name: 'Crisp White', hex: '#F8FAFC' },
    ],
    primaryFont: 'Outfit',
    secondaryFont: 'Plus Jakarta Sans',
    monoFont: 'JetBrains Mono',
    typographyStyles: [
      {
        id: 'ts-1',
        label: 'Display Headline',
        role: 'heading',
        fontFamily: 'Outfit',
        fontSize: 72,
        fontWeight: 800,
        color: '#F8FAFC',
      },
      {
        id: 'ts-2',
        label: 'Editorial Subhead',
        role: 'subheading',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 32,
        fontWeight: 600,
        color: '#CBD5E1',
      },
      {
        id: 'ts-3',
        label: 'CTA Label',
        role: 'cta',
        fontFamily: 'JetBrains Mono',
        fontSize: 22,
        fontWeight: 700,
        color: '#22D3EE',
      },
    ],
    logoLabel: 'CREATORFLOW',
    designPreferences: 'High-contrast typography, generous safe margins, clean visual hierarchy.',
    reusableElements: [],
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'bkit-arabic-editorial',
    name: 'Arabic Editorial Studio (عربي)',
    description: 'Clean RTL brand kit with Cairo & Tajawal typography and warm gold accents.',
    colors: [
      { id: 'ac1', name: 'Deep Ink', hex: '#0B132B' },
      { id: 'ac2', name: 'Royal Navy', hex: '#1C2541' },
      { id: 'ac3', name: 'Warm Gold', hex: '#F59E0B' },
      { id: 'ac4', name: 'Emerald Accent', hex: '#10B981' },
      { id: 'ac5', name: 'Ivory White', hex: '#F8FAFC' },
    ],
    primaryFont: 'Cairo',
    secondaryFont: 'Tajawal',
    monoFont: 'JetBrains Mono',
    typographyStyles: [
      {
        id: 'ats-1',
        label: 'عنوان رئيسي',
        role: 'heading',
        fontFamily: 'Cairo',
        fontSize: 70,
        fontWeight: 800,
        color: '#FFFFFF',
      },
      {
        id: 'ats-2',
        label: 'نص فرعي',
        role: 'subheading',
        fontFamily: 'Tajawal',
        fontSize: 32,
        fontWeight: 500,
        color: '#E2E8F0',
      },
    ],
    logoLabel: 'استوديو المحتوى',
    designPreferences: 'RTL alignment, clean Cairo headlines, crisp contrast.',
    reusableElements: [],
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
];

export const INITIAL_COLOR_PALETTES: CustomColorPalette[] = [
  {
    id: 'pal-studio',
    name: 'Midnight Cyan',
    colors: ['#060913', '#0F172A', '#1E1B4B', '#7C3AED', '#22D3EE', '#F8FAFC'],
    createdAt: '2026-10-01',
  },
  {
    id: 'pal-editorial',
    name: 'Editorial Paper',
    colors: ['#F8FAFC', '#E2E8F0', '#334155', '#0F172A', '#DC2626', '#D97706'],
    createdAt: '2026-10-01',
  },
  {
    id: 'pal-emerald',
    name: 'Emerald Studio',
    colors: ['#022C22', '#064E3B', '#0F766E', '#10B981', '#A7F3D0', '#F8FAFC'],
    createdAt: '2026-10-01',
  },
  {
    id: 'pal-sunset',
    name: 'Amber Contrast',
    colors: ['#18181B', '#27272A', '#F97316', '#F59E0B', '#FDE68A', '#FAFAFA'],
    createdAt: '2026-10-01',
  },
];

export const INITIAL_DESIGN_TEMPLATES: DesignTemplate[] = [
  {
    id: 'dtpl-yt-thumb-bold',
    name: 'YouTube High-Impact Thumbnail',
    description: '1280×720 bold split-layout thumbnail with condensed headline, badge, and spotlight frame.',
    category: 'YouTube Thumbnail',
    presetId: 'yt-thumbnail',
    platform: 'YouTube',
    language: 'English',
    width: 1280,
    height: 720,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#090E1B',
      gradientVia: '#1E1B4B',
      gradientTo: '#0E7490',
      gradientAngle: 120,
    },
    elements: [
      {
        name: 'Right Spotlight Circle',
        type: 'shape',
        shapeKind: 'circle',
        x: 760,
        y: 90,
        width: 440,
        height: 440,
        rotation: 0,
        opacity: 0.28,
        visible: true,
        locked: false,
        fillColor: '#22D3EE',
        strokeColor: '#22D3EE',
        strokeWidth: 4,
      },
      {
        name: 'Top Badge',
        type: 'sticker',
        x: 72,
        y: 72,
        width: 270,
        height: 56,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'NEW BREAKDOWN',
        fillColor: '#F59E0B',
        color: '#090E1B',
        fontFamily: 'JetBrains Mono',
        fontSize: 22,
        fontWeight: 700,
        cornerRadius: 10,
      },
      {
        name: 'Main Headline',
        type: 'text',
        x: 72,
        y: 168,
        width: 720,
        height: 310,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'STOP EDITING\nTHE HARD WAY',
        fontFamily: 'Oswald',
        fontSize: 112,
        fontWeight: 700,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#FFFFFF',
        letterSpacing: 1,
        lineHeight: 1.05,
        textShadowEnabled: true,
        textShadowColor: 'rgba(0,0,0,0.65)',
        textShadowBlur: 20,
        textShadowOffsetX: 0,
        textShadowOffsetY: 8,
      },
      {
        name: 'Sub-caption',
        type: 'text',
        x: 72,
        y: 520,
        width: 660,
        height: 80,
        rotation: 0,
        opacity: 0.95,
        visible: true,
        locked: false,
        text: '3 workflow systems that cut production time in half',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 32,
        fontWeight: 600,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#CBD5E1',
        lineHeight: 1.3,
      },
      {
        name: 'Play Icon Accent',
        type: 'icon',
        iconId: 'play',
        x: 920,
        y: 250,
        width: 120,
        height: 120,
        rotation: 0,
        opacity: 0.95,
        visible: true,
        locked: false,
        fillColor: '#F8FAFC',
      },
    ],
    tags: ['youtube', 'thumbnail', 'bold'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-ig-square-edu',
    name: 'Instagram Educational Carousel Cover',
    description: '1080×1080 crisp editorial post with numbered kicker and structured takeaway.',
    category: 'Educational Post',
    presetId: 'ig-square',
    platform: 'Instagram',
    language: 'English',
    width: 1080,
    height: 1080,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'solid',
      color: '#0B1120',
    },
    elements: [
      {
        name: 'Studio Frame',
        type: 'frame',
        frameStyle: 'accent-border',
        x: 56,
        y: 56,
        width: 968,
        height: 968,
        rotation: 0,
        opacity: 0.5,
        visible: true,
        locked: false,
        accentColor: '#7C3AED',
        strokeWidth: 3,
      },
      {
        name: 'Series Kicker',
        type: 'text',
        x: 112,
        y: 128,
        width: 856,
        height: 50,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'CREATOR PLAYBOOK · 01 / 07',
        fontFamily: 'JetBrains Mono',
        fontSize: 26,
        fontWeight: 600,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#22D3EE',
        letterSpacing: 3,
        lineHeight: 1.2,
      },
      {
        name: 'Cover Headline',
        type: 'text',
        x: 112,
        y: 240,
        width: 856,
        height: 360,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'How to Build a Weekly Content Engine Without Burnout',
        fontFamily: 'Fraunces',
        fontSize: 74,
        fontWeight: 700,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#F8FAFC',
        lineHeight: 1.16,
      },
      {
        name: 'Divider Line',
        type: 'shape',
        shapeKind: 'line',
        x: 112,
        y: 660,
        width: 240,
        height: 8,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fillColor: '#7C3AED',
        strokeColor: '#7C3AED',
        strokeWidth: 6,
      },
      {
        name: 'Footer Prompt',
        type: 'text',
        x: 112,
        y: 720,
        width: 856,
        height: 120,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        text: 'A step-by-step system for planning, scripting, and publishing consistently.',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 34,
        fontWeight: 400,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#CBD5E1',
        lineHeight: 1.45,
      },
      {
        name: 'Swipe CTA',
        type: 'sticker',
        x: 112,
        y: 880,
        width: 280,
        height: 66,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'SWIPE TO LEARN →',
        fillColor: '#22D3EE',
        color: '#060913',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 22,
        fontWeight: 700,
        cornerRadius: 14,
      },
    ],
    tags: ['instagram', 'carousel', 'educational'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-ig-story-launch',
    name: 'Instagram Story Vertical Teaser',
    description: '1080×1920 vertical story with clean top/bottom safe zones and bold launch card.',
    category: 'Instagram Story',
    presetId: 'ig-story',
    platform: 'Instagram',
    language: 'English',
    width: 1080,
    height: 1920,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#1E1B4B',
      gradientVia: '#0F172A',
      gradientTo: '#064E3B',
      gradientAngle: 165,
    },
    elements: [
      {
        name: 'Center Card',
        type: 'shape',
        shapeKind: 'rounded-rect',
        x: 84,
        y: 420,
        width: 912,
        height: 980,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        fillColor: '#0C1222',
        strokeColor: '#334155',
        strokeWidth: 3,
        cornerRadius: 42,
      },
      {
        name: 'Live Kicker',
        type: 'text',
        x: 144,
        y: 500,
        width: 792,
        height: 54,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'DROPPING TODAY · 18:00 UTC',
        fontFamily: 'JetBrains Mono',
        fontSize: 28,
        fontWeight: 600,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#34D399',
        letterSpacing: 3,
        lineHeight: 1.2,
      },
      {
        name: 'Story Headline',
        type: 'text',
        x: 144,
        y: 620,
        width: 792,
        height: 360,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Behind the Scenes of Our New Studio Setup',
        fontFamily: 'Outfit',
        fontSize: 82,
        fontWeight: 800,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.12,
      },
      {
        name: 'Story Body',
        type: 'text',
        x: 164,
        y: 1020,
        width: 752,
        height: 150,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        text: 'Full lighting diagram, mic chain, and editing presets revealed.',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 36,
        fontWeight: 400,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#CBD5E1',
        lineHeight: 1.4,
      },
      {
        name: 'Link Sticker',
        type: 'sticker',
        x: 270,
        y: 1230,
        width: 540,
        height: 88,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'TAP LINK TO WATCH',
        fillColor: '#34D399',
        color: '#022C22',
        fontFamily: 'Outfit',
        fontSize: 32,
        fontWeight: 800,
        cornerRadius: 20,
      },
    ],
    tags: ['story', 'instagram', 'vertical'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-reel-cover',
    name: 'Instagram Reel & Shorts Cover',
    description: '1080×1920 vertical cover with 1:1 center-crop safe title box for profile grid alignment.',
    category: 'Reel Cover',
    presetId: 'ig-reel-cover',
    platform: 'Instagram',
    language: 'English',
    width: 1080,
    height: 1920,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#0F172A',
      gradientVia: '#3B0764',
      gradientTo: '#0C4A6E',
      gradientAngle: 150,
    },
    elements: [
      {
        name: 'Center Grid Safe Frame',
        type: 'frame',
        frameStyle: 'corner-brackets',
        x: 90,
        y: 420,
        width: 900,
        height: 1080,
        rotation: 0,
        opacity: 0.7,
        visible: true,
        locked: false,
        accentColor: '#22D3EE',
        strokeWidth: 5,
      },
      {
        name: 'Reel Kicker',
        type: 'sticker',
        x: 320,
        y: 620,
        width: 440,
        height: 68,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: '60-SECOND GUIDE',
        fillColor: '#7C3AED',
        color: '#FFFFFF',
        fontFamily: 'JetBrains Mono',
        fontSize: 26,
        fontWeight: 700,
        cornerRadius: 12,
      },
      {
        name: 'Reel Title',
        type: 'text',
        x: 130,
        y: 740,
        width: 820,
        height: 440,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: '3 CAMERA ANGLES\nTHAT ELEVATE\nANY REEL',
        fontFamily: 'Oswald',
        fontSize: 106,
        fontWeight: 700,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.08,
      },
      {
        name: 'Camera Icon',
        type: 'icon',
        iconId: 'camera',
        x: 484,
        y: 1230,
        width: 112,
        height: 112,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        fillColor: '#22D3EE',
      },
    ],
    tags: ['reel', 'shorts', 'cover'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-tiktok-cover',
    name: 'TikTok Bold Kinetic Cover',
    description: '1080×1920 punchy cover designed for fast scroll-stopping legibility on mobile feeds.',
    category: 'TikTok Cover',
    presetId: 'tiktok-cover',
    platform: 'TikTok',
    language: 'English',
    width: 1080,
    height: 1920,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'solid',
      color: '#09090B',
    },
    elements: [
      {
        name: 'Accent Diagonal Block',
        type: 'shape',
        shapeKind: 'rounded-rect',
        x: 100,
        y: 660,
        width: 880,
        height: 480,
        rotation: -3,
        opacity: 1,
        visible: true,
        locked: false,
        fillColor: '#18181B',
        strokeColor: '#F43F5E',
        strokeWidth: 6,
        cornerRadius: 32,
      },
      {
        name: 'Bolt Icon',
        type: 'icon',
        iconId: 'bolt',
        x: 480,
        y: 510,
        width: 120,
        height: 120,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fillColor: '#F43F5E',
      },
      {
        name: 'TikTok Hook Headline',
        type: 'text',
        x: 140,
        y: 740,
        width: 800,
        height: 320,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'THE HOOK FORMULA\nI USE EVERY DAY',
        fontFamily: 'Outfit',
        fontSize: 84,
        fontWeight: 800,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.12,
      },
      {
        name: 'Part Label',
        type: 'sticker',
        x: 340,
        y: 1220,
        width: 400,
        height: 76,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'SAVE FOR LATER',
        fillColor: '#F43F5E',
        color: '#FFFFFF',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 28,
        fontWeight: 800,
        cornerRadius: 18,
      },
    ],
    tags: ['tiktok', 'vertical', 'hook'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-quote-editorial',
    name: 'Minimalist Editorial Quote Card',
    description: '1080×1350 warm light paper quote card with Fraunces serif typography.',
    category: 'Quote Design',
    presetId: 'ig-portrait',
    platform: 'Instagram',
    language: 'English',
    width: 1080,
    height: 1350,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'solid',
      color: '#F8FAFC',
    },
    elements: [
      {
        name: 'Inner Margin Border',
        type: 'shape',
        shapeKind: 'rect',
        x: 64,
        y: 64,
        width: 952,
        height: 1222,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fillColor: 'transparent',
        strokeColor: '#CBD5E1',
        strokeWidth: 2,
      },
      {
        name: 'Quote Mark',
        type: 'text',
        x: 120,
        y: 160,
        width: 160,
        height: 140,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: '“',
        fontFamily: 'Fraunces',
        fontSize: 160,
        fontWeight: 700,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#7C3AED',
        lineHeight: 0.9,
      },
      {
        name: 'Quote Text',
        type: 'text',
        x: 120,
        y: 340,
        width: 840,
        height: 540,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Consistency beats intensity when your creative workflow removes friction from every step.',
        fontFamily: 'Fraunces',
        fontSize: 66,
        fontWeight: 600,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#0F172A',
        lineHeight: 1.25,
      },
      {
        name: 'Rule Line',
        type: 'shape',
        shapeKind: 'line',
        x: 120,
        y: 960,
        width: 140,
        height: 6,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        fillColor: '#0F172A',
        strokeColor: '#0F172A',
        strokeWidth: 4,
      },
      {
        name: 'Author Handle',
        type: 'text',
        x: 120,
        y: 1004,
        width: 840,
        height: 80,
        rotation: 0,
        opacity: 0.85,
        visible: true,
        locked: false,
        text: 'YOUR NAME · @CREATORHANDLE',
        fontFamily: 'JetBrains Mono',
        fontSize: 24,
        fontWeight: 600,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#475569',
        letterSpacing: 2,
        lineHeight: 1.3,
      },
    ],
    tags: ['quote', 'editorial', 'light'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-product-launch',
    name: 'Product Announcement Card',
    description: '1200×1200 LinkedIn/Social announcement layout with structured release highlight.',
    category: 'Product Announcement',
    presetId: 'linkedin-post',
    platform: 'LinkedIn',
    language: 'English',
    width: 1200,
    height: 1200,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#060913',
      gradientVia: '#0F172A',
      gradientTo: '#1E1B4B',
      gradientAngle: 135,
    },
    elements: [
      {
        name: 'Browser Mock Frame',
        type: 'frame',
        frameStyle: 'browser-window',
        x: 120,
        y: 520,
        width: 960,
        height: 540,
        rotation: 0,
        opacity: 0.95,
        visible: true,
        locked: false,
        accentColor: '#22D3EE',
        strokeWidth: 3,
      },
      {
        name: 'Release Kicker',
        type: 'text',
        x: 120,
        y: 110,
        width: 960,
        height: 44,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'PRODUCT UPDATE · NOW AVAILABLE',
        fontFamily: 'JetBrains Mono',
        fontSize: 24,
        fontWeight: 600,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#22D3EE',
        letterSpacing: 3,
        lineHeight: 1.2,
      },
      {
        name: 'Launch Headline',
        type: 'text',
        x: 120,
        y: 184,
        width: 960,
        height: 190,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Introducing Visual Design Workflows Built for Creators',
        fontFamily: 'Outfit',
        fontSize: 64,
        fontWeight: 700,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.15,
      },
      {
        name: 'Inside Frame Caption',
        type: 'text',
        x: 180,
        y: 720,
        width: 840,
        height: 160,
        rotation: 0,
        opacity: 0.85,
        visible: true,
        locked: false,
        text: 'Drop your product screenshot here or import directly from Media Library.',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 32,
        fontWeight: 500,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#94A3B8',
        lineHeight: 1.4,
      },
    ],
    tags: ['product', 'launch', 'linkedin'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-promo-offer',
    name: 'Promotional Campaign Banner',
    description: '1200×630 crisp promotional graphic with clear value headline and action button.',
    category: 'Promotional Graphic',
    presetId: 'fb-post',
    platform: 'X / Twitter',
    language: 'English',
    width: 1200,
    height: 630,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#022C22',
      gradientVia: '#064E3B',
      gradientTo: '#0F172A',
      gradientAngle: 125,
    },
    elements: [
      {
        name: 'Megaphone Icon',
        type: 'icon',
        iconId: 'megaphone',
        x: 920,
        y: 190,
        width: 180,
        height: 180,
        rotation: -12,
        opacity: 0.22,
        visible: true,
        locked: false,
        fillColor: '#34D399',
      },
      {
        name: 'Promo Label',
        type: 'text',
        x: 80,
        y: 80,
        width: 780,
        height: 44,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'LIMITED COHORT · CREATOR WORKSHOP',
        fontFamily: 'JetBrains Mono',
        fontSize: 22,
        fontWeight: 600,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#6EE7B7',
        letterSpacing: 2,
        lineHeight: 1.2,
      },
      {
        name: 'Promo Title',
        type: 'text',
        x: 80,
        y: 154,
        width: 820,
        height: 220,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Master Multi-Platform Content Systems',
        fontFamily: 'Outfit',
        fontSize: 68,
        fontWeight: 800,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.12,
      },
      {
        name: 'Promo CTA',
        type: 'sticker',
        x: 80,
        y: 448,
        width: 340,
        height: 74,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'RESERVE YOUR SEAT →',
        fillColor: '#10B981',
        color: '#022C22',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 24,
        fontWeight: 800,
        cornerRadius: 14,
      },
    ],
    tags: ['promo', 'campaign', 'banner'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-yt-banner',
    name: 'YouTube Channel Banner (Safe-Zone)',
    description: '2560×1440 channel banner with centered desktop & mobile safe-area headline.',
    category: 'Channel Banner',
    presetId: 'yt-banner',
    platform: 'YouTube',
    language: 'English',
    width: 2560,
    height: 1440,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#060913',
      gradientVia: '#1E1B4B',
      gradientTo: '#082F49',
      gradientAngle: 135,
    },
    elements: [
      {
        name: 'Safe Zone Band',
        type: 'shape',
        shapeKind: 'rounded-rect',
        x: 507,
        y: 508,
        width: 1546,
        height: 423,
        rotation: 0,
        opacity: 0.72,
        visible: true,
        locked: false,
        fillColor: '#0C1222',
        strokeColor: '#22D3EE',
        strokeWidth: 4,
        cornerRadius: 28,
      },
      {
        name: 'Channel Name',
        type: 'text',
        x: 580,
        y: 590,
        width: 1400,
        height: 140,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'YOUR CHANNEL STUDIO',
        fontFamily: 'Outfit',
        fontSize: 108,
        fontWeight: 800,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#FFFFFF',
        letterSpacing: 4,
        lineHeight: 1.1,
      },
      {
        name: 'Upload Cadence',
        type: 'text',
        x: 580,
        y: 754,
        width: 1400,
        height: 80,
        rotation: 0,
        opacity: 0.95,
        visible: true,
        locked: false,
        text: 'NEW DEEP DIVES EVERY TUESDAY & FRIDAY',
        fontFamily: 'JetBrains Mono',
        fontSize: 38,
        fontWeight: 600,
        textAlign: 'center',
        textDirection: 'ltr',
        color: '#22D3EE',
        letterSpacing: 4,
        lineHeight: 1.2,
      },
    ],
    tags: ['youtube', 'channel-banner', 'branding'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-event-announcement',
    name: 'Live Event & Webinar Card',
    description: '1600×900 widescreen announcement for livestreams, workshops, or podcasts.',
    category: 'Event Announcement',
    presetId: 'x-post',
    platform: 'X / Twitter',
    language: 'English',
    width: 1600,
    height: 900,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#111827',
      gradientVia: '#1E1B4B',
      gradientTo: '#312E81',
      gradientAngle: 140,
    },
    elements: [
      {
        name: 'Event Date Badge',
        type: 'sticker',
        x: 100,
        y: 100,
        width: 390,
        height: 68,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'LIVE STREAM · THU 19:00',
        fillColor: '#A78BFA',
        color: '#0B1120',
        fontFamily: 'JetBrains Mono',
        fontSize: 24,
        fontWeight: 700,
        cornerRadius: 12,
      },
      {
        name: 'Event Title',
        type: 'text',
        x: 100,
        y: 220,
        width: 1120,
        height: 290,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Creator Production Q&A:\nFrom Raw Idea to Published',
        fontFamily: 'Fraunces',
        fontSize: 82,
        fontWeight: 700,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#FFFFFF',
        lineHeight: 1.15,
      },
      {
        name: 'Speaker Line',
        type: 'text',
        x: 100,
        y: 600,
        width: 1000,
        height: 120,
        rotation: 0,
        opacity: 0.9,
        visible: true,
        locked: false,
        text: 'Hosted live with interactive script breakdowns and visual layout critiques.',
        fontFamily: 'Plus Jakarta Sans',
        fontSize: 34,
        fontWeight: 400,
        textAlign: 'left',
        textDirection: 'ltr',
        color: '#CBD5E1',
        lineHeight: 1.45,
      },
      {
        name: 'Mic Accent',
        type: 'icon',
        iconId: 'mic',
        x: 1310,
        y: 340,
        width: 170,
        height: 170,
        rotation: 0,
        opacity: 0.25,
        visible: true,
        locked: false,
        fillColor: '#A78BFA',
      },
    ],
    tags: ['event', 'live', 'webinar'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-arabic-yt-thumb',
    name: 'صورة مصغرة يوتيوب احترافية (عربي RTL)',
    description: 'تصميم 1280×720 باللغة العربية بخط Cairo مع محاذاة يمين وتباين عالي.',
    category: 'YouTube Thumbnail',
    presetId: 'yt-thumbnail',
    platform: 'YouTube',
    language: 'Arabic',
    width: 1280,
    height: 720,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#0B132B',
      gradientVia: '#1C2541',
      gradientTo: '#0F172A',
      gradientAngle: 225,
    },
    elements: [
      {
        name: 'إطار الزوايا الذهبي',
        type: 'frame',
        frameStyle: 'corner-brackets',
        x: 48,
        y: 44,
        width: 1184,
        height: 632,
        rotation: 0,
        opacity: 0.8,
        visible: true,
        locked: false,
        accentColor: '#F59E0B',
        strokeWidth: 5,
      },
      {
        name: 'وسم الحلقة',
        type: 'sticker',
        x: 840,
        y: 86,
        width: 340,
        height: 64,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'دليل صناعة المحتوى',
        fillColor: '#F59E0B',
        color: '#0B132B',
        fontFamily: 'Cairo',
        fontSize: 28,
        fontWeight: 800,
        cornerRadius: 14,
      },
      {
        name: 'العنوان الرئيسي',
        type: 'text',
        x: 340,
        y: 200,
        width: 840,
        height: 270,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'كيف تبني نظام محتوى\nاحترافي بخطوات عملية',
        fontFamily: 'Cairo',
        fontSize: 82,
        fontWeight: 800,
        textAlign: 'right',
        textDirection: 'rtl',
        color: '#FFFFFF',
        letterSpacing: 0,
        lineHeight: 1.25,
        textShadowEnabled: true,
        textShadowColor: 'rgba(0,0,0,0.6)',
        textShadowBlur: 18,
        textShadowOffsetX: 0,
        textShadowOffsetY: 6,
      },
      {
        name: 'الوصف الفرعي',
        type: 'text',
        x: 420,
        y: 515,
        width: 760,
        height: 90,
        rotation: 0,
        opacity: 0.95,
        visible: true,
        locked: false,
        text: 'من الفكرة والسكريبت حتى التصميم والنشر المنتظم',
        fontFamily: 'Tajawal',
        fontSize: 36,
        fontWeight: 500,
        textAlign: 'right',
        textDirection: 'rtl',
        color: '#CBD5E1',
        letterSpacing: 0,
        lineHeight: 1.4,
      },
    ],
    tags: ['arabic', 'rtl', 'youtube', 'thumbnail'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
  {
    id: 'dtpl-arabic-ig-post',
    name: 'منشور إنستغرام تعليمي (عربي RTL)',
    description: 'تصميم مربع 1080×1080 باللغة العربية بخط Cairo و Tajawal لعرض النصائح والاقتباسات.',
    category: 'Social Media Post',
    presetId: 'ig-square',
    platform: 'Instagram',
    language: 'Arabic',
    width: 1080,
    height: 1080,
    background: {
      ...DEFAULT_DESIGN_BACKGROUND,
      kind: 'gradient',
      gradientFrom: '#064E3B',
      gradientVia: '#0F172A',
      gradientTo: '#090E1B',
      gradientAngle: 200,
    },
    elements: [
      {
        name: 'بطاقة داخلية',
        type: 'shape',
        shapeKind: 'rounded-rect',
        x: 72,
        y: 72,
        width: 936,
        height: 936,
        rotation: 0,
        opacity: 0.65,
        visible: true,
        locked: false,
        fillColor: '#0C1222',
        strokeColor: '#10B981',
        strokeWidth: 3,
        cornerRadius: 36,
      },
      {
        name: 'عنوان فرعي علوي',
        type: 'text',
        x: 140,
        y: 150,
        width: 800,
        height: 56,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'نصيحة اليوم لصناع المحتوى',
        fontFamily: 'Tajawal',
        fontSize: 32,
        fontWeight: 700,
        textAlign: 'right',
        textDirection: 'rtl',
        color: '#34D399',
        lineHeight: 1.3,
      },
      {
        name: 'الفكرة الرئيسية',
        type: 'text',
        x: 140,
        y: 280,
        width: 800,
        height: 410,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'الوضوح البصري في أول ثانيتين يضاعف تفاعل الجمهور مع منشورك',
        fontFamily: 'Cairo',
        fontSize: 68,
        fontWeight: 800,
        textAlign: 'right',
        textDirection: 'rtl',
        color: '#FFFFFF',
        lineHeight: 1.32,
      },
      {
        name: 'دعوة للتفاعل',
        type: 'sticker',
        x: 560,
        y: 820,
        width: 380,
        height: 76,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        stickerText: 'احفظ المنشور للرجوع إليه',
        fillColor: '#10B981',
        color: '#022C22',
        fontFamily: 'Cairo',
        fontSize: 28,
        fontWeight: 800,
        cornerRadius: 16,
      },
    ],
    tags: ['arabic', 'rtl', 'instagram', 'educational'],
    isBuiltIn: true,
    createdAt: '2026-10-01',
    updatedAt: '2026-10-01',
  },
];
