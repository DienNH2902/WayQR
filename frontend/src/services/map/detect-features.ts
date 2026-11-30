import { CATEGORY_META } from '@/constants/categories';
import { POI_CATEGORIES, type BBox, type Point, type PoiCategory } from '@/schemas/building.schema';
import type { PixelMask, RgbaImage } from '@/services/map/image-ops';

/**
 * Tự dò ô cửa hàng/phòng và icon thang trên sơ đồ bằng màu (thuật toán xác định, không AI).
 * Kết quả CHỈ là gợi ý — admin luôn xem lại.
 */

export interface BlockCandidate {
  bbox: BBox;
  /** Một điểm chắc chắn nằm trong ô. */
  point: Point;
  area: number;
  meanColor: [number, number, number];
  category: PoiCategory;
}

export interface IconCandidates {
  escalators: Point[];
  elevators: Point[];
  toilets: BBox[];
}

interface Component {
  bbox: BBox;
  area: number;
  sum: [number, number, number];
  pixels: Int32Array;
}

const BLOCK_COLOR_STEP = 40;

function rgb(img: RgbaImage, i: number): [number, number, number] {
  const o = i * 4;
  return [img.data[o] ?? 0, img.data[o + 1] ?? 0, img.data[o + 2] ?? 0];
}

function isColored(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  return max - Math.min(r, g, b) >= 14 && max >= 120;
}

const isIconOrange = (c: readonly number[]): boolean =>
  (c[0] ?? 0) > 200 && (c[1] ?? 0) >= 90 && (c[1] ?? 0) <= 190 && (c[2] ?? 0) < 110;
const isIconBlue = (c: readonly number[]): boolean =>
  (c[0] ?? 0) < 90 && (c[1] ?? 0) >= 60 && (c[1] ?? 0) <= 150 && (c[2] ?? 0) > 130;

/** Gom pixel liền nhau có màu gần giống nhau thành từng mảng. */
function colorComponents(img: RgbaImage, accept: (i: number) => boolean, minArea: number): Component[] {
  const { width, height } = img;
  const total = width * height;
  const visited = new Uint8Array(total);
  const stack = new Int32Array(total);
  const out: Component[] = [];
  for (let start = 0; start < total; start += 1) {
    if (visited[start] || !accept(start)) continue;
    let top = 0;
    stack[top++] = start;
    visited[start] = 1;
    const pixels: number[] = [];
    const sum: [number, number, number] = [0, 0, 0];
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    while (top > 0) {
      const i = stack[--top] ?? 0;
      pixels.push(i);
      const c = rgb(img, i);
      sum[0] += c[0];
      sum[1] += c[1];
      sum[2] += c[2];
      const x = i % width;
      const y = (i - x) / width;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
      const ns = [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, y > 0 ? i - width : -1, y < height - 1 ? i + width : -1];
      for (const n of ns) {
        if (n < 0 || visited[n] || !accept(n)) continue;
        const cn = rgb(img, n);
        if (Math.abs(cn[0] - c[0]) + Math.abs(cn[1] - c[1]) + Math.abs(cn[2] - c[2]) < BLOCK_COLOR_STEP) {
          visited[n] = 1;
          stack[top++] = n;
        }
      }
    }
    if (pixels.length >= minArea) {
      out.push({ bbox: [x0, y0, x1, y1], area: pixels.length, sum, pixels: Int32Array.from(pixels) });
    }
  }
  return out;
}

function meanColor(c: Component): [number, number, number] {
  return [Math.round(c.sum[0] / c.area), Math.round(c.sum[1] / c.area), Math.round(c.sum[2] / c.area)];
}

/** Đoán danh mục theo màu chú thích gần nhất. */
export function guessCategoryByColor(color: readonly [number, number, number]): PoiCategory {
  let best: PoiCategory = 'other';
  let bestD = 60;
  for (const category of POI_CATEGORIES) {
    const legend = CATEGORY_META[category].legendColor;
    if (!legend) continue;
    const d = Math.abs(legend[0] - color[0]) + Math.abs(legend[1] - color[1]) + Math.abs(legend[2] - color[2]);
    if (d < bestD) {
      bestD = d;
      best = category;
    }
  }
  return best;
}

/** Điểm thuộc mảng gần tâm khung nhất (luôn nằm trong ô, kể cả ô hình chữ L). */
function insidePoint(img: RgbaImage, c: Component): Point {
  const cx = (c.bbox[0] + c.bbox[2]) / 2;
  const cy = (c.bbox[1] + c.bbox[3]) / 2;
  let best: Point = { x: cx, y: cy };
  let bestD = Infinity;
  for (const i of c.pixels) {
    const x = i % img.width;
    const y = (i - x) / img.width;
    const d = (x - cx) ** 2 + (y - cy) ** 2;
    if (d < bestD) {
      bestD = d;
      best = { x, y };
    }
  }
  return best;
}

