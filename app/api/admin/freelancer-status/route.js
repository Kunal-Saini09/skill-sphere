import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { dbConnect } from "@/lib/mongodb";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const email = searchParams.get("email");

    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id || token.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    if (!email) {
        return NextResponse.json({ error: "email is required" }, { status: 400 });
    }

    await dbConnect();

    const user = await User.findOne({ email: String(email).toLowerCase() }).select(
        "isSuspended role"
    );

    return NextResponse.json({
        email: String(email).toLowerCase(),
        isSuspended: Boolean(user?.isSuspended),
        role: user?.role || null,
    });
}

