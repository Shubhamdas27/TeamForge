import { MessageSquare, X } from 'lucide-react';
import type { AttachmentDto, MessageDto } from '../../shared';
import { Skeleton } from '@/components/ui';
import { MessageBubble } from './message-bubble';
import { MessageInput, type MentionOption } from './message-input';

export interface ThreadPanelProps {
  parentMessage: MessageDto;
  replies: MessageDto[];
  isLoading: boolean;
  currentMemberId: string | null;
  canWrite: boolean;
  canModerate: boolean;
  isArchived: boolean;
  isSending: boolean;
  isUploading: boolean;
  onlineMemberIds: readonly string[];
  mentionOptions: MentionOption[];
  onClose: () => void;
  onUploadFile: (file: File) => Promise<AttachmentDto>;
  onSendReply: (payload: {
    content: string;
    attachments: AttachmentDto[];
    mentions: string[];
  }) => Promise<void>;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onEditMessage: (messageId: string, content: string) => Promise<void>;
  onDeleteMessage: (message: MessageDto) => void;
  onTogglePinMessage: (message: MessageDto) => void;
}

export function ThreadPanel({
  parentMessage,
  replies,
  isLoading,
  currentMemberId,
  canWrite,
  canModerate,
  isArchived,
  isSending,
  isUploading,
  onlineMemberIds,
  mentionOptions,
  onClose,
  onUploadFile,
  onSendReply,
  onToggleReaction,
  onEditMessage,
  onDeleteMessage,
  onTogglePinMessage,
}: ThreadPanelProps) {
  return (
    <aside
      aria-label="Thread panel"
      className="flex h-full w-full flex-col border-l border-border bg-bg-secondary md:w-96"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Thread</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close thread"
          className="rounded p-1 text-text-muted transition-colors hover:bg-bg-tertiary hover:text-text-primary"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        <div className="border-b border-border pb-3">
          <MessageBubble
            message={parentMessage}
            currentMemberId={currentMemberId}
            canModerate={canModerate}
            isAuthorOnline={onlineMemberIds.includes(parentMessage.authorId)}
            hideThreadButton
            onToggleReaction={onToggleReaction}
            onEdit={onEditMessage}
            onDelete={onDeleteMessage}
            onTogglePin={onTogglePinMessage}
          />
        </div>

        <div className="px-2 text-xs font-medium text-text-muted">
          {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
        </div>

        {isLoading ? (
          <div className="space-y-2 px-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-5/6" />
          </div>
        ) : (
          <div className="space-y-2">
            {replies.map((reply) => (
              <MessageBubble
                key={reply.id}
                message={reply}
                currentMemberId={currentMemberId}
                canModerate={canModerate}
                isAuthorOnline={onlineMemberIds.includes(reply.authorId)}
                hideThreadButton
                onToggleReaction={onToggleReaction}
                onEdit={onEditMessage}
                onDelete={onDeleteMessage}
                onTogglePin={onTogglePinMessage}
              />
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border p-3">
        <MessageInput
          placeholder={isArchived ? 'Channel is archived' : 'Reply in thread...'}
          disabled={!canWrite || isArchived}
          isSending={isSending}
          isUploading={isUploading}
          mentionOptions={mentionOptions}
          onUploadFile={onUploadFile}
          onSend={onSendReply}
        />
      </div>
    </aside>
  );
}
