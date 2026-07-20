"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function SecuritySettings() {
    const router = useRouter();
    const { data: session, status } = useSession();
    const [enabled, setEnabled] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (status === "loading") return;
        if (!session) {
            router.replace("/login");
            return;
        }

        let active = true;
        fetch("/api/auth/2fa")
            .then((response) => response.json())
            .then((data) => {
                if (active && typeof data.enabled === "boolean") {
                    setEnabled(data.enabled);
                }
            })
            .catch(() => {
                if (active) {
                    setError("Unable to load security settings.");
                }
            });

        return () => {
            active = false;
        };
    }, [session, status, router]);

    const toggleTwoFactor = async () => {
        setSaving(true);
        setMessage("");
        setError("");

        try {
            const response = await fetch("/api/auth/2fa", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ enabled: !enabled }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Unable to update two-factor authentication.");
            }

            setEnabled(Boolean(data.enabled));
            setMessage(data.message);
        } catch (updateError) {
            setError(updateError.message);
        } finally {
            setSaving(false);
        }
    };

    if (status === "loading") {
        return <p style={{ textAlign: "center", marginTop: 60 }}>Loading...</p>;
    }

    if (!session) {
        return <p style={{ textAlign: "center", marginTop: 60 }}>Redirecting...</p>;
    }

    return (
        <div className="bg-white text-black max-w-screen h-fit p-10 border border-black/10 rounded-2xl shadow-lg m-auto">
            <h1 className="text-4xl text-black font-serif mb-5">Security settings</h1>
            <p className="text-xl text-gray-700 mb-2">
                {session.user.name} ({session.user.email})
            </p>
            <h2 className="text-lg my-1 text-blue-500">Two-factor authentication</h2>
            <p className="text-lg my-1 ">
                {enabled
                    ? "Enabled. A code is emailed to you each time you sign in."
                    : "Disabled. Turn it on to require a verification code at sign in."}
            </p>
            <button onClick={toggleTwoFactor} disabled={saving} className="border border-gray-100 bg-gray-200 p-3 rounded-2xl">
                {saving ? "Saving..." : enabled ? <p className="text-red-600">Disable 2FA</p> : <p className="text-green-600">Enable 2FA</p>}
            </button>
            {message && <p style={{ color: "green" }}>{message}</p>}
            {error && <p style={{ color: "red" }}>{error}</p>}
        </div>
    );
}