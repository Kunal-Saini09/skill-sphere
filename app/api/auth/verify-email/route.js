import dbConnect from "../../../../lib/mongodb";
import User from "../../../../models/User";
import jwt from "jsonwebtoken";

export const runtime = "nodejs";

export async function GET(req) {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
        return Response.redirect(new URL("/login?error=missing_token", req.url));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        await dbConnect();
        const user = await User.findOne({
            email: decoded.email,
            verificationToken: token,
        }).select("+verificationToken +verificationTokenExpiry");

        if (!user) {
            return Response.redirect(new URL("/login?error=invalid_token", req.url));
        }

        if (user.verificationTokenExpiry && user.verificationTokenExpiry < new Date()) {
            return Response.redirect(new URL("/login?error=token_expired", req.url));
        }

        user.isVerified = true;
        user.verificationToken = undefined;
        user.verificationTokenExpiry = undefined;
        await user.save();

        return Response.redirect(new URL("/login?verified=true", req.url));
    } catch (error) {
        console.error(error);
        return Response.redirect(new URL("/login?error=invalid_token", req.url));
    }
}