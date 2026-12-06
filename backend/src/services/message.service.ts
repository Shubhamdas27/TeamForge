import {
  CHANNEL_TYPES,
  NOTIFICATION_TYPES,
  SOCKET_EVENTS,
  type AttachmentDto,
  type CreateMessageInput,
  type CursorMessagesResultDto,
  type ListMessagesQuery,
  type MessageDto,
  type ReactionSummaryDto,
  type ReactionUpdatePayload,
  type SearchMessagesQuery,
  type ToggleReactionInput,
  type UpdateMessageInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { emitToChannel } from '../socket/emitter.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import {
  assertChannelAccess,
  ensureChannelMembership,
  formatDbUserName,
} from './channel.service.js';
import { dispatchMemberNotificationsSafe } from './notifications.service.js';

const messageInclude = {
  author: {
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
  },
  reactions: {
    orderBy: { createdAt: 'asc' },
    select: {
      emoji: true,
      memberId: true,
    },
  },
  _count: {
    select: {
      replies: {
        where: { deletedAt: null },
      },
    },
  },
} as const;

export function groupReactions(
  rows: ReadonlyArray<{ emoji: string; memberId: string }>,
): ReactionSummaryDto[] {
  const byEmoji = new Map<string, string[]>();

  for (const row of rows) {
    const existing = byEmoji.get(row.emoji) ?? [];
    if (!existing.includes(row.memberId)) {
      existing.push(row.memberId);
    }
    byEmoji.set(row.emoji, existing);
  }

  return Array.from(byEmoji.entries()).map(([emoji, memberIds]) => ({
    emoji,
    count: memberIds.length,
    memberIds,
  }));
}

function parseAttachments(raw: unknown): AttachmentDto[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw as AttachmentDto[];
}

function parseMentions(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

function toMessageDto(row: {
  id: string;
  workspaceId: string;
  channelId: string;
  authorId: string;
  threadParentId: string | null;
  content: string;
  attachments: unknown;
  mentions: unknown;
  isPinned: boolean;
  pinnedById: string | null;
  pinnedAt: Date | null;
  editedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  author: {
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  };
  reactions: ReadonlyArray<{ emoji: string; memberId: string }>;
  _count: { replies: number };
}): MessageDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    channelId: row.channelId,
    authorId: row.authorId,
    author: {
      memberId: row.authorId,
      userId: row.author.user.id,
      name: formatDbUserName(row.author.user),
      email: row.author.user.email,
      avatarUrl: row.author.user.avatarUrl,
    },
    threadParentId: row.threadParentId,
    content: row.content,
    attachments: parseAttachments(row.attachments),
    mentions: parseMentions(row.mentions),
    reactions: groupReactions(row.reactions),
    replyCount: row._count.replies,
    isPinned: row.isPinned,
    pinnedById: row.pinnedById,
    pinnedAt: row.pinnedAt ? row.pinnedAt.toISOString() : null,
    editedAt: row.editedAt ? row.editedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function resolveValidMentions(
  workspaceId: string,
  candidateIds?: string[],
): Promise<string[]> {
  if (!candidateIds || candidateIds.length === 0) {
    return [];
  }

  const uniqueIds = Array.from(new Set(candidateIds));
  const members = await prisma.member.findMany({
    where: {
      workspaceId,
      id: { in: uniqueIds },
      deletedAt: null,
    },
    select: { id: true },
  });

  return members.map((member) => member.id);
}

export async function listChannelMessages(
  workspaceId: string,
  channelId: string,
  memberId: string,
  query: ListMessagesQuery,
): Promise<CursorMessagesResultDto> {
  await assertChannelAccess(workspaceId, channelId, memberId);

  if (query.threadParentId) {
    const parent = await prisma.message.findFirst({
      where: {
        id: query.threadParentId,
        workspaceId,
        channelId,
        deletedAt: null,
      },
      select: { id: true },
    });
    if (!parent) {
      throw new NotFoundError('Thread parent message');
    }

    const rows = await prisma.message.findMany({
      where: {
        workspaceId,
        channelId,
        threadParentId: query.threadParentId,
        deletedAt: null,
      },
      include: messageInclude,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    });

    const hasMore = rows.length > query.limit;
    const sliced = hasMore ? rows.slice(0, query.limit) : rows;
    return {
      items: sliced.map((row) => toMessageDto(row)),
      nextCursor: hasMore ? (sliced.at(-1)?.id ?? null) : null,
      hasMore,
    };
  }

  const rows = await prisma.message.findMany({
    where: {
      workspaceId,
      channelId,
      threadParentId: null,
      deletedAt: null,
    },
    include: messageInclude,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: query.limit + 1,
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > query.limit;
  const sliced = hasMore ? rows.slice(0, query.limit) : rows;
  const nextCursor = hasMore ? (sliced.at(-1)?.id ?? null) : null;

  return {
    items: [...sliced].reverse().map((row) => toMessageDto(row)),
    nextCursor,
    hasMore,
  };
}

export async function listPinnedMessages(
  workspaceId: string,
  channelId: string,
  memberId: string,
): Promise<MessageDto[]> {
  await assertChannelAccess(workspaceId, channelId, memberId);

  const rows = await prisma.message.findMany({
    where: {
      workspaceId,
      channelId,
      deletedAt: null,
      isPinned: true,
    },
    include: messageInclude,
    orderBy: { pinnedAt: 'desc' },
  });

  return rows.map((row) => toMessageDto(row));
}

export async function searchWorkspaceMessages(
  workspaceId: string,
  memberId: string,
  query: SearchMessagesQuery,
): Promise<MessageDto[]> {
  if (query.channelId) {
    await assertChannelAccess(workspaceId, query.channelId, memberId);
  }

  const rows = await prisma.message.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      content: {
        contains: query.q,
        mode: 'insensitive',
      },
      ...(query.channelId
        ? { channelId: query.channelId }
        : {
            channel: {
              deletedAt: null,
              OR: [{ type: CHANNEL_TYPES.PUBLIC }, { members: { some: { memberId } } }],
            },
          }),
    },
    include: messageInclude,
    orderBy: { createdAt: 'desc' },
    take: query.limit,
  });

  return rows.map((row) => toMessageDto(row));
}

