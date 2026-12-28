import type {
  DesignCanvasBackground,
  DesignElement,
  DesignProject,
} from '../types/creatorflow';
import {
  buildPolygonPoints,
  buildStarPoints,
  containsArabicText,
  DEFAULT_IMAGE_FILTERS,
  DESIGN_ICON_PATHS,
  getFontCssStack,
  isValidHexColor,
  resolveTextDirection,
} from './designStudioUtils';

export interface DesignCanvasRenderOptions {
  transparentBackground?: boolean;
  scale?: number;
  fallbackBackgroundColor?: string;
}

const loadedImageCache = new Map<string, Promise<HTMLImageElement | null>>();

export function isSafeImageUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return true;
  }
  if (/^blob:/i.test(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return false;
}

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  if (!isSafeImageUrl(src)) return Promise.resolve(null);
  const existing = loadedImageCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  loadedImageCache.set(src, promise);
  return promise;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.max(0, Math.min(radius, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  bg: DesignCanvasBackground,
  width: number,
  height: number,
  bgImage: HTMLImageElement | null,
  options: DesignCanvasRenderOptions
): void {
  if (bg.kind === 'transparent') {
    if (!options.transparentBackground && options.fallbackBackgroundColor) {
      ctx.fillStyle = options.fallbackBackgroundColor;
      ctx.fillRect(0, 0, width, height);
    }
    return;
  }

  if (bg.kind === 'solid') {
    ctx.fillStyle = bg.color || '#0B1120';
    ctx.fillRect(0, 0, width, height);
    return;
  }

  if (bg.kind === 'gradient') {
    const rad = ((bg.gradientAngle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const len = Math.hypot(width, height) / 2;
    const x0 = cx - Math.cos(rad) * len;
    const y0 = cy - Math.sin(rad) * len;
    const x1 = cx + Math.cos(rad) * len;
    const y1 = cy + Math.sin(rad) * len;
    const grad = ctx.createLinearGradient(x0, y0, x1, y1);
    grad.addColorStop(0, bg.gradientFrom || '#0F172A');
    if (bg.gradientVia) {
      grad.addColorStop(0.5, bg.gradientVia);
    }
    grad.addColorStop(1, bg.gradientTo || '#082F49');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    return;
  }

  // Image background
  ctx.fillStyle = bg.color || '#0B1120';
  ctx.fillRect(0, 0, width, height);
  if (bgImage && bgImage.naturalWidth > 0 && bgImage.naturalHeight > 0) {
    const scale = Math.max(0.5, Math.min(2.5, bg.imageScale || 1));
    const offsetX = ((bg.imageOffsetX || 0) / 100) * width;
    const offsetY = ((bg.imageOffsetY || 0) / 100) * height;
    const imgRatio = bgImage.naturalWidth / bgImage.naturalHeight;
    const canvasRatio = width / height;

    let dw = width;
    let dh = height;
    if (bg.imageFit === 'cover') {
      if (imgRatio > canvasRatio) {
        dh = height;
        dw = dh * imgRatio;
      } else {
        dw = width;
        dh = dw / imgRatio;
      }
    } else if (bg.imageFit === 'contain') {
      if (imgRatio > canvasRatio) {
        dw = width;
        dh = dw / imgRatio;
      } else {
        dh = height;
        dw = dh * imgRatio;
      }
    }
    dw *= scale;
    dh *= scale;
    const dx = (width - dw) / 2 + offsetX;
    const dy = (height - dh) / 2 + offsetY;
    ctx.drawImage(bgImage, dx, dy, dw, dh);
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : [''];
}

function drawShapeElement(ctx: CanvasRenderingContext2D, el: DesignElement): void {
  const w = el.width;
  const h = el.height;
  const x = -w / 2;
  const y = -h / 2;
  const fill = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : '';
  const stroke = el.strokeColor && el.strokeColor !== 'transparent' ? el.strokeColor : '';
  const strokeW = Math.max(0, el.strokeWidth ?? 0);

  ctx.lineWidth = strokeW;
  ctx.strokeStyle = stroke || 'transparent';
  ctx.fillStyle = fill || 'transparent';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (el.shapeKind || 'rect') {
    case 'rect':
      if (fill) ctx.fillRect(x, y, w, h);
      if (stroke && strokeW > 0) ctx.strokeRect(x, y, w, h);
      break;
    case 'rounded-rect':
      drawRoundedRectPath(ctx, x, y, w, h, el.cornerRadius ?? 18);
      if (fill) ctx.fill();
      if (stroke && strokeW > 0) ctx.stroke();
      break;
    case 'circle': {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke && strokeW > 0) ctx.stroke();
      break;
    }
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke && strokeW > 0) ctx.stroke();
      break;
    case 'line':
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + w, 0);
      ctx.strokeStyle = stroke || fill || '#22D3EE';
      ctx.lineWidth = Math.max(2, strokeW || h);
      ctx.stroke();
      break;
    case 'arrow': {
      const headLen = Math.min(w * 0.35, Math.max(18, h * 0.9));
      const color = stroke || fill || '#22D3EE';
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = Math.max(3, strokeW || 6);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + w - headLen * 0.7, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + w, 0);
      ctx.lineTo(x + w - headLen, -headLen * 0.55);
      ctx.lineTo(x + w - headLen, headLen * 0.55);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'polygon': {
      const pts = buildPolygonPoints(0, 0, w / 2, h / 2, el.polygonSides || 6);
      ctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke && strokeW > 0) ctx.stroke();
      break;
    }
    case 'star': {
      const pts = buildStarPoints(0, 0, w / 2, h / 2, el.polygonSides || 5);
      ctx.beginPath();
      pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.closePath();
      if (fill) ctx.fill();
      if (stroke && strokeW > 0) ctx.stroke();
      break;
    }
  }
}

function drawFrameElement(ctx: CanvasRenderingContext2D, el: DesignElement): void {
  const w = el.width;
  const h = el.height;
  const x = -w / 2;
  const y = -h / 2;
  const accent = el.accentColor || '#22D3EE';
  const sw = Math.max(2, el.strokeWidth ?? 3);

  ctx.strokeStyle = accent;
  ctx.lineWidth = sw;

  switch (el.frameStyle || 'accent-border') {
    case 'accent-border':
      drawRoundedRectPath(ctx, x, y, w, h, el.cornerRadius ?? 24);
      ctx.stroke();
      break;
    case 'corner-brackets': {
      const len = Math.min(w, h) * 0.14;
      ctx.beginPath();
      // Top-left
      ctx.moveTo(x, y + len);
      ctx.lineTo(x, y);
      ctx.lineTo(x + len, y);
      // Top-right
      ctx.moveTo(x + w - len, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + len);
      // Bottom-right
      ctx.moveTo(x + w, y + h - len);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w - len, y + h);
      // Bottom-left
      ctx.moveTo(x + len, y + h);
      ctx.lineTo(x, y + h);
      ctx.lineTo(x, y + h - len);
      ctx.stroke();
      break;
    }
    case 'browser-window': {
      const barH = Math.max(36, Math.min(54, h * 0.1));
      drawRoundedRectPath(ctx, x, y, w, h, 20);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y + barH);
      ctx.lineTo(x + w, y + barH);
      ctx.stroke();
      const dotColors = ['#F43F5E', '#F59E0B', '#10B981'];
      dotColors.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x + 24 + i * 22, y + barH / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }
    case 'phone-bezel': {
      drawRoundedRectPath(ctx, x, y, w, h, 42);
      ctx.fillStyle = 'rgba(9, 14, 27, 0.65)';
      ctx.fill();
      ctx.stroke();
      // Top speaker notch
      drawRoundedRectPath(ctx, -w * 0.16, y + 14, w * 0.32, 14, 7);
      ctx.fillStyle = accent;
      ctx.fill();
      break;
    }
    case 'polaroid': {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#CBD5E1';
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(x + w * 0.06, y + h * 0.06, w * 0.88, h * 0.72);
      break;
    }
  }
}

