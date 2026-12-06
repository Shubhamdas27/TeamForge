import type { ChannelType } from '../constants/roles.js';

export interface AttachmentDto {
  key: string;
  name: string;
  size: number;
  mimeType: string;
  url: string;
}

export interface ReactionSummaryDto {
  emoji: string;
  count: number;
  memberIds: string[];
}

export interface ChannelParticipantDto {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  joinedAt: string;
}

export interface ChannelDto {
  id: string;
  workspaceId: string;
  teamId: string | null;
  teamName: string | null;
  name: string;
  slug: string;
  topic: string | null;
  type: ChannelType;
  dmKey: string | null;
  isArchived: boolean;
  isMember: boolean;
  memberCount: number;
  unreadCount: number;
  lastReadAt: string | null;
  lastMessageAt: string | null;
  participants: ChannelParticipantDto[];
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MessageAuthorDto {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface MessageDto {
  id: string;
  workspaceId: string;
  channelId: string;
  authorId: string;
  author: MessageAuthorDto;
  threadParentId: string | null;
  content: string;
  attachments: AttachmentDto[];
  mentions: string[];
  reactions: ReactionSummaryDto[];
  replyCount: number;
  isPinned: boolean;
  pinnedById: string | null;
  pinnedAt: string | null;
  editedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CursorMessagesResultDto {
  items: MessageDto[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PresignUploadResultDto {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  method: 'PUT';
  headers: Record<string, string>;
  storage: 's3' | 'local';
  expiresIn: number;
}

export interface TypingEventPayload {
  channelId: string;
  memberId: string;
  memberName: string;
}

export interface PresenceUpdatePayload {
  workspaceId: string;
  onlineMemberIds: string[];
}

export interface ReactionUpdatePayload {
  channelId: string;
  messageId: string;
  reactions: ReactionSummaryDto[];
}

export interface MessageDeletePayload {
  channelId: string;
  messageId: string;
  threadParentId: string | null;
}

export interface ChannelMembershipPayload {
  channelId: string;
}
