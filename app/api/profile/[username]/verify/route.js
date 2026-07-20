import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Profile from "@/models/Profile";

function getVerificationUpdates({ isVerified, twoFactorEnabled }) {
    // Tie profile badge to account-level verification state.
    return {
        verification: {
            ...{
                identityVerified: Boolean(isVerified),
                emailVerified: Boolean(isVerified),
                phoneVerified: false,
                paymentVerified: false,
                topRated: false,
            },
            // If you want, you can map more keys here later.
            // For now: once account is verified, show identity/email.
            ...(twoFactorEnabled
                ? {
                    // not a distinct badge in current UI meta, so we keep it identity/email only.
                    identityVerified: Boolean(isVerified),
                    emailVerified: Boolean(isVerified),
                }
                : null),
        },
    };
}

export async function PUT(req, { params }) {
    await dbConnect();

    const token = await getToken({
        req,
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.email) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const username = params.username?.toLowerCase();
    if (!username) {
        return Response.json({ error: "Missing username" }, { status: 400 });
    }

    // Only allow users to verify their own profile.
    const tokenUsername = token.email.split("@")[0].toLowerCase();
    if (tokenUsername !== username) {
        return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Map badge to account-level verification.
    // Account verification is stored on the User model as `isVerified`.
    // The JWT token we get from next-auth does NOT include `isVerified`, so we must fetch user.
    // This keeps the badge logic correct and executable.
    const { default: User } = await import("@/models/User");

    const dbUser = await User.findOne({ email: token.email.toLowerCase() }).select("isVerified twoFactorEnabled").lean();
    const isVerified = Boolean(dbUser?.isVerified);
    const twoFactorEnabled = Boolean(dbUser?.twoFactorEnabled);

    const updates = getVerificationUpdates({
        isVerified,
        twoFactorEnabled,
    });

    const profile = await Profile.findOneAndUpdate(
        { username },

        { $set: updates },
        { returnDocument: "after", upsert: true, runValidators: true }
    ).lean();

    if (!profile) {
        return Response.json({ error: "Profile not found" }, { status: 404 });
    }

    return Response.json(profile);
}


