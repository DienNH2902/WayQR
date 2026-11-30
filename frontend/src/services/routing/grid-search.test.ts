import { describe, expect, it } from 'vitest';
import type { WalkGrid } from '@/services/map/grid';
import {
  computeDistanceField,
  computeWallPenalty,
  lineOfSight,
  smoothCellPath,
  traceFieldPath,
} from '@/services/routing/grid-search';

/** Dựng lưới từ chuỗi: '.' đi được, '#' tường. */
function gridFrom(rows: string[]): WalkGrid {
  const cols = rows[0]?.length ?? 0;
  const cells = new Uint8Array(cols * rows.length);
  rows.forEach((row, y) => {
    for (let x = 0; x < cols; x += 1) cells[y * cols + x] = row[x] === '.' ? 1 : 0;
  });
  return { cols, rows: rows.length, cellSize: 1, cells };
}

describe('tìm đường trên lưới', () => {
  const grid = gridFrom([
    '..........',
    '.########.',
    '.#......#.',
    '.#.####.#.',
    '.#......#.',
    '.########.',
    '..........',
  ]);

  it('tìm được đường vòng quanh tường', () => {
    const field = computeDistanceField(grid, computeWallPenalty(grid), 0);
    const path = traceFieldPath(grid, field, 6 * 10 + 9);
    expect(path).not.toBeNull();
    expect(path?.[0]).toBe(0);
    expect(path?.[path.length - 1]).toBe(69);
    for (const c of path ?? []) expect(grid.cells[c]).toBe(1);
  });

  it('không đi vào vùng kín (không tới được)', () => {
    const field = computeDistanceField(grid, computeWallPenalty(grid), 0);
    expect(traceFieldPath(grid, field, 2 * 10 + 3)).toBeNull();
  });

  it('không cắt góc tường theo đường chéo', () => {
    const g = gridFrom(['.#', '#.']);
    const field = computeDistanceField(g, computeWallPenalty(g), 0);
    expect(traceFieldPath(g, field, 3)).toBeNull();
  });

  it('đường làm mượt chỉ đi qua ô đi được', () => {
    const field = computeDistanceField(grid, computeWallPenalty(grid), 0);
    const cells = traceFieldPath(grid, field, 69) ?? [];
    const pts = smoothCellPath(grid, cells);
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      if (a && b) expect(lineOfSight(grid, a, b)).toBe(true);
    }
    expect(pts.length).toBeLessThan(cells.length);
  });
});
