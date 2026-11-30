'use client';

import { useId, type ReactNode } from 'react';
import { useI18n } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import type { BBox, Floor, Point } from '@/schemas/building.schema';

export interface FloorMapProps {
  floor: Floor;
  /** Vùng nhìn [x0, y0, x1, y1] trên ảnh. Mặc định: cả tầng. */
  view?: BBox | undefined;
  /** Đoạn đường còn lại (nét đứt nhạt, chạy chậm theo hướng đi). */
  route?: readonly Point[] | undefined;
  /** Đoạn đang đi (nét đậm, có đầu mũi tên). */
  current?: readonly Point[] | undefined;
  /** Vị trí người dùng (chấm xanh nhấp nháy). */
  you?: Point | null | undefined;
  /** Nơi đến (cờ đỏ). */
  destination?: Point | null | undefined;
  /** Khung cửa hàng nơi đến (tô cam nhạt). */
  destinationBox?: BBox | null | undefined;
  className?: string | undefined;
  /** Lớp SVG bổ sung. */
  children?: ReactNode;
  label: string;
}

/** Màu đầu mũi tên — tương phản với thân đường đi màu xanh. */
export const ARROW_HEAD = '#f97316';

const toPoints = (pts: readonly Point[]): string => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** Vùng nhìn bao quanh các điểm, có lề và kích thước tối thiểu, không vượt khỏi `limit`. */
export function viewAround(floor: Floor, points: readonly Point[], padRatio = 0.06, limit?: BBox, aspect = 4 / 3): BBox {
  const [lx0, ly0, lx1, ly1] = limit ?? [0, 0, floor.image.width, floor.image.height];
  const W = lx1 - lx0;
  const H = ly1 - ly0;
  if (points.length === 0) return [lx0, ly0, lx1, ly1];
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of points) {
    x0 = Math.min(x0, p.x);
    y0 = Math.min(y0, p.y);
    x1 = Math.max(x1, p.x);
    y1 = Math.max(y1, p.y);
  }
  const pad = floor.image.width * padRatio;
  x0 -= pad;
  y0 -= pad;
  x1 += pad;
  y1 += pad;
  // Khung tối thiểu đủ nhỏ để đường đi to, rõ trên điện thoại nhưng vẫn thấy cửa hàng xung quanh.
  const minW = Math.min(W, floor.image.width * 0.24);
  const minH = Math.min(H, floor.image.height * 0.24);
  if (x1 - x0 < minW) {
    const c = (x0 + x1) / 2;
    x0 = c - minW / 2;
    x1 = c + minW / 2;
  }
  if (y1 - y0 < minH) {
    const c = (y0 + y1) / 2;
    y0 = c - minH / 2;
    y1 = c + minH / 2;
  }
  // Nới khung theo đúng tỉ lệ khung hiển thị → không phải chèn khoảng trống/ảnh thừa hai bên.
  if ((x1 - x0) / (y1 - y0) < aspect) {
    const w = Math.min(W, (y1 - y0) * aspect);
    const c = (x0 + x1) / 2;
    x0 = c - w / 2;
    x1 = c + w / 2;
  } else {
    const h = Math.min(H, (x1 - x0) / aspect);
    const c = (y0 + y1) / 2;
    y0 = c - h / 2;
    y1 = c + h / 2;
  }
  // Dịch khung vào trong giới hạn thay vì cắt (giữ nguyên kích thước nếu có thể).
  const shiftX = x0 < lx0 ? lx0 - x0 : x1 > lx1 ? lx1 - x1 : 0;
  const shiftY = y0 < ly0 ? ly0 - y0 : y1 > ly1 ? ly1 - y1 : 0;
  return [
    Math.max(lx0, x0 + shiftX),
    Math.max(ly0, y0 + shiftY),
    Math.min(lx1, x1 + shiftX),
    Math.min(ly1, y1 + shiftY),
  ];
}

/**
 * Bản đồ tầng cho khách: ảnh sơ đồ + đúng 3 loại ký hiệu (bạn ở đây · đường đi · nơi đến).
 * Không vẽ thêm chấm/điểm nào khác để người dùng không bị rối.
 */
