import { type Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import { CHANNEL_TYPES, SOCKET_EVENTS, type AuthContext } from '../shared/index.js';
import { Redis } from 'ioredis';
import { Server, type Socket } from 'socket.io';
import { z } from 'zod';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { clerkTokenVerifier, type TokenVerifier } from '../lib/clerk.js';
import { prisma } from '../lib/prisma.js';
import { formatDbUserName } from '../services/channel.service.js';
import { setSocketServer, type SocketRoomBroadcaster } from './emitter.js';

export interface JoinedChannelContext {
  workspaceId: string;
  memberId: string;
  memberName: string;
}

export interface ChatSocketData {
  auth?: AuthContext;
  joinedWorkspaces?: Map<string, { memberId: string; memberName: string }>;
  joinedChannels?: Map<string, JoinedChannelContext>;
}

const workspaceJoinSchema = z.object({
  workspaceId: z.string().uuid(),
});

const channelEventSchema = z.object({
  channelId: z.string().uuid(),
});

export interface SocketServerDeps {
  verifier?: TokenVerifier;
}

export interface ChatSocketInstance {
  id: string;
  handshake: {
    auth?: unknown;
    headers: { authorization?: string };
  };
  data: ChatSocketData;
  join: (room: string) => Promise<void> | void;
  leave: (room: string) => Promise<void> | void;
  to: (room: string) => { emit: (event: string, payload: unknown) => unknown };
  on: (event: string, listener: (...args: unknown[]) => void) => unknown;
  disconnect: (close?: boolean) => unknown;
}

export class PresenceTracker {
  private readonly workspacePresence = new Map<string, Map<string, Set<string>>>();

  getOnlineMemberIds(workspaceId: string): string[] {
    const memberMap = this.workspacePresence.get(workspaceId);
    return memberMap ? Array.from(memberMap.keys()) : [];
  }

  trackMemberOnline(workspaceId: string, memberId: string, socketId: string): void {
    let memberMap = this.workspacePresence.get(workspaceId);
    if (!memberMap) {
      memberMap = new Map();
      this.workspacePresence.set(workspaceId, memberMap);
    }
    let sockets = memberMap.get(memberId);
    if (!sockets) {
      sockets = new Set();
      memberMap.set(memberId, sockets);
    }
    sockets.add(socketId);
  }

  untrackMemberSocket(workspaceId: string, memberId: string, socketId: string): boolean {
    const memberMap = this.workspacePresence.get(workspaceId);
    if (!memberMap) {
      return false;
    }
    const sockets = memberMap.get(memberId);
    if (!sockets) {
      return false;
    }
    sockets.delete(socketId);
    if (sockets.size === 0) {
      memberMap.delete(memberId);
      if (memberMap.size === 0) {
        this.workspacePresence.delete(workspaceId);
      }
      return true;
    }
    return false;
  }
}

export async function authenticateSocketHandshake(
  socket: Pick<ChatSocketInstance, 'handshake' | 'data'>,
  verifier: TokenVerifier,
): Promise<AuthContext> {
  const authPayload = socket.handshake.auth as { token?: unknown } | undefined;
  const rawToken =
    typeof authPayload?.token === 'string'
      ? authPayload.token
      : socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

  if (!rawToken) {
    throw new Error('Authentication required');
  }

  const claims = await verifier.verify(rawToken);
  const user = await prisma.user.findUnique({ where: { clerkId: claims.clerkId } });
  if (!user) {
    throw new Error('User profile not synchronized');
  }

  const auth: AuthContext = {
    userId: user.id,
    clerkId: user.clerkId,
    email: user.email,
  };
  socket.data.auth = auth;
  return auth;
}

export function attachChatSocketHandlers(
  io: SocketRoomBroadcaster,
  socket: ChatSocketInstance,
  presence: PresenceTracker,
): void {
  const auth = socket.data.auth;
  if (!auth) {
    socket.disconnect(true);
    return;
  }

  socket.data.joinedWorkspaces = new Map();
  socket.data.joinedChannels = new Map();
  void socket.join(`user:${auth.userId}`);

  socket.on(SOCKET_EVENTS.WORKSPACE_JOIN, (payload: unknown) => {
    void (async () => {
      const parsed = workspaceJoinSchema.safeParse(payload);
      if (!parsed.success) {
        return;
      }

      const { workspaceId } = parsed.data;
      const member = await prisma.member.findFirst({
        where: {
          workspaceId,
          userId: auth.userId,
          deletedAt: null,
          workspace: { deletedAt: null },
        },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      });

      if (!member) {
        return;
      }

      await socket.join(`workspace:${workspaceId}`);
      socket.data.joinedWorkspaces?.set(workspaceId, {
        memberId: member.id,
        memberName: formatDbUserName(member.user),
      });
      presence.trackMemberOnline(workspaceId, member.id, socket.id);

      io.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
        workspaceId,
        onlineMemberIds: presence.getOnlineMemberIds(workspaceId),
      });
    })();
  });

  socket.on(SOCKET_EVENTS.CHANNEL_JOIN, (payload: unknown) => {
    void (async () => {
      const parsed = channelEventSchema.safeParse(payload);
      if (!parsed.success) {
        return;
      }

      const { channelId } = parsed.data;
      const channel = await prisma.channel.findFirst({
        where: {
          id: channelId,
          deletedAt: null,
          workspace: { deletedAt: null },
        },
        select: {
          id: true,
          workspaceId: true,
          type: true,
        },
      });

      if (!channel) {
        return;
      }

      const member = await prisma.member.findFirst({
        where: {
          workspaceId: channel.workspaceId,
          userId: auth.userId,
          deletedAt: null,
        },
        include: {
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      });

      if (!member) {
        return;
      }

      if (channel.type !== CHANNEL_TYPES.PUBLIC) {
        const membership = await prisma.channelMember.findUnique({
          where: {
            channelId_memberId: {
              channelId: channel.id,
              memberId: member.id,
            },
          },
          select: { id: true },
        });
        if (!membership) {
          return;
        }
      }

      await socket.join(`channel:${channel.id}`);
      socket.data.joinedChannels?.set(channel.id, {
        workspaceId: channel.workspaceId,
        memberId: member.id,
        memberName: formatDbUserName(member.user),
      });
    })();
  });

  socket.on(SOCKET_EVENTS.CHANNEL_LEAVE, (payload: unknown) => {
    const parsed = channelEventSchema.safeParse(payload);
    if (!parsed.success) {
      return;
    }
    const { channelId } = parsed.data;
    void socket.leave(`channel:${channelId}`);
    socket.data.joinedChannels?.delete(channelId);
  });

  socket.on(SOCKET_EVENTS.TYPING_START, (payload: unknown) => {
    const parsed = channelEventSchema.safeParse(payload);
    if (!parsed.success) {
      return;
    }
    const ctx = socket.data.joinedChannels?.get(parsed.data.channelId);
    if (!ctx) {
      return;
    }

    socket.to(`channel:${parsed.data.channelId}`).emit(SOCKET_EVENTS.TYPING_START, {
      channelId: parsed.data.channelId,
      memberId: ctx.memberId,
      memberName: ctx.memberName,
    });
  });

  socket.on(SOCKET_EVENTS.TYPING_STOP, (payload: unknown) => {
    const parsed = channelEventSchema.safeParse(payload);
    if (!parsed.success) {
      return;
    }
    const ctx = socket.data.joinedChannels?.get(parsed.data.channelId);
    if (!ctx) {
      return;
    }

    socket.to(`channel:${parsed.data.channelId}`).emit(SOCKET_EVENTS.TYPING_STOP, {
      channelId: parsed.data.channelId,
      memberId: ctx.memberId,
      memberName: ctx.memberName,
    });
  });

  socket.on('disconnect', () => {
    const joinedWorkspaces = socket.data.joinedWorkspaces;
    if (joinedWorkspaces) {
      for (const [workspaceId, info] of joinedWorkspaces.entries()) {
        const wentOffline = presence.untrackMemberSocket(workspaceId, info.memberId, socket.id);
        if (wentOffline) {
          io.to(`workspace:${workspaceId}`).emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
            workspaceId,
            onlineMemberIds: presence.getOnlineMemberIds(workspaceId),
          });
        }
      }
    }

    const joinedChannels = socket.data.joinedChannels;
    if (joinedChannels) {
      for (const [channelId, ctx] of joinedChannels.entries()) {
        socket.to(`channel:${channelId}`).emit(SOCKET_EVENTS.TYPING_STOP, {
          channelId,
          memberId: ctx.memberId,
          memberName: ctx.memberName,
        });
      }
    }
  });
}

