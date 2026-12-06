import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type DashboardScope,
  type DashboardStatsResponseDto,
  type DashboardWidgetPreferenceDto,
  type DashboardWidgetsConfigDto,
} from '../shared';
import { useWorkspaceApi } from './use-workspace-api';

export const dashboardQueryKeys = {
  all: (workspaceId: string | null) => ['dashboard', workspaceId] as const,
  stats: (
    workspaceId: string | null,
    scope: DashboardScope | null,
    startDate: string,
    endDate: string,
  ) => ['dashboard', workspaceId, 'stats', scope ?? 'default', startDate, endDate] as const,
  widgets: (workspaceId: string | null) => ['dashboard', workspaceId, 'widgets'] as const,
};

export interface DashboardStatsQueryInput {
  scope?: DashboardScope | null;
  startDate: string;
  endDate: string;
  enabled?: boolean;
}

export function useDashboardStatsQuery(input: DashboardStatsQueryInput) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const scope = input.scope ?? null;
  const params = new URLSearchParams({
    startDate: input.startDate,
    endDate: input.endDate,
  });
  if (scope) {
    params.set('scope', scope);
  }

  return useQuery<DashboardStatsResponseDto>({
    queryKey: dashboardQueryKeys.stats(workspaceId, scope, input.startDate, input.endDate),
    enabled: isReady && (input.enabled ?? true),
    queryFn: () =>
      request<DashboardStatsResponseDto>(`/api/v1/dashboard/stats?${params.toString()}`),
  });
}

export function useDashboardWidgetsQuery(enabled = true) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<DashboardWidgetsConfigDto>({
    queryKey: dashboardQueryKeys.widgets(workspaceId),
    enabled: isReady && enabled,
    queryFn: () => request<DashboardWidgetsConfigDto>('/api/v1/dashboard/widgets'),
  });
}

export function useUpdateDashboardWidgetsMutation() {
  const { workspaceId, request } = useWorkspaceApi();
  const queryClient = useQueryClient();

  return useMutation<DashboardWidgetsConfigDto, Error, DashboardWidgetPreferenceDto[]>({
    mutationFn: (widgets) =>
      request<DashboardWidgetsConfigDto>('/api/v1/dashboard/widgets', {
        method: 'PUT',
        body: JSON.stringify({ widgets }),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(dashboardQueryKeys.widgets(workspaceId), updated);
      void queryClient.invalidateQueries({ queryKey: dashboardQueryKeys.all(workspaceId) });
    },
  });
}
