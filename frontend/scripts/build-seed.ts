/**
 * Dựng dữ liệu mẫu AEON Mall từ ảnh sơ đồ + file seed.
 * Chạy: npm run seed            (ghi public/data/buildings/...)
 *       npm run seed -- --debug <thư-mục>   (xuất thêm ảnh kiểm tra vùng đi được)
 *
 * Dùng CHUNG thuật toán với trình biên tập admin (src/services/map/*).
 */
import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import {
  buildingIndexSchema,
  buildingSchema,
  toConnectorId,
  toFloorId,
  toPoiId,
  toQrCode,
  type Building,
  type Floor,
  type QrAnchor,
} from '@/schemas/building.schema';
import { applyDefaultEscalatorDirections } from '@/services/map/escalator-defaults';
import { finalizeFloor } from '@/services/map/finalize-floor';
import { encodeGrid, pixelMaskToGrid } from '@/services/map/grid';
import { buildPixelMask, type RgbaImage } from '@/services/map/image-ops';
import { regionBBoxAt } from '@/services/map/poi-region';
import { createBuildingRuntime } from '@/services/routing/building-runtime';
import { validateBuilding } from '@/services/validation/validate-building';
import { AEON_SEED } from './seed/aeon-mall.seed';

const root = path.resolve(import.meta.dirname, '..');
const debugIdx = process.argv.indexOf('--debug');
const debugDir = debugIdx >= 0 ? process.argv[debugIdx + 1] : undefined;

function loadImage(file: string): RgbaImage {
  const raw = jpeg.decode(fs.readFileSync(file), { useTArray: true, formatAsRGBA: true });
  return { width: raw.width, height: raw.height, data: raw.data };
}

function writeDebug(name: string, img: RgbaImage, floor: Floor, anchors: QrAnchor[]): void {
  if (!debugDir) return;
  const { width, height } = img;
  const out = Buffer.from(img.data);
  // Tô màu: đỏ = lối đi chính, cam = mảng tách rời.
  const runtime = createBuildingRuntime({
    schemaVersion: 1,
    slug: 'debug',
    name: { vi: 'debug' },
    version: 0,
    updatedAt: '',
    floors: [floor],
    qrAnchors: [],
  });
  const fr = runtime.floors.get(floor.id);
  if (!fr) return;
  for (let i = 0; i < fr.grid.cells.length; i += 1) {
    if (!fr.grid.cells[i]) continue;
    const cx = i % fr.grid.cols;
    const cy = (i - cx) / fr.grid.cols;
    const isMain = fr.labels[i] === fr.mainComponent;
    for (let dy = 0; dy < fr.grid.cellSize; dy += 1) {
      for (let dx = 0; dx < fr.grid.cellSize; dx += 1) {
        const o = ((cy * fr.grid.cellSize + dy) * width + cx * fr.grid.cellSize + dx) * 4;
        out[o] = 255;
        out[o + 1] = Math.round((out[o + 1] ?? 0) * 0.4 + (isMain ? 0 : 140) * 0.6);
        out[o + 2] = Math.round((out[o + 2] ?? 0) * 0.4);
      }
    }
  }
  const mark = (x: number, y: number, rgb: [number, number, number]): void => {
    for (let dy = -3; dy <= 3; dy += 1) {
      for (let dx = -3; dx <= 3; dx += 1) {
        const px = Math.round(x) + dx;
        const py = Math.round(y) + dy;
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const o = (py * width + px) * 4;
        out[o] = rgb[0];
        out[o + 1] = rgb[1];
        out[o + 2] = rgb[2];
      }
    }
  };
  for (const p of floor.pois) if (p.access) mark(p.access.x, p.access.y, [0, 160, 0]);
  for (const c of floor.connectors) if (c.access) mark(c.access.x, c.access.y, [0, 0, 255]);
  for (const a of anchors) if (a.floorId === floor.id && a.access) mark(a.access.x, a.access.y, [160, 0, 160]);
  fs.mkdirSync(debugDir, { recursive: true });
  const encoded = jpeg.encode({ width, height, data: out }, 85);
  fs.writeFileSync(path.join(debugDir, `${name}.jpg`), encoded.data);
}

/** Bản nét cao để hiển thị (tạo bằng scripts/make-hd-maps.py) — có file thì gắn vào image.displaySrc. */
function hdImage(slug: string, file: string): { displaySrc?: string } {
  const hd = `${file.replace(/\.[a-z]+$/i, '')}@2x.webp`;
  return fs.existsSync(path.join(root, 'public', 'maps', slug, hd)) ? { displaySrc: `/maps/${slug}/${hd}` } : {};
}

