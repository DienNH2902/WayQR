'use client';

import { useId, useState } from 'react';
import { CATEGORY_META } from '@/constants/categories';
import { brandLogoUrl } from '@/constants/brands';
import { cn } from '@/lib/cn';
import { logoSrc } from '@/lib/logo-src';
import type { BBox, Floor, Poi, PoiCategory } from '@/schemas/building.schema';

/** Loại điểm dùng biểu tượng chung (rõ nghĩa hơn ảnh cắt từ bản vẽ). */
const ICON_CATEGORIES: ReadonlySet<PoiCategory> = new Set(['toilet', 'baby-care', 'info', 'atm', 'health', 'entrance', 'other']);

/**
 * Vùng cắt quanh logo/tên trên bản vẽ:
 * - có `logoBox` (admin/seed chỉ định) → dùng đúng vùng đó,
 * - không có → lấy khung ô cửa hàng, nới ra quanh vị trí chữ tên để KHÔNG cắt mất chữ.
 */
function cropBox(poi: Poi, floor: Floor): BBox {
  const W = floor.image.width;
  const H = floor.image.height;
  if (poi.logoBox) {
    const [x0, y0, x1, y1] = poi.logoBox;
    return [Math.max(0, x0 - 4), Math.max(0, y0 - 4), Math.min(W, x1 + 4), Math.min(H, y1 + 4)];
  }
  // Khung quanh chữ tên (đủ rộng cho tên dài, đủ thấp để chữ to), giới hạn trong ô cửa hàng nếu ô nhỏ hơn.
  const k = W / 2000;
  const [bx0, by0, bx1, by1] = poi.bbox;
  // Ô dựng đứng (chữ viết dọc) → khung đứng; còn lại khung nằm ngang.
  const vertical = by1 - by0 > (bx1 - bx0) * 1.6;
  const halfW = (vertical ? 22 : 60) * k;
  const halfH = (vertical ? 60 : 22) * k;
  const x0 = poi.point.x - halfW;
  const y0 = poi.point.y - halfH;
  const x1 = poi.point.x + halfW;
  const y1 = poi.point.y + halfH;
  return [Math.max(0, x0), Math.max(0, y0), Math.min(W, x1), Math.min(H, y1)];
}

/**
 * Logo điểm đến (theo thứ tự ưu tiên):
 * 0) logo admin chọn (poi.logoUrl: tải lên, thư viện dùng chung hoặc logo có sẵn),
 * 1) logo thương hiệu chính thức (public/brands) nếu có,
 * 2) nếu không: logo/tên cắt đúng từ ô cửa hàng trên bản vẽ sơ đồ,
 * 3) tiện ích (WC, ATM, quầy thông tin…) chưa có logo riêng: biểu tượng chung dễ hiểu.
 */
export function PoiLogo({ poi, floor, className }: { poi: Poi; floor: Floor; className?: string }) {
  const brandUrl = brandLogoUrl(poi.name.vi);
  const [brandFailed, setBrandFailed] = useState(false);
  // Logo admin chọn tải lỗi (vd. đã bị xoá khỏi thư viện) → quay về logo mặc định.
  const [failedLogo, setFailedLogo] = useState<string | null>(null);
  const clipId = `logo-${useId().replace(/:/g, '')}`;
  const tile = cn('flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white', className);

  if (poi.logoUrl && failedLogo !== poi.logoUrl) {
    const logoUrl = poi.logoUrl;
    return (
      <span className={cn(tile, 'p-1.5')}>
        <img
          src={logoSrc(logoUrl)}
          alt=""
          className="max-h-full max-w-full object-contain"
          onError={() => {
            setFailedLogo(logoUrl);
          }}
        />
      </span>
    );
  }
  if (ICON_CATEGORIES.has(poi.category)) {
    return (
      <span className={cn(tile, 'border-transparent bg-surface-2 text-3xl')} aria-hidden="true">
        {CATEGORY_META[poi.category].icon}
      </span>
    );
  }
  if (brandUrl && !brandFailed) {
    return (
      <span className={cn(tile, 'p-1.5')}>
        <img
          src={brandUrl}
          alt=""
          className="max-h-full max-w-full object-contain"
          onError={() => {
            setBrandFailed(true);
          }}
        />
      </span>
    );
  }
  const [x0, y0, x1, y1] = cropBox(poi, floor);
  return (
    <span className={cn(tile, 'p-1')} aria-hidden="true">
      <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} preserveAspectRatio="xMidYMid meet" className="size-full">
        <defs>
          <clipPath id={clipId}>
            <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={(x1 - x0) * 0.06} />
          </clipPath>
        </defs>
        <image clipPath={`url(#${clipId})`} href={floor.image.displaySrc ?? floor.image.src} x={0} y={0} width={floor.image.width} height={floor.image.height} />
      </svg>
    </span>
  );
}
