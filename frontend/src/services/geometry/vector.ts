import type { BBox, Point } from '@/schemas/building.schema';

/**
 * Hình học trong toạ độ ẢNH: x sang phải, y HƯỚNG XUỐNG.
 * Hệ quả: góc dương (theo atan2) = quay theo chiều kim đồng hồ trên màn hình = RẼ PHẢI.
 */

export const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a: Point, b: Point): Point => ({ x: a.x + b.x, y: a.y + b.y });
export const scale = (a: Point, k: number): Point => ({ x: a.x * k, y: a.y * k });
export const length = (a: Point): number => Math.hypot(a.x, a.y);
export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
export const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;
/** Tích có hướng 2D. > 0 nghĩa là b nằm bên PHẢI của a (vì y hướng xuống). */
export const cross = (a: Point, b: Point): number => a.x * b.y - a.y * b.x;

/** Góc có dấu (độ) để quay từ hướng a sang hướng b, trong (-180, 180]. Dương = rẽ phải. */
export function signedAngleDeg(a: Point, b: Point): number {
  return (Math.atan2(cross(a, b), dot(a, b)) * 180) / Math.PI;
}

export function bearingDeg(v: Point): number {
  return (Math.atan2(v.y, v.x) * 180) / Math.PI;
}

export function vectorFromDeg(deg: number): Point {
  const rad = (deg * Math.PI) / 180;
  return { x: Math.cos(rad), y: Math.sin(rad) };
}

export function bboxCenter(b: BBox): Point {
  return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 };
}

/** Khoảng cách từ điểm tới hình chữ nhật (0 nếu nằm trong). */
export function distanceToBBox(p: Point, b: BBox): number {
  const dx = Math.max(b[0] - p.x, 0, p.x - b[2]);
  const dy = Math.max(b[1] - p.y, 0, p.y - b[3]);
  return Math.hypot(dx, dy);
}

export function bboxArea(b: BBox): number {
  return Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
}

export function polylineLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) total += distance(a, b);
  }
  return total;
}
