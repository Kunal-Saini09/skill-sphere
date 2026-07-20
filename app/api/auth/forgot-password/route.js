import dbConnect from "../../../../lib/mongodb";
import User from "../../../../models/User";
import jwt from "jsonwebtoken";
import { sendPasswordResetEmail } from "../../../../lib/email";

export const runtime = "nodejs";

export async function POST(req) {
    const { email } = await req.json();

    if (!email) {
        return Response.json({ message: "Email is required." }, { status: 400 });
    }

    try {
        await dbConnect();
        const user = await User.findOne({ email: email.toLowerCase() });

        const genericResponse = {
            message: "If an account with that email exists, a reset link has been sent.",
        };

        if (!user || user.provider === "google") {
            return Response.json(genericResponse, { status: 200 });
        }

        const resetToken = jwt.sign(
            { userId: user._id.toString() },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        user.resetPasswordToken = resetToken;
        user.resetPasswordExpiry = new Date(Date.now() + 60 * 60 * 1000);
        await user.save();

        const emailResult = await sendPasswordResetEmail(email, resetToken);

        if (!emailResult.sent) {
            console.warn("Password reset email could not be delivered; returning generic success response.");
        }

        return Response.json(genericResponse, { status: 200 });
    } catch (error) {
        console.error(error);
        return Response.json(
            { message: "Something went wrong. Please try again." },
            { status: 500 }
        );
    }
}