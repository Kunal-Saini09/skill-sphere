/**
 * lib/recommendationService.js
 *
 * Core matching logic:
 *  - Project -> Freelancers: blends semantic similarity with rating
 *  - Freelancer -> Projects: pure semantic similarity (projects have no rating)
 *
 * Server-side only (uses Mongoose models + the HF service).
 */
import dbConnect from './dbConnect';
import Freelancer from '../models/Freelancer';
import Project from '../models/Project';
import { getEmbedding, cosineSimilarity } from './huggingFaceService';

// How much weight similarity vs. rating gets in the freelancer ranking score.
// Tune based on what matters more for your platform.
const WEIGHTS = {
    similarity: 0.75,
    rating: 0.25,
};

/** Ensure a freelancer doc has an embedding; generate + save if missing. */
async function ensureFreelancerEmbedding(freelancer) {
    if (freelancer.embedding && freelancer.embedding.length) return freelancer;
    freelancer.embedding = await getEmbedding(freelancer.getEmbeddingText());
    freelancer.embeddingUpdatedAt = new Date();
    await freelancer.save();
    return freelancer;
}

/** Ensure a project doc has an embedding; generate + save if missing. */
async function ensureProjectEmbedding(project) {
    if (project.embedding && project.embedding.length) return project;
    project.embedding = await getEmbedding(project.getEmbeddingText());
    project.embeddingUpdatedAt = new Date();
    await project.save();
    return project;
}

/** Call whenever a freelancer's skills/bio change (e.g. from a profile-update route). */
export async function regenerateFreelancerEmbedding(freelancerId) {
    await dbConnect();
    const freelancer = await Freelancer.findById(freelancerId);
    if (!freelancer) throw new Error('Freelancer not found');
    freelancer.embedding = await getEmbedding(freelancer.getEmbeddingText());
    freelancer.embeddingUpdatedAt = new Date();
    await freelancer.save();
    return freelancer;
}

/** Call whenever a project's requirements/description change. */
export async function regenerateProjectEmbedding(projectId) {
    await dbConnect();
    const project = await Project.findById(projectId);
    if (!project) throw new Error('Project not found');
    project.embedding = await getEmbedding(project.getEmbeddingText());
    project.embeddingUpdatedAt = new Date();
    await project.save();
    return project;
}

/**
 * Suggest the best-fit freelancers for a given project.
 * score = 0.75 * similarity + 0.25 * (rating / 5)
 */
export async function suggestFreelancersForProject(
    projectId,
    { topN = 10, minSimilarity = 0.2 } = {}
) {
    await dbConnect();

    let project = await Project.findById(projectId);
    if (!project) throw new Error('Project not found');
    project = await ensureProjectEmbedding(project);

    // Only pull freelancers that already have embeddings, so a suggestion
    // request never triggers N sequential HF calls. Run the backfill script
    // once for existing data, then keep embeddings fresh via the
    // refresh-embedding route whenever a profile changes.
    const freelancers = await Freelancer.find({ embedding: { $exists: true, $ne: [] } });

    const scored = freelancers
        .map((f) => {
            const similarity = cosineSimilarity(project.embedding, f.embedding);
            const normalizedRating = (f.rating || 0) / 5;
            const score = WEIGHTS.similarity * similarity + WEIGHTS.rating * normalizedRating;
            return { freelancer: f, similarity, score };
        })
        .filter((s) => s.similarity >= minSimilarity)
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);

    return scored.map(({ freelancer, similarity, score }) => ({
        freelancer: {
            id: freelancer._id,
            name: freelancer.name,
            skills: freelancer.skills,
            rating: freelancer.rating,
            hourlyRate: freelancer.hourlyRate,
        },
        matchScore: Number(score.toFixed(4)),
        similarity: Number(similarity.toFixed(4)),
    }));
}

/**
 * Suggest the best-fit open projects for a given freelancer.
 * Pure semantic similarity — no rating factor (projects don't have ratings).
 */
export async function suggestProjectsForFreelancer(
    freelancerId,
    { topN = 10, minSimilarity = 0.2 } = {}
) {
    await dbConnect();

    let freelancer = await Freelancer.findById(freelancerId);
    if (!freelancer) throw new Error('Freelancer not found');
    freelancer = await ensureFreelancerEmbedding(freelancer);

    const projects = await Project.find({
        status: 'open',
        embedding: { $exists: true, $ne: [] },
    });

    const scored = projects
        .map((p) => ({ project: p, similarity: cosineSimilarity(freelancer.embedding, p.embedding) }))
        .filter((s) => s.similarity >= minSimilarity)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topN);

    return scored.map(({ project, similarity }) => ({
        project: {
            id: project._id,
            title: project.title,
            requiredSkills: project.requiredSkills,
            budget: project.budget,
            status: project.status,
        },
        matchScore: Number(similarity.toFixed(4)),
    }));
}
