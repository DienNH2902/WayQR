import type { z } from 'zod';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  credentials?: RequestCredentials;
}

/** Gửi yêu cầu; trả lỗi HttpError có thông điệp từ server nếu mã trạng thái không thành công. */
async function send(url: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers['Authorization'] = `Bearer ${options.token}`;
  const init: RequestInit = {
    method: options.method ?? 'GET',
    headers,
    cache: 'no-store',
    credentials: options.credentials ?? 'same-origin',
  };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  if (options.signal) init.signal = options.signal;

  const response = await fetch(url, init);
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const data: unknown = await response.json();
      if (typeof data === 'object' && data !== null && 'message' in data) {
        const m: unknown = data.message;
        if (typeof m === 'string') message = m;
        else if (Array.isArray(m)) message = m.map(String).join(', ');
      }
    } catch {
      // body không phải JSON
    }
    throw new HttpError(response.status, message);
  }
  return response;
}

/**
 * Gọi HTTP trả JSON và KIỂM TRA bằng schema → kết quả luôn đúng kiểu, không có `any`.
 * Lỗi mạng / HTTP / sai định dạng đều ném ra Error có thông điệp rõ ràng.
 */
export async function requestJson<S extends z.ZodType>(
  url: string,
  schema: S,
  options: RequestOptions = {},
): Promise<z.infer<S>> {
  const response = await send(url, options);
  const data: unknown = await response.json();
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Dữ liệu trả về sai định dạng: ${parsed.error.issues[0]?.message ?? ''}`);
  }
  return parsed.data;
}

/** Gọi HTTP không cần đọc nội dung trả về (vd. DELETE trả 204). */
export async function requestNoContent(url: string, options: RequestOptions = {}): Promise<void> {
  await send(url, options);
}
