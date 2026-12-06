import { Hash, Lock, MessageSquarePlus, Plus } from 'lucide-react';
import { CHANNEL_TYPES, type ChannelDto } from '../../shared';
import { cn } from '../../utils/cn';
import { Avatar } from '@/components/ui';
import { resolveChannelDisplay } from './chat-utils';

export interface ChannelListSidebarProps {
  channels: ChannelDto[];
  activeChannelId: string | null;
  unreadByChannel: Record<string, number>;
  onlineMemberIds: readonly string[];
  currentMemberId: string | null;
  canWrite?: boolean;
  onSelectChannel: (channel: ChannelDto) => void;
  onOpenCreateChannel?: () => void;
  onOpenCreateDm?: () => void;
}

interface ChannelGroup {
  label: string;
  items: ChannelDto[];
}

function groupNonDmChannels(channels: ChannelDto[]): ChannelGroup[] {
  const byGroup = new Map<string, ChannelDto[]>();

  for (const ch of channels) {
    const groupLabel = ch.teamName ?? 'Workspace Channels';
    const existing = byGroup.get(groupLabel) ?? [];
    existing.push(ch);
    byGroup.set(groupLabel, existing);
  }

  return Array.from(byGroup.entries())
    .sort(([a], [b]) => {
      if (a === 'Workspace Channels') {
        return -1;
      }
      if (b === 'Workspace Channels') {
        return 1;
      }
      return a.localeCompare(b);
    })
    .map(([label, items]) => ({
      label,
      items: [...items].sort((a, b) => {
        if (a.slug === 'general') {
          return -1;
        }
        if (b.slug === 'general') {
          return 1;
        }
        return a.name.localeCompare(b.name);
      }),
    }));
}

export function ChannelListSidebar({
  channels,
  activeChannelId,
  unreadByChannel,
  onlineMemberIds,
  currentMemberId,
  canWrite = true,
  onSelectChannel,
  onOpenCreateChannel,
  onOpenCreateDm,
}: ChannelListSidebarProps) {
  const regularChannels = channels.filter(
    (ch) => ch.type === CHANNEL_TYPES.PUBLIC || ch.type === CHANNEL_TYPES.PRIVATE,
  );
  const dmChannels = channels.filter(
    (ch) => ch.type === CHANNEL_TYPES.DM || ch.type === CHANNEL_TYPES.GROUP_DM,
  );

  const channelGroups = groupNonDmChannels(regularChannels);

  return (
    <div className="space-y-4">
      {channelGroups.map((group, groupIndex) => (
        <div key={group.label}>
          <div className="mb-1 flex items-center justify-between px-2">
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              {group.label}
            </span>
            {groupIndex === 0 && canWrite && onOpenCreateChannel ? (
              <button
                type="button"
                onClick={onOpenCreateChannel}
                title="Create channel"
                aria-label="Create channel"
                className="rounded p-0.5 text-text-muted transition-colors hover:bg-bg-tertiary hover:text-text-primary"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <ul className="space-y-0.5">
            {group.items.map((channel) => {
              const unread = unreadByChannel[channel.id] ?? channel.unreadCount;
              const isActive = channel.id === activeChannelId;
              const Icon = channel.type === CHANNEL_TYPES.PRIVATE ? Lock : Hash;

              return (
                <li key={channel.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChannel(channel);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors duration-150',
                      isActive
                        ? 'bg-accent-muted font-medium text-text-primary'
                        : unread > 0
                          ? 'font-semibold text-text-primary hover:bg-bg-tertiary'
                          : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-text-muted" />
                    <span className="truncate">{channel.name}</span>
                    {unread > 0 ? (
                      <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {regularChannels.length === 0 && canWrite && onOpenCreateChannel ? (
        <div className="px-2">
          <button
            type="button"
            onClick={onOpenCreateChannel}
            className="flex w-full items-center gap-1.5 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs text-text-secondary hover:border-accent hover:text-text-primary"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Channel</span>
          </button>
        </div>
      ) : null}

      <div>
        <div className="mb-1 flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Direct Messages
          </span>
          {canWrite && onOpenCreateDm ? (
            <button
              type="button"
              onClick={onOpenCreateDm}
              title="New direct message"
              aria-label="New direct message"
              className="rounded p-0.5 text-text-muted transition-colors hover:bg-bg-tertiary hover:text-text-primary"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        {dmChannels.length === 0 ? (
          <p className="px-2.5 py-1 text-xs text-text-muted">No direct messages yet</p>
        ) : (
          <ul className="space-y-0.5">
            {dmChannels.map((dm) => {
              const display = resolveChannelDisplay(dm, currentMemberId, onlineMemberIds);
              const unread = unreadByChannel[dm.id] ?? dm.unreadCount;
              const isActive = dm.id === activeChannelId;

              return (
                <li key={dm.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChannel(dm);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-150',
                      isActive
                        ? 'bg-accent-muted font-medium text-text-primary'
                        : unread > 0
                          ? 'font-semibold text-text-primary hover:bg-bg-tertiary'
                          : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
                    )}
                  >
                    <Avatar
                      name={display.label}
                      src={display.avatarSrc}
                      size="xs"
                      online={display.isOnline}
                    />
                    <span className="truncate">{display.label}</span>
                    {unread > 0 ? (
                      <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
