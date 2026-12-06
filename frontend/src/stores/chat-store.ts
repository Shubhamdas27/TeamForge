import { create } from 'zustand';

export interface TypingMemberEntry {
  memberId: string;
  memberName: string;
  expiresAt: number;
}

export interface ChatState {
  activeChannelId: string | null;
  activeThreadMessageId: string | null;
  pinnedDrawerOpen: boolean;
  searchModalOpen: boolean;
  unreadByChannel: Record<string, number>;
  typingByChannel: Record<string, Record<string, TypingMemberEntry>>;
  onlineMemberIdsByWorkspace: Record<string, string[]>;
  setActiveChannelId: (channelId: string | null) => void;
  setActiveThreadMessageId: (messageId: string | null) => void;
  setPinnedDrawerOpen: (open: boolean) => void;
  setSearchModalOpen: (open: boolean) => void;
  setUnreadCount: (channelId: string, count: number) => void;
  incrementUnreadCount: (channelId: string) => void;
  setChannelTypingMember: (
    channelId: string,
    memberId: string,
    memberName: string,
    ttlMs?: number,
  ) => void;
  removeChannelTypingMember: (channelId: string, memberId: string) => void;
  setWorkspaceOnlineMembers: (workspaceId: string, memberIds: string[]) => void;
  resetChatUiState: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeChannelId: null,
  activeThreadMessageId: null,
  pinnedDrawerOpen: false,
  searchModalOpen: false,
  unreadByChannel: {},
  typingByChannel: {},
  onlineMemberIdsByWorkspace: {},
  setActiveChannelId: (activeChannelId) => {
    set({
      activeChannelId,
      activeThreadMessageId: null,
      pinnedDrawerOpen: false,
    });
  },
  setActiveThreadMessageId: (activeThreadMessageId) => {
    set({
      activeThreadMessageId,
      ...(activeThreadMessageId ? { pinnedDrawerOpen: false } : {}),
    });
  },
  setPinnedDrawerOpen: (pinnedDrawerOpen) => {
    set({
      pinnedDrawerOpen,
      ...(pinnedDrawerOpen ? { activeThreadMessageId: null } : {}),
    });
  },
  setSearchModalOpen: (searchModalOpen) => {
    set({ searchModalOpen });
  },
  setUnreadCount: (channelId, count) => {
    set((state) => ({
      unreadByChannel: {
        ...state.unreadByChannel,
        [channelId]: Math.max(0, count),
      },
    }));
  },
  incrementUnreadCount: (channelId) => {
    set((state) => ({
      unreadByChannel: {
        ...state.unreadByChannel,
        [channelId]: (state.unreadByChannel[channelId] ?? 0) + 1,
      },
    }));
  },
  setChannelTypingMember: (channelId, memberId, memberName, ttlMs = 4000) => {
    set((state) => {
      const channelTyping = state.typingByChannel[channelId] ?? {};
      return {
        typingByChannel: {
          ...state.typingByChannel,
          [channelId]: {
            ...channelTyping,
            [memberId]: {
              memberId,
              memberName,
              expiresAt: Date.now() + ttlMs,
            },
          },
        },
      };
    });
  },
  removeChannelTypingMember: (channelId, memberId) => {
    set((state) => {
      const channelTyping = state.typingByChannel[channelId];
      if (!channelTyping?.[memberId]) {
        return state;
      }
      const { [memberId]: _removed, ...nextChannelTyping } = channelTyping;
      return {
        typingByChannel: {
          ...state.typingByChannel,
          [channelId]: nextChannelTyping,
        },
      };
    });
  },
  setWorkspaceOnlineMembers: (workspaceId, memberIds) => {
    set((state) => ({
      onlineMemberIdsByWorkspace: {
        ...state.onlineMemberIdsByWorkspace,
        [workspaceId]: memberIds,
      },
    }));
  },
  resetChatUiState: () => {
    set({
      activeChannelId: null,
      activeThreadMessageId: null,
      pinnedDrawerOpen: false,
      searchModalOpen: false,
      typingByChannel: {},
    });
  },
}));