function drawIconElement(ctx: CanvasRenderingContext2D, el: DesignElement): void {
  const spec = DESIGN_ICON_PATHS[el.iconId || 'spark'] || DESIGN_ICON_PATHS.spark;
  ctx.save();
  ctx.translate(-el.width / 2, -el.height / 2);
  ctx.scale(el.width / 24, el.height / 24);
  const path = new Path2D(spec.path);
  const color = el.fillColor || el.accentColor || '#22D3EE';
  if (el.iconId === 'arrow-up-right') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(path);
  } else {
    ctx.fillStyle = color;
    ctx.fill(path, spec.fillRule || 'nonzero');
  }
  ctx.restore();
}

function drawStickerElement(ctx: CanvasRenderingContext2D, el: DesignElement): void {
  const w = el.width;
  const h = el.height;
  const x = -w / 2;
  const y = -h / 2;
  drawRoundedRectPath(ctx, x, y, w, h, el.cornerRadius ?? 16);
  ctx.fillStyle = el.fillColor || '#22D3EE';
  ctx.fill();
  if (el.strokeColor && (el.strokeWidth ?? 0) > 0) {
    ctx.strokeStyle = el.strokeColor;
    ctx.lineWidth = el.strokeWidth || 2;
    ctx.stroke();
  }

  const label = el.stickerText || el.text || 'BADGE';
  const dir = resolveTextDirection({ text: label, textDirection: el.textDirection });
  const fontSize = el.fontSize || Math.max(16, Math.round(h * 0.38));
  ctx.font = `${el.fontWeight || 700} ${fontSize}px ${getFontCssStack(el.fontFamily)}`;
  ctx.fillStyle = el.color || '#060913';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = dir;
  ctx.fillText(label, 0, 1, w - 24);
}

