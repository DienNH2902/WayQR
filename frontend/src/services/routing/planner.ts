import { ROUTING_COSTS } from '@/constants/routing';
import { isGroupConnector, type Connector, type ConnectorId, type ConnectorKind, type FloorId, type Point, type PoiId, type QrCode } from '@/schemas/building.schema';
import { cellCenter } from '@/services/map/grid';
import {
  getDistanceField,
  snapToWalkableCell,
  type BuildingRuntime,
  type FloorRuntime,
} from '@/services/routing/building-runtime';
import { smoothCellPath, traceFieldPath } from '@/services/routing/grid-search';
import { err, ok, type Result } from '@/types/common';

/**
 * Cách đi người dùng chọn:
 * - fastest: tự chọn nhanh nhất (mọi loại thang),
 * - elevator / escalator / stairs: CHỈ dùng loại thang đó để đổi tầng (thang cuốn gồm cả thang băng tải).
 */
export const ROUTE_PROFILES = ['fastest', 'elevator', 'escalator', 'stairs'] as const;
export type RouteProfile = (typeof ROUTE_PROFILES)[number];
export const isRouteProfile = (value: unknown): value is RouteProfile => ROUTE_PROFILES.some((p) => p === value);

const PROFILE_KINDS: Record<Exclude<RouteProfile, 'fastest'>, readonly ConnectorKind[]> = {
  elevator: ['elevator'],
  escalator: ['escalator', 'travelator'],
  stairs: ['stairs'],
};

/** Thang này có dùng để đổi tầng được không (đủ dữ liệu) — không xét cách đi. */
export function isUsableConnector(c: Connector): boolean {
  if (isGroupConnector(c.kind)) return c.groupId !== null;
  return c.direction !== null && c.target !== null;
}

/** Loại thang tương ứng với một cách đi (fastest → null = mọi loại). */
export function profileKinds(profile: RouteProfile): readonly ConnectorKind[] | null {
  return profile === 'fastest' ? null : PROFILE_KINDS[profile];
}

/** Điểm đầu/cuối của một chặng đi bộ trên 1 tầng. */
export type LegEnd =
  | { kind: 'qr'; code: QrCode }
  | { kind: 'connector'; connectorId: ConnectorId }
  | { kind: 'poi'; poiId: PoiId }
  | { kind: 'point' };

export interface RoutePlace {
  floorId: FloorId;
  point: Point;
  end: LegEnd;
}

export interface RouteLeg {
  floorId: FloorId;
  /** Đường gấp khúc (pixel ảnh tầng) đã làm mượt. */
  path: Point[];
  start: LegEnd;
  end: LegEnd;
}

export interface RouteTransfer {
  from: Connector;
  fromFloorId: FloorId;
  to: Connector;
  toFloorId: FloorId;
}

export interface RoutePlan {
  /** legs.length === transfers.length + 1; transfers[i] nối legs[i] → legs[i+1]. */
  legs: RouteLeg[];
  transfers: RouteTransfer[];
  costSeconds: number;
}

export type RouteFailure = 'start-not-walkable' | 'target-not-walkable' | 'no-path';

interface GraphNode {
  floorId: FloorId;
  cell: number;
  point: Point;
  end: LegEnd;
  connector: Connector | null;
}

type Edge = { type: 'walk' } | { type: 'transfer' };

function usableForTransfer(c: Connector, profile: RouteProfile): boolean {
  const kinds = profileKinds(profile);
  if (kinds && !kinds.includes(c.kind)) return false;
  return isUsableConnector(c);
}

function transferCost(from: Connector, fromLevel: number, toLevel: number): number {
  const floors = Math.abs(toLevel - fromLevel);
  switch (from.kind) {
    case 'elevator':
      return ROUTING_COSTS.elevatorWaitS + ROUTING_COSTS.elevatorPerFloorS * floors;
    case 'escalator':
      return ROUTING_COSTS.escalatorPerFloorS * Math.max(1, floors);
    case 'travelator':
      return ROUTING_COSTS.travelatorPerFloorS * Math.max(1, floors);
    case 'stairs':
      return ROUTING_COSTS.stairsPerFloorS * Math.max(1, floors);
  }
}

function walkSeconds(fr: FloorRuntime, fieldValue: number): number {
  return (fieldValue * fr.grid.cellSize * fr.floor.metersPerPixel) / ROUTING_COSTS.walkSpeedMps;
}

/**
 * Tìm đường nhanh nhất giữa 2 điểm (có thể khác tầng).
 * Đồ thị cấp cao: điểm đầu, điểm cuối, các thang; cạnh đi bộ tính bằng Dijkstra trên lưới (lười, có cache).
 */
