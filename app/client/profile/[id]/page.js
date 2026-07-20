"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import ProfileHeader from "@/components/profile/ProfileHeader";
import SkillsSection from "@/components/profile/SkillsSection";
import PortfolioGallery from "@/components/profile/PortfolioGallery";
import ExperienceTimeline from "@/components/profile/ExperienceTimeline";
import Certifications from "@/components/profile/Certifications";
import PricingSection from "@/components/profile/PricingSection";
import AvailabilityCalendar from "@/components/profile/AvailabilityCalendar";
import ResumeUpload from "@/components/profile/ResumeUpload";

export default function FreelancerProfileViewPage() {
    const { data: session, status } = useSession();
    const params = useParams();
    const router = useRouter();
    const freelancerId = params.id;

    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (status !== "authenticated" || !freelancerId) return;

        const fetchProfile = async () => {
            try {
                const res = await fetch(`/api/freelancers/${freelancerId}/profile`);
                if (!res.ok) {
                    const errData = await res.json();
                    throw new Error(errData.error || "Failed to load profile");
                }
                const data = await res.json();
                setProfile(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [status, freelancerId]);

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="text-center">
                    <div className="animate-spin h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
                    <p className="text-gray-500">Loading profile...</p>
                </div>
            </div>
        );
    }

    if (!session) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <p className="text-xl text-gray-500">Please log in to view profiles.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <div className="text-center">
                    <p className="text-xl text-red-500 mb-4">{error}</p>
                    <button
                        onClick={() => router.back()}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-white">
                <p className="text-xl text-gray-500">Freelancer not found.</p>
            </div>
        );
    }

    // Transform the merged profile data to match the expected format of Profile components
    const profileForComponents = {
        username: profile.email ? profile.email.split("@")[0]?.toLowerCase() : "",
        fullName: profile.fullName || profile.name || "Unknown",
        title: profile.title || "",
        bio: profile.bio || "",
        avatarUrl: profile.avatarUrl || "",
        location: profile.location || "",
        skills: Array.isArray(profile.skills)
            ? profile.skills.map((s, i) =>
                typeof s === "string"
                    ? { _id: `skill-${i}`, name: s, level: 50, category: "General", order: i }
                    : s
            )
            : [],
        portfolio: profile.portfolio || [],
        experience: profile.experience || [],
        certifications: profile.certifications || [],
        pricing: profile.pricing || { hourlyRate: profile.hourlyRate || 0, currency: "USD", milestonePlans: [] },
        availability: profile.availability || [],
        verification: profile.verification || null,
        resume: profile.resume || null,
    };

    return (
        <div className="min-h-screen bg-white">
            {/* Back button */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-gray-200 px-6 py-3">
                <button
                    onClick={() => router.push("/client/profile")}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 transition-colors"
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to all freelancers
                </button>
            </div>

            {/* Read-only profile view using the existing ProfileView sub-components */}
            <div className="mx-auto max-w-screen px-6 py-8 pb-28 md:px-20 lg:px-50">
                <div className="flex items-start justify-between gap-4">
                    <ProfileHeader
                        profile={profileForComponents}
                        editMode={false}
                        onChange={() => { }}
                    />
                </div>

                {profileForComponents.bio && (
                    <p className="font-body text-base leading-relaxed text-gray-700 max-w-2xl mt-8">
                        {profileForComponents.bio}
                    </p>
                )}

                <div className="mt-14 grid gap-14 md:grid-cols-[minmax(0,1fr)_20rem] lg:px-30">
                    <div className="space-y-14 md:order-1">
                        <SkillsSection
                            skills={profileForComponents.skills}
                            editMode={false}
                            onChange={() => { }}
                        />
                        <div className="rule-divider" />
                        <PortfolioGallery
                            username={profileForComponents.username}
                            items={profileForComponents.portfolio}
                            editMode={false}
                            onChange={() => { }}
                            onUploaded={() => { }}
                        />
                        <div className="rule-divider" />
                        <ExperienceTimeline
                            items={profileForComponents.experience}
                            editMode={false}
                            onChange={() => { }}
                        />
                        <div className="rule-divider" />
                        <ResumeUpload
                            username={profileForComponents.username}
                            resume={profileForComponents.resume}
                            editMode={false}
                            onUploaded={() => { }}
                        />
                        <div className="rule-divider" />
                        <Certifications
                            items={profileForComponents.certifications}
                            editMode={false}
                            onChange={() => { }}
                        />
                        <div className="rule-divider" />
                        <PricingSection
                            pricing={profileForComponents.pricing}
                            editMode={false}
                            onChange={() => { }}
                        />
                        <div className="rule-divider" />
                        <AvailabilityCalendar
                            slots={profileForComponents.availability}
                            editMode={false}
                            onChange={() => { }}
                        />
                    </div>

                    <aside className="space-y-8 md:order-2">
                        {/* Sidebar content can be added here */}
                    </aside>
                </div>
            </div>
        </div>
    );
}

