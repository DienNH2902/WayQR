'use client';

import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { useI18n } from '@/i18n/i18n-provider';
import type { BBox, Floor, Point } from '@/schemas/building.schema';

export interface OverlayPixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface CanvasPointerEvent {
  type: 'down' | 'move' | 'up';
  point: Point;
}

interface EditorCanvasProps {
  floor: Floor;
  /** Vùng cần vừa khung khi mở (phần tòa nhà, bỏ chú thích ảnh). Mặc định: cả ảnh. */
  focus?: BBox | undefined;
  overlay: OverlayPixels | null;
  /** true: kéo chuột = di chuyển bản đồ. false: chuyển sự kiện cho công cụ đang chọn. */
  panMode: boolean;
  cursor: 'grab' | 'crosshair' | 'cell' | 'pointer';
  onPointer?: (e: CanvasPointerEvent) => void;
  /** Lớp SVG (toạ độ ảnh). */
  children?: ReactNode;
}

interface View {
  scale: number;
  tx: number;
  ty: number;
}

const ZOOM_BUTTON =
  'flex size-10 items-center justify-center rounded-xl border border-border bg-surface shadow-sm hover:bg-surface-2';
const MIN_SCALE = 0.1;
const MAX_SCALE = 8;

/** Khung bản đồ trình biên tập: ảnh + lớp tô (canvas) + lớp SVG, phóng to bằng lăn chuột, kéo để di chuyển. */
export function EditorCanvas({ floor, focus, overlay, panMode, cursor, onPointer, children }: EditorCanvasProps) {
  const { m } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View>({ scale: 0.5, tx: 0, ty: 0 });
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number; pointerId: number } | null>(null);
  const drawingRef = useRef(false);
  const W = floor.image.width;
  const H = floor.image.height;

  const [fx0, fy0, fx1, fy1] = focus ?? [0, 0, W, H];
  const fit = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const fw = Math.max(1, fx1 - fx0);
    const fh = Math.max(1, fy1 - fy0);
    const scale = Math.min(el.clientWidth / fw, el.clientHeight / fh);
    setView({ scale, tx: (el.clientWidth - fw * scale) / 2 - fx0 * scale, ty: (el.clientHeight - fh * scale) / 2 - fy0 * scale });
  }, [fx0, fy0, fx1, fy1]);

  // Vừa khung khi mở và khi đổi kích thước.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      fit();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [fit]);

  // Lăn chuột để phóng to quanh con trỏ (listener gốc để chặn cuộn trang).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      setView((v) => {
        const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
        const k = scale / v.scale;
        return { scale, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k };
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  // Vẽ lớp tô.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (!overlay) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    canvas.width = overlay.width;
    canvas.height = overlay.height;
    const imageData = new ImageData(overlay.width, overlay.height);
    imageData.data.set(overlay.data);
    ctx.putImageData(imageData, 0, 0);
  }, [overlay]);

  const toImage = (e: ReactPointerEvent): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    const left = rect?.left ?? 0;
    const top = rect?.top ?? 0;
    return { x: (e.clientX - left - view.tx) / view.scale, y: (e.clientY - top - view.ty) / view.scale };
  };

  const zoomBy = (factor: number): void => {
    const el = containerRef.current;
    if (!el) return;
    const cx = el.clientWidth / 2;
    const cy = el.clientHeight / 2;
    setView((v) => {
      const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale * factor));
      const k = scale / v.scale;
      return { scale, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k };
    });
  };

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="relative h-[62vh] min-h-80 touch-none sm:h-[72vh] overflow-hidden rounded-2xl border border-border bg-surface-2 select-none"
        style={{ cursor: panMode ? 'grab' : cursor }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          if (panMode || e.button === 1) {
            dragRef.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty, pointerId: e.pointerId };
            return;
          }
          if (e.button !== 0) return;
          drawingRef.current = true;
          onPointer?.({ type: 'down', point: toImage(e) });
        }}
        onPointerMove={(e) => {
          const drag = dragRef.current;
          if (drag) {
            setView((v) => ({ ...v, tx: drag.tx + e.clientX - drag.x, ty: drag.ty + e.clientY - drag.y }));
            return;
          }
          if (drawingRef.current) onPointer?.({ type: 'move', point: toImage(e) });
        }}
        onPointerUp={(e) => {
          if (dragRef.current) {
            dragRef.current = null;
            return;
          }
          if (drawingRef.current) {
            drawingRef.current = false;
            onPointer?.({ type: 'up', point: toImage(e) });
          }
        }}
        onPointerCancel={() => {
          dragRef.current = null;
          drawingRef.current = false;
        }}
      >
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: W, height: H, transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})` }}
        >
          <img src={floor.image.src} alt="" width={W} height={H} draggable={false} className="pointer-events-none absolute inset-0 size-full" />
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 size-full"
            style={{ imageRendering: 'pixelated' }}
          />
          <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full">
            {children}
          </svg>
        </div>
      </div>
      <div className="absolute top-2 right-2 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => {
            zoomBy(1.3);
          }}
          title={m.admin.tools.zoomIn}
          aria-label={m.admin.tools.zoomIn}
          className={ZOOM_BUTTON}
        >
          <ZoomIn className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            zoomBy(1 / 1.3);
          }}
          title={m.admin.tools.zoomOut}
          aria-label={m.admin.tools.zoomOut}
          className={ZOOM_BUTTON}
        >
          <ZoomOut className="size-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={fit} title={m.admin.tools.fit} aria-label={m.admin.tools.fit} className={ZOOM_BUTTON}>
          <Maximize2 className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
