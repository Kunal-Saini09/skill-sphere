import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { dbConnect } from '@/lib/mongodb';
import Project from '@/models/Project';
import Freelancer from '@/models/Freelancer';
import mongoose from 'mongoose';

export const dynamic = 'force-dynamic';

// POST /api/projects/:id/rating
// Body: { rating: number } // expected 1-5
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
    const rawRating = body?.rating;
    const ratingNum = typeof rawRating === 'string' ? Number(rawRating) : rawRating;

    if (!Number.isFinite(ratingNum)) {
        return NextResponse.json({ error: 'rating must be a number.' }, { status: 400 });
    }
    if (ratingNum < 1 || ratingNum > 5) {
        return NextResponse.json({ error: 'rating must be between 1 and 5.' }, { status: 400 });
    }

    const project = await Project.findById(id).populate('selectedFreelancer');
    if (!project) {
        return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }

    // Ensure the current authenticated user is the project owner (client)
    // We map token.id -> user email by looking up the user.
    const { default: User } = await import('@/models/User');
    const dbUser = await User.findById(token.id).select('email');
    if (!dbUser?.email) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (String(project.clientEmail).toLowerCase() !== String(dbUser.email).toLowerCase()) {
        return NextResponse.json({ error: 'Forbidden: not project client.' }, { status: 403 });
    }





    if (!project.selectedFreelancer?._id) {
        return NextResponse.json({ error: 'Project has no assigned freelancer yet.' }, { status: 400 });
    }


    // Only allow rating after client accepted the deliverable
    if (project.deliverableReviewStatus !== 'accepted') {
        return NextResponse.json({ error: 'Deliverable must be accepted before rating.' }, { status: 400 });
    }

    if (project.clientFreelancerRating != null || project.freelancerClientRating != null) {

        return NextResponse.json({ error: 'Rating has already been submitted for this project.' }, { status: 400 });
    }


    const freelancer = await Freelancer.findById(project.selectedFreelancer._id);
    if (!freelancer) {
        return NextResponse.json({ error: 'Freelancer not found.' }, { status: 404 });
    }

    const existingRating = Number(freelancer.rating ?? 2.5);
    const newRating = (existingRating + ratingNum) / 2;

    // Update both Project + Freelancer
    project.freelancerClientRating = ratingNum;
    project.freelancerClientRatedAt = new Date();
    // compatibility with client-side checks
    project.clientFreelancerRating = ratingNum;

    freelancer.rating = newRating;

    await Promise.all([project.save(), freelancer.save()]);

    return NextResponse.json({
        project: project.toObject(),
        freelancer: freelancer.toObject(),
        newRating,
    });
}

