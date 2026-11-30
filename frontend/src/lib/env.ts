import { z } from 'zod';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

const publicEnvSchema = z.object({
  appUrl: z.preprocess(emptyToUndefined, z.url().default('http://localhost:3000')),
  dataSource: z.preprocess(emptyToUndefined, z.enum(['static', 'api']).default('static')),
  apiUrl: z.preprocess(emptyToUndefined, z.url().default('http://localhost:4000/api')),
  enableAdmin: z.preprocess(
    emptyToUndefined,
    z
      .enum(['true', 'false'])
      .default('true')
      .transform((v) => v === 'true'),
  ),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

/** Biến môi trường công khai (dùng được cả server và trình duyệt). Sai định dạng → báo lỗi ngay khi khởi động. */
export const publicEnv: PublicEnv = publicEnvSchema.parse({
  appUrl: process.env.NEXT_PUBLIC_APP_URL,
  dataSource: process.env.NEXT_PUBLIC_DATA_SOURCE,
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  enableAdmin: process.env.NEXT_PUBLIC_ENABLE_ADMIN,
});
