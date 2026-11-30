import { z } from 'zod';
import { ENDPOINTS } from '@/constants/endpoints';
import { publicEnv } from '@/lib/env';
import { requestJson, requestNoContent } from '@/lib/http-client';
import { feedbackItemSchema, feedbackListSchema, type FeedbackInput, type FeedbackItem, type FeedbackList } from '@/schemas/feedback.schema';

/**
 * Nơi lưu đánh giá/bình luận của khách:
 * - api: backend NestJS (giai đoạn 2, dùng thật),
 * - static: Route Handler ghi file trong máy khi `npm run dev` (để thử không cần backend).
 */
export interface FeedbackRepository {
  submit(input: FeedbackInput): Promise<void>;
  list(slug: string, token: string | null): Promise<FeedbackList>;
  setResolved(slug: string, id: string, resolved: boolean, token: string | null): Promise<FeedbackItem>;
  remove(slug: string, id: string, token: string | null): Promise<void>;
}

const okSchema = z.object({ ok: z.literal(true) });

class ApiFeedbackRepository implements FeedbackRepository {
  async submit(input: FeedbackInput) {
    await requestJson(ENDPOINTS.api.publicFeedback, okSchema, { method: 'POST', body: input });
  }

  list(slug: string, token: string | null) {
    return requestJson(ENDPOINTS.api.adminFeedback(slug), feedbackListSchema, { token, credentials: 'include' });
  }

  setResolved(slug: string, id: string, resolved: boolean, token: string | null) {
    return requestJson(ENDPOINTS.api.adminFeedbackItem(slug, id), feedbackItemSchema, {
      method: 'PATCH',
      body: { resolved },
      token,
      credentials: 'include',
    });
  }

  remove(slug: string, id: string, token: string | null) {
    return requestNoContent(ENDPOINTS.api.adminFeedbackItem(slug, id), { method: 'DELETE', token, credentials: 'include' });
  }
}

class DevFileFeedbackRepository implements FeedbackRepository {
  async submit(input: FeedbackInput) {
    await requestJson(ENDPOINTS.internal.devFeedback, okSchema, { method: 'POST', body: input });
  }

  list(slug: string) {
    return requestJson(`${ENDPOINTS.internal.devFeedback}?slug=${encodeURIComponent(slug)}`, feedbackListSchema);
  }

  setResolved(slug: string, id: string, resolved: boolean) {
    return requestJson(ENDPOINTS.internal.devFeedback, feedbackItemSchema, { method: 'PATCH', body: { slug, id, resolved } });
  }

  async remove(slug: string, id: string) {
    await requestJson(ENDPOINTS.internal.devFeedback, okSchema, { method: 'DELETE', body: { slug, id } });
  }
}

export const feedbackRepository: FeedbackRepository =
  publicEnv.dataSource === 'api' ? new ApiFeedbackRepository() : new DevFileFeedbackRepository();
