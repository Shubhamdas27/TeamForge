import { useMutation } from '@tanstack/react-query';
import { type CreateFeedbackInput, type FeedbackDto } from '@/shared';
import { useWorkspaceApi } from './use-workspace-api';

export function useSubmitFeedbackMutation() {
  const { request } = useWorkspaceApi();

  return useMutation<FeedbackDto, Error, CreateFeedbackInput>({
    mutationFn: (payload) =>
      request<FeedbackDto>('/api/v1/feedback', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  });
}
