import React from 'react';
import type { DesignCanvasBackground, DesignElement } from '../../types/creatorflow';
import {
  buildPolygonPoints,
  buildStarPoints,
  DEFAULT_IMAGE_FILTERS,
  DESIGN_ICON_PATHS,
  getFontCssStack,
  resolveTextDirection,
} from '../../utils/designStudioUtils';
import { isSafeImageUrl } from '../../utils/designCanvasRenderer';

interface DesignMiniPreviewProps {
  width: number;
  height: number;
  background: DesignCanvasBackground;
  elements: Array<Omit<DesignElement, 'id'> & { id?: string }>;
  thumbnailDataUrl?: string;
  className?: string;
}

export function buildCssBackgroundStyle(bg: DesignCanvasBackground): React.CSSProperties {
  if (bg.kind === 'transparent') {
    return { backgroundColor: 'transparent' };
  }
  if (bg.kind === 'solid') {
    return { backgroundColor: bg.color || '#0B1120' };
  }
  if (bg.kind === 'gradient') {
    const stops = bg.gradientVia
      ? `${bg.gradientFrom || '#0F172A'} 0%, ${bg.gradientVia} 50%, ${bg.gradientTo || '#082F49'} 100%`
      : `${bg.gradientFrom || '#0F172A'} 0%, ${bg.gradientTo || '#082F49'} 100%`;
    return {
      backgroundImage: `linear-gradient(${bg.gradientAngle ?? 135}deg, ${stops})`,
    };
  }
  return {
    backgroundColor: bg.color || '#0B1120',
  };
}