/**
 * Dò ô cửa hàng/phòng: mảng màu không thuộc lối đi, đủ lớn, nằm sát lối đi chính.
 * @param nearWalkway hàm kiểm tra khung có sát lối đi chính không.
 * @param existing khung các điểm đã có — bỏ qua ô trùng.
 */
export function detectBlocks(
  img: RgbaImage,
  walkable: PixelMask,
  nearWalkway: (bbox: BBox) => boolean,
  existing: readonly BBox[],
): BlockCandidate[] {
  const total = img.width * img.height;
  const comps = colorComponents(
    img,
    (i) => {
      if (walkable[i]) return false;
      const [r, g, b] = rgb(img, i);
      return isColored(r, g, b);
    },
    400,
  );
  const result: BlockCandidate[] = [];
  for (const c of comps) {
    const w = c.bbox[2] - c.bbox[0];
    const h = c.bbox[3] - c.bbox[1];
    if (w < 12 || h < 12 || c.area > total * 0.25) continue;
    const color = meanColor(c);
    // Icon thang (nhỏ, cam/xanh đậm) không phải cửa hàng.
    if (c.area < 2500 && (isIconOrange(color) || isIconBlue(color))) continue;
    const point = insidePoint(img, c);
    const inside = (p: { x: number; y: number }, b: BBox): boolean => p.x >= b[0] && p.x <= b[2] && p.y >= b[1] && p.y <= b[3];
    // Trùng với điểm đã có nếu: điểm của ô mới nằm trong khung cũ, hoặc tâm khung cũ nằm trong ô mới.
    const covered = existing.some(
      (b) => inside(point, b) || inside({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }, c.bbox),
    );
    if (covered || !nearWalkway(c.bbox)) continue;
    result.push({ bbox: c.bbox, point, area: c.area, meanColor: color, category: guessCategoryByColor(color) });
  }
  return result.sort((a, b) => a.bbox[1] - b.bbox[1] || a.bbox[0] - b.bbox[0]);
}

/** Dò icon thang cuốn (cam), cụm thang máy (xanh đậm, ô nhỏ) và khối WC (xanh đậm, lớn). */
export function detectIcons(img: RgbaImage, nearWalkway: (bbox: BBox) => boolean): IconCandidates {
  const orange = colorComponents(img, (i) => isIconOrange(rgb(img, i)), 120);
  const blue = colorComponents(img, (i) => isIconBlue(rgb(img, i)), 80);
  const squareish = (b: BBox): boolean => {
    const w = b[2] - b[0] + 1;
    const h = b[3] - b[1] + 1;
    return w / h > 0.5 && w / h < 2;
  };
  const center = (b: BBox): Point => ({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 });

  const escalators = orange
    .filter((c) => c.area <= 1600 && squareish(c.bbox) && nearWalkway(c.bbox))
    .map((c) => center(c.bbox));

  const smallBlue = blue.filter((c) => c.area <= 900 && squareish(c.bbox) && nearWalkway(c.bbox));
  const toilets = blue.filter((c) => c.area > 2500 && nearWalkway(c.bbox)).map((c) => c.bbox);

  // Gom các ô thang máy đứng cạnh nhau thành 1 cụm.
  const clusters: { sumX: number; sumY: number; n: number; bbox: BBox }[] = [];
  for (const c of smallBlue) {
    const p = center(c.bbox);
    const near = clusters.find(
      (k) => p.x >= k.bbox[0] - 40 && p.x <= k.bbox[2] + 40 && p.y >= k.bbox[1] - 20 && p.y <= k.bbox[3] + 20,
    );
    if (near) {
      near.sumX += p.x;
      near.sumY += p.y;
      near.n += 1;
      near.bbox = [
        Math.min(near.bbox[0], c.bbox[0]),
        Math.min(near.bbox[1], c.bbox[1]),
        Math.max(near.bbox[2], c.bbox[2]),
        Math.max(near.bbox[3], c.bbox[3]),
      ];
    } else {
      clusters.push({ sumX: p.x, sumY: p.y, n: 1, bbox: c.bbox });
    }
  }
  const elevators = clusters.map((k) => ({ x: k.sumX / k.n, y: k.sumY / k.n }));
  return { escalators, elevators, toilets };
}
