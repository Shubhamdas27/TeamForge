import { useAuth } from '@clerk/react';
import { type Permission } from '@/shared';
import { useCallback } from 'react';
import { apiFetch, apiFetchPaginated, apiFetchVoid, type ApiRequestOptions } from '@/lib';
import { useWorkspaceStore } from '@/stores';

export function useWorkspaceApi() {
  const { getToken, isSignedIn } = useAuth();
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);

  const request = useCallback(
    async <T>(path: string, options: Omit<ApiRequestOptions, 'token' | 'workspaceId'> = {}) => {
      const token = await getToken();
      return apiFetch<T>(path, {
        ...options,
        token,
        workspaceId: activeWorkspaceId,
      });
    },
    [getToken, activeWorkspaceId],
  );

  const requestVoid = useCallback(
    async (path: string, options: Omit<ApiRequestOptions, 'token' | 'workspaceId'> = {}) => {
      const token = await getToken();
      await apiFetchVoid(path, {
        ...options,
        token,
        workspaceId: activeWorkspaceId,
      });
    },
    [getToken, activeWorkspaceId],
  );

  const requestPaginated = useCallback(
    async (path: string, options: Omit<ApiRequestOptions, 'token' | 'workspaceId'> = {}) => {
      const token = await getToken();
      return apiFetchPaginated(path, {
        ...options,
        token,
        workspaceId: activeWorkspaceId,
      });
    },
    [getToken, activeWorkspaceId],
  );

  return {
    workspaceId: activeWorkspaceId,
    isReady: Boolean(isSignedIn && activeWorkspaceId),
    request,
    requestVoid,
    requestPaginated,
  };
}

export function hasPermission(
  permissions: readonly Permission[] | undefined,
  required: Permission,
): boolean {
  return Boolean(permissions?.includes(required));
}
