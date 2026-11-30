import type { Point, WalkableGridData } from '@/schemas/building.schema';
import { decodeBinaryRle, encodeBinaryRle } from '@/services/map/rle';
import type { PixelMask } from '@/services/map/image-ops';

/** Kích thước 1 ô lưới (px). Ô đi được khi MỌI pixel trong ô đều đi được (an toàn, không lọt qua vạch mảnh). */
export const DEFAULT_CELL_SIZE = 2;

export interface WalkGrid {
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  /** 1 = đi được. */
  readonly cells: Uint8Array;
}

export function pixelMaskToGrid(mask: PixelMask, width: number, height: number, cellSize = DEFAULT_CELL_SIZE): WalkGrid {
  const cols = Math.floor(width / cellSize);
  const rows = Math.floor(height / cellSize);
  const cells = new Uint8Array(cols * rows);
  for (let cy = 0; cy < rows; cy += 1) {
    for (let cx = 0; cx < cols; cx += 1) {
      let all = 1;
      for (let dy = 0; dy < cellSize && all; dy += 1) {
        const row = (cy * cellSize + dy) * width;
        for (let dx = 0; dx < cellSize; dx += 1) {
          if (!mask[row + cx * cellSize + dx]) {
            all = 0;
            break;
          }
        }
      }
      cells[cy * cols + cx] = all;
    }
  }
  return { cols, rows, cellSize, cells };
}

export function encodeGrid(grid: WalkGrid): WalkableGridData {
  return { cellSize: grid.cellSize, cols: grid.cols, rows: grid.rows, rle: encodeBinaryRle(grid.cells) };
}

export function decodeGrid(data: WalkableGridData): WalkGrid {
  return {
    cols: data.cols,
    rows: data.rows,
    cellSize: data.cellSize,
    cells: decodeBinaryRle(data.rle, data.cols * data.rows),
  };
}

export function isWalkable(grid: WalkGrid, index: number): boolean {
  return (grid.cells[index] ?? 0) === 1;
}

export function pointToCell(grid: WalkGrid, p: Point): number {
  const cx = Math.min(grid.cols - 1, Math.max(0, Math.floor(p.x / grid.cellSize)));
  const cy = Math.min(grid.rows - 1, Math.max(0, Math.floor(p.y / grid.cellSize)));
  return cy * grid.cols + cx;
}

export function cellCenter(grid: WalkGrid, index: number): Point {
  const cx = index % grid.cols;
  const cy = (index - cx) / grid.cols;
  return { x: (cx + 0.5) * grid.cellSize, y: (cy + 0.5) * grid.cellSize };
}

/** Nhãn mảng liên thông 4 hướng trên lưới (khớp với luật di chuyển không cắt góc). */
export function labelGridComponents(grid: WalkGrid): { labels: Int32Array; sizes: number[]; main: number } {
  const { cols, rows, cells } = grid;
  const labels = new Int32Array(cells.length).fill(-1);
  const sizes: number[] = [];
  const stack = new Int32Array(cells.length);
  for (let start = 0; start < cells.length; start += 1) {
    if (!cells[start] || (labels[start] ?? -1) >= 0) continue;
    const id = sizes.length;
    let top = 0;
    stack[top++] = start;
    labels[start] = id;
    let size = 0;
    while (top > 0) {
      const i = stack[--top] ?? 0;
      size += 1;
      const x = i % cols;
      const y = (i - x) / cols;
      const ns = [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, y > 0 ? i - cols : -1, y < rows - 1 ? i + cols : -1];
      for (const n of ns) {
        if (n >= 0 && cells[n] && labels[n] === -1) {
          labels[n] = id;
          stack[top++] = n;
        }
      }
    }
    sizes.push(size);
  }
  let main = -1;
  let best = 0;
  sizes.forEach((s, id) => {
    if (s > best) {
      best = s;
      main = id;
    }
  });
  return { labels, sizes, main };
}

/**
 * Tìm ô đi được gần nhất (theo khoảng cách Euclid tới tâm ô) thoả điều kiện,
 * quét theo vòng vuông mở rộng dần. null nếu không có trong bán kính.
 */
export function nearestCell(
  grid: WalkGrid,
  p: Point,
  maxRadiusPx: number,
  accept: (index: number) => boolean,
  distanceTo?: (center: Point) => number,
): number | null {
  const measure = distanceTo ?? ((c: Point): number => Math.hypot(c.x - p.x, c.y - p.y));
  const cx0 = Math.floor(p.x / grid.cellSize);
  const cy0 = Math.floor(p.y / grid.cellSize);
  const maxR = Math.ceil(maxRadiusPx / grid.cellSize);
  let best: number | null = null;
  let bestDist = Infinity;
  for (let r = 0; r <= maxR; r += 1) {
    // Chỉ dừng sớm khi đo khoảng cách tới chính điểm p (vòng xa hơn chắc chắn không tốt hơn).
    if (distanceTo === undefined && best !== null && (r - 1) * grid.cellSize > bestDist) break;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx0 + dx;
        const y = cy0 + dy;
        if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) continue;
        const idx = y * grid.cols + x;
        if (!isWalkable(grid, idx) || !accept(idx)) continue;
        const d = measure(cellCenter(grid, idx));
        if (d < bestDist) {
          bestDist = d;
          best = idx;
        }
      }
    }
  }
  return best;
}
