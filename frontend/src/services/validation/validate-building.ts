import { isGroupConnector, type Building, type FloorId, type Point } from '@/schemas/building.schema';
import { pointToCell } from '@/services/map/grid';
import type { BuildingRuntime } from '@/services/routing/building-runtime';

export type IssueSeverity = 'error' | 'warning';

export type IssueCode =
  | 'poi-unnamed'
  | 'poi-pending-review'
  | 'poi-no-access'
  | 'poi-unreachable'
  | 'connector-no-access'
  | 'escalator-no-direction'
  | 'escalator-no-target'
  | 'elevator-no-group'
  | 'qr-no-access'
  | 'no-qr'
  | 'floor-isolated';

export interface ValidationIssue {
  severity: IssueSeverity;
  code: IssueCode;
  floorId: FloorId | null;
  /** id điểm/thang/mã QR liên quan. */
  refId: string | null;
  /** Vị trí để bản đồ nhảy tới. */
  at: Point | null;
  /** Tên hiển thị (nếu có). */
  name: string;
  count: number;
}

const SEVERITY: Record<IssueCode, IssueSeverity> = {
  'poi-unnamed': 'error',
  'poi-pending-review': 'error',
  'poi-no-access': 'error',
  'poi-unreachable': 'error',
  'connector-no-access': 'error',
  'escalator-no-direction': 'warning',
  'escalator-no-target': 'error',
  'elevator-no-group': 'warning',
  'qr-no-access': 'error',
  'no-qr': 'warning',
  'floor-isolated': 'error',
};

function issue(
  code: IssueCode,
  floorId: FloorId | null,
  refId: string | null,
  at: Point | null,
  name = '',
  count = 0,
): ValidationIssue {
  return { severity: SEVERITY[code], code, floorId, refId, at, name, count };
}

/**
 * Kiểm tra dữ liệu trước khi xuất bản. Lỗi (error) chặn xuất bản; cảnh báo (warning) thì không.
 * Kiểm tra cả "có đường từ MỌI mã QR tới MỌI điểm đến" qua đồ thị các mảng lối đi + thang.
 */
export function validateBuilding(building: Building, rt: BuildingRuntime): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const nodeOf = (floorId: FloorId, p: Point | null): string | null => {
    if (!p) return null;
    const fr = rt.floors.get(floorId);
    if (!fr) return null;
    const label = fr.labels[pointToCell(fr.grid, p)] ?? -1;
    return label >= 0 ? `${floorId}:${label}` : null;
  };

  // Đồ thị: mảng lối đi ↔ mảng lối đi qua thang.
  const edges = new Map<string, Set<string>>();
  const link = (a: string, b: string): void => {
    const set = edges.get(a) ?? new Set<string>();
    set.add(b);
    edges.set(a, set);
  };
  const elevatorGroups = new Map<string, string[]>();
  const usableConnectorFloors = new Set<FloorId>();
  // Điểm xuống của thang cuốn khác (vd. đầu dưới của thang "xuống" ở tầng thấp nhất) — không cần chiều riêng.
  const arrivalIds = new Set(
    building.floors.flatMap((f) => f.connectors.flatMap((c) => (c.direction && c.target ? [c.target.connectorId] : []))),
  );

  for (const floor of building.floors) {
    for (const c of floor.connectors) {
      if (!c.access) {
        issues.push(issue('connector-no-access', floor.id, c.id, c.point));
        continue;
      }
      const node = nodeOf(floor.id, c.access);
      if (isGroupConnector(c.kind)) {
        if (!c.groupId) {
          issues.push(issue('elevator-no-group', floor.id, c.id, c.point));
          continue;
        }
        if (node) {
          // Cụm thang máy và cụm thang bộ trùng tên vẫn là 2 cụm khác nhau.
          const key = `${c.kind}:${c.groupId}`;
          elevatorGroups.set(key, [...(elevatorGroups.get(key) ?? []), node]);
          usableConnectorFloors.add(floor.id);
        }
      } else if (c.direction === null) {
        if (!arrivalIds.has(c.id)) issues.push(issue('escalator-no-direction', floor.id, c.id, c.point));
      } else if (!c.target) {
        issues.push(issue('escalator-no-target', floor.id, c.id, c.point));
      } else {
        const targetFloor = building.floors.find((f) => f.id === c.target?.floorId);
        const target = targetFloor?.connectors.find((x) => x.id === c.target?.connectorId);
        const targetNode = targetFloor && target ? nodeOf(targetFloor.id, target.access) : null;
        if (!targetNode || !node) {
          issues.push(issue('escalator-no-target', floor.id, c.id, c.point));
        } else {
          link(node, targetNode);
          usableConnectorFloors.add(floor.id);
          usableConnectorFloors.add(targetFloor?.id ?? floor.id);
        }
      }
    }
  }
  for (const nodes of elevatorGroups.values()) {
    for (const a of nodes) for (const b of nodes) if (a !== b) link(a, b);
  }

  if (building.floors.length > 1) {
    for (const floor of building.floors) {
      if (!usableConnectorFloors.has(floor.id)) issues.push(issue('floor-isolated', floor.id, null, null, floor.name.vi));
    }
  }

  // Điểm đến.
  const poiNodes: { id: string; floorId: FloorId; node: string; at: Point; name: string }[] = [];
  for (const floor of building.floors) {
    for (const poi of floor.pois) {
      const at = poi.point;
      if (poi.name.vi.trim() === '' || poi.review === 'unnamed') {
        issues.push(issue('poi-unnamed', floor.id, poi.id, at));
        continue;
      }
      if (poi.review !== 'approved') {
        issues.push(issue('poi-pending-review', floor.id, poi.id, at, poi.name.vi));
        continue;
      }
      const node = nodeOf(floor.id, poi.access);
      if (!node) {
        issues.push(issue('poi-no-access', floor.id, poi.id, at, poi.name.vi));
        continue;
      }
      poiNodes.push({ id: poi.id, floorId: floor.id, node, at, name: poi.name.vi });
    }
  }

  // Mã QR + khả năng tới được.
  const activeAnchors = building.qrAnchors.filter((a) => a.active);
  if (activeAnchors.length === 0) issues.push(issue('no-qr', null, null, null));
  const unreachableCount = new Map<string, number>();
  for (const anchor of activeAnchors) {
    const start = nodeOf(anchor.floorId, anchor.access);
    if (!start) {
      issues.push(issue('qr-no-access', anchor.floorId, anchor.code, anchor.point, anchor.label.vi));
      continue;
    }
    const seen = new Set<string>([start]);
    const queue = [start];
    while (queue.length > 0) {
      const n = queue.shift();
      if (n === undefined) break;
      for (const m of edges.get(n) ?? []) {
        if (!seen.has(m)) {
          seen.add(m);
          queue.push(m);
        }
      }
    }
    for (const p of poiNodes) {
      if (!seen.has(p.node)) unreachableCount.set(p.id, (unreachableCount.get(p.id) ?? 0) + 1);
    }
  }
  for (const p of poiNodes) {
    const count = unreachableCount.get(p.id) ?? 0;
    if (count > 0) issues.push(issue('poi-unreachable', p.floorId, p.id, p.at, p.name, count));
  }

  return issues.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1));
}
