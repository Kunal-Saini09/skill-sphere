'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSocket } from '@/context/SocketProvider';
import { getChatRoute } from '@/lib/chatRole';

/**
 * Drop this into your existing navbar, e.g.:
 *
 *   <ChatNavIcon currentUserId={user.id} role={user.role} />
 *
 * Shows a message-bubble icon with a badge for total unread messages, and
 * links to /chat. Works for both roles — you only strictly need it for the
 * freelancer navbar per your spec, but it's generic.
 */
export default function ChatNavIcon({ currentUserId, role }) {
  const { socket } = useSocket();
  const [unreadTotal, setUnreadTotal] = useState(0);

  const refreshUnread = async () => {
    const res = await fetch(`/api/conversations?userId=${currentUserId}&role=${role}`);
    const data = await res.json();
    const total = (data.contacts || []).reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    setUnreadTotal(() => total);
  };


  useEffect(() => {
    if (!currentUserId) return;

    // Use a microtask to avoid calling setState during the same synchronous
    // effect flush that React is analyzing.
    queueMicrotask(() => {
      refreshUnread().catch(() => {
        // ignore
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId, role]);



  useEffect(() => {
    const s = socket.current;
    if (!s) return;
    const bump = () => refreshUnread();
    s.on('receive_message', bump);
    s.on('messages_read', bump);
    return () => {
      s.off('receive_message', bump);
      s.off('messages_read', bump);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  return (
    <Link href={getChatRoute(role)} className="relative inline-flex items-center justify-center p-2 hover:opacity-80">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="w-6 h-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
      {unreadTotal > 0 && (
        <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] leading-none rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
          {unreadTotal > 99 ? '99+' : unreadTotal}
        </span>
      )}
    </Link>
  );
}