export function FloorMap({ floor, view, route, current, you, destination, destinationBox, className, children, label }: FloorMapProps) {
  const id = useId().replace(/:/g, '');
  const [x0, y0, x1, y1] = view ?? [0, 0, floor.image.width, floor.image.height];
  const vw = Math.max(1, x1 - x0);
  const vh = Math.max(1, y1 - y0);
  const u = Math.max(vw, vh * 1.4) / 100;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`${x0} ${y0} ${vw} ${vh}`}
      preserveAspectRatio="xMidYMid meet"
      className={cn('block h-full w-full bg-white', className)}
    >
      <defs>
        {/* Đầu mũi tên màu cam (khác thân xanh), viền trắng → nhìn ra ngay hướng đi. */}
        <marker
          id={`arrow-${id}`}
          viewBox="-2 -2 14 14"
          refX="5"
          refY="5"
          markerWidth="4.6"
          markerHeight="4.6"
          orient="auto-start-reverse"
          overflow="visible"
        >
          <path d="M0,0 L10,5 L0,10 L2.5,5 z" fill={ARROW_HEAD} stroke="#ffffff" strokeWidth="1.4" strokeLinejoin="round" />
        </marker>
        {/* Vùng lọc tính theo khung nhìn: đường thẳng đứng/ngang (khung bao rộng 0) vẫn hiện đủ. */}
        <filter id={`shadow-${id}`} filterUnits="userSpaceOnUse" x={x0} y={y0} width={vw} height={vh}>
          <feDropShadow dx="0" dy={u * 0.25} stdDeviation={u * 0.35} floodOpacity="0.35" />
        </filter>
        {/* Ký hiệu (có kích thước thật) dùng vùng lọc theo khung bao — đúng cả khi nằm trong nhóm có dịch chuyển. */}
        <clipPath id={`clip-${id}`}>
          <rect x={x0} y={y0} width={vw} height={vh} />
        </clipPath>
        <filter id={`marker-shadow-${id}`} x="-60%" y="-60%" width="220%" height="220%">
          <feDropShadow dx="0" dy={u * 0.25} stdDeviation={u * 0.35} floodOpacity="0.35" />
        </filter>
      </defs>
      {/* Chỉ hiện đúng vùng đã chọn — phần ảnh ngoài vùng (chú thích, tiêu đề) bị cắt bỏ. */}
      <g clipPath={`url(#clip-${id})`}>
      <image href={floor.image.displaySrc ?? floor.image.src} x={0} y={0} width={floor.image.width} height={floor.image.height} />
      {/* Làm nhạt ảnh nền để đường đi nổi bật. */}
      <rect x={x0} y={y0} width={vw} height={vh} fill="#ffffff" opacity={0.12} />

      {destinationBox && (
        <rect
          x={destinationBox[0]}
          y={destinationBox[1]}
          width={destinationBox[2] - destinationBox[0]}
          height={destinationBox[3] - destinationBox[1]}
          fill="rgba(249,115,22,0.22)"
          stroke="#f97316"
          strokeWidth={u * 0.45}
          rx={u * 0.6}
        />
      )}

      {route && route.length > 1 && (
        <polyline
          className="route-flow"
          points={toPoints(route)}
          fill="none"
          stroke="var(--route)"
          strokeOpacity={0.55}
          strokeWidth={u * 0.9}
          strokeDasharray={`${u * 1.6} ${u * 1.4}`}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {current && current.length > 1 && (
        <g filter={`url(#shadow-${id})`}>
          <polyline points={toPoints(current)} fill="none" stroke="#ffffff" strokeWidth={u * 2.4} strokeLinecap="round" strokeLinejoin="round" />
          <polyline
            points={toPoints(current)}
            fill="none"
            stroke="var(--route)"
            strokeWidth={u * 1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            markerEnd={`url(#arrow-${id})`}
          />
        </g>
      )}

      {destination && (
        <g transform={`translate(${destination.x} ${destination.y})`} filter={`url(#marker-shadow-${id})`}>
          {/* Ghim hình giọt nước, đầu nhọn chạm đúng vị trí. */}
          <path
            d={`M0 0 C ${-u * 0.6} ${-u * 1.6}, ${-u * 2.4} ${-u * 3}, ${-u * 2.4} ${-u * 4.6} A ${u * 2.4} ${u * 2.4} 0 1 1 ${u * 2.4} ${-u * 4.6} C ${u * 2.4} ${-u * 3}, ${u * 0.6} ${-u * 1.6}, 0 0 Z`}
            fill="#dc2626"
            stroke="#ffffff"
            strokeWidth={u * 0.35}
          />
          <circle cx={0} cy={-u * 4.6} r={u * 0.95} fill="#ffffff" />
        </g>
      )}

      {you && (
        <g transform={`translate(${you.x} ${you.y})`}>
          <circle className="you-pulse" r={u * 2.4} fill="#2563eb" />
          <circle r={u * 2.4} fill="#ffffff" filter={`url(#marker-shadow-${id})`} />
          <circle r={u * 1.6} fill="#2563eb" />
        </g>
      )}
      {children}
      </g>
    </svg>
  );
}

/** Chú thích ký hiệu bản đồ — luôn hiện cùng bản đồ để không ai hiểu nhầm. */
export function MapLegend({ showDestination }: { showDestination: boolean }) {
  const { m } = useI18n();
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-sm font-semibold text-muted">
      <li className="flex items-center gap-1.5">
        <span className="relative inline-flex size-4 items-center justify-center rounded-full bg-white shadow">
          <span className="size-2.5 rounded-full bg-[#2563eb]" />
        </span>
        {m.visitor.youAreHereShort}
      </li>
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 28 10" className="h-2.5 w-7" aria-hidden="true">
          <path d="M1 5 H20" stroke="var(--route)" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M18 1 L27 5 L18 9 Z" fill={ARROW_HEAD} stroke="#ffffff" strokeWidth="0.8" strokeLinejoin="round" />
        </svg>
        {m.visitor.legendRoute}
      </li>
      {showDestination && (
        <li className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 26" className="h-4 w-3.5" aria-hidden="true">
            <path d="M10 25 C8 19 1 15 1 9 A9 9 0 1 1 19 9 C19 15 12 19 10 25 Z" fill="#dc2626" />
            <circle cx="10" cy="9" r="3.5" fill="#fff" />
          </svg>
          {m.visitor.legendEnd}
        </li>
      )}
    </ul>
  );
}