export async function createMessage(
  workspaceId: string,
  channelId: string,
  memberId: string,
  input: CreateMessageInput,
): Promise<MessageDto> {
  const { channel } = await ensureChannelMembership(workspaceId, channelId, memberId);

  if (channel.isArchived) {
    throw new BadRequestError('Cannot post messages in an archived channel');
  }

  if (input.threadParentId) {
    const parent = await prisma.message.findFirst({
      where: {
        id: input.threadParentId,
        workspaceId,
        channelId,
        deletedAt: null,
      },
      select: { id: true, threadParentId: true },
    });
    if (!parent) {
      throw new NotFoundError('Thread parent message');
    }
    if (parent.threadParentId !== null) {
      throw new BadRequestError('Replies cannot be nested more than one level deep');
    }
  }

  const mentions = await resolveValidMentions(workspaceId, input.mentions);
  const created = await prisma.message.create({
    data: {
      workspaceId,
      channelId,
      authorId: memberId,
      threadParentId: input.threadParentId ?? null,
      content: input.content ?? '',
      attachments: input.attachments ?? [],
      mentions,
    },
    include: messageInclude,
  });

  await prisma.channelMember.updateMany({
    where: {
      workspaceId,
      channelId,
      memberId,
    },
    data: {
      lastReadAt: created.createdAt,
    },
  });

  const dto = toMessageDto(created);
  emitToChannel(channelId, SOCKET_EVENTS.MESSAGE_NEW, dto);

  const mentionedRecipients = mentions.filter((mentionedId) => mentionedId !== memberId);
  if (mentionedRecipients.length > 0) {
    await dispatchMemberNotificationsSafe(workspaceId, mentionedRecipients, {
      type: NOTIFICATION_TYPES.CHAT_MENTION,
      title: `${dto.author.name} mentioned you in chat`,
      body: (input.content ?? 'Sent an attachment').slice(0, 180),
      href: `/chat/${channelId}`,
      actorName: dto.author.name,
    });
  }

  return dto;
}

