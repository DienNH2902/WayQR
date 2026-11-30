import type { BBox } from '@/schemas/building.schema';
import type { FloorRuntime } from '@/services/routing/building-runtime';

const cache = new WeakMap<FloorRuntime, BBox>();

/**
 * Khung chứa phần "tòa nhà" thật trên ảnh sơ đồ (lối đi chính + các điểm đến),
 * để bản đồ cho khách KHÔNG hiện bảng chú thích, tiêu đề, khoảng trắng thừa của ảnh gốc.
 */
export function contentBounds(fr: FloorRuntime): BBox {
  const cached = cache.get(fr);
  if (cached) return cached;
  const { grid, labels, mainComponent, floor } = fr;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < grid.cells.length; i += 1) {
    if (labels[i] !== mainComponent) continue;
    const cx = i % grid.cols;
    const cy = (i - cx) / grid.cols;
    x0 = Math.min(x0, cx * grid.cellSize);
    y0 = Math.min(y0, cy * grid.cellSize);
    x1 = Math.max(x1, (cx + 1) * grid.cellSize);
    y1 = Math.max(y1, (cy + 1) * grid.cellSize);
  }
  for (const p of floor.pois) {
    if (p.review !== 'approved') continue;
    x0 = Math.min(x0, p.bbox[0]);
    y0 = Math.min(y0, p.bbox[1]);
    x1 = Math.max(x1, p.bbox[2]);
    y1 = Math.max(y1, p.bbox[3]);
  }
  const W = floor.image.width;
  const H = floor.image.height;
  if (!Number.isFinite(x0)) return [0, 0, W, H];
  const pad = W * 0.02;
  const result: BBox = [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(W, x1 + pad), Math.min(H, y1 + pad)];
  cache.set(fr, result);
  return result;
}
