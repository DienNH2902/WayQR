import type { BBox, Point } from '@/schemas/building.schema';
import { floodSimilarColor, type PixelMask, type RgbaImage } from '@/services/map/image-ops';

const SMALL_BOX = 12;
const SEARCH_RADIUS = 20;

function smallBox(p: Point): BBox {
  return [p.x - SMALL_BOX, p.y - SMALL_BOX, p.x + SMALL_BOX, p.y + SMALL_BOX];
}

/**
 * Khung của ô cửa hàng chứa điểm p: tìm pixel màu (không phải lối đi, không phải chữ) gần p,
 * rồi lấy vùng cùng màu liền kề. Không tìm được → khung nhỏ quanh p.
 */
export function regionBBoxAt(img: RgbaImage, walkable: PixelMask, p: Point, small = false): BBox {
  if (small) return smallBox(p);
  const { width, height } = img;
  const px = Math.round(p.x);
  const py = Math.round(p.y);
  let seed: Point | null = null;
  for (let r = 0; r <= SEARCH_RADIUS && !seed; r += 1) {
    for (let dy = -r; dy <= r && !seed; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = px + dx;
        const y = py + dy;
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const i = y * width + x;
        if (walkable[i]) continue;
        const o = i * 4;
        const rr = img.data[o] ?? 0;
        const gg = img.data[o + 1] ?? 0;
        const bb = img.data[o + 2] ?? 0;
        const max = Math.max(rr, gg, bb);
        const min = Math.min(rr, gg, bb);
        // Pixel có màu (ô cửa hàng / icon), bỏ qua chữ tối và nền trắng/xám.
        if (max - min >= 14 && max >= 100) {
          seed = { x, y };
          break;
        }
      }
    }
  }
  if (!seed) return smallBox(p);
  const region = floodSimilarColor(img, seed.x, seed.y);
  if (!region) return smallBox(p);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < region.length; i += 1) {
    if (!region[i]) continue;
    const x = i % width;
    const y = (i - x) / width;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  if (!Number.isFinite(x0)) return smallBox(p);
  // Bao luôn điểm nhãn (chữ có thể nằm sát mép ô).
  return [Math.min(x0, p.x), Math.min(y0, p.y), Math.max(x1, p.x), Math.max(y1, p.y)];
}
