import { ENDPOINTS } from '@/constants/endpoints';
import { requestJson } from '@/lib/http-client';
import { aiReadLabelsResponseSchema, type AiReadLabelsRequest } from '@/schemas/api.schema';

/** Gọi Route Handler nội bộ để AI đọc tên các ô (API key nằm ở server, không lộ ra trình duyệt). */
export const aiApi = {
  readLabels: (body: AiReadLabelsRequest, token: string | null, signal?: AbortSignal) =>
    requestJson(ENDPOINTS.internal.aiReadLabels, aiReadLabelsResponseSchema, {
      method: 'POST',
      body,
      token,
      ...(signal ? { signal } : {}),
    }),
};
