import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { MongoDBAdapter } from "@next-auth/mongodb-adapter";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendTwoFactorCodeEmail } from "../../../../lib/email";

export const runtime = "nodejs";

const hasMongoUri = Boolean(process.env.MONGODB_URI);
const clientPromise = hasMongoUri
    ? import("../../../../lib/mongodbClient").then((module) => module.default)
    : null;

async function getDbModules() {
    const [{ default: dbConnect }, { default: User }] = await Promise.all([
        import("../../../../lib/mongodb"),
        import("../../../../models/User"),
    ]);

    return { dbConnect, User };
}

export const authOptions = {
    adapter: clientPromise ? MongoDBAdapter(clientPromise) : undefined,
    session: { strategy: "jwt" },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                // Defensive checks: NextAuth can call authorize() with missing/empty fields
                if (!credentials || typeof credentials.email !== "string" || !credentials.email.trim()) {
                    throw new Error("Missing email.");
                }
                if (!credentials || typeof credentials.password !== "string" || !credentials.password) {
                    throw new Error("Missing password.");
                }

                const { dbConnect, User } = await getDbModules();
                await dbConnect();

                const user = await User.findOne({
                    email: credentials.email.toLowerCase(),
                }).select("+password +twoFactorCodeHash +twoFactorCodeExpiry");


                if (!user) throw new Error("No account found with this email.");

                if (user.provider === "google" || !user.password) {
                    throw new Error("Please sign in with Google for this account.");
                }

                if (!user.isVerified) {
                    throw new Error("Please verify your email before logging in.");
                }

                const isValid = await bcrypt.compare(credentials.password, user.password);
                if (!isValid) throw new Error("Incorrect password.");

                if (user.twoFactorEnabled) {
                    if (!credentials.twoFactorCode) {
                        const code = crypto.randomInt(0, 1000000).toString().padStart(6, "0");
                        user.twoFactorCodeHash = await bcrypt.hash(code, 10);
                        user.twoFactorCodeExpiry = new Date(Date.now() + 10 * 60 * 1000);
                        await user.save();

                        const emailResult = await sendTwoFactorCodeEmail(user.email, code);
                        if (!emailResult.sent) {
                            throw new Error("Unable to send a verification code right now. Please try again.");
                        }

                        throw new Error("two_factor_required");
                    }

                    if (!user.twoFactorCodeHash || !user.twoFactorCodeExpiry) {
                        throw new Error("Your verification code expired. Sign in again to request a new one.");
                    }

                    if (user.twoFactorCodeExpiry < new Date()) {
                        user.twoFactorCodeHash = undefined;
                        user.twoFactorCodeExpiry = undefined;
                        await user.save();
                        throw new Error("Your verification code expired. Sign in again to request a new one.");
                    }

                    const isCodeValid = await bcrypt.compare(credentials.twoFactorCode, user.twoFactorCodeHash);
                    if (!isCodeValid) {
                        throw new Error("Invalid verification code.");
                    }

                    user.twoFactorCodeHash = undefined;
                    user.twoFactorCodeExpiry = undefined;
                    await user.save();
                }

                return {
                    id: user._id.toString(),
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    twoFactorEnabled: user.twoFactorEnabled,
                };
            },
        }),
    ],
    callbacks: {
        async signIn({ user, account }) {
            if (account.provider === "google") {
                const { dbConnect, User } = await getDbModules();
                await dbConnect();
                let existing = await User.findOne({ email: user.email.toLowerCase() });
                if (!existing) {
                    existing = await User.create({
                        name: user.name,
                        email: user.email.toLowerCase(),
                        provider: "google",
                        isVerified: true,
                        role: "student",
                    });
                }
            }

            const { User } = await getDbModules();
            // Block suspended users from logging in (both credentials + google).
            const dbUser = await User.findOne({ email: user.email.toLowerCase() }).select("isSuspended");
            if (dbUser?.isSuspended) return false;

            return true;
        },
        async jwt({ token, user }) {
            if (user) {
                token.role = user.role;
                token.id = user.id;
                token.twoFactorEnabled = user.twoFactorEnabled;
            }

            if (!token.role && token.email) {
                const { dbConnect, User } = await getDbModules();
                await dbConnect();
                const dbUser = await User.findOne({ email: token.email.toLowerCase() });
                if (dbUser) {
                    token.role = dbUser.role;
                    token.id = dbUser._id.toString();
                    token.twoFactorEnabled = dbUser.twoFactorEnabled;
                }
            }

            return token;
        },
        async session({ session, token }) {
            if (token) {
                // NextAuth usually provides session.user, but be defensive.
                if (!session.user) session.user = {};
                session.user.id = token.id;
                session.user.role = token.role;
                session.user.twoFactorEnabled = token.twoFactorEnabled;
            }
            return session;
        },

    },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

