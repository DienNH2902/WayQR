import { INSTRUCTION_TUNING } from '@/constants/routing';
import type { Building, Connector, Floor, Point, Poi, QrAnchor } from '@/schemas/building.schema';
import {
  bboxArea,
  bboxCenter,
  distance,
  distanceToBBox,
  length,
  signedAngleDeg,
  sub,
  vectorFromDeg,
} from '@/services/geometry/vector';
import { arrowForSign, arrowForTurn, classifySignRelation, classifyTurn } from '@/services/instructions/turns';
import type { LandmarkRef, LandmarkSide, NavigationStep } from '@/services/instructions/types';
import type { RouteLeg, RoutePlan } from '@/services/routing/planner';

function direction(a: Point | undefined, b: Point | undefined): Point {
  if (!a || !b) return { x: 0, y: 0 };
  return sub(b, a);
}

function angleAt(path: readonly Point[], prev: number, at: number, next: number): number {
  return signedAngleDeg(direction(path[prev], path[at]), direction(path[at], path[next]));
}

/**
 * Rút gọn đường gấp khúc để sinh câu hướng dẫn: bỏ các khúc rẽ quá nhẹ và đoạn quá ngắn.
 * Trả về chỉ số các điểm giữ lại (luôn gồm điểm đầu và cuối).
 */
export function simplifyForInstructions(path: readonly Point[], minSegment: number, mergeDeg: number): number[] {
  const idx = path.map((_, i) => i);
  if (idx.length <= 2) return idx;
  for (let guard = 0; guard < 10_000 && idx.length > 2; guard += 1) {
    let bestK = -1;
    let bestAngle = Infinity;
    for (let k = 1; k < idx.length - 1; k += 1) {
      const a = Math.abs(angleAt(path, idx[k - 1] ?? 0, idx[k] ?? 0, idx[k + 1] ?? 0));
      if (a < mergeDeg && a < bestAngle) {
        bestAngle = a;
        bestK = k;
      }
    }
    if (bestK >= 0) {
      idx.splice(bestK, 1);
      continue;
    }
    let shortJ = -1;
    let shortLen = Infinity;
    for (let j = 0; j < idx.length - 1; j += 1) {
      const a = path[idx[j] ?? 0];
      const b = path[idx[j + 1] ?? 0];
      const len = a && b ? distance(a, b) : 0;
      if (len < minSegment && len < shortLen) {
        shortLen = len;
        shortJ = j;
      }
    }
    if (shortJ < 0) break;
    const candidates = [shortJ, shortJ + 1].filter((k) => k > 0 && k < idx.length - 1);
    if (candidates.length === 0) break;
    let removeK = candidates[0] ?? -1;
    let removeAngle = Infinity;
    for (const k of candidates) {
      const a = Math.abs(angleAt(path, idx[k - 1] ?? 0, idx[k] ?? 0, idx[k + 1] ?? 0));
      if (a < removeAngle) {
        removeAngle = a;
        removeK = k;
      }
    }
    if (removeK < 0) break;
    idx.splice(removeK, 1);
  }
  return idx;
}

function landmarkKey(ref: LandmarkRef | null): string {
  if (!ref) return '';
  return ref.kind === 'connector' ? `c:${ref.connectorKind}` : `p:${ref.poi.id}`;
}

/** Cột mốc nằm trong hình nón phía trước hướng đi (nhìn từ đầu đoạn)? */
function isAhead(from: Point, heading: Point, target: Point): boolean {
  if (length(heading) < 1) return true;
  const toTarget = sub(target, from);
  if (length(toTarget) < 1) return true;
  return Math.abs(signedAngleDeg(heading, toTarget)) <= INSTRUCTION_TUNING.landmarkConeDeg;
}

/** Cột mốc lệch bên nào khi tới cuối đoạn (để câu chữ khớp thực tế: "X (bên phải)"). */
export function landmarkSide(end: Point, heading: Point, target: Point): LandmarkSide {
  const toTarget = sub(target, end);
  if (length(heading) < 1 || length(toTarget) < 1) return null;
  const angle = signedAngleDeg(heading, toTarget);
  if (Math.abs(angle) < INSTRUCTION_TUNING.landmarkSideDeg) return null;
  // Trục y của ảnh hướng xuống → góc dương = bên phải.
  return angle > 0 ? 'right' : 'left';
}

