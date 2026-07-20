"use client";

import { signOut, useSession } from "next-auth/react";

import AdminNav from "@/components/AdminNav";

export default function AdminDashboardPage() {
    const { data: session, status } = useSession();

    if (status === "loading") {
        return <p style={{ textAlign: "center", marginTop: 60 }}>Loading...</p>;
    }

    if (!session) {
        return <p style={{ textAlign: "center", marginTop: 60 }}>Redirecting...</p>;
    }

    const user = session.user;

    return (
        <>
            <AdminNav />
            <div className="bg-white text-black min-w-full min-h-screen m-auto">
                <div className="w-[60%] m-auto mt-5 mb-6 p-5">

                    <h1 className="m-auto w-fit text-3xl text-blue-500 font-serif mb-1">
                        Admin Dashboard
                    </h1>
                    <p className="text-lg text-black font-sans m-auto w-fit">
                        Welcome, {user.name}
                    </p>
                    <p className="text-sm text-black/70 m-auto w-fit">
                        {user.email}
                    </p>
                </div>

                <div className="w-full m-0 p-2 border-0 rounded-4xl bg-blue-300">
                    <div className="w-[90%] m-auto p-5 my-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div
                                className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(0,0,0,0.18)] hover:rotate-[0.5deg] will-change-transform"
                            >
                                <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                    Your role
                                </p>
                                <p
                                    className="mt-3 text-4xl font-bold"
                                    style={{ color: "#1B2430" }}
                                >
                                    {user.role || "admin"}
                                </p>
                                <p className="mt-3 text-sm text-black/70">
                                    Use the actions below to manage admins.
                                </p>
                            </div>

                            <div
                                className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_rgba(0,0,0,0.18)] hover:rotate-[0.5deg] will-change-transform"
                            >
                                <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                    Admin management
                                </p>

                                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                                    <button
                                        className="m-auto border-0 w-fit flex items-center mt-1 p-4 cursor-pointer rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400 transition-all duration-300 hover:-translate-y-0.5"
                                        onClick={() =>
                                        (window.location.href =
                                            "/admin/dashboard/signup")
                                        }
                                    >
                                        Create another admin
                                    </button>

                                    <button
                                        className="m-auto border-0 w-fit flex items-center mt-1 p-4 cursor-pointer rounded-2xl bg-blue-700 text-white hover:text-black hover:bg-blue-400 transition-all duration-300 hover:-translate-y-0.5"
                                        onClick={() =>
                                            signOut({ callbackUrl: "/login" })
                                        }
                                    >
                                        Log out
                                    </button>
                                </div>

                                <p className="mt-5 text-sm text-black/70">
                                    This uses the same registration flow but forces role
                                    to <b>admin</b>.
                                </p>
                            </div>
                        </div>

                        <div className="mt-10">
                            <p className="xl:text-xl text-lg font-bold font-serif p-5">
                                Manage users and control access from here.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );

}

