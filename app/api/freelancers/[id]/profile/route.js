import { NextResponse } from 'next/server';
import { dbConnect } from '@/lib/mongodb';
import Freelancer from '@/models/Freelancer';
import Profile from '@/models/Profile';

export const dynamic = 'force-dynamic';

// GET /api/freelancers/[id]/profile
// Returns freelancer basic info merged with rich profile data (if available)
export async function GET(_req, { params }) {
    await dbConnect();

    const { id } = await params;

    // Fetch the freelancer by _id
    const freelancer = await Freelancer.findById(id).lean();
    if (!freelancer) {
        return NextResponse.json({ error: 'Freelancer not found' }, { status: 404 });
    }

    // Try to find a Profile associated with this freelancer
    // The Profile model uses `username` as key, while Freelancer has `email`.
    // Derive username from email (everything before @) as a convention.
    let profile = null;
    if (freelancer.email) {
        const derivedUsername = freelancer.email.split('@')[0]?.toLowerCase();
        if (derivedUsername) {
            profile = await Profile.findOne({ username: derivedUsername }).lean();
        }
    }

    // Merge profile data into the response, with freelancer fields taking precedence
    // for overlapping fields like name, title, bio, skills.
    const merged = {
        ...freelancer,
        // Include rich profile fields if available
        fullName: profile?.fullName || freelancer.name,
        title: profile?.title || freelancer.title,
        bio: profile?.bio || freelancer.bio,
        skills: profile?.skills?.length ? profile.skills : freelancer.skills,
        avatarUrl: profile?.avatarUrl || null,
        location: profile?.location || null,
        portfolio: profile?.portfolio || [],
        experience: profile?.experience || [],
        certifications: profile?.certifications || [],
        pricing: profile?.pricing || { hourlyRate: freelancer.hourlyRate, currency: 'USD', milestonePlans: [] },
        availability: profile?.availability || [],
        verification: profile?.verification || null,
        resume: profile?.resume || null,
        hasRichProfile: !!profile,
    };

    return NextResponse.json(merged);
}

