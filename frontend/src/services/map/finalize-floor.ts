import { ACCESS_SEARCH_RADIUS_PX } from '@/constants/routing';
import type { BBox, Floor, Point, QrAnchor } from '@/schemas/building.schema';
import { bearingDeg, bboxCenter, distanceToBBox, length, sub } from '@/services/geometry/vector';
import { cellCenter, encodeGrid, isWalkable, labelGridComponents, nearestCell, pointToCell, type WalkGrid } from '@/services/map/grid';

/**
 * Lối đi "chính" = mảng liên thông LỚN NHẤT của tầng. Các mảng khác (hiện màu cam trong trình biên tập)
 * KHÔNG BAO GIỜ được dùng để chỉ đường — admin phải nối chúng vào lối đi chính nếu đó là lối đi thật.
 */
export function mainComponents(grid: WalkGrid): { labels: Int32Array; isMain: (index: number) => boolean } {
  const { labels, main } = labelGridComponents(grid);
  return { labels, isMain: (index) => main >= 0 && labels[index] === main };
}

/** Điểm trên lối đi chính gần ô cửa hàng nhất. */
export function computePoiAccess(grid: WalkGrid, isMain: (i: number) => boolean, bbox: BBox, label: Point): Point | null {
  const center = bboxCenter(bbox);
  const radius = Math.hypot(bbox[2] - bbox[0], bbox[3] - bbox[1]) / 2 + ACCESS_SEARCH_RADIUS_PX;
  const cell = nearestCell(grid, center, radius, isMain, (c) => distanceToBBox(c, bbox) * 1000 + Math.hypot(c.x - label.x, c.y - label.y));
  return cell === null ? null : cellCenter(grid, cell);
}

/** Điểm trên lối đi chính gần một điểm (thang, QR). */
export function computePointAccess(grid: WalkGrid, isMain: (i: number) => boolean, p: Point): Point | null {
  const cell = nearestCell(grid, p, ACCESS_SEARCH_RADIUS_PX, isMain);
  return cell === null ? null : cellCenter(grid, cell);
}

/**
 * Hướng người đọc nhìn vào bảng QR.
 * - Bảng dán trên tường (điểm chấm nằm ngoài lối đi) → nhìn từ điểm đứng về phía bảng.
 * - Chấm ngay trên lối đi → nhìn về phía bức tường gần nhất.
 */
export function computeFacingDeg(grid: WalkGrid, point: Point, access: Point): number {
  const toSign = sub(point, access);
  if (length(toSign) >= 3) return bearingDeg(toSign);
  const start = pointToCell(grid, access);
  const maxR = Math.ceil(60 / grid.cellSize);
  const cx0 = start % grid.cols;
  const cy0 = (start - cx0) / grid.cols;
  for (let r = 1; r <= maxR; r += 1) {
    let best: Point | null = null;
    let bestD = Infinity;
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx0 + dx;
        const y = cy0 + dy;
        const outside = x < 0 || y < 0 || x >= grid.cols || y >= grid.rows;
        if (outside || !isWalkable(grid, y * grid.cols + x)) {
          const d = Math.hypot(dx, dy);
          if (d < bestD) {
            bestD = d;
            best = { x: dx, y: dy };
          }
        }
      }
    }
    if (best) return bearingDeg(best);
  }
  return -90;
}

/** Tính lại mọi dữ liệu phụ thuộc vùng đi được của 1 tầng (lưới nén, điểm truy cập, hướng QR). */
export function finalizeFloor(floor: Floor, grid: WalkGrid, anchors: readonly QrAnchor[]): { floor: Floor; anchors: QrAnchor[] } {
  const { isMain } = mainComponents(grid);
  const pois = floor.pois.map((poi) => ({ ...poi, access: computePoiAccess(grid, isMain, poi.bbox, poi.point) }));
  const connectors = floor.connectors.map((c) => ({ ...c, access: computePointAccess(grid, isMain, c.point) }));
  const updatedAnchors = anchors.map((a) => {
    if (a.floorId !== floor.id) return a;
    const access = computePointAccess(grid, isMain, a.point);
    return { ...a, access, facingDeg: access ? computeFacingDeg(grid, a.point, access) : a.facingDeg };
  });
  return { floor: { ...floor, walkable: encodeGrid(grid), pois, connectors }, anchors: updatedAnchors };
}
