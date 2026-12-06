import { CHANNEL_TYPES, type ChannelDto } from '../../shared';

export const QUICK_EMOJIS = ['👍', '❤️', '🎉', '👀', '🚀', '✅', '😂', '🔥'] as const;

export interface ResolvedChannelDisplay {
  label: string;
  isDm: boolean;
  otherParticipantIds: string[];
  isOnline: boolean;
  avatarSrc: string | null;
}

export function resolveChannelDisplay(
  channel: ChannelDto,
  currentMemberId: string | null,
  onlineMemberIds: readonly string[],
): ResolvedChannelDisplay {
  const isDm = channel.type === CHANNEL_TYPES.DM || channel.type === CHANNEL_TYPES.GROUP_DM;
  if (!isDm) {
    return {
      label: channel.name,
      isDm: false,
      otherParticipantIds: [],
      isOnline: false,
      avatarSrc: null,
    };
  }

  const others = channel.participants.filter((p) => p.memberId !== currentMemberId);
  const label =
    others.length > 0 ? others.map((p) => p.name).join(', ') : channel.name || 'Direct Message';
  const otherIds = others.map((p) => p.memberId);
  const isOnline = otherIds.some((id) => onlineMemberIds.includes(id));
  const avatarSrc = others.length === 1 ? (others[0]?.avatarUrl ?? null) : null;

  return {
    label,
    isDm: true,
    otherParticipantIds: otherIds,
    isOnline,
    avatarSrc,
  };
}

export function formatMessageTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }

  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);

  if (isSameDay) {
    return time;
  }

  const day = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);

  return `${day}, ${time}`;
}

export function formatAttachmentSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
