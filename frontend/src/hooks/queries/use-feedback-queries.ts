'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/constants/query-keys';
import { feedbackRepository } from '@/repositories/feedback.repository';
import type { FeedbackInput } from '@/schemas/feedback.schema';

/** Khách gửi đánh giá + bình luận. */
export function useSubmitFeedbackMutation() {
  return useMutation({ mutationFn: (input: FeedbackInput) => feedbackRepository.submit(input) });
}

/** Admin: danh sách góp ý + thống kê của 1 tòa nhà. */
export function useFeedbackListQuery(slug: string, token: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.feedback(slug),
    queryFn: () => feedbackRepository.list(slug, token),
  });
}

export function useResolveFeedbackMutation(slug: string, token: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, resolved }: { id: string; resolved: boolean }) => feedbackRepository.setResolved(slug, id, resolved, token),
    onSuccess: () => client.invalidateQueries({ queryKey: QUERY_KEYS.feedback(slug) }),
  });
}

export function useDeleteFeedbackMutation(slug: string, token: string | null) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => feedbackRepository.remove(slug, id, token),
    onSuccess: () => client.invalidateQueries({ queryKey: QUERY_KEYS.feedback(slug) }),
  });
}