export async function updateMessage(
  workspaceId: string,
  messageId: string,
  memberId: string,
  input: UpdateMessageInput,
): Promise<MessageDto> {
  const existing = await prisma.message.findFirst({
    where: {
      id: messageId,
      workspaceId,
      deletedAt: null,
    },
    select: {
      id: true,
      channelId: true,
      authorId: true,
      mentions: true,
    },
  });

  if (!existing) {
    throw new NotFoundError('Message');
  }

  await assertChannelAccess(workspaceId, existing.channelId, memberId);

  if (existing.authorId !== memberId) {
    throw new ForbiddenError('You can only edit your own messages');
  }

  const mentions =
    input.mentions !== undefined
      ? await resolveValidMentions(workspaceId, input.mentions)
      : parseMentions(existing.mentions);

  const updated = await prisma.message.update({
    where: { id: existing.id },
    data: {
      content: input.content,
      mentions,
      editedAt: new Date(),
    },
    include: messageInclude,
  });

  const dto = toMessageDto(updated);
  emitToChannel(existing.channelId, SOCKET_EVENTS.MESSAGE_UPDATE, dto);
  return dto;
}

export async function softDeleteMessage(
  workspaceId: string,
  messageId: string,
  memberId: string,
  hasModeratePermission: boolean,
): Promise<void> {
  const existing = await prisma.message.findFirst({
    where: {
      id: messageId,
      workspaceId,
      deletedAt: null,
    },
    select: {
      id: true,
      channelId: true,
      authorId: true,
      threadParentId: true,
    },
  });

  if (!existing) {
    throw new NotFoundError('Message');
  }

  await assertChannelAccess(workspaceId, existing.channelId, memberId);

  if (existing.authorId !== memberId && !hasModeratePermission) {
    throw new ForbiddenError('Only the author or a chat moderator can delete this message');
  }

  await prisma.message.update({
    where: { id: existing.id },
    data: {
      deletedAt: new Date(),
      isPinned: false,
    },
  });

  emitToChannel(existing.channelId, SOCKET_EVENTS.MESSAGE_DELETE, {
    channelId: existing.channelId,
    messageId: existing.id,
    threadParentId: existing.threadParentId,
  });
}

export async function togglePinMessage(
  workspaceId: string,
  messageId: string,
  memberId: string,
): Promise<MessageDto> {
  const existing = await prisma.message.findFirst({
    where: {
      id: messageId,
      workspaceId,
      deletedAt: null,
    },
    select: {
      id: true,
      channelId: true,
      isPinned: true,
    },
  });

  if (!existing) {
    throw new NotFoundError('Message');
  }

  await assertChannelAccess(workspaceId, existing.channelId, memberId);

  const nextPinned = !existing.isPinned;
  const updated = await prisma.message.update({
    where: { id: existing.id },
    data: {
      isPinned: nextPinned,
      pinnedById: nextPinned ? memberId : null,
      pinnedAt: nextPinned ? new Date() : null,
    },
    include: messageInclude,
  });

  const dto = toMessageDto(updated);
  emitToChannel(existing.channelId, SOCKET_EVENTS.MESSAGE_UPDATE, dto);
  return dto;
}

export async function toggleReaction(
  workspaceId: string,
  messageId: string,
  memberId: string,
  input: ToggleReactionInput,
): Promise<ReactionUpdatePayload> {
  const existing = await prisma.message.findFirst({
    where: {
      id: messageId,
      workspaceId,
      deletedAt: null,
    },
    select: {
      id: true,
      channelId: true,
    },
  });

  if (!existing) {
    throw new NotFoundError('Message');
  }

  await ensureChannelMembership(workspaceId, existing.channelId, memberId);

  const existingReaction = await prisma.messageReaction.findUnique({
    where: {
      messageId_memberId_emoji: {
        messageId,
        memberId,
        emoji: input.emoji,
      },
    },
    select: { id: true },
  });

  if (existingReaction) {
    await prisma.messageReaction.delete({
      where: { id: existingReaction.id },
    });
  } else {
    await prisma.messageReaction.create({
      data: {
        workspaceId,
        messageId,
        memberId,
        emoji: input.emoji,
      },
    });
  }

  const allReactions = await prisma.messageReaction.findMany({
    where: { messageId },
    orderBy: { createdAt: 'asc' },
    select: { emoji: true, memberId: true },
  });

  const payload: ReactionUpdatePayload = {
    channelId: existing.channelId,
    messageId,
    reactions: groupReactions(allReactions),
  };

  emitToChannel(existing.channelId, SOCKET_EVENTS.REACTION_UPDATE, payload);
  return payload;
}
