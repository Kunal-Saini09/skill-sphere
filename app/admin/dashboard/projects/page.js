"use client";

import { useEffect, useMemo, useState } from "react";
import AdminNav from "@/components/AdminNav";

function groupProjectsByClient(projects) {
    const map = new Map();
    for (const p of projects) {
        const email = String(p.clientEmail || "").toLowerCase();
        const existing = map.get(email) || [];
        existing.push(p);
        map.set(email, existing);
    }
    return map;
}

export default function AdminProjectsPage() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [projects, setProjects] = useState([]);
    const [clients, setClients] = useState([]);

    const [deletingProjectId, setDeletingProjectId] = useState("");
    const [banningEmail, setBanningEmail] = useState("");

    const grouped = useMemo(() => groupProjectsByClient(projects), [projects]);

    async function fetchAll() {
        setLoading(true);
        setError("");
        try {
            const [pRes, cRes] = await Promise.all([
                fetch("/api/admin/projects", { cache: "no-store" }),
                fetch("/api/admin/clients", { cache: "no-store" }),
            ]);

            const pJson = await pRes.json().catch(() => ({}));
            const cJson = await cRes.json().catch(() => ({}));

            if (!pRes.ok) throw new Error(pJson?.error || "Failed to load projects");
            if (!cRes.ok) throw new Error(cJson?.error || "Failed to load clients");

            setProjects(Array.isArray(pJson?.projects) ? pJson.projects : []);
            setClients(Array.isArray(cJson?.clients) ? cJson.clients : []);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load");
            setProjects([]);
            setClients([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        // run async function inside effect
        (async () => {
            await fetchAll();
        })();
    }, []);



    const deleteProject = async (projectId) => {
        const ok = window.confirm("Delete this project? This cannot be undone.");
        if (!ok) return;

        setDeletingProjectId(projectId);
        setError("");
        try {
            const res = await fetch(`/api/admin/projects/${projectId}`, {
                method: "DELETE",
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.error || "Failed to delete project");
            }

            await fetchAll();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to delete");
        } finally {
            setDeletingProjectId("");
        }
    };

    const setClientSuspended = async (email, nextSuspended) => {
        setBanningEmail(email);
        setError("");
        try {
            const res = await fetch("/api/admin/clients", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, suspended: nextSuspended }),
            });

            const data = await res.json().catch(() => ({}));
            if (!res.ok) {
                throw new Error(data?.error || "Failed to update client");
            }

            await fetchAll();
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to update client");
        } finally {
            setBanningEmail("");
        }
    };

    if (loading) {
        return (
            <>
                <AdminNav />
                <div className="bg-white text-black min-w-full min-h-screen m-auto p-10">
                    <p>Loading...</p>
                </div>
            </>
        );
    }

    return (
        <>
            <AdminNav />
            <div className="bg-white text-black min-w-full min-h-screen m-auto">
                <div className="w-[60%] m-auto mt-5 mb-6 p-5">
                    <h1 className="m-auto w-fit text-3xl text-blue-500 font-serif mb-1">
                        Admin - Projects & Clients
                    </h1>
                    <p className="text-lg text-black font-sans m-auto w-fit">
                        Delete projects and ban fraud clients.
                    </p>
                </div>

                {error && <p className="text-red-600 mb-4 w-[90%] m-auto">{error}</p>}

                <div className="w-full m-0 p-2 border-0 rounded-4xl bg-blue-300">
                    <div className="w-[90%] m-auto p-5 my-8">
                        <div className="text-sm font-semibold mb-3">
                            Total clients: {clients.length} &nbsp;|&nbsp; Total projects: {projects.length}
                        </div>

                        {clients.length === 0 && (
                            <p>No clients found.</p>
                        )}

                        {clients.length > 0 && (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {clients.map((c) => {
                                    const email = String(c.email || "").toLowerCase();
                                    const clientProjects = grouped.get(email) || [];
                                    const suspended = !!c.isSuspended;

                                    return (
                                        <div
                                            key={email}
                                            className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)]"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                                                        Client
                                                    </p>
                                                    <p className="mt-2 text-xl font-bold">{c.name || "(Unnamed)"}</p>
                                                    <p className="text-sm text-black/70 mt-1 break-all">{email}</p>
                                                    <p className="text-sm text-black/70 mt-2">
                                                        Status: {suspended ? "Suspended" : "Active"}
                                                    </p>
                                                    <p className="text-sm text-black/70 mt-2">
                                                        Projects: {clientProjects.length}
                                                    </p>
                                                </div>

                                                <button
                                                    disabled={banningEmail === email}
                                                    onClick={() => setClientSuspended(email, !suspended)}
                                                    className={
                                                        "border-0 w-fit flex items-center p-3 cursor-pointer rounded-2xl " +
                                                        (suspended
                                                            ? "bg-green-700 text-white hover:bg-green-500"
                                                            : "bg-red-700 text-white hover:bg-red-500")
                                                    }
                                                >
                                                    {banningEmail === email
                                                        ? "Updating..."
                                                        : suspended
                                                            ? "Unsuspend"
                                                            : "Ban"}
                                                </button>
                                            </div>

                                            {clientProjects.length > 0 ? (
                                                <div className="mt-5">
                                                    <p className="text-sm font-semibold mb-2">Projects</p>
                                                    <div className="flex flex-col gap-3">
                                                        {clientProjects.map((p) => (
                                                            <div
                                                                key={p._id}
                                                                className="border rounded-2xl p-4 bg-white"
                                                            >
                                                                <p className="font-semibold">{p.title}</p>
                                                                <p className="text-xs text-black/60 break-all mt-1">
                                                                    ID: {p._id}
                                                                </p>
                                                                <div className="mt-3 flex items-center justify-between gap-3">
                                                                    <span className="text-xs text-black/60">
                                                                        {p.budgetType} - {p.budget}
                                                                    </span>
                                                                    <button
                                                                        disabled={deletingProjectId === p._id}
                                                                        onClick={() => deleteProject(p._id)}
                                                                        className="border-0 px-4 py-2 rounded-xl bg-blue-700 text-white hover:bg-blue-500 disabled:opacity-60"
                                                                    >
                                                                        {deletingProjectId === p._id
                                                                            ? "Deleting..."
                                                                            : "Delete project"}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <p className="mt-5 text-sm text-black/60">No projects for this client.</p>
                                            )}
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

