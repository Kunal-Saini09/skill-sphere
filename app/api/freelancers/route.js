import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";
import Freelancer from "@/models/Freelancer";

export const dynamic = "force-dynamic";

const connectToDatabase = dbConnect;

// GET /api/freelancers
// Debug shape to understand why UI can't select freelancers.
export async function GET() {
    await connectToDatabase();
    const freelancers = await Freelancer.find().sort({ rating: -1 });
    const count = await Freelancer.countDocuments();

    return NextResponse.json({ count, freelancers });
}


