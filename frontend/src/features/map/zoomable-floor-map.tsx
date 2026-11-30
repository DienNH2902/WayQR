'use client';

import { Hand, LocateFixed, Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { FloorMap, type FloorMapProps } from '@/features/map/floor-map';
import { useI18n } from '@/i18n/i18n-provider';
import type { BBox } from '@/schemas/building.schema';

/** Phóng to tối đa: khung nhìn không hẹp hơn tỉ lệ này × chiều rộng ảnh (giữ chữ trên bản đồ còn rõ). */
const MIN_VIEW_RATIO = 0.06;
const MIN_VIEW_PX = 110;
const BUTTON_ZOOM = 1.6;
const DOUBLE_TAP_MS = 300;

interface Pt {
  x: number;
  y: number;
}

function clampView(v: BBox, limit: BBox, minW: number, aspect: number): BBox {
  const [lx0, ly0, lx1, ly1] = limit;
  const maxW = Math.max(lx1 - lx0, (ly1 - ly0) * aspect);
  const w = Math.min(maxW, Math.max(minW, v[2] - v[0]));
  const h = w / aspect;
  let cx = (v[0] + v[2]) / 2;
  let cy = (v[1] + v[3]) / 2;
  // Giữ tâm khung nhìn trong vùng bản đồ → không kéo trôi ra khoảng trắng.
  cx = Math.min(lx1, Math.max(lx0, cx));
  cy = Math.min(ly1, Math.max(ly0, cy));
  return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
}

/** Nới khung nhìn cho đúng tỉ lệ khung hiển thị (để 1px màn hình = cùng số px ảnh theo 2 chiều). */
function fitAspect(v: BBox, aspect: number): BBox {
  const w = v[2] - v[0];
  const h = v[3] - v[1];
  const cx = (v[0] + v[2]) / 2;
  const cy = (v[1] + v[3]) / 2;
  const nw = Math.max(w, h * aspect);
  const nh = nw / aspect;
  return [cx - nw / 2, cy - nh / 2, cx + nw / 2, cy + nh / 2];
}

/** Phóng to/thu nhỏ quanh điểm `at` (toạ độ ảnh) với hệ số `factor` (> 1 = phóng to). */
function zoomAt(v: BBox, at: Pt, factor: number): BBox {
  return [at.x - (at.x - v[0]) / factor, at.y - (at.y - v[1]) / factor, at.x + (v[2] - at.x) / factor, at.y + (v[3] - at.y) / factor];
}

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y) || 1;

interface Gesture {
  view: BBox;
  pointers: Map<number, Pt>;
  rect: DOMRect;
}

export interface ZoomableFloorMapProps extends Omit<FloorMapProps, 'view'> {
  /** Khung nhìn tự động (theo bước đang đi). */
  autoView: BBox | undefined;
  /** Vùng có nội dung của bản đồ (giới hạn kéo/thu nhỏ). */
  limit: BBox;
  /** Nút phụ đặt trên bản đồ (góc dưới phải). */
  overlay?: ReactNode;
}

/**
 * Bản đồ chạm được: kéo 1 ngón để xem xung quanh, 2 ngón để phóng to/thu nhỏ, chạm 2 lần để phóng to,
 * con lăn chuột trên máy tính. Phóng to bằng cách đổi viewBox (trình duyệt vẽ lại từ ảnh nét cao)
 * chứ không phóng ảnh đã vẽ → chữ trên bản đồ vẫn rõ. Nút "Về giữa" đưa về đúng đoạn đang đi.
 */
