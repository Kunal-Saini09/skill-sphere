'use client';

import { useEffect, useRef, useState } from 'react';
import { useSocket } from '@/context/SocketProvider';

// Freelancer role chat window uses /api/chat/freelancer/messages
export default function ChatWindowFreelancer({ conversationId, currentUserId, otherUser }) {
    const { socket, connected } = useSocket();
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [otherTyping, setOtherTyping] = useState(false);
    const [loading, setLoading] = useState(true);
    const bottomRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    const upsertMessage = (message) => {
        if (!message) return;
        setMessages((prev) => {
            // If server sends duplicate events (or client receives same message
            // twice), de-dupe by _id.
            const messageId = message._id ? String(message._id) : null;

            if (messageId) {
                const existingIndex = prev.findIndex((item) => String(item._id) === messageId);
                if (existingIndex !== -1) {
                    const next = [...prev];
                    next[existingIndex] = { ...next[existingIndex], ...message };
                    return next;
                }
                return [...prev, message];
            }

            // Fallback: if we have no id, de-dupe by (conversationId, senderId, createdAt, text)
            const exists = prev.some(
                (item) =>
                    String(item.conversationId) === String(message.conversationId) &&
                    String(item.senderId) === String(message.senderId) &&
                    String(item.createdAt) === String(message.createdAt) &&
                    String(item.text) === String(message.text)
            );
            if (exists) return prev;

            return [...prev, message];
        });
    };

    useEffect(() => {
        if (!conversationId || !connected) return;

        const s = socket.current;
        let cancelled = false;

        queueMicrotask(() => {
            setLoading(true);
            setMessages([]);
        });

        fetch(`/api/chat/freelancer/messages?conversationId=${conversationId}&page=1&limit=30`, {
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

        s?.emit('join_conversation', conversationId);
        if (currentUserId) s?.emit('mark_read', { conversationId, userId: currentUserId });

        return () => {
            cancelled = true;
            s?.emit('leave_conversation', conversationId);
        };
    }, [conversationId, currentUserId, socket, connected]);

    useEffect(() => {
        const s = socket.current;
        if (!s || !connected) return;

        const handleReceive = (message) => {
            if (String(message.conversationId) !== String(conversationId)) return;
            upsertMessage(message);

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
    }, [socket, conversationId, currentUserId, connected]);

    const didInitialScrollRef = useRef(false);
    const scrollOnConversationChangeRef = useRef(false);

    // When conversationId changes, avoid any smooth scrolling until loading completes.
    useEffect(() => {
        didInitialScrollRef.current = false;
        scrollOnConversationChangeRef.current = true;
    }, [conversationId]);

    useEffect(() => {
        if (!bottomRef.current) return;
        if (loading) return;

        // Prevent any scroll jump caused by socket reconnection / late events.
        // Only scroll when the DOM actually has messages for this conversation.
        if (!messages || messages.length === 0) return;

        const behavior = didInitialScrollRef.current ? 'smooth' : 'auto';
        bottomRef.current.scrollIntoView({ behavior });

        didInitialScrollRef.current = true;
        scrollOnConversationChangeRef.current = false;
    }, [messages, otherTyping, loading]);




    const handleSend = () => {
        const trimmed = text.trim();
        if (!trimmed || !conversationId || !otherUser?.userId) return;

        const s = socket.current;
        const receiverId = otherUser.userId;

        const optimisticId = `temp-${Date.now()}`;
        const optimisticMessage = {
            _id: optimisticId,
            conversationId,
            senderId: currentUserId,
            receiverId,
            text: trimmed,
            createdAt: new Date().toISOString(),
            read: false,
        };

        upsertMessage(optimisticMessage);
        setText('');

        s?.emit('stop_typing', { conversationId, userId: currentUserId });

        s?.emit(
            'send_message',
            { conversationId, senderId: currentUserId, receiverId, text: trimmed },
            (ack) => {
                if (!ack?.ok) {
                    setMessages((prev) => prev.filter((m) => m._id !== optimisticId));
                    return;
                }
                setMessages((prev) => {
                    const existingIndex = prev.findIndex((m) => String(m._id) === String(optimisticId));
                    if (existingIndex === -1) {
                        return [...prev, ack.message];
                    }
                    const next = [...prev];
                    next[existingIndex] = ack.message;
                    return next;
                });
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

    if (!otherUser) {
        return <div className="flex-1 flex items-center justify-center text-gray-400">Select a conversation to start chatting</div>;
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
                    messages.map((m, idx) => {
                        const isMine = String(m.senderId) === String(currentUserId);
                        // Force uniqueness: messages can be upserted/merged so _id can collide
                        // temporarily during optimistic updates + socket receive.
                        const key = `${idx}_${m._id || 'noid'}_${m.createdAt || 'nocreated'}`;
                        return (
                            <div key={key} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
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

