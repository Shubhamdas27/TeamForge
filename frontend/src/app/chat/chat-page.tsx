import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Hash, Lock, Menu, MessageSquare, Pin, Search, UserPlus, Users } from 'lucide-react';
import { CHANNEL_TYPES, PERMISSIONS, type MessageDto } from '../../shared';
import {
  ChannelListSidebar,
  CreateChannelModal,
  CreateDmModal,
  MessageInput,
  MessageList,
  PinnedMessagesPanel,
  ThreadPanel,
  resolveChannelDisplay,
  type MentionOption,
} from '../../components/chat';
import { Avatar, Badge, Button, EmptyState, Modal, Skeleton } from '@/components/ui';
import {
  useAddChannelMember,
  useChannelDetail,
  useChannelMessagesInfinite,
  useChannels,
  useCreateMessage,
  useDeleteMessage,
  useMarkChannelRead,
  usePinnedMessages,
  useThreadMessages,
  useTogglePinMessage,
  useToggleReaction,
  useUpdateMessage,
  useUploadAttachment,
} from '../../hooks/use-chat';
import { emitChatTyping } from '../../hooks/use-chat-socket';
import { useCurrentMemberQuery, useMembersQuery } from '../../hooks/use-members';
import { hasPermission } from '../../hooks/use-workspace-api';
import { useChatStore } from '../../stores/chat-store';
import { useWorkspaceStore } from '../../stores/workspace-store';
import { formatUserName } from '../../utils/format';

