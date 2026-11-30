'use client';

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react';
import { ErrorState, LoadingState } from '@/components/common/states';
import { useBuildingQuery } from '@/hooks/queries/use-building-queries';
import { useI18n } from '@/i18n/i18n-provider';
import { useAuth } from '@/providers/auth-provider';
import type { Building } from '@/schemas/building.schema';
import { createBuildingRuntime, type BuildingRuntime } from '@/services/routing/building-runtime';
import { validateBuilding, type ValidationIssue } from '@/services/validation/validate-building';
import { draftStoreFor } from '@/stores/building-draft';

interface BuildingDraftContextValue {
  /** Bản đang hiển thị: bản nháp nếu có, ngược lại bản đã lưu. */
  building: Building;
  runtime: BuildingRuntime;
  issues: ValidationIssue[];
  isDirty: boolean;
  /** Sửa bản nháp (hàm nhận bản hiện tại, trả bản mới). */
  update: (fn: (current: Building) => Building) => void;
  discard: () => void;
  /** Gọi sau khi lưu thành công. */
  clearDraft: () => void;
}

const BuildingDraftContext = createContext<BuildingDraftContextValue | null>(null);

export function BuildingDraftProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const { m } = useI18n();
  const { can } = useAuth();
  const query = useBuildingQuery(slug);
  const store = draftStoreFor(slug);
  const draft = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const saved = query.data ?? null;
  const building = draft ?? saved;

  const runtime = useMemo(() => (building ? createBuildingRuntime(building) : null), [building]);
  const issues = useMemo(() => (building && runtime ? validateBuilding(building, runtime) : []), [building, runtime]);

  const update = useCallback(
    (fn: (current: Building) => Building) => {
      const base = store.getSnapshot() ?? saved;
      if (!base) return;
      store.set({ ...fn(base), updatedAt: new Date().toISOString() });
    },
    [store, saved],
  );

  const discard = useCallback(() => {
    store.clear();
  }, [store]);

  const value = useMemo<BuildingDraftContextValue | null>(
    () =>
      building && runtime
        ? { building, runtime, issues, isDirty: draft !== null, update, discard, clearDraft: discard }
        : null,
    [building, runtime, issues, draft, update, discard],
  );

  if (!can('building:view', slug)) return <ErrorState body={m.admin.noPermission} />;
  if (query.isPending && !draft) return <LoadingState />;
  if (query.isError && !draft) {
    return (
      <ErrorState
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }
  if (!value) return <ErrorState body={m.visitor.buildingNotFound} />;
  return <BuildingDraftContext.Provider value={value}>{children}</BuildingDraftContext.Provider>;
}

export function useBuildingDraft(): BuildingDraftContextValue {
  const ctx = useContext(BuildingDraftContext);
  if (!ctx) throw new Error('useBuildingDraft phải nằm trong <BuildingDraftProvider>');
  return ctx;
}
