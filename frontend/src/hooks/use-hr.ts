import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type AdjustLeaveBalanceInput,
  type AttendanceActionInput,
  type AttendanceDto,
  type AttendanceSummaryDto,
  type CreateHolidayInput,
  type CreateLeaveRequestInput,
  type CreateLeaveTypeInput,
  type HolidayDto,
  type LeaveBalanceDto,
  type LeaveRequestDto,
  type LeaveRequestStatus,
  type LeaveTypeDto,
  type UpdateHolidayInput,
  type UpdateLeaveTypeInput,
} from '../shared';
import { useWorkspaceApi } from './use-workspace-api';

export const hrQueryKeys = {
  all: (workspaceId: string | null) => ['hr', workspaceId] as const,
  leaveTypes: (workspaceId: string | null) => ['hr', workspaceId, 'leave-types'] as const,
  leaveBalances: (workspaceId: string | null, year: number, memberId?: string) =>
    ['hr', workspaceId, 'leave-balances', year, memberId ?? 'self'] as const,
  leaveRequests: (
    workspaceId: string | null,
    scope?: 'self' | 'team' | 'all',
    status?: LeaveRequestStatus,
  ) => ['hr', workspaceId, 'leave-requests', scope ?? 'default', status ?? 'all'] as const,
  holidays: (workspaceId: string | null, year?: number, month?: number) =>
    ['hr', workspaceId, 'holidays', year ?? 'all', month ?? 'all'] as const,
  attendance: (workspaceId: string | null, scope?: 'self' | 'team' | 'all') =>
    ['hr', workspaceId, 'attendance', scope ?? 'self'] as const,
};

export function useLeaveTypesQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<LeaveTypeDto[]>({
    queryKey: hrQueryKeys.leaveTypes(workspaceId),
    enabled: isReady,
    queryFn: () => request<LeaveTypeDto[]>('/api/v1/leaves/types'),
  });
}

export function useLeaveBalancesQuery(year = new Date().getFullYear(), memberId?: string) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<LeaveBalanceDto[]>({
    queryKey: hrQueryKeys.leaveBalances(workspaceId, year, memberId),
    enabled: isReady,
    queryFn: () => {
      const params = new URLSearchParams({ year: String(year) });
      if (memberId) {
        params.set('memberId', memberId);
      }
      return request<LeaveBalanceDto[]>(`/api/v1/leaves/balance?${params.toString()}`);
    },
  });
}

export function useLeaveRequestsQuery(
  options: {
    scope?: 'self' | 'team' | 'all';
    status?: LeaveRequestStatus;
  } = {},
) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<LeaveRequestDto[]>({
    queryKey: hrQueryKeys.leaveRequests(workspaceId, options.scope, options.status),
    enabled: isReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (options.scope) {
        params.set('scope', options.scope);
      }
      if (options.status) {
        params.set('status', options.status);
      }
      const qs = params.toString();
      return request<LeaveRequestDto[]>(`/api/v1/leaves${qs ? `?${qs}` : ''}`);
    },
  });
}

export function useHolidaysQuery(options: { year?: number; month?: number; region?: string } = {}) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<HolidayDto[]>({
    queryKey: hrQueryKeys.holidays(workspaceId, options.year, options.month),
    enabled: isReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (options.year) {
        params.set('year', String(options.year));
      }
      if (options.month) {
        params.set('month', String(options.month));
      }
      if (options.region) {
        params.set('region', options.region);
      }
      const qs = params.toString();
      return request<HolidayDto[]>(`/api/v1/holidays${qs ? `?${qs}` : ''}`);
    },
  });
}

export function useAttendanceSummaryQuery(options: { scope?: 'self' | 'team' | 'all' } = {}) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<AttendanceSummaryDto>({
    queryKey: hrQueryKeys.attendance(workspaceId, options.scope),
    enabled: isReady,
    queryFn: () => {
      const params = new URLSearchParams();
      if (options.scope) {
        params.set('scope', options.scope);
      }
      const qs = params.toString();
      return request<AttendanceSummaryDto>(`/api/v1/attendance${qs ? `?${qs}` : ''}`);
    },
  });
}

export function useCreateLeaveTypeMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateLeaveTypeInput) =>
      request<LeaveTypeDto>('/api/v1/leaves/types', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdateLeaveTypeMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLeaveTypeInput }) =>
      request<LeaveTypeDto>(`/api/v1/leaves/types/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeleteLeaveTypeMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) => requestVoid(`/api/v1/leaves/types/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useAdjustLeaveBalanceMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: AdjustLeaveBalanceInput) =>
      request<LeaveBalanceDto>('/api/v1/leaves/balance', {
        method: 'PUT',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreateLeaveRequestMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateLeaveRequestInput) =>
      request<LeaveRequestDto>('/api/v1/leaves', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useApproveLeaveRequestMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) =>
      request<LeaveRequestDto>(`/api/v1/leaves/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify(comment ? { comment } : {}),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useRejectLeaveRequestMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) =>
      request<LeaveRequestDto>(`/api/v1/leaves/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify(comment ? { comment } : {}),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useCancelLeaveRequestMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) =>
      request<LeaveRequestDto>(`/api/v1/leaves/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreateHolidayMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateHolidayInput) =>
      request<HolidayDto>('/api/v1/holidays', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdateHolidayMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateHolidayInput }) =>
      request<HolidayDto>(`/api/v1/holidays/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeleteHolidayMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) => requestVoid(`/api/v1/holidays/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useClockInMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: AttendanceActionInput = {}) =>
      request<AttendanceDto>('/api/v1/attendance/clock-in', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}

export function useClockOutMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: AttendanceActionInput = {}) =>
      request<AttendanceDto>('/api/v1/attendance/clock-out', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: hrQueryKeys.all(workspaceId) });
    },
  });
}
