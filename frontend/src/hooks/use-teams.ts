import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CreateTeamInput,
  type TeamDetailDto,
  type TeamMemberDto,
  type TeamSummaryDto,
  type TeamTreeNodeDto,
  type UpdateTeamInput,
} from '@/shared';
import { useWorkspaceApi } from './use-workspace-api';

export function useTeamsQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['teams', workspaceId],
    enabled: isReady,
    queryFn: () => request<TeamSummaryDto[]>('/api/v1/teams'),
  });
}

export function useTeamTreeQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['teams', 'tree', workspaceId],
    enabled: isReady,
    queryFn: () => request<TeamTreeNodeDto[]>('/api/v1/teams/tree'),
  });
}

export function useTeamDetailQuery(teamId: string | undefined) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['teams', 'detail', workspaceId, teamId],
    enabled: isReady && Boolean(teamId),
    queryFn: () => request<TeamDetailDto>(`/api/v1/teams/${teamId ?? ''}`),
  });
}

export function useCreateTeamMutation() {
  const client = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateTeamInput) =>
      request<TeamSummaryDto>('/api/v1/teams', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['teams'] });
      void client.invalidateQueries({ queryKey: ['teams', workspaceId] });
    },
  });
}

export function useUpdateTeamMutation(teamId: string) {
  const client = useQueryClient();
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: UpdateTeamInput) =>
      request<TeamSummaryDto>(`/api/v1/teams/${teamId}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['teams'] });
    },
  });
}

export function useDeleteTeamMutation() {
  const client = useQueryClient();
  const { requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (teamId: string) =>
      requestVoid(`/api/v1/teams/${teamId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['teams'] });
      void client.invalidateQueries({ queryKey: ['members'] });
    },
  });
}

export function useAddTeamMemberMutation(teamId: string) {
  const client = useQueryClient();
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (memberId: string) =>
      request<TeamMemberDto>(`/api/v1/teams/${teamId}/members`, {
        method: 'POST',
        body: JSON.stringify({ memberId }),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['teams'] });
      void client.invalidateQueries({ queryKey: ['members'] });
    },
  });
}

export function useRemoveTeamMemberMutation(teamId: string) {
  const client = useQueryClient();
  const { requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (memberId: string) =>
      requestVoid(`/api/v1/teams/${teamId}/members/${memberId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['teams'] });
      void client.invalidateQueries({ queryKey: ['members'] });
    },
  });
}