export function planRoute(
  rt: BuildingRuntime,
  from: RoutePlace,
  to: RoutePlace,
  profile: RouteProfile,
): Result<RoutePlan, RouteFailure> {
  const startFloor = rt.floors.get(from.floorId);
  const targetFloor = rt.floors.get(to.floorId);
  if (!startFloor) return err('start-not-walkable');
  if (!targetFloor) return err('target-not-walkable');
  const startCell = snapToWalkableCell(startFloor, from.point);
  if (startCell === null) return err('start-not-walkable');
  const targetCell = snapToWalkableCell(targetFloor, to.point);
  if (targetCell === null) return err('target-not-walkable');

  const nodes: GraphNode[] = [
    { floorId: from.floorId, cell: startCell, point: from.point, end: from.end, connector: null },
    { floorId: to.floorId, cell: targetCell, point: to.point, end: to.end, connector: null },
  ];
  const nodeByConnector = new Map<ConnectorId, number>();
  for (const [floorId, fr] of rt.floors) {
    for (const c of fr.floor.connectors) {
      if (!c.access) continue;
      const cell = snapToWalkableCell(fr, c.access);
      if (cell === null) continue;
      nodeByConnector.set(c.id, nodes.length);
      nodes.push({ floorId, cell, point: c.access, end: { kind: 'connector', connectorId: c.id }, connector: c });
    }
  }
  const levelOf = (floorId: FloorId): number => rt.floors.get(floorId)?.floor.level ?? 0;

  const dist = new Array<number>(nodes.length).fill(Infinity);
  const prev = new Array<number>(nodes.length).fill(-1);
  const prevEdge = new Array<Edge | null>(nodes.length).fill(null);
  const done = new Array<boolean>(nodes.length).fill(false);
  dist[0] = 0;

  for (;;) {
    // Đồ thị nhỏ (vài chục nút) → chọn min tuyến tính là đủ.
    let u = -1;
    let best = Infinity;
    for (let i = 0; i < nodes.length; i += 1) {
      if (!done[i] && (dist[i] ?? Infinity) < best) {
        best = dist[i] ?? Infinity;
        u = i;
      }
    }
    if (u < 0) break;
    if (u === 1) break;
    done[u] = true;
    const node = nodes[u];
    if (!node) break;
    const fr = rt.floors.get(node.floorId);
    if (!fr) continue;

    const relax = (v: number, cost: number, edge: Edge): void => {
      if (done[v]) return;
      const nd = best + cost;
      if (nd < (dist[v] ?? Infinity)) {
        dist[v] = nd;
        prev[v] = u;
        prevEdge[v] = edge;
      }
    };

    // Cạnh đi bộ tới các nút cùng tầng — chỉ mở rộng từ điểm xuất phát và từ điểm vừa xuống thang
    // (đi bộ ngang qua một thang khác không bao giờ ngắn hơn đi thẳng → bỏ để tiết kiệm tính toán).
    if (u === 0 || prevEdge[u]?.type === 'transfer') {
      const field = getDistanceField(fr, node.cell);
      nodes.forEach((other, v) => {
        if (v === u || v === 0 || other.floorId !== node.floorId) return;
        const d = field[other.cell] ?? Infinity;
        if (Number.isFinite(d)) relax(v, walkSeconds(fr, d), { type: 'walk' });
      });
    }

    // Cạnh chuyển tầng.
    const c = node.connector;
    if (c && usableForTransfer(c, profile)) {
      if (isGroupConnector(c.kind)) {
        nodes.forEach((other, v) => {
          const oc = other.connector;
          if (oc?.kind !== c.kind || oc.groupId !== c.groupId || other.floorId === node.floorId) return;
          relax(v, transferCost(c, levelOf(node.floorId), levelOf(other.floorId)), { type: 'transfer' });
        });
      } else if (c.target) {
        const v = nodeByConnector.get(c.target.connectorId);
        const other = v === undefined ? undefined : nodes[v];
        if (v !== undefined && other?.floorId === c.target.floorId) {
          relax(v, transferCost(c, levelOf(node.floorId), levelOf(other.floorId)), { type: 'transfer' });
        }
      }
    }
  }

  if (!Number.isFinite(dist[1] ?? Infinity)) return err('no-path');

  // Dựng lại chuỗi nút.
  const chain: number[] = [];
  for (let v = 1; v >= 0; v = prev[v] ?? -1) {
    chain.push(v);
    if (v === 0) break;
  }
  chain.reverse();

  const legs: RouteLeg[] = [];
  const transfers: RouteTransfer[] = [];
  let legStart: GraphNode | undefined = nodes[0];
  for (let k = 1; k < chain.length; k += 1) {
    const a = nodes[chain[k - 1] ?? -1];
    const b = nodes[chain[k] ?? -1];
    const edge = prevEdge[chain[k] ?? -1];
    if (!a || !b || !edge) return err('no-path');
    if (edge.type === 'walk') {
      const fr = rt.floors.get(a.floorId);
      if (!fr) return err('no-path');
      const cells = traceFieldPath(fr.grid, getDistanceField(fr, a.cell), b.cell);
      if (!cells) return err('no-path');
      const previous = legs[legs.length - 1];
      if (legStart) {
        const path = smoothCellPath(fr.grid, cells, cellCenter(fr.grid, a.cell), cellCenter(fr.grid, b.cell));
        legs.push({ floorId: a.floorId, path, start: legStart.end, end: b.end });
      } else if (previous?.floorId === a.floorId) {
        // Hai đoạn đi bộ liên tiếp cùng tầng (đi ngang qua một thang) → gộp thành 1 chặng.
        const tail = smoothCellPath(fr.grid, cells, cellCenter(fr.grid, a.cell), cellCenter(fr.grid, b.cell));
        legs[legs.length - 1] = { ...previous, path: [...previous.path, ...tail.slice(1)], end: b.end };
      } else {
        return err('no-path');
      }
      legStart = undefined;
    } else {
      if (legStart) {
        // Hai lần chuyển tầng liên tiếp (không đi bộ giữa chừng) → chặng rỗng.
        legs.push({ floorId: a.floorId, path: [a.point], start: legStart.end, end: a.end });
      }
      if (!a.connector || !b.connector) return err('no-path');
      transfers.push({ from: a.connector, fromFloorId: a.floorId, to: b.connector, toFloorId: b.floorId });
      legStart = b;
    }
  }
  if (legStart) {
    // Kết thúc ngay sau khi chuyển tầng hoặc điểm đầu trùng điểm cuối.
    legs.push({ floorId: legStart.floorId, path: [legStart.point], start: legStart.end, end: to.end });
  }
  if (legs.length !== transfers.length + 1) return err('no-path');
  return ok({ legs, transfers, costSeconds: dist[1] ?? 0 });
}
