'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants/query-keys';
import { buildingRepository } from '@/repositories';
import type { Building } from '@/schemas/building.schema';

/** Danh sách tòa nhà. */
export function useBuildingsQuery() {
  return useQuery({ queryKey: QUERY_KEYS.buildings, queryFn: () => buildingRepository.listBuildings() });
}

/** Dữ liệu 1 tòa nhà (null = không tồn tại). */
export function useBuildingQuery(slug: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.building(slug ?? ''),
    queryFn: () => (slug ? buildingRepository.getBuilding(slug) : Promise.resolve(null)),
    enabled: slug !== null,
    staleTime: 5 * 60 * 1000,
  });
}

/** Mã QR → slug tòa nhà (null = mã không tồn tại). */
export function useQrResolveQuery(code: string) {
  return useQuery({
    queryKey: QUERY_KEYS.qr(code),
    queryFn: () => buildingRepository.resolveQr(code),
    staleTime: 5 * 60 * 1000,
  });
}

/** Lưu + xuất bản tòa nhà. */
export function useSaveBuildingMutation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ building, token }: { building: Building; token: string | null }) =>
      buildingRepository.saveBuilding(building, token),
    onSuccess: async (result) => {
      await client.invalidateQueries({ queryKey: QUERY_KEYS.building(result.slug) });
      await client.invalidateQueries({ queryKey: QUERY_KEYS.buildings });
    },
  });
}
