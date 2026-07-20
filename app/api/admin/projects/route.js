import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { dbConnect } from "@/lib/mongodb";
import Project from "@/models/Project";

export const dynamic = "force-dynamic";

export async function GET(req) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id || token.role !== "admin") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await dbConnect();

    const clientEmail = req.nextUrl.searchParams.get("clientEmail");
    const filter = clientEmail
        ? { clientEmail: String(clientEmail).trim().toLowerCase() }
        : {};

    const projects = await Project.find(filter)
        .sort({ createdAt: -1 });

    return NextResponse.json({ projects });
}

