import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import Profile from '@/models/Profile';
import { getToken } from 'next-auth/jwt';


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

