import type { Building, Floor, FloorId, Point } from '@/schemas/building.schema';
import { decodeGrid, labelGridComponents, nearestCell, pointToCell, isWalkable, type WalkGrid } from '@/services/map/grid';
import { computeDistanceField, computeWallPenalty } from '@/services/routing/grid-search';

/** Dữ liệu đã giải nén + bộ nhớ đệm để tìm đường nhanh trên 1 tầng. */
export interface FloorRuntime {
  readonly floor: Floor;
  readonly grid: WalkGrid;
  readonly penalty: Float32Array;
  readonly labels: Int32Array;
  readonly mainComponent: number;
  readonly fieldCache: Map<number, Float32Array>;
}

export interface BuildingRuntime {
  readonly building: Building;
  readonly floors: ReadonlyMap<FloorId, FloorRuntime>;
}

/** Mỗi trường khoảng cách ~4 byte × số ô (≈1.7 MB với ảnh 2000px) → giới hạn để không tốn RAM điện thoại. */
const FIELD_CACHE_LIMIT = 8;

export function createFloorRuntime(floor: Floor): FloorRuntime {
  const grid = decodeGrid(floor.walkable);
  const { labels, main } = labelGridComponents(grid);
  return {
    floor,
    grid,
    penalty: computeWallPenalty(grid),
    labels,
    mainComponent: main,
    fieldCache: new Map(),
  };
}

export function createBuildingRuntime(building: Building): BuildingRuntime {
  const floors = new Map<FloorId, FloorRuntime>();
  for (const floor of building.floors) floors.set(floor.id, createFloorRuntime(floor));
  return { building, floors };
}

/** Trường khoảng cách từ 1 ô (có bộ nhớ đệm). */
export function getDistanceField(fr: FloorRuntime, source: number): Float32Array {
  const cached = fr.fieldCache.get(source);
  if (cached) {
    // Làm "mới" lại để giữ trong LRU.
    fr.fieldCache.delete(source);
    fr.fieldCache.set(source, cached);
    return cached;
  }
  const field = computeDistanceField(fr.grid, fr.penalty, source);
  fr.fieldCache.set(source, field);
  if (fr.fieldCache.size > FIELD_CACHE_LIMIT) {
    const oldest = fr.fieldCache.keys().next();
    if (!oldest.done) fr.fieldCache.delete(oldest.value);
  }
  return field;
}

/** Ô thuộc lối đi chính tại điểm p, hoặc ô gần nhất trong bán kính nhỏ (dữ liệu cũ lệch vài px). */
export function snapToWalkableCell(fr: FloorRuntime, p: Point, radiusPx = 24): number | null {
  const onMain = (i: number): boolean => fr.mainComponent >= 0 && fr.labels[i] === fr.mainComponent;
  const cell = pointToCell(fr.grid, p);
  if (isWalkable(fr.grid, cell) && onMain(cell)) return cell;
  return nearestCell(fr.grid, p, radiusPx, onMain);
}
