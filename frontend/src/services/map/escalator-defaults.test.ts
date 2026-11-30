import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildingSchema } from '@/schemas/building.schema';
import { applyDefaultEscalatorDirections, pairConnectors } from '@/services/map/escalator-defaults';

const file = path.resolve(import.meta.dirname, '../../../public/data/buildings/aeon-mall/building.json');
const building = buildingSchema.parse(JSON.parse(fs.readFileSync(file, 'utf8')));

describe('chiều mặc định thang cuốn (phải lên, trái xuống)', () => {
  const applied = applyDefaultEscalatorDirections(building);
  const levels = applied.floors.map((f) => f.level);
  const top = Math.max(...levels);
  const bottom = Math.min(...levels);

  it('trong mỗi cặp: bên phải lên (trừ tầng cao nhất), bên trái xuống (trừ tầng thấp nhất)', () => {
    for (const floor of applied.floors) {
      for (const [left, right] of pairConnectors(floor).pairs) {
        expect(left.point.x).toBeLessThanOrEqual(right.point.x);
        expect(right.direction).toBe(floor.level === top ? null : 'up');
        expect(left.direction).toBe(floor.level === bottom ? null : 'down');
      }
    }
  });

  it('thang đứng một mình: lên, riêng tầng cao nhất thì xuống', () => {
    for (const floor of applied.floors) {
      for (const c of pairConnectors(floor).singles) {
        expect(c.direction).toBe(floor.level === top ? 'down' : 'up');
      }
    }
  });

  it('mọi thang đang chạy đều tới đúng tầng kế bên', () => {
    for (const floor of applied.floors) {
      for (const c of floor.connectors.filter((x) => x.direction)) {
        const target = applied.floors.find((f) => f.id === c.target?.floorId);
        expect(target).toBeDefined();
        expect(target?.level).toBe(floor.level + (c.direction === 'up' ? 1 : -1));
      }
    }
  });

  it('chạy lại nhiều lần cho cùng kết quả (ổn định)', () => {
    expect(applyDefaultEscalatorDirections(applied)).toEqual(applied);
  });
});
