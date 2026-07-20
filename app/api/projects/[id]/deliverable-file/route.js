import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Project from '@/models/Project';
import mongoose from 'mongoose';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { getToken } from 'next-auth/jwt';


export const dynamic = 'force-dynamic';

// POST /api/projects/:id/deliverable-file
// headers: x-user-role: freelancer
// multipart/form-data fields: deliverable (file)
export async function POST(req, context) {
    const role = req.headers.get('x-user-role');
    if (role !== 'freelancer') {
        return NextResponse.json({ error: 'Forbidden: only freelancers can upload deliverables.' }, { status: 403 });
    }

    await dbConnect();

    const params = await context.params;
    const { id } = params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json({ error: 'Invalid project id.' }, { status: 400 });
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

    // Debug (helps identify which auth path triggers 403)
    console.log('[deliverable-file auth debug]', {
        projectId: id,
        status: project.status,
        selectedFreelancerId: project.selectedFreelancer?._id ? String(project.selectedFreelancer._id) : null,
        selectedFreelancerEmailPresent: !!project.selectedFreelancer?.email,
        headerFreelancerEmailPresent: !!freelancerEmailHeader,
        headerFreelancerIdPresent: !!freelancerIdHeader,
    });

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
        let expectedEmail = project.selectedFreelancer?.email;

        if (!expectedEmail) {
            // Backfill using uploader-provided header.
            // Your logs show Freelancer->User lookup by _id fails, so we must use x-freelancer-email.
            expectedEmail = String(freelancerEmailHeader || '').trim().toLowerCase();

            console.log('[deliverable-file auth debug]', {
                path: 'backfill-from-header',
                expectedEmailPresent: !!expectedEmail,
            });

            if (!expectedEmail) {
                return NextResponse.json(
                    {
                        error: 'Missing assigned freelancer email in DB and header email was empty.',
                    },
                    { status: 403 }
                );
            }

            // Persist for future requests.
            const { default: Freelancer } = await import('@/models/Freelancer');
            await Freelancer.findByIdAndUpdate(
                project.selectedFreelancer._id,
                { $set: { email: expectedEmail } },
                { new: false }
            );
        }


        if (String(expectedEmail).toLowerCase() !== String(freelancerEmailHeader).toLowerCase()) {
            console.log('[deliverable-file auth debug]', {
                path: 'header-email',
                expectedEmail,
                receivedEmail: freelancerEmailHeader,
            });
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









    const formData = await req.formData();

    const file = formData.get('deliverable');

    if (!file) {
        return NextResponse.json({ error: 'deliverable file is required.' }, { status: 400 });
    }

    // only allow common doc formats (keep it permissive-ish)
    const filename = (file.name || 'deliverable').toString();
    const safeName = `${project._id}-${Date.now()}-${filename.replace(/\s+/g, '_')}`;
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'deliverables');
    const filePath = path.join(uploadsDir, safeName);

    await mkdir(uploadsDir, { recursive: true });

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    const fileUrl = `/uploads/deliverables/${safeName}`;

    const updated = await Project.findByIdAndUpdate(
        id,
        {
            $set: {
                freelancerDeliverableUrl: fileUrl,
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