function main(): void {
  const seed = AEON_SEED;
  const floors: Floor[] = [];
  let anchors: QrAnchor[] = [];
  const images = new Map<string, RgbaImage>();

  for (const sf of seed.floors) {
    const file = path.join(root, 'public', 'maps', seed.slug, sf.file);
    const img = loadImage(file);
    images.set(sf.id, img);
    const mask = buildPixelMask(img, sf.edits);
    const grid = pixelMaskToGrid(mask, img.width, img.height);
    const floorId = toFloorId(sf.id);
    const floor: Floor = {
      id: floorId,
      level: sf.level,
      name: { vi: sf.name, en: sf.en },
      shortName: sf.short,
      image: { src: `/maps/${seed.slug}/${sf.file}`, ...hdImage(seed.slug, sf.file), width: img.width, height: img.height },
      metersPerPixel: sf.metersPerPixel,
      walkable: encodeGrid(grid),
      edits: sf.edits,
      pois: sf.pois.map((p, i) => ({
        id: toPoiId(`${sf.id}-p${String(i + 1).padStart(3, '0')}`),
        name: p.en ? { vi: p.name, en: p.en } : { vi: p.name },
        aliases: p.aliases ?? [],
        category: p.cat,
        point: { x: p.x, y: p.y },
        bbox: regionBBoxAt(img, mask, { x: p.x, y: p.y }, p.small ?? false),
        ...(p.logo ? { logoBox: p.logo } : {}),
        access: null,
        landmark: p.landmark ?? false,
        review: 'approved' as const,
      })),
      connectors: sf.connectors.map((c, i) => ({
        id: toConnectorId(`${sf.id}-c${i + 1}`),
        kind: c.kind,
        point: { x: c.x, y: c.y },
        access: null,
        groupId: c.group ?? null,
        direction: null,
        target: null,
      })),
    };
    const floorAnchors: QrAnchor[] = sf.qrs.map((q) => ({
      code: toQrCode(q.code),
      floorId,
      label: { vi: q.label, en: q.en },
      point: { x: q.x, y: q.y },
      access: null,
      facingDeg: 0,
      active: true,
    }));
    const finalized = finalizeFloor(floor, grid, floorAnchors);
    floors.push(finalized.floor);
    anchors = [...anchors, ...finalized.anchors];
  }

  const parsed: Building = buildingSchema.parse({
    schemaVersion: 1,
    slug: seed.slug,
    name: { vi: seed.name, en: seed.en },
    version: 1,
    updatedAt: new Date().toISOString(),
    floors,
    qrAnchors: anchors,
  });
  // Thang cuốn: mặc định bên phải lên, bên trái xuống (admin sửa được nếu thực tế khác).
  const building = buildingSchema.parse(applyDefaultEscalatorDirections(parsed));

  const runtime = createBuildingRuntime(building);
  const issues = validateBuilding(building, runtime);
  for (const floor of building.floors) {
    const img = images.get(floor.id);
    if (img) writeDebug(floor.id, img, floor, building.qrAnchors);
  }

  const outDir = path.join(root, 'public', 'data', 'buildings', seed.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'building.json'), `${JSON.stringify(building, null, 2)}\n`);

  const index = buildingIndexSchema.parse({
    buildings: [{ slug: building.slug, name: building.name }],
    qr: Object.fromEntries(building.qrAnchors.map((a) => [a.code, building.slug])),
  });
  fs.writeFileSync(path.join(root, 'public', 'data', 'buildings', 'index.json'), `${JSON.stringify(index, null, 2)}\n`);

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');
  console.log(`Đã ghi ${path.relative(root, outDir)}/building.json`);
  console.log(`Lỗi: ${errors.length} · Cảnh báo: ${warnings.length}`);
  for (const i of errors) console.log(`  ✖ [${i.floorId ?? '-'}] ${i.code} ${i.refId ?? ''} ${i.name} ${i.count || ''}`);
  const warnByCode = new Map<string, number>();
  for (const w of warnings) warnByCode.set(w.code, (warnByCode.get(w.code) ?? 0) + 1);
  for (const [code, n] of warnByCode) console.log(`  ⚠ ${code} × ${n}`);
  if (errors.length > 0) process.exitCode = 1;
}

main();
