"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ClientProfileListingPage() {
    const { data: session, status } = useSession();
    const router = useRouter();

    const [freelancers, setFreelancers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    useEffect(() => {
        if (status !== "authenticated") return;

        const fetchFreelancers = async () => {
            try {
                const res = await fetch("/api/freelancers");
                const data = await res.json();
                if (res.ok) {
                    // data is either { count, freelancers } or direct array
                    const list = Array.isArray(data)
                        ? data
                        : data.freelancers ?? [];
                    setFreelancers(list);
                }
            } catch (err) {
                console.error("Failed to fetch freelancers", err);
            } finally {
                setLoading(false);
            }
        };

        fetchFreelancers();
    }, [status]);

    if (status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <p className="text-xl text-gray-500">Loading...</p>
            </div>
        );
    }

    if (!session) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <p className="text-xl text-gray-500">Please log in to view freelancers.</p>
            </div>
        );
    }

    // Filter freelancers based on search input
    const filtered = freelancers.filter((f) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
            (f.name && f.name.toLowerCase().includes(q)) ||
            (f.title && f.title.toLowerCase().includes(q)) ||
            (f.skills && f.skills.some((s) => typeof s === "string" && s.toLowerCase().includes(q))) ||
            (f.skills && f.skills.some((s) => typeof s === "object" && s.name && s.name.toLowerCase().includes(q)))
        );
    });

    return (
        <div className="min-h-screen bg-white text-black px-6 py-8">
            <div className="max-w-6xl mx-auto">
                <h1 className="text-3xl font-bold text-blue-600 mb-2">Browse Freelancers</h1>
                <p className="text-gray-600 mb-6">
                    Click on a freelancer card to view their full profile.
                </p>

                {/* Search Bar */}
                <div className="mb-8">
                    <input
                        type="text"
                        placeholder="Search by name, title, or skill..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full max-w-md border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                    />
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                            <div
                                key={n}
                                className="rounded-xl border border-gray-200 bg-gray-50 p-6 animate-pulse"
                            >
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-12 h-12 rounded-full bg-gray-200" />
                                    <div className="space-y-2">
                                        <div className="h-4 w-32 bg-gray-200 rounded" />
                                        <div className="h-3 w-24 bg-gray-200 rounded" />
                                    </div>
                                </div>
                                <div className="h-3 w-full bg-gray-200 rounded mb-3" />
                                <div className="flex gap-2 mb-4">
                                    <div className="h-6 w-16 bg-gray-200 rounded-full" />
                                    <div className="h-6 w-20 bg-gray-200 rounded-full" />
                                </div>
                                <div className="h-4 w-24 bg-gray-200 rounded" />
                            </div>
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="text-center py-16">
                        <p className="text-xl text-gray-400">No freelancers found</p>
                        {search && (
                            <p className="text-sm text-gray-400 mt-2">
                                Try adjusting your search query.
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filtered.map((freelancer) => (
                            <FreelancerProfileCard
                                key={freelancer._id}
                                freelancer={freelancer}
                                onClick={() => router.push(`/client/profile/${freelancer._id}`)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function FreelancerProfileCard({ freelancer, onClick }) {
    // Get the first letter for avatar
    const initial = freelancer.name ? freelancer.name.charAt(0).toUpperCase() : "?";

    // Extract skills as strings (could be string array or object array)
    const skillNames = Array.isArray(freelancer.skills)
        ? freelancer.skills.map((s) => (typeof s === "string" ? s : s.name || ""))
        : [];

    return (
        <div
            onClick={onClick}
            className="rounded-xl border border-gray-200 bg-white p-6 cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-1 hover:border-blue-300"
        >
            {/* Header: Avatar + Name + Rating */}
            <div className="flex items-center gap-3 mb-4">
                <div
                    className="flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white shrink-0"
                    style={{ backgroundColor: freelancer.avatarColor || "#1B2430" }}
                >
                    {initial}
                </div>
                <div className="min-w-0">
                    <p className="font-semibold text-gray-900 truncate">
                        {freelancer.name}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                        {freelancer.title || "Freelancer"}
                    </p>
                </div>
                <span className="ml-auto text-sm text-amber-600 shrink-0">
                    ★ {freelancer.rating ? freelancer.rating.toFixed(1) : "0.0"}
                </span>
            </div>

            {/* Bio */}
            {freelancer.bio && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {freelancer.bio}
                </p>
            )}

            {/* Skills */}
            {skillNames.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-4">
                    {skillNames.slice(0, 5).map((skill, idx) => (
                        <span
                            key={idx}
                            className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-1 text-xs font-medium"
                        >
                            {skill}
                        </span>
                    ))}
                    {skillNames.length > 5 && (
                        <span className="rounded-full bg-gray-100 text-gray-500 px-2.5 py-1 text-xs">
                            +{skillNames.length - 5}
                        </span>
                    )}
                </div>
            )}

            {/* Rate & View CTA */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm font-semibold text-gray-900">
                    ${freelancer.hourlyRate ?? "—"}/hr
                </span>
                <span className="text-xs text-blue-600 font-medium hover:text-blue-800 transition-colors">
                    View Profile →
                </span>
            </div>
        </div>
    );
}

