import dbConnect from "../../../../lib/mongodb";
import User from "../../../../models/User";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendVerificationEmail } from "../../../../lib/email";

export const runtime = "nodejs";

export async function POST(req) {
    try {
        const { name, email, password, role } = await req.json();

        if (!name || !email || !password) {
            return Response.json(
                { message: "Name, email and password are required." },
                { status: 400 }
            );
        }


        const allowedRoles = ["admin", "teacher", "student"];
        const finalRole = allowedRoles.includes(role) ? role : "student";

        await dbConnect();


        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return Response.json(
                { message: "An account with this email already exists." },
                { status: 409 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const verificationToken = jwt.sign(
            { email: email.toLowerCase() },
            process.env.JWT_SECRET,
            { expiresIn: "24h" }
        );

        const user = await User.create({
            name,
            email: email.toLowerCase(),
            password: hashedPassword,
            role: finalRole,
            provider: "credentials",
            isVerified: false,
            verificationToken,
            verificationTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000),
        });

        const emailResult = await sendVerificationEmail(email, verificationToken);

        if (!emailResult.sent && process.env.NODE_ENV !== "production") {
            user.isVerified = true;
            user.verificationToken = undefined;
            user.verificationTokenExpiry = undefined;
            await user.save();

            return Response.json(
                {
                    message:
                        "Account created. Email delivery is unavailable in this environment, so the account was auto-verified.",
                },
                { status: 201 }
            );
        }

        return Response.json(
            { message: "Account created. Please check your email to verify your account." },
            { status: 201 }
        );
    } catch (error) {
        console.error(error);
        return Response.json(
            { message: "Something went wrong. Please try again." },
            { status: 500 }
        );
    }
}