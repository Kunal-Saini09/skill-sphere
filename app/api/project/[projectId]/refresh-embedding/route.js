/**
 * POST /api/projects/[projectId]/refresh-embedding
 *
 * Call this whenever a client creates or edits a project's title,
 * description, or required skills, so its embedding stays current.
 */
import { NextResponse } from 'next/server';
import { regenerateProjectEmbedding } from '../../../../../lib/recommendationService';

export async function POST(request, { params }) {
    const { projectId } = params;

    try {
        const project = await regenerateProjectEmbedding(projectId);
        return NextResponse.json({
            success: true,
            projectId: project._id,
            embeddingUpdatedAt: project.embeddingUpdatedAt,
        });
    } catch (err) {
        const status = err.message.includes('not found') ? 404 : 500;
        return NextResponse.json({ success: false, error: err.message }, { status });
    }
}
