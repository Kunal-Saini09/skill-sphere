/**
 * scripts/backfillEmbeddings.js
 *
 * One-off script to populate embeddings for all existing freelancers and
 * projects that don't have one yet. Run this once after adding the
 * embedding fields to your schemas, or any time you bulk-import data.
 *
 * This runs as a plain Node script (not inside Next.js), so it loads env
 * vars manually and connects to Mongo directly rather than importing
 * dbConnect (which is written for Next.js's request lifecycle).
 *
 * Usage:
 *   node scripts/backfillEmbeddings.js
 *
 * Note: since this repo uses ES modules in app/ and lib/ (import/export),
 * make sure your package.json has "type": "module", or run this script
 * with a .mjs extension / adjust requires to imports as needed for your
 * Next.js version's module setup.
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import Freelancer from '../models/Freelancer.js';
import Project from '../models/Project.js';
import { getEmbedding } from '../lib/huggingFaceService.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/your-db';

async function run() {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const freelancers = await Freelancer.find({
        $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }],
    });
    console.log(`Backfilling ${freelancers.length} freelancers...`);
    for (const f of freelancers) {
        try {
            f.embedding = await getEmbedding(f.getEmbeddingText());
            f.embeddingUpdatedAt = new Date();
            await f.save();
            console.log(`  ok: ${f.name}`);
        } catch (err) {
            console.error(`  failed: ${f.name}: ${err.message}`);
        }
    }

    const projects = await Project.find({
        $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }],
    });
    console.log(`Backfilling ${projects.length} projects...`);
    for (const p of projects) {
        try {
            p.embedding = await getEmbedding(p.getEmbeddingText());
            p.embeddingUpdatedAt = new Date();
            await p.save();
            console.log(`  ok: ${p.title}`);
        } catch (err) {
            console.error(`  failed: ${p.title}: ${err.message}`);
        }
    }

    console.log('Done.');
    await mongoose.disconnect();
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
