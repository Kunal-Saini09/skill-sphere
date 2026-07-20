"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";


export default function ContactPage() {
    const [status, setStatus] = useState({ kind: "idle", message: "" });

    async function onSubmit(e) {
        e.preventDefault();
        setStatus({ kind: "loading", message: "Sending your message…" });

        try {
            const form = e.currentTarget;
            const formData = new FormData(form);

            const res = await fetch("/api/contact", {
                method: "POST",
                body: formData,
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok) {
                setStatus({ kind: "success", message: "Message sent successfully. We’ll email you soon." });
                form.reset();
            } else {
                setStatus({ kind: "error", message: data?.error ? data.error : "Failed to send message." });
            }
        } catch {
            setStatus({ kind: "error", message: "Failed to send message." });
        }
    }

    return (
        <>
            <Navbar />
            <div className="min-h-screen w-full bg-white text-black">
                <div className="mx-auto max-w-4xl px-6 py-14">
                    <h1 className="text-4xl font-bold mb-3">Contact</h1>

                    <p className="text-[#5B6472] mb-8">
                        Have questions about Skill Sphere? Reach out using this form.
                    </p>

                    <div className="rounded-2xl border border-[#E4E0D4] bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.08)]">
                        {status.kind !== "idle" && (
                            <p
                                className={
                                    status.kind === "success"
                                        ? "mb-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-green-800"
                                        : status.kind === "loading"
                                            ? "mb-4 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-blue-800"
                                            : "mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-red-800"
                                }
                            >
                                {status.message}
                            </p>
                        )}
                        <form
                            className="space-y-4"
                            onSubmit={onSubmit}
                        >
                            <div>
                                <label className="block text-sm font-medium text-[#1B2430] mb-1">
                                    Name
                                </label>
                                <input
                                    name="name"
                                    className="w-full rounded-xl border border-[#E4E0D4] px-4 py-3 outline-none"
                                    placeholder="Your name"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#1B2430] mb-1">
                                    Email
                                </label>
                                <input
                                    name="email"
                                    type="email"
                                    className="w-full rounded-xl border border-[#E4E0D4] px-4 py-3 outline-none"
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#1B2430] mb-1">
                                    Message
                                </label>
                                <textarea
                                    name="message"
                                    className="w-full min-h-[130px] rounded-xl border border-[#E4E0D4] px-4 py-3 outline-none"
                                    placeholder="How can we help?"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="inline-block border-0 p-5 rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400 shadow-[0_20px_50px_rgba(0,0,0,0.2)]"
                            >
                                Send message
                            </button>

                            <p className="text-xs text-[#5B6472]">
                                We’ll email you once your message is received.
                            </p>
                        </form>
                    </div>

                    <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-2xl border border-[#E4E0D4] bg-white p-5">
                            <div className="text-xs uppercase tracking-[0.25em] text-[#8A8F98] mb-2">
                                Email
                            </div>
                            <div className="font-semibold text-[#1B2430]">support@skillsphere.com</div>
                        </div>
                        <div className="rounded-2xl border border-[#E4E0D4] bg-white p-5">
                            <div className="text-xs uppercase tracking-[0.25em] text-[#8A8F98] mb-2">
                                Response time
                            </div>
                            <div className="font-semibold text-[#1B2430]">Within 24 hours</div>
                        </div>
                        <div className="rounded-2xl border border-[#E4E0D4] bg-white p-5">
                            <div className="text-xs uppercase tracking-[0.25em] text-[#8A8F98] mb-2">
                                Location
                            </div>
                            <div className="font-semibold text-[#1B2430]">Remote worldwide</div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}

