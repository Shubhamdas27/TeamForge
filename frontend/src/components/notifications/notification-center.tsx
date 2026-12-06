import { Bell, Check, CheckCheck, Settings } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { type NotificationDto } from '../../shared';
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '../../hooks/use-notifications';
import { cn } from '../../utils/cn';
import { Badge, Button } from '@/components/ui';

export interface NotificationCenterViewProps {
  items: readonly NotificationDto[];
  unreadCount: number;
  isLoading?: boolean;
  isOpen: boolean;
  filterUnreadOnly: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onToggleFilter: (unreadOnly: boolean) => void;
  onMarkRead: (id: string, href: string | null) => void;
  onMarkAllRead: () => void;
}

export function NotificationCenterView({
  items,
  unreadCount,
  isLoading = false,
  isOpen,
  filterUnreadOnly,
  onToggleOpen,
  onClose,
  onToggleFilter,
  onMarkRead,
  onMarkAllRead,
}: NotificationCenterViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={containerRef} className="relative">
      <Button
        variant="ghost"
        size="sm"
        aria-label="Notifications"
        aria-expanded={isOpen}
        onClick={onToggleOpen}
        className="relative"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span
            aria-label={`${unreadCount} unread notifications`}
            className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        ) : null}
      </Button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label="Notification center"
          className="absolute right-0 z-50 mt-2 w-80 rounded-lg border border-border bg-bg-elevated shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-text-primary">Notifications</span>
              {unreadCount > 0 ? <Badge variant="info">{unreadCount} unread</Badge> : null}
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={onMarkAllRead}
                disabled={unreadCount === 0}
                className="h-7 px-2 text-[11px]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Mark all read</span>
              </Button>
              <Link to="/settings/notifications" onClick={onClose}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Notification settings"
                  className="h-7 w-7 p-0"
                >
                  <Settings className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-1 border-b border-border px-3.5 py-1.5 text-xs">
            <button
              type="button"
              onClick={() => {
                onToggleFilter(false);
              }}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                !filterUnreadOnly
                  ? 'bg-accent text-accent-foreground'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleFilter(true);
              }}
              className={cn(
                'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                filterUnreadOnly
                  ? 'bg-accent text-accent-foreground'
                  : 'text-text-secondary hover:text-text-primary',
              )}
            >
              Unread
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {isLoading ? (
              <p className="p-4 text-center text-xs text-text-muted">Loading notifications...</p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-text-muted">
                {filterUnreadOnly ? 'No unread notifications.' : 'You are all caught up.'}
              </p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onMarkRead(item.id, item.href);
                  }}
                  className={cn(
                    'flex w-full items-start justify-between gap-2.5 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-bg-tertiary',
                    !item.isRead && 'bg-accent-muted/30',
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      {!item.isRead ? (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                      ) : null}
                      <p className="truncate font-semibold text-text-primary">{item.title}</p>
                    </div>
                    <p className="line-clamp-2 text-[11px] text-text-secondary">{item.body}</p>
                    <p className="text-[10px] text-text-muted">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {!item.isRead ? (
                    <span className="mt-1 shrink-0 text-text-muted" title="Mark read">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  ) : null}
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function NotificationCenter() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);

  const { data, isLoading } = useNotificationsQuery({
    unreadOnly: filterUnreadOnly,
    limit: 20,
  });
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  return (
    <NotificationCenterView
      items={data?.items ?? []}
      unreadCount={data?.unreadCount ?? 0}
      isLoading={isLoading}
      isOpen={isOpen}
      filterUnreadOnly={filterUnreadOnly}
      onToggleOpen={() => {
        setIsOpen((prev) => !prev);
      }}
      onClose={() => {
        setIsOpen(false);
      }}
      onToggleFilter={setFilterUnreadOnly}
      onMarkRead={(id, href) => {
        markRead.mutate(id);
        setIsOpen(false);
        if (href) {
          void navigate(href);
        }
      }}
      onMarkAllRead={() => {
        markAllRead.mutate();
      }}
    />
  );
}
