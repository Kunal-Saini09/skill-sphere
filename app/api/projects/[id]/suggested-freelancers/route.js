/**
 * GET /api/projects/[id]/suggested-freelancers?topN=10
 *
 * Returns the top-N freelancers best matched to a given project, using
 * HuggingFace embedding similarity blended with rating.
 */
import { NextResponse } from 'next/server';
import { suggestFreelancersForProject } from '@/lib/recommendationService';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const topN = searchParams.get('topN') ? parseInt(searchParams.get('topN'), 10) : 10;

    try {
        const results = await suggestFreelancersForProject(id, { topN });
        return NextResponse.json({ success: true, count: results.length, results });
    } catch (err) {
        const status = err.message.includes('not found') ? 404 : 500;
        return NextResponse.json({ success: false, error: err.message }, { status });
    }
}

