"use client";

import { useState } from "react";

export default function RatingBox({ clientEmail, projectId, onRated }) {
    const [rating, setRating] = useState(5);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState(null);

    async function submit() {
        if (submitting) return;
        setSubmitting(true);
        setError(null);

        try {
            const res = await fetch(`/api/projects/${projectId}/rating`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",

                },
                body: JSON.stringify({ rating: Number(rating) }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Failed to submit rating.");

            await onRated?.(data);
        } catch (e) {
            setError(e?.message || "Failed to submit rating.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div>
            <div className="mb-3 flex items-center gap-3">
                {[1, 2, 3, 4, 5].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        className="rounded-md border border-[#D8D3C6] bg-white px-3 py-2 text-sm font-medium"
                        style={{
                            borderColor: rating === n ? "#C9A15A" : "#D8D3C6",
                            backgroundColor: rating === n ? "#FBF3E4" : "#FFFFFF",
                            color: rating === n ? "#8A6A2A" : "#5B6472",
                        }}
                    >
                        {n}
                    </button>
                ))}
            </div>

            <button
                type="button"
                disabled={submitting}
                onClick={submit}
                className="rounded-md bg-[#1B2430] px-4 py-2 text-sm font-medium text-[#F7F5F0] disabled:opacity-40"
            >
                {submitting ? "Submitting…" : "Submit rating"}
            </button>

            {error && <p className="mt-3 text-sm text-[#B4483C]">{error}</p>}
        </div>
    );
}

