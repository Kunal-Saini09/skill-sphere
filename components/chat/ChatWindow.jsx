'use client';

import { useEffect, useRef, useState } from 'react';
import { useSocket } from '@/context/SocketProvider';

// Socket.IO server expects:
//  - send_message { conversationId, senderId, receiverId, text }
export default function ChatWindow({ conversationId, currentUserId, otherUser }) {
    const { socket } = useSocket();
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [otherTyping, setOtherTyping] = useState(false);
    const [loading, setLoading] = useState(true);
    const bottomRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    const activeConversationId = conversationId;

    useEffect(() => {
        if (!activeConversationId) return;

        const s = socket.current;
        let cancelled = false;

        queueMicrotask(() => {
            setLoading(true);
            setMessages([]);
        });

        // Use role-agnostic component behavior: prefer client route for "client" UI,
        // otherwise fall back to freelancer route.
        // NOTE: This component does not currently receive role; it keeps the old behavior
        // by always using /api/messages. The role-specific pages should use
        // ChatWindowClient/ChatWindowFreelancer.
        fetch(`/api/messages?conversationId=${activeConversationId}&page=1&limit=30`, {
            cache: 'no-store',
        })
            .then((res) => res.json())
            .then((data) => {
                if (!cancelled) {
                    setMessages(data.messages || []);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (!cancelled) setLoading(false);
            });

        s?.emit('join_conversation', activeConversationId);
        if (currentUserId) s?.emit('mark_read', { conversationId: activeConversationId, userId: currentUserId });

        return () => {
            cancelled = true;
            s?.emit('leave_conversation', activeConversationId);
        };
    }, [activeConversationId, currentUserId, socket]);

    useEffect(() => {
        const s = socket.current;
        if (!s) return;

        const handleReceive = (message) => {
            if (String(message.conversationId) !== String(activeConversationId)) return;
            setMessages((prev) => [...prev, message]);

            // mark read when receiver is current user
            if (String(message.receiverId) === String(currentUserId)) {
                s.emit('mark_read', { conversationId: activeConversationId, userId: currentUserId });
            }
        };

        const handleTyping = ({ conversationId: cid, userId }) => {
            if (String(cid) === String(activeConversationId) && String(userId) !== String(currentUserId)) {
                setOtherTyping(true);
            }
        };

        const handleStopTyping = ({ conversationId: cid }) => {
            if (String(cid) === String(activeConversationId)) setOtherTyping(false);
        };

        s.on('receive_message', handleReceive);
        s.on('typing', handleTyping);
        s.on('stop_typing', handleStopTyping);

        return () => {
            s.off('receive_message', handleReceive);
            s.off('typing', handleTyping);
            s.off('stop_typing', handleStopTyping);
        };
    }, [socket, activeConversationId, currentUserId]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, otherTyping]);

    const handleSend = () => {
        const trimmed = text.trim();
        if (!trimmed || !activeConversationId || !otherUser?.userId) return;

        const s = socket.current;
        const receiverId = otherUser.userId;

        // optimistic
        const optimisticId = `temp-${Date.now()}`;
        const optimisticMessage = {
            _id: optimisticId,
            conversationId: activeConversationId,
            senderId: currentUserId,
            receiverId,
            text: trimmed,
            createdAt: new Date().toISOString(),
            read: false,
        };
        setMessages((prev) => [...prev, optimisticMessage]);
        setText('');

        s?.emit('stop_typing', { conversationId: activeConversationId, userId: currentUserId });

        s?.emit(
            'send_message',
            { conversationId: activeConversationId, senderId: currentUserId, receiverId, text: trimmed },
            (ack) => {
                if (!ack?.ok) {
                    setMessages((prev) => prev.filter((m) => m._id !== optimisticId));
                    return;
                }
                setMessages((prev) => prev.map((m) => (m._id === optimisticId ? ack.message : m)));
            }
        );
    };

    const handleTypingInput = (val) => {
        setText(val);
        const s = socket.current;
        if (!s || !activeConversationId) return;

        s.emit('typing', { conversationId: activeConversationId, userId: currentUserId });
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            s.emit('stop_typing', { conversationId: activeConversationId, userId: currentUserId });
        }, 1500);
    };

    if (!otherUser) {
        return (
            <div className="flex-1 flex items-center justify-center text-gray-400">Select a conversation to start chatting</div>
        );
    }

    return (
        <div className="flex-1 flex flex-col h-full">
            <div className="flex items-center gap-3 p-3 border-b">
                <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                    {otherUser.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={otherUser.avatar} alt={otherUser.name} className="w-full h-full object-cover" />
                    ) : (
                        <span className="text-gray-500 font-medium">{otherUser.name?.[0]?.toUpperCase()}</span>
                    )}
                </div>
                <div>
                    <p className="font-medium text-sm">{otherUser.name}</p>
                    {otherTyping && <p className="text-xs text-blue-600">typing…</p>}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-gray-50">
                {loading ? (
                    <div className="text-center text-sm text-gray-400">Loading messages…</div>
                ) : (
                    messages.map((m) => {
                        const isMine = String(m.senderId) === String(currentUserId);
                        return (
                            <div key={m._id || m.createdAt} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                                <div
                                    className={`max-w-[70%] rounded-2xl px-4 py-2 text-sm ${isMine ? 'bg-blue-500 text-white rounded-br-sm' : 'bg-white border rounded-bl-sm'
                                        }`}
                                >
                                    <p>{m.text}</p>
                                    <p className={`text-[10px] mt-1 ${isMine ? 'text-blue-100' : 'text-gray-400'}`}>
                                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </div>

            <div className="p-3 border-t flex gap-2">
                <input
                    value={text}
                    onChange={(e) => handleTypingInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Type a message"
                    className="flex-1 border rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-400"
                />
                <button
                    onClick={handleSend}
                    className="bg-blue-500 text-white rounded-full px-5 py-2 text-sm font-medium hover:bg-blue-600 transition-colors"
                >
                    Send
                </button>
            </div>
        </div>
    );
}
