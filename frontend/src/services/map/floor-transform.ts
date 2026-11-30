import type { Building, Connector, Floor, FloorId, Point } from '@/schemas/building.schema';
import { distance } from '@/services/geometry/vector';

/**
 * Ước lượng phép biến đổi toạ độ giữa 2 tầng dựa trên các cụm thang máy cùng tên (groupId).
 * Không cần admin căn tầng: thang máy luôn nằm cùng vị trí ở mọi tầng.
 */
export type Transform = (p: Point) => Point;

function elevatorPoints(floor: Floor): Map<string, Point> {
  const map = new Map<string, Point>();
  for (const c of floor.connectors) if (c.kind === 'elevator' && c.groupId) map.set(c.groupId, c.point);
  return map;
}

/** Giải hệ 3x3 bằng quy tắc Cramer. null nếu suy biến. */
function solve3(m: readonly number[], v: readonly number[]): [number, number, number] | null {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0] = m;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (Math.abs(det) < 1e-9) return null;
  const [p = 0, q = 0, r = 0] = v;
  const x = (p * (e * i - f * h) - b * (q * i - f * r) + c * (q * h - e * r)) / det;
  const y = (a * (q * i - f * r) - p * (d * i - f * g) + c * (d * r - q * g)) / det;
  const z = (a * (e * r - q * h) - b * (d * r - q * g) + p * (d * h - e * g)) / det;
  return [x, y, z];
}

export function estimateFloorTransform(from: Floor, to: Floor): Transform {
  const a = elevatorPoints(from);
  const b = elevatorPoints(to);
  const pairs: [Point, Point][] = [];
  for (const [group, p] of a) {
    const q = b.get(group);
    if (q) pairs.push([p, q]);
  }
  const fallback: Transform = (p) => ({
    x: (p.x / from.image.width) * to.image.width,
    y: (p.y / from.image.height) * to.image.height,
  });
  if (pairs.length >= 3) {
    // Affine bình phương tối thiểu: x' = a1 x + a2 y + a3; y' = b1 x + b2 y + b3.
    let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0;
    let tx = [0, 0, 0];
    let ty = [0, 0, 0];
    for (const [p, q] of pairs) {
      sxx += p.x * p.x;
      sxy += p.x * p.y;
      sx += p.x;
      syy += p.y * p.y;
      sy += p.y;
      tx = [(tx[0] ?? 0) + p.x * q.x, (tx[1] ?? 0) + p.y * q.x, (tx[2] ?? 0) + q.x];
      ty = [(ty[0] ?? 0) + p.x * q.y, (ty[1] ?? 0) + p.y * q.y, (ty[2] ?? 0) + q.y];
    }
    const m = [sxx, sxy, sx, sxy, syy, sy, sx, sy, pairs.length];
    const ax = solve3(m, tx);
    const ay = solve3(m, ty);
    if (ax && ay) {
      return (p) => ({ x: ax[0] * p.x + ax[1] * p.y + ax[2], y: ay[0] * p.x + ay[1] * p.y + ay[2] });
    }
  }
  if (pairs.length >= 2) {
    const [[p1, q1], [p2, q2]] = pairs as [[Point, Point], [Point, Point]];
    const dp = distance(p1, p2);
    const s = dp > 1 ? distance(q1, q2) / dp : 1;
    return (p) => ({ x: q1.x + (p.x - p1.x) * s, y: q1.y + (p.y - p1.y) * s });
  }
  if (pairs.length === 1) {
    const [[p1, q1]] = pairs as [[Point, Point]];
    const sx = to.image.width / from.image.width;
    const sy = to.image.height / from.image.height;
    return (p) => ({ x: q1.x + (p.x - p1.x) * sx, y: q1.y + (p.y - p1.y) * sy });
  }
  return fallback;
}

/** Tầng kề trên/dưới theo level. */
export function adjacentFloor(building: Building, floorId: FloorId, dir: 'up' | 'down'): Floor | null {
  const current = building.floors.find((f) => f.id === floorId);
  if (!current) return null;
  const candidates = building.floors
    .filter((f) => (dir === 'up' ? f.level > current.level : f.level < current.level))
    .sort((a, b) => (dir === 'up' ? a.level - b.level : b.level - a.level));
  return candidates[0] ?? null;
}

/** Gợi ý điểm đến của thang cuốn: thang cuốn/băng tải gần vị trí tương ứng nhất ở tầng kề. */
export function suggestEscalatorTarget(
  building: Building,
  floor: Floor,
  connector: Connector,
  dir: 'up' | 'down',
): Connector['target'] {
  const target = adjacentFloor(building, floor.id, dir);
  if (!target) return null;
  const mapped = estimateFloorTransform(floor, target)(connector.point);
  const nearest = (list: readonly Connector[]): Connector | null => {
    let best: Connector | null = null;
    let bestD = Infinity;
    for (const c of list) {
      const d = distance(c.point, mapped);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  };
  // Ưu tiên thang CÙNG LOẠI (thang cuốn ↔ thang cuốn) trong bán kính hợp lý; không có mới lấy loại khác.
  const radius = target.image.width * 0.12;
  const sameKind = target.connectors.filter((c) => c.kind === connector.kind && distance(c.point, mapped) <= radius);
  const best = nearest(sameKind) ?? nearest(target.connectors.filter((c) => c.kind === 'escalator' || c.kind === 'travelator'));
  return best ? { floorId: target.id, connectorId: best.id } : null;
}