export async function createSocketServer(
  httpServer: HttpServer,
  deps: SocketServerDeps = {},
): Promise<Server> {
  const verifier = deps.verifier ?? clerkTokenVerifier;

  const io = new Server(httpServer, {
    cors: {
      origin: env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
      credentials: true,
    },
  });

  if (env.REDIS_URL) {
    try {
      const pubClient = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 2 });
      const subClient = pubClient.duplicate();
      await Promise.all([pubClient.connect(), subClient.connect()]);
      io.adapter(createAdapter(pubClient, subClient));
      logger.info('Socket.io Redis adapter connected');
    } catch (error) {
      logger.warn({ err: error }, 'Redis unavailable; Socket.io using in-memory adapter');
    }
  }

  const presence = new PresenceTracker();

  io.use(
    (
      socket: Socket<
        Record<string, unknown>,
        Record<string, unknown>,
        Record<string, never>,
        ChatSocketData
      >,
      next,
    ) => {
      void authenticateSocketHandshake(socket as unknown as ChatSocketInstance, verifier)
        .then(() => {
          next();
        })
        .catch(() => {
          next(new Error('Invalid authentication token'));
        });
    },
  );

  io.on(
    'connection',
    (
      socket: Socket<
        Record<string, unknown>,
        Record<string, unknown>,
        Record<string, never>,
        ChatSocketData
      >,
    ) => {
      attachChatSocketHandlers(io, socket as unknown as ChatSocketInstance, presence);
    },
  );

  setSocketServer(io);
  return io;
}
