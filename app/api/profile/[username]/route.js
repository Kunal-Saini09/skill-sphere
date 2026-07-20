import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Profile from '@/models/Profile';
import Freelancer from '@/models/Freelancer';
import { getToken } from 'next-auth/jwt';
import { getEmbedding } from '@/lib/huggingFaceService';


// Client-created list items (skills, portfolio, certifications, experience,
// milestone plans) get a temporary "tmp_..." id before they're ever saved.
// Strip those here so Mongoose assigns a real ObjectId instead of trying to
// cast the placeholder string into one.
function stripTempIds(value) {
    if (Array.isArray(value)) {
        return value.map((item) => {
            if (item && typeof item === 'object') {
                const { _id, ...rest } = item;
                const cleaned = stripTempIds(rest);
                return typeof _id === 'string' && _id.startsWith('tmp_') ? cleaned : { _id, ...cleaned };
            }
            return item;
        });
    }
    if (value && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, val]) => [key, stripTempIds(val)])
        );
    }
    return value;
}

// GET /api/profile/[username] - fetch a single profile
// Hardened: only allow authenticated users to read their own profile.
export async function GET(_req, { params }) {
    await dbConnect();

    const { username } = await params;
    const requestedUsername = username?.toLowerCase();

    const token = await getToken({
        req: { headers: _req.headers },
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Profile model uses `username` slug; safest rule here is “requested username must equal token user username”.
    // If your token does not include username, this will prevent access; adjust if needed.
    const tokenUsername = token.username?.toLowerCase?.() || token.email?.toLowerCase?.();

    if (!tokenUsername || tokenUsername !== requestedUsername) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const profile = await Profile.findOne({ username: requestedUsername }).lean();

    if (!profile) {
        return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json(profile);
}

// PUT /api/profile/[username] - create or update a profile (upsert)
// Hardened: only allow authenticated users to update their own profile.
export async function PUT(req, { params }) {
    await dbConnect();

    const { username } = await params;
    const requestedUsername = username?.toLowerCase();

    const token = await getToken({
        req: { headers: req.headers },
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tokenUsername = token.username?.toLowerCase?.() || token.email?.toLowerCase?.();
    if (!tokenUsername || tokenUsername !== requestedUsername) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const rawUpdates = await req.json();
    const updates = stripTempIds(rawUpdates);

    const profile = await Profile.findOneAndUpdate(
        { username: requestedUsername },
        { $set: updates },
        { returnDocument: 'after', upsert: true, runValidators: true }
    );

    // Regenerate Freelancer embedding in the background for AI matching
    try {
        // Derive email from username (username is typically email prefix)
        const derivedEmail = `${requestedUsername}@example.com`;
        // Try to find the actual email from token
        const tokenEmail = token.email?.toLowerCase?.();
        const freelancerEmail = tokenEmail || derivedEmail;

        const freelancer = await Freelancer.findOne({ email: freelancerEmail });
        if (freelancer) {
            // Update freelancer fields from profile for better matching
            const skillNames = (updates.skills || []).map((s) =>
                typeof s === 'string' ? s : s.name || ''
            ).filter(Boolean);

            if (skillNames.length > 0) {
                freelancer.skills = skillNames;
            }
            if (updates.title) freelancer.title = updates.title;
            if (updates.bio) freelancer.bio = updates.bio;
            if (updates.fullName) freelancer.name = updates.fullName;

            // Regenerate embedding
            const embeddingText = freelancer.getEmbeddingText();
            if (embeddingText) {
                freelancer.embedding = await getEmbedding(embeddingText);
                freelancer.embeddingUpdatedAt = new Date();
            }
            await freelancer.save();
        }
    } catch (embedErr) {
        // Non-critical; don't block profile update
        console.warn('Failed to regenerate freelancer embedding:', embedErr.message);
    }

    return NextResponse.json(profile);
}

// DELETE /api/profile/[username] - remove a profile
// Hardened: only allow authenticated users to delete their own profile.
export async function DELETE(_req, { params }) {
    await dbConnect();

    const { username } = await params;
    const requestedUsername = username?.toLowerCase();

    const token = await getToken({
        req: { headers: _req.headers },
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tokenUsername = token.username?.toLowerCase?.() || token.email?.toLowerCase?.();
    if (!tokenUsername || tokenUsername !== requestedUsername) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Profile.deleteOne({ username: requestedUsername });
    return NextResponse.json({ success: true });
}

