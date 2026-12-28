import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignLeft,
  AlignRight,
  AlignVerticalDistributeCenter,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowLeftRight,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Group,
  Italic,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  BrandKit,
  ContentLanguage,
  ContentPlatform,
  CustomColorPalette,
  DesignCanvasBackground,
  DesignCategory,
  DesignCollection,
  DesignDimensionPresetId,
  DesignElement,
  DesignFontFamily,
  DesignFrameStyle,
  DesignIconId,
  DesignImageFilters,
  DesignProject,
  DesignShapeKind,
  DesignStatus,
  MediaAsset,
} from '../../types/creatorflow';
import {
  type AlignMode,
  createDesignId,
  DEFAULT_IMAGE_FILTERS,
  DESIGN_CATEGORIES,
  DESIGN_DIMENSION_PRESETS,
  DESIGN_FONT_OPTIONS,
  DESIGN_ICON_PATHS,
  getPresetById,
  hexToRgb,
  isValidHexColor,
  normalizeHexColor,
  rgbToHex,
} from '../../utils/designStudioUtils';
import { isSafeImageUrl } from '../../utils/designCanvasRenderer';

interface DesignRightInspectorProps {
  design: DesignProject;
  selectedIds: string[];
  onUpdateDesign: (patch: Partial<DesignProject>, recordHistory?: boolean) => void;
  onUpdateBackground: (patch: Partial<DesignCanvasBackground>, recordHistory?: boolean) => void;
  onUpdateElement: (id: string, patch: Partial<DesignElement>, recordHistory?: boolean) => void;
  onAlignSelected: (mode: AlignMode) => void;
  onDistributeSelected: (axis: 'horizontal' | 'vertical') => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
  recentColors: string[];
  onTrackColor: (hex: string) => void;
  brandKits: BrandKit[];
  colorPalettes: CustomColorPalette[];
  onCreateColorPalette: (palette: CustomColorPalette) => void;
  onDeleteColorPalette: (paletteId: string) => void;
  collections: DesignCollection[];
  mediaAssets: MediaAsset[];
  compareOriginalImageIds: Record<string, boolean>;
  onToggleCompareOriginalImage: (elementId: string) => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'warning' | 'error') => void;
}

