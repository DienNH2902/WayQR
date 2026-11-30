/**
 * Kho dữ liệu nhỏ dựa trên localStorage/cookie dùng với useSyncExternalStore:
 * - an toàn khi render phía server (trả giá trị mặc định),
 * - không cần setState trong useEffect,
 * - đồng bộ giữa các tab.
 */
export interface StorageStore<T> {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => T;
  getServerSnapshot: () => T;
  set: (value: T) => void;
  clear: () => void;
}

export function createStorageStore<T>(options: {
  key: string;
  fallback: T;
  parse: (raw: string) => T | null;
  serialize: (value: T) => string;
  storage?: 'local' | 'session';
}): StorageStore<T> {
  const { key, fallback, parse, serialize } = options;
  const listeners = new Set<() => void>();
  let cacheRaw: string | null | undefined;
  let cacheValue: T = fallback;

  const getStorage = (): Storage | null => {
    if (typeof window === 'undefined') return null;
    try {
      return options.storage === 'session' ? window.sessionStorage : window.localStorage;
    } catch {
      return null;
    }
  };

  const read = (): T => {
    const storage = getStorage();
    let raw: string | null;
    try {
      raw = storage?.getItem(key) ?? null;
    } catch {
      raw = null;
    }
    if (raw === cacheRaw) return cacheValue;
    cacheRaw = raw;
    cacheValue = raw === null ? fallback : (parse(raw) ?? fallback);
    return cacheValue;
  };

  const notify = (): void => {
    for (const l of listeners) l();
  };

  const onStorage = (e: StorageEvent): void => {
    if (e.key === key) notify();
  };

  return {
    subscribe: (listener) => {
      listeners.add(listener);
      if (listeners.size === 1 && typeof window !== 'undefined') window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
      };
    },
    getSnapshot: read,
    getServerSnapshot: () => fallback,
    set: (value) => {
      try {
        getStorage()?.setItem(key, serialize(value));
      } catch {
        // Hết dung lượng / chế độ riêng tư → bỏ qua, giá trị chỉ mất khi tải lại trang.
      }
      notify();
    },
    clear: () => {
      try {
        getStorage()?.removeItem(key);
      } catch {
        // bỏ qua
      }
      notify();
    },
  };
}
