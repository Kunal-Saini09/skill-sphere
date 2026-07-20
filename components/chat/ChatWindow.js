'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useSocket } from '@/context/SocketProvider';

/**
 * Props:
 *  - currentUserId: logged-in user's id
 *  - contact: { userId, name, avatar, conversationId }  -- the open chat
 *
 * Switching `contact` (by clicking a different sidebar entry) does NOT
 * reconnect the socket. It only:
 *   1. leaves the old conversation room / joins the new one (for typing)
 *   2. reloads message history for the new conversationId
 *   3. marks the new conversation's messages as read
 * The underlying socket connection from SocketProvider never drops.
 */
export default function ChatWindow({ currentUserId, contact }) {
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [otherTyping, setOtherTyping] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const conversationId = contact?.conversationId;

  // Load history + join room whenever the active conversation changes.
  useEffect(() => {
    if (!conversationId) return;
    const s = socket.current;
    let cancelled = false;

    // Avoid calling setState directly inside an effect body
    queueMicrotask(() => {
      setLoading(true);
      setMessages([]);
    });


    fetch(`/api/messages?conversationId=${conversationId}&page=1&limit=30`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setMessages(data.messages || []);
          setLoading(false);
        }
      });

    s?.emit('join_conversation', conversationId);
    s?.emit('mark_read', { conversationId, userId: currentUserId });

    return () => {
      cancelled = true;
      s?.emit('leave_conversation', conversationId);
    };
  }, [conversationId, currentUserId, socket]);

  // Listen for live incoming messages / typing / read-receipts.
  useEffect(() => {
    const s = socket.current;
    if (!s) return;

    const handleReceive = (message) => {
      if (String(message.conversationId) !== String(conversationId)) return;
      setMessages((prev) => [...prev, message]);
      // If it's their message arriving while we have the chat open, mark read.
      if (String(message.receiverId) === String(currentUserId)) {
        s.emit('mark_read', { conversationId, userId: currentUserId });
      }
    };

    const handleTyping = ({ conversationId: cid, userId }) => {
      if (String(cid) === String(conversationId) && String(userId) !== String(currentUserId)) {
        setOtherTyping(true);
      }
    };

    const handleStopTyping = ({ conversationId: cid }) => {
      if (String(cid) === String(conversationId)) setOtherTyping(false);
    };

    s.on('receive_message', handleReceive);
    s.on('typing', handleTyping);
    s.on('stop_typing', handleStopTyping);

    return () => {
      s.off('receive_message', handleReceive);
      s.off('typing', handleTyping);
      s.off('stop_typing', handleStopTyping);
    };
  }, [socket, conversationId, currentUserId]);

  const didInitialScrollRef = useRef(false);

  // When switching conversations, avoid any smooth scroll until messages have been loaded.
  useEffect(() => {
    didInitialScrollRef.current = false;
  }, [conversationId]);

  // Also avoid scrollIntoView while socket is connecting/connecting-state flickers.
  // This component doesn't expose `connected`, so only rely on the reset gate.
  useEffect(() => {
    if (!bottomRef.current) return;
    if (loading) return;
    if (!messages || messages.length === 0) return;

    // IMPORTANT: never use smooth for this wrapper (ChatWindow). The upstream
    // upward jump still happens even after loading due to socket late events.
    // Auto (instant) prevents the visual movement.
    bottomRef.current.scrollIntoView({ behavior: 'auto' });
    didInitialScrollRef.current = true;
  }, [messages, otherTyping, loading]);



  // Note: avoid manual memoization to satisfy React Compiler.
  const handleSend = () => {
    const trimmed = text.trim();

    if (!trimmed || !conversationId) return;
    const s = socket.current;

    const optimisticId = `temp-${Date.now()}`;
    const optimisticMessage = {
      _id: optimisticId,
      conversationId,
      senderId: currentUserId,
      receiverId: contact.userId,
      text: trimmed,
      createdAt: new Date().toISOString(),
      read: false,
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    setText('');
    s?.emit('stop_typing', { conversationId, userId: currentUserId });

    s?.emit(
      'send_message',
      { conversationId, senderId: currentUserId, receiverId: contact.userId, text: trimmed },
      (ack) => {
        if (!ack?.ok) {
          // Roll back on failure.
          setMessages((prev) => prev.filter((m) => m._id !== optimisticId));
          return;
        }
        // Replace optimistic message with the server-confirmed one.
        setMessages((prev) =>
          prev.map((m) => (m._id === optimisticId ? ack.message : m))
        );
      }
    );
  };

  const handleTypingInput = (val) => {

    setText(val);
    const s = socket.current;
    if (!s || !conversationId) return;

    s.emit('typing', { conversationId, userId: currentUserId });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      s.emit('stop_typing', { conversationId, userId: currentUserId });
    }, 1500);
  };

  if (!contact) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        Select a conversation to start chatting
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-3 border-b">
        <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
          {contact.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contact.avatar} alt={contact.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-gray-500 font-medium">{contact.name?.[0]?.toUpperCase()}</span>
          )}
        </div>
        <div>
          <p className="font-medium text-sm">{contact.name}</p>
          {otherTyping && <p className="text-xs text-green-600">typing…</p>}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-gray-50">
        {loading ? (
          <div className="text-center text-sm text-gray-400">Loading messages…</div>
        ) : (
          messages.map((m) => {
            const isMine = String(m.senderId) === String(currentUserId);
            return (
              <div key={m._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${isMine ? 'bg-green-500 text-white rounded-br-sm' : 'bg-white border rounded-bl-sm'
                    }`}
                >
                  <p>{m.text}</p>
                  <p className={`text-[10px] mt-1 ${isMine ? 'text-green-100' : 'text-gray-400'}`}>
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t flex gap-2">
        <input
          value={text}
          onChange={(e) => handleTypingInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message"
          className="flex-1 border rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-green-400"
        />
        <button
          onClick={handleSend}
          className="bg-green-500 text-white rounded-full px-5 py-2 text-sm font-medium hover:bg-green-600 transition-colors"
        >
          Send
        </button>
      </div>
    </div>
  );
}