const ColorControl: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
  allowTransparent?: boolean;
  recentColors: string[];
  brandColors: string[];
  showRgbSliders?: boolean;
}> = ({
  label,
  value,
  onChange,
  allowTransparent = false,
  recentColors,
  brandColors,
  showRgbSliders = false,
}) => {
  const isTransparent = value === 'transparent' || !value;
  const safeHex = isTransparent ? '#0B1120' : normalizeHexColor(value, '#22D3EE');
  const rgb = hexToRgb(safeHex);
  const [hexDraft, setHexDraft] = useState(safeHex);

  React.useEffect(() => {
    setHexDraft(safeHex);
  }, [safeHex]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--cf-text-muted)]">{label}</span>
        {allowTransparent && (
          <button
            type="button"
            onClick={() => onChange(isTransparent ? '#7C3AED' : 'transparent')}
            className="text-[10px] font-mono text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            {isTransparent ? 'Enable Fill' : 'Set None'}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-9 h-9 rounded-lg border border-[var(--cf-border-subtle)] bg-transparent cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={isTransparent ? 'transparent' : hexDraft}
          onChange={(e) => {
            const v = e.target.value;
            setHexDraft(v);
            if (isValidHexColor(v)) {
              onChange(normalizeHexColor(v));
            }
          }}
          className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs font-mono text-[var(--cf-text-primary)]"
        />
      </div>

      {showRgbSliders && !isTransparent && (
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {(['r', 'g', 'b'] as const).map((channel) => (
            <div key={channel} className="space-y-0.5">
              <div className="flex justify-between text-[10px] font-mono text-[var(--cf-text-muted)]">
                <span>{channel.toUpperCase()}</span>
                <span>{rgb[channel]}</span>
              </div>
              <input
                type="range"
                min={0}
                max={255}
                value={rgb[channel]}
                onChange={(e) => {
                  const next = { ...rgb, [channel]: Number(e.target.value) };
                  onChange(rgbToHex(next.r, next.g, next.b));
                }}
                className="w-full accent-cyan-500"
              />
            </div>
          ))}
        </div>
      )}

      {(brandColors.length > 0 || recentColors.length > 0) && (
        <div className="flex flex-wrap gap-1 pt-0.5">
          {Array.from(new Set([...brandColors, ...recentColors])).slice(0, 10).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              title={c}
              className="w-5 h-5 rounded border border-[var(--cf-border-strong)] hover:scale-110 transition-transform cursor-pointer"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const DesignRightInspector: React.FC<DesignRightInspectorProps> = ({
  design,
  selectedIds,
  onUpdateDesign,
  onUpdateBackground,
  onUpdateElement,
  onAlignSelected,
  onDistributeSelected,
  onDuplicateSelected,
  onDeleteSelected,
  onGroupSelected,
  onUngroupSelected,
  recentColors,
  onTrackColor,
  brandKits,
  colorPalettes,
  onCreateColorPalette,
  onDeleteColorPalette,
  collections,
  mediaAssets,
  compareOriginalImageIds,
  onToggleCompareOriginalImage,
  onNotify,
}) => {
  const replaceImgRef = useRef<HTMLInputElement>(null);
  const bgImgUploadRef = useRef<HTMLInputElement>(null);
  const [newPaletteName, setNewPaletteName] = useState('');
  const [tagDraft, setTagDraft] = useState('');

  const selectedElement =
    selectedIds.length === 1
      ? design.elements.find((e) => e.id === selectedIds[0]) || null
      : null;

  const activeBrandKit =
    brandKits.find((k) => k.id === design.brandKitId) || brandKits[0] || null;
  const brandColors = activeBrandKit ? activeBrandKit.colors.map((c) => c.hex) : [];

  const handleColorPicked = (hex: string, apply: (c: string) => void) => {
    apply(hex);
    if (hex !== 'transparent' && isValidHexColor(hex)) {
      onTrackColor(normalizeHexColor(hex));
    }
  };

  const handleReplaceImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedElement) return;
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      onNotify('Invalid image', 'Please pick a PNG/JPG/WebP under 10 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (isSafeImageUrl(url)) {
        onUpdateElement(selectedElement.id, { imageUrl: url, mediaAssetId: null }, true);
        onNotify('Image replaced', `Updated "${selectedElement.name}" image.`, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) {
      onNotify('Invalid background image', 'Use a PNG/JPG/WebP under 10 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : '';
      if (isSafeImageUrl(url)) {
        onUpdateBackground({ kind: 'image', imageUrl: url, mediaAssetId: null }, true);
        onNotify('Background updated', 'Uploaded image applied to canvas background.', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const imageMediaAssets = mediaAssets.filter(
    (m) => m.category === 'image' && Boolean(m.previewUrl)
  );

  // ---------------- MULTI-SELECTION PANEL ----------------
  if (selectedIds.length > 1) {
    const anyGrouped = design.elements.some((e) => selectedIds.includes(e.id) && e.groupId);
    return (
      <div className="w-full lg:w-80 border-s border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-5 overflow-y-auto shrink-0">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-cyan-600 dark:text-cyan-400">
            Multi-Selection
          </p>
          <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] mt-0.5">
            {selectedIds.length} Layers Selected
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onGroupSelected}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cf-primary)] hover:bg-[var(--cf-primary-hover)] text-xs font-semibold text-white cursor-pointer transition-colors"
          >
            <Group className="w-3.5 h-3.5" />
            Group
          </button>
          {anyGrouped ? (
            <button
              type="button"
              onClick={onUngroupSelected}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs font-medium text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              <Ungroup className="w-3.5 h-3.5" />
              Ungroup
            </button>
          ) : (
            <button
              type="button"
              onClick={onDuplicateSelected}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs font-medium text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              Duplicate
            </button>
          )}
        </div>

        <section className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
            Align Selected
          </p>
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                { m: 'left', icon: AlignHorizontalJustifyStart, label: 'Align left' },
                { m: 'center-h', icon: AlignHorizontalJustifyCenter, label: 'Align center X' },
                { m: 'right', icon: AlignHorizontalJustifyEnd, label: 'Align right' },
                { m: 'top', icon: AlignVerticalJustifyStart, label: 'Align top' },
                { m: 'center-v', icon: AlignVerticalJustifyCenter, label: 'Align center Y' },
                { m: 'bottom', icon: AlignVerticalJustifyEnd, label: 'Align bottom' },
              ] as Array<{ m: AlignMode; icon: React.ComponentType<{ className?: string }>; label: string }>
            ).map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.m}
                  type="button"
                  title={btn.label}
                  onClick={() => onAlignSelected(btn.m)}
                  className="p-2 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:border-cyan-500 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </section>

        {selectedIds.length >= 3 && (
          <section className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
              Distribute Evenly
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onDistributeSelected('horizontal')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs text-[var(--cf-text-primary)] hover:border-cyan-500 cursor-pointer transition-colors"
              >
                <AlignHorizontalDistributeCenter className="w-3.5 h-3.5" />
                Horizontal
              </button>
              <button
                type="button"
                onClick={() => onDistributeSelected('vertical')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-xs text-[var(--cf-text-primary)] hover:border-cyan-500 cursor-pointer transition-colors"
              >
                <AlignVerticalDistributeCenter className="w-3.5 h-3.5" />
                Vertical
              </button>
            </div>
          </section>
        )}

        <button
          type="button"
          onClick={onDeleteSelected}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete {selectedIds.length} Layers
        </button>
      </div>
    );
  }

  // ---------------- SINGLE ELEMENT INSPECTOR ----------------
  if (selectedElement) {
    const el = selectedElement;
    const patchEl = (patch: Partial<DesignElement>, record = true) =>
      onUpdateElement(el.id, patch, record);

    const f: DesignImageFilters = { ...DEFAULT_IMAGE_FILTERS, ...(el.filters || {}) };
    const isComparingOriginal = Boolean(compareOriginalImageIds[el.id]);

    return (
      <div className="w-full lg:w-80 border-s border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-5 overflow-y-auto shrink-0">
        {/* Element Header & Quick Actions */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-cyan-600 dark:text-cyan-400">
              {el.type} Properties
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => patchEl({ visible: !el.visible })}
                title={el.visible ? 'Hide' : 'Show'}
                className="p-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
              >
                {el.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => patchEl({ locked: !el.locked })}
                title={el.locked ? 'Unlock' : 'Lock'}
                className={`p-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] cursor-pointer transition-colors ${
                  el.locked
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)]'
                }`}
              >
                {el.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={onDuplicateSelected}
                title="Duplicate"
                className="p-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] cursor-pointer transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onDeleteSelected}
                title="Delete"
                className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <input
            type="text"
            value={el.name}
            onChange={(e) => patchEl({ name: e.target.value }, false)}
            onBlur={() => patchEl({ name: el.name.trim() || el.type }, true)}
            aria-label="Layer name"
            className="w-full px-3 py-1.5 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs font-medium text-[var(--cf-text-primary)]"
          />

          {/* Align to Canvas */}
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                { m: 'left', icon: AlignHorizontalJustifyStart, label: 'Align left' },
                { m: 'center-h', icon: AlignHorizontalJustifyCenter, label: 'Center horizontally' },
                { m: 'right', icon: AlignHorizontalJustifyEnd, label: 'Align right' },
                { m: 'top', icon: AlignVerticalJustifyStart, label: 'Align top' },
                { m: 'center-v', icon: AlignVerticalJustifyCenter, label: 'Center vertically' },
                { m: 'bottom', icon: AlignVerticalJustifyEnd, label: 'Align bottom' },
              ] as Array<{ m: AlignMode; icon: React.ComponentType<{ className?: string }>; label: string }>
            ).map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.m}
                  type="button"
                  title={btn.label}
                  onClick={() => onAlignSelected(btn.m)}
                  className="p-1.5 rounded-lg border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:border-cyan-500 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Transform Grid */}
        <section className="space-y-2 border-t border-[var(--cf-border-subtle)] pt-3">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
            Transform & Opacity
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { key: 'x', label: 'X' },
                { key: 'y', label: 'Y' },
                { key: 'width', label: 'W' },
                { key: 'height', label: 'H' },
              ] as const
            ).map((field) => (
              <label
                key={field.key}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs"
              >
                <span className="font-mono text-[var(--cf-text-muted)] text-[11px]">{field.label}</span>
                <input
                  type="number"
                  value={Math.round(el[field.key])}
                  disabled={el.locked}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (Number.isFinite(num)) {
                      patchEl({
                        [field.key]:
                          field.key === 'width' || field.key === 'height'
                            ? Math.max(16, Math.round(num))
                            : Math.round(num),
                      });
                    }
                  }}
                  className="w-full bg-transparent text-[var(--cf-text-primary)] font-mono text-xs focus:outline-none"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                <span>Rotate</span>
                <span className="font-mono">{Math.round(el.rotation || 0)}°</span>
              </div>
              <input
                type="range"
                min={-180}
                max={180}
                value={el.rotation || 0}
                disabled={el.locked}
                onChange={(e) => patchEl({ rotation: Number(e.target.value) })}
                className="w-full accent-cyan-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                <span>Opacity</span>
                <span className="font-mono">{Math.round(el.opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(el.opacity * 100)}
                onChange={(e) => patchEl({ opacity: Number(e.target.value) / 100 })}
                className="w-full accent-cyan-500"
              />
            </div>
          </div>
        </section>

        {/* TYPE-SPECIFIC: TEXT */}
        {el.type === 'text' && (
          <section className="space-y-3 border-t border-[var(--cf-border-subtle)] pt-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
              Typography
            </p>

            <textarea
              rows={3}
              value={el.text || ''}
              onChange={(e) => patchEl({ text: e.target.value }, false)}
              onBlur={() => patchEl({ text: el.text }, true)}
              dir={el.textDirection === 'rtl' ? 'rtl' : 'auto'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
              placeholder="Enter text..."
            />

            <div>
              <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Font Family</label>
              <select
                value={el.fontFamily || 'Plus Jakarta Sans'}
                onChange={(e) => patchEl({ fontFamily: e.target.value as DesignFontFamily })}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
              >
                {DESIGN_FONT_OPTIONS.map((fOpt) => (
                  <option key={fOpt.id} value={fOpt.id}>
                    {fOpt.label} — {fOpt.styleTag}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Font Size</label>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={el.fontSize || 42}
                  onChange={(e) => patchEl({ fontSize: Math.max(10, Number(e.target.value) || 42) })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs font-mono text-[var(--cf-text-primary)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Weight</label>
                <select
                  value={el.fontWeight || 700}
                  onChange={(e) => patchEl({ fontWeight: Number(e.target.value) as DesignElement['fontWeight'] })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-xs text-[var(--cf-text-primary)]"
                >
                  <option value={400}>Regular (400)</option>
                  <option value={500}>Medium (500)</option>
                  <option value={600}>SemiBold (600)</option>
                  <option value={700}>Bold (700)</option>
                  <option value={800}>ExtraBold (800)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => patchEl({ italic: !el.italic })}
                  className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                    el.italic
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)]'
                  }`}
                  title="Italic"
                >
                  <Italic className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => patchEl({ underline: !el.underline })}
                  className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                    el.underline
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                      : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)]'
                  }`}
                  title="Underline"
                >
                  <Underline className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    { v: 'left', icon: AlignLeft },
                    { v: 'center', icon: AlignCenter },
                    { v: 'right', icon: AlignRight },
                  ] as const
                ).map((a) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={a.v}
                      type="button"
                      onClick={() => patchEl({ textAlign: a.v })}
                      className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                        el.textAlign === a.v
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>

              <select
                value={el.textDirection || 'auto'}
                onChange={(e) => patchEl({ textDirection: e.target.value as 'auto' | 'ltr' | 'rtl' })}
                aria-label="Text direction"
                className="px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[11px] font-mono text-[var(--cf-text-primary)]"
              >
                <option value="auto">Auto</option>
                <option value="ltr">LTR</option>
                <option value="rtl">RTL</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                  <span>Line Height</span>
                  <span className="font-mono">{(el.lineHeight || 1.2).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.9}
                  max={2.2}
                  step={0.05}
                  value={el.lineHeight || 1.2}
                  onChange={(e) => patchEl({ lineHeight: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                  <span>Letter Spacing</span>
                  <span className="font-mono">{el.letterSpacing || 0}px</span>
                </div>
                <input
                  type="range"
                  min={-4}
                  max={20}
                  value={el.letterSpacing || 0}
                  onChange={(e) => patchEl({ letterSpacing: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>
            </div>

            <ColorControl
              label="Text Color"
              value={el.color || '#FFFFFF'}
              onChange={(hex) => handleColorPicked(hex, (c) => patchEl({ color: c }))}
              recentColors={recentColors}
              brandColors={brandColors}
            />

            <ColorControl
              label="Text Background Fill"
              value={el.textBackgroundColor || 'transparent'}
              allowTransparent
              onChange={(hex) =>
                handleColorPicked(hex, (c) =>
                  patchEl({
                    textBackgroundColor: c,
                    textBackgroundPadding: c === 'transparent' ? 0 : el.textBackgroundPadding || 14,
                  })
                )
              }
              recentColors={recentColors}
              brandColors={brandColors}
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-[var(--cf-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(el.textShadowEnabled)}
                  onChange={(e) =>
                    patchEl({
                      textShadowEnabled: e.target.checked,
                      textShadowColor: el.textShadowColor || 'rgba(0,0,0,0.6)',
                      textShadowBlur: el.textShadowBlur ?? 16,
                    })
                  }
                  className="accent-cyan-500"
                />
                Drop Shadow
              </label>
              <label className="flex items-center gap-2 text-xs text-[var(--cf-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={(el.textStrokeWidth ?? 0) > 0}
                  onChange={(e) =>
                    patchEl({
                      textStrokeWidth: e.target.checked ? 2 : 0,
                      textStrokeColor: el.textStrokeColor || '#060913',
                    })
                  }
                  className="accent-cyan-500"
                />
                Text Outline
              </label>
            </div>
          </section>
        )}

        {/* TYPE-SPECIFIC: SHAPE */}
        {el.type === 'shape' && (
          <section className="space-y-3 border-t border-[var(--cf-border-subtle)] pt-3">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
              Shape Style
            </p>
            <div>
              <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Shape Type</label>
              <select
                value={el.shapeKind || 'rect'}
                onChange={(e) => patchEl({ shapeKind: e.target.value as DesignShapeKind })}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              >
                <option value="rect">Rectangle</option>
                <option value="rounded-rect">Rounded Rectangle</option>
                <option value="circle">Circle</option>
                <option value="ellipse">Ellipse</option>
                <option value="line">Line</option>
                <option value="arrow">Arrow</option>
                <option value="polygon">Polygon</option>
                <option value="star">Star</option>
              </select>
            </div>

            <ColorControl
              label="Fill Color"
              value={el.fillColor || '#7C3AED'}
              allowTransparent
              onChange={(hex) => handleColorPicked(hex, (c) => patchEl({ fillColor: c }))}
              recentColors={recentColors}
              brandColors={brandColors}
            />

            <ColorControl
              label="Border / Stroke Color"
              value={el.strokeColor || 'transparent'}
              allowTransparent
              onChange={(hex) =>
                handleColorPicked(hex, (c) =>
                  patchEl({
                    strokeColor: c,
                    strokeWidth: c === 'transparent' ? 0 : Math.max(2, el.strokeWidth || 3),
                  })
                )
              }
              recentColors={recentColors}
              brandColors={brandColors}
            />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                  <span>Border Width</span>
                  <span className="font-mono text-[var(--cf-text-secondary)]">{el.strokeWidth || 0}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={el.strokeWidth || 0}
                  onChange={(e) => patchEl({ strokeWidth: Number(e.target.value) })}
                  className="w-full accent-cyan-500"
                />
              </div>
              {(el.shapeKind === 'rounded-rect' || el.shapeKind === 'rect') && (
                <div>
                  <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                    <span>Radius</span>
                    <span className="font-mono text-[var(--cf-text-secondary)]">{el.cornerRadius || 0}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={120}
                    value={el.cornerRadius || 0}
                    onChange={(e) =>
                      patchEl({
                        shapeKind: Number(e.target.value) > 0 ? 'rounded-rect' : 'rect',
                        cornerRadius: Number(e.target.value),
                      })
                    }
                    className="w-full accent-cyan-500"
                  />
                </div>
              )}
              {(el.shapeKind === 'polygon' || el.shapeKind === 'star') && (
                <div>
                  <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                    <span>Points/Sides</span>
                    <span className="font-mono text-[var(--cf-text-secondary)]">{el.polygonSides || 6}</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={10}
                    value={el.polygonSides || 6}
                    onChange={(e) => patchEl({ polygonSides: Number(e.target.value) })}
                    className="w-full accent-cyan-500"
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* TYPE-SPECIFIC: IMAGE (Crop, Flip, Fit, Filters, Before/After Preview) */}
        {el.type === 'image' && (
          <section className="space-y-3 border-t border-[var(--cf-border-subtle)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
                Image Editing
              </p>
              <button
                type="button"
                onClick={() => onToggleCompareOriginalImage(el.id)}
                className={`px-2 py-1 rounded-lg text-[10px] font-mono cursor-pointer border transition-colors ${
                  isComparingOriginal
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
                }`}
              >
                {isComparingOriginal ? 'Showing: Before' : 'Before / After'}
              </button>
            </div>

            <input
              ref={replaceImgRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleReplaceImageFile}
              className="hidden"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => replaceImgRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] hover:border-cyan-500/50 hover:bg-[var(--cf-bg-hover)] text-xs text-[var(--cf-text-primary)] cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Replace File
              </button>
              <select
                value={el.fitMode || 'cover'}
                onChange={(e) => patchEl({ fitMode: e.target.value as 'cover' | 'contain' | 'fill' })}
                className="px-2.5 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              >
                <option value="cover">Fit: Cover</option>
                <option value="contain">Fit: Contain</option>
                <option value="fill">Fit: Stretch</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => patchEl({ flipX: !el.flipX })}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                  el.flipX
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-medium'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
                }`}
              >
                <FlipHorizontal className="w-3.5 h-3.5" />
                Flip H
              </button>
              <button
                type="button"
                onClick={() => patchEl({ flipY: !el.flipY })}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                  el.flipY
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-medium'
                    : 'border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)]'
                }`}
              >
                <FlipVertical className="w-3.5 h-3.5" />
                Flip V
              </button>
            </div>

            {/* Crop Controls */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">Crop Region</span>
                <button
                  type="button"
                  onClick={() => patchEl({ cropX: 0, cropY: 0, cropWidth: 1, cropHeight: 1 })}
                  className="text-[10px] font-medium text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
                >
                  Reset Crop
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] text-[var(--cf-text-muted)]">Crop Width ({Math.round((el.cropWidth ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={Math.round((el.cropWidth ?? 1) * 100)}
                    onChange={(e) => {
                      const cw = Number(e.target.value) / 100;
                      const cx = Math.min(el.cropX ?? 0, 1 - cw);
                      patchEl({ cropWidth: cw, cropX: cx });
                    }}
                    className="w-full accent-cyan-500"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--cf-text-muted)]">Crop Height ({Math.round((el.cropHeight ?? 1) * 100)}%)</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={Math.round((el.cropHeight ?? 1) * 100)}
                    onChange={(e) => {
                      const ch = Number(e.target.value) / 100;
                      const cy = Math.min(el.cropY ?? 0, 1 - ch);
                      patchEl({ cropHeight: ch, cropY: cy });
                    }}
                    className="w-full accent-cyan-500"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--cf-text-muted)]">Pan X ({Math.round((el.cropX ?? 0) * 100)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.round((1 - (el.cropWidth ?? 1)) * 100)}
                    value={Math.round((el.cropX ?? 0) * 100)}
                    onChange={(e) => patchEl({ cropX: Number(e.target.value) / 100 })}
                    className="w-full accent-cyan-500"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-[var(--cf-text-muted)]">Pan Y ({Math.round((el.cropY ?? 0) * 100)}%)</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.round((1 - (el.cropHeight ?? 1)) * 100)}
                    value={Math.round((el.cropY ?? 0) * 100)}
                    onChange={(e) => patchEl({ cropY: Number(e.target.value) / 100 })}
                    className="w-full accent-cyan-500"
                  />
                </div>
              </div>
            </div>

            {/* Real Canvas2D-Baked Color & Blur Adjustments */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono text-[var(--cf-text-muted)]">Adjustments</span>
                <button
                  type="button"
                  onClick={() => patchEl({ filters: { ...DEFAULT_IMAGE_FILTERS } })}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan-700 dark:text-cyan-300 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              </div>
              {(
                [
                  { k: 'brightness', label: 'Brightness', min: 20, max: 200, unit: '%' },
                  { k: 'contrast', label: 'Contrast', min: 20, max: 200, unit: '%' },
                  { k: 'saturation', label: 'Saturation', min: 0, max: 200, unit: '%' },
                  { k: 'grayscale', label: 'Grayscale', min: 0, max: 100, unit: '%' },
                  { k: 'blur', label: 'Blur', min: 0, max: 20, unit: 'px' },
                ] as const
              ).map((slider) => (
                <div key={slider.k}>
                  <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)]">
                    <span>{slider.label}</span>
                    <span className="font-mono text-[var(--cf-text-secondary)]">
                      {f[slider.k]}
                      {slider.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    value={f[slider.k]}
                    onChange={(e) =>
                      patchEl({
                        filters: { ...f, [slider.k]: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-cyan-500"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TYPE-SPECIFIC: ICON / FRAME / STICKER */}
        {(el.type === 'icon' || el.type === 'frame' || el.type === 'sticker') && (
          <section className="space-y-3 border-t border-[var(--cf-border-subtle)] pt-3">
            {el.type === 'icon' && (
              <>
                <div>
                  <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Icon Symbol</label>
                  <select
                    value={el.iconId || 'spark'}
                    onChange={(e) => patchEl({ iconId: e.target.value as DesignIconId })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                  >
                    {(Object.keys(DESIGN_ICON_PATHS) as DesignIconId[]).map((id) => (
                      <option key={id} value={id}>
                        {DESIGN_ICON_PATHS[id].label}
                      </option>
                    ))}
                  </select>
                </div>
                <ColorControl
                  label="Icon Color"
                  value={el.fillColor || '#22D3EE'}
                  onChange={(hex) =>
                    handleColorPicked(hex, (c) => patchEl({ fillColor: c, accentColor: c }))
                  }
                  recentColors={recentColors}
                  brandColors={brandColors}
                />
              </>
            )}

            {el.type === 'frame' && (
              <>
                <div>
                  <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Frame Style</label>
                  <select
                    value={el.frameStyle || 'accent-border'}
                    onChange={(e) => patchEl({ frameStyle: e.target.value as DesignFrameStyle })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                  >
                    <option value="accent-border">Accent Border</option>
                    <option value="corner-brackets">Corner Brackets</option>
                    <option value="browser-window">Browser Window</option>
                    <option value="phone-bezel">Phone Bezel</option>
                    <option value="polaroid">Polaroid</option>
                  </select>
                </div>
                <ColorControl
                  label="Frame Accent Color"
                  value={el.accentColor || '#22D3EE'}
                  onChange={(hex) => handleColorPicked(hex, (c) => patchEl({ accentColor: c }))}
                  recentColors={recentColors}
                  brandColors={brandColors}
                />
                <div>
                  <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                    <span>Stroke Thickness</span>
                    <span className="font-mono text-[var(--cf-text-secondary)]">{el.strokeWidth || 4}px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={16}
                    value={el.strokeWidth || 4}
                    onChange={(e) => patchEl({ strokeWidth: Number(e.target.value) })}
                    className="w-full accent-cyan-500"
                  />
                </div>
              </>
            )}

            {el.type === 'sticker' && (
              <>
                <div>
                  <label className="block text-[11px] text-[var(--cf-text-muted)] mb-1">Sticker Label</label>
                  <input
                    type="text"
                    value={el.stickerText || ''}
                    onChange={(e) => patchEl({ stickerText: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
                  />
                </div>
                <ColorControl
                  label="Sticker Background"
                  value={el.fillColor || '#22D3EE'}
                  onChange={(hex) => handleColorPicked(hex, (c) => patchEl({ fillColor: c }))}
                  recentColors={recentColors}
                  brandColors={brandColors}
                />
                <ColorControl
                  label="Sticker Text Color"
                  value={el.color || '#060913'}
                  onChange={(hex) => handleColorPicked(hex, (c) => patchEl({ color: c }))}
                  recentColors={recentColors}
                  brandColors={brandColors}
                />
              </>
            )}
          </section>
        )}
      </div>
    );
  }

  // ---------------- CANVAS & BACKGROUND INSPECTOR (No Element Selected) ----------------
  const bg = design.background;

  return (
    <div className="w-full lg:w-80 border-s border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] p-4 space-y-5 overflow-y-auto shrink-0">
      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-cyan-700 dark:text-cyan-400">
          Canvas & Background
        </p>
        <h3 className="text-sm font-semibold text-[var(--cf-text-primary)] mt-0.5">Design Settings</h3>
      </div>

      {/* Canvas Size Presets (All 14 Presets + Custom W/H + Orientation Swap) */}
      <section className="space-y-2.5">
        <label className="block text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
          Dimensions Preset
        </label>
        <select
          value={design.presetId}
          onChange={(e) => {
            const preset = getPresetById(e.target.value as DesignDimensionPresetId);
            onUpdateDesign({
              presetId: preset.id,
              width: preset.id === 'custom' ? design.width : preset.width,
              height: preset.id === 'custom' ? design.height : preset.height,
              platform: preset.platform,
              category: preset.category,
            });
          }}
          className="w-full px-2.5 py-2 rounded-xl bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
        >
          {DESIGN_DIMENSION_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} ({p.id === 'custom' ? 'Custom' : `${p.width}×${p.height}`})
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <input
            type="number"
            min={120}
            max={4096}
            value={design.width}
            aria-label="Canvas width"
            onChange={(e) =>
              onUpdateDesign({
                presetId: 'custom',
                width: Math.max(120, Math.min(4096, Number(e.target.value) || design.width)),
              })
            }
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs font-mono text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
          />
          <button
            type="button"
            title="Swap portrait / landscape orientation"
            aria-label="Swap portrait / landscape orientation"
            onClick={() =>
              onUpdateDesign({
                presetId: 'custom',
                width: design.height,
                height: design.width,
              })
            }
            className="p-2 rounded-lg border border-[var(--cf-border-strong)] bg-[var(--cf-bg-inset)] text-[var(--cf-text-secondary)] hover:text-cyan-700 dark:hover:text-cyan-300 hover:bg-[var(--cf-bg-hover)] cursor-pointer shrink-0 transition-colors"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>
          <input
            type="number"
            min={120}
            max={4096}
            value={design.height}
            aria-label="Canvas height"
            onChange={(e) =>
              onUpdateDesign({
                presetId: 'custom',
                height: Math.max(120, Math.min(4096, Number(e.target.value) || design.height)),
              })
            }
            className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs font-mono text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
          />
        </div>
      </section>

      {/* Background System */}
      <section className="space-y-3 border-t border-[var(--cf-border-subtle)] pt-3">
        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
          Canvas Background
        </p>

        <div className="grid grid-cols-4 gap-1 bg-[var(--cf-bg-inset)] p-1 rounded-xl border border-[var(--cf-border-subtle)]">
          {(['solid', 'gradient', 'image', 'transparent'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => onUpdateBackground({ kind })}
              className={`py-1.5 rounded-lg text-[11px] font-medium capitalize cursor-pointer transition-colors ${
                bg.kind === kind
                  ? 'bg-[var(--cf-primary)] text-white shadow-xs'
                  : 'text-[var(--cf-text-muted)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)]'
              }`}
            >
              {kind === 'transparent' ? 'Clear' : kind}
            </button>
          ))}
        </div>

        {bg.kind === 'solid' && (
          <ColorControl
            label="Solid Background Color (HEX / RGB)"
            value={bg.color || '#0B1120'}
            showRgbSliders
            onChange={(hex) => handleColorPicked(hex, (c) => onUpdateBackground({ color: c }))}
            recentColors={recentColors}
            brandColors={brandColors}
          />
        )}

        {bg.kind === 'gradient' && (
          <div className="space-y-3">
            <ColorControl
              label="Gradient Start"
              value={bg.gradientFrom || '#0F172A'}
              onChange={(hex) =>
                handleColorPicked(hex, (c) => onUpdateBackground({ gradientFrom: c }))
              }
              recentColors={recentColors}
              brandColors={brandColors}
            />
            <ColorControl
              label="Gradient Midpoint (Optional)"
              value={bg.gradientVia || 'transparent'}
              allowTransparent
              onChange={(hex) =>
                handleColorPicked(hex, (c) =>
                  onUpdateBackground({ gradientVia: c === 'transparent' ? '' : c })
                )
              }
              recentColors={recentColors}
              brandColors={brandColors}
            />
            <ColorControl
              label="Gradient End"
              value={bg.gradientTo || '#082F49'}
              onChange={(hex) =>
                handleColorPicked(hex, (c) => onUpdateBackground({ gradientTo: c }))
              }
              recentColors={recentColors}
              brandColors={brandColors}
            />
            <div>
              <div className="flex justify-between text-[11px] text-[var(--cf-text-muted)] mb-1">
                <span>Gradient Angle</span>
                <span className="font-mono text-[var(--cf-text-secondary)]">{bg.gradientAngle ?? 135}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={bg.gradientAngle ?? 135}
                onChange={(e) => onUpdateBackground({ gradientAngle: Number(e.target.value) })}
                className="w-full accent-cyan-500"
              />
            </div>
          </div>
        )}

        {bg.kind === 'image' && (
          <div className="space-y-2.5">
            <input
              ref={bgImgUploadRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleBgImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => bgImgUploadRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/15 text-xs font-semibold text-cyan-700 dark:text-cyan-300 cursor-pointer transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Background Image
            </button>
            {imageMediaAssets.length > 0 && (
              <select
                value={bg.mediaAssetId || ''}
                onChange={(e) => {
                  const found = imageMediaAssets.find((m) => m.id === e.target.value);
                  if (found?.previewUrl) {
                    onUpdateBackground({
                      kind: 'image',
                      imageUrl: found.previewUrl,
                      mediaAssetId: found.id,
                    });
                  }
                }}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              >
                <option value="">Or choose from Media Library...</option>
                {imageMediaAssets.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-2 gap-2">
              <select
                value={bg.imageFit || 'cover'}
                onChange={(e) =>
                  onUpdateBackground({ imageFit: e.target.value as 'cover' | 'contain' | 'fill' })
                }
                className="px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
              >
                <option value="cover">Cover</option>
                <option value="contain">Contain</option>
                <option value="fill">Fill</option>
              </select>
              <div>
                <span className="text-[10px] text-[var(--cf-text-muted)]">Scale ({Math.round((bg.imageScale || 1) * 100)}%)</span>
                <input
                  type="range"
                  min={60}
                  max={200}
                  value={Math.round((bg.imageScale || 1) * 100)}
                  onChange={(e) => onUpdateBackground({ imageScale: Number(e.target.value) / 100 })}
                  className="w-full accent-cyan-500"
                />
              </div>
            </div>
          </div>
        )}

        {bg.kind === 'transparent' && (
          <p className="text-xs text-[var(--cf-text-muted)] leading-relaxed">
            Transparent background is active. Export as PNG or SVG to preserve alpha transparency.
          </p>
        )}
      </section>

      {/* Custom Saved Color Palettes */}
      <section className="space-y-2.5 border-t border-[var(--cf-border-subtle)] pt-3">
        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
          Saved Color Palettes
        </p>
        <div className="space-y-1.5 max-h-40 overflow-y-auto pe-1">
          {colorPalettes.map((pal) => (
            <div
              key={pal.id}
              className="flex items-center justify-between gap-2 p-2 rounded-xl border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:border-[var(--cf-border-strong)] transition-colors"
            >
              <button
                type="button"
                onClick={() => {
                  onUpdateBackground({
                    kind: 'gradient',
                    gradientFrom: pal.colors[0] || '#0F172A',
                    gradientVia: pal.colors[1] || '#1E1B4B',
                    gradientTo: pal.colors[2] || '#082F49',
                  });
                }}
                className="flex-1 text-start cursor-pointer min-w-0"
              >
                <span className="text-[11px] font-medium text-[var(--cf-text-primary)] block truncate">{pal.name}</span>
                <div className="flex gap-1 mt-1">
                  {pal.colors.slice(0, 6).map((c, idx) => (
                    <span
                      key={`${pal.id}-${idx}`}
                      className="w-4 h-4 rounded-xs border border-[var(--cf-border-strong)]"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onDeleteColorPalette(pal.id)}
                title="Delete palette"
                aria-label={`Delete palette ${pal.name}`}
                className="p-1 text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newPaletteName}
            onChange={(e) => setNewPaletteName(e.target.value)}
            placeholder="Save current colors as..."
            className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
          />
          <button
            type="button"
            onClick={() => {
              const name = newPaletteName.trim();
              if (!name) return;
              const extracted = Array.from(
                new Set(
                  [
                    bg.color,
                    bg.gradientFrom,
                    bg.gradientVia,
                    bg.gradientTo,
                    ...design.elements.map((e) => e.color || e.fillColor || e.accentColor || ''),
                  ].filter((c): c is string => Boolean(c && isValidHexColor(c)))
                )
              ).slice(0, 6);
              onCreateColorPalette({
                id: createDesignId('pal'),
                name,
                colors: extracted.length >= 2 ? extracted : ['#0F172A', '#1E1B4B', '#22D3EE', '#F8FAFC'],
                createdAt: new Date().toISOString().slice(0, 10),
              });
              setNewPaletteName('');
              onNotify('Palette saved', `Saved "${name}" to your color palettes.`, 'success');
            }}
            className="p-2 rounded-lg bg-[var(--cf-primary)] text-white hover:bg-[var(--cf-primary-hover)] cursor-pointer transition-colors"
            title="Save palette"
            aria-label="Save palette"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Design Metadata & Organization */}
      <section className="space-y-2.5 border-t border-[var(--cf-border-subtle)] pt-3">
        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--cf-text-muted)]">
          Organization & Metadata
        </p>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[var(--cf-text-muted)] mb-1">Status</label>
            <select
              value={design.status}
              onChange={(e) => onUpdateDesign({ status: e.target.value as DesignStatus })}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            >
              <option value="draft">Draft</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-[var(--cf-text-muted)] mb-1">Language</label>
            <select
              value={design.language}
              onChange={(e) => onUpdateDesign({ language: e.target.value as ContentLanguage })}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            >
              <option value="English">English</option>
              <option value="Arabic">Arabic (عربي)</option>
              <option value="Spanish">Spanish</option>
              <option value="French">French</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[var(--cf-text-muted)] mb-1">Category</label>
            <select
              value={design.category}
              onChange={(e) => onUpdateDesign({ category: e.target.value as DesignCategory })}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            >
              {DESIGN_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] text-[var(--cf-text-muted)] mb-1">Collection</label>
            <select
              value={design.collectionId || ''}
              onChange={(e) => onUpdateDesign({ collectionId: e.target.value || null })}
              className="w-full px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
            >
              <option value="">None</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] text-[var(--cf-text-muted)] mb-1">Platform</label>
          <select
            value={design.platform}
            onChange={(e) => onUpdateDesign({ platform: e.target.value as ContentPlatform })}
            className="w-full px-2 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] focus:outline-none focus:border-[var(--cf-primary)]"
          >
            <option value="YouTube">YouTube</option>
            <option value="Instagram">Instagram</option>
            <option value="TikTok">TikTok</option>
            <option value="LinkedIn">LinkedIn</option>
            <option value="X / Twitter">X / Twitter</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] text-[var(--cf-text-muted)] mb-1">Tags</label>
          <div className="flex flex-wrap gap-1 mb-1.5">
            {design.tags.map((tag, idx) => (
              <span
                key={`${tag}-${idx}`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--cf-bg-inset)] border border-[var(--cf-border-subtle)] text-[11px] text-[var(--cf-text-secondary)]"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDesign({ tags: design.tags.filter((t) => t !== tag) })
                  }
                  aria-label={`Remove tag ${tag}`}
                  className="text-[var(--cf-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const cleaned = tagDraft.trim().replace(/^#/, '');
                  if (cleaned && !design.tags.includes(cleaned)) {
                    onUpdateDesign({ tags: [...design.tags, cleaned] });
                  }
                  setTagDraft('');
                }
              }}
              placeholder="Add tag & press Enter"
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cf-bg-inset)] border border-[var(--cf-border-strong)] text-xs text-[var(--cf-text-primary)] placeholder:text-[var(--cf-text-muted)] focus:outline-none focus:border-[var(--cf-primary)]"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
