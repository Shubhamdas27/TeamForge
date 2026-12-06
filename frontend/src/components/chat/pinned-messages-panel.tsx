import { Pin, X } from 'lucide-react';
import type { MessageDto } from '../../shared';
import { Button, Skeleton } from '@/components/ui';
import { formatMessageTimestamp } from './chat-utils';
import { FormattedMessage } from './formatted-message';

export interface PinnedMessagesPanelProps {
  messages: MessageDto[];
  isLoading: boolean;
  canModerate: boolean;
  onClose: () => void;
  onUnpin: (message: MessageDto) => void;
}

export function PinnedMessagesPanel({
  messages,
  isLoading,
  canModerate,
  onClose,
  onUnpin,
}: PinnedMessagesPanelProps) {
  return (
    <aside
      aria-label="Pinned messages"
      className="flex h-full w-full flex-col border-l border-border bg-bg-secondary md:w-80"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <Pin className="h-4 w-4 text-warning" />
          <h2 className="text-sm font-semibold text-text-primary">
            Pinned Messages ({messages.length})
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close pinned messages"
          className="rounded p-1 text-text-muted transition-colors hover:bg-bg-tertiary hover:text-text-primary"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-text-muted">
            No pinned messages in this channel yet.
          </p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="rounded-md border border-border bg-bg-tertiary p-3 text-xs"
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="font-semibold text-text-primary">{msg.author.name}</span>
                <span className="text-[11px] text-text-muted">
                  {formatMessageTimestamp(msg.createdAt)}
                </span>
              </div>
              <FormattedMessage content={msg.content} />
              {canModerate ? (
                <div className="mt-2 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onUnpin(msg);
                    }}
                  >
                    Unpin
                  </Button>
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
