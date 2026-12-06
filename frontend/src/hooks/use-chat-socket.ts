import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/react';
import { useQueryClient } from '@tanstack/react-query';
import type { Socket } from 'socket.io-client';
import {
  SOCKET_EVENTS,
  type MessageDeletePayload,
  type MessageDto,
  type PresenceUpdatePayload,
  type ReactionUpdatePayload,
  type TypingEventPayload,
} from '../shared';
import { getSocketClient } from '../lib/socket-client';
import { useChatStore } from '../stores/chat-store';
import { useWorkspaceStore } from '../stores/workspace-store';
import {
  patchMessageInCaches,
  removeMessageFromCaches,
  updateReactionsInCaches,
  upsertMessageInCaches,
} from './use-chat-cache';
import { useCurrentMemberQuery } from './use-members';
import { notificationQueryKeys } from './use-notifications';

let activeChatSocket: Socket | null = null;

export function emitChatTyping(channelId: string, isTyping: boolean): void {
  if (!activeChatSocket?.connected) {
    return;
  }
  activeChatSocket.emit(isTyping ? SOCKET_EVENTS.TYPING_START : SOCKET_EVENTS.TYPING_STOP, {
    channelId,
  });
}

export function useChatSocket(): void {
  const { getToken, isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const { data: currentMember } = useCurrentMemberQuery();
  const currentMemberId = currentMember?.member.id ?? null;
  const activeChannelId = useChatStore((state) => state.activeChannelId);
  const setWorkspaceOnlineMembers = useChatStore((state) => state.setWorkspaceOnlineMembers);
  const setChannelTypingMember = useChatStore((state) => state.setChannelTypingMember);
  const removeChannelTypingMember = useChatStore((state) => state.removeChannelTypingMember);
  const incrementUnreadCount = useChatStore((state) => state.incrementUnreadCount);
  const joinedChannelRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSignedIn || !activeWorkspaceId) {
      return;
    }

    let isDisposed = false;
    let connectedSocket: Socket | null = null;

    const connect = async () => {
      const token = await getToken();
      if (!token || isDisposed) {
        return;
      }

      const socket = getSocketClient(token);
      socket.auth = { token };
      connectedSocket = socket;
      activeChatSocket = socket;

      const joinWorkspaceAndChannel = () => {
        socket.emit(SOCKET_EVENTS.WORKSPACE_JOIN, { workspaceId: activeWorkspaceId });
        const currentChannel = useChatStore.getState().activeChannelId;
        if (currentChannel) {
          socket.emit(SOCKET_EVENTS.CHANNEL_JOIN, { channelId: currentChannel });
          joinedChannelRef.current = currentChannel;
        }
      };

      const onMessageNew = (message: MessageDto) => {
        if (message.workspaceId !== activeWorkspaceId) {
          return;
        }
        upsertMessageInCaches(queryClient, activeWorkspaceId, message);
        const currentChannel = useChatStore.getState().activeChannelId;
        if (
          !message.threadParentId &&
          message.authorId !== currentMemberId &&
          message.channelId !== currentChannel
        ) {
          incrementUnreadCount(message.channelId);
        }
      };

      const onMessageUpdate = (message: MessageDto) => {
        if (message.workspaceId !== activeWorkspaceId) {
          return;
        }
        patchMessageInCaches(queryClient, activeWorkspaceId, message);
      };

      const onMessageDelete = (payload: MessageDeletePayload) => {
        removeMessageFromCaches(queryClient, activeWorkspaceId, payload);
      };

      const onReactionUpdate = (payload: ReactionUpdatePayload) => {
        updateReactionsInCaches(queryClient, activeWorkspaceId, payload);
      };

      const onTypingStart = (payload: TypingEventPayload) => {
        if (payload.memberId === currentMemberId) {
          return;
        }
        setChannelTypingMember(payload.channelId, payload.memberId, payload.memberName);
      };

      const onTypingStop = (payload: TypingEventPayload) => {
        removeChannelTypingMember(payload.channelId, payload.memberId);
      };

      const onPresenceUpdate = (payload: PresenceUpdatePayload) => {
        if (payload.workspaceId === activeWorkspaceId) {
          setWorkspaceOnlineMembers(payload.workspaceId, payload.onlineMemberIds);
        }
      };

      const onNotificationNew = () => {
        void queryClient.invalidateQueries({
          queryKey: notificationQueryKeys.all(activeWorkspaceId),
        });
      };

      socket.on('connect', joinWorkspaceAndChannel);
      socket.on(SOCKET_EVENTS.MESSAGE_NEW, onMessageNew);
      socket.on(SOCKET_EVENTS.MESSAGE_UPDATE, onMessageUpdate);
      socket.on(SOCKET_EVENTS.MESSAGE_DELETE, onMessageDelete);
      socket.on(SOCKET_EVENTS.REACTION_UPDATE, onReactionUpdate);
      socket.on(SOCKET_EVENTS.TYPING_START, onTypingStart);
      socket.on(SOCKET_EVENTS.TYPING_STOP, onTypingStop);
      socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, onPresenceUpdate);
      socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);

      if (socket.connected) {
        joinWorkspaceAndChannel();
      } else {
        socket.connect();
      }

      return () => {
        socket.off('connect', joinWorkspaceAndChannel);
        socket.off(SOCKET_EVENTS.MESSAGE_NEW, onMessageNew);
        socket.off(SOCKET_EVENTS.MESSAGE_UPDATE, onMessageUpdate);
        socket.off(SOCKET_EVENTS.MESSAGE_DELETE, onMessageDelete);
        socket.off(SOCKET_EVENTS.REACTION_UPDATE, onReactionUpdate);
        socket.off(SOCKET_EVENTS.TYPING_START, onTypingStart);
        socket.off(SOCKET_EVENTS.TYPING_STOP, onTypingStop);
        socket.off(SOCKET_EVENTS.PRESENCE_UPDATE, onPresenceUpdate);
        socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, onNotificationNew);
      };
    };

    let cleanupListeners: (() => void) | undefined;
    void connect().then((fn) => {
      if (fn && isDisposed) {
        fn();
      } else {
        cleanupListeners = fn;
      }
    });

    return () => {
      isDisposed = true;
      cleanupListeners?.();
      if (connectedSocket && activeChatSocket === connectedSocket) {
        activeChatSocket = null;
      }
    };
  }, [
    activeWorkspaceId,
    currentMemberId,
    getToken,
    incrementUnreadCount,
    isSignedIn,
    queryClient,
    removeChannelTypingMember,
    setChannelTypingMember,
    setWorkspaceOnlineMembers,
  ]);

  useEffect(() => {
    const socket = activeChatSocket;
    if (!socket?.connected) {
      return;
    }

    const previousChannel = joinedChannelRef.current;
    if (previousChannel && previousChannel !== activeChannelId) {
      socket.emit(SOCKET_EVENTS.CHANNEL_LEAVE, { channelId: previousChannel });
      joinedChannelRef.current = null;
    }

    if (activeChannelId) {
      socket.emit(SOCKET_EVENTS.CHANNEL_JOIN, { channelId: activeChannelId });
      joinedChannelRef.current = activeChannelId;
    }
  }, [activeChannelId]);
}