/**
 * Chọn cột mốc dễ thấy nhất gần điểm `at` (không dùng AI — điểm số xác định).
 * Bỏ qua cột mốc ngay tại chỗ đang đứng (`from`), các cột mốc đã nói trước đó (`used`)
 * và cột mốc KHÔNG nằm phía trước hướng đi `heading` (tránh "chếch trái tới X" trong khi X ở bên phải).
 */
export function pickLandmark(
  floor: Floor,
  at: Point,
  excludePoiId: string | null,
  from: Point | null = null,
  used: ReadonlySet<string> = new Set(),
  heading: Point | null = null,
): LandmarkRef | null {
  const ahead = (p: Point): boolean => !from || !heading || isAhead(from, heading, p);
  const radius = INSTRUCTION_TUNING.landmarkRadiusRatio * floor.image.width;
  const nearStart = (d: number): boolean => from !== null && d < radius * 0.5;
  const bigArea = 0.01 * floor.image.width * floor.image.height;
  let best: LandmarkRef | null = null;
  let bestScore = -Infinity;
  for (const poi of floor.pois) {
    if (poi.review !== 'approved' || poi.name.vi.trim() === '' || poi.id === excludePoiId) continue;
    if (used.has(`p:${poi.id}`) || (from && nearStart(distanceToBBox(from, poi.bbox)))) continue;
    if (!ahead(bboxCenter(poi.bbox))) continue;
    const d = distanceToBBox(at, poi.bbox);
    if (d > radius) continue;
    const weight = 1 + (poi.landmark ? 1 : 0) + Math.min(1, bboxArea(poi.bbox) / bigArea);
    const score = weight - (1.2 * d) / radius;
    if (score > bestScore) {
      bestScore = score;
      best = { kind: 'poi', poi };
    }
  }
  for (const c of floor.connectors) {
    if (from && nearStart(distance(from, c.point))) continue;
    if (!ahead(c.point)) continue;
    const d = distance(at, c.point);
    if (d > radius) continue;
    const score = 1.3 - (1.2 * d) / radius;
    if (score > bestScore) {
      bestScore = score;
      best = { kind: 'connector', connectorKind: c.kind };
    }
  }
  return best;
}

function findConnector(building: Building, id: string): Connector | null {
  for (const f of building.floors) {
    const c = f.connectors.find((x) => x.id === id);
    if (c) return c;
  }
  return null;
}

function findPoi(building: Building, id: string): Poi | null {
  for (const f of building.floors) {
    const p = f.pois.find((x) => x.id === id);
    if (p) return p;
  }
  return null;
}

function legSteps(
  building: Building,
  floor: Floor,
  leg: RouteLeg,
  legIndex: number,
  startAnchor: QrAnchor | null,
  destination: Poi | null,
): NavigationStep[] {
  const steps: NavigationStep[] = [];
  const path = leg.path;
  const minSeg = INSTRUCTION_TUNING.minSegmentRatio * floor.image.width;
  const idx = path.length >= 2 ? simplifyForInstructions(path, minSeg, INSTRUCTION_TUNING.mergeTurnDeg) : [0];
  const segments = idx.length - 1;
  let previousTowards = '';
  const used = new Set<string>();

  for (let j = 0; j < segments; j += 1) {
    const from = idx[j] ?? 0;
    const to = idx[j + 1] ?? 0;
    const segPath = path.slice(from, to + 1);
    const dir = direction(path[from], path[to]);
    const endPoint = path[to];
    const isLast = j === segments - 1;

    let towards: LandmarkRef | null = null;
    if (isLast && leg.end.kind === 'poi' && destination) {
      towards = { kind: 'destination', poi: destination };
    } else if (isLast && leg.end.kind === 'connector') {
      const c = findConnector(building, leg.end.connectorId);
      towards = c ? { kind: 'connector', connectorKind: c.kind } : null;
    } else if (endPoint) {
      towards = pickLandmark(floor, endPoint, destination?.id ?? null, path[from] ?? null, used, dir);
    }
    // Không lặp lại cùng một cột mốc ở 2 bước liền nhau.
    if (landmarkKey(towards) !== '' && landmarkKey(towards) === previousTowards && !isLast) towards = null;
    previousTowards = landmarkKey(towards);
    if (towards?.kind === 'poi') used.add(landmarkKey(towards));
    // Cửa hàng làm cột mốc lệch hẳn một bên → nói rõ bên nào (nơi đến/thang cuối chặng đã có bước riêng).
    const towardsSide: LandmarkSide =
      towards?.kind === 'poi' && endPoint ? landmarkSide(endPoint, dir, bboxCenter(towards.poi.bbox)) : null;

    if (j === 0) {
      if (leg.start.kind === 'qr' && startAnchor) {
        const facing = vectorFromDeg(startAnchor.facingDeg);
        const relation = classifySignRelation(signedAngleDeg(facing, dir));
        steps.push({
          type: 'start',
          floorId: floor.id,
          legIndex,
          path: segPath,
          arrow: arrowForSign(relation),
          relation,
          towards,
          towardsSide,
        });
      } else if (leg.start.kind === 'connector') {
        const c = findConnector(building, leg.start.connectorId);
        const exitVector = c?.access ? sub(c.access, c.point) : { x: 0, y: 0 };
        // Icon thang quá sát lối đi → không biết chắc người bước ra quay mặt hướng nào → không nói trái/phải
        // (nói sai còn tệ hơn không nói); câu chỉ dẫn tới cột mốc phía trước + mũi tên trên bản đồ.
        const reliable = length(exitVector) >= INSTRUCTION_TUNING.minExitVectorRatio * floor.image.width;
        const turn = reliable ? classifyTurn(signedAngleDeg(exitVector, dir)) : null;
        steps.push({
          type: 'exit',
          floorId: floor.id,
          legIndex,
          path: segPath,
          arrow: turn ? arrowForTurn(turn) : 'up',
          connectorKind: c?.kind ?? 'elevator',
          turn,
          towards,
          towardsSide,
        });
      } else {
        steps.push({ type: 'start', floorId: floor.id, legIndex, path: segPath, arrow: 'up', relation: null, towards, towardsSide });
      }
    } else {
      const prevFrom = idx[j - 1] ?? 0;
      const turn = classifyTurn(signedAngleDeg(direction(path[prevFrom], path[from]), dir));
      steps.push({ type: 'walk', floorId: floor.id, legIndex, path: segPath, arrow: arrowForTurn(turn), turn, towards, towardsSide });
    }
  }
  return steps;
}

