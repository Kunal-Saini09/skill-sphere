import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";

const connectToDatabase = dbConnect;
import Project from "@/models/Project";
import "@/models/Freelancer";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

// GET /api/projects/:id
export async function GET(_req, context) {
    await connectToDatabase();

    const params = await context.params;
    const id = params?.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid project id." }, { status: 400 });
    }

    // Also include the owning user's ObjectId (required by Conversation.client)
    // Project currently stores only clientEmail; we map it to User._id here.
    const project = await Project.findById(id).populate("selectedFreelancer");
    let clientId = null;
    if (project?.clientEmail) {
        try {
            const User = (await import("@/models/User")).default;
            const user = await User.findOne({ email: project.clientEmail }).select("_id");
            clientId = user?._id ? String(user._id) : null;
        } catch (e) {
            // Keep existing behavior; clientId will stay null/undefined.
            console.error("Failed to resolve clientId for project:", e);
        }
    }

    if (!project) {
        return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json({
        ...project.toObject(),
        clientId,
    });
}

// PATCH /api/projects/:id
// Body: { clientEmail, title, description, skills: string[], budgetType, budget, timeline? }
export async function PATCH(req, context) {
    await connectToDatabase();

    const params = await context.params;
    const id = params?.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: "Invalid project id." }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const { clientEmail, title, description, skills, budgetType, budget, timeline } = body;

    if (!clientEmail || typeof clientEmail !== "string") {
        return NextResponse.json({ error: "clientEmail is required." }, { status: 400 });
    }

    const project = await Project.findById(id);
    if (!project) {
        return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    // Simple authorization: only the project owner (by clientEmail) can update.
    if (String(project.clientEmail).toLowerCase() !== String(clientEmail).toLowerCase()) {
        return NextResponse.json({ error: "Forbidden: clientEmail does not match this project." }, { status: 403 });
    }

    // Validate allowed fields
    if (!title || typeof title !== "string" || title.trim().length < 1) {
        return NextResponse.json({ error: "title is required." }, { status: 400 });
    }
    if (!description || typeof description !== "string" || description.trim().length < 10) {
        return NextResponse.json({ error: "description is required (min 10 chars)." }, { status: 400 });
    }
    if (!Array.isArray(skills) || skills.length === 0) {
        return NextResponse.json({ error: "skills must be a non-empty array." }, { status: 400 });
    }
    if (!["fixed", "hourly"].includes(budgetType)) {
        return NextResponse.json({ error: "budgetType must be 'fixed' or 'hourly'." }, { status: 400 });
    }
    const numericBudget = typeof budget === "number" ? budget : Number(budget);
    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
        return NextResponse.json({ error: "budget must be a number > 0." }, { status: 400 });
    }

    const updated = await Project.findByIdAndUpdate(
        id,
        {
            title: title.trim(),
            description: description.trim(),
            skills,
            budgetType,
            budget: numericBudget,
            timeline: timeline ? String(timeline) : undefined,
        },
        { new: true }
    ).populate("selectedFreelancer");

    if (!updated) {
        return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json(updated);
}

