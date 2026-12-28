import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Grid3X3,
  Magnet,
  Maximize2,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DesignElement, DesignProject } from '../../types/creatorflow';
import {
  buildPolygonPoints,
  buildStarPoints,
  computeSnapPosition,
  DEFAULT_IMAGE_FILTERS,
  DESIGN_ICON_PATHS,
  getFontCssStack,
  resolveTextDirection,
  type SnapGuideLine,
} from '../../utils/designStudioUtils';
import { isSafeImageUrl } from '../../utils/designCanvasRenderer';
import { buildCssBackgroundStyle } from './DesignMiniPreview';

interface DesignCanvasViewportProps {
  design: DesignProject;
  selectedIds: string[];
  onSelectIds: (ids: string[]) => void;
  onChangeElements: (elements: DesignElement[], recordHistory?: boolean) => void;
  onUpdateElement: (elementId: string, patch: Partial<DesignElement>, recordHistory?: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onGroupToggle: () => void;
  compareOriginalImageIds?: Record<string, boolean>;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface DragSession {
  mode: 'move' | 'resize' | 'rotate';
  pointerId: number;
  startClientX: number;
  startClientY: number;
  handle?: ResizeHandle;
  targetId: string;
  initialElements: DesignElement[];
  movingIds: string[];
  centerScreenX?: number;
  centerScreenY?: number;
  startAngleDeg?: number;
  initialRotation?: number;
  didMutate: boolean;
}

export const DesignCanvasViewport: React.FC<DesignCanvasViewportProps> = ({
  design,
  selectedIds,
  onSelectIds,
  onChangeElements,
  onUpdateElement,
  onUndo,
  onRedo,
  onDuplicateSelected,
  onDeleteSelected,
  onGroupToggle,
  compareOriginalImageIds = {},
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState<number>(0.55);
  const [autoFit, setAutoFit] = useState<boolean>(true);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [guides, setGuides] = useState<SnapGuideLine[]>([]);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [activeRotationBadge, setActiveRotationBadge] = useState<number | null>(null);

  const dragRef = useRef<DragSession | null>(null);

  const computeFitZoom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return 0.5;
    const availW = Math.max(240, el.clientWidth - 64);
    const availH = Math.max(240, el.clientHeight - 84);
    const scale = Math.min(availW / design.width, availH / design.height, 1.0);
    return Math.max(0.15, Math.min(1.5, Number(scale.toFixed(3))));
  }, [design.width, design.height]);

  useEffect(() => {
    if (!autoFit) return;
    const update = () => setZoom(computeFitZoom());
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (ro && containerRef.current) {
      ro.observe(containerRef.current);
    }
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [autoFit, computeFitZoom]);

  const handleFitToScreen = () => {
    setAutoFit(true);
    setZoom(computeFitZoom());
  };

  const handleZoomStep = (delta: number) => {
    setAutoFit(false);
    setZoom((prev) => Math.max(0.15, Math.min(2.0, Number((prev + delta).toFixed(2)))));
  };

  // Keyboard shortcuts while editing canvas
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isFormField || editingTextId) return;

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        onRedo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'd' && selectedIds.length > 0) {
        e.preventDefault();
        onDuplicateSelected();
        return;
      }
      if (mod && e.key.toLowerCase() === 'g' && selectedIds.length > 0) {
        e.preventDefault();
        onGroupToggle();
        return;
      }
      if (e.key === 'Escape') {
        onSelectIds([]);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault();
        onDeleteSelected();
        return;
      }
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) &&
        selectedIds.length > 0
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const next = design.elements.map((el) =>
          selectedIds.includes(el.id) && !el.locked
            ? { ...el, x: Math.round(el.x + dx), y: Math.round(el.y + dy) }
            : el
        );
        onChangeElements(next, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    design.elements,
    editingTextId,
    onChangeElements,
    onDeleteSelected,
    onDuplicateSelected,
    onGroupToggle,
    onRedo,
    onSelectIds,
    onUndo,
    selectedIds,
  ]);

  const expandWithGroup = useCallback(
    (el: DesignElement): string[] => {
      if (!el.groupId) return [el.id];
      return design.elements
        .filter((item) => item.groupId === el.groupId && item.visible)
        .map((item) => item.id);
    },
    [design.elements]
  );

  const handleElementPointerDown = (e: React.PointerEvent, el: DesignElement) => {
    if (editingTextId === el.id) return;
    e.stopPropagation();

    const groupMemberIds = expandWithGroup(el);
    let nextSelected: string[];
    if (e.shiftKey) {
      const already = selectedIds.includes(el.id);
      nextSelected = already
        ? selectedIds.filter((id) => !groupMemberIds.includes(id))
        : Array.from(new Set([...selectedIds, ...groupMemberIds]));
    } else if (selectedIds.includes(el.id)) {
      nextSelected = selectedIds;
    } else {
      nextSelected = groupMemberIds;
    }
    onSelectIds(nextSelected);

    if (el.locked) return;
    const movingIds = nextSelected.filter((id) => {
      const target = design.elements.find((item) => item.id === id);
      return target && !target.locked;
    });
    if (movingIds.length === 0) return;

    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      mode: 'move',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      targetId: el.id,
      initialElements: design.elements.map((item) => ({ ...item })),
      movingIds,
      didMutate: false,
    };
  };

  const handleResizePointerDown = (
    e: React.PointerEvent,
    el: DesignElement,
    handle: ResizeHandle
  ) => {
    e.stopPropagation();
    if (el.locked) return;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      mode: 'resize',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      handle,
      targetId: el.id,
      initialElements: design.elements.map((item) => ({ ...item })),
      movingIds: [el.id],
      didMutate: false,
    };
  };

  const handleRotatePointerDown = (e: React.PointerEvent, el: DesignElement) => {
    e.stopPropagation();
    if (el.locked || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const centerScreenX = rect.left + (el.x + el.width / 2) * zoom;
    const centerScreenY = rect.top + (el.y + el.height / 2) * zoom;
    const startAngleDeg =
      (Math.atan2(e.clientY - centerScreenY, e.clientX - centerScreenX) * 180) / Math.PI;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = {
      mode: 'rotate',
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      targetId: el.id,
      initialElements: design.elements.map((item) => ({ ...item })),
      movingIds: [el.id],
      centerScreenX,
      centerScreenY,
      startAngleDeg,
      initialRotation: el.rotation || 0,
      didMutate: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const session = dragRef.current;
    if (!session) return;

    const dx = (e.clientX - session.startClientX) / zoom;
    const dy = (e.clientY - session.startClientY) / zoom;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && session.mode !== 'rotate') return;

    if (session.mode === 'move') {
      const anchorInit = session.initialElements.find((item) => item.id === session.targetId);
      if (!anchorInit) return;

      let finalDx = Math.round(dx);
      let finalDy = Math.round(dy);
      let nextGuides: SnapGuideLine[] = [];

      if (snapEnabled && session.movingIds.length === 1) {
        const others = session.initialElements.filter((item) => item.id !== anchorInit.id);
        const snapped = computeSnapPosition(
          {
            id: anchorInit.id,
            x: anchorInit.x + finalDx,
            y: anchorInit.y + finalDy,
            width: anchorInit.width,
            height: anchorInit.height,
          },
          others,
          design.width,
          design.height,
          Math.max(6, Math.round(8 / zoom))
        );
        finalDx = snapped.x - anchorInit.x;
        finalDy = snapped.y - anchorInit.y;
        nextGuides = snapped.guides;
      }

      setGuides(nextGuides);
      session.didMutate = true;
      const updated = session.initialElements.map((item) =>
        session.movingIds.includes(item.id)
          ? { ...item, x: Math.round(item.x + finalDx), y: Math.round(item.y + finalDy) }
          : item
      );
      onChangeElements(updated, false);
      return;
    }

    if (session.mode === 'resize' && session.handle) {
      const init = session.initialElements.find((item) => item.id === session.targetId);
      if (!init) return;
      const h = session.handle;
      let nextX = init.x;
      let nextY = init.y;
      let nextW = init.width;
      let nextH = init.height;

      if (h.includes('e')) nextW = Math.max(24, init.width + dx);
      if (h.includes('s')) nextH = Math.max(24, init.height + dy);
      if (h.includes('w')) {
        const clampedDx = Math.min(dx, init.width - 24);
        nextX = init.x + clampedDx;
        nextW = init.width - clampedDx;
      }
      if (h.includes('n')) {
        const clampedDy = Math.min(dy, init.height - 24);
        nextY = init.y + clampedDy;
        nextH = init.height - clampedDy;
      }

      // Preserve aspect ratio with Shift key on corner handles
      if (e.shiftKey && h.length === 2 && init.height > 0) {
        const ratio = init.width / init.height;
        nextH = Math.max(24, nextW / ratio);
      }

      session.didMutate = true;
      const updated = session.initialElements.map((item) =>
        item.id === init.id
          ? {
              ...item,
              x: Math.round(nextX),
              y: Math.round(nextY),
              width: Math.round(nextW),
              height: Math.round(nextH),
            }
          : item
      );
      onChangeElements(updated, false);
      return;
    }

    if (
      session.mode === 'rotate' &&
      session.centerScreenX !== undefined &&
      session.centerScreenY !== undefined &&
      session.startAngleDeg !== undefined
    ) {
      const currentDeg =
        (Math.atan2(e.clientY - session.centerScreenY, e.clientX - session.centerScreenX) * 180) /
        Math.PI;
      let nextRot = Math.round((session.initialRotation || 0) + (currentDeg - session.startAngleDeg));
      if (e.shiftKey) {
        nextRot = Math.round(nextRot / 15) * 15;
      }
      nextRot = ((nextRot % 360) + 360) % 360;
      if (nextRot > 180) nextRot -= 360;
      setActiveRotationBadge(nextRot);
      session.didMutate = true;
      const updated = session.initialElements.map((item) =>
        item.id === session.targetId ? { ...item, rotation: nextRot } : item
      );
      onChangeElements(updated, false);
    }
  };

  const handlePointerUp = () => {
    const session = dragRef.current;
    if (!session) return;
    const shouldCommit = session.didMutate;
    dragRef.current = null;
    setGuides([]);
    setActiveRotationBadge(null);
    if (shouldCommit) {
      onChangeElements(design.elements, true);
    }
  };

  const primarySelectedElement = useMemo(() => {
    if (selectedIds.length !== 1) return null;
    return design.elements.find((e) => e.id === selectedIds[0]) || null;
  }, [design.elements, selectedIds]);

  const renderElementVisual = (el: DesignElement) => {
    if (el.type === 'text') {
      const dir = resolveTextDirection(el);
      const isEditing = editingTextId === el.id;
      const textShadow = el.textShadowEnabled
        ? `${el.textShadowOffsetX ?? 0}px ${el.textShadowOffsetY ?? 4}px ${el.textShadowBlur ?? 14}px ${el.textShadowColor || 'rgba(0,0,0,0.6)'}`
        : undefined;
      const textStyle: React.CSSProperties = {
        fontFamily: getFontCssStack(el.fontFamily),
        fontSize: `${el.fontSize || 42}px`,
        fontWeight: el.fontWeight || 700,
        fontStyle: el.italic ? 'italic' : 'normal',
        textDecoration: el.underline ? 'underline' : 'none',
        textAlign: el.textAlign || (dir === 'rtl' ? 'right' : 'left'),
        direction: dir,
        color: el.color || '#FFFFFF',
        letterSpacing: `${el.letterSpacing || 0}px`,
        lineHeight: el.lineHeight || 1.25,
        backgroundColor:
          el.textBackgroundColor && el.textBackgroundColor !== 'transparent'
            ? el.textBackgroundColor
            : 'transparent',
        padding: `${el.textBackgroundPadding || 0}px`,
        borderRadius: `${el.textBackgroundRadius ?? 12}px`,
        textShadow,
        WebkitTextStroke:
          (el.textStrokeWidth ?? 0) > 0 && el.textStrokeColor
            ? `${el.textStrokeWidth}px ${el.textStrokeColor}`
            : undefined,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      };

      if (isEditing) {
        return (
          <textarea
            autoFocus
            value={el.text || ''}
            onChange={(e) => onUpdateElement(el.id, { text: e.target.value }, false)}
            onBlur={() => {
              setEditingTextId(null);
              onChangeElements(design.elements, true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setEditingTextId(null);
                onChangeElements(design.elements, true);
              }
            }}
            className="w-full h-full resize-none outline-none border-none bg-transparent"
            style={textStyle}
          />
        );
      }

      return <div style={textStyle}>{el.text || ''}</div>;
    }

    if (el.type === 'shape') {
      const fill = el.fillColor && el.fillColor !== 'transparent' ? el.fillColor : 'none';
      const stroke = el.strokeColor && el.strokeColor !== 'transparent' ? el.strokeColor : 'none';
      const sw = el.strokeWidth || 0;
      const w = el.width;
      const h = el.height;

      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible pointer-events-none">
          {el.shapeKind === 'circle' ? (
            <circle cx={w / 2} cy={h / 2} r={Math.max(1, Math.min(w, h) / 2 - sw / 2)} fill={fill} stroke={stroke} strokeWidth={sw} />
          ) : el.shapeKind === 'ellipse' ? (
            <ellipse cx={w / 2} cy={h / 2} rx={Math.max(1, w / 2 - sw / 2)} ry={Math.max(1, h / 2 - sw / 2)} fill={fill} stroke={stroke} strokeWidth={sw} />
          ) : el.shapeKind === 'line' ? (
            <line
              x1={0}
              y1={h / 2}
              x2={w}
              y2={h / 2}
              stroke={stroke !== 'none' ? stroke : fill !== 'none' ? fill : '#22D3EE'}
              strokeWidth={Math.max(2, sw || h)}
              strokeLinecap="round"
            />
          ) : el.shapeKind === 'arrow' ? (
            <>
              <line
                x1={0}
                y1={h / 2}
                x2={Math.max(0, w - Math.min(w * 0.35, Math.max(18, h * 0.9)) * 0.7)}
                y2={h / 2}
                stroke={stroke !== 'none' ? stroke : fill !== 'none' ? fill : '#22D3EE'}
                strokeWidth={Math.max(3, sw || 6)}
                strokeLinecap="round"
              />
              <polygon
                points={`${w},${h / 2} ${w - Math.min(w * 0.35, Math.max(18, h * 0.9))},${h / 2 - Math.min(w * 0.35, Math.max(18, h * 0.9)) * 0.55} ${w - Math.min(w * 0.35, Math.max(18, h * 0.9))},${h / 2 + Math.min(w * 0.35, Math.max(18, h * 0.9)) * 0.55}`}
                fill={stroke !== 'none' ? stroke : fill !== 'none' ? fill : '#22D3EE'}
              />
            </>
          ) : el.shapeKind === 'polygon' ? (
            <polygon
              points={buildPolygonPoints(w / 2, h / 2, Math.max(1, w / 2 - sw / 2), Math.max(1, h / 2 - sw / 2), el.polygonSides || 6)
                .map((p) => `${p.x},${p.y}`)
                .join(' ')}
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
            />
          ) : el.shapeKind === 'star' ? (
            <polygon
              points={buildStarPoints(w / 2, h / 2, Math.max(1, w / 2 - sw / 2), Math.max(1, h / 2 - sw / 2), el.polygonSides || 5)
                .map((p) => `${p.x},${p.y}`)
                .join(' ')}
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
            />
          ) : (
            <rect
              x={sw / 2}
              y={sw / 2}
              width={Math.max(1, w - sw)}
              height={Math.max(1, h - sw)}
              rx={el.shapeKind === 'rounded-rect' ? el.cornerRadius ?? 18 : 0}
              fill={fill}
              stroke={stroke}
              strokeWidth={sw}
            />
          )}
        </svg>
      );
    }

    if (el.type === 'frame') {
      const accent = el.accentColor || '#22D3EE';
      const sw = Math.max(2, el.strokeWidth ?? 3);
      const w = el.width;
      const h = el.height;
      const len = Math.min(w, h) * 0.14;

      return (
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full pointer-events-none">
          {el.frameStyle === 'corner-brackets' ? (
            <path
              d={`M 0 ${len} L 0 0 L ${len} 0 M ${w - len} 0 L ${w} 0 L ${w} ${len} M ${w} ${h - len} L ${w} ${h} L ${w - len} ${h} M ${len} ${h} L 0 ${h} L 0 ${h - len}`}
              fill="none"
              stroke={accent}
              strokeWidth={sw}
              strokeLinecap="round"
            />
          ) : el.frameStyle === 'browser-window' ? (
            <>
              <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={18} fill="rgba(15,23,42,0.72)" stroke={accent} strokeWidth={sw} />
              <line x1={0} y1={42} x2={w} y2={42} stroke={accent} strokeWidth={2} />
              <circle cx={26} cy={22} r={6} fill="#F43F5E" />
              <circle cx={46} cy={22} r={6} fill="#F59E0B" />
              <circle cx={66} cy={22} r={6} fill="#10B981" />
            </>
          ) : el.frameStyle === 'polaroid' ? (
            <>
              <rect x={0} y={0} width={w} height={h} fill="#F8FAFC" />
              <rect x={w * 0.06} y={h * 0.06} width={w * 0.88} height={h * 0.72} fill="#0F172A" />
            </>
          ) : (
            <rect
              x={sw / 2}
              y={sw / 2}
              width={w - sw}
              height={h - sw}
              rx={el.frameStyle === 'accent-border' ? 24 : 36}
              fill="none"
              stroke={accent}
              strokeWidth={el.frameStyle === 'phone-bezel' ? Math.max(4, sw) : sw}
            />
          )}
        </svg>
      );
    }

    if (el.type === 'icon') {
      const spec = DESIGN_ICON_PATHS[el.iconId || 'spark'] || DESIGN_ICON_PATHS.spark;
      const col = el.fillColor || el.accentColor || '#22D3EE';
      return (
        <svg viewBox="0 0 24 24" className="w-full h-full pointer-events-none">
          <path
            d={spec.path}
            fill={el.iconId === 'arrow-up-right' ? 'none' : col}
            stroke={el.iconId === 'arrow-up-right' ? col : 'none'}
            strokeWidth={el.iconId === 'arrow-up-right' ? 2.4 : 0}
            strokeLinecap="round"
            strokeLinejoin="round"
            fillRule={spec.fillRule || 'nonzero'}
          />
        </svg>
      );
    }

    if (el.type === 'sticker') {
      const dir = resolveTextDirection({ text: el.stickerText, textDirection: el.textDirection });
      return (
        <div
          className="w-full h-full flex items-center justify-center px-4 text-center select-none pointer-events-none"
          style={{
            backgroundColor: el.fillColor || '#22D3EE',
            color: el.color || '#060913',
            borderRadius: `${el.cornerRadius ?? 16}px`,
            fontFamily: getFontCssStack(el.fontFamily),
            fontSize: `${el.fontSize || Math.max(18, Math.round(el.height * 0.38))}px`,
            fontWeight: el.fontWeight || 700,
            direction: dir,
          }}
        >
          {el.stickerText || el.text || 'BADGE'}
        </div>
      );
    }

    // Image element with real crop + filters + Before/After preview toggle
    const showingOriginal = Boolean(compareOriginalImageIds[el.id]);
    const f = showingOriginal
      ? DEFAULT_IMAGE_FILTERS
      : { ...DEFAULT_IMAGE_FILTERS, ...(el.filters || {}) };
    const filterCss = `brightness(${f.brightness}%) contrast(${f.contrast}%) saturate(${f.saturation}%) grayscale(${f.grayscale}%) blur(${f.blur}px)`;

    const cropX = showingOriginal ? 0 : Math.max(0, Math.min(0.95, el.cropX ?? 0));
    const cropY = showingOriginal ? 0 : Math.max(0, Math.min(0.95, el.cropY ?? 0));
    const cropW = showingOriginal ? 1 : Math.max(0.05, Math.min(1 - cropX, el.cropWidth ?? 1));
    const cropH = showingOriginal ? 1 : Math.max(0.05, Math.min(1 - cropY, el.cropHeight ?? 1));

    const scaleX = (el.flipX ? -1 : 1) * (1 / cropW);
    const scaleY = (el.flipY ? -1 : 1) * (1 / cropH);
    const transX = -cropX * 100;
    const transY = -cropY * 100;

    return (
      <div
        className="w-full h-full overflow-hidden relative pointer-events-none select-none"
        style={{ borderRadius: `${el.cornerRadius || 0}px` }}
      >
        {el.imageUrl && isSafeImageUrl(el.imageUrl) ? (
          <img
            src={el.imageUrl}
            alt={el.name}
            draggable={false}
            className="w-full h-full"
            style={{
              objectFit:
                el.fitMode === 'contain' ? 'contain' : el.fitMode === 'fill' ? 'fill' : 'cover',
              filter: filterCss,
              transformOrigin: 'top left',
              transform: `scale(${scaleX}, ${scaleY}) translate(${transX}%, ${transY}%)`,
            }}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800/80 border border-dashed border-slate-500 text-slate-300 text-xl font-semibold">
            <span>{el.name || 'Image Layer'}</span>
          </div>
        )}
        {showingOriginal && (
          <span className="absolute top-2 left-2 px-2 py-1 rounded bg-black/80 text-white text-xs font-mono">
            ORIGINAL (BEFORE)
          </span>
        )}
      </div>
    );
  };

  const handles: Array<{ id: ResizeHandle; style: React.CSSProperties; cursor: string }> = [
    { id: 'nw', style: { top: -6, left: -6 }, cursor: 'nwse-resize' },
    { id: 'n', style: { top: -6, left: '50%', transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
    { id: 'ne', style: { top: -6, right: -6 }, cursor: 'nesw-resize' },
    { id: 'e', style: { top: '50%', right: -6, transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
    { id: 'se', style: { bottom: -6, right: -6 }, cursor: 'nwse-resize' },
    { id: 's', style: { bottom: -6, left: '50%', transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
    { id: 'sw', style: { bottom: -6, left: -6 }, cursor: 'nesw-resize' },
    { id: 'w', style: { top: '50%', left: -6, transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
  ];

  return (
    <div
      className="flex flex-col flex-1 min-w-0 min-h-[420px] bg-[var(--cf-bg-inset)] relative overflow-hidden"
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Scrollable centered artboard viewport */}
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.canvasBackdrop === 'true') {
            setEditingTextId(null);
            onSelectIds([]);
          }
        }}
        data-canvas-backdrop="true"
        className="flex-1 overflow-auto flex items-center justify-center p-6 sm:p-10 relative"
      >
        <div
          dir="ltr"
          style={{
            width: Math.round(design.width * zoom),
            height: Math.round(design.height * zoom),
            position: 'relative',
            flexShrink: 0,
          }}
        >
          {/* Scaled Artwork Stage */}
          <div
            ref={stageRef}
            data-design-canvas-stage="true"
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) {
                setEditingTextId(null);
                onSelectIds([]);
              }
            }}
            className={`shadow-2xl shadow-black/40 dark:shadow-black/70 ring-1 ring-[var(--cf-border-strong)] ${
              design.background.kind === 'transparent' ? 'cf-checkerboard' : ''
            }`}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: design.width,
              height: design.height,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              overflow: 'hidden',
              ...buildCssBackgroundStyle(design.background),
            }}
          >
            {/* Background Image */}
            {design.background.kind === 'image' &&
              design.background.imageUrl &&
              isSafeImageUrl(design.background.imageUrl) && (
                <img
                  src={design.background.imageUrl}
                  alt="Canvas background"
                  draggable={false}
                  className="absolute inset-0 w-full h-full pointer-events-none select-none"
                  style={{
                    objectFit:
                      design.background.imageFit === 'contain'
                        ? 'contain'
                        : design.background.imageFit === 'fill'
                          ? 'fill'
                          : 'cover',
                    transform: `scale(${design.background.imageScale || 1}) translate(${design.background.imageOffsetX || 0}%, ${design.background.imageOffsetY || 0}%)`,
                  }}
                />
              )}

            {/* Optional Safe-Zone / Rule-of-Thirds Grid Overlay (never exported) */}
            {showGrid && (
              <div className="absolute inset-0 pointer-events-none z-[1]">
                <div className="absolute inset-[6%] border border-dashed border-cyan-400/40" />
                <div className="absolute left-1/3 top-0 bottom-0 w-px bg-cyan-400/25" />
                <div className="absolute left-2/3 top-0 bottom-0 w-px bg-cyan-400/25" />
                <div className="absolute top-1/3 left-0 right-0 h-px bg-cyan-400/25" />
                <div className="absolute top-2/3 left-0 right-0 h-px bg-cyan-400/25" />
                <div className="absolute left-1/2 top-0 bottom-0 w-px bg-violet-400/35" />
                <div className="absolute top-1/2 left-0 right-0 h-px bg-violet-400/35" />
              </div>
            )}

            {/* Design Elements in exact bottom-to-top stacking order */}
            {design.elements.map((el) => {
              if (!el.visible) return null;
              const isSelected = selectedIds.includes(el.id);
              return (
                <div
                  key={el.id}
                  data-design-element-id={el.id}
                  onPointerDown={(e) => handleElementPointerDown(e, el)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (el.type === 'text' && !el.locked) {
                      setEditingTextId(el.id);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: el.x,
                    top: el.y,
                    width: el.width,
                    height: el.height,
                    opacity: el.opacity,
                    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                    transformOrigin: 'center center',
                    cursor: el.locked ? 'not-allowed' : 'move',
                    userSelect: editingTextId === el.id ? 'text' : 'none',
                  }}
                  className={`group ${
                    isSelected
                      ? 'outline-2 outline-cyan-400'
                      : 'hover:outline hover:outline-1 hover:outline-cyan-400/50'
                  }`}
                >
                  {renderElementVisual(el)}
                </div>
              );
            })}

            {/* Live Snap Guide Lines */}
            {guides.map((g, i) =>
              g.orientation === 'vertical' ? (
                <div
                  key={`v-${i}`}
                  className="absolute top-0 bottom-0 pointer-events-none z-50"
                  style={{
                    left: g.position,
                    width: Math.max(1, 2 / zoom),
                    backgroundColor: '#22D3EE',
                  }}
                />
              ) : (
                <div
                  key={`h-${i}`}
                  className="absolute left-0 right-0 pointer-events-none z-50"
                  style={{
                    top: g.position,
                    height: Math.max(1, 2 / zoom),
                    backgroundColor: '#22D3EE',
                  }}
                />
              )
            )}
          </div>

          {/* Selection Transform Handles Overlay (rendered at screen scale so handles are crisp & easy to grab) */}
          {primarySelectedElement && primarySelectedElement.visible && !editingTextId && (
            <div
              className="pointer-events-none absolute"
              style={{
                left: primarySelectedElement.x * zoom,
                top: primarySelectedElement.y * zoom,
                width: primarySelectedElement.width * zoom,
                height: primarySelectedElement.height * zoom,
                transform: primarySelectedElement.rotation
                  ? `rotate(${primarySelectedElement.rotation}deg)`
                  : undefined,
                transformOrigin: 'center center',
              }}
            >
              <div
                className={`absolute inset-0 border-2 ${
                  primarySelectedElement.locked ? 'border-amber-400 border-dashed' : 'border-cyan-400'
                }`}
              />

              {!primarySelectedElement.locked && (
                <>
                  {handles.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      aria-label={`Resize ${h.id}`}
                      onPointerDown={(e) => handleResizePointerDown(e, primarySelectedElement, h.id)}
                      className="pointer-events-auto absolute w-3 h-3 rounded-xs bg-white border-2 border-cyan-500 shadow"
                      style={{ ...h.style, cursor: h.cursor }}
                    />
                  ))}

                  {/* Top Rotation Handle */}
                  <div className="absolute left-1/2 -translate-x-1/2 -top-9 flex flex-col items-center pointer-events-none">
                    <button
                      type="button"
                      aria-label="Rotate element"
                      onPointerDown={(e) => handleRotatePointerDown(e, primarySelectedElement)}
                      className="pointer-events-auto w-6 h-6 rounded-full bg-[var(--cf-bg-elevated)] border border-cyan-500 text-cyan-600 dark:text-cyan-300 flex items-center justify-center hover:bg-cyan-500 hover:text-white transition-colors cursor-grab shadow"
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                    <div className="w-px h-3 bg-cyan-400" />
                  </div>

                  {activeRotationBadge !== null && (
                    <div className="absolute left-1/2 -translate-x-1/2 -top-16 px-2 py-0.5 rounded bg-[var(--cf-bg-elevated)] border border-cyan-500/60 text-cyan-700 dark:text-cyan-300 text-[11px] font-mono shadow-sm">
                      {activeRotationBadge}°
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Viewport Status & Zoom Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-t border-[var(--cf-border-subtle)] bg-[var(--cf-bg-elevated)] text-xs text-[var(--cf-text-secondary)] shrink-0">
        <div className="flex items-center gap-3">
          <span className="font-mono text-[var(--cf-text-primary)]">
            {design.width} × {design.height}px
          </span>
          <span className="hidden sm:inline text-[var(--cf-text-muted)]">·</span>
          <span className="hidden sm:inline text-[var(--cf-text-muted)]">
            {selectedIds.length === 0
              ? 'Canvas selected'
              : selectedIds.length === 1
                ? primarySelectedElement?.name || '1 layer selected'
                : `${selectedIds.length} layers selected`}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSnapEnabled((v) => !v)}
            aria-pressed={snapEnabled}
            title="Toggle Snap Guides"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              snapEnabled
                ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                : 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] border border-transparent'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Snap</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            aria-pressed={showGrid}
            title="Toggle Safe-Zone Grid"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              showGrid
                ? 'bg-[var(--cf-primary-soft)] text-[var(--cf-primary)] border border-[var(--cf-primary)]/40'
                : 'text-[var(--cf-text-secondary)] hover:bg-[var(--cf-bg-hover)] border border-transparent'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Guides</span>
          </button>

          <div className="h-4 w-px bg-[var(--cf-border-subtle)] mx-1" />

          <button
            type="button"
            onClick={() => handleZoomStep(-0.1)}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono text-xs min-w-[44px] text-center text-[var(--cf-text-primary)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoomStep(0.1)}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg text-[var(--cf-text-secondary)] hover:text-[var(--cf-text-primary)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFitToScreen}
            title="Fit canvas to screen"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[var(--cf-text-primary)] border border-[var(--cf-border-subtle)] bg-[var(--cf-bg-inset)] hover:bg-[var(--cf-bg-hover)] cursor-pointer transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Fit</span>
          </button>
        </div>
      </div>
    </div>
  );
};
