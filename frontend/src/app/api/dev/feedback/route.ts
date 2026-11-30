import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildingSlugSchema } from '@/schemas/building.schema';
import { computeFeedbackStats, feedbackInputSchema, feedbackItemSchema, type FeedbackItem } from '@/schemas/feedback.schema';

/**
 * Lưu góp ý của khách vào file khi chạy `npm run dev` KHÔNG có backend (để thử chức năng đầy đủ).
 * File: frontend/.data/feedback/<slug>.json (đã chặn khỏi git). Bản production dùng backend NestJS.
 */
const notInDev = (): NextResponse | null =>
  process.env.NODE_ENV === 'development'
    ? null
    : NextResponse.json({ message: 'Góp ý cần backend (NEXT_PUBLIC_DATA_SOURCE=api)' }, { status: 404 });

const dataDir = path.join(process.cwd(), '.data', 'feedback');
const fileOf = (slug: string): string => path.join(dataDir, `${slug}.json`);

async function readAll(slug: string): Promise<FeedbackItem[]> {
  try {
    const parsed = z.array(feedbackItemSchema).safeParse(JSON.parse(await fs.readFile(fileOf(slug), 'utf8')));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

async function writeAll(slug: string, items: readonly FeedbackItem[]): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(fileOf(slug), `${JSON.stringify(items, null, 2)}\n`, 'utf8');
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const blocked = notInDev();
  if (blocked) return blocked;
  const slug = buildingSlugSchema.safeParse(new URL(request.url).searchParams.get('slug'));
  if (!slug.success) return NextResponse.json({ message: 'slug không hợp lệ' }, { status: 400 });
  const items = (await readAll(slug.data)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ items, stats: computeFeedbackStats(items) });
}

export async function POST(request: Request) {
  const blocked = notInDev();
  if (blocked) return blocked;
  const parsed = feedbackInputSchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ message: parsed.error.issues[0]?.message ?? 'Dữ liệu sai' }, { status: 400 });
  const input = parsed.data;
  const items = await readAll(input.buildingSlug);
  items.push({
    id: crypto.randomUUID(),
    buildingSlug: input.buildingSlug,
    rating: input.rating,
    comment: input.comment ?? '',
    poiId: input.poiId ?? null,
    poiName: input.poiName ?? null,
    qrCode: input.qrCode ?? null,
    locale: input.locale ?? 'vi',
    resolved: false,
    createdAt: new Date().toISOString(),
  });
  await writeAll(input.buildingSlug, items);
  return NextResponse.json({ ok: true });
}

const updateSchema = z.object({ slug: buildingSlugSchema, id: z.string().min(1), resolved: z.boolean() });

export async function PATCH(request: Request) {
  const blocked = notInDev();
  if (blocked) return blocked;
  const parsed = updateSchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ message: 'Dữ liệu sai' }, { status: 400 });
  const { slug, id, resolved } = parsed.data;
  const items = await readAll(slug);
  const item = items.find((x) => x.id === id);
  if (!item) return NextResponse.json({ message: 'Không tìm thấy góp ý' }, { status: 404 });
  item.resolved = resolved;
  await writeAll(slug, items);
  return NextResponse.json(item);
}

const deleteSchema = z.object({ slug: buildingSlugSchema, id: z.string().min(1) });

export async function DELETE(request: Request) {
  const blocked = notInDev();
  if (blocked) return blocked;
  const parsed = deleteSchema.safeParse(await readJson(request));
  if (!parsed.success) return NextResponse.json({ message: 'Dữ liệu sai' }, { status: 400 });
  const { slug, id } = parsed.data;
  const items = await readAll(slug);
  const next = items.filter((x) => x.id !== id);
  if (next.length === items.length) return NextResponse.json({ message: 'Không tìm thấy góp ý' }, { status: 404 });
  await writeAll(slug, next);
  return NextResponse.json({ ok: true });
}
