'use client';

import { useState } from 'react';
import ChatSidebar from '@/components/chat/ChatSidebar';
import ChatWindowFreelancer from '@/components/chat/ChatWindowFreelancer';

import { SocketProvider } from '@/context/SocketProvider';
import { normalizeChatRole } from '@/lib/chatRole';

import { useSession } from 'next-auth/react';

function FreelancerChatPageInner() {
    const { data: session, status } = useSession();
    const currentUserId = session?.user?.id;
    const role = normalizeChatRole(session?.user?.role || 'freelancer');

    const [activeContact, setActiveContact] = useState(null);

    if (status === 'loading') {
        return <div className="p-6 text-sm text-gray-500">Loading chat…</div>;
    }

    if (!currentUserId) {
        return <div className="p-6 text-sm text-red-600">You must be logged in to view chat.</div>;
    }

    return (
        <SocketProvider userId={currentUserId}>
            <div className="flex h-[calc(100vh-64px)] border rounded-lg overflow-hidden">
                <div className="w-full max-w-[320px] border-r bg-white">
                    <div className="p-3 border-b font-semibold text-sm">Clients</div>
                    <ChatSidebar
                        currentUserId={currentUserId}
                        role={'freelancer'}
                        activeContactUserId={activeContact?.userId}
                        onSelectContact={setActiveContact}
                    />
                </div>

                <ChatWindowFreelancer
                    conversationId={activeContact?.conversationId || null}
                    currentUserId={currentUserId}
                    otherUser={activeContact}
                />

            </div>
        </SocketProvider>
    );
}

export default function FreelancerChatPage() {
    return <FreelancerChatPageInner />;
}

