import { z } from 'zod';
import { roleSchema } from '@/constants/roles';
import { buildingSlugSchema } from '@/schemas/building.schema';

/** Schema các phản hồi API (Route Handler nội bộ + backend NestJS). */

export const sessionUserSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  role: roleSchema,
  /** Danh sách slug được quản lý; '*' = tất cả. */
  buildingSlugs: z.array(z.string()),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;

export const sessionSchema = z.object({
  user: sessionUserSchema,
  accessToken: z.string().nullable(),
  /** Thời điểm hết hạn (ms epoch). */
  expiresAt: z.number(),
});
export type Session = z.infer<typeof sessionSchema>;

export const loginResponseSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int().positive(),
  user: sessionUserSchema,
});

export const qrResolveResponseSchema = z.object({ slug: buildingSlugSchema });

export const saveBuildingResponseSchema = z.object({
  slug: buildingSlugSchema,
  version: z.number().int(),
});
export type SaveBuildingResponse = z.infer<typeof saveBuildingResponseSchema>;

/** Yêu cầu AI đọc tên các ô đã đánh số. */
export const aiReadLabelsRequestSchema = z.object({
  /** Ảnh JPEG base64 (không kèm tiền tố data:) đã vẽ số thứ tự lên từng ô. */
  imageBase64: z.string().min(100).max(8_000_000),
  blockIds: z.array(z.number().int().positive()).min(1).max(400),
});
export type AiReadLabelsRequest = z.infer<typeof aiReadLabelsRequestSchema>;

export const aiLabelSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  confidence: z.enum(['high', 'low']),
});
export type AiLabel = z.infer<typeof aiLabelSchema>;

export const aiReadLabelsResponseSchema = z.object({ labels: z.array(aiLabelSchema) });
export type AiReadLabelsResponse = z.infer<typeof aiReadLabelsResponseSchema>;
