import { createStorageStore, type StorageStore } from '@/lib/external-store';
import { buildingSchema, type Building } from '@/schemas/building.schema';

/** Bản nháp đang chỉnh sửa của từng tòa nhà — giữ trong trình duyệt tới khi lưu/bỏ. */
const stores = new Map<string, StorageStore<Building | null>>();

export function draftStoreFor(slug: string): StorageStore<Building | null> {
  let store = stores.get(slug);
  if (!store) {
    store = createStorageStore<Building | null>({
      key: `wayqr.draft.${slug}`,
      fallback: null,
      parse: (raw) => {
        try {
          const parsed = buildingSchema.safeParse(JSON.parse(raw));
          return parsed.success ? parsed.data : null;
        } catch {
          return null;
        }
      },
      serialize: (value) => JSON.stringify(value),
    });
    stores.set(slug, store);
  }
  return store;
}
