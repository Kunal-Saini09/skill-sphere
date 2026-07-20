'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Compatibility re-export.
 *
 * Some pages import StartChatButton from `@/components/StartChatButton`.
 * The actual component lives at `@/components/profile/StartChatButton`.
 */
export default function StartChatButton({ projectId, clientId, freelancerId, label = 'Chat' }) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    async function startChat() {
        try {
            setLoading(true);
            const res = await fetch('/api/conversations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ projectId, clientId, freelancerId }),
            });
            const data = await res.json();

            if (!res.ok) throw new Error(data.error || 'Failed to start chat');

            router.push(`/chat/${data.conversation._id}`);
        } catch (err) {
            console.error(err);
            alert('Could not start chat. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <button
            onClick={startChat}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50"
        >
            {loading ? 'Opening…' : label}
        </button>
    );
}