function drawTextElement(ctx: CanvasRenderingContext2D, el: DesignElement): void {
  const w = el.width;
  const h = el.height;
  const x = -w / 2;
  const y = -h / 2;
  const text = el.text || '';
  const dir = resolveTextDirection(el);
  const isRtl = dir === 'rtl' || containsArabicText(text);
  const pad = Math.max(0, el.textBackgroundPadding ?? 0);

  if (el.textBackgroundColor && el.textBackgroundColor !== 'transparent') {
    drawRoundedRectPath(ctx, x, y, w, h, el.textBackgroundRadius ?? 12);
    ctx.fillStyle = el.textBackgroundColor;
    ctx.fill();
  }

  const fontSize = Math.max(10, el.fontSize || 42);
  const fontWeight = el.fontWeight || 700;
  const fontStyle = el.italic ? 'italic ' : '';
  ctx.font = `${fontStyle}${fontWeight} ${fontSize}px ${getFontCssStack(el.fontFamily)}`;
  ctx.direction = dir;
  ctx.textBaseline = 'top';

  const align = el.textAlign || (isRtl ? 'right' : 'left');
  ctx.textAlign = align;

  const innerW = Math.max(20, w - pad * 2);
  const lines = wrapTextLines(ctx, text, innerW);
  const lineHeightPx = fontSize * (el.lineHeight || 1.25);

  if (el.textShadowEnabled) {
    ctx.shadowColor = el.textShadowColor || 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = el.textShadowBlur ?? 14;
    ctx.shadowOffsetX = el.textShadowOffsetX ?? 0;
    ctx.shadowOffsetY = el.textShadowOffsetY ?? 4;
  }

  const anchorX =
    align === 'center' ? 0 : align === 'right' ? x + w - pad : x + pad;

  lines.forEach((line, idx) => {
    const lineY = y + pad + idx * lineHeightPx;
    if ((el.textStrokeWidth ?? 0) > 0 && el.textStrokeColor) {
      ctx.strokeStyle = el.textStrokeColor;
      ctx.lineWidth = el.textStrokeWidth || 2;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, anchorX, lineY);
    }
    ctx.fillStyle = el.color || '#FFFFFF';
    ctx.fillText(line, anchorX, lineY);

    if (el.underline && line.trim()) {
      const m = ctx.measureText(line);
      const uw = m.width;
      const ux =
        align === 'center'
          ? anchorX - uw / 2
          : align === 'right'
            ? anchorX - uw
            : anchorX;
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = el.color || '#FFFFFF';
      ctx.fillRect(ux, lineY + fontSize * 1.02, uw, Math.max(2, fontSize * 0.06));
      ctx.restore();
    }
  });
}