export const DesignMiniPreview: React.FC<DesignMiniPreviewProps> = ({
  width,
  height,
  background,
  elements,
  thumbnailDataUrl,
  className = '',
}) => {
  if (thumbnailDataUrl && isSafeImageUrl(thumbnailDataUrl)) {
    return (
      <div
        data-design-canvas-stage="true"
        className={`relative w-full h-full overflow-hidden flex items-center justify-center bg-[#070B16] ${className}`}
      >
        <img
          src={thumbnailDataUrl}
          alt="Design preview"
          className="max-w-full max-h-full object-contain"
        />
      </div>
    );
  }

  const safeW = Math.max(120, width || 1280);
  const safeH = Math.max(120, height || 720);

  return (
    <div
      data-design-canvas-stage="true"
      className={`relative w-full h-full overflow-hidden flex items-center justify-center bg-[#070B16] p-2 ${className}`}
    >
      <div
        className={`relative overflow-hidden shadow-lg ${
          background.kind === 'transparent' ? 'cf-checkerboard' : ''
        }`}
        style={{
          aspectRatio: `${safeW} / ${safeH}`,
          maxWidth: '100%',
          maxHeight: '100%',
          width: safeW >= safeH ? '100%' : 'auto',
          height: safeH > safeW ? '100%' : 'auto',
          ...buildCssBackgroundStyle(background),
        }}
      >
        {background.kind === 'image' && background.imageUrl && isSafeImageUrl(background.imageUrl) && (
          <img
            src={background.imageUrl}
            alt=""
            className="absolute inset-0 w-full h-full pointer-events-none select-none"
            style={{
              objectFit:
                background.imageFit === 'contain'
                  ? 'contain'
                  : background.imageFit === 'fill'
                    ? 'fill'
                    : 'cover',
              transform: `scale(${background.imageScale || 1}) translate(${background.imageOffsetX || 0}%, ${background.imageOffsetY || 0}%)`,
            }}
          />
        )}

        <svg
          viewBox={`0 0 ${safeW} ${safeH}`}
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          preserveAspectRatio="xMidYMid meet"
        >
          {elements.map((el, idx) => {
            if (el.visible === false || (el.opacity ?? 1) <= 0) return null;
            const cx = el.x + el.width / 2;
            const cy = el.y + el.height / 2;
            const rot = el.rotation || 0;
            const transform = rot ? `rotate(${rot} ${cx} ${cy})` : undefined;

            if (el.type === 'shape') {
              const fill = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : 'none';
              const stroke = el.strokeColor && el.strokeColor !== 'transparent' ? el.strokeColor : 'none';
              const sw = el.strokeWidth || 0;
              return (
                <g key={el.id || idx} opacity={el.opacity ?? 1} transform={transform}>
                  {el.shapeKind === 'circle' ? (
                    <circle cx={cx} cy={cy} r={Math.min(el.width, el.height) / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
                  ) : el.shapeKind === 'ellipse' ? (
                    <ellipse cx={cx} cy={cy} rx={el.width / 2} ry={el.height / 2} fill={fill} stroke={stroke} strokeWidth={sw} />
                  ) : el.shapeKind === 'line' ? (
                    <line x1={el.x} y1={cy} x2={el.x + el.width} y2={cy} stroke={stroke !== 'none' ? stroke : fill !== 'none' ? fill : '#22D3EE'} strokeWidth={Math.max(3, sw || el.height)} strokeLinecap="round" />
                  ) : el.shapeKind === 'arrow' ? (
                    <>
                      <line x1={el.x} y1={cy} x2={el.x + el.width - Math.min(el.width * 0.3, 28)} y2={cy} stroke={stroke !== 'none' ? stroke : fill !== 'none' ? fill : '#22D3EE'} strokeWidth={Math.max(4, sw || 6)} strokeLinecap="round" />
                      <polygon
                        points={`${el.x + el.width},${cy} ${el.x + el.width - 28},${cy - 16} ${el.x + el.width - 28},${cy + 16}`}
                        fill={stroke !== 'none' ? stroke : fill !== 'none' ? fill : '#22D3EE'}
                      />
                    </>
                  ) : el.shapeKind === 'polygon' ? (
                    <polygon
                      points={buildPolygonPoints(cx, cy, el.width / 2, el.height / 2, el.polygonSides || 6)
                        .map((p) => `${p.x},${p.y}`)
                        .join(' ')}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={sw}
                    />
                  ) : el.shapeKind === 'star' ? (
                    <polygon
                      points={buildStarPoints(cx, cy, el.width / 2, el.height / 2, el.polygonSides || 5)
                        .map((p) => `${p.x},${p.y}`)
                        .join(' ')}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={sw}
                    />
                  ) : (
                    <rect
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      rx={el.shapeKind === 'rounded-rect' ? el.cornerRadius ?? 18 : 0}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={sw}
                    />
                  )}
                </g>
              );
            }

            if (el.type === 'frame') {
              const accent = el.accentColor || '#22D3EE';
              return (
                <g key={el.id || idx} opacity={el.opacity ?? 1} transform={transform}>
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rx={el.cornerRadius ?? 20}
                    fill={el.frameStyle === 'browser-window' ? 'rgba(15,23,42,0.72)' : 'none'}
                    stroke={accent}
                    strokeWidth={Math.max(3, el.strokeWidth || 4)}
                  />
                </g>
              );
            }

            if (el.type === 'icon') {
              const spec = DESIGN_ICON_PATHS[el.iconId || 'spark'] || DESIGN_ICON_PATHS.spark;
              const col = el.fillColor || el.accentColor || '#22D3EE';
              return (
                <g
                  key={el.id || idx}
                  opacity={el.opacity ?? 1}
                  transform={`${transform ? `${transform} ` : ''}translate(${el.x} ${el.y}) scale(${el.width / 24} ${el.height / 24})`}
                >
                  <path
                    d={spec.path}
                    fill={el.iconId === 'arrow-up-right' ? 'none' : col}
                    stroke={el.iconId === 'arrow-up-right' ? col : 'none'}
                    strokeWidth={el.iconId === 'arrow-up-right' ? 2.4 : 0}
                    fillRule={spec.fillRule || 'nonzero'}
                  />
                </g>
              );
            }

            if (el.type === 'sticker') {
              const label = el.stickerText || el.text || 'BADGE';
              const fs = el.fontSize || Math.max(18, Math.round(el.height * 0.38));
              return (
                <g key={el.id || idx} opacity={el.opacity ?? 1} transform={transform}>
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rx={el.cornerRadius ?? 16}
                    fill={el.fillColor || '#22D3EE'}
                  />
                  <text
                    x={cx}
                    y={cy}
                    fill={el.color || '#060913'}
                    fontFamily={getFontCssStack(el.fontFamily)}
                    fontSize={fs}
                    fontWeight={el.fontWeight || 700}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {label}
                  </text>
                </g>
              );
            }

            if (el.type === 'image') {
              const f = { ...DEFAULT_IMAGE_FILTERS, ...(el.filters || {}) };
              const filterCss = `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%) grayscale(${f.grayscale}%) blur(${f.blur}px)`;
              const clipId = `mini-clip-${idx}-${Math.round(el.x)}-${Math.round(el.y)}`;
              return (
                <g key={el.id || idx} opacity={el.opacity ?? 1} transform={transform}>
                  <defs>
                    <clipPath id={clipId}>
                      <rect x={el.x} y={el.y} width={el.width} height={el.height} rx={el.cornerRadius || 0} />
                    </clipPath>
                  </defs>
                  {el.imageUrl && isSafeImageUrl(el.imageUrl) ? (
                    <image
                      href={el.imageUrl}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      preserveAspectRatio={el.fitMode === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'}
                      clipPath={`url(#${clipId})`}
                      style={{ filter: filterCss }}
                    />
                  ) : (
                    <rect x={el.x} y={el.y} width={el.width} height={el.height} fill="#1E293B" stroke="#475569" strokeWidth={2} />
                  )}
                </g>
              );
            }

            // Text element
            const dir = resolveTextDirection(el);
            const align = el.textAlign || (dir === 'rtl' ? 'right' : 'left');
            const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
            const pad = el.textBackgroundPadding || 0;
            const tx = align === 'center' ? cx : align === 'right' ? el.x + el.width - pad : el.x + pad;
            const fs = el.fontSize || 42;
            const lh = fs * (el.lineHeight || 1.2);
            const lines = (el.text || '').split('\n').slice(0, 4);

            return (
              <g key={el.id || idx} opacity={el.opacity ?? 1} transform={transform}>
                {el.textBackgroundColor && el.textBackgroundColor !== 'transparent' && (
                  <rect
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    rx={el.textBackgroundRadius ?? 12}
                    fill={el.textBackgroundColor}
                  />
                )}
                <text
                  fill={el.color || '#FFFFFF'}
                  fontFamily={getFontCssStack(el.fontFamily)}
                  fontSize={fs}
                  fontWeight={el.fontWeight || 700}
                  fontStyle={el.italic ? 'italic' : 'normal'}
                  textAnchor={anchor}
                  direction={dir}
                >
                  {lines.map((line, lIdx) => (
                    <tspan key={lIdx} x={tx} y={el.y + pad + fs * 0.9 + lIdx * lh}>
                      {line || ' '}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
