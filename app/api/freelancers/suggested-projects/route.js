/**
 * GET /api/freelancers/suggested-projects?topN=10
 *
 * Returns the top-N open projects semantically matched to the currently
 * logged-in freelancer's profile, using HuggingFace embeddings.
 */
import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { dbConnect } from '@/lib/mongodb';
import Freelancer from '@/models/Freelancer';
import { suggestProjectsForFreelancer } from '@/lib/recommendationService';

export const dynamic = 'force-dynamic';

export async function GET(request) {
    const token = await getToken({
        req: { headers: request.headers },
        secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token?.id || !token?.email) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const topN = searchParams.get('topN') ? parseInt(searchParams.get('topN'), 10) : 10;

    await dbConnect();

    // Find the freelancer by email
    const freelancer = await Freelancer.findOne({ email: token.email.toLowerCase() });
    if (!freelancer) {
        return NextResponse.json({ success: false, error: 'Freelancer profile not found' }, { status: 404 });
    }

    try {
        const results = await suggestProjectsForFreelancer(freelancer._id, { topN });
        return NextResponse.json({ success: true, count: results.length, results });
    } catch (err) {
        const status = err.message.includes('not found') ? 404 : 500;
        return NextResponse.json({ success: false, error: err.message }, { status });
    }
}

