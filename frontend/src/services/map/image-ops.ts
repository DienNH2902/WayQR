import type { MaskEdit } from '@/schemas/building.schema';
import { assertNever } from '@/types/common';

/**
 * Xử lý ảnh sơ đồ bằng THUẬT TOÁN XÁC ĐỊNH (không dùng AI).
 * Dùng chung cho trình biên tập (trình duyệt) và script tạo dữ liệu mẫu (Node).
 */

export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  /** RGBA, 4 byte / pixel. */
  readonly data: Uint8ClampedArray | Uint8Array;
}

/** Mặt nạ pixel: 1 = đi được. */
export type PixelMask = Uint8Array;

export const WALKABLE_DETECTION = {
  /** Màu nền hành lang: xám trung tính sáng. */
  corridorMin: 232,
  corridorMax: 247,
  /** Chênh lệch tối đa giữa các kênh màu để coi là "xám trung tính". */
  neutralTolerance: 8,
  /** Bán kính "mở" hình thái học: cắt các khe nối mảnh (chống lọt vào khoảng thông tầng). */
  openingRadius: 2,
  /** Dung sai màu (mỗi kênh) khi lấy vùng cùng màu của một ô cửa hàng. */
  fillTolerance: 10,
  /** Vùng tô quá lớn (tỉ lệ ảnh) → coi như bấm nhầm nền, bỏ qua. */
  maxFillRatio: 0.35,
} as const;

function pixelAt(img: RgbaImage, i: number): [number, number, number] {
  const o = i * 4;
  return [img.data[o] ?? 0, img.data[o + 1] ?? 0, img.data[o + 2] ?? 0];
}

export function isCorridorColor(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (
    max - min <= WALKABLE_DETECTION.neutralTolerance &&
    max >= WALKABLE_DETECTION.corridorMin &&
    max <= WALKABLE_DETECTION.corridorMax
  );
}

/** Co mặt nạ: pixel giữ lại khi mọi pixel trong ô vuông bán kính r đều = 1. (tách riêng ngang/dọc cho nhanh) */
export function erode(mask: PixelMask, width: number, height: number, r: number): PixelMask {
  const tmp = new Uint8Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    let run = 0;
    const row = y * width;
    // đếm số pixel 1 liên tiếp tới x
    const left = new Int32Array(width);
    for (let x = 0; x < width; x += 1) {
      run = (mask[row + x] ?? 0) ? run + 1 : 0;
      left[x] = run;
    }
    run = 0;
    for (let x = width - 1; x >= 0; x -= 1) {
      run = (mask[row + x] ?? 0) ? run + 1 : 0;
      if ((left[x] ?? 0) > r && run > r) tmp[row + x] = 1;
    }
  }
  const out = new Uint8Array(mask.length);
  const up = new Int32Array(height);
  for (let x = 0; x < width; x += 1) {
    let run = 0;
    for (let y = 0; y < height; y += 1) {
      run = (tmp[y * width + x] ?? 0) ? run + 1 : 0;
      up[y] = run;
    }
    run = 0;
    for (let y = height - 1; y >= 0; y -= 1) {
      run = (tmp[y * width + x] ?? 0) ? run + 1 : 0;
      if ((up[y] ?? 0) > r && run > r) out[y * width + x] = 1;
    }
  }
  return out;
}

/** Nở mặt nạ: pixel = 1 nếu có pixel 1 trong ô vuông bán kính r. */
export function dilate(mask: PixelMask, width: number, height: number, r: number): PixelMask {
  const tmp = new Uint8Array(mask.length);
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    let last = -Infinity;
    for (let x = 0; x < width; x += 1) {
      if (mask[row + x]) last = x;
      if (x - last <= r) tmp[row + x] = 1;
    }
    last = Infinity;
    for (let x = width - 1; x >= 0; x -= 1) {
      if (mask[row + x]) last = x;
      if (last - x <= r) tmp[row + x] = 1;
    }
  }
  const out = new Uint8Array(mask.length);
  for (let x = 0; x < width; x += 1) {
    let last = -Infinity;
    for (let y = 0; y < height; y += 1) {
      if (tmp[y * width + x]) last = y;
      if (y - last <= r) out[y * width + x] = 1;
    }
    last = Infinity;
    for (let y = height - 1; y >= 0; y -= 1) {
      if (tmp[y * width + x]) last = y;
      if (last - y <= r) out[y * width + x] = 1;
    }
  }
  return out;
}

