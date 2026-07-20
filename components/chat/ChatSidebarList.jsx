'use client';

import { useMemo } from 'react';

export default function ChatSidebarList({ contacts, loading, onSelectContact, activeContactUserId, onlineUserIds }) {
    const sorted = useMemo(() => contacts || [], [contacts]);

    if (loading) {
        return <div className="p-4 text-sm text-gray-400">Loading chats…</div>;
    }

    if (sorted.length === 0) {
        return (
            <div className="p-4 text-sm text-gray-400">No conversations found.</div>
        );
    }

    return (
        <div className="flex flex-col overflow-y-auto h-full divide-y divide-gray-100">
            {sorted.map((contact) => {
                const isActive = String(contact.userId) === String(activeContactUserId);
                const isOnline = onlineUserIds?.has(String(contact.userId));

                return (
                    <button
                        key={contact.conversationId ? `c-${String(contact.conversationId)}` : `u-${String(contact.userId)}-${String(contact.name)}`}
                        onClick={() => onSelectContact(contact)}
                        className={`flex items-center gap-3 p-3 text-left w-full transition-colors ${isActive ? 'bg-blue-50' : 'hover:bg-gray-50'
                            }`}
                    >
                        <div className="relative shrink-0">
                            <div className="w-11 h-11 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                {contact.avatar ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={contact.avatar} alt={contact.name} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-gray-500 font-medium">{contact.name?.[0]?.toUpperCase()}</span>
                                )}
                            </div>
                            {isOnline && (
                                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-baseline">
                                <p className="font-medium text-sm truncate">{contact.name}</p>
                                {contact.lastMessageAt && (
                                    <span className="text-xs text-gray-400 shrink-0 ml-2">
                                        {new Date(contact.lastMessageAt).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-gray-500 truncate">{contact.lastMessage || contact.title || 'Say hi 👋'}</p>
                        </div>

                        {contact.unreadCount > 0 && (
                            <span className="bg-blue-500 text-white text-xs rounded-full px-2 py-0.5 shrink-0">
                                {contact.unreadCount}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

