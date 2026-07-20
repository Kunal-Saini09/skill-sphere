"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProjectEditForm from "@/components/proj/ProjectEditForm";

export default function EditProjectPage() {
    const params = useParams();
    const router = useRouter();

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    async function load() {
        setLoading(true);
        setError(null);

        try {
            const res = await fetch(`/api/projects/${params.id}`);
            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data.error || "Failed to load project.");
                setProject(null);
                return;
            }
            setProject(data);
        } catch {
            setError("Network error while loading project.");
            setProject(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!params?.id) return;
        setTimeout(() => {
            load();
        }, 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [params?.id]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-[#8A8F98]">Loading…</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="max-w-lg rounded-lg border border-[#E4E0D4] bg-white p-6">
                    <p className="text-[#B4483C]">{error}</p>
                    <button
                        className="mt-4 rounded-md bg-[#1B2430] px-4 py-2 text-sm font-medium text-[#F7F5F0]"
                        onClick={() => router.back()}
                        type="button"
                    >
                        Go back
                    </button>
                </div>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-[#B4483C]">Project not found.</p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-2xl px-6 py-14">
            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                Edit brief
            </p>
            <h1 className="mb-2 text-4xl" style={{ fontFamily: "Georgia, serif" }}>
                {project.title}
            </h1>
            <p className="mb-10 text-base text-[#5B6472]">
                Update your project details. Changes will apply immediately.
            </p>

            <ProjectEditForm project={project} />
        </div>
    );
}

