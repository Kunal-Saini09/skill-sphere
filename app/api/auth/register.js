import dbConnect from "../../../lib/mongodb";
import User from "../../../models/User";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendVerificationEmail } from "../../../lib/email";

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ message: "Method not allowed" });
    }

    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required." });
        }

        const allowedRoles = ["admin", "teacher", "student"];
        const finalRole = allowedRoles.includes(role) ? role : "student";

        await dbConnect();


        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.status(409).json({ message: "An account with this email already exists." });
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

        await sendVerificationEmail(user.email, verificationToken);

        return res.status(201).json({
            message: "Account created. Please check your email to verify your account.",
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Something went wrong. Please try again." });
    }
}
