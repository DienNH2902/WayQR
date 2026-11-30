import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  brandLogoInputSchema,
  brandLogoKeySchema,
  brandLogoListSchema,
  dataUrlExt,
  type BrandLogoItem,
} from '@/schemas/brand-logo.schema';

/**
 * Thư viện logo dùng chung khi chạy `npm run dev` không có backend:
 * ảnh ghi vào public/brands/uploaded/<key>.<đuôi>, danh sách ở public/brands/uploaded/index.json.
 * Commit thư mục này → mọi tòa nhà trong dự án đều dùng lại được. Bản production dùng backend NestJS.
 */
const notInDev = (): NextResponse | null =>
  process.env.NODE_ENV === 'development'
    ? null
    : NextResponse.json({ message: 'Thư viện logo cần backend (NEXT_PUBLIC_DATA_SOURCE=api)' }, { status: 404 });

const dir = path.join(process.cwd(), 'public', 'brands', 'uploaded');
const indexFile = path.join(dir, 'index.json');

async function readIndex(): Promise<BrandLogoItem[]> {
  try {
    const parsed = brandLogoListSchema.safeParse(JSON.parse(await fs.readFile(indexFile, 'utf8')));
    return parsed.success ? parsed.data.items : [];
  } catch {
    return [];
  }
}

async function writeIndex(items: readonly BrandLogoItem[]): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  await fs.writeFile(indexFile, `${JSON.stringify({ items: sorted }, null, 2)}\n`, 'utf8');
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

const putSchema = brandLogoInputSchema.extend({ key: brandLogoKeySchema });

export async function PUT(request: Request) {
  const blocked = notInDev();
  if (blocked) return blocked;
  const parsed = putSchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message ?? 'Dữ liệu sai' }, { status: 400 });
  const { key, name, dataUrl } = parsed.data;
  const ext = dataUrlExt(dataUrl);
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  await fs.mkdir(dir, { recursive: true });
  // Ghi đè file cùng đuôi; file đuôi khác (bản cũ) giữ lại để tham chiếu cũ không bị hỏng.
  await fs.writeFile(path.join(dir, `${key}.${ext}`), Buffer.from(base64, 'base64'));
  const item: BrandLogoItem = { key, name, ext, updatedAt: new Date().toISOString() };
  const items = (await readIndex()).filter((i) => i.key !== key);
  items.push(item);
  await writeIndex(items);
  return NextResponse.json(item);
}

export async function DELETE(request: Request) {
  const blocked = notInDev();
  if (blocked) return blocked;
  const parsed = z.object({ key: brandLogoKeySchema }).safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ message: 'Dữ liệu sai' }, { status: 400 });
  const items = await readIndex();
  const found = items.find((i) => i.key === parsed.data.key);
  if (!found) return NextResponse.json({ message: 'Không có logo này' }, { status: 404 });
  await writeIndex(items.filter((i) => i.key !== found.key));
  await fs.rm(path.join(dir, `${found.key}.${found.ext}`), { force: true });
  return NextResponse.json({ ok: true });
}
