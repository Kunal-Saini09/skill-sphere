import dbConnect from "../../../lib/mongodb";
import User from "../../../models/User";
import jwt from "jsonwebtoken";
import { sendPasswordResetEmail } from "../../../lib/email";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ message: "Email is required." });
  }

  try {
    await dbConnect();
    const user = await User.findOne({ email: email.toLowerCase() });

    // Always respond with a generic message so we don't leak which emails exist
    const genericResponse = {
      message: "If an account with that email exists, a reset link has been sent.",
    };

    if (!user || user.provider === "google") {
      return res.status(200).json(genericResponse);
    }

    const resetToken = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpiry = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    await sendPasswordResetEmail(email, resetToken);

    return res.status(200).json(genericResponse);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }
}
