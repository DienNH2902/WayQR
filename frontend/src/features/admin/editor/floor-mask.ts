import type { MaskEdit } from '@/schemas/building.schema';
import { pixelMaskToGrid, type WalkGrid } from '@/services/map/grid';
import { buildPixelMask, computeCorridorCandidates, type PixelMask, type RgbaImage } from '@/services/map/image-ops';

/**
 * Tính vùng đi được (pixel + lưới) cho 1 tầng, có bộ nhớ đệm theo nội dung thao tác
 * để không tính lại khi chỉ đổi tên điểm đến.
 */
export interface FloorMaskResult {
  mask: PixelMask;
  grid: WalkGrid;
}

const candidateCache = new WeakMap<RgbaImage, PixelMask>();
const resultCache = new Map<string, FloorMaskResult>();
const RESULT_CACHE_LIMIT = 6;

export function getCandidates(img: RgbaImage): PixelMask {
  let c = candidateCache.get(img);
  if (!c) {
    c = computeCorridorCandidates(img);
    candidateCache.set(img, c);
  }
  return c;
}

export function computeFloorMask(floorKey: string, img: RgbaImage, edits: readonly MaskEdit[]): FloorMaskResult {
  const key = `${floorKey}|${img.width}x${img.height}|${JSON.stringify(edits)}`;
  const cached = resultCache.get(key);
  if (cached) return cached;
  const mask = buildPixelMask(img, edits, getCandidates(img));
  const result = { mask, grid: pixelMaskToGrid(mask, img.width, img.height) };
  resultCache.set(key, result);
  if (resultCache.size > RESULT_CACHE_LIMIT) {
    const oldest = resultCache.keys().next();
    if (!oldest.done) resultCache.delete(oldest.value);
  }
  return result;
}
