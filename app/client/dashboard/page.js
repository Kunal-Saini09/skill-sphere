"use client";

import { signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function TeacherDashboardPage() {
    const { data: session, status } = useSession();

    const [stats, setStats] = useState({
        projectsPosted: 0,
        projectsHired: 0,
        amountGiven: 0,
    });
    const [statsLoading, setStatsLoading] = useState(true);

    useEffect(() => {
        if (status !== "authenticated") return;

        const t = setTimeout(async () => {
            try {
                const res = await fetch("/api/client/dashboard-stats");
                const data = await res.json();
                if (res.ok && data) {
                    setStats({
                        projectsPosted:
                            typeof data.projectsPosted === "number" ? data.projectsPosted : 0,
                        projectsHired:
                            typeof data.projectsHired === "number" ? data.projectsHired : 0,
                        amountGiven:
                            typeof data.amountGiven === "number" ? data.amountGiven : 0,
                    });
                } else {
                    setStats({ projectsPosted: 0, projectsHired: 0, amountGiven: 0 });
                }
            } catch {
                setStats({ projectsPosted: 0, projectsHired: 0, amountGiven: 0 });
            } finally {
                setStatsLoading(false);
            }
        }, 0);

        return () => clearTimeout(t);
    }, [status]);

    if (status === "loading") {
        return <p style={{ textAlign: "center", marginTop: 60 }}>Loading...</p>;
    }

    if (!session) {
        return <p style={{ textAlign: "center", marginTop: 60 }}>Redirecting...</p>;
    }

    const user = session.user;

    const fmtMoney = (n) => {
        try {
            return new Intl.NumberFormat(undefined, {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
            }).format(n || 0);
        } catch {
            return `$${Math.round(n || 0)}`;
        }
    };

    return (
        <div className="bg-white text-black min-w-full min-h-screen m-auto ">
            <div className="w-[50%] m-auto mt-5 mb-6 p-5">
                <h1 className="m-auto w-fit text-3xl text-blue-500 font-serif mb-1">
                    Client Dashboard
                </h1>
                <p className="text-lg text-black font-sans m-auto w-fit">
                    Welcome, {user.name}
                </p>
            </div>

            {/* Counters */}
            <div className="w-full m-0 p-2 border-0 rounded-4xl bg-blue-300">
                <div className="w-[90%] m-auto p-5 my-8">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div
                            className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(0,0,0,0.18)] hover:rotate-[0.5deg] will-change-transform"
                        >
                            <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                Projects posted
                            </p>
                            <p
                                className="mt-3 text-4xl font-bold"
                                style={{ color: "#1B2430" }}
                            >
                                <span className="tabular-nums">
                                    {statsLoading ? "--" : stats.projectsPosted}
                                </span>
                            </p>
                        </div>

                        <div
                            className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(0,0,0,0.18)] hover:rotate-[0.5deg] will-change-transform"
                        >
                            <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                Projects hired
                            </p>
                            <p
                                className="mt-3 text-4xl font-bold"
                                style={{ color: "#1B2430" }}
                            >
                                <span className="tabular-nums">
                                    {statsLoading ? "--" : stats.projectsHired}
                                </span>
                            </p>
                        </div>

                        <div
                            className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(0,0,0,0.18)] hover:rotate-[0.5deg] will-change-transform"
                        >
                            <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                Amount given
                            </p>
                            <p
                                className="mt-3 text-4xl font-bold"
                                style={{ color: "#1B2430" }}
                            >
                                <span className="tabular-nums">
                                    {statsLoading ? "--" : fmtMoney(stats.amountGiven)}
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="mt-10">
                        <p className="xl:text-3xl text-2xl w-fit m-auto text-white mb-5 p-5">
                            Complete your profile and keep updating for better visibility to the client.
                        </p>
                        <p className="xl:text-xl text-lg font-bold font-serif p-5">
                            A complete profile increases your chances of getting noticed by clients and being selected for projects. Add your skills, experience, portfolio, certifications, and a professional profile picture to build trust and showcase your expertise. The more complete your profile is, the better we can match you with opportunities that fit your skills.
                        </p>
                        <div className="w-[50%] m-auto p-5 mt-5 flex">
                            <button
                                className="m-auto border-0 w-fit flex items-center mt-5 p-5 cursor-pointer rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400"
                                onClick={() => (window.location.href = "/client/projects")}
                            >
                                Projects
                            </button>
                            <button
                                className="m-auto border-0 w-fit flex items-center mt-5 p-5 cursor-pointer rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400"
                                onClick={() => signOut({ callbackUrl: "/login" })}
                            >
                                Log out
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
