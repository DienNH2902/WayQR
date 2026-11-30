import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildingIndexSchema, buildingSchema, type Building } from '@/schemas/building.schema';
import { buildNavigationSteps } from '@/services/instructions/builder';
import { INSTRUCTION_TUNING } from '@/constants/routing';
import { bboxCenter, length, signedAngleDeg, sub } from '@/services/geometry/vector';
import { createBuildingRuntime } from '@/services/routing/building-runtime';
import { planRoute, profileKinds, type RouteProfile } from '@/services/routing/planner';
import { PoiSearchEngine } from '@/services/search/search-engine';
import { validateBuilding } from '@/services/validation/validate-building';
import { mapCategories } from '@/constants/categories';

/**
 * Kiểm thử chấp nhận trên DỮ LIỆU THẬT (public/data): mọi mã QR phải tới được MỌI điểm đến,
 * mọi lộ trình phải sinh được hướng dẫn kết thúc bằng "đến nơi".
 */
const dataDir = path.resolve(import.meta.dirname, '../../public/data/buildings');
const index = buildingIndexSchema.parse(JSON.parse(fs.readFileSync(path.join(dataDir, 'index.json'), 'utf8')));

function loadBuilding(slug: string): Building {
  return buildingSchema.parse(JSON.parse(fs.readFileSync(path.join(dataDir, slug, 'building.json'), 'utf8')));
}

