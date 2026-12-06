import { CHANNEL_TYPES, SOCKET_EVENTS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    user: {
      findUnique: vi.fn(),
    },
    member: {
      findFirst: vi.fn(),
    },
    channel: {
      findFirst: vi.fn(),
    },
    channelMember: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import {
  attachChatSocketHandlers,
  authenticateSocketHandshake,
  PresenceTracker,
  type ChatSocketInstance,
} from './index.js';

function createFakeSocket(id = 'socket-1'): {
  socket: ChatSocketInstance;
  listeners: Map<string, (...args: unknown[]) => void>;
  joinedRooms: Set<string>;
  toEmitMock: ReturnType<typeof vi.fn>;
} {
  const listeners = new Map<string, (...args: unknown[]) => void>();
  const joinedRooms = new Set<string>();
  const toEmitMock = vi.fn();

  const socket: ChatSocketInstance = {
    id,
    handshake: { auth: {}, headers: {} },
    data: {},
    join: vi.fn((room: string) => {
      joinedRooms.add(room);
    }),
    leave: vi.fn((room: string) => {
      joinedRooms.delete(room);
    }),
    to: vi.fn(() => ({ emit: toEmitMock })),
    on: vi.fn((event: string, listener: (...args: unknown[]) => void) => {
      listeners.set(event, listener);
    }),
    disconnect: vi.fn(),
  };

  return { socket, listeners, joinedRooms, toEmitMock };
}

describe('socket handshake authentication & chat handlers', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const channelId = '550e8400-e29b-41d4-a716-446655440010';
  const memberId = '550e8400-e29b-41d4-a716-446655440020';
  const userId = '550e8400-e29b-41d4-a716-446655440099';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('authenticateSocketHandshake rejects missing token and authenticates valid synced users', async () => {
    const fake = createFakeSocket();
    const verifier = {
      verify: vi.fn().mockResolvedValue({ clerkId: 'clerk-1' }),
    };

    await expect(authenticateSocketHandshake(fake.socket, verifier)).rejects.toThrow(
      'Authentication required',
    );

    fake.socket.handshake.auth = { token: 'valid-jwt' };
    prismaMock.user.findUnique.mockResolvedValue({
      id: userId,
      clerkId: 'clerk-1',
      email: 'alice@example.com',
    });

    const auth = await authenticateSocketHandshake(fake.socket, verifier);
    expect(auth).toEqual({
      userId,
      clerkId: 'clerk-1',
      email: 'alice@example.com',
    });
    expect(fake.socket.data.auth).toEqual(auth);
  });

  it('workspace:join tracks online presence and emits presence:update', async () => {
    const fake = createFakeSocket('socket-a');
    fake.socket.data.auth = { userId, clerkId: 'clerk-1', email: 'alice@example.com' };
    const ioEmitMock = vi.fn();
    const broadcaster = { to: vi.fn(() => ({ emit: ioEmitMock })) };
    const presence = new PresenceTracker();

    prismaMock.member.findFirst.mockResolvedValue({
      id: memberId,
      user: { firstName: 'Alice', lastName: null, email: 'alice@example.com' },
    });

    attachChatSocketHandlers(broadcaster, fake.socket, presence);
    expect(fake.joinedRooms.has(`user:${userId}`)).toBe(true);

    fake.listeners.get(SOCKET_EVENTS.WORKSPACE_JOIN)?.({ workspaceId });

    await vi.waitFor(() => {
      expect(fake.joinedRooms.has(`workspace:${workspaceId}`)).toBe(true);
    });

    expect(ioEmitMock).toHaveBeenCalledWith(SOCKET_EVENTS.PRESENCE_UPDATE, {
      workspaceId,
      onlineMemberIds: [memberId],
    });

    fake.listeners.get('disconnect')?.();
    expect(ioEmitMock).toHaveBeenCalledWith(SOCKET_EVENTS.PRESENCE_UPDATE, {
      workspaceId,
      onlineMemberIds: [],
    });
  });

  it('channel:join enforces private channel membership and broadcasts typing events when joined', async () => {
    const fake = createFakeSocket('socket-b');
    fake.socket.data.auth = { userId, clerkId: 'clerk-1', email: 'alice@example.com' };
    const broadcaster = { to: vi.fn(() => ({ emit: vi.fn() })) };
    const presence = new PresenceTracker();

    attachChatSocketHandlers(broadcaster, fake.socket, presence);

    // Private channel without membership must NOT join room
    prismaMock.channel.findFirst.mockResolvedValueOnce({
      id: channelId,
      workspaceId,
      type: CHANNEL_TYPES.PRIVATE,
    });
    prismaMock.member.findFirst.mockResolvedValueOnce({
      id: memberId,
      user: { firstName: 'Alice', lastName: null, email: 'alice@example.com' },
    });
    prismaMock.channelMember.findUnique.mockResolvedValueOnce(null);

    fake.listeners.get(SOCKET_EVENTS.CHANNEL_JOIN)?.({ channelId });

    await vi.waitFor(() => {
      expect(prismaMock.channelMember.findUnique).toHaveBeenCalledTimes(1);
    });
    expect(fake.joinedRooms.has(`channel:${channelId}`)).toBe(false);

    // Public channel allows join and relays typing events
    prismaMock.channel.findFirst.mockResolvedValueOnce({
      id: channelId,
      workspaceId,
      type: CHANNEL_TYPES.PUBLIC,
    });
    prismaMock.member.findFirst.mockResolvedValueOnce({
      id: memberId,
      user: { firstName: 'Alice', lastName: null, email: 'alice@example.com' },
    });

    fake.listeners.get(SOCKET_EVENTS.CHANNEL_JOIN)?.({ channelId });

    await vi.waitFor(() => {
      expect(fake.joinedRooms.has(`channel:${channelId}`)).toBe(true);
    });

    fake.listeners.get(SOCKET_EVENTS.TYPING_START)?.({ channelId });
    expect(fake.toEmitMock).toHaveBeenCalledWith(SOCKET_EVENTS.TYPING_START, {
      channelId,
      memberId,
      memberName: 'Alice',
    });
  });
});
