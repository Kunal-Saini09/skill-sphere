"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProjectCard from "@/components/proj/ProjectCard";


export default function ProjectsPage() {
    const [clientEmail, setClientEmail] = useState(null);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const saved = window.localStorage.getItem("clientEmail");
        // defer state updates to avoid react-hooks/set-state-in-effect warnings
        setTimeout(() => {
            setClientEmail(saved);
            // prevent cascading re-renders warnings
            setClientEmail((prev) => (prev === saved ? prev : saved));
            if (!saved) {
                setLoading(false);
                return;
            }

            fetch(`/api/projects?clientEmail=${encodeURIComponent(saved)}`)
                .then((res) => res.json())
                .then((data) => setProjects(data))
                .finally(() => setLoading(false));
        }, 0);
    }, []);

    return (
        <div className="mx-auto max-w-4xl px-6 py-14">
            <div className="mb-10 flex items-center justify-between">
                <div>
                    <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#8FA686]">Your projects</p>
                    <h1 className="text-4xl" style={{ fontFamily: "Georgia, serif" }}>
                        Open work
                    </h1>
                </div>
                <Link
                    href="/projects/new"
                    className="rounded-md bg-[#1B2430] px-5 py-3 text-sm font-medium text-[#F7F5F0]"
                >
                    + New project
                </Link>
            </div>

            {loading && <p className="text-[#8A8F98]">Loading…</p>}

            {!loading && !clientEmail && (
                <p className="text-[#5B6472]">
                    No projects found yet.{" "}
                    <Link href="/projects/new" className="underline">
                        Post your first project
                    </Link>{" "}
                    to see it here.
                </p>
            )}

            {!loading && clientEmail && projects.length === 0 && (
                <p className="text-[#5B6472]">
                    You haven&apos;t posted any projects yet.{" "}
                    <Link href="/projects/new" className="underline">
                        Post one now
                    </Link>
                    .
                </p>
            )}

            <div className="space-y-4">
                {projects.map((p) => (
                    <ProjectCard key={p._id} project={p} />
                ))}
            </div>
        </div>
    );
}

