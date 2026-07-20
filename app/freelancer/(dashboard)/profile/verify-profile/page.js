'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';

export default function VerifyProfilePage() {
    const { data: session, status } = useSession();
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (status === 'loading') return;
        if (!session?.user?.email) {
            // avoid react-hooks/set-state-in-effect warning by deferring state update
            setTimeout(() => setError(''), 0);
        }
    }, [session, status]);

    async function verify() {
        setLoading(true);
        setError('');
        setMessage('');

        try {
            const username = session.user.email.split('@')[0].toLowerCase();
            const res = await fetch(`/api/profile/${username}/verify`, {
                method: 'PUT',
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || data.message || 'Verification failed');
            setMessage('Profile verification updated. Refresh the profile page to see the badge.');
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="bg-white text-black min-h-screen px-6 py-12">
            <div className="mx-auto max-w-3xl space-y-6">
                <h1 className="text-3xl font-semibold">Verify your profile</h1>
                <p className="text-ink/70">
                    This updates the verification badge on your public profile.
                </p>

                <button
                    onClick={verify}
                    disabled={loading || status === 'loading' || !session}
                    className="rounded-xl bg-teal text-paper px-5 py-3 font-mono text-sm disabled:opacity-50"
                >
                    {loading ? 'Updating…' : 'Verify profile'}
                </button>

                {message && <p className="text-green-700">{message}</p>}
                {error && <p className="text-red-700">{error}</p>}
            </div>
        </div>
    );
}


