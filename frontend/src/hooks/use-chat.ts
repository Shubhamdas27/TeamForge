import { useEffect } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type AttachmentDto,
  type ChannelDto,
  type CreateChannelInput,
  type CreateDmInput,
  type CreateMessageInput,
  type CursorMessagesResultDto,
  type MessageDto,
  type PresignUploadResultDto,
  type ReactionUpdatePayload,
  type UpdateChannelInput,
} from '../shared';
import { useChatStore } from '../stores/chat-store';
import {
  chatQueryKeys,
  patchMessageInCaches,
  removeMessageFromCaches,
  updateReactionsInCaches,
  upsertMessageInCaches,
} from './use-chat-cache';
import { useWorkspaceApi } from './use-workspace-api';

export function useChannels(includeArchived = false) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const setUnreadCount = useChatStore((state) => state.setUnreadCount);

  const query = useQuery<ChannelDto[]>({
    queryKey: [...chatQueryKeys.channels(workspaceId), includeArchived],
    enabled: isReady,
    queryFn: () => {
      const qs = includeArchived ? '?includeArchived=true' : '';
      return request<ChannelDto[]>(`/api/v1/channels${qs}`);
    },
  });

  useEffect(() => {
    if (!query.data) {
      return;
    }
    for (const channel of query.data) {
      setUnreadCount(channel.id, channel.unreadCount);
    }
  }, [query.data, setUnreadCount]);

  return query;
}

export function useChannelDetail(channelId: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<ChannelDto>({
    queryKey: chatQueryKeys.channelDetail(workspaceId, channelId),
    enabled: isReady && Boolean(channelId),
    queryFn: () => request<ChannelDto>(`/api/v1/channels/${channelId ?? ''}`),
  });
}

export function useChannelMessagesInfinite(channelId: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useInfiniteQuery<CursorMessagesResultDto>({
    queryKey: chatQueryKeys.messages(workspaceId, channelId),
    enabled: isReady && Boolean(channelId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '40' });
      if (typeof pageParam === 'string' && pageParam.length > 0) {
        params.set('cursor', pageParam);
      }
      return request<CursorMessagesResultDto>(
        `/api/v1/channels/${channelId ?? ''}/messages?${params.toString()}`,
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.nextCursor ?? undefined) : undefined,
  });
}

export function useThreadMessages(channelId: string | null, threadParentId: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<CursorMessagesResultDto>({
    queryKey: chatQueryKeys.threadMessages(workspaceId, channelId, threadParentId),
    enabled: isReady && Boolean(channelId) && Boolean(threadParentId),
    queryFn: () => {
      const params = new URLSearchParams({
        limit: '100',
        threadParentId: threadParentId ?? '',
      });
      return request<CursorMessagesResultDto>(
        `/api/v1/channels/${channelId ?? ''}/messages?${params.toString()}`,
      );
    },
  });
}

export function usePinnedMessages(channelId: string | null, enabled: boolean) {
  const { workspaceId, isReady, request } = useWorkspaceApi();

  return useQuery<MessageDto[]>({
    queryKey: chatQueryKeys.pinnedMessages(workspaceId, channelId),
    enabled: isReady && Boolean(channelId) && enabled,
    queryFn: () => request<MessageDto[]>(`/api/v1/channels/${channelId ?? ''}/pins`),
  });
}

export function useSearchMessages(query: string, channelId?: string | null) {
  const { workspaceId, isReady, request } = useWorkspaceApi();
  const trimmed = query.trim();

  return useQuery<MessageDto[]>({
    queryKey: chatQueryKeys.searchMessages(workspaceId, trimmed, channelId),
    enabled: isReady && trimmed.length > 0,
    queryFn: () => {
      const params = new URLSearchParams({ q: trimmed, limit: '25' });
      if (channelId) {
        params.set('channelId', channelId);
      }
      return request<MessageDto[]>(`/api/v1/messages/search?${params.toString()}`);
    },
  });
}

export function useCreateChannel() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateChannelInput) =>
      request<ChannelDto>('/api/v1/channels', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: chatQueryKeys.channels(workspaceId) });
    },
  });
}

export function useCreateDirectMessage() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateDmInput) =>
      request<ChannelDto>('/api/v1/channels/dm', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: chatQueryKeys.channels(workspaceId) });
    },
  });
}

