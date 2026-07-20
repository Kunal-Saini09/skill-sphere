'use client';

import { useEffect, useState } from 'react';
import { useSocket } from '@/context/SocketProvider';
import ChatSidebarList from '@/components/chat/ChatSidebarList';


/**
 * Props:
 *  - currentUserId: logged-in user's id
 *  - role: 'client' | 'freelancer'
 *  - activeContactUserId: userId of the contact currently open (for highlight)
 *  - onSelectContact: (contact) => void  -- called with the full contact object
 */
export default function ChatSidebar({ currentUserId, role, activeContactUserId, onSelectContact }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { socket, onlineUserIds } = useSocket();


  const loadContacts = async () => {
    // Use role-specific conversation routes so caching can differ per side.
    const url =
      role === 'client'
        ? `/api/chat/client/conversations?userId=${currentUserId}`
        : `/api/chat/freelancer/conversations?userId=${currentUserId}`;

    const res = await fetch(url, {
      cache: 'no-store',
    });
    const data = await res.json();
    setContacts(data.contacts || []);
    setLoading(false);
  };


  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        await loadContacts();
      } catch (e) {
        // ignore; loadContacts already handles UI state
      }
    };
    // ensure ordering without microtask timing issues
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId, role]);




  useEffect(() => {
    const s = socket.current;
    if (!s) return;

    const handleReceive = (message) => {
      setContacts((prev) => {
        const otherUserId =
          String(message.senderId) === String(currentUserId) ? message.receiverId : message.senderId;

        return prev
          .map((c) =>
            String(c.userId) === String(otherUserId)
              ? {
                ...c,
                conversationId: message.conversationId,
                lastMessage: message.text,
                lastMessageAt: message.createdAt,
                unreadCount:
                  String(otherUserId) === String(activeContactUserId)
                    ? 0
                    : (c.unreadCount || 0) + (String(message.receiverId) === String(currentUserId) ? 1 : 0),
              }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      });
    };

    s.on('receive_message', handleReceive);
    return () => s.off('receive_message', handleReceive);
  }, [socket, currentUserId, activeContactUserId]);

  const handleClick = async (contact) => {
    let conversationId = contact.conversationId;

    if (!conversationId) {
      const clientId = role === 'client' ? currentUserId : contact.userId;
      const freelancerId = role === 'client' ? contact.userId : currentUserId;

      // Hard guard: never call /api/conversations with null participants.
      if (!clientId || !freelancerId) {
        console.error('[ChatSidebar] Missing clientId/freelancerId', { role, clientId, freelancerId, contact });
        return;
      }

      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId, freelancerId }),
      });

      const data = await res.json();

      // Be resilient to response shape differences.
      conversationId =
        data?.conversation?._id ||
        data?.conversationId ||
        data?._id ||
        null;

      // If we still don't have an id, re-fetch the conversations list
      // and pick the freshly created conversation from it.
      if (!conversationId) {
        const url =
          role === 'client'
            ? `/api/chat/client/conversations?userId=${currentUserId}`
            : `/api/chat/freelancer/conversations?userId=${currentUserId}`;

        const listRes = await fetch(url, { cache: 'no-store' });
        const listData = await listRes.json();
        const updated = (listData?.contacts || []).find(
          (c) => String(c.userId) === String(contact.userId)
        );
        conversationId = updated?.conversationId || null;
      }
    }

    onSelectContact({ ...contact, conversationId });
  };

  // search removed (per request)


  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b" />


      <div className="flex-1 overflow-y-auto">
        <ChatSidebarList
          contacts={contacts}

          loading={loading}
          onSelectContact={handleClick}
          activeContactUserId={activeContactUserId}
          onlineUserIds={onlineUserIds}
        />
      </div>
    </div>
  );
}

