import { getToken } from "next-auth/jwt";
import dbConnect from "../../../../lib/mongodb";
import User from "../../../../models/User";

export const runtime = "nodejs";

async function getCurrentUser(req) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    if (!token?.email) {
        return null;
    }

    await dbConnect();
    return User.findOne({ email: token.email.toLowerCase() });
}

export async function GET(req) {
    const user = await getCurrentUser(req);

    if (!user) {
        return Response.json({ message: "Unauthorized." }, { status: 401 });
    }

    return Response.json({
        enabled: Boolean(user.twoFactorEnabled),
    });
}

export async function POST(req) {
    const user = await getCurrentUser(req);

    if (!user) {
        return Response.json({ message: "Unauthorized." }, { status: 401 });
    }

    const { enabled } = await req.json();
    user.twoFactorEnabled = Boolean(enabled);

    if (!user.twoFactorEnabled) {
        user.twoFactorCodeHash = undefined;
        user.twoFactorCodeExpiry = undefined;
    }

    await user.save();

    return Response.json({
        enabled: Boolean(user.twoFactorEnabled),
        message: user.twoFactorEnabled
            ? "Two-factor authentication is now enabled. You will be asked for a code at sign in."
            : "Two-factor authentication is now disabled.",
    });
}