export function ZoomableFloorMap({ autoView, limit, overlay, floor, ...mapProps }: ZoomableFloorMapProps) {
  const { m } = useI18n();
  const boxRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<Gesture | null>(null);
  const lastTapRef = useRef<{ t: number; p: Pt } | null>(null);
  const movedRef = useRef(false);
  const [view, setView] = useState<BBox | null>(null);

  const aspect = 4 / 3;
  const minW = Math.max(MIN_VIEW_PX, floor.image.width * MIN_VIEW_RATIO);
  const base = fitAspect(autoView ?? limit, aspect);
  const current = view ?? base;

  /** Toạ độ ảnh tương ứng điểm màn hình (clientX/Y) trong khung nhìn `v`. */
  const toImage = (v: BBox, rect: DOMRect, p: Pt): Pt => {
    const k = (v[2] - v[0]) / rect.width;
    return { x: v[0] + (p.x - rect.left) * k, y: v[1] + (p.y - rect.top) * k };
  };

  const apply = (v: BBox): void => {
    setView(clampView(v, limit, minW, aspect));
  };

  // Con lăn chuột: cần listener không-passive để chặn cuộn trang khi đang phóng bản đồ.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const factor = Math.exp(-e.deltaY * 0.0015);
      setView((prev) => {
        const v = prev ?? fitAspect(autoView ?? limit, aspect);
        const k = (v[2] - v[0]) / rect.width;
        const at = { x: v[0] + (e.clientX - rect.left) * k, y: v[1] + (e.clientY - rect.top) * k };
        return clampView(zoomAt(v, at, factor), limit, minW, aspect);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [autoView, limit, minW, aspect]);

  const snapshot = (pointers: Map<number, Pt>, rect: DOMRect): void => {
    gestureRef.current = { view: current, pointers: new Map(pointers), rect };
  };

  const livePointers = useRef(new Map<number, Pt>());

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    e.currentTarget.setPointerCapture(e.pointerId);
    livePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (livePointers.current.size === 1) movedRef.current = false;
    snapshot(livePointers.current, e.currentTarget.getBoundingClientRect());
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!livePointers.current.has(e.pointerId)) return;
    livePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gestureRef.current;
    if (!g) return;
    const pts = [...livePointers.current.values()];
    const start = [...g.pointers.values()];
    const k = (g.view[2] - g.view[0]) / g.rect.width;
    if (pts.length >= 2 && start.length >= 2) {
      const [a, b] = pts as [Pt, Pt];
      const [sa, sb] = start as [Pt, Pt];
      const factor = dist(a, b) / dist(sa, sb);
      // Điểm ảnh dưới tâm 2 ngón lúc bắt đầu luôn nằm dưới tâm 2 ngón hiện tại.
      const anchor = toImage(g.view, g.rect, mid(sa, sb));
      const w = (g.view[2] - g.view[0]) / factor;
      const h = (g.view[3] - g.view[1]) / factor;
      const c = mid(a, b);
      const nk = w / g.rect.width;
      const x0 = anchor.x - (c.x - g.rect.left) * nk;
      const y0 = anchor.y - (c.y - g.rect.top) * nk;
      movedRef.current = true;
      apply([x0, y0, x0 + w, y0 + h]);
    } else if (pts.length === 1 && start.length === 1) {
      const [p] = pts as [Pt];
      const [s] = start as [Pt];
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) movedRef.current = true;
      apply([g.view[0] - dx * k, g.view[1] - dy * k, g.view[2] - dx * k, g.view[3] - dy * k]);
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!livePointers.current.has(e.pointerId)) return;
    livePointers.current.delete(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    // Chạm 2 lần nhanh (không kéo) → phóng to tại chỗ chạm.
    if (livePointers.current.size === 0 && !movedRef.current) {
      const p = { x: e.clientX, y: e.clientY };
      const last = lastTapRef.current;
      if (last && e.timeStamp - last.t < DOUBLE_TAP_MS && dist(last.p, p) < 30) {
        lastTapRef.current = null;
        apply(zoomAt(current, toImage(current, rect, p), 2));
        return;
      }
      lastTapRef.current = { t: e.timeStamp, p };
    }
    snapshot(livePointers.current, rect);
  };

  const zoomButton = (factor: number): void => {
    const c = { x: (current[0] + current[2]) / 2, y: (current[1] + current[3]) / 2 };
    apply(zoomAt(current, c, factor));
  };

  const overlayButton =
    'flex size-11 items-center justify-center rounded-full border border-border bg-surface/95 text-fg shadow-card transition hover:border-brand/60 hover:bg-surface-2 active:scale-95';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative overflow-hidden rounded-3xl border border-border shadow-card">
        <div
          ref={boxRef}
          className="aspect-[4/3] w-full cursor-grab touch-none select-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <FloorMap {...mapProps} floor={floor} view={current} />
        </div>
        {/* Nút nằm NGOÀI vùng kéo → bấm nút không làm bản đồ trượt. */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          <button
            type="button"
            className={overlayButton}
            aria-label={m.visitor.zoomIn}
            title={m.visitor.zoomIn}
            onClick={() => {
              zoomButton(BUTTON_ZOOM);
            }}
          >
            <Plus className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={overlayButton}
            aria-label={m.visitor.zoomOut}
            title={m.visitor.zoomOut}
            onClick={() => {
              zoomButton(1 / BUTTON_ZOOM);
            }}
          >
            <Minus className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      {/* Nút điều khiển đặt DƯỚI bản đồ → không che chấm "Bạn đang ở đây" hay đường đi. */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={view === null}
          onClick={() => {
            setView(null);
          }}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-extrabold text-brand-fg shadow-card transition hover:bg-brand-strong active:scale-95 disabled:bg-surface-2 disabled:text-muted disabled:shadow-none"
        >
          <LocateFixed className="size-5" aria-hidden="true" />
          {m.visitor.recenter}
        </button>
        {overlay}
      </div>
      <p className="flex items-center gap-1.5 px-1 text-sm text-muted">
        <Hand className="size-4 shrink-0" aria-hidden="true" />
        {m.visitor.mapGestureHint}
      </p>
    </div>
  );
}