/** Gán nhãn các mảng liên thông 4 hướng. Trả về nhãn (-1 = không thuộc mảng) và diện tích từng mảng. */
export function labelComponents(
  mask: PixelMask,
  width: number,
  height: number,
): { labels: Int32Array; sizes: number[] } {
  const labels = new Int32Array(mask.length).fill(-1);
  const sizes: number[] = [];
  const stack = new Int32Array(mask.length);
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || (labels[start] ?? -1) >= 0) continue;
    const id = sizes.length;
    let top = 0;
    stack[top++] = start;
    labels[start] = id;
    let size = 0;
    while (top > 0) {
      const i = stack[--top] ?? 0;
      size += 1;
      const x = i % width;
      const y = (i - x) / width;
      if (x > 0 && mask[i - 1] && labels[i - 1] === -1) {
        labels[i - 1] = id;
        stack[top++] = i - 1;
      }
      if (x < width - 1 && mask[i + 1] && labels[i + 1] === -1) {
        labels[i + 1] = id;
        stack[top++] = i + 1;
      }
      if (y > 0 && mask[i - width] && labels[i - width] === -1) {
        labels[i - width] = id;
        stack[top++] = i - width;
      }
      if (y < height - 1 && mask[i + width] && labels[i + width] === -1) {
        labels[i + width] = id;
        stack[top++] = i + width;
      }
    }
    sizes.push(size);
  }
  return { labels, sizes };
}

/**
 * "Ứng viên hành lang": pixel màu hành lang, đã "mở" hình thái học để cắt mọi khe nối mảnh
 * (vạch viền khoảng thông tầng rất mảnh và cùng màu nền → phải cắt để không lọt).
 */
export function computeCorridorCandidates(img: RgbaImage): PixelMask {
  const { width, height } = img;
  const raw = new Uint8Array(width * height);
  for (let i = 0; i < raw.length; i += 1) {
    const [r, g, b] = pixelAt(img, i);
    if (isCorridorColor(r, g, b)) raw[i] = 1;
  }
  const r = WALKABLE_DETECTION.openingRadius;
  const opened = dilate(erode(raw, width, height, r), width, height, r);
  // Chỉ giữ phần nằm trong màu hành lang gốc.
  for (let i = 0; i < opened.length; i += 1) if (!raw[i]) opened[i] = 0;
  return opened;
}

/**
 * Tự nhận vùng đi được: CHỈ lấy mảng hành lang lớn nhất.
 * Ưu tiên AN TOÀN: thà thiếu (admin bấm "Tô cả vùng" thêm) còn hơn lọt vào khoảng thông tầng.
 */
export function detectWalkable(img: RgbaImage, candidates: PixelMask = computeCorridorCandidates(img)): PixelMask {
  const { labels, sizes } = labelComponents(candidates, img.width, img.height);
  let largest = -1;
  let best = 0;
  sizes.forEach((s, id) => {
    if (s > best) {
      best = s;
      largest = id;
    }
  });
  const out = new Uint8Array(candidates.length);
  if (largest < 0) return out;
  for (let i = 0; i < out.length; i += 1) if (labels[i] === largest) out[i] = 1;
  return out;
}

/** Tìm pixel thuộc mặt nạ gần (x, y) nhất trong bán kính nhỏ (bấm lệch vài px vẫn trúng). */
function nearestMaskPixel(mask: PixelMask, width: number, height: number, x: number, y: number, radius = 6): number {
  const cx = Math.round(x);
  const cy = Math.round(y);
  for (let r = 0; r <= radius; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const px = cx + dx;
        const py = cy + dy;
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        if (mask[py * width + px]) return py * width + px;
      }
    }
  }
  return -1;
}

/** Có pixel thuộc mặt nạ gần (x, y) không — dùng để báo "không có vùng phù hợp tại điểm bấm". */
export function hasMaskNear(mask: PixelMask, width: number, height: number, x: number, y: number): boolean {
  return nearestMaskPixel(mask, width, height, x, y) >= 0;
}

/** Mảng liên thông (4 hướng) của mặt nạ chứa pixel start. */
function componentOf(mask: PixelMask, width: number, height: number, start: number): PixelMask {
  const region = new Uint8Array(mask.length);
  if (start < 0 || !mask[start]) return region;
  const stack = new Int32Array(mask.length);
  let top = 0;
  stack[top++] = start;
  region[start] = 1;
  while (top > 0) {
    const i = stack[--top] ?? 0;
    const x = i % width;
    const y = (i - x) / width;
    const ns = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
    for (const n of ns) {
      if (n >= 0 && mask[n] && !region[n]) {
        region[n] = 1;
        stack[top++] = n;
      }
    }
  }
  return region;
}

