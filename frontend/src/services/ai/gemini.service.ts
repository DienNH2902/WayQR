import { z } from 'zod';
import type { AiLabel } from '@/schemas/api.schema';

/**
 * Gọi Gemini (Google AI Studio) để ĐỌC CHỮ trong các ô đã đánh số. CHỈ chạy phía server.
 * AI không bao giờ quyết định vị trí hay đường đi — chỉ gợi ý tên, admin bắt buộc duyệt.
 */

const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }),
      }),
    )
    .min(1),
});

const labelsSchema = z.object({
  labels: z.array(
    z.object({
      id: z.number().int(),
      name: z.string(),
      confidence: z.enum(['high', 'low']),
    }),
  ),
});

const RESPONSE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    labels: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          name: { type: 'string' },
          confidence: { type: 'string', enum: ['high', 'low'] },
        },
        required: ['id', 'name', 'confidence'],
      },
    },
  },
  required: ['labels'],
} as const;

function buildPrompt(ids: readonly number[]): string {
  return [
    'Ảnh là sơ đồ một tầng của tòa nhà (trung tâm thương mại, bệnh viện...).',
    'Một số ô được khoanh viền ĐỎ và có SỐ màu trắng trên nền đỏ ở góc trên-trái mỗi ô.',
    `Với MỖI số trong danh sách sau: ${ids.join(', ')} — hãy đọc tên cửa hàng/phòng được ghi BÊN TRONG ô đó (kể cả tên dạng logo).`,
    'Quy tắc bắt buộc:',
    '- Giữ nguyên chữ, dấu tiếng Việt và cách viết như trên sơ đồ. Không dịch, không thêm chữ, không đoán bừa.',
    '- Nếu ô không có chữ hoặc không đọc được: name = "" (chuỗi rỗng).',
    '- confidence = "high" chỉ khi chữ rõ ràng và chắc chắn; ngược lại "low".',
    '- Không trả về số nào ngoài danh sách đã cho.',
    'Trả về JSON đúng dạng: {"labels":[{"id":1,"name":"...","confidence":"high"}]}',
  ].join('\n');
}

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function callGemini(apiKey: string, model: string, body: unknown): Promise<Response> {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90_000),
  });
}

export async function readLabelsWithGemini(options: {
  apiKey: string;
  model: string;
  imageBase64: string;
  ids: readonly number[];
}): Promise<AiLabel[]> {
  const contents = [
    {
      role: 'user',
      parts: [{ text: buildPrompt(options.ids) }, { inline_data: { mime_type: 'image/jpeg', data: options.imageBase64 } }],
    },
  ];
  const baseConfig = { temperature: 0, responseMimeType: 'application/json' };
  let response = await callGemini(options.apiKey, options.model, {
    contents,
    generationConfig: { ...baseConfig, responseJsonSchema: RESPONSE_JSON_SCHEMA },
  });
  if (response.status === 400) {
    // Model cũ chưa hỗ trợ responseJsonSchema → thử lại chỉ với JSON mode (vẫn kiểm tra bằng Zod).
    response = await callGemini(options.apiKey, options.model, { contents, generationConfig: baseConfig });
  }
  if (!response.ok) {
    const text = await response.text();
    throw new GeminiError(`Gemini trả lỗi ${response.status}: ${text.slice(0, 300)}`, response.status);
  }
  const raw: unknown = await response.json();
  const parsed = geminiResponseSchema.safeParse(raw);
  if (!parsed.success) throw new GeminiError('Gemini trả dữ liệu không đúng dạng', 502);
  const text = parsed.data.candidates[0]?.content.parts.map((p) => p.text ?? '').join('') ?? '';
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GeminiError('Gemini không trả JSON', 502);
  }
  const labels = labelsSchema.safeParse(json);
  if (!labels.success) throw new GeminiError('JSON của Gemini sai cấu trúc', 502);
  const allowed = new Set(options.ids);
  return labels.data.labels
    .filter((l) => allowed.has(l.id))
    .map((l) => ({ id: l.id, name: l.name.trim().slice(0, 120), confidence: l.confidence }));
}
