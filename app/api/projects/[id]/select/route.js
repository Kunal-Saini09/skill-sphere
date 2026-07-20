import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";

const connectToDatabase = dbConnect;
import Project from "@/models/Project";
import Freelancer from "@/models/Freelancer";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

// POST /api/projects/:id/select
// Body: { freelancerId: string }
export async function POST(req, context) {
  // Only the client should be able to select/assign freelancers.
  // If there is an authenticated session, validate role.
  // NOTE: We can only fully enforce this if your auth middleware exposes it.
  // Here we attempt to read NextAuth session from cookies.
  const cookie = req.headers.get('cookie') || '';
  if (!cookie.toLowerCase().includes('next-auth')) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  // Basic heuristic: block freelancing selection unless caller is a client.
  // Clients must send header: x-user-role: client
  // Freelancers should be blocked.
  const role = req.headers.get('x-user-role');
  if (role !== 'client') {
    return NextResponse.json(
      { error: 'Forbidden: only clients can select freelancers.' },
      { status: 403 }
    );
  }


  await connectToDatabase();

  const { freelancerId } = await req.json();
  const params = await context.params;
  const id = params?.id;


  if (!freelancerId || !mongoose.Types.ObjectId.isValid(freelancerId)) {
    return NextResponse.json({ error: "A valid freelancerId is required." }, { status: 400 });
  }
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid project id." }, { status: 400 });
  }


  const freelancer = await Freelancer.findById(freelancerId);
  if (!freelancer) {
    return NextResponse.json({ error: "Freelancer not found." }, { status: 404 });
  }

  const project = await Project.findByIdAndUpdate(
    params.id,
    { selectedFreelancer: freelancerId, status: "assigned" },
    { new: true }
  ).populate("selectedFreelancer");

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json(project);
}
