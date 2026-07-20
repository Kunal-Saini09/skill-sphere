/**
 * GET /api/freelancers/[freelancerId]/suggested-projects?topN=10
 *
 * Returns ranked open-project matches for a freelancer, based on semantic
 * similarity between their skills/bio and each project's description.
 */
import { NextResponse } from 'next/server';
import { suggestProjectsForFreelancer } from '../../../../../lib/recommendationService';

export async function GET(request, { params }) {
    const { freelancerId } = params;
    const { searchParams } = new URL(request.url);
    const topN = searchParams.get('topN') ? parseInt(searchParams.get('topN'), 10) : 10;

    try {
        const results = await suggestProjectsForFreelancer(freelancerId, { topN });
        return NextResponse.json({ success: true, count: results.length, results });
    } catch (err) {
        const status = err.message.includes('not found') ? 404 : 500;
        return NextResponse.json({ success: false, error: err.message }, { status });
    }
}
