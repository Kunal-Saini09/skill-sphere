'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

/**
 * Wrap your app (e.g. in app/layout.jsx) with:
 *
 *   <SocketProvider userId={currentUser.id}>
 *     {children}
 *   </SocketProvider>
 *
 * This opens ONE socket connection for the entire session. Switching between
 * chats does NOT reconnect the socket — it just changes which conversation
 * room you're subscribed to for typing indicators (see ChatWindow), while
 * the underlying connection (and your "always reachable" personal room)
 * stays alive the whole time. That's what makes switching contacts instant.
 */
export function SocketProvider({ userId, children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());

  useEffect(() => {
    if (!userId) return;

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, {
      // undefined origin = connect to same host the app is served from,
      // which is correct since server.js attaches Socket.io to the same
      // HTTP server as Next.js.
      withCredentials: true,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('register', userId);
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('presence_update', ({ userId: uid, online }) => {
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        if (online) next.add(String(uid));
        else next.delete(String(uid));
        return next;
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [userId]);

  return (
    <SocketContext.Provider value={{ socket: socketRef, connected, onlineUserIds }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within a SocketProvider');
  return ctx;
}
