import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Project from '@/models/Project';
import mongoose from 'mongoose';
import { getToken } from 'next-auth/jwt';


export const dynamic = 'force-dynamic';

// POST /api/projects/:id/deliverable
// Headers: x-user-role: freelancer
// Body: { url?: string, fileUrl?: string }
export async function POST(req, context) {
    const role = req.headers.get('x-user-role');
    if (role !== 'freelancer') {
        return NextResponse.json(
            { error: 'Forbidden: only freelancers can upload deliverables.', gotRole: role },
            { status: 403 }
        );
    }


    await dbConnect();

    const { id } = await context.params;
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: 'Invalid project id.', id }, { status: 400 });
    }


    const project = await Project.findById(id);
    if (!project) {
        return NextResponse.json({ error: 'Project not found.' }, { status: 404 });
    }
    if (project.status !== 'assigned' || !project.selectedFreelancer) {
        return NextResponse.json({ error: 'Project is not assigned yet.' }, { status: 400 });
    }

    // Ownership enforcement (email-based): freelancer must be the assigned freelancer.
    // Compare against Freelancer.email stored in DB.
    // x-freelancer-email is required.
    // x-freelancer-id can be used to resolve expected email if project.selectedFreelancer.email is missing.

    const freelancerEmailHeader = req.headers.get('x-freelancer-email');
    const freelancerIdHeader = req.headers.get('x-freelancer-id');

    // Prefer ID-based auth from headers (backward compatible)
    if (freelancerIdHeader && mongoose.Types.ObjectId.isValid(freelancerIdHeader)) {
        if (String(project.selectedFreelancer._id) !== String(freelancerIdHeader)) {
            return NextResponse.json(
                {
                    error: 'Forbidden: you are not the assigned freelancer.',
                    expectedFreelancerId: project.selectedFreelancer?._id ? String(project.selectedFreelancer._id) : null,
                    receivedFreelancerId: freelancerIdHeader ? String(freelancerIdHeader) : null,
                    projectSelectedFreelancer: project.selectedFreelancer
                        ? {
                            _id: project.selectedFreelancer._id ? String(project.selectedFreelancer._id) : null,
                            name: project.selectedFreelancer.name,
                        }
                        : null,
                },
                { status: 403 }
            );
        }
    } else if (freelancerEmailHeader) {
        // Fallback to email-based auth for older clients
        let expectedEmail = project.selectedFreelancer.email;

        if (!expectedEmail) {
            // Backfill: Freelancer.email may be missing in older data.
            // We assume Freelancer._id maps to User._id (common in this codebase).
            const { default: User } = await import('@/models/User');
            const backfilled = await User.findById(project.selectedFreelancer._id).select('email');
            expectedEmail = backfilled?.email;

            if (!expectedEmail) {
                return NextResponse.json(
                    {
                        error: 'Missing assigned freelancer email in DB. Unable to backfill Freelancer.email from User.email.',
                    },
                    { status: 403 }
                );
            }

            // Optional: persist for future requests.
            const { default: Freelancer } = await import('@/models/Freelancer');
            await Freelancer.findByIdAndUpdate(
                project.selectedFreelancer._id,
                { $set: { email: expectedEmail } },
                { new: false }
            );
        }

        if (String(expectedEmail).toLowerCase() !== String(freelancerEmailHeader).toLowerCase()) {

            return NextResponse.json(
                {
                    error: 'Forbidden: you are not the assigned freelancer.',
                    expectedFreelancerEmail: String(expectedEmail),
                    receivedFreelancerEmail: String(freelancerEmailHeader),
                },
                { status: 403 }
            );
        }
    } else {
        // Final fallback: use NextAuth JWT/session to identify freelancer.
        // In this app, Project.selectedFreelancer points to the Freelancer collection (has `email`).
        // next-auth `token.id` is the User _id, so we must match by email, not by id.
        const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
        if (!token?.email) {
            return NextResponse.json(
                { error: 'Missing freelancer identity. Provide headers or sign in again.' },
                { status: 403 }
            );
        }

        const tokenEmail = token.email;
        let expectedEmail = project.selectedFreelancer?.email;

        // Backfill expected email if missing in Freelancer doc
        if (!expectedEmail) {
            const { default: User } = await import('@/models/User');
            const backfilled = await User.findById(project.selectedFreelancer._id).select('email');
            expectedEmail = backfilled?.email;
            if (!expectedEmail) {
                return NextResponse.json(
                    {
                        error: 'Missing assigned freelancer email in DB. Unable to backfill Freelancer.email from User.email.',
                        tokenEmail: tokenEmail || null,
                        expectedFreelancerId: project.selectedFreelancer?._id ? String(project.selectedFreelancer._id) : null,
                    },
                    { status: 403 }
                );
            }

            const { default: Freelancer } = await import('@/models/Freelancer');
            await Freelancer.findByIdAndUpdate(
                project.selectedFreelancer._id,
                { $set: { email: expectedEmail } },
                { new: false }
            );
        }

        if (String(tokenEmail).toLowerCase() !== String(expectedEmail).toLowerCase()) {
            return NextResponse.json(
                {
                    error: 'Forbidden: you are not the assigned freelancer.',
                    expectedFreelancerEmail: expectedEmail || null,
                    tokenEmail: tokenEmail || null,
                    expectedFreelancerId: project.selectedFreelancer?._id ? String(project.selectedFreelancer._id) : null,
                },
                { status: 403 }
            );
        }

    }


    const body = await req.json().catch(() => ({}));
    const { url, fileUrl, deliverableUrl: payloadDeliverableUrl } = body || {};

    const deliverableUrl =
        (typeof payloadDeliverableUrl === 'string' && payloadDeliverableUrl.trim() ? payloadDeliverableUrl.trim() : null) ??
        (typeof fileUrl === 'string' && fileUrl.trim() ? fileUrl.trim() : null) ??
        (typeof url === 'string' && url.trim() ? url.trim() : null);

    if (!deliverableUrl) {
        return NextResponse.json(
            { error: 'Provide deliverable URL (url or fileUrl).' },
            { status: 400 }
        );
    }

    const updated = await Project.findByIdAndUpdate(
        id,

        {
            $set: {
                freelancerDeliverableUrl: deliverableUrl,
                freelancerDeliverableUpdatedAt: new Date(),
                deliverableReviewStatus: "under_review",
                deliverableReviewedAt: null,
                deliverableReviewNotes: null,
            },
        },
        { new: true }
    ).populate('selectedFreelancer');

    return NextResponse.json(updated);
}

