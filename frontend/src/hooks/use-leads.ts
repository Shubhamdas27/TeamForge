import { useAuth } from '@clerk/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { APP_CONFIG } from '../constants';
import {
  type CreateCustomFieldInput,
  type CreateLeadActivityInput,
  type CreateLeadInput,
  type CreateLeadScoringRuleInput,
  type CreatePipelineStageInput,
  type CustomFieldDto,
  type ImportLeadsCsvInput,
  type LeadActivityDto,
  type LeadAnalyticsDto,
  type LeadDetailDto,
  type LeadDto,
  type LeadImportResultDto,
  type LeadPipelineResponseDto,
  type LeadScoringRuleDto,
  type ListLeadsQuery,
  type MoveLeadStageInput,
  type PaginationMeta,
  type PipelineQuery,
  type PipelineStageDto,
  type UpdateLeadInput,
  type UpdateLeadScoringRuleInput,
  type UpdatePipelineStageInput,
} from '../shared';
import { useWorkspaceApi } from './use-workspace-api';

export const leadsQueryKeys = {
  all: (workspaceId: string | null) => ['leads', workspaceId] as const,
  pipeline: (workspaceId: string | null, filters?: PipelineQuery) =>
    ['leads', workspaceId, 'pipeline', filters ?? {}] as const,
  list: (workspaceId: string | null, query?: Partial<ListLeadsQuery>) =>
    ['leads', workspaceId, 'list', query ?? {}] as const,
  detail: (workspaceId: string | null, leadId: string | null) =>
    ['leads', workspaceId, 'detail', leadId] as const,
  analytics: (workspaceId: string | null) => ['leads', workspaceId, 'analytics'] as const,
  stages: (workspaceId: string | null) => ['leads', workspaceId, 'stages'] as const,
  customFields: (workspaceId: string | null) => ['leads', workspaceId, 'custom-fields'] as const,
  scoringRules: (workspaceId: string | null) => ['leads', workspaceId, 'scoring-rules'] as const,
};

function toQueryString(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      qs.set(key, String(value));
    }
  }
  const encoded = qs.toString();
  return encoded ? `?${encoded}` : '';
}

export function useLeadsPipelineQuery(filters: PipelineQuery = {}) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const suffix = toQueryString({
    search: filters.search,
    assigneeId: filters.assigneeId,
    source: filters.source,
    minScore: filters.minScore,
  });

  return useQuery<LeadPipelineResponseDto>({
    queryKey: leadsQueryKeys.pipeline(workspaceId, filters),
    enabled: isReady,
    queryFn: () => request<LeadPipelineResponseDto>(`/api/v1/leads/pipeline${suffix}`),
  });
}

export function useLeadsListQuery(query: Partial<ListLeadsQuery> = {}) {
  const { workspaceId, isReady, requestPaginated } = useWorkspaceApi();
  const suffix = toQueryString({
    page: query.page ?? 1,
    limit: query.limit ?? 20,
    search: query.search,
    stageId: query.stageId,
    assigneeId: query.assigneeId,
    source: query.source,
    minScore: query.minScore,
    maxScore: query.maxScore,
    sortBy: query.sortBy,
    sortOrder: query.sortOrder,
  });

  return useQuery<{ items: LeadDto[]; meta: PaginationMeta }>({
    queryKey: leadsQueryKeys.list(workspaceId, query),
    enabled: isReady,
    queryFn: async () => {
      const result = await requestPaginated(`/api/v1/leads${suffix}`);
      return {
        items: result.items as LeadDto[],
        meta: result.meta,
      };
    },
  });
}

export function useLeadDetailQuery(leadId: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<LeadDetailDto>({
    queryKey: leadsQueryKeys.detail(workspaceId, leadId),
    enabled: isReady && Boolean(leadId),
    queryFn: () => request<LeadDetailDto>(`/api/v1/leads/${leadId ?? ''}`),
  });
}

export function useLeadAnalyticsQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<LeadAnalyticsDto>({
    queryKey: leadsQueryKeys.analytics(workspaceId),
    enabled: isReady,
    queryFn: () => request<LeadAnalyticsDto>('/api/v1/leads/analytics'),
  });
}

export function usePipelineStagesQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<PipelineStageDto[]>({
    queryKey: leadsQueryKeys.stages(workspaceId),
    enabled: isReady,
    queryFn: () => request<PipelineStageDto[]>('/api/v1/leads/stages'),
  });
}