describe.each(index.buildings.map((b) => b.slug))('dữ liệu tòa nhà %s', (slug) => {
  const building = loadBuilding(slug);
  const runtime = createBuildingRuntime(building);

  it('không có lỗi kiểm tra (chỉ cho phép cảnh báo)', () => {
    const errors = validateBuilding(building, runtime).filter((i) => i.severity === 'error');
    expect(errors).toEqual([]);
  });

  it('mọi mã QR trong index đều trỏ đúng tòa nhà', () => {
    for (const anchor of building.qrAnchors) expect(index.qr[anchor.code]).toBe(slug);
  });

  it.each(['fastest', 'elevator'] as const)('chế độ %s: mọi mã QR tới được mọi điểm đến, hướng dẫn hợp lệ', (profile) => {
    let routes = 0;
    let escalatorRides = 0;
    for (const anchor of building.qrAnchors.filter((a) => a.active)) {
      expect(anchor.access).not.toBeNull();
      for (const floor of building.floors) {
        for (const poi of floor.pois.filter((p) => p.review === 'approved')) {
          const result = planRoute(
            runtime,
            { floorId: anchor.floorId, point: anchor.access ?? anchor.point, end: { kind: 'qr', code: anchor.code } },
            { floorId: floor.id, point: poi.access ?? poi.point, end: { kind: 'poi', poiId: poi.id } },
            profile,
          );
          if (!result.ok) throw new Error(`Không có đường ${anchor.code} → ${poi.name.vi}: ${result.error}`);
          const plan = result.value;
          const steps = buildNavigationSteps(building, plan, anchor, poi);
          expect(steps.length).toBeGreaterThan(0);
          expect(steps[steps.length - 1]?.type).toBe('arrive');
          // Chặng cuối phải ở đúng tầng của điểm đến.
          expect(plan.legs[plan.legs.length - 1]?.floorId).toBe(floor.id);
          for (const t of plan.transfers) {
            // Chọn "thang máy" → mọi lần đổi tầng đều bằng thang máy.
            expect(profileKinds(profile)?.includes(t.from.kind) ?? true).toBe(true);
            if (t.from.kind === 'escalator') {
              escalatorRides += 1;
              // Thang cuốn chỉ đi đúng chiều đã đặt.
              const fromLevel = building.floors.find((f) => f.id === t.fromFloorId)?.level ?? 0;
              const toLevel = building.floors.find((f) => f.id === t.toFloorId)?.level ?? 0;
              expect(t.from.direction).toBe(toLevel > fromLevel ? 'up' : 'down');
              expect(t.from.target?.connectorId).toBe(t.to.id);
            }
          }
          routes += 1;
        }
      }
    }
    expect(routes).toBeGreaterThan(100);
    if (profile === 'fastest' && slug === 'aeon-mall') expect(escalatorRides).toBeGreaterThan(0);
  });

  it.each(['escalator', 'stairs'] as const satisfies readonly RouteProfile[])(
    'chế độ %s: chỉ đổi tầng bằng đúng loại thang đã chọn (không có đường thì báo lỗi, không lén dùng loại khác)',
    (profile) => {
      for (const anchor of building.qrAnchors.filter((a) => a.active)) {
        for (const floor of building.floors) {
          for (const poi of floor.pois.filter((p) => p.review === 'approved').slice(0, 8)) {
            const result = planRoute(
              runtime,
              { floorId: anchor.floorId, point: anchor.access ?? anchor.point, end: { kind: 'qr', code: anchor.code } },
              { floorId: floor.id, point: poi.access ?? poi.point, end: { kind: 'poi', poiId: poi.id } },
              profile,
            );
            if (!result.ok) {
              expect(result.error).toBe('no-path');
              continue;
            }
            for (const t of result.value.transfers) expect(profileKinds(profile)).toContain(t.from.kind);
          }
        }
      }
    },
  );

  it('câu hướng dẫn khớp thực tế: cột mốc luôn ở phía trước, ra khỏi thang chỉ nói trái/phải khi chắc chắn', () => {
    for (const anchor of building.qrAnchors.filter((a) => a.active)) {
      for (const floor of building.floors) {
        for (const poi of floor.pois.filter((p) => p.review === 'approved')) {
          const result = planRoute(
            runtime,
            { floorId: anchor.floorId, point: anchor.access ?? anchor.point, end: { kind: 'qr', code: anchor.code } },
            { floorId: floor.id, point: poi.access ?? poi.point, end: { kind: 'poi', poiId: poi.id } },
            'fastest',
          );
          if (!result.ok) continue;
          for (const step of buildNavigationSteps(building, result.value, anchor, poi)) {
            if (step.type !== 'start' && step.type !== 'walk' && step.type !== 'exit') continue;
            const first = step.path[0];
            const last = step.path[step.path.length - 1];
            if (!first || !last || step.towards?.kind !== 'poi') continue;
            const heading = sub(last, first);
            const toLandmark = sub(bboxCenter(step.towards.poi.bbox), first);
            if (length(heading) < 1 || length(toLandmark) < 1) continue;
            expect(Math.abs(signedAngleDeg(heading, toLandmark))).toBeLessThanOrEqual(INSTRUCTION_TUNING.landmarkConeDeg + 0.5);
          }
        }
      }
    }
  });

  it('thang cuốn đủ chiều: mỗi thang hoặc chạy (có điểm đến) hoặc là điểm xuống của thang khác', () => {
    const arrivals = new Set(building.floors.flatMap((f) => f.connectors.flatMap((c) => (c.target ? [c.target.connectorId] : []))));
    for (const floor of building.floors) {
      for (const c of floor.connectors.filter((x) => x.kind !== 'elevator')) {
        if (c.direction) expect(c.target).not.toBeNull();
        else expect(arrivals.has(c.id)).toBe(true);
      }
    }
  });

  it('tìm kiếm thông minh: không dấu, đồng nghĩa, gõ sai nhẹ', () => {
    const labels = mapCategories((): string[] => []);
    const engine = new PoiSearchEngine(building, labels);
    const ctx = { fromFloorLevel: 1, fromPoint: null };
    const first = (q: string): string | undefined => engine.search(q, ctx)[0]?.poi.name.vi;
    expect(engine.search('wc', ctx)[0]?.poi.category).toBe('toilet');
    expect(engine.search('nha ve sinh', ctx)[0]?.poi.category).toBe('toilet');
    expect(engine.search('toilet', ctx)[0]?.poi.category).toBe('toilet');
    if (slug === 'aeon-mall') {
      expect(first('highland')).toBe('Highlands Coffee');
      expect(first('kfc')).toBe('KFC');
      expect(first('galaxy')).toBe('Galaxy Cinema');
      expect(first('hai di lao')).toBe('Haidilao');
      expect(first('starbuck')).toBe('Starbucks');
      expect(engine.search('rap phim', ctx)[0]?.poi.category).toBe('cinema');
    }
  });
});
