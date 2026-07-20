"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

import FreelancerDeliverableForm from "./FreelancerDeliverableForm";
import FreelancerDeliverableFormFile from "./FreelancerDeliverableFormFile";


function normalizeFreelancersList(resJson) {

    if (Array.isArray(resJson)) return resJson;
    return resJson?.freelancers || [];
}

export default function FreelancerProjectDetailPage() {
    const params = useParams();
    const projectId = params?.id;

    const [project, setProject] = useState(null);


    const [freelancers, setFreelancers] = useState([]);
    const [loading, setLoading] = useState(true);

    async function load() {
        if (!projectId) return;
        setLoading(true);

        try {
            const [projectRes, freelancersRes] = await Promise.all([
                fetch(`/api/projects/${projectId}`),
                fetch(`/api/freelancers`),
            ]);

            const projectJson = await projectRes.json();
            const freelancersJson = await freelancersRes.json();

            setProject(projectRes.ok ? projectJson : null);
            setFreelancers(
                freelancersRes.ok ? normalizeFreelancersList(freelancersJson) : []
            );
        } catch {
            setProject(null);
            setFreelancers([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const t = setTimeout(() => load(), 0);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    const currentFreelancer = useMemo(() => {
        if (!project?.selectedFreelancer?._id) return null;
        return project.selectedFreelancer;
    }, [project]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-[#8A8F98]">Loading…</p>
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

    const freelancerIdForChat = currentFreelancer?._id;
    const clientIdForChat = project.clientId || project.clientEmail;

    // Ensure freelancer email is available for deliverable upload ownership headers
    // (uses localStorage set elsewhere in auth flow)
    const freelancerEmail = currentFreelancer?.email;

    return (
        <div className="min-h-screen w-full bg-linear-to-r from-blue-600 via-blue-400 to-blue-200">
            <div className="mx-auto max-w-5xl px-6 py-14">
                <div className="mb-12 rounded-lg border border-[#E4E0D4] bg-white p-7">
                    <div className="mb-3 flex items-start justify-between gap-4">
                        <h1 className="text-3xl" style={{ fontFamily: "Georgia, serif" }}>
                            {project.title}
                        </h1>

                        <span
                            className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
                            style={{
                                color: project.status === "assigned" ? "#3F5A3D" : "#8A6A2A",
                                backgroundColor:
                                    project.status === "assigned" ? "#EDF1EA" : "#FBF3E4",
                            }}
                        >
                            {project.status === "assigned" ? "Assigned" : "Open"}
                        </span>
                    </div>

                    <p className="mb-4 text-sm text-[#5B6472]">{project.description}</p>

                    <div className="mb-4 flex flex-wrap gap-1.5">
                        {project.skills.map((s) => (
                            <span
                                key={s}
                                className="rounded-full bg-[#EDF1EA] px-2.5 py-1 text-xs text-[#3F5A3D]"
                            >
                                {s}
                            </span>
                        ))}
                    </div>

                    <div className="flex items-center gap-6 text-sm text-[#5B6472]">
                        <span className="font-medium text-[#8A6A2A]">
                            ${project.budget}
                            {project.budgetType === "hourly" ? "/hr" : " fixed"}
                        </span>
                        {project.timeline && <span>{project.timeline}</span>}
                    </div>

                    {project.selectedFreelancer && (
                        <div className="mt-5 flex items-center gap-3 border-t border-dashed border-[#D8D3C6] pt-5">
                            <div
                                className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium text-white"
                                style={{ backgroundColor: project.selectedFreelancer.avatarColor }}
                            >
                                {project.selectedFreelancer.name.charAt(0)}
                            </div>
                            <p className="text-sm">
                                Assigned to <strong>{project.selectedFreelancer.name}</strong>
                            </p>
                        </div>
                    )}
                </div>

                <div className="rounded-lg border border-[#E4E0D4] bg-white p-6">
                    <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                        Chat with client
                    </p>

                    {freelancerIdForChat ? (
                        <button
                            type="button"
                            onClick={() => {
                                window.location.href = '/chat';
                            }}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
                        >
                            Open chat
                        </button>
                    ) : (
                        <p className="text-[#5B6472]">
                            This project is not assigned yet. Chat will be available once assigned.
                        </p>
                    )}

                </div>

                <div className="mt-6 rounded-lg border border-[#E4E0D4] bg-white p-6">
                    <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                        Deliver result for client review
                    </p>

                    {project.status !== "assigned" || !project.selectedFreelancer ? (
                        <p className="text-[#5B6472]">This project is not assigned yet.</p>
                    ) : (
                        <>
                            <div className="mt-2">
                                {/* Render only the file uploader for freelancer deliverables.
                                   This avoids hitting the URL endpoint (/deliverable) which is blocked when Freelancer.email is missing.
                                   If you truly need reupload_requested URL flow, implement it separately. */}
                                <div className="mt-6">
                                    <FreelancerDeliverableFormFile
                                        projectId={project._id}
                                        deliverableReviewStatus={project.deliverableReviewStatus}
                                    />
                                </div>
                            </div>
                        </>
                    )}


                    {project.freelancerClientRating != null && (
                        <div className="mt-5 rounded-lg bg-[#FBF3E4] p-4">
                            <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#8A6A2A]">
                                Client rating
                            </p>
                            <p className="text-sm text-[#1B2430]">
                                Client rating: <strong>{project.freelancerClientRating}</strong> / 5
                            </p>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}


