import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type {
  ChannelDto,
  CursorMessagesResultDto,
  MessageDeletePayload,
  MessageDto,
  ReactionUpdatePayload,
} from '../shared';

export const chatQueryKeys = {
  channels: (workspaceId: string | null) => ['channels', workspaceId] as const,
  channelDetail: (workspaceId: string | null, channelId: string | null) =>
    ['channels', workspaceId, channelId] as const,
  messages: (workspaceId: string | null, channelId: string | null) =>
    ['messages', workspaceId, channelId] as const,
  threadMessages: (
    workspaceId: string | null,
    channelId: string | null,
    threadParentId: string | null,
  ) => ['messages', workspaceId, channelId, 'thread', threadParentId] as const,
  pinnedMessages: (workspaceId: string | null, channelId: string | null) =>
    ['messages', workspaceId, channelId, 'pins'] as const,
  searchMessages: (workspaceId: string | null, q: string, channelId?: string | null) =>
    ['messages', workspaceId, 'search', q, channelId ?? 'all'] as const,
};

function upsertOrderedMessage(items: MessageDto[], message: MessageDto): MessageDto[] {
  const index = items.findIndex((item) => item.id === message.id);
  if (index >= 0) {
    const next = [...items];
    next[index] = message;
    return next;
  }
  return [...items, message];
}

const countedReplyIds = new Set<string>();

function trackCountedReply(messageId: string): boolean {
  if (countedReplyIds.has(messageId)) {
    return false;
  }
  if (countedReplyIds.size > 500) {
    const first = countedReplyIds.values().next().value;
    if (first !== undefined) {
      countedReplyIds.delete(first);
    }
  }
  countedReplyIds.add(messageId);
  return true;
}

export function upsertMessageInCaches(
  queryClient: QueryClient,
  workspaceId: string | null,
  message: MessageDto,
): void {
  if (!workspaceId) {
    return;
  }

  if (message.threadParentId) {
    queryClient.setQueryData<CursorMessagesResultDto>(
      chatQueryKeys.threadMessages(workspaceId, message.channelId, message.threadParentId),
      (prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          items: upsertOrderedMessage(prev.items, message),
        };
      },
    );

    if (trackCountedReply(message.id)) {
      queryClient.setQueryData<InfiniteData<CursorMessagesResultDto>>(
        chatQueryKeys.messages(workspaceId, message.channelId),
        (prev) => {
          if (!prev) {
            return prev;
          }
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                item.id === message.threadParentId
                  ? { ...item, replyCount: item.replyCount + 1 }
                  : item,
              ),
            })),
          };
        },
      );
    }
  } else {
    queryClient.setQueryData<InfiniteData<CursorMessagesResultDto>>(
      chatQueryKeys.messages(workspaceId, message.channelId),
      (prev) => {
        if (!prev || prev.pages.length === 0) {
          return prev;
        }
        const alreadyExists = prev.pages.some((page) =>
          page.items.some((item) => item.id === message.id),
        );
        const [latestPage, ...olderPages] = prev.pages;
        if (!latestPage) {
          return prev;
        }
        if (alreadyExists) {
          return {
            ...prev,
            pages: prev.pages.map((page) => ({
              ...page,
              items: page.items.map((item) => (item.id === message.id ? message : item)),
            })),
          };
        }
        return {
          ...prev,
          pages: [{ ...latestPage, items: [...latestPage.items, message] }, ...olderPages],
        };
      },
    );
  }

  queryClient.setQueryData<ChannelDto[]>(chatQueryKeys.channels(workspaceId), (prev) => {
    if (!prev) {
      return prev;
    }
    return prev.map((ch) =>
      ch.id === message.channelId ? { ...ch, lastMessageAt: message.createdAt } : ch,
    );
  });
}

export function patchMessageInCaches(
  queryClient: QueryClient,
  workspaceId: string | null,
  message: MessageDto,
): void {
  if (!workspaceId) {
    return;
  }

  queryClient.setQueryData<InfiniteData<CursorMessagesResultDto>>(
    chatQueryKeys.messages(workspaceId, message.channelId),
    (prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items.map((item) => (item.id === message.id ? message : item)),
        })),
      };
    },
  );

  if (message.threadParentId) {
    queryClient.setQueryData<CursorMessagesResultDto>(
      chatQueryKeys.threadMessages(workspaceId, message.channelId, message.threadParentId),
      (prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          items: prev.items.map((item) => (item.id === message.id ? message : item)),
        };
      },
    );
  }

  queryClient.setQueryData<MessageDto[]>(
    chatQueryKeys.pinnedMessages(workspaceId, message.channelId),
    (prev) => {
      if (!prev) {
        return prev;
      }
      if (!message.isPinned) {
        return prev.filter((item) => item.id !== message.id);
      }
      return upsertOrderedMessage(prev, message);
    },
  );
}

export function removeMessageFromCaches(
  queryClient: QueryClient,
  workspaceId: string | null,
  payload: MessageDeletePayload,
): void {
  if (!workspaceId) {
    return;
  }

  queryClient.setQueryData<InfiniteData<CursorMessagesResultDto>>(
    chatQueryKeys.messages(workspaceId, payload.channelId),
    (prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items
            .filter((item) => item.id !== payload.messageId)
            .map((item) =>
              payload.threadParentId && item.id === payload.threadParentId
                ? { ...item, replyCount: Math.max(0, item.replyCount - 1) }
                : item,
            ),
        })),
      };
    },
  );

  if (payload.threadParentId) {
    queryClient.setQueryData<CursorMessagesResultDto>(
      chatQueryKeys.threadMessages(workspaceId, payload.channelId, payload.threadParentId),
      (prev) => {
        if (!prev) {
          return prev;
        }
        return {
          ...prev,
          items: prev.items.filter((item) => item.id !== payload.messageId),
        };
      },
    );
  }

  queryClient.setQueryData<MessageDto[]>(
    chatQueryKeys.pinnedMessages(workspaceId, payload.channelId),
    (prev) => prev?.filter((item) => item.id !== payload.messageId),
  );
}

export function updateReactionsInCaches(
  queryClient: QueryClient,
  workspaceId: string | null,
  payload: ReactionUpdatePayload,
): void {
  if (!workspaceId) {
    return;
  }

  queryClient.setQueryData<InfiniteData<CursorMessagesResultDto>>(
    chatQueryKeys.messages(workspaceId, payload.channelId),
    (prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        pages: prev.pages.map((page) => ({
          ...page,
          items: page.items.map((item) =>
            item.id === payload.messageId ? { ...item, reactions: payload.reactions } : item,
          ),
        })),
      };
    },
  );

  queryClient.setQueriesData<CursorMessagesResultDto>(
    { queryKey: ['messages', workspaceId, payload.channelId, 'thread'] },
    (prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === payload.messageId ? { ...item, reactions: payload.reactions } : item,
        ),
      };
    },
  );

  queryClient.setQueryData<MessageDto[]>(
    chatQueryKeys.pinnedMessages(workspaceId, payload.channelId),
    (prev) =>
      prev?.map((item) =>
        item.id === payload.messageId ? { ...item, reactions: payload.reactions } : item,
      ),
  );
}
