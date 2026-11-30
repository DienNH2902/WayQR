import type { Point } from '@/schemas/building.schema';
import { cellCenter, isWalkable, type WalkGrid } from '@/services/map/grid';
import { MinHeap } from '@/services/routing/min-heap';

/**
 * Tìm đường trên lưới: di chuyển 8 hướng, KHÔNG cắt góc tường,
 * phạt nhẹ ô sát tường để đường đi nằm giữa hành lang.
 */

const SQRT2 = Math.SQRT2;
const WALL_CLEARANCE_CELLS = 4;
const WALL_PENALTY = 0.5;

/** Hệ số chi phí mỗi ô (>= 1). Ô càng sát tường càng "đắt". */
export function computeWallPenalty(grid: WalkGrid): Float32Array {
  const { cols, rows, cells } = grid;
  const dist = new Int32Array(cells.length).fill(-1);
  const queue = new Int32Array(cells.length);
  let head = 0;
  let tail = 0;
  for (let i = 0; i < cells.length; i += 1) {
    if (!cells[i]) {
      dist[i] = 0;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const i = queue[head++] ?? 0;
    const d = dist[i] ?? 0;
    if (d >= WALL_CLEARANCE_CELLS) continue;
    const x = i % cols;
    const y = (i - x) / cols;
    const ns = [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, y > 0 ? i - cols : -1, y < rows - 1 ? i + cols : -1];
    for (const n of ns) {
      if (n >= 0 && dist[n] === -1) {
        dist[n] = d + 1;
        queue[tail++] = n;
      }
    }
  }
  const penalty = new Float32Array(cells.length);
  for (let i = 0; i < cells.length; i += 1) {
    const d = dist[i] ?? -1;
    penalty[i] =
      d === -1 || d >= WALL_CLEARANCE_CELLS
        ? 1
        : 1 + (WALL_PENALTY * (WALL_CLEARANCE_CELLS - d)) / WALL_CLEARANCE_CELLS;
  }
  return penalty;
}

/** Duyệt các ô kề (8 hướng, không cắt góc). */
function forEachNeighbor(grid: WalkGrid, i: number, visit: (n: number, base: number) => void): void {
  const { cols, rows } = grid;
  const x = i % cols;
  const y = (i - x) / cols;
  const left = x > 0 && isWalkable(grid, i - 1);
  const right = x < cols - 1 && isWalkable(grid, i + 1);
  const up = y > 0 && isWalkable(grid, i - cols);
  const down = y < rows - 1 && isWalkable(grid, i + cols);
  if (left) visit(i - 1, 1);
  if (right) visit(i + 1, 1);
  if (up) visit(i - cols, 1);
  if (down) visit(i + cols, 1);
  if (left && up && isWalkable(grid, i - cols - 1)) visit(i - cols - 1, SQRT2);
  if (right && up && isWalkable(grid, i - cols + 1)) visit(i - cols + 1, SQRT2);
  if (left && down && isWalkable(grid, i + cols - 1)) visit(i + cols - 1, SQRT2);
  if (right && down && isWalkable(grid, i + cols + 1)) visit(i + cols + 1, SQRT2);
}

/** Dijkstra toàn tầng từ 1 ô nguồn → khoảng cách (đơn vị: ô, đã nhân hệ số phạt) tới mọi ô. */
export function computeDistanceField(grid: WalkGrid, penalty: Float32Array, source: number): Float32Array {
  const dist = new Float32Array(grid.cells.length).fill(Infinity);
  if (!isWalkable(grid, source)) return dist;
  const heap = new MinHeap(4096);
  dist[source] = 0;
  heap.push(0, source);
  while (heap.size > 0) {
    const { key, value: i } = heap.pop();
    if (key > (dist[i] ?? Infinity)) continue;
    const pi = penalty[i] ?? 1;
    forEachNeighbor(grid, i, (n, base) => {
      // Làm tròn về float32 TRƯỚC khi so sánh/lưu: nếu không, giá trị lưu trong Float32Array
      // bị làm tròn lên sẽ khiến các ô đẩy qua đẩy lại vô hạn.
      const nd = Math.fround(key + (base * (pi + (penalty[n] ?? 1))) / 2);
      if (nd < (dist[n] ?? Infinity)) {
        dist[n] = nd;
        heap.push(nd, n);
      }
    });
  }
  return dist;
}

/** Lần ngược từ ô đích về nguồn theo trường khoảng cách → dãy ô (nguồn → đích). null nếu không tới được. */
export function traceFieldPath(grid: WalkGrid, field: Float32Array, target: number): number[] | null {
  if (!Number.isFinite(field[target] ?? Infinity)) return null;
  const path = [target];
  let current = target;
  let guard = grid.cells.length;
  while ((field[current] ?? 0) > 0 && guard > 0) {
    guard -= 1;
    let best = -1;
    let bestValue = field[current] ?? Infinity;
    forEachNeighbor(grid, current, (n) => {
      const v = field[n] ?? Infinity;
      if (v < bestValue) {
        bestValue = v;
        best = n;
      }
    });
    if (best < 0) return null;
    current = best;
    path.push(current);
  }
  return path.reverse();
}

/** Kiểm tra đoạn thẳng a→b chỉ đi qua ô đi được (duyệt "supercover" — chạm góc cũng tính). */
export function lineOfSight(grid: WalkGrid, a: Point, b: Point): boolean {
  const cs = grid.cellSize;
  let x = Math.floor(a.x / cs);
  let y = Math.floor(a.y / cs);
  const x1 = Math.floor(b.x / cs);
  const y1 = Math.floor(b.y / cs);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const tDeltaX = dx === 0 ? Infinity : Math.abs(cs / dx);
  const tDeltaY = dy === 0 ? Infinity : Math.abs(cs / dy);
  let tMaxX = dx === 0 ? Infinity : Math.abs(((stepX > 0 ? (x + 1) * cs : x * cs) - a.x) / dx);
  let tMaxY = dy === 0 ? Infinity : Math.abs(((stepY > 0 ? (y + 1) * cs : y * cs) - a.y) / dy);
  const ok = (cx: number, cy: number): boolean =>
    cx >= 0 && cy >= 0 && cx < grid.cols && cy < grid.rows && isWalkable(grid, cy * grid.cols + cx);
  if (!ok(x, y)) return false;
  let guard = grid.cols + grid.rows + 4;
  while ((x !== x1 || y !== y1) && guard > 0) {
    guard -= 1;
    if (Math.abs(tMaxX - tMaxY) < 1e-9) {
      // Đi qua đúng góc ô: cả hai ô kề phải đi được.
      if (!ok(x + stepX, y) || !ok(x, y + stepY)) return false;
      x += stepX;
      y += stepY;
      tMaxX += tDeltaX;
      tMaxY += tDeltaY;
    } else if (tMaxX < tMaxY) {
      x += stepX;
      tMaxX += tDeltaX;
    } else {
      y += stepY;
      tMaxY += tDeltaY;
    }
    if (!ok(x, y)) return false;
  }
  return true;
}

/** Làm mượt: nối thẳng các điểm nhìn thấy nhau (string pulling). Trả về đường gấp khúc pixel. */
export function smoothCellPath(grid: WalkGrid, cells: readonly number[], start?: Point, end?: Point): Point[] {
  const pts = cells.map((c) => cellCenter(grid, c));
  if (start && pts.length > 0) pts[0] = start;
  if (end && pts.length > 1) pts[pts.length - 1] = end;
  if (pts.length <= 2) return pts;
  const first = pts[0];
  if (!first) return pts;
  const out: Point[] = [first];
  let i = 0;
  while (i < pts.length - 1) {
    const anchor = pts[i];
    if (!anchor) break;
    let j = i + 1;
    while (j + 1 < pts.length) {
      const candidate = pts[j + 1];
      if (!candidate || !lineOfSight(grid, anchor, candidate)) break;
      j += 1;
    }
    const next = pts[j];
    if (next) out.push(next);
    i = j;
  }
  return out;
}
