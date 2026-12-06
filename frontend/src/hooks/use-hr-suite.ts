import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type AssignOnboardingInput,
  type AssignReviewsInput,
  type CreateOnboardingTemplateInput,
  type CreateReviewCycleInput,
  type OnboardingChecklistDto,
  type PayrollDto,
  type Review360SummaryDto,
  type ReviewCycleDto,
  type ReviewDto,
  type SubmitReviewInput,
  type UpdateOnboardingTemplateInput,
  type UpdateReviewCycleInput,
  type UpsertPayrollInput,
} from '../shared';
import { useWorkspaceApi } from './use-workspace-api';

export const hrSuiteQueryKeys = {
  all: (workspaceId: string | null) => ['hr-suite', workspaceId] as const,
  myPayroll: (workspaceId: string | null) => ['hr-suite', workspaceId, 'payroll', 'me'] as const,
  payrolls: (workspaceId: string | null) => ['hr-suite', workspaceId, 'payroll', 'list'] as const,
  reviewCycles: (workspaceId: string | null) => ['hr-suite', workspaceId, 'cycles'] as const,
  reviews: (workspaceId: string | null, cycleId?: string | null, role?: 'reviewer' | 'reviewee') =>
    ['hr-suite', workspaceId, 'reviews', cycleId ?? 'all', role ?? 'all'] as const,
  summary360: (workspaceId: string | null, cycleId: string | null, revieweeId?: string | null) =>
    ['hr-suite', workspaceId, '360', cycleId, revieweeId ?? 'self'] as const,
  onboardingTemplates: (workspaceId: string | null) =>
    ['hr-suite', workspaceId, 'onboarding', 'templates'] as const,
  onboardingChecklists: (workspaceId: string | null, scope?: string) =>
    ['hr-suite', workspaceId, 'onboarding', 'list', scope ?? 'default'] as const,
};

export function useMyPayrollQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<PayrollDto | null>({
    queryKey: hrSuiteQueryKeys.myPayroll(workspaceId),
    enabled: isReady,
    queryFn: () => request<PayrollDto | null>('/api/v1/payroll/me'),
  });
}

export function useWorkspacePayrollsQuery(enabled: boolean) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<PayrollDto[]>({
    queryKey: hrSuiteQueryKeys.payrolls(workspaceId),
    enabled: isReady && enabled,
    queryFn: () => request<PayrollDto[]>('/api/v1/payroll'),
  });
}

export function useUpsertPayrollMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ memberId, data }: { memberId: string; data: UpsertPayrollInput }) =>
      request<PayrollDto>(`/api/v1/payroll/${memberId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useReviewCyclesQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<ReviewCycleDto[]>({
    queryKey: hrSuiteQueryKeys.reviewCycles(workspaceId),
    enabled: isReady,
    queryFn: () => request<ReviewCycleDto[]>('/api/v1/reviews/cycles'),
  });
}

export function useCreateReviewCycleMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateReviewCycleInput) =>
      request<ReviewCycleDto>('/api/v1/reviews/cycles', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdateReviewCycleMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateReviewCycleInput }) =>
      request<ReviewCycleDto>(`/api/v1/reviews/cycles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useAssignReviewsMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ cycleId, data }: { cycleId: string; data: AssignReviewsInput }) =>
      request<ReviewDto[]>(`/api/v1/reviews/cycles/${cycleId}/assign`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useReviewsQuery(
  options: { cycleId?: string | null; role?: 'reviewer' | 'reviewee' } = {},
) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<ReviewDto[]>({
    queryKey: hrSuiteQueryKeys.reviews(workspaceId, options.cycleId, options.role),
    enabled: isReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (options.cycleId) {
        params.set('cycleId', options.cycleId);
      }
      if (options.role) {
        params.set('role', options.role);
      }
      const qs = params.toString();
      return request<ReviewDto[]>(`/api/v1/reviews${qs ? `?${qs}` : ''}`);
    },
  });
}

export function useSubmitReviewMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SubmitReviewInput }) =>
      request<ReviewDto>(`/api/v1/reviews/${id}/submit`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useCycle360SummaryQuery(cycleId: string | null, revieweeId?: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<Review360SummaryDto>({
    queryKey: hrSuiteQueryKeys.summary360(workspaceId, cycleId, revieweeId),
    enabled: isReady && Boolean(cycleId),
    queryFn: () => {
      const params = new URLSearchParams();
      if (revieweeId) {
        params.set('revieweeId', revieweeId);
      }
      const qs = params.toString();
      return request<Review360SummaryDto>(
        `/api/v1/reviews/cycles/${cycleId ?? ''}/360${qs ? `?${qs}` : ''}`,
      );
    },
  });
}

export function useOnboardingTemplatesQuery(enabled: boolean) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<OnboardingChecklistDto[]>({
    queryKey: hrSuiteQueryKeys.onboardingTemplates(workspaceId),
    enabled: isReady && enabled,
    queryFn: () => request<OnboardingChecklistDto[]>('/api/v1/onboarding/templates'),
  });
}

export function useCreateOnboardingTemplateMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateOnboardingTemplateInput) =>
      request<OnboardingChecklistDto>('/api/v1/onboarding/templates', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdateOnboardingTemplateMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateOnboardingTemplateInput }) =>
      request<OnboardingChecklistDto>(`/api/v1/onboarding/templates/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeleteOnboardingTemplateMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) =>
      requestVoid(`/api/v1/onboarding/templates/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useAssignOnboardingMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: AssignOnboardingInput) =>
      request<OnboardingChecklistDto>('/api/v1/onboarding/assign', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}

export function useOnboardingChecklistsQuery(scope?: 'self' | 'team' | 'all') {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<OnboardingChecklistDto[]>({
    queryKey: hrSuiteQueryKeys.onboardingChecklists(workspaceId, scope),
    enabled: isReady,
    queryFn: () => {
      const qs = scope ? `?scope=${scope}` : '';
      return request<OnboardingChecklistDto[]>(`/api/v1/onboarding${qs}`);
    },
  });
}

export function useToggleChecklistItemMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ itemId, isCompleted }: { itemId: string; isCompleted: boolean }) =>
      request<OnboardingChecklistDto>(`/api/v1/onboarding/items/${itemId}`, {
        method: 'PATCH',
        body: JSON.stringify({ isCompleted }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrSuiteQueryKeys.all(workspaceId) });
    },
  });
}
