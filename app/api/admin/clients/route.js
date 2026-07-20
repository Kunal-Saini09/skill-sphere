import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { dbConnect } from "@/lib/mongodb";
import User from "@/models/User";

export const dynamic = "force-dynamic";

function requireAdminToken(req) {
    return getToken({ req, secret: process.env.NEXTAUTH_SECRET }).then((token) => {
        if (!token?.id || token.role !== "admin") return null;
        return token;
    });
}

// GET /api/admin/clients
// Admin can list client accounts (role != admin).
export async function GET(req) {
    const token = await requireAdminToken(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    await dbConnect();

    // In this app, "clients" are users with role === "teacher".
    // (Freelancers and admins are handled separately.)
    const clients = await User.find({ role: "teacher" })

        .select("name email role isSuspended")
        .sort({ createdAt: -1 });

    return NextResponse.json({ clients });
}

// POST /api/admin/clients
// Body: { email, suspended }
export async function POST(req) {
    const token = await requireAdminToken(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const { email, suspended } = body;

    if (!email || typeof email !== "string") {
        return NextResponse.json({ error: "email is required" }, { status: 400 });
    }

    await dbConnect();

    const normEmail = String(email).trim().toLowerCase();
    const nextSuspended = !!suspended;

    // Update by exact lowercased email.
    const result = await User.updateOne(
        { email: normEmail },
        { $set: { isSuspended: nextSuspended } }
    );

    if (result.matchedCount === 0) {
        return NextResponse.json({ error: "No matching user found", email: normEmail }, { status: 404 });
    }

    const updated = await User.findOne({ email: normEmail }).select("email isSuspended");

    return NextResponse.json({
        ok: true,
        email: normEmail,
        suspended: nextSuspended,
        isSuspendedNow: Boolean(updated?.isSuspended),
    });
}

