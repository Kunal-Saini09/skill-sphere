import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { dbConnect } from '@/lib/mongodb';
import Project from '@/models/Project';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

// POST /api/projects/:id/review
// Body: { action: 'accept' | 'reupload', notes?: string }
export async function POST(req, context) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();


    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: 'Invalid project id.' }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    const notes = typeof body?.notes === 'string' ? body.notes : null;

    if (!['accept', 'reupload'].includes(action)) {
        return NextResponse.json({ error: "action must be either 'accept' or 'reupload'." }, { status: 400 });
    }

    const project = await Project.findById(id);
    if (!project) {
        return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    // Ensure current authenticated user is the project client
    const { default: User } = await import('@/models/User');
    const dbUser = await User.findById(token.id).select('email');
    if (!dbUser?.email) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (String(project.clientEmail).toLowerCase() !== String(dbUser.email).toLowerCase()) {
        return NextResponse.json({ error: 'Forbidden: not project client.' }, { status: 403 });
    }


    const now = new Date();

    if (action === 'accept') {
        project.deliverableReviewStatus = 'accepted';
        project.deliverableReviewedAt = now;
        project.deliverableReviewNotes = notes;

        // Payment should happen only after acceptance + rating.
        // We mark it as pending here; the UI will actually show the pay button only after rating.
        if (project.paymentStatus !== 'paid') {
            project.paymentStatus = 'payment_pending';
        }
    } else {

        // reupload
        project.deliverableReviewStatus = 'reupload_requested';
        project.deliverableReviewedAt = now;
        project.deliverableReviewNotes = notes;

        // If client requests reupload, freelancer can submit again (rating must be hidden until accepted)
        // Clear any previously stored rating fields to ensure a fresh review cycle.
        project.freelancerClientRating = null;
        project.freelancerClientRatedAt = null;
        project.clientFreelancerRating = null;
    }


    await project.save();

    return NextResponse.json({ project: project.toObject() });
}


