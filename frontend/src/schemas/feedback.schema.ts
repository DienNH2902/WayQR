import { z } from 'zod';
import { buildingSlugSchema, localeSchema } from '@/schemas/building.schema';

/**
 * Đánh giá + bình luận của khách. Khớp backend/src/modules/feedback/dto/feedback.dto.ts.
 */
export const FEEDBACK_COMMENT_MAX = 1000;

export const feedbackInputSchema = z.object({
  buildingSlug: buildingSlugSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(FEEDBACK_COMMENT_MAX).optional(),
  poiId: z.string().max(80).optional(),
  poiName: z.string().max(120).optional(),
  qrCode: z
    .string()
    .regex(/^[A-Z0-9]{4,12}$/)
    .optional(),
  locale: localeSchema.optional(),
});
export type FeedbackInput = z.infer<typeof feedbackInputSchema>;

export const feedbackItemSchema = z.object({
  id: z.string(),
  buildingSlug: z.string(),
  rating: z.number().int().min(1).max(5),
  comment: z.string(),
  poiId: z.string().nullable(),
  poiName: z.string().nullable(),
  qrCode: z.string().nullable(),
  locale: z.string(),
  resolved: z.boolean(),
  createdAt: z.string(),
});
export type FeedbackItem = z.infer<typeof feedbackItemSchema>;

export const feedbackStatsSchema = z.object({
  count: z.number().int().nonnegative(),
  average: z.number().min(0).max(5),
  distribution: z.tuple([z.number(), z.number(), z.number(), z.number(), z.number()]),
});
export type FeedbackStats = z.infer<typeof feedbackStatsSchema>;

export const feedbackListSchema = z.object({
  items: z.array(feedbackItemSchema),
  stats: feedbackStatsSchema,
});
export type FeedbackList = z.infer<typeof feedbackListSchema>;

/** Tính thống kê từ danh sách (dùng cho nơi lưu cục bộ khi chạy dev). */
export function computeFeedbackStats(items: readonly FeedbackItem[]): FeedbackStats {
  const distribution: FeedbackStats['distribution'] = [0, 0, 0, 0, 0];
  let sum = 0;
  for (const item of items) {
    const index = item.rating - 1;
    if (index >= 0 && index < 5) distribution[index] = (distribution[index] ?? 0) + 1;
    sum += item.rating;
  }
  return {
    count: items.length,
    average: items.length > 0 ? Math.round((sum / items.length) * 10) / 10 : 0,
    distribution,
  };
}
