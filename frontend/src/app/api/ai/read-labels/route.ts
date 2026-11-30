import { NextResponse } from 'next/server';
import { ENDPOINTS } from '@/constants/endpoints';
import { publicEnv } from '@/lib/env';
import { getServerEnv } from '@/lib/server-env';
import { aiReadLabelsRequestSchema } from '@/schemas/api.schema';
import { GeminiError, readLabelsWithGemini } from '@/services/ai/gemini.service';

/**
 * AI đọc tên các ô đã đánh số. API key nằm ở server (.env.local), không lộ ra trình duyệt.
 * Bảo vệ khỏi bị lạm dụng: chỉ cho phép khi chạy dev, hoặc khi có JWT admin hợp lệ (giai đoạn 2).
 */
async function isAllowed(request: Request): Promise<boolean> {
  if (process.env.NODE_ENV === 'development') return true;
  if (publicEnv.dataSource !== 'api') return false;
  const auth = request.headers.get('authorization');
  if (!auth?.startsWith('Bearer ')) return false;
  try {
    const res = await fetch(ENDPOINTS.api.me, { headers: { Authorization: auth }, cache: 'no-store' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!(await isAllowed(request))) {
    return NextResponse.json({ message: 'Không có quyền' }, { status: 403 });
  }
  const env = getServerEnv();
  if (!env.geminiApiKey || !env.geminiModel) {
    return NextResponse.json({ message: 'not-configured' }, { status: 503 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'JSON không hợp lệ' }, { status: 400 });
  }
  const parsed = aiReadLabelsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message ?? 'Dữ liệu sai' }, { status: 400 });
  }
  try {
    const labels = await readLabelsWithGemini({
      apiKey: env.geminiApiKey,
      model: env.geminiModel,
      imageBase64: parsed.data.imageBase64,
      ids: parsed.data.blockIds,
    });
    return NextResponse.json({ labels });
  } catch (e: unknown) {
    const status = e instanceof GeminiError && e.status === 429 ? 429 : 502;
    console.error('[ai/read-labels]', e);
    return NextResponse.json({ message: e instanceof Error ? e.message : 'Lỗi AI' }, { status });
  }
}
