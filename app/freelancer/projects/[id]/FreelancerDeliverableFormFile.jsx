"use client";

import { useState } from "react";

export default function FreelancerDeliverableFormFile({ projectId, deliverableReviewStatus }) {

    const [submitting, setSubmitting] = useState(false);

    const isUnderReview = deliverableReviewStatus === "under_review";
    const canSubmitFile = !isUnderReview && !deliverableReviewStatus?.includes("accepted");

    const [error, setError] = useState(null);

    const [file, setFile] = useState(null);

    async function submit() {
        if (submitting) return;
        setSubmitting(true);
        setError(null);

        try {
            if (!file) {
                throw new Error("Please choose a file before submitting.");
            }

            const freelancerEmail = window?.localStorage?.getItem("freelancerEmail");
            if (!freelancerEmail) {
                throw new Error("Freelancer email not found. Please log in again.");
            }

            const formData = new FormData();
            formData.append("deliverable", file);

            const res = await fetch(`/api/projects/${projectId}/deliverable-file`, {
                method: "POST",
                headers: {
                    "x-user-role": "freelancer",
                    "x-freelancer-email": freelancerEmail,
                    ...(window?.localStorage?.getItem("freelancerId")
                        ? { "x-freelancer-id": window.localStorage.getItem("freelancerId") }
                        : {}),
                },

                body: formData,

            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || `Failed to upload deliverable (HTTP ${res.status}).`);
            }

            window.location.reload();
            return data;
        } catch (e) {
            setError(e?.message || "Failed to upload deliverable.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            {isUnderReview ? (
                <p className="mb-3 rounded-md border border-[#E4E0D4] bg-white px-4 py-3 text-sm text-[#5B6472]">
                    File submitted. Project is currently under review.
                </p>
            ) : (
                <>
                    <label className="mb-2 block text-sm font-medium">Deliverable file (PDF/DOC/ZIP/etc.)</label>

                    <input
                        type="file"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="w-full rounded-md border border-[#D8D3C6] bg-white px-3 py-2 text-sm outline-none"
                        required
                        disabled={!canSubmitFile}
                    />

                    <p className="mt-2 text-xs text-[#8A8F98]">Upload a file for the client to review.</p>

                    <button
                        type="button"
                        disabled={!canSubmitFile || submitting}
                        onClick={submit}
                        className="mt-4 rounded-md bg-[#1B2430] px-6 py-3 text-sm font-medium text-[#F7F5F0] disabled:opacity-40"
                    >
                        {submitting ? "Uploading…" : "Submit for review"}
                    </button>
                </>
            )}

            {error && <p className="mt-3 text-sm text-[#B4483C]">{error}</p>}
        </div>
    );
}

