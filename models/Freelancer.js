import mongoose, { Schema } from "mongoose";

const SkillSchema = new Schema(
    {
        name: { type: String, required: true, trim: true },
        level: { type: Number, min: 0, max: 100, default: 50 },
        category: { type: String, default: "General", trim: true },
        order: { type: Number, default: 0 },
    },
    { _id: true }
);

const FreelancerSchema = new Schema(
    {
        name: { type: String, required: true, trim: true },
        title: { type: String, trim: true },
        bio: { type: String, trim: true },
        avatarColor: { type: String, default: "#1B2430" },
        rating: { type: Number, default: 2.5 },
        hourlyRate: { type: Number, default: 25 },

        // Keep as simple string array to match existing UI code
        skills: { type: [String], default: [] },

        // Optional richer structure (not required by current UI)
        skillLevels: { type: [SkillSchema], default: [] },

        // Needed for deliverable ownership checks (email-based)
        email: { type: String, lowercase: true, trim: true, unique: true },

        // Persist original user role used to create this freelancer profile
        role: { type: String, trim: true, default: 'student' },

        // AI embedding vector for semantic matching
        embedding: { type: [Number], default: [] },
        embeddingUpdatedAt: { type: Date, default: null },

    },
    { timestamps: true }
);

// Generate searchable text from freelancer profile for embedding
FreelancerSchema.methods.getEmbeddingText = function () {
    const parts = [
        this.name || '',
        this.title || '',
        this.bio || '',
        ...(this.skills || []),
        ...(this.skillLevels || []).map((s) => s.name || ''),
    ];
    return parts.filter(Boolean).join('. ').trim();
};

export default mongoose.models.Freelancer || mongoose.model("Freelancer", FreelancerSchema);

