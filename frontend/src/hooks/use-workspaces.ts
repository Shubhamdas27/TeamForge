import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type CreateWorkspaceInput, type HealthCheckData, type WorkspaceDto } from '@/shared';
import { apiFetch } from '@/lib';
import { useWorkspaceStore } from '@/stores';

export function useHealthQuery() {
  return useQuery({
    queryKey: ['health'],
    queryFn: () => apiFetch<HealthCheckData>('/api/v1/health'),
    retry: false,
  });
}

export function useWorkspacesQuery(getToken: () => Promise<string | null>, enabled = true) {
  const setWorkspaces = useWorkspaceStore((state) => state.setWorkspaces);

  return useQuery({
    queryKey: ['workspaces'],
    enabled,
    queryFn: async () => {
      const token = await getToken();
      const workspaces = await apiFetch<WorkspaceDto[]>('/api/v1/workspaces', { token });
      setWorkspaces(workspaces);
      return workspaces;
    },
  });
}

export function useCreateWorkspaceMutation(getToken: () => Promise<string | null>) {
  const client = useQueryClient();
  const setActiveWorkspaceId = useWorkspaceStore((state) => state.setActiveWorkspaceId);

  return useMutation({
    mutationFn: async (input: CreateWorkspaceInput) => {
      const token = await getToken();
      return apiFetch<WorkspaceDto>('/api/v1/workspaces', {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    },
    onSuccess: (created) => {
      setActiveWorkspaceId(created.id);
      void client.invalidateQueries({ queryKey: ['workspaces'] });
    },
  });
}