/** Vùng liên thông cùng màu với pixel (x, y) trong dung sai. null nếu vùng quá lớn (bấm nhầm nền). */
export function floodSimilarColor(img: RgbaImage, x: number, y: number): PixelMask | null {
  const { width, height } = img;
  const sx = Math.round(x);
  const sy = Math.round(y);
  if (sx < 0 || sy < 0 || sx >= width || sy >= height) return null;
  const tol = WALKABLE_DETECTION.fillTolerance;
  const [r0, g0, b0] = pixelAt(img, sy * width + sx);
  const region = new Uint8Array(width * height);
  const stack = new Int32Array(width * height);
  let top = 0;
  stack[top++] = sy * width + sx;
  region[sy * width + sx] = 1;
  let count = 0;
  const limit = width * height * WALKABLE_DETECTION.maxFillRatio;
  const similar = (i: number): boolean => {
    const [r, g, b] = pixelAt(img, i);
    return Math.abs(r - r0) <= tol && Math.abs(g - g0) <= tol && Math.abs(b - b0) <= tol;
  };
  while (top > 0) {
    const i = stack[--top] ?? 0;
    count += 1;
    if (count > limit) return null;
    const px = i % width;
    const py = (i - px) / width;
    const neighbors = [
      px > 0 ? i - 1 : -1,
      px < width - 1 ? i + 1 : -1,
      py > 0 ? i - width : -1,
      py < height - 1 ? i + width : -1,
    ];
    for (const n of neighbors) {
      if (n >= 0 && !region[n] && similar(n)) {
        region[n] = 1;
        stack[top++] = n;
      }
    }
  }
  return region;
}

/**
 * "Cọ tô thông minh" chỉ tô lên pixel xám nhạt trung tính (nền hành lang, vạch viền mảnh),
 * KHÔNG tô lên ô cửa hàng có màu, chữ, hay khu kỹ thuật xám đậm → quẹt cẩu thả cũng không làm đường xuyên cửa hàng.
 */
export function isPaintable(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  return max - Math.min(r, g, b) <= 12 && max >= 215;
}

/** Vẽ nét cọ (các hình tròn dọc theo đường gấp khúc). `allow` giới hạn pixel được tô. */
export function paintStroke(
  mask: PixelMask,
  width: number,
  height: number,
  pts: readonly number[],
  radius: number,
  value: 0 | 1,
  allow: (index: number) => boolean = () => true,
): void {
  const stamp = (cx: number, cy: number): void => {
    const r = Math.max(1, radius);
    const x0 = Math.max(0, Math.floor(cx - r));
    const x1 = Math.min(width - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const y1 = Math.min(height - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const i = y * width + x;
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r && allow(i)) mask[i] = value;
      }
    }
  };
  if (pts.length < 2) return;
  let px = pts[0] ?? 0;
  let py = pts[1] ?? 0;
  stamp(px, py);
  for (let k = 2; k + 1 < pts.length; k += 2) {
    const nx = pts[k] ?? px;
    const ny = pts[k + 1] ?? py;
    const steps = Math.max(1, Math.ceil(Math.hypot(nx - px, ny - py) / Math.max(1, radius / 2)));
    for (let s = 1; s <= steps; s += 1) {
      stamp(px + ((nx - px) * s) / steps, py + ((ny - py) * s) / steps);
    }
    px = nx;
    py = ny;
  }
}

export type EditOutcome = 'applied' | 'nothing-here' | 'out-of-bounds';

/**
 * Áp một thao tác lên mặt nạ (sửa trực tiếp).
 * - fill: thêm nguyên mảng "ứng viên hành lang" tại điểm bấm (đã tách sạch khỏi khoảng thông tầng).
 * - block: xoá nguyên mảng đi được tại điểm bấm.
 * - brush / erase: tô / xoá theo nét cọ.
 */
export function applyEdit(mask: PixelMask, img: RgbaImage, edit: MaskEdit, candidates: PixelMask): EditOutcome {
  const { width, height } = img;
  switch (edit.t) {
    case 'fill':
    case 'block': {
      if (edit.x < 0 || edit.y < 0 || edit.x >= width || edit.y >= height) return 'out-of-bounds';
      const source = edit.t === 'fill' ? candidates : mask;
      const start = nearestMaskPixel(source, width, height, edit.x, edit.y);
      if (start < 0) return 'nothing-here';
      const region = componentOf(source, width, height, start);
      const value = edit.t === 'fill' ? 1 : 0;
      for (let i = 0; i < region.length; i += 1) if (region[i]) mask[i] = value;
      return 'applied';
    }
    case 'brush':
      paintStroke(mask, width, height, edit.pts, edit.r, 1, (i) => {
        const [r, g, b] = pixelAt(img, i);
        return isPaintable(r, g, b);
      });
      return 'applied';
    case 'erase':
      paintStroke(mask, width, height, edit.pts, edit.r, 0);
      return 'applied';
    default:
      return assertNever(edit);
  }
}

/** Vùng đi được cuối cùng = nhận diện tự động + lần lượt các thao tác của admin (thao tác sau thắng). */
export function buildPixelMask(
  img: RgbaImage,
  edits: readonly MaskEdit[],
  candidates: PixelMask = computeCorridorCandidates(img),
): PixelMask {
  const mask = detectWalkable(img, candidates);
  for (const edit of edits) applyEdit(mask, img, edit, candidates);
  return mask;
}
