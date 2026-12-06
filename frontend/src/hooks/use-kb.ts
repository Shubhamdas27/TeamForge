import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type AnnouncementDto,
  type CreateKbTemplateInput,
  type CreatePageCommentInput,
  type CreatePageInput,
  type KbTemplateDto,
  type PageCommentDto,
  type PageDetailDto,
  type PageSearchResultDto,
  type PageStatus,
  type PageTreeNodeDto,
  type PageVersionDiffDto,
  type PresignUploadResultDto,
  type ToggleAnnouncementInput,
  type TransitionPageStatusInput,
  type UpdatePageInput,
} from '../shared';
import { useWorkspaceApi } from './use-workspace-api';

export const kbQueryKeys = {
  all: (workspaceId: string | null) => ['kb', workspaceId] as const,
  tree: (workspaceId: string | null, teamId?: string, status?: PageStatus) =>
    ['kb', workspaceId, 'tree', teamId ?? 'all', status ?? 'all'] as const,
  announcements: (workspaceId: string | null) => ['kb', workspaceId, 'announcements'] as const,
  search: (workspaceId: string | null, q: string, teamId?: string) =>
    ['kb', workspaceId, 'search', q, teamId ?? 'all'] as const,
  detail: (workspaceId: string | null, pageId: string | null) =>
    ['kb', workspaceId, 'detail', pageId] as const,
  diff: (
    workspaceId: string | null,
    pageId: string | null,
    versionId: string | null,
    compareToVersionId?: string | null,
  ) => ['kb', workspaceId, 'diff', pageId, versionId, compareToVersionId ?? 'prev'] as const,
  templates: (workspaceId: string | null) => ['kb', workspaceId, 'templates'] as const,
};

export function usePagesTreeQuery(filters: { teamId?: string; status?: PageStatus } = {}) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const params = new URLSearchParams();
  if (filters.teamId) {
    params.set('teamId', filters.teamId);
  }
  if (filters.status) {
    params.set('status', filters.status);
  }
  const suffix = params.toString() ? `?${params.toString()}` : '';

  return useQuery<PageTreeNodeDto[]>({
    queryKey: kbQueryKeys.tree(workspaceId, filters.teamId, filters.status),
    enabled: isReady,
    queryFn: () => request<PageTreeNodeDto[]>(`/api/v1/pages${suffix}`),
  });
}

export function useAnnouncementsQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<AnnouncementDto[]>({
    queryKey: kbQueryKeys.announcements(workspaceId),
    enabled: isReady,
    queryFn: () => request<AnnouncementDto[]>('/api/v1/pages/announcements'),
  });
}

export function useSearchPagesQuery(queryText: string, teamId?: string) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const trimmed = queryText.trim();
  const params = new URLSearchParams();
  if (trimmed) {
    params.set('q', trimmed);
  }
  if (teamId) {
    params.set('teamId', teamId);
  }

  return useQuery<PageSearchResultDto[]>({
    queryKey: kbQueryKeys.search(workspaceId, trimmed, teamId),
    enabled: isReady && trimmed.length > 0,
    queryFn: () => request<PageSearchResultDto[]>(`/api/v1/pages/search?${params.toString()}`),
  });
}

export function usePageDetailQuery(pageId: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<PageDetailDto>({
    queryKey: kbQueryKeys.detail(workspaceId, pageId),
    enabled: isReady && Boolean(pageId),
    queryFn: () => request<PageDetailDto>(`/api/v1/pages/${pageId ?? ''}`),
  });
}

export function usePageVersionDiffQuery(
  pageId: string | null,
  versionId: string | null,
  compareToVersionId?: string | null,
) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const qs = compareToVersionId ? `?compareToVersionId=${compareToVersionId}` : '';

  return useQuery<PageVersionDiffDto>({
    queryKey: kbQueryKeys.diff(workspaceId, pageId, versionId, compareToVersionId),
    enabled: isReady && Boolean(pageId) && Boolean(versionId),
    queryFn: () =>
      request<PageVersionDiffDto>(
        `/api/v1/pages/${pageId ?? ''}/versions/${versionId ?? ''}/diff${qs}`,
      ),
  });
}

export function useKbTemplatesQuery() {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<KbTemplateDto[]>({
    queryKey: kbQueryKeys.templates(workspaceId),
    enabled: isReady,
    queryFn: () => request<KbTemplateDto[]>('/api/v1/pages/templates'),
  });
}

export function useCreatePageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: CreatePageInput) =>
      request<PageDetailDto>('/api/v1/pages', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useUpdatePageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePageInput }) =>
      request<PageDetailDto>(`/api/v1/pages/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useTransitionPageStatusMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: TransitionPageStatusInput }) =>
      request<PageDetailDto>(`/api/v1/pages/${id}/publish`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useToggleAnnouncementMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ToggleAnnouncementInput }) =>
      request<PageDetailDto>(`/api/v1/pages/${id}/announcement`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeletePageMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) => requestVoid(`/api/v1/pages/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useRestorePageVersionMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ pageId, versionId }: { pageId: string; versionId: string }) =>
      request<PageDetailDto>(`/api/v1/pages/${pageId}/versions/${versionId}/restore`, {
        method: 'POST',
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreatePageCommentMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ pageId, data }: { pageId: string; data: CreatePageCommentInput }) =>
      request<PageCommentDto>(`/api/v1/pages/${pageId}/comments`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useDeletePageCommentMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ pageId, commentId }: { pageId: string; commentId: string }) =>
      requestVoid(`/api/v1/pages/${pageId}/comments/${commentId}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.all(workspaceId) });
    },
  });
}

export function useCreateKbTemplateMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (data: CreateKbTemplateInput) =>
      request<KbTemplateDto>('/api/v1/pages/templates', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.templates(workspaceId) });
    },
  });
}

export function useDeleteKbTemplateMutation() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (id: string) => requestVoid(`/api/v1/pages/templates/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: kbQueryKeys.templates(workspaceId) });
    },
  });
}

export function useUploadKbImageMutation() {
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: async ({ pageId, file }: { pageId?: string; file: File }): Promise<string> => {
      const mimeType = file.type || 'image/png';
      const presign = await request<PresignUploadResultDto>('/api/v1/pages/uploads/presign', {
        method: 'POST',
        body: JSON.stringify({
          ...(pageId ? { pageId } : {}),
          fileName: file.name,
          mimeType,
          size: file.size,
        }),
      });

      const uploadResponse = await fetch(presign.uploadUrl, {
        method: presign.method,
        headers: presign.headers,
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error(`Image upload failed (${uploadResponse.status})`);
      }

      return presign.publicUrl;
    },
  });
}
