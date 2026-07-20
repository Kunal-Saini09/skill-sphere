import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";

const connectToDatabase = dbConnect;

import Freelancer from "@/models/Freelancer";

// Force dynamic rendering — this route hits the database and must not be
// statically prerendered at build time.
export const dynamic = "force-dynamic";

// GET /api/freelancers
export async function GET() {
    await connectToDatabase();
    const freelancers = await Freelancer.find().sort({ rating: -1 });
    return NextResponse.json(freelancers);
}
