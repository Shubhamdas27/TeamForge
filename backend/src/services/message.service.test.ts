import { SOCKET_EVENTS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';

const { prismaMock, channelServiceMock, emitToChannelMock } = vi.hoisted(() => ({
  prismaMock: {
    message: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    channelMember: {
      updateMany: vi.fn(),
    },
    messageReaction: {
      findUnique: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      findMany: vi.fn(),
    },
    member: {
      findMany: vi.fn(),
    },
  },
  channelServiceMock: {
    assertChannelAccess: vi.fn(),
    ensureChannelMembership: vi.fn(),
    formatDbUserName: (user: {
      firstName: string | null;
      lastName: string | null;
      email: string;
    }) => [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email,
  },
  emitToChannelMock: vi.fn(),
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('./channel.service.js', () => channelServiceMock);

vi.mock('../socket/emitter.js', () => ({
  emitToChannel: emitToChannelMock,
  emitToWorkspace: vi.fn(),
  emitToUser: vi.fn(),
  setSocketServer: vi.fn(),
  getSocketServer: vi.fn(),
}));

import {
  createMessage,
  groupReactions,
  softDeleteMessage,
  toggleReaction,
  updateMessage,
} from './message.service.js';

describe('message service helpers', () => {
  it('groupReactions aggregates unique member IDs by emoji in insertion order', () => {
    const grouped = groupReactions([
      { emoji: '👍', memberId: 'm1' },
      { emoji: '🚀', memberId: 'm2' },
      { emoji: '👍', memberId: 'm3' },
      { emoji: '👍', memberId: 'm1' },
    ]);

    expect(grouped).toEqual([
      { emoji: '👍', count: 2, memberIds: ['m1', 'm3'] },
      { emoji: '🚀', count: 1, memberIds: ['m2'] },
    ]);
  });
});

describe('message service operations', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const channelId = '550e8400-e29b-41d4-a716-446655440010';
  const authorId = '550e8400-e29b-41d4-a716-446655440020';
  const otherId = '550e8400-e29b-41d4-a716-446655440021';
  const messageId = '550e8400-e29b-41d4-a716-446655440030';

  const makeRow = (overrides: Record<string, unknown> = {}) => ({
    id: messageId,
    workspaceId,
    channelId,
    authorId,
    threadParentId: null,
    content: 'Hello **TeamForge**',
    attachments: [],
    mentions: [],
    isPinned: false,
    pinnedById: null,
    pinnedAt: null,
    editedAt: null,
    createdAt: new Date('2026-11-28T10:00:00.000Z'),
    updatedAt: new Date('2026-11-28T10:00:00.000Z'),
    author: {
      user: {
        id: 'user-1',
        firstName: 'Alice',
        lastName: 'Dev',
        email: 'alice@example.com',
        avatarUrl: null,
      },
    },
    reactions: [],
    _count: { replies: 0 },
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    channelServiceMock.assertChannelAccess.mockResolvedValue({
      channel: { id: channelId, workspaceId, isArchived: false },
      membership: { id: 'cm-1' },
    });
    channelServiceMock.ensureChannelMembership.mockResolvedValue({
      channel: { id: channelId, workspaceId, isArchived: false },
      membership: { id: 'cm-1' },
    });
  });

  it('createMessage creates message, updates read cursor, and broadcasts message:new', async () => {
    prismaMock.message.create.mockResolvedValue(makeRow());
    prismaMock.channelMember.updateMany.mockResolvedValue({ count: 1 });

    const created = await createMessage(workspaceId, channelId, authorId, {
      content: 'Hello **TeamForge**',
    });

    expect(created.id).toBe(messageId);
    expect(created.author.name).toBe('Alice Dev');
    expect(emitToChannelMock).toHaveBeenCalledWith(channelId, SOCKET_EVENTS.MESSAGE_NEW, created);
  });

  it('createMessage rejects posting in archived channels or multi-level nested replies', async () => {
    channelServiceMock.ensureChannelMembership.mockResolvedValueOnce({
      channel: { id: channelId, workspaceId, isArchived: true },
      membership: { id: 'cm-1' },
    });

    await expect(
      createMessage(workspaceId, channelId, authorId, { content: 'hi' }),
    ).rejects.toThrow(BadRequestError);

    prismaMock.message.findFirst.mockResolvedValueOnce({
      id: 'reply-1',
      threadParentId: 'root-1',
    });

    await expect(
      createMessage(workspaceId, channelId, authorId, {
        content: 'nested reply',
        threadParentId: 'reply-1',
      }),
    ).rejects.toThrow(BadRequestError);
  });

  it('updateMessage forbids non-authors and broadcasts message:update for authors', async () => {
    prismaMock.message.findFirst.mockResolvedValue({
      id: messageId,
      channelId,
      authorId,
      mentions: [],
    });

    await expect(
      updateMessage(workspaceId, messageId, otherId, { content: 'Hacked' }),
    ).rejects.toThrow(ForbiddenError);

    prismaMock.message.update.mockResolvedValue(
      makeRow({ content: 'Updated', editedAt: new Date('2026-11-28T10:05:00.000Z') }),
    );

    const updated = await updateMessage(workspaceId, messageId, authorId, { content: 'Updated' });
    expect(updated.content).toBe('Updated');
    expect(emitToChannelMock).toHaveBeenCalledWith(
      channelId,
      SOCKET_EVENTS.MESSAGE_UPDATE,
      updated,
    );
  });

  it('softDeleteMessage allows moderators and rejects unrelated members', async () => {
    prismaMock.message.findFirst.mockResolvedValue({
      id: messageId,
      channelId,
      authorId,
      threadParentId: null,
    });

    await expect(softDeleteMessage(workspaceId, messageId, otherId, false)).rejects.toThrow(
      ForbiddenError,
    );

    prismaMock.message.update.mockResolvedValue({});
    await softDeleteMessage(workspaceId, messageId, otherId, true);

    expect(emitToChannelMock).toHaveBeenCalledWith(channelId, SOCKET_EVENTS.MESSAGE_DELETE, {
      channelId,
      messageId,
      threadParentId: null,
    });
  });

  it('toggleReaction adds reaction and emits reaction:update', async () => {
    prismaMock.message.findFirst.mockResolvedValue({ id: messageId, channelId });
    prismaMock.messageReaction.findUnique.mockResolvedValue(null);
    prismaMock.messageReaction.create.mockResolvedValue({});
    prismaMock.messageReaction.findMany.mockResolvedValue([{ emoji: '🔥', memberId: authorId }]);

    const result = await toggleReaction(workspaceId, messageId, authorId, { emoji: '🔥' });

    expect(result.reactions).toEqual([{ emoji: '🔥', count: 1, memberIds: [authorId] }]);
    expect(emitToChannelMock).toHaveBeenCalledWith(
      channelId,
      SOCKET_EVENTS.REACTION_UPDATE,
      result,
    );
  });
});