function arriveSide(path: readonly Point[], poi: Poi): 'left' | 'right' | 'ahead' {
  const end = path[path.length - 1];
  const before = path[path.length - 2];
  if (!end || !before) return 'ahead';
  const heading = sub(end, before);
  const toPoi = sub(bboxCenter(poi.bbox), end);
  if (length(toPoi) < 1 || length(heading) < 1) return 'ahead';
  const angle = signedAngleDeg(heading, toPoi);
  if (Math.abs(angle) < INSTRUCTION_TUNING.arriveAheadDeg) return 'ahead';
  return angle > 0 ? 'right' : 'left';
}

/** Sinh danh sách bước hướng dẫn có cấu trúc (chưa phải câu chữ) từ một lộ trình. */
export function buildNavigationSteps(
  building: Building,
  plan: RoutePlan,
  startAnchor: QrAnchor | null,
  destination: Poi | null,
): NavigationStep[] {
  const steps: NavigationStep[] = [];
  plan.legs.forEach((leg, i) => {
    const floor = building.floors.find((f) => f.id === leg.floorId);
    if (!floor) return;
    steps.push(...legSteps(building, floor, leg, i, i === 0 ? startAnchor : null, destination));
    const transfer = plan.transfers[i];
    if (transfer) {
      const fromLevel = building.floors.find((f) => f.id === transfer.fromFloorId)?.level ?? 0;
      const toLevel = building.floors.find((f) => f.id === transfer.toFloorId)?.level ?? 0;
      const dir = toLevel >= fromLevel ? 'up' : 'down';
      steps.push({
        type: 'transfer',
        floorId: leg.floorId,
        legIndex: i,
        path: [transfer.from.access ?? transfer.from.point],
        arrow: dir === 'up' ? 'floor-up' : 'floor-down',
        connectorKind: transfer.from.kind,
        direction: dir,
        toFloorId: transfer.toFloorId,
      });
    }
  });
  const lastLeg = plan.legs[plan.legs.length - 1];
  if (lastLeg) {
    const poi = lastLeg.end.kind === 'poi' ? (destination ?? findPoi(building, lastLeg.end.poiId)) : null;
    const end = lastLeg.path[lastLeg.path.length - 1];
    steps.push({
      type: 'arrive',
      floorId: lastLeg.floorId,
      legIndex: plan.legs.length - 1,
      path: end ? [end] : [],
      arrow: 'arrive',
      side: poi ? arriveSide(lastLeg.path, poi) : 'ahead',
      poi,
    });
  }
  return steps;
}
