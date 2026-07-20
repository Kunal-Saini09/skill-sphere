import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import dbConnect from '@/lib/dbConnect';
import Conversation from '@/models/Conversation';
import { buildConversationMatch, buildConversationCreatePayload } from '@/lib/conversationMatcher';

/**
 * IMPORTANT: This reads from your existing "users" collection without
 * assuming you already have a mongoose model registered for it (to avoid
 * clashing with however your app currently defines the User model).
 *
 * If you already have a `models/User.js`, delete this fallback block and
 * just do: `import User from '@/models/User'` instead.
 */
const UserFallbackSchema = new mongoose.Schema({}, { strict: false });
const User = mongoose.models.User || mongoose.model('User', UserFallbackSchema, 'users');

// GET /api/conversations?userId=<id>&role=client|freelancer
// - role=client      -> returns every freelancer, merged with existing
//                        conversation (lastMessage/unread) if one exists.
// - role=freelancer  -> returns every client (teacher), merged with any existing
//                        conversation for this freelancer.

export async function GET(request) {
  await dbConnect();
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  const role = searchParams.get('role');

  if (!userId || !role) {
    return NextResponse.json({ error: 'userId and role are required' }, { status: 400 });
  }

  try {
    if (role === 'client') {
      const [freelancers, conversations] = await Promise.all([
        User.find({ role: 'student' }).select('_id name avatar').lean(),
        Conversation.find({ clientId: userId }).lean(),
      ]);

      const byFreelancerId = new Map(conversations.map((c) => [String(c.freelancerId), c]));

      const contacts = freelancers.map((f) => {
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

      // Most recently active conversations first, then alphabetical.
      contacts.sort((a, b) => {
        if (a.lastMessageAt && b.lastMessageAt) return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
        if (a.lastMessageAt) return -1;
        if (b.lastMessageAt) return 1;
        return a.name.localeCompare(b.name);
      });

      return NextResponse.json({ contacts });
    }

    if (role === 'freelancer') {
      const [clients, conversations] = await Promise.all([
        User.find({ role: 'teacher' }).select('_id name avatar').lean(),
        Conversation.find({ freelancerId: userId }).lean(),
      ]);

      const byClientId = new Map(conversations.map((c) => [String(c.clientId), c]));

      const contacts = clients.map((client) => {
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
        if (a.lastMessageAt && b.lastMessageAt) return new Date(b.lastMessageAt) - new Date(a.lastMessageAt);
        if (a.lastMessageAt) return -1;
        if (b.lastMessageAt) return 1;
        return a.name.localeCompare(b.name);
      });

      return NextResponse.json({ contacts });
    }

    return NextResponse.json({ error: 'role must be client or freelancer' }, { status: 400 });
  } catch (err) {
    console.error('GET /api/conversations error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/conversations  { clientId, freelancerId, projectId? }
// Finds an existing conversation between this client/freelancer pair, or
// creates one. Used when a client clicks a freelancer they haven't chatted
// with yet.
export async function POST(request) {
  await dbConnect();
  try {
    const { clientId, freelancerId, projectId } = await request.json();

    // If a conversation already exists (including ones created by legacy code paths),
    // return it to avoid unique-index collisions.
    // Note: later code already computes `clientObjectId` / `freelancerObjectId`,
    // so we only do the query after those are available.

    if (!clientId || !freelancerId) {

      return NextResponse.json({ error: 'clientId and freelancerId are required' }, { status: 400 });
    }

    if (
      !mongoose.Types.ObjectId.isValid(clientId) ||
      !mongoose.Types.ObjectId.isValid(freelancerId)
    ) {
      return NextResponse.json(
        { error: 'clientId and freelancerId must be valid ObjectId values' },
        { status: 400 }
      );
    }

    const clientObjectId = new mongoose.Types.ObjectId(clientId);
    const freelancerObjectId = new mongoose.Types.ObjectId(freelancerId);

    // Optional project
    const projectObjectId =
      projectId && mongoose.Types.ObjectId.isValid(projectId) ? new mongoose.Types.ObjectId(projectId) : null;

    const existing = await Conversation.findOne(
      buildConversationMatch(clientObjectId, freelancerObjectId)
    ).lean();

    if (existing) return NextResponse.json({ conversation: existing });

    const payload = buildConversationCreatePayload({
      clientId: clientObjectId,
      freelancerId: freelancerObjectId,
      projectId: projectObjectId,
    });

    const clientIdToCreate = payload?.clientId || clientObjectId;
    const freelancerIdToCreate = payload?.freelancerId || freelancerObjectId;

    if (!clientIdToCreate || !freelancerIdToCreate) {
      return NextResponse.json(
        { error: 'clientId and freelancerId are required to create conversation' },
        { status: 400 }
      );
    }

    // IMPORTANT:
    // Your Mongo collection authdb.conversations has a unique index on
    //   { project: 1, client: 1, freelancer: 1 }
    // but the Mongoose schema uses { projectId, clientId, freelancerId }.
    // So we must also populate legacy fields for the index.

    const safePayloadForInsert = {
      clientId: clientIdToCreate,
      freelancerId: freelancerIdToCreate,
      projectId: projectObjectId ?? null,

      // Legacy fields required by Mongo unique index { project, client, freelancer }
      client: clientIdToCreate,
      freelancer: freelancerIdToCreate,
      project: projectObjectId ?? null,
    };



    console.error('[POST /api/conversations] body+payload', {
      clientId,
      freelancerId,
      projectId,
      safePayloadClientId: String(safePayloadForInsert.clientId),
      safePayloadFreelancerId: String(safePayloadForInsert.freelancerId),
      safePayloadProjectId: safePayloadForInsert.projectId ? String(safePayloadForInsert.projectId) : safePayloadForInsert.projectId,
      safePayloadClient: safePayloadForInsert.client ? String(safePayloadForInsert.client) : safePayloadForInsert.client,
      safePayloadFreelancer: safePayloadForInsert.freelancer ? String(safePayloadForInsert.freelancer) : safePayloadForInsert.freelancer,
      safePayloadProject: safePayloadForInsert.project ? String(safePayloadForInsert.project) : safePayloadForInsert.project,
    });

    let conversationDoc;
    try {
      conversationDoc = await Conversation.create(safePayloadForInsert);

    } catch (createErr) {
      console.error('[POST /api/conversations] Conversation.create failed:', {
        message: createErr?.message,
        code: createErr?.code,
        keyValue: createErr?.keyValue,
        keyPattern: createErr?.keyPattern,
        safePayloadForInsert,
      });
      throw createErr;
    }

    return NextResponse.json({
      conversation: conversationDoc.toObject ? conversationDoc.toObject() : conversationDoc,
    });

  } catch (err) {
    const msg = String(err?.message || '');
    if (msg.includes('E11000 duplicate key')) {
      const { clientId, freelancerId } = await request.json().catch(() => ({}));
      if (
        clientId &&
        freelancerId &&
        mongoose.Types.ObjectId.isValid(clientId) &&
        mongoose.Types.ObjectId.isValid(freelancerId)
      ) {
        const conversation = await Conversation.findOne(
          buildConversationMatch(new mongoose.Types.ObjectId(clientId), new mongoose.Types.ObjectId(freelancerId))
        ).lean();
        if (conversation) return NextResponse.json({ conversation });
      }
    }

    console.error('POST /api/conversations error:', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

