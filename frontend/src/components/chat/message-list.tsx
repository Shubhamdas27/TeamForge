import { useEffect, useLayoutEffect, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Loader2, MessageSquare } from 'lucide-react';
import type { MessageDto } from '../../shared';
import type { TypingMemberEntry } from '../../stores/chat-store';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import { MessageBubble } from './message-bubble';

export interface MessageListProps {
  channelId: string;
  messages: MessageDto[];
  isLoading: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onFetchNextPage: () => void;
  currentMemberId: string | null;
  canModerate: boolean;
  onlineMemberIds: readonly string[];
  typingMembers: TypingMemberEntry[];
  onReply: (message: MessageDto) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onEditMessage: (messageId: string, content: string) => Promise<void>;
  onDeleteMessage: (message: MessageDto) => void;
  onTogglePinMessage: (message: MessageDto) => void;
}

export function MessageList({
  channelId,
  messages,
  isLoading,
  hasNextPage,
  isFetchingNextPage,
  onFetchNextPage,
  currentMemberId,
  canModerate,
  onlineMemberIds,
  typingMembers,
  onReply,
  onToggleReaction,
  onEditMessage,
  onDeleteMessage,
  onTogglePinMessage,
}: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const prevChannelRef = useRef<string | null>(null);
  const prevLastMsgIdRef = useRef<string | null>(null);

  const virtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 88,
    overscan: 6,
    initialRect: { width: 800, height: 600 },
  });

  const totalSize = virtualizer.getTotalSize();

  useLayoutEffect(() => {
    if (trackRef.current) {
      trackRef.current.style.height = `${totalSize}px`;
    }
  }, [totalSize]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || messages.length === 0) {
      prevChannelRef.current = channelId;
      return;
    }

    const lastMessageId = messages.at(-1)?.id ?? null;
    const channelChanged = prevChannelRef.current !== channelId;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 180;
    const newBottomMessage = prevLastMsgIdRef.current !== lastMessageId;

    if (channelChanged || (newBottomMessage && isNearBottom)) {
      el.scrollTop = el.scrollHeight;
    }

    prevChannelRef.current = channelId;
    prevLastMsgIdRef.current = lastMessageId;
  }, [channelId, messages]);

  if (isLoading) {
    return (
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <Skeleton className="h-14 w-3/4" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-14 w-4/5" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {hasNextPage ? (
          <div className="mb-3 flex justify-center">
            <Button
              variant="secondary"
              size="sm"
              disabled={isFetchingNextPage}
              onClick={onFetchNextPage}
            >
              {isFetchingNextPage ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Loading history...</span>
                </>
              ) : (
                <span>Load older messages</span>
              )}
            </Button>
          </div>
        ) : null}

        {messages.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-10 w-10" />}
            title="No messages yet"
            description="Start the conversation by sending the first message in this channel."
          />
        ) : (
          <div ref={trackRef} className="relative w-full">
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const message = messages[virtualRow.index];
              if (!message) {
                return null;
              }
              return (
                <div
                  key={message.id}
                  data-index={virtualRow.index}
                  ref={(el) => {
                    if (el) {
                      el.style.transform = `translateY(${virtualRow.start}px)`;
                      virtualizer.measureElement(el);
                    }
                  }}
                  className="absolute left-0 top-0 w-full pb-1"
                >
                  <MessageBubble
                    message={message}
                    currentMemberId={currentMemberId}
                    canModerate={canModerate}
                    isAuthorOnline={onlineMemberIds.includes(message.authorId)}
                    onReply={onReply}
                    onToggleReaction={onToggleReaction}
                    onEdit={onEditMessage}
                    onDelete={onDeleteMessage}
                    onTogglePin={onTogglePinMessage}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {typingMembers.length > 0 ? (
        <div className="px-4 pb-1 text-xs text-text-muted">
          {typingMembers.map((entry) => entry.memberName).join(', ')}{' '}
          {typingMembers.length === 1 ? 'is typing...' : 'are typing...'}
        </div>
      ) : null}
    </div>
  );
}
