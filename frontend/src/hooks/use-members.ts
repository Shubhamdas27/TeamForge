import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type CurrentMemberContextDto,
  type InviteMemberInput,
  type InviteMemberResultDto,
  type MemberDetailDto,
  type WorkspaceInviteDto,
} from '@/shared';
import { useWorkspaceApi } from './use-workspace-api';

export function useCurrentMemberQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['members', 'me', workspaceId],
    enabled: isReady,
    queryFn: () => request<CurrentMemberContextDto>('/api/v1/members/me'),
  });
}

export function useMembersQuery(search = '', page = 1, limit = 50) {
  const { workspaceId, isReady, requestPaginated } = useWorkspaceApi();
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
    ...(search.trim() ? { search: search.trim() } : {}),
  });

  return useQuery({
    queryKey: ['members', 'list', workspaceId, search.trim(), page, limit],
    enabled: isReady,
    queryFn: async () => {
      const result = await requestPaginated(`/api/v1/members?${params.toString()}`);
      return {
        items: result.items as MemberDetailDto[],
        meta: result.meta,
      };
    },
  });
}

export function useMemberDetailQuery(memberId: string | undefined) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['members', 'detail', workspaceId, memberId],
    enabled: isReady && Boolean(memberId),
    queryFn: () => request<MemberDetailDto>(`/api/v1/members/${memberId ?? ''}`),
  });
}

export function useInvitesQuery(enabled = true) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['members', 'invites', workspaceId],
    enabled: isReady && enabled,
    queryFn: () => request<WorkspaceInviteDto[]>('/api/v1/members/invites'),
  });
}

export function useInviteMemberMutation() {
  const client = useQueryClient();
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: InviteMemberInput) =>
      request<InviteMemberResultDto>('/api/v1/members/invite', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['members'] });
      void client.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useRevokeInviteMutation() {
  const client = useQueryClient();
  const { requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (inviteId: string) =>
      requestVoid(`/api/v1/members/invites/${inviteId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['members', 'invites'] });
    },
  });
}

export function useUpdateMemberRoleMutation() {
  const client = useQueryClient();
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ memberId, roleId }: { memberId: string; roleId: string }) =>
      request<MemberDetailDto>(`/api/v1/members/${memberId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ roleId }),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['members'] });
      void client.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useRemoveMemberMutation() {
  const client = useQueryClient();
  const { requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (memberId: string) =>
      requestVoid(`/api/v1/members/${memberId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['members'] });
      void client.invalidateQueries({ queryKey: ['teams'] });
      void client.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}
