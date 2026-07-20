import dbConnect from "../../../../lib/mongodb";
import User from "../../../../models/User";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

export const runtime = "nodejs";

export async function POST(req) {
    const { token, password } = await req.json();

    if (!token || !password) {
        return Response.json(
            { message: "Token and new password are required." },
            { status: 400 }
        );
    }

    if (password.length < 8) {
        return Response.json(
            { message: "Password must be at least 8 characters." },
            { status: 400 }
        );
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        await dbConnect();
        const user = await User.findOne({
            _id: decoded.userId,
            resetPasswordToken: token,
        }).select("+resetPasswordToken +resetPasswordExpiry");

        if (!user) {
            return Response.json(
                { message: "Invalid or expired reset link." },
                { status: 400 }
            );
        }

        if (user.resetPasswordExpiry && user.resetPasswordExpiry < new Date()) {
            return Response.json(
                { message: "This reset link has expired." },
                { status: 400 }
            );
        }

        user.password = await bcrypt.hash(password, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiry = undefined;
        await user.save();

        return Response.json(
            { message: "Password updated successfully. You can now log in." },
            { status: 200 }
        );
    } catch (error) {
        console.error(error);
        return Response.json(
            { message: "Invalid or expired reset link." },
            { status: 400 }
        );
    }
}