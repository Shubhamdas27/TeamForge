import { useState } from 'react';
import { FileText, MessageSquare, Pencil, Pin, SmilePlus, Trash2 } from 'lucide-react';
import type { MessageDto } from '../../shared';
import { cn } from '../../utils/cn';
import { Avatar, Badge, Button } from '@/components/ui';
import { formatAttachmentSize, formatMessageTimestamp, QUICK_EMOJIS } from './chat-utils';
import { FormattedMessage } from './formatted-message';

export interface MessageBubbleProps {
  message: MessageDto;
  currentMemberId: string | null;
  canModerate: boolean;
  isAuthorOnline?: boolean;
  hideThreadButton?: boolean;
  onReply?: (message: MessageDto) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onEdit?: (messageId: string, content: string) => Promise<void>;
  onDelete?: (message: MessageDto) => void;
  onTogglePin?: (message: MessageDto) => void;
}

export function MessageBubble({
  message,
  currentMemberId,
  canModerate,
  isAuthorOnline = false,
  hideThreadButton = false,
  onReply,
  onToggleReaction,
  onEdit,
  onDelete,
  onTogglePin,
}: MessageBubbleProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftContent, setDraftContent] = useState(message.content);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const isAuthor = currentMemberId !== null && message.authorId === currentMemberId;
  const canDelete = isAuthor || canModerate;

  const handleSaveEdit = async () => {
    const trimmed = draftContent.trim();
    if (!trimmed || !onEdit) {
      return;
    }
    setIsSaving(true);
    try {
      await onEdit(message.id, trimmed);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <article
      className={cn(
        'group relative flex gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-bg-secondary',
        message.isPinned && 'border-l-2 border-warning bg-warning/5',
      )}
    >
      <Avatar
        name={message.author.name}
        src={message.author.avatarUrl}
        size="md"
        online={isAuthorOnline}
      />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-sm font-semibold text-text-primary">{message.author.name}</span>
          <time dateTime={message.createdAt} className="text-[11px] text-text-muted">
            {formatMessageTimestamp(message.createdAt)}
          </time>
          {message.editedAt ? <span className="text-[11px] text-text-muted">(edited)</span> : null}
          {message.isPinned ? (
            <Badge variant="warning" className="gap-1 py-0 text-[10px]">
              <Pin className="h-2.5 w-2.5" />
              Pinned
            </Badge>
          ) : null}
        </div>

        {isEditing ? (
          <div className="mt-1.5 space-y-2">
            <textarea
              value={draftContent}
              onChange={(event) => {
                setDraftContent(event.target.value);
              }}
              rows={2}
              aria-label="Edit message content"
              className="w-full rounded-md border border-border bg-bg-tertiary px-2.5 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                disabled={isSaving || draftContent.trim().length === 0}
                onClick={() => {
                  void handleSaveEdit();
                }}
              >
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraftContent(message.content);
                  setIsEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-0.5">
            <FormattedMessage content={message.content} />
          </div>
        )}

        {message.attachments.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {message.attachments.map((attachment) => {
              const isImage = attachment.mimeType.startsWith('image/');
              return isImage ? (
                <a
                  key={attachment.key}
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-md border border-border bg-bg-tertiary"
                >
                  <img
                    src={attachment.url}
                    alt={attachment.name}
                    className="max-h-48 max-w-xs object-cover"
                    loading="lazy"
                  />
                  <div className="flex items-center justify-between gap-2 px-2 py-1 text-[11px] text-text-secondary">
                    <span className="truncate">{attachment.name}</span>
                    <span>{formatAttachmentSize(attachment.size)}</span>
                  </div>
                </a>
              ) : (
                <a
                  key={attachment.key}
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 rounded-md border border-border bg-bg-tertiary px-2.5 py-1.5 text-xs text-text-primary transition-colors hover:border-accent"
                >
                  <FileText className="h-4 w-4 text-accent" />
                  <span className="max-w-[200px] truncate font-medium">{attachment.name}</span>
                  <span className="text-text-muted">{formatAttachmentSize(attachment.size)}</span>
                </a>
              );
            })}
          </div>
        ) : null}

        {message.reactions.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {message.reactions.map((reaction) => {
              const reactedByMe =
                currentMemberId !== null && reaction.memberIds.includes(currentMemberId);
              return (
                <button
                  key={reaction.emoji}
                  type="button"
                  onClick={() => {
                    onToggleReaction(message.id, reaction.emoji);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors',
                    reactedByMe
                      ? 'border-accent bg-accent-muted text-text-primary'
                      : 'border-border bg-bg-tertiary text-text-secondary hover:border-border-strong',
                  )}
                >
                  <span>{reaction.emoji}</span>
                  <span className="text-[11px] font-medium">{reaction.count}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {!hideThreadButton && message.replyCount > 0 && onReply ? (
          <button
            type="button"
            onClick={() => {
              onReply(message);
            }}
            className="mt-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium text-accent transition-colors hover:bg-accent-muted"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>
              {message.replyCount} {message.replyCount === 1 ? 'reply' : 'replies'}
            </span>
          </button>
        ) : null}
      </div>

      {/* Hover action bar */}
      <div className="absolute -top-3 right-3 hidden items-center gap-0.5 rounded-md border border-border bg-bg-elevated p-0.5 shadow-sm group-hover:flex group-focus-within:flex">
        <div className="relative">
          <button
            type="button"
            aria-label="Add reaction"
            title="Add reaction"
            onClick={() => {
              setShowEmojiPicker((prev) => !prev);
            }}
            className="rounded p-1 text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
          >
            <SmilePlus className="h-3.5 w-3.5" />
          </button>
          {showEmojiPicker ? (
            <div className="absolute right-0 top-7 z-20 flex gap-1 rounded-md border border-border bg-bg-elevated p-1 shadow-md">
              {QUICK_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    onToggleReaction(message.id, emoji);
                    setShowEmojiPicker(false);
                  }}
                  className="rounded px-1.5 py-1 text-sm hover:bg-bg-tertiary"
                >
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {!hideThreadButton && onReply ? (
          <button
            type="button"
            aria-label="Reply in thread"
            title="Reply in thread"
            onClick={() => {
              onReply(message);
            }}
            className="rounded p-1 text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </button>
        ) : null}

        {canModerate && onTogglePin ? (
          <button
            type="button"
            aria-label={message.isPinned ? 'Unpin message' : 'Pin message'}
            title={message.isPinned ? 'Unpin message' : 'Pin message'}
            onClick={() => {
              onTogglePin(message);
            }}
            className="rounded p-1 text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-warning"
          >
            <Pin className="h-3.5 w-3.5" />
          </button>
        ) : null}

        {isAuthor && onEdit ? (
          <button
            type="button"
            aria-label="Edit message"
            title="Edit message"
            onClick={() => {
              setDraftContent(message.content);
              setIsEditing(true);
            }}
            className="rounded p-1 text-text-secondary transition-colors hover:bg-bg-tertiary hover:text-text-primary"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        ) : null}

        {canDelete && onDelete ? (
          <button
            type="button"
            aria-label="Delete message"
            title="Delete message"
            onClick={() => {
              onDelete(message);
            }}
            className="rounded p-1 text-text-secondary transition-colors hover:bg-danger/15 hover:text-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
