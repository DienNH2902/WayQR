import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { buildingIndexSchema, buildingSchema } from '@/schemas/building.schema';
import { createBuildingRuntime } from '@/services/routing/building-runtime';
import { validateBuilding } from '@/services/validation/validate-building';

/**
 * Giai đoạn 1 ("đưa thẳng vào folder"): admin bấm "Lưu vào dự án" → ghi file vào public/data.
 * CHỈ hoạt động khi chạy `npm run dev`. Bản production (Vercel) trả 404 — khi đó dùng backend (giai đoạn 2).
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ message: 'Chỉ dùng khi chạy npm run dev' }, { status: 404 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'JSON không hợp lệ' }, { status: 400 });
  }
  const parsed = buildingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? 'Dữ liệu sai định dạng' }, { status: 400 });
  }
  const building = parsed.data;
  const errors = validateBuilding(building, createBuildingRuntime(building)).filter((i) => i.severity === 'error');
  if (errors.length > 0) {
    return NextResponse.json({ message: `Còn ${errors.length} lỗi dữ liệu` }, { status: 422 });
  }

  const dataDir = path.join(process.cwd(), 'public', 'data', 'buildings');
  const buildingDir = path.join(dataDir, building.slug);
  // Chống ghi ra ngoài thư mục dữ liệu.
  if (!buildingDir.startsWith(dataDir + path.sep)) {
    return NextResponse.json({ message: 'slug không hợp lệ' }, { status: 400 });
  }
  await fs.mkdir(buildingDir, { recursive: true });
  await fs.writeFile(path.join(buildingDir, 'building.json'), `${JSON.stringify(building, null, 2)}\n`, 'utf8');

  // Cập nhật index (danh sách tòa nhà + tra cứu mã QR).
  const indexPath = path.join(dataDir, 'index.json');
  let index = buildingIndexSchema.parse({ buildings: [], qr: {} });
  try {
    index = buildingIndexSchema.parse(JSON.parse(await fs.readFile(indexPath, 'utf8')));
  } catch {
    // chưa có index → tạo mới
  }
  const qr = Object.fromEntries(Object.entries(index.qr).filter(([, slug]) => slug !== building.slug));
  for (const a of building.qrAnchors) qr[a.code] = building.slug;
  const buildings = [
    ...index.buildings.filter((b) => b.slug !== building.slug),
    building.address
      ? { slug: building.slug, name: building.name, address: building.address }
      : { slug: building.slug, name: building.name },
  ];
  await fs.writeFile(indexPath, `${JSON.stringify(buildingIndexSchema.parse({ buildings, qr }), null, 2)}\n`, 'utf8');

  return NextResponse.json({ slug: building.slug, version: building.version });
}
