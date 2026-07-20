"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function FreelancerProjectsPage() {
    const [freelancerProjects, setFreelancerProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const t = setTimeout(async () => {
            try {
                const res = await fetch("/api/projects");
                const data = await res.json();
                setFreelancerProjects(Array.isArray(data) ? data : []);
            } catch {
                setFreelancerProjects([]);
            } finally {
                setLoading(false);
            }
        }, 0);

        return () => clearTimeout(t);
    }, []);

    return (
        <div className="mx-auto max-w-4xl px-6 py-14">
            <div className="mb-10">
                <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                    Projects
                </p>
                <h1 className="text-4xl" style={{ fontFamily: "Georgia, serif" }}>
                    Browse open work
                </h1>
            </div>

            {loading && <p className="text-[#8A8F98]">Loading…</p>}

            {!loading && freelancerProjects.length === 0 && (
                <p className="text-[#5B6472]">No projects found.</p>
            )}

            <div className="space-y-4">
                {freelancerProjects.map((p) => (
                    <Link
                        key={p._id}
                        href={`/freelancer/projects/${p._id}`}
                        className="block rounded-lg border border-[#E4E0D4] bg-white p-6 transition-shadow hover:shadow-[0_10px_24px_-16px_rgba(27,36,48,0.35)]"
                    >
                        <div className="mb-2 flex items-start justify-between gap-4">
                            <h2 className="text-xl" style={{ fontFamily: "Georgia, serif" }}>
                                {p.title}
                            </h2>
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
                ))}
            </div>
        </div>
    );
}

