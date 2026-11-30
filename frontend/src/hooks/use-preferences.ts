'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { recentStoreFor, speechEnabledStore, textSizeStore, type TextSize } from '@/stores/preferences';

export function useTextSize(): [TextSize, (v: TextSize) => void] {
  const value = useSyncExternalStore(textSizeStore.subscribe, textSizeStore.getSnapshot, textSizeStore.getServerSnapshot);
  return [value, textSizeStore.set];
}

export function useSpeechEnabled(): [boolean, (v: boolean) => void] {
  const value = useSyncExternalStore(
    speechEnabledStore.subscribe,
    speechEnabledStore.getSnapshot,
    speechEnabledStore.getServerSnapshot,
  );
  return [value, speechEnabledStore.set];
}

/** Danh sách id điểm đến đã chọn gần đây (mới nhất trước). */
export function useRecentDestinations(slug: string): [readonly string[], (poiId: string) => void] {
  const store = recentStoreFor(slug);
  const value = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const push = useCallback(
    (poiId: string) => {
      const current = store.getSnapshot();
      store.set([poiId, ...current.filter((id) => id !== poiId)].slice(0, 6));
    },
    [store],
  );
  return [value, push];
}
