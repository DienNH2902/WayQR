import { z } from 'zod';

/**
 * Biến môi trường BÍ MẬT — chỉ import file này trong Route Handler / code phía server.
 * Không bao giờ import vào component client.
 */
const serverEnvSchema = z.object({
  geminiApiKey: z.string().trim().min(1).optional(),
  geminiModel: z.string().trim().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  if (typeof window !== 'undefined') {
    throw new Error('server-env chỉ được dùng phía server');
  }
  return serverEnvSchema.parse({
    geminiApiKey: process.env.GEMINI_API_KEY === '' ? undefined : process.env.GEMINI_API_KEY,
    geminiModel: process.env.GEMINI_MODEL === '' ? undefined : process.env.GEMINI_MODEL,
  });
}
