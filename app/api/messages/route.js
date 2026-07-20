import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Message from '@/models/Message';

// GET /api/messages?conversationId=<id>&page=1&limit=30
// Returns messages oldest -> newest for the requested page, so the client
// can just prepend older pages when the user scrolls up.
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
    const skip = (page - 1) * limit;

    const messages = await Message.find({ conversationId })
      .sort({ createdAt: -1 }) // newest first for pagination...
      .skip(skip)
      .limit(limit)
      .lean();

    messages.reverse(); // ...then flip to chronological order for rendering.

    const total = await Message.countDocuments({ conversationId });

    return NextResponse.json({
      messages,
      hasMore: skip + messages.length < total,
    });
  } catch (err) {
    console.error('GET /api/messages error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}