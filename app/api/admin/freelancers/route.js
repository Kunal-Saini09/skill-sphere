import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { dbConnect } from "@/lib/mongodb";
import Freelancer from "@/models/Freelancer";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET(req) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id || token.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await dbConnect();

    const freelancers = await Freelancer.find({});
    return NextResponse.json({ freelancers });
}

export async function POST(req) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id || token.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { freelancerEmail, suspended } = await req.json();
    if (!freelancerEmail) {
        return NextResponse.json({ error: "freelancerEmail is required" }, { status: 400 });
    }

    const email = String(freelancerEmail).trim().toLowerCase();
    const nextSuspended = !!suspended;

    await dbConnect();

    // 1) Update Freelancer record (best-effort). Use case-insensitive email match.
    const freelancerUpdate = await Freelancer.updateOne(
        { email: { $regex: `^${email}$`, $options: "i" } },
        { $set: { isSuspended: nextSuspended } }
    );

    // 2) Update the User record used by middleware/auth
    const userUpdate = await User.updateOne(
        { email: { $regex: `^${email}$`, $options: "i" } },
        { $set: { isSuspended: nextSuspended } }
    );

    // Verify update actually landed on the specific user doc (prevents "reverts" due to regex mismatch).
    const updatedUser = await User.findOne({
        email: { $regex: `^${email}$`, $options: "i" },
    }).select("isSuspended");

    if (!updatedUser) {
        return NextResponse.json(
            {
                error: "No matching User found for this freelancer email",
                email,
                freelancerMatched: freelancerUpdate.matchedCount,
                freelancerModified: freelancerUpdate.modifiedCount,
                userMatched: userUpdate.matchedCount,
                userModified: userUpdate.modifiedCount,
            },
            { status: 404 }
        );
    }

    return NextResponse.json({
        ok: true,
        email,
        suspended: nextSuspended,
        isSuspendedNow: Boolean(updatedUser.isSuspended),
    });
}



