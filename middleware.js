import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

// Map of route prefixes -> roles allowed to access them
const ROUTE_ROLE_MAP = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/teacher", roles: ["admin", "teacher"] },
  { prefix: "/student", roles: ["admin", "teacher", "student"] },
];

export async function middleware(req) {
  const { pathname } = req.nextUrl;

  // Never interfere with NextAuth routes.
  // Otherwise NextAuth client calls (e.g. /api/auth/session) may receive HTML 404 pages.
  if (pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const matched = ROUTE_ROLE_MAP.find((r) => pathname.startsWith(r.prefix));
  if (!matched) return NextResponse.next();

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });


  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (!matched.roles.includes(token.role)) {
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  // If the user is suspended, prevent access to protected areas.
  try {
    const { dbConnect } = await import("./lib/mongodb");
    const User = (await import("./models/User")).default;

    await dbConnect();
    if (token?.email) {
      const email = String(token.email).trim().toLowerCase();
      const dbUser = await User.findOne({
        email: { $regex: `^${email}$`, $options: "i" },
      }).select("isSuspended");

      if (dbUser?.isSuspended) {
        // Stop access immediately for suspended users.
        return NextResponse.redirect(new URL("/login?reason=suspended", req.url));
      }
    }
  } catch {
    // If the suspension check fails, allow normal flow.
  }


  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/teacher/:path*",
    "/student/:path*",
    // Allow NextAuth endpoints to be handled by NextAuth itself.
    "/api/auth/:path*",
    "/_next/:path*",
    "/favicon.ico",
  ],
};

