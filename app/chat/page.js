'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { getRedirectChatRoute } from '@/lib/chatRole';

export default function ChatPage() {
  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status !== 'authenticated') return;
    const targetRoute = getRedirectChatRoute(session?.user?.role);
    router.replace(targetRoute);
  }, [router, session?.user?.role, status]);

  if (status === 'loading') {
    return <div className="p-6 text-sm text-gray-500">Loading chat…</div>;
  }

  if (status === 'unauthenticated') {
    return <div className="p-6 text-sm text-red-600">You must be logged in to view chat.</div>;
  }

  return <div className="p-6 text-sm text-gray-500">Redirecting to your chat view…</div>;
}





