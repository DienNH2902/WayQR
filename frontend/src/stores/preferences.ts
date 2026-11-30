import { z } from 'zod';
import { createStorageStore } from '@/lib/external-store';

/** Tuỳ chọn của từng người xem (chỉ lưu trên máy họ). */

export type TextSize = 'normal' | 'large';

export const textSizeStore = createStorageStore<TextSize>({
  key: 'wayqr.textSize',
  fallback: 'normal',
  parse: (raw) => (raw === 'large' ? 'large' : raw === 'normal' ? 'normal' : null),
  serialize: (v) => v,
});

export const speechEnabledStore = createStorageStore<boolean>({
  key: 'wayqr.speech',
  fallback: false,
  parse: (raw) => raw === '1',
  serialize: (v) => (v ? '1' : '0'),
});

const recentSchema = z.array(z.string()).max(20);

/** Điểm đến tìm gần đây theo từng tòa nhà. */
const recentStores = new Map<string, ReturnType<typeof createRecentStore>>();

function createRecentStore(slug: string) {
  return createStorageStore<readonly string[]>({
    key: `wayqr.recent.${slug}`,
    fallback: [],
    parse: (raw) => {
      try {
        const parsed = recentSchema.safeParse(JSON.parse(raw));
        return parsed.success ? parsed.data : null;
      } catch {
        return null;
      }
    },
    serialize: (v) => JSON.stringify(v),
  });
}

export function recentStoreFor(slug: string) {
  let store = recentStores.get(slug);
  if (!store) {
    store = createRecentStore(slug);
    recentStores.set(slug, store);
  }
  return store;
}
