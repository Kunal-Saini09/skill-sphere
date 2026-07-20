import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Conversation from '@/models/Conversation';
import mongoose from 'mongoose';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';

// Freelancer sidebar: list clients for the logged-in freelancer.
// Robust approach: derive participants from Conversation docs.

const UserFallbackSchema = new mongoose.Schema({}, { strict: false });
const User =
    mongoose.models.User || mongoose.model('User', UserFallbackSchema, 'users');

export async function GET(request) {
    const url = new URL(request.url);
    const searchParams = url.searchParams;
    await dbConnect();

    try {
        const session = await getServerSession(authOptions);
        const sessionUserId = session?.user?.id ? String(session.user.id) : null;

        const userIdFromQuery = searchParams.get('userId') ? String(searchParams.get('userId')) : null;
        const userId = userIdFromQuery || sessionUserId;

        if (!sessionUserId || !userId || String(userId) !== String(sessionUserId)) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // Build a full list of possible clients even if no Conversation exists yet.
        const allClients = await User.find({ role: 'teacher' })
            .select('_id name avatar title')
            .lean();

        // Load existing conversations (to attach conversationId/lastMessage/unreadCount).
        const conversations = await Conversation.find({ freelancerId: userId }).lean();

        const byClientId = new Map(conversations.map((c) => [String(c.clientId), c]));

        const contacts = allClients.map((client) => {
            const convo = byClientId.get(String(client._id));
            return {
                userId: client._id,
                name: client.name || 'Client',
                avatar: client.avatar || null,
                conversationId: convo ? convo._id : null,
                lastMessage: convo ? convo.lastMessage : '',
                lastMessageAt: convo ? convo.lastMessageAt : null,
                unreadCount:
                    convo && convo.unreadCount && typeof convo.unreadCount.get === 'function'
                        ? convo.unreadCount.get(String(userId)) || 0
                        : 0,
            };
        });

        contacts.sort((a, b) => {
            if (a.lastMessageAt && b.lastMessageAt)
                return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
            if (a.lastMessageAt) return -1;
            if (b.lastMessageAt) return 1;
            return a.name.localeCompare(b.name);
        });

        const debug = {
            _debug: true,
            userId,
            conversationCount: conversations.length,
            contactsCount: contacts.length,
        };

        if (searchParams.get('debug') === '1') {
            return NextResponse.json({ debug, contacts });
        }

        return NextResponse.json({ contacts });
    } catch (err) {
        console.error('GET /api/chat/freelancer/conversations error:', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}

export const dynamic = 'force-dynamic';


