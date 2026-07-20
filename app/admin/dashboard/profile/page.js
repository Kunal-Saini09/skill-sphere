"use client";

import { useEffect, useState } from "react";
import AdminNav from "@/components/AdminNav";

export default function AdminProfilePage() {
    const [freelancers, setFreelancers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [suspendingEmail, setSuspendingEmail] = useState("");

    const fetchFreelancers = async () => {
        setLoading(true);
        setError("");
        try {
            // Always fetch latest status from server after every refresh.
            const res = await fetch("/api/admin/freelancers", { cache: "no-store" });
            const data = await res.json();
            if (!res.ok) {
                setError(data?.error || "Failed to load freelancers");
                setFreelancers([]);
                return;
            }

            // Enrich with fresh suspension status per email (prevents stale values after POST).
            const list = Array.isArray(data?.freelancers) ? data.freelancers : [];
            const withStatus = await Promise.all(
                list.map(async (f) => {
                    try {
                        const sRes = await fetch(
                            `/api/admin/freelancer-status?email=${encodeURIComponent(String(f.email || ""))}`,
                            { cache: "no-store" }
                        );
                        if (!sRes.ok) return f;
                        const sData = await sRes.json();
                        return { ...f, isSuspended: !!sData.isSuspended };
                    } catch {
                        return f;
                    }
                })
            );

            setFreelancers(withStatus);
        } catch (e) {
            setError("Failed to load freelancers");
            setFreelancers([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // run async function inside effect
        (async () => {
            await fetchFreelancers();
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    const suspendOrUnsuspend = async (email, nextSuspended) => {
        setSuspendingEmail(email);
        setError("");
        try {
            const res = await fetch("/api/admin/freelancers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ freelancerEmail: email, suspended: nextSuspended }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(data?.error || "Failed to update freelancer");
                return;
            }

            // Re-fetch list immediately after update so we don't display stale suspension state.
            await fetchFreelancers();
        } catch {
            setError("Failed to update freelancer");
        } finally {
            setSuspendingEmail("");
        }
    };

    return (
        <>
            <AdminNav />
            <div className="bg-white text-black min-w-full min-h-screen m-auto">
                <div className="w-[60%] m-auto mt-5 mb-6 p-5">
                    <h1 className="m-auto w-fit text-3xl text-blue-500 font-serif mb-1">
                        Admin - Freelancers
                    </h1>
                    <p className="text-lg text-black font-sans m-auto w-fit">
                        View all freelancers and suspend/unsuspend.
                    </p>
                </div>

                <div className="w-full m-0 p-2 border-0 rounded-4xl bg-blue-300">
                    <div className="w-[90%] m-auto p-5 my-8">
                        {loading && <p>Loading...</p>}
                        {error && <p className="text-red-600 mb-4">{error}</p>}

                        {!loading && freelancers.length === 0 && (
                            <p>No freelancers found.</p>
                        )}

                        {!loading && freelancers.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {freelancers.map((f) => {
                                    const email = f.email;
                                    const suspended = !!f.isSuspended;
                                    return (
                                        <div
                                            key={f._id || email}
                                            className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)]"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                                        Freelancer
                                                    </p>
                                                    <p className="mt-2 text-xl font-bold">
                                                        {f.name}
                                                    </p>
                                                    <p className="text-sm text-black/70 mt-1 break-all">
                                                        {email}
                                                    </p>
                                                    <p className="text-sm text-black/70 mt-2">
                                                        Status: {suspended ? "Suspended" : "Active"}
                                                    </p>
                                                </div>

                                                <button
                                                    disabled={suspendingEmail === email}
                                                    onClick={() =>
                                                        suspendOrUnsuspend(email, !suspended)
                                                    }
                                                    className={
                                                        "border-0 w-fit flex items-center p-3 cursor-pointer rounded-2xl " +
                                                        (suspended
                                                            ? "bg-green-700 text-white hover:bg-green-500"
                                                            : "bg-red-700 text-white hover:bg-red-500")
                                                    }
                                                >
                                                    {suspendingEmail === email
                                                        ? "Updating..."
                                                        : suspended
                                                            ? "Unsuspend"
                                                            : "Suspend"}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

