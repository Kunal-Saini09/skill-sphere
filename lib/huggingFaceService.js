/**
 * lib/huggingFaceService.js
 *
 * Wrapper around the Hugging Face Inference API for generating sentence
 * embeddings, plus a cosine similarity helper used for matching.
 *
 * IMPORTANT: This file must only ever be imported from server-side code
 * (API routes, server components, server actions) — never from a
 * client component — because it uses the secret HF_API_KEY.
 */
import axios from 'axios';

// Ensure env is loaded when this module is used in custom Node runtimes.
// Next typically loads env vars already, but some executions (e.g. custom
// server / tooling) may import modules before env is available.
if (!process.env.HF_API_KEY) {
    try {
        // dotenv is optional; fall back to a manual .env.local parser.
        try {
            const dotenv = await import('dotenv');
            const { join } = await import('path');
            dotenv.config({ path: join(process.cwd(), '.env.local') });
        } catch {
            const fs = await import('fs');
            const { join } = await import('path');
            const envPath = join(process.cwd(), '.env.local');
            if (fs.existsSync(envPath)) {
                const raw = fs.readFileSync(envPath, 'utf8');
                raw.split(/\r?\n/).forEach((line) => {
                    const trimmed = line.trim();
                    if (!trimmed || trimmed.startsWith('#')) return;
                    const idx = trimmed.indexOf('=');
                    if (idx === -1) return;
                    const key = trimmed.slice(0, idx).trim();
                    const val = trimmed.slice(idx + 1).trim();
                    if (process.env[key] === undefined) process.env[key] = val;
                });
            }
        }
    } catch {
        // ignore; we'll throw a clearer error in getClient()
    }
}

// Small, fast, good enough for skills/description matching. Swap for a

// bigger model (e.g. BAAI/bge-base-en-v1.5) for higher accuracy at the
// cost of latency, by setting HF_EMBEDDING_MODEL in your env.
const HF_MODEL = process.env.HF_EMBEDDING_MODEL || 'sentence-transformers/all-MiniLM-L6-v2';
const HF_API_URL = `https://api-inference.huggingface.co/pipeline/feature-extraction/${HF_MODEL}`;
const HF_API_KEY = process.env.HF_API_KEY;

function getClient() {
    if (!HF_API_KEY) {
        throw new Error(
            'HF_API_KEY is not set. Add it to .env.local (see README.md for setup steps).'
        );
    }
    return axios.create({
        baseURL: HF_API_URL,
        headers: {
            Authorization: `Bearer ${HF_API_KEY}`,
            'Content-Type': 'application/json',
        },
        timeout: 15000,
    });
}

/**
 * Get a single embedding vector for a piece of text.
 * Retries once if the model is still cold-starting on HF's side.
 */
export async function getEmbedding(text, { retryOnLoad = true } = {}) {
    if (!text || !text.trim()) {
        throw new Error('getEmbedding: text must be a non-empty string');
    }

    const client = getClient();

    try {
        const { data } = await client.post('', {
            inputs: text,
            options: { wait_for_model: true },
        });

        // Some models return token-level vectors ([tokens][dims]) instead of a
        // single pooled vector — mean-pool if so.
        if (Array.isArray(data) && Array.isArray(data[0])) {
            return meanPool(data);
        }
        return data;
    } catch (err) {
        const status = err.response?.status;
        const message = err.response?.data?.error;

        if (status === 503 && retryOnLoad) {
            await new Promise((r) => setTimeout(r, 2000));
            return getEmbedding(text, { retryOnLoad: false });
        }

        throw new Error(`HF embedding request failed${message ? `: ${message}` : ''} (status=${status || 'unknown'})`);

    }

}

/** Batch version — HF accepts an array of strings in a single call. */
export async function getEmbeddings(texts) {
    const client = getClient();
    const { data } = await client.post('', {
        inputs: texts,
        options: { wait_for_model: true },
    });
    return data.map((vec) => (Array.isArray(vec[0]) ? meanPool(vec) : vec));
}

function meanPool(tokenVectors) {
    const dims = tokenVectors[0].length;
    const sums = new Array(dims).fill(0);
    for (const vec of tokenVectors) {
        for (let i = 0; i < dims; i++) sums[i] += vec[i];
    }
    return sums.map((s) => s / tokenVectors.length);
}

export function cosineSimilarity(a, b) {
    if (!a || !b || a.length !== b.length) return 0;
    let dot = 0,
        normA = 0,
        normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
