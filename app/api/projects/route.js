import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/mongodb";

import Project from "@/models/Project";
import "@/models/Freelancer";
import { getEmbedding } from "@/lib/huggingFaceService";


const connectToDatabase = dbConnect;

export const dynamic = "force-dynamic";

// GET /api/projects?clientEmail=you@example.com
export async function GET(req) {
    await connectToDatabase();

    const clientEmail = req.nextUrl.searchParams.get("clientEmail");
    const filter = clientEmail ? { clientEmail: clientEmail.toLowerCase() } : {};

    const projects = await Project.find(filter)
        .populate("selectedFreelancer")
        .sort({ createdAt: -1 });

    return NextResponse.json(projects);
}

// POST /api/projects
// Body: { title, description, skills: string[], budgetType, budget, timeline?, clientEmail }
export async function POST(req) {
    await connectToDatabase();

    const body = await req.json();
    const { title, description, skills, budgetType, budget, timeline, clientEmail } = body;

    if (!title || !description || !Array.isArray(skills) || skills.length === 0) {
        return NextResponse.json(
            { error: "title, description, and at least one skill are required." },
            { status: 400 }
        );
    }
    if (!["fixed", "hourly"].includes(budgetType) || typeof budget !== "number" || budget <= 0) {
        return NextResponse.json(
            { error: "A valid budgetType ('fixed' or 'hourly') and budget are required." },
            { status: 400 }
        );
    }
    if (!clientEmail) {
        return NextResponse.json({ error: "clientEmail is required." }, { status: 400 });
    }

    try {
        const project = await Project.create({
            title,
            description,
            skills,
            budgetType,
            budget,
            timeline: timeline || undefined,
            clientEmail,
        });

        // Auto-generate AI embedding in the background for semantic matching
        try {
            const embeddingText = project.getEmbeddingText();
            if (embeddingText) {
                const embedding = await getEmbedding(embeddingText);
                await Project.findByIdAndUpdate(project._id, {
                    embedding,
                    embeddingUpdatedAt: new Date(),
                });
            }
        } catch (embedErr) {
            // Embedding generation is non-critical; don't block project creation
            console.warn('Failed to generate project embedding:', embedErr.message);
        }

        return NextResponse.json(project, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to create project.";
        return NextResponse.json({ error: message }, { status: 400 });
    }
}
