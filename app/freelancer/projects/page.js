"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function FreelancerProjectsPage() {
    const [freelancerProjects, setFreelancerProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [aiRecommended, setAiRecommended] = useState(null);
    const [aiLoading, setAiLoading] = useState(false);

    useEffect(() => {
        const t = setTimeout(async () => {
            try {
                const [projectsRes, aiRes] = await Promise.all([
                    fetch("/api/projects"),
                    fetch("/api/freelancers/suggested-projects?topN=10").catch(() => null),
                ]);

                const data = await projectsRes.json();
                const projects = Array.isArray(data) ? data : [];
                setFreelancerProjects(projects);

                // Process AI suggestions
                if (aiRes && aiRes.ok) {
                    const aiData = await aiRes.json();
                    if (aiData.success && aiData.results) {
                        // Filter to only include projects that exist in the full list
                        const validIds = new Set(projects.map((p) => p._id));
                        const filtered = aiData.results.filter((r) => validIds.has(r.project?.id));
                        setAiRecommended(filtered);
                    }
                }
            } catch {
                setFreelancerProjects([]);
            } finally {
                setLoading(false);
                setAiLoading(false);
            }
        }, 0);

        return () => clearTimeout(t);
    }, []);

    // Build a map of projectId -> AI score for display
    const aiScoreMap = {};
    if (aiRecommended) {
        aiRecommended.forEach((r) => {
            if (r.project?.id) {
                aiScoreMap[r.project.id] = r.matchScore;
            }
        });
    }

    // Sort projects: AI-scored first, then by status (open first), then by date
    const sortedProjects = [...freelancerProjects].sort((a, b) => {
        const aAi = aiScoreMap[a._id] || 0;
        const bAi = aiScoreMap[b._id] || 0;
        if (aAi !== bAi) return bAi - aAi;
        // Open projects before assigned
        if (a.status !== b.status) return a.status === "open" ? -1 : 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const hasAiRecommendations = aiRecommended && aiRecommended.length > 0;

    return (
        <div className="mx-auto max-w-4xl px-6 py-14">
            <div className="mb-10">
                <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                    Projects
                </p>
                <h1 className="text-4xl" style={{ fontFamily: "Georgia, serif" }}>
                    Browse open work
                </h1>
                {aiLoading && (
                    <p className="mt-2 text-sm text-purple-500 italic">AI finding best matches...</p>
                )}
                {hasAiRecommendations && !aiLoading && (
                    <p className="mt-2 text-xs text-purple-600 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        Sorted by AI skill match
                    </p>
                )}
            </div>

            {loading && <p className="text-[#8A8F98]">Loading…</p>}

            {!loading && sortedProjects.length === 0 && (
                <p className="text-[#5B6472]">No projects found.</p>
            )}

            <div className="space-y-4">
                {sortedProjects.map((p) => {
                    const aiScore = aiScoreMap[p._id];
                    return (
                        <Link
                            key={p._id}
                            href={`/freelancer/projects/${p._id}`}
                            className="block rounded-lg border border-[#E4E0D4] bg-white p-6 transition-shadow hover:shadow-[0_10px_24px_-16px_rgba(27,36,48,0.35)]"
                        >
                            <div className="mb-2 flex items-start justify-between gap-4">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-xl" style={{ fontFamily: "Georgia, serif" }}>
                                        {p.title}
                                    </h2>
                                    {aiScore && aiScore >= 0.4 && (
                                        <span className="rounded-full bg-purple-100 text-purple-700 px-2 py-0.5 text-[10px] font-semibold">
                                            AI {Math.round(aiScore * 100)}% match
                                        </span>
                                    )}
                                </div>
                                <span
                                    className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
                                    style={{
                                        color: p.status === "assigned" ? "#3F5A3D" : "#8A6A2A",
                                        backgroundColor:
                                            p.status === "assigned" ? "#EDF1EA" : "#FBF3E4",
                                    }}
                                >
                                    {p.status === "assigned" ? "Assigned" : "Open"}
                                </span>
                            </div>

                            <p className="mb-3 line-clamp-2 text-sm text-[#5B6472]">{p.description}</p>

                            <div className="flex items-center justify-between gap-4">
                                <div className="flex flex-wrap gap-1.5">
                                    {(p.skills || []).map((s) => (
                                        <span
                                            key={s}
                                            className="rounded-full bg-[#F7F5F0] px-2.5 py-1 text-xs text-[#5B6472]"
                                        >
                                            {s}
                                        </span>
                                    ))}
                                </div>

                                <p className="whitespace-nowrap text-sm font-medium text-[#8A6A2A]">
                                    ${p.budget}
                                    {p.budgetType === "hourly" ? "/hr" : ""}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}


