"use client";

import { useState } from "react";

export default function FreelancerDeliverableForm({ projectId, deliverableReviewStatus }) {
    const [deliverableUrl, setDeliverableUrl] = useState("");

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    const isUnderReview = deliverableReviewStatus === "under_review";
    const isReuploadRequested = deliverableReviewStatus === "reupload_requested";

    const canSubmit = !isUnderReview && !deliverableReviewStatus?.includes("accepted");


    async function submit() {
        if (submitting) return;

        const trimmedUrl = deliverableUrl.trim();
        if (!trimmedUrl) {
            setError("Please enter a deliverable URL before submitting.");
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const freelancerEmail = window?.localStorage?.getItem("freelancerEmail");
            if (!freelancerEmail) {
                throw new Error("Freelancer email not found. Please log in again.");
            }

            // This project is assigned to the freelancer.
            const res = await fetch(`/api/projects/${projectId}/deliverable`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-user-role": "freelancer",
                    "x-freelancer-email": freelancerEmail,
                    ...(window?.localStorage?.getItem("freelancerId")
                        ? { "x-freelancer-id": window.localStorage.getItem("freelancerId") }
                        : {}),
                },

                body: JSON.stringify({
                    url: trimmedUrl,
                    fileUrl: trimmedUrl,
                    deliverableUrl: trimmedUrl,
                }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data.error || `Failed to upload deliverable (HTTP ${res.status}).`);
            }

            setDeliverableUrl("");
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
            {isUnderReview && (
                <p className="mb-3 rounded-md border border-[#E4E0D4] bg-white px-4 py-3 text-sm text-[#5B6472]">
                    File submitted. Project is currently under review.
                </p>
            )}

            {!isUnderReview && (
                <>
                    <label className="mb-2 block text-sm font-medium">
                        Deliverable URL (file or link)
                    </label>

                    <input
                        type="url"
                        value={deliverableUrl}
                        onChange={(e) => setDeliverableUrl(e.target.value)}
                        placeholder="https://drive.google.com/... or https://github.com/..."
                        className="w-full rounded-md border border-[#D8D3C6] bg-white px-4 py-3 text-base outline-none focus:shadow-[0_0_0_3px_rgba(201,161,90,0.35)]"
                        required
                        disabled={!canSubmit}
                    />

                    <p className="mt-2 text-xs text-[#8A8F98]">
                        {isReuploadRequested
                            ? "Client requested reupload. Paste the updated URL."
                            : "Paste a URL for the client to review."}
                    </p>

                    <button
                        type="button"
                        disabled={!canSubmit || submitting}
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

