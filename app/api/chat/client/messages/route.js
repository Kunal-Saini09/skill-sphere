import { NextResponse } from 'next/server';

import dbConnect from '@/lib/dbConnect';
import Message from '@/models/Message';
import Conversation from '@/models/Conversation';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';

// GET /api/chat/client/messages?conversationId=<id>&page=1&limit=30
// Client side chat messages: keep them fresh (no-store)
export async function GET(request) {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '30', 10);

    if (!conversationId) {
        return NextResponse.json({ error: 'conversationId is required' }, { status: 400 });
    }

    try {
        // AuthZ: only participants can read messages
        const session = await getServerSession(authOptions);
        const currentUserId = session?.user?.id ? String(session.user.id) : null;

        if (!currentUserId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const convo = await Conversation.findById(conversationId).lean();
        if (!convo) {
            return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
        }

        const isParticipant =
            String(convo.clientId) === currentUserId ||
            String(convo.freelancerId) === currentUserId;

        if (!isParticipant) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const skip = (page - 1) * limit;

        const messages = await Message.find({ conversationId })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        messages.reverse();

        const total = await Message.countDocuments({ conversationId });

        return NextResponse.json({
            messages,
            hasMore: skip + messages.length < total,
        });
    } catch (err) {
        console.error('GET /api/chat/client/messages error:', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}

export const dynamic = 'force-dynamic';


