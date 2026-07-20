import { io } from 'socket.io-client';

// This app mounts Socket.io on the same HTTP server as Next.js (server.js).
// Default to same-origin; only override via NEXT_PUBLIC_SOCKET_URL if needed.
const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || undefined;

let socket;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    // Diagnostics — check your browser console if the chat isn't working.
    socket.on('connect', () => {
      console.log('[socket-client] connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.error(
        '[socket-client] connection failed:',
        err.message,
        `\nMake sure the socket server is running at ${SOCKET_URL} and CLIENT_URL in its .env matches this app's origin.`
      );
    });

    socket.on('disconnect', (reason) => {
      console.log('[socket-client] disconnected:', reason);
    });
  }

  return socket;
}