function drawImageElement(
  ctx: CanvasRenderingContext2D,
  el: DesignElement,
  img: HTMLImageElement | null
): void {
  const w = el.width;
  const h = el.height;
  const x = -w / 2;
  const y = -h / 2;

  ctx.save();
  if ((el.cornerRadius ?? 0) > 0) {
    drawRoundedRectPath(ctx, x, y, w, h, el.cornerRadius || 0);
    ctx.clip();
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
  }

  if (el.flipX || el.flipY) {
    ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
  }

  const f = { ...DEFAULT_IMAGE_FILTERS, ...(el.filters || {}) };
  ctx.filter = `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%) grayscale(${f.grayscale}%) blur(${f.blur}px)`;

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const cropX = Math.max(0, Math.min(0.95, el.cropX ?? 0));
    const cropY = Math.max(0, Math.min(0.95, el.cropY ?? 0));
    const cropW = Math.max(0.05, Math.min(1 - cropX, el.cropWidth ?? 1));
    const cropH = Math.max(0.05, Math.min(1 - cropY, el.cropHeight ?? 1));

    const sx = cropX * img.naturalWidth;
    const sy = cropY * img.naturalHeight;
    const sw = cropW * img.naturalWidth;
    const sh = cropH * img.naturalHeight;

    const srcRatio = sw / Math.max(1, sh);
    const dstRatio = w / Math.max(1, h);

    if (el.fitMode === 'contain') {
      let dw = w;
      let dh = h;
      if (srcRatio > dstRatio) {
        dh = w / srcRatio;
      } else {
        dw = h * srcRatio;
      }
      ctx.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
    } else if (el.fitMode === 'fill') {
      ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    } else {
      // cover (default)
      let drawSx = sx;
      let drawSy = sy;
      let drawSw = sw;
      let drawSh = sh;
      if (srcRatio > dstRatio) {
        drawSw = sh * dstRatio;
        drawSx = sx + (sw - drawSw) / 2;
      } else {
        drawSh = sw / dstRatio;
        drawSy = sy + (sh - drawSh) / 2;
      }
      ctx.drawImage(img, drawSx, drawSy, drawSw, drawSh, x, y, w, h);
    }
  } else {
    // Clean visual placeholder if image URL is missing/unavailable
    ctx.filter = 'none';
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${Math.max(16, Math.min(28, Math.round(w * 0.06)))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.name || 'Image Layer', 0, 0, w - 24);
  }

  ctx.restore();
}

export async function renderDesignToCanvas(
  design: DesignProject,
  options: DesignCanvasRenderOptions = {}
): Promise<HTMLCanvasElement> {
  const scale = Math.max(0.1, Math.min(2, options.scale ?? 1));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(design.width * scale));
  canvas.height = Math.max(1, Math.round(design.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser Canvas 2D rendering context is unavailable.');
  }

  // Wait briefly for loaded webfonts so exports use the actual chosen typography
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 350)),
    ]);
  }

  const imageMap = new Map<string, HTMLImageElement | null>();
  const urlsToLoad = new Set<string>();
  if (design.background.kind === 'image' && design.background.imageUrl) {
    urlsToLoad.add(design.background.imageUrl);
  }
  for (const el of design.elements) {
    if (el.visible && el.type === 'image' && el.imageUrl) {
      urlsToLoad.add(el.imageUrl);
    }
  }

  await Promise.all(
    Array.from(urlsToLoad).map(async (url) => {
      imageMap.set(url, await loadImageElement(url));
    })
  );

  ctx.save();
  ctx.scale(scale, scale);

  const bgImg =
    design.background.kind === 'image' && design.background.imageUrl
      ? imageMap.get(design.background.imageUrl) ?? null
      : null;
  drawBackground(ctx, design.background, design.width, design.height, bgImg, options);

  for (const el of design.elements) {
    if (!el.visible || el.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));
    ctx.translate(el.x + el.width / 2, el.y + el.height / 2);
    if (el.rotation) {
      ctx.rotate((el.rotation * Math.PI) / 180);
    }

    switch (el.type) {
      case 'shape':
        drawShapeElement(ctx, el);
        break;
      case 'frame':
        drawFrameElement(ctx, el);
        break;
      case 'icon':
        drawIconElement(ctx, el);
        break;
      case 'sticker':
        drawStickerElement(ctx, el);
        break;
      case 'text':
        drawTextElement(ctx, el);
        break;
      case 'image':
        drawImageElement(ctx, el, el.imageUrl ? imageMap.get(el.imageUrl) ?? null : null);
        break;
    }

    ctx.restore();
  }

  ctx.restore();
  return canvas;
}