export function useUpdateChannel() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ channelId, data }: { channelId: string; data: UpdateChannelInput }) =>
      request<ChannelDto>(`/api/v1/channels/${channelId}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      }),
    onSuccess: async (_result, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chatQueryKeys.channels(workspaceId) }),
        queryClient.invalidateQueries({
          queryKey: chatQueryKeys.channelDetail(workspaceId, vars.channelId),
        }),
      ]);
    },
  });
}

export function useJoinChannel() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (channelId: string) =>
      request<ChannelDto>(`/api/v1/channels/${channelId}/join`, { method: 'POST' }),
    onSuccess: async (_result, channelId) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chatQueryKeys.channels(workspaceId) }),
        queryClient.invalidateQueries({
          queryKey: chatQueryKeys.channelDetail(workspaceId, channelId),
        }),
      ]);
    },
  });
}

export function useAddChannelMember() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ channelId, memberId }: { channelId: string; memberId: string }) =>
      request<ChannelDto>(`/api/v1/channels/${channelId}/members`, {
        method: 'POST',
        body: JSON.stringify({ memberId }),
      }),
    onSuccess: async (_result, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chatQueryKeys.channels(workspaceId) }),
        queryClient.invalidateQueries({
          queryKey: chatQueryKeys.channelDetail(workspaceId, vars.channelId),
        }),
      ]);
    },
  });
}

export function useMarkChannelRead() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();
  const setUnreadCount = useChatStore((state) => state.setUnreadCount);

  return useMutation({
    mutationFn: (channelId: string) =>
      request<{ channelId: string; lastReadAt: string }>(`/api/v1/channels/${channelId}/read`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: (_result, channelId) => {
      setUnreadCount(channelId, 0);
      queryClient.setQueryData<ChannelDto[]>(chatQueryKeys.channels(workspaceId), (prev) =>
        prev?.map((ch) => (ch.id === channelId ? { ...ch, unreadCount: 0 } : ch)),
      );
    },
  });
}

export function useCreateMessage(channelId: string | null) {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (input: CreateMessageInput) => {
      if (!channelId) {
        return Promise.reject(new Error('No active channel selected'));
      }
      return request<MessageDto>(`/api/v1/channels/${channelId}/messages`, {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },
    onSuccess: (message) => {
      upsertMessageInCaches(queryClient, workspaceId, message);
    },
  });
}

export function useUpdateMessage() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ messageId, content }: { messageId: string; content: string }) =>
      request<MessageDto>(`/api/v1/messages/${messageId}`, {
        method: 'PATCH',
        body: JSON.stringify({ content }),
      }),
    onSuccess: (message) => {
      patchMessageInCaches(queryClient, workspaceId, message);
    },
  });
}

export function useDeleteMessage() {
  const queryClient = useQueryClient();
  const { workspaceId, requestVoid } = useWorkspaceApi();

  return useMutation({
    mutationFn: (vars: { messageId: string; channelId: string; threadParentId: string | null }) =>
      requestVoid(`/api/v1/messages/${vars.messageId}`, { method: 'DELETE' }),
    onSuccess: (_result, vars) => {
      removeMessageFromCaches(queryClient, workspaceId, vars);
    },
  });
}

export function useTogglePinMessage() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: (messageId: string) =>
      request<MessageDto>(`/api/v1/messages/${messageId}/pin`, { method: 'POST' }),
    onSuccess: async (message) => {
      patchMessageInCaches(queryClient, workspaceId, message);
      await queryClient.invalidateQueries({
        queryKey: chatQueryKeys.pinnedMessages(workspaceId, message.channelId),
      });
    },
  });
}

export function useToggleReaction() {
  const queryClient = useQueryClient();
  const { workspaceId, request } = useWorkspaceApi();

  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: string; emoji: string }) =>
      request<ReactionUpdatePayload>(`/api/v1/messages/${messageId}/reactions`, {
        method: 'POST',
        body: JSON.stringify({ emoji }),
      }),
    onSuccess: (payload) => {
      updateReactionsInCaches(queryClient, workspaceId, payload);
    },
  });
}

export function useUploadAttachment() {
  const { request } = useWorkspaceApi();

  return useMutation({
    mutationFn: async ({
      channelId,
      file,
    }: {
      channelId: string;
      file: File;
    }): Promise<AttachmentDto> => {
      const mimeType = file.type || 'application/octet-stream';
      const presign = await request<PresignUploadResultDto>('/api/v1/uploads/presign', {
        method: 'POST',
        body: JSON.stringify({
          channelId,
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
        throw new Error(`Upload failed with status ${uploadResponse.status}`);
      }

      return {
        key: presign.key,
        name: file.name,
        size: file.size,
        mimeType,
        url: presign.publicUrl,
      };
    },
  });
}
