import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CheckoutSessionResultDto,
  type CreateCheckoutSessionInput,
  type CreatePortalSessionInput,
  type CustomerPortalResultDto,
  type WorkspaceSubscriptionDto,
} from '@/shared';
import { useWorkspaceApi } from './use-workspace-api';

export const billingQueryKeys = {
  subscription: (workspaceId: string | null) => ['billing', workspaceId, 'subscription'] as const,
};

export function useWorkspaceSubscriptionQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<WorkspaceSubscriptionDto>({
    queryKey: billingQueryKeys.subscription(workspaceId),
    enabled: isReady,
    queryFn: () => request<WorkspaceSubscriptionDto>('/api/v1/billing/subscription'),
  });
}

export function useCreateCheckoutMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<CheckoutSessionResultDto, Error, CreateCheckoutSessionInput>({
    mutationFn: (payload) =>
      request<CheckoutSessionResultDto>('/api/v1/billing/checkout', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: billingQueryKeys.subscription(workspaceId) });
      void queryClient.invalidateQueries({ queryKey: ['workspaces'] });
    },
  });
}

export function useCreateBillingPortalMutation() {
  const { request } = useWorkspaceApi();

  return useMutation<CustomerPortalResultDto, Error, CreatePortalSessionInput>({
    mutationFn: (payload) =>
      request<CustomerPortalResultDto>('/api/v1/billing/portal', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  });
}
