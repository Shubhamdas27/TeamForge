import { useEffect, useState } from 'react';
import { Hash, Search } from 'lucide-react';
import type { ChannelDto, MessageDto } from '../../shared';
import { useSearchMessages } from '../../hooks/use-chat';
import { Input, Modal, Skeleton } from '@/components/ui';
import { formatMessageTimestamp } from './chat-utils';
import { FormattedMessage } from './formatted-message';

export interface SearchMessagesModalProps {
  open: boolean;
  onClose: () => void;
  channels: ChannelDto[];
  activeChannelId: string | null;
  onSelectResult: (message: MessageDto) => void;
}

export function SearchMessagesModal({
  open,
  onClose,
  channels,
  activeChannelId,
  onSelectResult,
}: SearchMessagesModalProps) {
  const [queryText, setQueryText] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [scopeActiveOnly, setScopeActiveOnly] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(queryText.trim());
    }, 220);
    return () => {
      window.clearTimeout(timer);
    };
  }, [queryText]);

  const scopedChannelId = scopeActiveOnly ? activeChannelId : null;
  const { data: results = [], isFetching } = useSearchMessages(debouncedQuery, scopedChannelId);

  const channelNameById = new Map<string, string>(channels.map((ch) => [ch.id, ch.name]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search messages"
      description="Search across channels and conversations you can access."
      size="lg"
    >
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-text-muted" />
            <Input
              value={queryText}
              onChange={(event) => {
                setQueryText(event.target.value);
              }}
              placeholder="Search message text..."
              aria-label="Search message text"
              className="pl-8"
              autoFocus
            />
          </div>
          {activeChannelId ? (
            <label className="flex cursor-pointer items-center gap-1.5 text-xs text-text-secondary">
              <input
                type="checkbox"
                checked={scopeActiveOnly}
                onChange={(event) => {
                  setScopeActiveOnly(event.target.checked);
                }}
                className="rounded border-border"
              />
              <span>Current channel only</span>
            </label>
          ) : null}
        </div>

        <div className="max-h-80 space-y-2 overflow-y-auto">
          {!debouncedQuery ? (
            <p className="py-8 text-center text-xs text-text-muted">
              Type a keyword to search workspace messages.
            </p>
          ) : isFetching ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-xs text-text-muted">
              No messages matched "{debouncedQuery}".
            </p>
          ) : (
            results.map((msg) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => {
                  onSelectResult(msg);
                  onClose();
                }}
                className="block w-full rounded-md border border-border bg-bg-tertiary p-3 text-left transition-colors hover:border-accent hover:bg-bg-elevated"
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-0.5 font-medium text-accent">
                      <Hash className="h-3 w-3" />
                      {channelNameById.get(msg.channelId) ?? 'channel'}
                    </span>
                    <span className="font-semibold text-text-primary">{msg.author.name}</span>
                  </div>
                  <span className="text-[11px] text-text-muted">
                    {formatMessageTimestamp(msg.createdAt)}
                  </span>
                </div>
                <FormattedMessage content={msg.content} />
              </button>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
