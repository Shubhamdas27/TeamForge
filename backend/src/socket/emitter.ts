import type { Server } from 'socket.io';

export interface SocketRoomBroadcaster {
  to(room: string): {
    emit(event: string, payload: unknown): unknown;
  };
}

let activeServer: SocketRoomBroadcaster | null = null;

export function setSocketServer(io: Server | SocketRoomBroadcaster | null): void {
  activeServer = io;
}

export function getSocketServer(): SocketRoomBroadcaster | null {
  return activeServer;
}

export function emitToChannel(channelId: string, event: string, payload: unknown): void {
  activeServer?.to(`channel:${channelId}`).emit(event, payload);
}

export function emitToWorkspace(workspaceId: string, event: string, payload: unknown): void {
  activeServer?.to(`workspace:${workspaceId}`).emit(event, payload);
}

export function emitToUser(userId: string, event: string, payload: unknown): void {
  activeServer?.to(`user:${userId}`).emit(event, payload);
}
