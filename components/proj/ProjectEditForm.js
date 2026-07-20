"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import SkillInput from "./SkillInput";

export default function ProjectEditForm({ project }) {
    const router = useRouter();

    const initialClientEmail = useMemo(() => project?.clientEmail || "", [project]);

    const [clientEmail, setClientEmail] = useState(initialClientEmail);
    const [title, setTitle] = useState(project?.title || "");
    const [description, setDescription] = useState(project?.description || "");
    const [skills, setSkills] = useState(project?.skills || []);
    const [budgetType, setBudgetType] = useState(project?.budgetType || "fixed");
    const [budget, setBudget] = useState(project?.budget != null ? String(project.budget) : "");
    const [timeline, setTimeline] = useState(project?.timeline || "");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const saved = window.localStorage.getItem("clientEmail");
        if (!saved) return;
        // Keep the same email the user posted with.
        setTimeout(() => {
            setClientEmail(saved.trim());
        }, 0);
    }, []);

    const isComplete =
        title.trim().length > 2 &&
        description.trim().length > 10 &&
        skills.length > 0 &&
        budget.trim().length > 0 &&
        Number(budget) > 0 &&
        clientEmail.trim().length > 3;

    async function handleSubmit(e) {
        e.preventDefault();
        if (!project?._id) return;
        if (!isComplete) return;

        setSubmitting(true);
        setError(null);

        window.localStorage.setItem("clientEmail", clientEmail.trim());

        try {
            const res = await fetch(`/api/projects/${project._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    clientEmail: clientEmail.trim(),
                    title,
                    description,
                    skills,
                    budgetType,
                    budget: Number(budget),
                    timeline: timeline || undefined,
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                throw new Error(data.error || "Something went wrong.");
            }

            router.push(`/projects/${project._id}`);
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Something went wrong.");
        } finally {
            setSubmitting(false);
        }
    }

    if (!project) {
        return <p className="text-[#8A8F98]">Loading…</p>;
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-7">
            <div>
                <label className="mb-2 block text-sm font-medium">Your email</label>
                <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-md border border-[#D8D3C6] bg-white px-4 py-3 text-base outline-none focus:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]"
                    required
                />
                <p className="mt-1 text-xs text-[#8A8F98]">
                    Used to verify you&apos;re editing the correct project.
                </p>
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium">Project title</label>
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Redesign our booking flow"
                    className="w-full rounded-md border border-[#D8D3C6] bg-white px-4 py-3 text-base outline-none focus:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]"
                    required
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium">What needs to get done</label>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={6}
                    placeholder="Scope, goals, and context a candidate would need to quote accurately."
                    className="w-full resize-y rounded-md border border-[#D8D3C6] bg-white px-4 py-3 text-base outline-none focus:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]"
                    required
                />
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium">Skills needed</label>
                <SkillInput skills={skills} onChange={setSkills} />
            </div>

            <div>
                <span className="mb-2 block text-sm font-medium">Price you&apos;re offering</span>
                <div className="mb-3 flex gap-3">
                    {["fixed", "hourly"].map((type) => (
                        <button
                            key={type}
                            type="button"
                            onClick={() => setBudgetType(type)}
                            className="rounded-md border px-4 py-2 text-sm capitalize"
                            style={{
                                borderColor: budgetType === type ? "#C9A15A" : "#D8D3C6",
                                backgroundColor: budgetType === type ? "#FBF3E4" : "#FFFFFF",
                                color: budgetType === type ? "#8A6A2A" : "#5B6472",
                            }}
                        >
                            {type === "fixed" ? "Fixed price" : "Hourly rate"}
                        </button>
                    ))}
                </div>
                <div className="flex items-center rounded-md border border-[#D8D3C6] bg-white px-4 focus-within:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]">
                    <span className="pr-2 text-base text-[#8A8F98]">$</span>
                    <input
                        type="number"
                        min={0}
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        placeholder={budgetType === "fixed" ? "2500" : "45"}
                        className="w-full bg-transparent py-3 text-base outline-none"
                        required
                    />
                    {budgetType === "hourly" && <span className="text-sm text-[#8A8F98]">/hr</span>}
                </div>
            </div>

            <div>
                <label className="mb-2 block text-sm font-medium">
                    Timeline <span className="text-[#8A8F98]">(optional)</span>
                </label>
                <input
                    type="text"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g. 3 week turnaround"
                    className="w-full rounded-md border border-[#D8D3C6] bg-white px-4 py-3 text-base outline-none focus:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]"
                />
            </div>

            {error && <p className="text-sm text-[#B4483C]">{error}</p>}

            <button
                type="submit"
                disabled={!isComplete || submitting}
                className="w-full rounded-md bg-[#1B2430] px-6 py-3 text-base font-medium text-[#F7F5F0] disabled:cursor-not-allowed disabled:opacity-40 md:w-auto"
            >
                {submitting ? "Saving…" : "Save changes"}
            </button>
        </form>
    );
}

