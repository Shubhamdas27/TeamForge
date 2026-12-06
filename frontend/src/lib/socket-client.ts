import { io, type Socket } from 'socket.io-client';
import { APP_CONFIG } from '@/constants';

let socketInstance: Socket | null = null;

export function getSocketClient(token?: string): Socket {
  if (!socketInstance) {
    socketInstance = io(APP_CONFIG.WS_URL, {
      autoConnect: false,
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
    });
  } else if (token) {
    socketInstance.auth = { token };
  }

  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
