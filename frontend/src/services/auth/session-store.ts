import { createStorageStore } from '@/lib/external-store';
import { sessionSchema, type Session } from '@/schemas/api.schema';

/** Phiên đăng nhập admin lưu ở localStorage (hết hạn → coi như chưa đăng nhập). */
export const sessionStore = createStorageStore<Session | null>({
  key: 'wayqr.session',
  fallback: null,
  parse: (raw) => {
    try {
      const parsed = sessionSchema.safeParse(JSON.parse(raw));
      if (!parsed.success) return null;
      return parsed.data.expiresAt > Date.now() ? parsed.data : null;
    } catch {
      return null;
    }
  },
  serialize: (value) => JSON.stringify(value),
});
