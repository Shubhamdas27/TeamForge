import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type CreateRoleInput, type RoleWithCountDto, type UpdateRoleInput } from '@/shared';
import { useWorkspaceApi } from './use-workspace-api';

export function useRolesQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery({
    queryKey: ['roles', workspaceId],
    enabled: isReady,
    queryFn: () => request<RoleWithCountDto[]>('/api/v1/roles'),
  });
}

export function useCreateRoleMutation() {
  const client = useQueryClient();
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateRoleInput) =>
      request<RoleWithCountDto>('/api/v1/roles', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useUpdateRoleMutation() {
  const client = useQueryClient();
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ roleId, input }: { roleId: string; input: UpdateRoleInput }) =>
      request<RoleWithCountDto>(`/api/v1/roles/${roleId}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['roles'] });
      void client.invalidateQueries({ queryKey: ['members'] });
    },
  });
}

export function useDeleteRoleMutation() {
  const client = useQueryClient();
  const { requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (roleId: string) =>
      requestVoid(`/api/v1/roles/${roleId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}
