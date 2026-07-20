/**
 * POST /api/freelancers/[freelancerId]/refresh-embedding
 *
 * Call this whenever a freelancer updates their skills or bio, so their
 * embedding stays in sync with their current profile text.
 */
import { NextResponse } from 'next/server';
import { regenerateFreelancerEmbedding } from '../../../../../lib/recommendationService';

export async function POST(request, { params }) {
    const { freelancerId } = params;

    try {
        const freelancer = await regenerateFreelancerEmbedding(freelancerId);
        return NextResponse.json({
            success: true,
            freelancerId: freelancer._id,
            embeddingUpdatedAt: freelancer.embeddingUpdatedAt,
        });
    } catch (err) {
        const status = err.message.includes('not found') ? 404 : 500;
        return NextResponse.json({ success: false, error: err.message }, { status });
    }
}