export async function renderDesignThumbnailDataUrl(
  design: DesignProject,
  maxDimension = 360
): Promise<string> {
  const scale = Math.min(1, maxDimension / Math.max(design.width, design.height));
  const canvas = await renderDesignToCanvas(design, {
    scale,
    transparentBackground: false,
    fallbackBackgroundColor: '#0B1120',
  });
  return canvas.toDataURL('image/jpeg', 0.82);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to encode ${mimeType} export blob.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

export async function exportDesignToPngBlob(
  design: DesignProject,
  options?: { transparentBackground?: boolean; scale?: number }
): Promise<Blob> {
  const canvas = await renderDesignToCanvas(design, {
    transparentBackground: options?.transparentBackground ?? design.background.kind === 'transparent',
    scale: options?.scale ?? 1,
    fallbackBackgroundColor: '#0B1120',
  });
  return canvasToBlob(canvas, 'image/png');
}

export async function exportDesignToJpgBlob(
  design: DesignProject,
  options?: { quality?: number; fallbackBackgroundColor?: string; scale?: number }
): Promise<Blob> {
  const quality = Math.max(0.5, Math.min(1, options?.quality ?? 0.92));
  const canvas = await renderDesignToCanvas(design, {
    transparentBackground: false,
    fallbackBackgroundColor: options?.fallbackBackgroundColor || '#0B1120',
    scale: options?.scale ?? 1,
  });
  return canvasToBlob(canvas, 'image/jpeg', quality);
}

// ---------------- Sanitized Vector SVG Export ----------------

function escapeXml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeSvgColor(value: string | undefined, fallback = 'none'): string {
  if (!value || value === 'transparent') return 'none';
  const trimmed = value.trim();
  if (isValidHexColor(trimmed)) return trimmed;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function safeSvgNum(val: number | undefined, fallback = 0): number {
  return Number.isFinite(val) ? Number(Number(val).toFixed(2)) : fallback;
}

export function renderDesignToSanitizedSvg(
  design: DesignProject,
  options?: { transparentBackground?: boolean }
): string {
  const w = Math.max(120, Math.min(4096, Math.round(design.width)));
  const h = Math.max(120, Math.min(4096, Math.round(design.height)));
  const defs: string[] = [];
  const body: string[] = [];

  // Background
  const bg = design.background;
  if (bg.kind === 'solid') {
    body.push(`<rect width="${w}" height="${h}" fill="${safeSvgColor(bg.color, '#0B1120')}" />`);
  } else if (bg.kind === 'gradient') {
    const angle = safeSvgNum(bg.gradientAngle, 135);
    const rad = ((angle - 90) * Math.PI) / 180;
    const x1 = safeSvgNum(50 - Math.cos(rad) * 50);
    const y1 = safeSvgNum(50 - Math.sin(rad) * 50);
    const x2 = safeSvgNum(50 + Math.cos(rad) * 50);
    const y2 = safeSvgNum(50 + Math.sin(rad) * 50);
    defs.push(
      `<linearGradient id="cf-bg-grad" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">` +
        `<stop offset="0%" stop-color="${safeSvgColor(bg.gradientFrom, '#0F172A')}" />` +
        (bg.gradientVia
          ? `<stop offset="50%" stop-color="${safeSvgColor(bg.gradientVia, '#1E1B4B')}" />`
          : '') +
        `<stop offset="100%" stop-color="${safeSvgColor(bg.gradientTo, '#082F49')}" />` +
        `</linearGradient>`
    );
    body.push(`<rect width="${w}" height="${h}" fill="url(#cf-bg-grad)" />`);
  } else if (bg.kind === 'image' && bg.imageUrl && isSafeImageUrl(bg.imageUrl)) {
    body.push(`<rect width="${w}" height="${h}" fill="${safeSvgColor(bg.color, '#0B1120')}" />`);
    const preserve =
      bg.imageFit === 'contain'
        ? 'xMidYMid meet'
        : bg.imageFit === 'fill'
          ? 'none'
          : 'xMidYMid slice';
    body.push(
      `<image href="${escapeXml(bg.imageUrl)}" width="${w}" height="${h}" preserveAspectRatio="${preserve}" />`
    );
  } else if (!options?.transparentBackground && bg.kind !== 'transparent') {
    body.push(`<rect width="${w}" height="${h}" fill="#0B1120" />`);
  }

  // Elements in exact bottom-to-top stacking order
  design.elements.forEach((el, idx) => {
    if (!el.visible || el.opacity <= 0) return;
    const cx = safeSvgNum(el.x + el.width / 2);
    const cy = safeSvgNum(el.y + el.height / 2);
    const rot = safeSvgNum(el.rotation, 0);
    const op = safeSvgNum(Math.max(0, Math.min(1, el.opacity)), 1);
    const transform = rot ? ` transform="rotate(${rot} ${cx} ${cy})"` : '';
    const x = safeSvgNum(el.x);
    const y = safeSvgNum(el.y);
    const ew = safeSvgNum(el.width);
    const eh = safeSvgNum(el.height);

    const inner: string[] = [];

    if (el.type === 'shape') {
      const fill = safeSvgColor(el.fillColor, 'none');
      const stroke = safeSvgColor(el.strokeColor, 'none');
      const sw = safeSvgNum(el.strokeWidth, 0);
      switch (el.shapeKind || 'rect') {
        case 'rect':
          inner.push(`<rect x="${x}" y="${y}" width="${ew}" height="${eh}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`);
          break;
        case 'rounded-rect':
          inner.push(`<rect x="${x}" y="${y}" width="${ew}" height="${eh}" rx="${safeSvgNum(el.cornerRadius, 18)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`);
          break;
        case 'circle': {
          const r = safeSvgNum(Math.min(ew, eh) / 2);
          inner.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`);
          break;
        }
        case 'ellipse':
          inner.push(`<ellipse cx="${cx}" cy="${cy}" rx="${safeSvgNum(ew / 2)}" ry="${safeSvgNum(eh / 2)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`);
          break;
        case 'line':
          inner.push(`<line x1="${x}" y1="${cy}" x2="${safeSvgNum(x + ew)}" y2="${cy}" stroke="${safeSvgColor(el.strokeColor || el.fillColor, '#22D3EE')}" stroke-width="${Math.max(2, sw || eh)}" stroke-linecap="round" />`);
          break;
        case 'arrow': {
          const col = safeSvgColor(el.strokeColor || el.fillColor, '#22D3EE');
          const headLen = Math.min(ew * 0.35, Math.max(18, eh * 0.9));
          inner.push(`<line x1="${x}" y1="${cy}" x2="${safeSvgNum(x + ew - headLen * 0.7)}" y2="${cy}" stroke="${col}" stroke-width="${Math.max(3, sw || 6)}" stroke-linecap="round" />`);
          inner.push(`<polygon points="${safeSvgNum(x + ew)},${cy} ${safeSvgNum(x + ew - headLen)},${safeSvgNum(cy - headLen * 0.55)} ${safeSvgNum(x + ew - headLen)},${safeSvgNum(cy + headLen * 0.55)}" fill="${col}" />`);
          break;
        }
        case 'polygon': {
          const pts = buildPolygonPoints(cx, cy, ew / 2, eh / 2, el.polygonSides || 6)
            .map((p) => `${safeSvgNum(p.x)},${safeSvgNum(p.y)}`)
            .join(' ');
          inner.push(`<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`);
          break;
        }
        case 'star': {
          const pts = buildStarPoints(cx, cy, ew / 2, eh / 2, el.polygonSides || 5)
            .map((p) => `${safeSvgNum(p.x)},${safeSvgNum(p.y)}`)
            .join(' ');
          inner.push(`<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" />`);
          break;
        }
      }
    } else if (el.type === 'frame') {
      const accent = safeSvgColor(el.accentColor, '#22D3EE');
      const sw = Math.max(2, safeSvgNum(el.strokeWidth, 3));
      if (el.frameStyle === 'corner-brackets') {
        const len = safeSvgNum(Math.min(ew, eh) * 0.14);
        const d = `M ${x} ${safeSvgNum(y + len)} L ${x} ${y} L ${safeSvgNum(x + len)} ${y} M ${safeSvgNum(x + ew - len)} ${y} L ${safeSvgNum(x + ew)} ${y} L ${safeSvgNum(x + ew)} ${safeSvgNum(y + len)} M ${safeSvgNum(x + ew)} ${safeSvgNum(y + eh - len)} L ${safeSvgNum(x + ew)} ${safeSvgNum(y + eh)} L ${safeSvgNum(x + ew - len)} ${safeSvgNum(y + eh)} M ${safeSvgNum(x + len)} ${safeSvgNum(y + eh)} L ${x} ${safeSvgNum(y + eh)} L ${x} ${safeSvgNum(y + eh - len)}`;
        inner.push(`<path d="${d}" fill="none" stroke="${accent}" stroke-width="${sw}" stroke-linecap="round" />`);
      } else {
        inner.push(`<rect x="${x}" y="${y}" width="${ew}" height="${eh}" rx="${safeSvgNum(el.cornerRadius, 24)}" fill="${el.frameStyle === 'browser-window' ? 'rgba(15,23,42,0.72)' : 'none'}" stroke="${accent}" stroke-width="${sw}" />`);
      }
    } else if (el.type === 'icon') {
      const spec = DESIGN_ICON_PATHS[el.iconId || 'spark'] || DESIGN_ICON_PATHS.spark;
      const col = safeSvgColor(el.fillColor || el.accentColor, '#22D3EE');
      const sx = safeSvgNum(ew / 24, 1);
      const sy = safeSvgNum(eh / 24, 1);
      if (el.iconId === 'arrow-up-right') {
        inner.push(`<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="${spec.path}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></g>`);
      } else {
        inner.push(`<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="${spec.path}" fill="${col}" fill-rule="${spec.fillRule || 'nonzero'}" /></g>`);
      }
    } else if (el.type === 'sticker') {
      const bgCol = safeSvgColor(el.fillColor, '#22D3EE');
      const txtCol = safeSvgColor(el.color, '#060913');
      const fs = safeSvgNum(el.fontSize || Math.max(16, Math.round(eh * 0.38)));
      const label = escapeXml(el.stickerText || el.text || 'BADGE');
      const dir = resolveTextDirection({ text: el.stickerText, textDirection: el.textDirection });
      inner.push(`<rect x="${x}" y="${y}" width="${ew}" height="${eh}" rx="${safeSvgNum(el.cornerRadius, 16)}" fill="${bgCol}" />`);
      inner.push(`<text x="${cx}" y="${cy}" fill="${txtCol}" font-family="${escapeXml(getFontCssStack(el.fontFamily))}" font-size="${fs}" font-weight="${el.fontWeight || 700}" text-anchor="middle" dominant-baseline="central" direction="${dir}">${label}</text>`);
    } else if (el.type === 'text') {
      const pad = safeSvgNum(el.textBackgroundPadding, 0);
      if (el.textBackgroundColor && el.textBackgroundColor !== 'transparent') {
        inner.push(`<rect x="${x}" y="${y}" width="${ew}" height="${eh}" rx="${safeSvgNum(el.textBackgroundRadius, 12)}" fill="${safeSvgColor(el.textBackgroundColor, 'none')}" />`);
      }
      const fs = Math.max(10, safeSvgNum(el.fontSize, 42));
      const lh = fs * (el.lineHeight || 1.25);
      const dir = resolveTextDirection(el);
      const align = el.textAlign || (dir === 'rtl' ? 'right' : 'left');
      const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
      const tx = align === 'center' ? cx : align === 'right' ? safeSvgNum(x + ew - pad) : safeSvgNum(x + pad);
      const rawLines = (el.text || '').split('\n');
      const tspans = rawLines
        .map((line, lineIdx) => {
          const ly = safeSvgNum(y + pad + fs * 0.9 + lineIdx * lh);
          return `<tspan x="${tx}" y="${ly}">${escapeXml(line || ' ')}</tspan>`;
        })
        .join('');
      const strokeAttr =
        (el.textStrokeWidth ?? 0) > 0 && el.textStrokeColor
          ? ` stroke="${safeSvgColor(el.textStrokeColor, 'none')}" stroke-width="${safeSvgNum(el.textStrokeWidth, 0)}" paint-order="stroke"`
          : '';
      const decAttr = el.underline ? ' text-decoration="underline"' : '';
      const styleAttr = el.italic ? ' font-style="italic"' : '';
      inner.push(
        `<text fill="${safeSvgColor(el.color, '#FFFFFF')}" font-family="${escapeXml(getFontCssStack(el.fontFamily))}" font-size="${fs}" font-weight="${el.fontWeight || 700}" text-anchor="${anchor}" direction="${dir}"${styleAttr}${decAttr}${strokeAttr}>${tspans}</text>`
      );
    } else if (el.type === 'image' && el.imageUrl && isSafeImageUrl(el.imageUrl)) {
      const clipId = `cf-img-clip-${idx}`;
      defs.push(
        `<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${ew}" height="${eh}" rx="${safeSvgNum(el.cornerRadius, 0)}" /></clipPath>`
      );
      const preserve =
        el.fitMode === 'contain'
          ? 'xMidYMid meet'
          : el.fitMode === 'fill'
            ? 'none'
            : 'xMidYMid slice';
      inner.push(
        `<image href="${escapeXml(el.imageUrl)}" x="${x}" y="${y}" width="${ew}" height="${eh}" preserveAspectRatio="${preserve}" clip-path="url(#${clipId})" />`
      );
    }

    if (inner.length > 0) {
      body.push(`<g opacity="${op}"${transform}>${inner.join('')}</g>`);
    }
  });

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
    defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '',
    ...body,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');
}

// ---------------- Reliable Single-Page PDF 1.4 Binary Export ----------------

/**
 * Generates a valid, self-contained single-page PDF 1.4 file embedding raw JPEG bytes
 * with exact page dimensions matching the canvas aspect ratio and accurate xref byte offsets.
 */
export function buildPdfFromJpegBytes(
  jpegBytes: Uint8Array,
  widthPx: number,
  heightPx: number
): Uint8Array {
  // Convert pixels to PDF points at 72 DPI (bounded cleanly for print/viewers)
  const pageW = Math.max(72, Number((widthPx * 0.75).toFixed(2)));
  const pageH = Math.max(72, Number((heightPx * 0.75).toFixed(2)));
  const encoder = new TextEncoder();

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0]; // Object 0 is free head
  let cursor = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    cursor += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encoder.encode(str));

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  offsets.push(cursor);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(cursor);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(cursor);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode JPEG)
  offsets.push(cursor);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.round(widthPx)} /Height ${Math.round(heightPx)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Content stream placing image full-bleed on page
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(cursor);
  pushStr(
    `5 0 obj\n<< /Length ${encoder.encode(contentStream).length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  // xref table
  const xrefStart = cursor;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  );

  const totalLength = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(totalLength);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export async function exportDesignToPdfBlob(
  design: DesignProject,
  options?: { quality?: number; fallbackBackgroundColor?: string; scale?: number }
): Promise<Blob> {
  const jpgBlob = await exportDesignToJpgBlob(design, options);
  const arrayBuf = await jpgBlob.arrayBuffer();
  const scale = Math.max(0.1, Math.min(2, options?.scale ?? 1));
  const pdfBytes = buildPdfFromJpegBytes(
    new Uint8Array(arrayBuf),
    Math.round(design.width * scale),
    Math.round(design.height * scale)
  );
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  return new Blob([copy.buffer], { type: 'application/pdf' });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
