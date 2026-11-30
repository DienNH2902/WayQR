'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { mapCategories } from '@/constants/categories';
import { MESSAGES } from '@/i18n';
import { SUPPORTED_LOCALES, type Building, type Floor, type Poi, type QrAnchor } from '@/schemas/building.schema';
import { buildNavigationSteps } from '@/services/instructions/builder';
import type { NavigationStep } from '@/services/instructions/types';
import { createBuildingRuntime, type BuildingRuntime } from '@/services/routing/building-runtime';
import { isRouteProfile, planRoute, type RouteFailure, type RoutePlan, type RouteProfile } from '@/services/routing/planner';
import { PoiSearchEngine } from '@/services/search/search-engine';

export function useBuildingRuntime(building: Building): BuildingRuntime {
  return useMemo(() => createBuildingRuntime(building), [building]);
}

/** Bộ tìm kiếm hiểu tên danh mục ở MỌI ngôn ngữ (gõ "toilet" hay "nhà vệ sinh" đều được). */
export function useSearchEngine(building: Building): PoiSearchEngine {
  return useMemo(
    () => new PoiSearchEngine(building, mapCategories((c) => SUPPORTED_LOCALES.map((l) => MESSAGES[l].categories[c]))),
    [building],
  );
}

export function findPoi(building: Building, id: string | null): { poi: Poi; floor: Floor } | null {
  if (!id) return null;
  for (const floor of building.floors) {
    const poi = floor.pois.find((p) => p.id === id && p.review === 'approved');
    if (poi) return { poi, floor };
  }
  return null;
}

export type RouteState =
  | { status: 'idle' }
  | { status: 'ok'; plan: RoutePlan; steps: NavigationStep[] }
  | { status: 'error'; error: RouteFailure };

/** Tính lộ trình + các bước hướng dẫn (chạy trên máy khách, vài chục ms). */
export function useRoute(runtime: BuildingRuntime, anchor: QrAnchor, poi: Poi | null, profile: RouteProfile): RouteState {
  return useMemo<RouteState>(() => {
    if (!poi) return { status: 'idle' };
    const floor = runtime.building.floors.find((f) => f.pois.some((p) => p.id === poi.id));
    if (!floor) return { status: 'error', error: 'target-not-walkable' };
    if (!poi.access) return { status: 'error', error: 'target-not-walkable' };
    if (!anchor.access) return { status: 'error', error: 'start-not-walkable' };
    const result = planRoute(
      runtime,
      { floorId: anchor.floorId, point: anchor.access, end: { kind: 'qr', code: anchor.code } },
      { floorId: floor.id, point: poi.access, end: { kind: 'poi', poiId: poi.id } },
      profile,
    );
    if (!result.ok) return { status: 'error', error: result.error };
    return { status: 'ok', plan: result.value, steps: buildNavigationSteps(runtime.building, result.value, anchor, poi) };
  }, [runtime, anchor, poi, profile]);
}

/** Cách đi trên URL (link cũ `avoid-escalators` = chỉ đi thang máy). */
function parseMode(raw: string | null): RouteProfile {
  if (raw === 'avoid-escalators') return 'elevator';
  return isRouteProfile(raw) ? raw : 'fastest';
}

export interface VisitorParams {
  to: string | null;
  mode: RouteProfile;
  step: number | null;
}

/** Trạng thái màn hình nằm trên URL → tải lại trang / chia sẻ link không mất bước đang đi. */
export function useVisitorParams(): [VisitorParams, (patch: Partial<VisitorParams>, push?: boolean) => void] {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const params = useMemo<VisitorParams>(() => {
    const stepRaw = searchParams.get('step');
    const step = stepRaw !== null && /^\d+$/.test(stepRaw) ? Number(stepRaw) : null;
    return {
      to: searchParams.get('to'),
      mode: parseMode(searchParams.get('mode')),
      step,
    };
  }, [searchParams]);

  const update = useCallback(
    (patch: Partial<VisitorParams>, push = false) => {
      const next = new URLSearchParams(searchParams.toString());
      const set = (key: string, value: string | null): void => {
        if (value === null) next.delete(key);
        else next.set(key, value);
      };
      if ('to' in patch) set('to', patch.to ?? null);
      if ('mode' in patch) set('mode', patch.mode === 'fastest' ? null : patch.mode);
      if ('step' in patch) set('step', typeof patch.step === 'number' ? String(patch.step) : null);
      const qs = next.toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (push) router.push(url, { scroll: true });
      else router.replace(url, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return [params, update];
}