export function ChatPage() {
  const { channelId: routeChannelId } = useParams<{ channelId?: string }>();
  const navigate = useNavigate();

  const [mobileChannelsOpen, setMobileChannelsOpen] = useState(false);
  const [createChannelOpen, setCreateChannelOpen] = useState(false);
  const [createDmOpen, setCreateDmOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);

  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const { data: currentMember } = useCurrentMemberQuery();
  const currentMemberId = currentMember?.member.id ?? null;

  const activeChannelId = useChatStore((state) => state.activeChannelId);
  const activeThreadMessageId = useChatStore((state) => state.activeThreadMessageId);
  const pinnedDrawerOpen = useChatStore((state) => state.pinnedDrawerOpen);
  const unreadByChannel = useChatStore((state) => state.unreadByChannel);
  const typingByChannel = useChatStore((state) => state.typingByChannel);
  const onlineByWorkspace = useChatStore((state) => state.onlineMemberIdsByWorkspace);
  const setActiveChannelId = useChatStore((state) => state.setActiveChannelId);
  const setActiveThreadMessageId = useChatStore((state) => state.setActiveThreadMessageId);
  const setPinnedDrawerOpen = useChatStore((state) => state.setPinnedDrawerOpen);
  const setSearchModalOpen = useChatStore((state) => state.setSearchModalOpen);

  const onlineMemberIds = activeWorkspaceId ? (onlineByWorkspace[activeWorkspaceId] ?? []) : [];
  const canWrite = hasPermission(currentMember?.permissions, PERMISSIONS.CHAT_WRITE);
  const canModerate = hasPermission(currentMember?.permissions, PERMISSIONS.CHAT_MODERATE);

  const { data: channels = [], isLoading: isChannelsLoading } = useChannels();
  const { data: membersData } = useMembersQuery('', 1, 100);
  const workspaceMembers = useMemo(() => membersData?.items ?? [], [membersData?.items]);

  // Synchronize URL parameter with activeChannelId or pick #general as default
  useEffect(() => {
    if (routeChannelId) {
      if (routeChannelId !== activeChannelId) {
        setActiveChannelId(routeChannelId);
      }
      return;
    }

    if (channels.length === 0) {
      return;
    }

    const fallback = channels.find((ch) => ch.slug === 'general') ?? channels[0];
    if (fallback) {
      setActiveChannelId(fallback.id);
      void navigate(`/chat/${fallback.id}`, { replace: true });
    }
  }, [activeChannelId, channels, navigate, routeChannelId, setActiveChannelId]);

  const effectiveChannelId = routeChannelId ?? activeChannelId;
  const { data: channelDetail } = useChannelDetail(effectiveChannelId);
  const activeChannel =
    channelDetail ?? channels.find((ch) => ch.id === effectiveChannelId) ?? null;

  const {
    data: messagePages,
    isLoading: isMessagesLoading,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useChannelMessagesInfinite(effectiveChannelId);

  const { data: threadData, isLoading: isThreadLoading } = useThreadMessages(
    effectiveChannelId,
    activeThreadMessageId,
  );
  const { data: pinnedMessages = [], isLoading: isPinsLoading } = usePinnedMessages(
    effectiveChannelId,
    pinnedDrawerOpen,
  );

  const createMessage = useCreateMessage(effectiveChannelId);
  const updateMessage = useUpdateMessage();
  const deleteMessage = useDeleteMessage();
  const togglePinMessage = useTogglePinMessage();
  const toggleReaction = useToggleReaction();
  const uploadAttachment = useUploadAttachment();
  const addChannelMember = useAddChannelMember();
  const { mutate: markRead } = useMarkChannelRead();

  const messages = useMemo<MessageDto[]>(() => {
    if (!messagePages) {
      return [];
    }
    return [...messagePages.pages].reverse().flatMap((page) => page.items);
  }, [messagePages]);

  const lastMessageId = messages.at(-1)?.id ?? null;

  useEffect(() => {
    if (!effectiveChannelId) {
      return;
    }
    markRead(effectiveChannelId);
  }, [effectiveChannelId, lastMessageId, markRead]);

  const mentionOptions = useMemo<MentionOption[]>(
    () =>
      workspaceMembers.map((member) => ({
        memberId: member.id,
        name: formatUserName(member.user),
        email: member.user.email,
      })),
    [workspaceMembers],
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const rawTypingEntries = effectiveChannelId
    ? Object.values(typingByChannel[effectiveChannelId] ?? {})
    : [];

  useEffect(() => {
    if (rawTypingEntries.length === 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [rawTypingEntries.length]);

  const activeTypingMembers = rawTypingEntries.filter(
    (entry) => entry.memberId !== currentMemberId && entry.expiresAt > nowMs,
  );

  const threadParentMessage = messages.find((msg) => msg.id === activeThreadMessageId) ?? null;

  const channelDisplay = activeChannel
    ? resolveChannelDisplay(activeChannel, currentMemberId, onlineMemberIds)
    : null;

  const existingParticipantIds = new Set(
    activeChannel?.participants.map((participant) => participant.memberId) ?? [],
  );
  const addableMembers = workspaceMembers.filter((m) => !existingParticipantIds.has(m.id));

  if (isChannelsLoading && channels.length === 0) {
    return (
      <div className="space-y-3 p-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-1 overflow-hidden bg-bg-primary">
      {/* Main chat area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {activeChannel && channelDisplay ? (
          <>
            <div className="flex items-center justify-between gap-3 border-b border-border bg-bg-secondary px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileChannelsOpen(true);
                  }}
                  aria-label="Browse channels"
                  className="rounded p-1 text-text-secondary hover:bg-bg-tertiary hover:text-text-primary md:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>

                {channelDisplay.isDm ? (
                  <Avatar
                    name={channelDisplay.label}
                    src={channelDisplay.avatarSrc}
                    size="sm"
                    online={channelDisplay.isOnline}
                  />
                ) : activeChannel.type === CHANNEL_TYPES.PRIVATE ? (
                  <Lock className="h-4 w-4 shrink-0 text-warning" />
                ) : (
                  <Hash className="h-4 w-4 shrink-0 text-text-muted" />
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h1 className="truncate text-sm font-semibold text-text-primary">
                      {channelDisplay.label}
                    </h1>
                    {activeChannel.isArchived ? <Badge variant="warning">Archived</Badge> : null}
                  </div>
                  {activeChannel.topic ? (
                    <p className="truncate text-xs text-text-muted">{activeChannel.topic}</p>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="hidden items-center gap-1 rounded-md border border-border bg-bg-tertiary px-2 py-1 text-xs text-text-secondary sm:inline-flex">
                  <Users className="h-3.5 w-3.5" />
                  <span>{activeChannel.memberCount}</span>
                </span>

                {activeChannel.type === CHANNEL_TYPES.PRIVATE && canWrite ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    title="Add member to channel"
                    aria-label="Add channel member"
                    onClick={() => {
                      setAddMemberOpen(true);
                    }}
                  >
                    <UserPlus className="h-4 w-4" />
                  </Button>
                ) : null}

                <Button
                  variant={pinnedDrawerOpen ? 'secondary' : 'ghost'}
                  size="sm"
                  title="Pinned messages"
                  aria-label="Pinned messages"
                  onClick={() => {
                    setPinnedDrawerOpen(!pinnedDrawerOpen);
                  }}
                >
                  <Pin className="h-4 w-4" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  title="Search messages"
                  aria-label="Search channel messages"
                  onClick={() => {
                    setSearchModalOpen(true);
                  }}
                >
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <MessageList
              channelId={activeChannel.id}
              messages={messages}
              isLoading={isMessagesLoading}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              onFetchNextPage={() => {
                void fetchNextPage();
              }}
              currentMemberId={currentMemberId}
              canModerate={canModerate}
              onlineMemberIds={onlineMemberIds}
              typingMembers={activeTypingMembers}
              onReply={(msg) => {
                setActiveThreadMessageId(msg.id);
              }}
              onToggleReaction={(messageId, emoji) => {
                toggleReaction.mutate({ messageId, emoji });
              }}
              onEditMessage={async (messageId, content) => {
                await updateMessage.mutateAsync({ messageId, content });
              }}
              onDeleteMessage={(msg) => {
                deleteMessage.mutate({
                  messageId: msg.id,
                  channelId: msg.channelId,
                  threadParentId: msg.threadParentId,
                });
              }}
              onTogglePinMessage={(msg) => {
                togglePinMessage.mutate(msg.id);
              }}
            />

            <div className="border-t border-border bg-bg-primary px-4 py-3">
              <MessageInput
                placeholder={
                  activeChannel.isArchived
                    ? 'This channel is archived'
                    : canWrite
                      ? `Message ${channelDisplay.isDm ? channelDisplay.label : `#${channelDisplay.label}`}`
                      : 'You have read-only access in this channel'
                }
                disabled={!canWrite || activeChannel.isArchived}
                isSending={createMessage.isPending}
                isUploading={uploadAttachment.isPending}
                mentionOptions={mentionOptions}
                onUploadFile={async (file) =>
                  uploadAttachment.mutateAsync({ channelId: activeChannel.id, file })
                }
                onTypingChange={(isTyping) => {
                  emitChatTyping(activeChannel.id, isTyping);
                }}
                onSend={async (payload) => {
                  await createMessage.mutateAsync(payload);
                }}
              />
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState
              icon={<MessageSquare className="h-10 w-10" />}
              title="Select a channel"
              description="Choose a channel from the sidebar or create a new conversation."
              action={
                canWrite ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setCreateChannelOpen(true);
                    }}
                  >
                    Create Channel
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}
      </div>

      {/* Right drawer: Thread or Pinned Messages */}
      {threadParentMessage && activeChannel ? (
        <ThreadPanel
          parentMessage={threadParentMessage}
          replies={threadData?.items ?? []}
          isLoading={isThreadLoading}
          currentMemberId={currentMemberId}
          canWrite={canWrite}
          canModerate={canModerate}
          isArchived={activeChannel.isArchived}
          isSending={createMessage.isPending}
          isUploading={uploadAttachment.isPending}
          onlineMemberIds={onlineMemberIds}
          mentionOptions={mentionOptions}
          onClose={() => {
            setActiveThreadMessageId(null);
          }}
          onUploadFile={async (file) =>
            uploadAttachment.mutateAsync({ channelId: activeChannel.id, file })
          }
          onSendReply={async (payload) => {
            await createMessage.mutateAsync({
              ...payload,
              threadParentId: threadParentMessage.id,
            });
          }}
          onToggleReaction={(messageId, emoji) => {
            toggleReaction.mutate({ messageId, emoji });
          }}
          onEditMessage={async (messageId, content) => {
            await updateMessage.mutateAsync({ messageId, content });
          }}
          onDeleteMessage={(msg) => {
            deleteMessage.mutate({
              messageId: msg.id,
              channelId: msg.channelId,
              threadParentId: msg.threadParentId,
            });
          }}
          onTogglePinMessage={(msg) => {
            togglePinMessage.mutate(msg.id);
          }}
        />
      ) : pinnedDrawerOpen && activeChannel ? (
        <PinnedMessagesPanel
          messages={pinnedMessages}
          isLoading={isPinsLoading}
          canModerate={canModerate}
          onClose={() => {
            setPinnedDrawerOpen(false);
          }}
          onUnpin={(msg) => {
            togglePinMessage.mutate(msg.id);
          }}
        />
      ) : null}

      {/* Mobile channel switcher modal */}
      <Modal
        open={mobileChannelsOpen}
        onClose={() => {
          setMobileChannelsOpen(false);
        }}
        title="Channels & Direct Messages"
        size="sm"
      >
        <ChannelListSidebar
          channels={channels}
          activeChannelId={effectiveChannelId}
          unreadByChannel={unreadByChannel}
          onlineMemberIds={onlineMemberIds}
          currentMemberId={currentMemberId}
          canWrite={canWrite}
          onSelectChannel={(ch) => {
            setActiveChannelId(ch.id);
            setMobileChannelsOpen(false);
            void navigate(`/chat/${ch.id}`);
          }}
          onOpenCreateChannel={() => {
            setMobileChannelsOpen(false);
            setCreateChannelOpen(true);
          }}
          onOpenCreateDm={() => {
            setMobileChannelsOpen(false);
            setCreateDmOpen(true);
          }}
        />
      </Modal>

      {/* Private channel add-member modal */}
      {activeChannel ? (
        <Modal
          open={addMemberOpen}
          onClose={() => {
            setAddMemberOpen(false);
          }}
          title={`Add member to #${activeChannel.name}`}
          size="sm"
        >
          <div className="max-h-64 space-y-1 overflow-y-auto">
            {addableMembers.length === 0 ? (
              <p className="py-4 text-center text-xs text-text-muted">
                All workspace members are already in this channel.
              </p>
            ) : (
              addableMembers.map((member) => {
                const name = formatUserName(member.user);
                return (
                  <button
                    key={member.id}
                    type="button"
                    disabled={addChannelMember.isPending}
                    onClick={() => {
                      void addChannelMember
                        .mutateAsync({ channelId: activeChannel.id, memberId: member.id })
                        .then(() => {
                          setAddMemberOpen(false);
                        });
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-text-primary hover:bg-bg-tertiary"
                  >
                    <Avatar
                      name={name}
                      src={member.user.avatarUrl}
                      size="xs"
                      online={onlineMemberIds.includes(member.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{name}</div>
                      <div className="truncate text-[11px] text-text-muted">
                        {member.user.email}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Modal>
      ) : null}

      <CreateChannelModal
        open={createChannelOpen}
        onClose={() => {
          setCreateChannelOpen(false);
        }}
        onCreated={(ch) => {
          setActiveChannelId(ch.id);
          void navigate(`/chat/${ch.id}`);
        }}
      />

      <CreateDmModal
        open={createDmOpen}
        onClose={() => {
          setCreateDmOpen(false);
        }}
        onCreated={(dm) => {
          setActiveChannelId(dm.id);
          void navigate(`/chat/${dm.id}`);
        }}
      />
    </div>
  );
}
