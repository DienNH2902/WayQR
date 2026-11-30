import { z } from 'zod';

const emptyToUndefined = (v: unknown): unknown => (v === '' ? undefined : v);

/** Kiểm tra biến môi trường khi khởi động — sai là dừng ngay với thông báo rõ ràng. */
export const envSchema = z
  .object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.preprocess(emptyToUndefined, z.string().optional()),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET phải dài ít nhất 32 ký tự'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  FRONTEND_ORIGIN: z.string().default('http://localhost:3000'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  SEED_ADMIN_EMAIL: z.preprocess(emptyToUndefined, z.email().optional()),
  SEED_ADMIN_PASSWORD: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SEED_ADMIN_NAME: z.string().default('Quản trị hệ thống'),
  SEED_IMPORT_DIR: z.preprocess(emptyToUndefined, z.string().optional()),
  })
  .refine((env) => env.NODE_ENV !== 'production' || !env.SEED_ADMIN_PASSWORD || env.SEED_ADMIN_PASSWORD.length >= 8, {
    error: 'Khi chạy production, SEED_ADMIN_PASSWORD phải dài ít nhất 8 ký tự',
    path: ['SEED_ADMIN_PASSWORD'],
  });

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): AppEnv {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Biến môi trường không hợp lệ:\n${details}`);
  }
  return result.data;
}
