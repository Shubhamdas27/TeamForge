import { CHANNEL_TYPES } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    channel: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    channelMember: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      update: vi.fn(),
    },
    team: {
      findFirst: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    message: {
      count: vi.fn(),
      groupBy: vi.fn(),
      findFirst: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import {
  assertChannelAccess,
  buildDirectMessageKey,
  createOrGetDirectMessage,
  removeChannelMember,
  slugifyChannelName,
  softDeleteChannel,
  updateChannel,
} from './channel.service.js';

describe('channel helpers', () => {
  it('slugifyChannelName normalizes mixed text into lowercase channel slugs', () => {
    expect(slugifyChannelName(' Engineering & Ops!! ')).toBe('engineering-ops');
    expect(slugifyChannelName('---')).toBe('channel');
  });

  it('buildDirectMessageKey creates order-independent deduplicated DM keys', () => {
    expect(buildDirectMessageKey(['member-b', 'member-a', 'member-b'])).toBe('member-a:member-b');
  });
});

describe('channel service access & mutations', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const channelId = '550e8400-e29b-41d4-a716-446655440010';
  const memberId = '550e8400-e29b-41d4-a716-446655440020';
  const otherMemberId = '550e8400-e29b-41d4-a716-446655440021';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('assertChannelAccess allows workspace members to access public channels without a ChannelMember row', async () => {
    prismaMock.channel.findFirst.mockResolvedValue({
      id: channelId,
      workspaceId,
      type: CHANNEL_TYPES.PUBLIC,
      deletedAt: null,
      team: null,
      _count: { members: 3 },
    });
    prismaMock.channelMember.findUnique.mockResolvedValue(null);

    const result = await assertChannelAccess(workspaceId, channelId, memberId);
    expect(result.channel.id).toBe(channelId);
    expect(result.membership).toBeNull();
  });

  it('assertChannelAccess blocks non-members from private channels', async () => {
    prismaMock.channel.findFirst.mockResolvedValue({
      id: channelId,
      workspaceId,
      type: CHANNEL_TYPES.PRIVATE,
      deletedAt: null,
      team: null,
      _count: { members: 1 },
    });
    prismaMock.channelMember.findUnique.mockResolvedValue(null);

    await expect(assertChannelAccess(workspaceId, channelId, memberId)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it('assertChannelAccess throws NotFoundError for missing channels', async () => {
    prismaMock.channel.findFirst.mockResolvedValue(null);

    await expect(assertChannelAccess(workspaceId, channelId, memberId)).rejects.toThrow(
      NotFoundError,
    );
  });

  it('createOrGetDirectMessage rejects DMs with only the current member', async () => {
    await expect(
      createOrGetDirectMessage(workspaceId, memberId, { memberIds: [memberId] }),
    ).rejects.toThrow(BadRequestError);
  });

  it('createOrGetDirectMessage returns existing DM channel when dmKey already exists', async () => {
    const dmKey = buildDirectMessageKey([memberId, otherMemberId]);
    prismaMock.member.findMany.mockResolvedValue([
      { id: memberId, user: { firstName: 'Alice', lastName: null, email: 'alice@example.com' } },
      { id: otherMemberId, user: { firstName: 'Bob', lastName: null, email: 'bob@example.com' } },
    ]);
    prismaMock.channel.findFirst.mockResolvedValue({
      id: channelId,
      workspaceId,
      teamId: null,
      team: null,
      name: 'Bob',
      slug: 'dm-bob',
      topic: null,
      type: CHANNEL_TYPES.DM,
      dmKey,
      isArchived: false,
      createdById: memberId,
      createdAt: new Date('2026-11-28T00:00:00.000Z'),
      updatedAt: new Date('2026-11-28T00:00:00.000Z'),
      _count: { members: 2 },
    });
    prismaMock.channelMember.findUnique.mockResolvedValue({
      id: 'cm-1',
      channelId,
      memberId,
      lastReadAt: new Date('2026-11-28T00:00:00.000Z'),
      joinedAt: new Date('2026-11-28T00:00:00.000Z'),
    });
    prismaMock.channelMember.findMany.mockResolvedValue([]);
    prismaMock.message.count.mockResolvedValue(0);
    prismaMock.message.findFirst.mockResolvedValue(null);

    const dm = await createOrGetDirectMessage(workspaceId, memberId, {
      memberIds: [otherMemberId],
    });

    expect(dm.id).toBe(channelId);
    expect(prismaMock.channel.create).not.toHaveBeenCalled();
  });

  it('updateChannel prevents archiving #general and rejects unauthorized members', async () => {
    prismaMock.channel.findFirst.mockResolvedValue({
      id: channelId,
      workspaceId,
      slug: 'general',
      type: CHANNEL_TYPES.PUBLIC,
      createdById: otherMemberId,
      team: null,
      _count: { members: 5 },
    });
    prismaMock.channelMember.findUnique.mockResolvedValue({ id: 'cm-1' });

    await expect(
      updateChannel(workspaceId, channelId, memberId, false, { topic: 'Nope' }),
    ).rejects.toThrow(ForbiddenError);

    await expect(
      updateChannel(workspaceId, channelId, otherMemberId, true, { isArchived: true }),
    ).rejects.toThrow(BadRequestError);
  });

  it('softDeleteChannel and removeChannelMember protect #general', async () => {
    prismaMock.channel.findFirst.mockResolvedValue({
      id: channelId,
      workspaceId,
      slug: 'general',
      type: CHANNEL_TYPES.PUBLIC,
      createdById: memberId,
      team: null,
      _count: { members: 5 },
    });
    prismaMock.channelMember.findUnique.mockResolvedValue({ id: 'cm-1' });

    await expect(softDeleteChannel(workspaceId, channelId, memberId, true)).rejects.toThrow(
      BadRequestError,
    );
    await expect(
      removeChannelMember(workspaceId, channelId, memberId, true, memberId),
    ).rejects.toThrow(BadRequestError);
  });
});
