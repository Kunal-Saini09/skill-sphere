import dbConnect from "../../../lib/mongodb";
import User from "../../../models/User";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  const { token } = req.query;

  if (!token) {
    return res.redirect("/login?error=missing_token");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    await dbConnect();
    const user = await User.findOne({
      email: decoded.email,
      verificationToken: token,
    }).select("+verificationToken +verificationTokenExpiry");

    if (!user) {
      return res.redirect("/login?error=invalid_token");
    }

    if (user.verificationTokenExpiry && user.verificationTokenExpiry < new Date()) {
      return res.redirect("/login?error=token_expired");
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;
    await user.save();

    return res.redirect("/login?verified=true");
  } catch (err) {
    console.error(err);
    return res.redirect("/login?error=invalid_token");
  }
}