export function useCustomFieldsQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<CustomFieldDto[]>({
    queryKey: leadsQueryKeys.customFields(workspaceId),
    enabled: isReady,
    queryFn: () => request<CustomFieldDto[]>('/api/v1/leads/custom-fields'),
  });
}

export function useScoringRulesQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<LeadScoringRuleDto[]>({
    queryKey: leadsQueryKeys.scoringRules(workspaceId),
    enabled: isReady,
    queryFn: () => request<LeadScoringRuleDto[]>('/api/v1/leads/scoring-rules'),
  });
}

export function useCreateLeadMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: CreateLeadInput) =>
      request<LeadDto>('/api/v1/leads', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdateLeadMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLeadInput }) =>
      request<LeadDto>(`/api/v1/leads/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useMoveLeadStageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: MoveLeadStageInput }) =>
      request<LeadDto>(`/api/v1/leads/${id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ['leads', workspaceId, 'pipeline'] });
      const previous = queryClient.getQueriesData<LeadPipelineResponseDto>({
        queryKey: ['leads', workspaceId, 'pipeline'],
      });

      queryClient.setQueriesData<LeadPipelineResponseDto>(
        { queryKey: ['leads', workspaceId, 'pipeline'] },
        (old) => {
          if (!old) {
            return old;
          }
          const targetStage = old.stages.find((s) => s.id === data.stageId);
          if (!targetStage) {
            return old;
          }
          const updatedLeads = old.leads.map((lead) =>
            lead.id === id
              ? {
                  ...lead,
                  stageId: targetStage.id,
                  stageName: targetStage.name,
                  stageColor: targetStage.color,
                  ...(data.position !== undefined ? { position: data.position } : {}),
                }
              : lead,
          );
          return { ...old, leads: updatedLeads };
        },
      );

      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (!context?.previous) {
        return;
      }
      for (const [key, snapshot] of context.previous) {
        queryClient.setQueryData(key, snapshot);
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) => requestVoid(`/api/v1/leads/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useAddLeadActivityMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CreateLeadActivityInput }) =>
      request<LeadActivityDto>(`/api/v1/leads/${id}/activities`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useImportLeadsCsvMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: ImportLeadsCsvInput) =>
      request<LeadImportResultDto>('/api/v1/leads/import', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreatePipelineStageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: CreatePipelineStageInput) =>
      request<PipelineStageDto>('/api/v1/leads/stages', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdatePipelineStageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePipelineStageInput }) =>
      request<PipelineStageDto>(`/api/v1/leads/stages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useReorderPipelineStagesMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (stageIds: string[]) =>
      request<PipelineStageDto[]>('/api/v1/leads/stages/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ stageIds }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeletePipelineStageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) =>
      requestVoid(`/api/v1/leads/stages/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreateCustomFieldMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: CreateCustomFieldInput) =>
      request<CustomFieldDto>('/api/v1/leads/custom-fields', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeleteCustomFieldMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) =>
      requestVoid(`/api/v1/leads/custom-fields/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreateScoringRuleMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: CreateLeadScoringRuleInput) =>
      request<LeadScoringRuleDto>('/api/v1/leads/scoring-rules', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdateScoringRuleMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLeadScoringRuleInput }) =>
      request<LeadScoringRuleDto>(`/api/v1/leads/scoring-rules/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeleteScoringRuleMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) =>
      requestVoid(`/api/v1/leads/scoring-rules/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useRecalculateLeadScoresMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: () =>
      request<{ updatedCount: number }>('/api/v1/leads/scoring-rules/recalculate', {
        method: 'POST',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: leadsQueryKeys.all(workspaceId) });
    },
  });
}

export function useExportLeadsCsv() {
  const { getToken } = useAuth();
  const { workspaceId } = useWorkspaceApi();

  return async (filters: PipelineQuery = {}): Promise<void> => {
    if (!workspaceId) {
      return;
    }
    const token = await getToken();
    const suffix = toQueryString({
      search: filters.search,
      assigneeId: filters.assigneeId,
      source: filters.source,
      minScore: filters.minScore,
    });
    const response = await fetch(`${APP_CONFIG.API_URL}/api/v1/leads/export${suffix}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        'x-workspace-id': workspaceId,
      },
    });
    if (!response.ok) {
      throw new Error('Failed to export leads CSV');
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'teamforge-leads.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };
}
