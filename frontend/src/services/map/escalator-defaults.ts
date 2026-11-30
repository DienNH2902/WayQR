import type { Building, Connector, Floor, VerticalDirection } from '@/schemas/building.schema';
import { distance } from '@/services/geometry/vector';
import { adjacentFloor, suggestEscalatorTarget } from '@/services/map/floor-transform';

/**
 * Chiều MẶC ĐỊNH cho thang cuốn / thang băng tải (quy ước phổ biến ở TTTM Việt Nam):
 * mỗi cặp thang đứng cạnh nhau → chiếc BÊN PHẢI chạy LÊN, chiếc BÊN TRÁI chạy XUỐNG
 * (trái/phải theo bản vẽ). Đủ mọi trường hợp:
 *
 * | Vị trí thang           | Tầng thấp nhất            | Tầng giữa      | Tầng cao nhất              |
 * |------------------------|---------------------------|----------------|----------------------------|
 * | Bên phải của cặp       | Lên                       | Lên            | Điểm xuống (của thang lên) |
 * | Bên trái của cặp       | Điểm xuống (của thang xuống) | Xuống       | Xuống                      |
 * | Đứng một mình          | Lên                       | Lên            | Xuống                      |
 *
 * "Điểm xuống" = chỗ khách bước ra khi đi thang từ tầng khác tới (không lên thang tại đây) → direction = null,
 * nhưng vẫn là điểm đến của thang tầng kế bên nên KHÔNG bị tắt.
 * Admin luôn sửa lại được từng thang trong trình biên tập nếu thực tế khác.
 */

const PAIR_DISTANCE_RATIO = 0.08;

function isMovingWalk(c: Connector): boolean {
  return c.kind === 'escalator' || c.kind === 'travelator';
}

/** Ghép cặp các thang cùng loại đứng gần nhau nhất (tham lam theo khoảng cách). */
export function pairConnectors(floor: Floor): { pairs: [Connector, Connector][]; singles: Connector[] } {
  const list = floor.connectors.filter(isMovingWalk);
  const maxDist = floor.image.width * PAIR_DISTANCE_RATIO;
  const candidates: { a: Connector; b: Connector; d: number }[] = [];
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const a = list[i];
      const b = list[j];
      if (!a || b?.kind !== a.kind) continue;
      const d = distance(a.point, b.point);
      if (d <= maxDist) candidates.push({ a, b, d });
    }
  }
  candidates.sort((x, y) => x.d - y.d);
  const used = new Set<string>();
  const pairs: [Connector, Connector][] = [];
  for (const { a, b } of candidates) {
    if (used.has(a.id) || used.has(b.id)) continue;
    used.add(a.id);
    used.add(b.id);
    pairs.push(a.point.x <= b.point.x ? [a, b] : [b, a]);
  }
  return { pairs, singles: list.filter((c) => !used.has(c.id)) };
}

/** Chiều mặc định (chưa có điểm đến) cho mọi thang cuốn/băng tải của 1 tầng. */
export function defaultDirections(building: Building, floor: Floor): Map<string, VerticalDirection | null> {
  const hasAbove = adjacentFloor(building, floor.id, 'up') !== null;
  const hasBelow = adjacentFloor(building, floor.id, 'down') !== null;
  const result = new Map<string, VerticalDirection | null>();
  const { pairs, singles } = pairConnectors(floor);
  for (const [left, right] of pairs) {
    result.set(right.id, hasAbove ? 'up' : null);
    result.set(left.id, hasBelow ? 'down' : null);
  }
  for (const c of singles) {
    result.set(c.id, hasAbove ? 'up' : hasBelow ? 'down' : null);
  }
  return result;
}

/** Áp chiều mặc định + tự tìm điểm đến ở tầng kế bên cho TOÀN BỘ tòa nhà. */
export function applyDefaultEscalatorDirections(building: Building): Building {
  const withDirections: Building = {
    ...building,
    floors: building.floors.map((floor) => {
      const dirs = defaultDirections(building, floor);
      return {
        ...floor,
        connectors: floor.connectors.map((c) =>
          dirs.has(c.id) ? { ...c, direction: dirs.get(c.id) ?? null, target: null } : c,
        ),
      };
    }),
  };
  // Tìm điểm đến sau khi mọi tầng đã có thang (dùng phép biến đổi theo cụm thang máy).
  return {
    ...withDirections,
    floors: withDirections.floors.map((floor) => ({
      ...floor,
      connectors: floor.connectors.map((c) =>
        isMovingWalk(c) && c.direction ? { ...c, target: suggestEscalatorTarget(withDirections, floor, c, c.direction) } : c,
      ),
    })),
  };
}
