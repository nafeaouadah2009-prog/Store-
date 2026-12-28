import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Eye,
  EyeOff,
  FolderPlus,
  Frame,
  Group,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Lock,
  Palette,
  Plus,
  Shapes,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  BrandKit,
  DesignElement,
  DesignFrameStyle,
  DesignIconId,
  DesignProject,
  DesignShapeKind,
  DesignTemplate,
  MediaAsset,
} from '../../types/creatorflow';
import {
  createDesignId,
  DEFAULT_IMAGE_FILTERS,
  DESIGN_ICON_PATHS,
} from '../../utils/designStudioUtils';
import { isSafeImageUrl } from '../../utils/designCanvasRenderer';
import { DesignMiniPreview } from './DesignMiniPreview';

export type LeftRailTab = 'elements' | 'layers' | 'templates' | 'brand';

interface DesignLeftSidebarProps {
  activeTab: LeftRailTab;
  onChangeTab: (tab: LeftRailTab) => void;
  design: DesignProject;
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onAddElement: (el: DesignElement) => void;
  onUpdateElement: (id: string, patch: Partial<DesignElement>, recordHistory?: boolean) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down' | 'front' | 'back') => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  templates: DesignTemplate[];
  onRequestApplyTemplate: (template: DesignTemplate) => void;
  onSaveAsCustomTemplate: (name: string, description: string) => void;
  brandKits: BrandKit[];
  onApplyBrandKit: (kit: BrandKit) => void;
  onOpenBrandKitManager: () => void;
  mediaAssets: MediaAsset[];
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const SHAPE_LIBRARY: Array<{ kind: DesignShapeKind; label: string }> = [
  { kind: 'rect', label: 'Rectangle' },
  { kind: 'rounded-rect', label: 'Rounded Box' },
  { kind: 'circle', label: 'Circle' },
  { kind: 'ellipse', label: 'Ellipse' },
  { kind: 'line', label: 'Line' },
  { kind: 'arrow', label: 'Arrow' },
  { kind: 'polygon', label: 'Hexagon' },
  { kind: 'star', label: 'Star' },
];

const FRAME_LIBRARY: Array<{ style: DesignFrameStyle; label: string }> = [
  { style: 'accent-border', label: 'Accent Frame' },
  { style: 'corner-brackets', label: 'Corner Brackets' },
  { style: 'browser-window', label: 'Browser Card' },
  { style: 'phone-bezel', label: 'Phone Bezel' },
  { style: 'polaroid', label: 'Polaroid Frame' },
];

const STICKER_PRESETS = [
  { label: 'NEW EPISODE', bg: '#22D3EE', color: '#060913' },
  { label: 'WATCH NOW', bg: '#7C3AED', color: '#FFFFFF' },
  { label: 'PRO TIP', bg: '#10B981', color: '#022C22' },
  { label: 'جديد الآن', bg: '#F59E0B', color: '#090E1B' },
];

export const DesignLeftSidebar: React.FC<DesignLeftSidebarProps> = ({
  activeTab,
  onChangeTab,
  design,
  selectedIds,
  onSelectIds,
  onAddElement,
  onUpdateElement,
  onMoveLayer,
  onDuplicateElement,
  onDeleteElement,
  onGroupSelected,
  onUngroupSelected,
  templates,
  onRequestApplyTemplate,
  onSaveAsCustomTemplate,
  brandKits,
  onApplyBrandKit,
  onOpenBrandKitManager,
  mediaAssets,
  onNotify,
}) => {
  const imageUploadRef = useRef<HTMLInputElement>(null);
  const [renamingLayerId, setRenamingLayerId] = useState<string | null>(null);
  const [renamingText, setRenamingText] = useState('');
  const [tplSaveName, setTplSaveName] = useState('');
  const [tplSaveDesc, setTplSaveDesc] = useState('');
  const [showSaveTplForm, setShowSaveTplForm] = useState(false);

  const cx = Math.round(design.width / 2);
  const cy = Math.round(design.height / 2);

  const addTextPreset = (variant: 'heading' | 'subheading' | 'body' | 'arabic' | 'cta') => {
    const baseSize = Math.min(design.width, design.height);
    if (variant === 'arabic') {
      onAddElement({
        id: createDesignId('el'),
        name: 'Arabic Headline',
        type: 'text',
        x: Math.round(design.width * 0.1),
        y: Math.round(design.height * 0.32),
        width: Math.round(design.width * 0.8),
        height: Math.round(baseSize * 0.22),
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'عنوان عربي احترافي للتصميم',
        fontFamily: 'Cairo',
        fontSize: Math.max(46, Math.round(baseSize * 0.08)),
        fontWeight: 800,
        textAlign: 'right',
        textDirection: 'rtl',
        color: '#FFFFFF',
        lineHeight: 1.2,
      });
      return;
    }

    const specs = {
      heading: {
        name: 'Heading Text',
        text: 'Bold Studio Headline',
        fontFamily: 'Outfit' as const,
        fontSize: Math.max(48, Math.round(baseSize * 0.085)),
        fontWeight: 800,
        color: '#FFFFFF',
      },
      subheading: {
        name: 'Subheading Text',
        text: 'Clear supporting message with strong hierarchy.',
        fontFamily: 'Plus Jakarta Sans' as const,
        fontSize: Math.max(28, Math.round(baseSize * 0.042)),
        fontWeight: 600,
        color: '#CBD5E1',
      },
      body: {
        name: 'Body Copy',
        text: 'Add key talking points, dates, or educational takeaways here.',
        fontFamily: 'Plus Jakarta Sans' as const,
        fontSize: Math.max(22, Math.round(baseSize * 0.032)),
        fontWeight: 400,
        color: '#E2E8F0',
      },
      cta: {
        name: 'Call To Action',
        text: 'SUBSCRIBE · LINK IN BIO',
        fontFamily: 'JetBrains Mono' as const,
        fontSize: Math.max(22, Math.round(baseSize * 0.03)),
        fontWeight: 700,
        color: '#060913',
        bg: '#22D3EE',
      },
    }[variant];

    onAddElement({
      id: createDesignId('el'),
      name: specs.name,
      type: 'text',
      x: Math.round(design.width * 0.12),
      y: Math.round(design.height * 0.35),
      width: Math.round(design.width * 0.76),
      height: Math.max(72, Math.round(specs.fontSize * 2.2)),
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      text: specs.text,
      fontFamily: specs.fontFamily,
      fontSize: specs.fontSize,
      fontWeight: specs.fontWeight as DesignElement['fontWeight'],
      textAlign: variant === 'cta' ? 'center' : 'left',
      textDirection: 'auto',
      color: specs.color,
      lineHeight: 1.2,
      ...(variant === 'cta'
        ? {
            textBackgroundColor: '#22D3EE',
            textBackgroundPadding: 18,
            textBackgroundRadius: 14,
          }
        : {}),
    });
  };

  const addShape = (shapeKind: DesignShapeKind) => {
    const w = shapeKind === 'line' || shapeKind === 'arrow' ? Math.round(design.width * 0.32) : Math.round(Math.min(design.width, design.height) * 0.28);
    const h = shapeKind === 'line' ? 10 : shapeKind === 'arrow' ? 42 : shapeKind === 'ellipse' ? Math.round(w * 0.65) : w;
    onAddElement({
      id: createDesignId('el'),
      name: SHAPE_LIBRARY.find((s) => s.kind === shapeKind)?.label || 'Shape',
      type: 'shape',
      shapeKind,
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fillColor: shapeKind === 'line' || shapeKind === 'arrow' ? '#22D3EE' : '#7C3AED',
      strokeColor: '#22D3EE',
      strokeWidth: shapeKind === 'line' || shapeKind === 'arrow' ? 6 : 0,
      cornerRadius: shapeKind === 'rounded-rect' ? 24 : 0,
      polygonSides: shapeKind === 'star' ? 5 : 6,
    });
  };

  const addIcon = (iconId: DesignIconId) => {
    const size = Math.max(72, Math.round(Math.min(design.width, design.height) * 0.14));
    onAddElement({
      id: createDesignId('el'),
      name: DESIGN_ICON_PATHS[iconId].label,
      type: 'icon',
      iconId,
      x: Math.round(cx - size / 2),
      y: Math.round(cy - size / 2),
      width: size,
      height: size,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      fillColor: '#22D3EE',
      accentColor: '#22D3EE',
    });
  };

  const addFrame = (frameStyle: DesignFrameStyle) => {
    const w = Math.round(design.width * 0.65);
    const h = Math.round(design.height * 0.65);
    onAddElement({
      id: createDesignId('el'),
      name: FRAME_LIBRARY.find((f) => f.style === frameStyle)?.label || 'Frame',
      type: 'frame',
      frameStyle,
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 0.9,
      visible: true,
      locked: false,
      accentColor: '#22D3EE',
      strokeWidth: 4,
      cornerRadius: 24,
    });
  };

  const addSticker = (preset: { label: string; bg: string; color: string }) => {
    const isArabic = /[\u0600-\u06FF]/.test(preset.label);
    const w = Math.max(220, Math.round(design.width * 0.26));
    const h = 68;
    onAddElement({
      id: createDesignId('el'),
      name: `Sticker: ${preset.label}`,
      type: 'sticker',
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      stickerText: preset.label,
      fillColor: preset.bg,
      color: preset.color,
      fontFamily: isArabic ? 'Cairo' : 'Plus Jakarta Sans',
      fontSize: 24,
      fontWeight: 800,
      cornerRadius: 16,
      textDirection: isArabic ? 'rtl' : 'ltr',
    });
  };

  const addImageFromDataUrl = (name: string, dataUrl: string, mediaAssetId?: string) => {
    const w = Math.round(design.width * 0.45);
    const h = Math.round(design.height * 0.45);
    onAddElement({
      id: createDesignId('el'),
      name,
      type: 'image',
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      imageUrl: dataUrl,
      mediaAssetId: mediaAssetId ?? null,
      fitMode: 'cover',
      cornerRadius: 16,
      flipX: false,
      flipY: false,
      cropX: 0,
      cropY: 0,
      cropWidth: 1,
      cropHeight: 1,
      filters: { ...DEFAULT_IMAGE_FILTERS },
    });
  };

  const handleUploadImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Unsupported file', 'Please select a PNG, JPG, or WebP image.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onNotify('File too large', 'Please upload an image under 10 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (isSafeImageUrl(result)) {
        addImageFromDataUrl(file.name.replace(/\.[^.]+$/, ''), result);
        onNotify('Image added', `${file.name} placed on canvas.`, 'success');
      } else {
        onNotify('Blocked image format', 'SVG uploads are disabled for security. Use PNG, JPG, or WebP.', 'warning');
      }
    };
    reader.readAsDataURL(file);
  };

  const imageMediaAssets = mediaAssets.filter((m) => m.category === 'image');

  // Layers are rendered top-most first in the Layers panel (reverse of elements array)
  const reversedLayers = [...design.elements].reverse();
  const hasGroupableSelection = selectedIds.length >= 2;
  const hasGroupedSelection = design.elements.some(
    (e) => selectedIds.includes(e.id) && Boolean(e.groupId)
  );

  const railTabs: Array<{ id: LeftRailTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'elements', label: 'Add', icon: Shapes },
    { id: 'layers', label: 'Layers', icon: Layers },
    { id: 'templates', label: 'Templates', icon: LayoutTemplate },
    { id: 'brand', label: 'Brand', icon: Palette },
  ];

  return (
    <div className="w-full lg:w-72 xl:w-80 border-e border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] flex flex-col shrink-0 min-h-0">
      {/* Rail Tab Bar */}
      <div className="grid grid-cols-4 border-b border-[var(--cf-border-subtle)] p-1.5 gap-1 shrink-0">
        {railTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--cf-primary)] text-white'
                  : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Rail Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {activeTab === 'elements' && (
          <>
            {/* Text Section */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Typography
              </h3>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => addTextPreset('heading')}
                  className="text-start px-3 py-2.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-sm font-bold text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                >
                  + Add Heading
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => addTextPreset('subheading')}
                    className="text-start px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-xs font-semibold text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                  >
                    + Subheading
                  </button>
                  <button
                    type="button"
                    onClick={() => addTextPreset('body')}
                    className="text-start px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-secondary)] cursor-pointer transition-colors"
                  >
                    + Body Text
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => addTextPreset('arabic')}
                    className="text-start px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-xs font-bold text-cyan-700 dark:text-cyan-300 cursor-pointer transition-colors"
                    dir="rtl"
                  >
                    + نص عربي RTL
                  </button>
                  <button
                    type="button"
                    onClick={() => addTextPreset('cta')}
                    className="text-start px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-xs font-mono text-cyan-700 dark:text-cyan-300 cursor-pointer transition-colors"
                  >
                    + CTA Label
                  </button>
                </div>
              </div>
            </section>

            {/* Images Section */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                Images & Media
              </h3>
              <input
                ref={imageUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadImageFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imageUploadRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-700 dark:text-cyan-300 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Upload Image (PNG / JPG / WebP)
              </button>
              {imageMediaAssets.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-[var(--cf-text-muted)]">From Media Library</p>
                  <div className="space-y-1 max-h-32 overflow-y-auto pe-1">
                    {imageMediaAssets.slice(0, 8).map((asset) => {
                      const safeUrl = asset.previewUrl && isSafeImageUrl(asset.previewUrl) ? asset.previewUrl : '';
                      return (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => {
                            if (safeUrl) {
                              addImageFromDataUrl(asset.name, safeUrl, asset.id);
                              onNotify('Media imported', `${asset.name} added to canvas.`, 'success');
                            } else {
                              addImageFromDataUrl(asset.name, '', asset.id);
                              onNotify(
                                'Image placeholder added',
                                `"${asset.name}" has no embedded preview URL; upload a file in Inspector to replace it.`,
                                'info'
                              );
                            }
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-start text-xs text-[var(--cf-text-primary)] cursor-pointer transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="truncate block">{asset.name}</span>
                            {!safeUrl && (
                              <span className="text-[10px] font-mono text-[var(--cf-text-muted)]">
                                Metadata reference · upload in Inspector
                              </span>
                            )}
                          </div>
                          <Plus className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Shapes Section */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                <Shapes className="w-3.5 h-3.5 text-[var(--cf-primary)]" />
                Shapes
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {SHAPE_LIBRARY.map((shape) => (
                  <button
                    key={shape.kind}
                    type="button"
                    onClick={() => addShape(shape.kind)}
                    className="px-2.5 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-primary)]/50 hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-primary)] text-start cursor-pointer transition-colors"
                  >
                    + {shape.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Decorative: Icons, Frames & Stickers */}
            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Vector Icons
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(DESIGN_ICON_PATHS) as DesignIconId[]).map((iconId) => {
                  const spec = DESIGN_ICON_PATHS[iconId];
                  return (
                    <button
                      key={iconId}
                      type="button"
                      onClick={() => addIcon(iconId)}
                      title={`Add ${spec.label}`}
                      className="flex items-center justify-center p-2.5 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-cyan-700 dark:text-cyan-300 cursor-pointer transition-colors"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5">
                        <path
                          d={spec.path}
                          fill={iconId === 'arrow-up-right' ? 'none' : 'currentColor'}
                          stroke={iconId === 'arrow-up-right' ? 'currentColor' : 'none'}
                          strokeWidth={iconId === 'arrow-up-right' ? 2.4 : 0}
                          fillRule={spec.fillRule || 'nonzero'}
                        />
                      </svg>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                <Frame className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Frames
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {FRAME_LIBRARY.map((frame) => (
                  <button
                    key={frame.style}
                    type="button"
                    onClick={() => addFrame(frame.style)}
                    className="px-2.5 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-emerald-500/50 hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-primary)] text-start cursor-pointer transition-colors"
                  >
                    + {frame.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                Stickers & Badges
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {STICKER_PRESETS.map((st) => (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => addSticker(st)}
                    className="px-2.5 py-2 rounded-xl text-xs font-bold text-center cursor-pointer transition-opacity hover:opacity-90"
                    style={{ backgroundColor: st.bg, color: st.color }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'layers' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
                Stack ({design.elements.length})
              </span>
              <div className="flex items-center gap-1">
                {hasGroupableSelection && (
                  <button
                    type="button"
                    onClick={onGroupSelected}
                    title="Group selected layers (Ctrl+G)"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--cf-primary-soft)] border border-[var(--cf-primary)]/40 text-[11px] font-medium text-[var(--cf-primary)] cursor-pointer"
                  >
                    <Group className="w-3 h-3" />
                    Group
                  </button>
                )}
                {hasGroupedSelection && (
                  <button
                    type="button"
                    onClick={onUngroupSelected}
                    title="Ungroup selected layers"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[11px] font-medium text-[var(--cf-text-primary)] cursor-pointer"
                  >
                    <Ungroup className="w-3 h-3" />
                    Ungroup
                  </button>
                )}
              </div>
            </div>

            {reversedLayers.length === 0 ? (
              <p className="text-xs text-[var(--cf-text-muted)] py-6 text-center">
                No layers yet. Add text, shapes, or images from the Add tab.
              </p>
            ) : (
              <div className="space-y-1.5">
                {reversedLayers.map((el) => {
                  const isSelected = selectedIds.includes(el.id);
                  const isRenaming = renamingLayerId === el.id;
                  return (
                    <div
                      key={el.id}
                      onClick={(e) => {
                        if (e.shiftKey) {
                          const next = isSelected
                            ? selectedIds.filter((id) => id !== el.id)
                            : [...selectedIds, el.id];
                          onSelectIds(next);
                        } else {
                          onSelectIds([el.id]);
                        }
                      }}
                      className={`rounded-xl border p-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-cyan-500 bg-cyan-500/10'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          {isRenaming ? (
                            <input
                              type="text"
                              autoFocus
                              value={renamingText}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setRenamingText(e.target.value)}
                              onBlur={() => {
                                if (renamingText.trim()) {
                                  onUpdateElement(el.id, { name: renamingText.trim() }, true);
                                }
                                setRenamingLayerId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  if (renamingText.trim()) {
                                    onUpdateElement(el.id, { name: renamingText.trim() }, true);
                                  }
                                  setRenamingLayerId(null);
                                } else if (e.key === 'Escape') {
                                  setRenamingLayerId(null);
                                }
                              }}
                              className="w-full px-2 py-0.5 rounded bg-[var(--cf-bg-elevated)] border border-cyan-500 text-xs text-[var(--cf-text-primary)]"
                            />
                          ) : (
                            <div
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                setRenamingLayerId(el.id);
                                setRenamingText(el.name);
                              }}
                              className="text-xs font-medium text-[var(--cf-text-primary)] truncate"
                              title="Double-click to rename layer"
                            >
                              {el.name}
                            </div>
                          )}
                          <div className="text-[10px] font-mono text-[var(--cf-text-muted)] uppercase">
                            {el.type}
                            {el.groupId ? ' · grouped' : ''}
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdateElement(el.id, { visible: !el.visible }, true)}
                            aria-label={el.visible ? 'Hide layer' : 'Show layer'}
                            className={`p-1 rounded cursor-pointer transition-colors ${
                              el.visible
                                ? 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
                                : 'text-[var(--cf-text-muted)] opacity-60'
                            }`}
                          >
                            {el.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateElement(el.id, { locked: !el.locked }, true)}
                            aria-label={el.locked ? 'Unlock layer' : 'Lock layer'}
                            className={`p-1 rounded cursor-pointer transition-colors ${
                              el.locked
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[var(--cf-text-muted)] hover:bg-[var(--cf-bg-hover)]'
                            }`}
                          >
                            {el.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {isSelected && (
                        <div
                          className="mt-2 pt-2 border-t border-[var(--cf-border-subtle)] flex items-center justify-between gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onMoveLayer(el.id, 'up')}
                              title="Bring Forward"
                              className="p-1 rounded text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveLayer(el.id, 'down')}
                              title="Send Backward"
                              className="p-1 rounded text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveLayer(el.id, 'front')}
                              title="Bring to Front"
                              className="p-1 rounded text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                            >
                              <ArrowUpToLine className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveLayer(el.id, 'back')}
                              title="Send to Back"
                              className="p-1 rounded text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                            >
                              <ArrowDownToLine className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => onDuplicateElement(el.id)}
                              title="Duplicate layer"
                              className="p-1 rounded text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteElement(el.id)}
                              title="Delete layer"
                              className="p-1 rounded text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                setShowSaveTplForm((v) => !v);
                setTplSaveName(`${design.title} Template`);
                setTplSaveDesc(design.description || '');
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Save Canvas as Template
            </button>

            {showSaveTplForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tplSaveName.trim()) return;
                  onSaveAsCustomTemplate(tplSaveName.trim(), tplSaveDesc.trim());
                  setShowSaveTplForm(false);
                }}
                className="p-3 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] space-y-2"
              >
                <input
                  type="text"
                  value={tplSaveName}
                  onChange={(e) => setTplSaveName(e.target.value)}
                  placeholder="Template name"
                  required
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
                />
                <input
                  type="text"
                  value={tplSaveDesc}
                  onChange={(e) => setTplSaveDesc(e.target.value)}
                  placeholder="Short description"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-elevated)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSaveTplForm(false)}
                    className="px-2.5 py-1 rounded-lg text-[11px] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-[11px] font-semibold text-white cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onRequestApplyTemplate(tpl)}
                  className="w-full text-start rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] overflow-hidden hover:border-cyan-500/60 transition-colors cursor-pointer"
                >
                  <div className="h-24 w-full border-b border-[var(--cf-border-subtle)]">
                    <DesignMiniPreview
                      width={tpl.width}
                      height={tpl.height}
                      background={tpl.background}
                      elements={tpl.elements}
                    />
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-[var(--cf-text-primary)] truncate">
                      {tpl.name}
                    </p>
                    <p className="text-[10px] font-mono text-[var(--cf-text-muted)] mt-0.5">
                      {tpl.width}×{tpl.height} · {tpl.category}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'brand' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
                Brand Kits
              </span>
              <button
                type="button"
                onClick={onOpenBrandKitManager}
                className="text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
              >
                Manage All
              </button>
            </div>

            {brandKits.map((kit) => (
              <div
                key={kit.id}
                className={`rounded-xl border p-3 space-y-2.5 ${
                  design.brandKitId === kit.id
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--cf-text-primary)]">{kit.name}</p>
                  <p className="text-[11px] text-[var(--cf-text-secondary)] mt-0.5">
                    {kit.primaryFont} / {kit.secondaryFont}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {kit.colors.map((c) => (
                    <span
                      key={c.id}
                      title={`${c.name} (${c.hex})`}
                      className="w-6 h-6 rounded-md border border-[var(--cf-border-strong)]"
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onApplyBrandKit(kit)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-[11px] font-semibold text-white cursor-pointer transition-colors"
                  >
                    Apply Brand Kit
                  </button>
                  {kit.logoLabel && (
                    <button
                      type="button"
                      onClick={() =>
                        onAddElement({
                          id: createDesignId('el'),
                          name: `${kit.name} Logo Mark`,
                          type: 'sticker',
                          x: Math.round(design.width * 0.06),
                          y: Math.round(design.height * 0.06),
                          width: 240,
                          height: 54,
                          rotation: 0,
                          opacity: 1,
                          visible: true,
                          locked: false,
                          stickerText: kit.logoLabel,
                          fillColor: kit.colors[2]?.hex || '#22D3EE',
                          color: kit.colors[0]?.hex || '#060913',
                          fontFamily: kit.primaryFont,
                          fontSize: 20,
                          fontWeight: 800,
                          cornerRadius: 12,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-[11px] text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
                    >
                      + Logo
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
