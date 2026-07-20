"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";

export default function ResetPasswordPage() {
    const router = useRouter();
    const params = useParams();
    const token = Array.isArray(params?.token) ? params.token[0] : params?.token;
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, password }),
        });

        const data = await res.json();
        setLoading(false);

        if (!res.ok) {
            setError(data.message || "Failed to reset password.");
            return;
        }

        setMessage(data.message || "Password updated successfully.");
        router.push("/login?verified=true");
    };

    return (
        <div className="bg-transparent bg-linear-to-br from-blue-600 via-blue-400 to-blue-200 min-h-screen w-full ">
            <div className="w-120 h-fit m-auto mt-7 p-10 text-black bg-white/90 backdrop-blur-md rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)] border border-white/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]">
                <h1 className="font-bold text-gray-700 xl:text-2xl text-xl mb-2 italic" >Reset Password</h1>
                {message && <p className="text-green-500">{message}</p>}
                {error && <p className="text-red-500">{error}</p>}
                <form onSubmit={handleSubmit}>
                    <div className="mt-2 mb-2">
                        <label className="block text-gray-700 font-bold">New Password</label>
                        <input className="border border-gray-500 rounded-lg"
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={{ width: "100%", padding: 8, marginBottom: 10 }}
                        />
                    </div>
                    <div className="mt-2 mb-2">
                        <label className="block text-gray-700 font-bold">Confirm Password</label>
                        <input className="border border-gray-500 rounded-lg"
                            type="password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            style={{ width: "100%", padding: 8, marginBottom: 10 }}
                        />
                    </div>
                    <div className="w-full flex justify-center items-center">
                        <button type="submit" disabled={loading} className="bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 mt-2 mb-2">
                            {loading ? "Updating..." : "Update Password"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}