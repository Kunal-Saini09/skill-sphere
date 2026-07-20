import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Conversation from '@/models/Conversation';
import mongoose from 'mongoose';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';



// Client sidebar: list freelancers for the logged-in client.
// IMPORTANT: auth is done via getServerSession (NOT getToken), because
// getToken() was returning null in this runtime.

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

        // Build a full list of possible freelancers even if no Conversation exists yet.
        // Your User model role enum is: admin | teacher | student.
        const allFreelancers = await User.find({ role: 'student' })
            .select('_id name avatar title')
            .lean();

        // Load existing conversations (to attach conversationId/lastMessage/unreadCount).
        const conversations = await Conversation.find({ clientId: userId }).lean();

        const byFreelancerId = new Map(
            conversations.map((c) => [String(c.freelancerId), c])
        );

        const contacts = allFreelancers.map((f) => {
            const convo = byFreelancerId.get(String(f._id));
            return {
                userId: f._id,
                name: f.name || 'Freelancer',
                avatar: f.avatar || null,
                title: f.title || '',
                conversationId: convo ? convo._id : null,
                lastMessage: convo ? convo.lastMessage : '',
                lastMessageAt: convo ? convo.lastMessageAt : null,
                unreadCount:
                    convo && convo.unreadCount && typeof convo.unreadCount.get === 'function'
                        ? convo.unreadCount.get(String(userId)) || 0
                        : 0,
            };
        });

        // Sort by lastMessageAt desc, then name.
        contacts.sort((a, b) => {
            if (a.lastMessageAt && b.lastMessageAt) return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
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

        // Return debug info only when explicitly requested.
        if (searchParams.get('debug') === '1') {
            return NextResponse.json({ debug, contacts });
        }

        return NextResponse.json({ contacts });
    } catch (err) {
        console.error('GET /api/chat/client/conversations error:', err);
        return NextResponse.json({ error: 'Server error' }, { status: 500 });
    }
}

export const dynamic = 'force-dynamic';

