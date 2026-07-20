"use client";

import { useState } from "react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setLoading(false);
    setMessage(data.message);
  };

  return (
    <div className="bg-transparent bg-linear-to-br from-blue-600 via-blue-400 to-blue-200 min-h-screen w-full ">
      <div className="w-120 h-fit m-auto mt-7 p-10 text-black bg-white/90 backdrop-blur-md rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)] border border-white/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]">
        <h1 className="font-bold text-gray-700 xl:text-2xl text-xl mb-2 italic">Forgot Password</h1>
        {message && <p>{message}</p>}
        <form onSubmit={handleSubmit}>
          <div className="mt-2 mb-2">
            <label className="block text-gray-700 font-bold">Email</label>
            <input className="border border-gray-500 rounded-lg"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ width: "100%", padding: 8, marginBottom: 10 }}
            />
          </div>
          <div className="w-full flex justify-center items-center">
            <button type="submit" disabled={loading} className="bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 mt-2 mb-2">
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
