/**
 * GET /api/projects/[projectId]/suggested-freelancers?topN=10
 *
 * Returns ranked freelancer matches for a project, blending semantic
 * skill/description similarity with freelancer rating.
 */
import { NextResponse } from 'next/server';
import { suggestFreelancersForProject } from '../../../../../lib/recommendationService';

export async function GET(request, { params }) {
    const { projectId } = params;
    const { searchParams } = new URL(request.url);
    const topN = searchParams.get('topN') ? parseInt(searchParams.get('topN'), 10) : 10;

    try {
        const results = await suggestFreelancersForProject(projectId, { topN });
        return NextResponse.json({ success: true, count: results.length, results });
    } catch (err) {
        const status = err.message.includes('not found') ? 404 : 500;
        return NextResponse.json({ success: false, error: err.message }, { status });
    }
}
