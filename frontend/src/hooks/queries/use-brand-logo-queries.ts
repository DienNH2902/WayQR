'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants/query-keys';
import { brandLogoRepository } from '@/repositories/brand-logo.repository';
import type { BrandLogoInput } from '@/schemas/brand-logo.schema';

/** Thư viện logo dùng chung (mọi tòa nhà). */
export function useBrandLogosQuery(token: string | null, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.brandLogos,
    queryFn: () => brandLogoRepository.list(token),
    enabled,
  });
}

export function useSaveBrandLogoMutation(token: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ key, input }: { key: string; input: BrandLogoInput }) => brandLogoRepository.save(key, input, token),
    onSuccess: () => client.invalidateQueries({ queryKey: QUERY_KEYS.brandLogos }),
  });
}

export function useDeleteBrandLogoMutation(token: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => brandLogoRepository.remove(key, token),
    onSuccess: () => client.invalidateQueries({ queryKey: QUERY_KEYS.brandLogos }),
  });
}
