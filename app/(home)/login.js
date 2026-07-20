"use client";
import { useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({ email: "", password: "", twoFactorCode: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);

  const getDashboardPath = (role) => {
    switch (role) {
      case "admin":
        return "/admin/dashboard";
      case "teacher":
        return "/client/dashboard";
      case "student":
      default:
        return "/freelancer/dashboard";
    }
  };

  const queryError = searchParams.get("error");
  const verified = searchParams.get("verified");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("credentials", {
      redirect: false,
      email: form.email,
      password: form.password,
      twoFactorCode: form.twoFactorCode,
    });

    // Debug: inspect what NextAuth returns for credentials sign-in
    console.log("signIn(credentials) res:", res);


    setLoading(false);

    if (res?.error) {
      if (res.error === "two_factor_required") {
        setRequiresTwoFactor(true);
        setForm((current) => ({ ...current, twoFactorCode: "" }));
        setError("We sent a verification code to your email. Enter it to finish signing in.");
      } else if (res.error.toLowerCase().includes("expired")) {
        setRequiresTwoFactor(true);
        setForm((current) => ({ ...current, twoFactorCode: "" }));
        setError(res.error);
      } else {
        setError(res.error);
      }
      return;
    }

    // Credentials succeeded. Session cookie/JWT can be slightly delayed.
    // Retry a couple of times before falling back to student.
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    let session = await getSession();
    let role = session?.user?.role;

    for (let i = 0; !role && i < 3; i++) {
      await sleep(200);
      session = await getSession();
      role = session?.user?.role;
    }

    router.push(getDashboardPath(role ?? "student"));
  };

  return (
    <>
      <Navbar />
      <div className="bg-transparent bg-linear-to-br from-blue-600 via-blue-400 to-blue-200 min-h-screen w-full ">
        <div className="w-120 h-fit m-auto mt-7 p-10 text-black bg-white/90 backdrop-blur-md rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.25),inset_0_2px_2px_rgba(255,255,255,0.8)] border border-white/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_rgba(0,0,0,0.3),inset_0_2px_2px_rgba(255,255,255,0.9)]">
          <h1 className="font-bold text-gray-700 xl:text-2xl text-xl mb-2 italic">Log In</h1>

          {verified === "true" && (
            <p style={{ color: "green" }}>Email verified! You can now log in.</p>
          )}
          {queryError === "token_expired" && (
            <p style={{ color: "red" }}>Your verification link expired. Please register again or contact support.</p>
          )}
          {queryError === "invalid_token" && (
            <p style={{ color: "red" }}>That verification link is invalid.</p>
          )}
          {error && <p style={{ color: "red" }}>{error}</p>}

          <form onSubmit={handleSubmit}>
            <div className="mt-2 mb-2">
              <label className="block text-gray-700 font-bold">Email</label>
              <input className="border border-gray-500 rounded-lg"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                style={{ width: "100%", padding: 8, marginBottom: 10 }}
              />
            </div>
            <div className="mt-2 mb-2">
              <label className="block text-gray-700 font-bold">Password</label>
              <input className="border border-gray-500 rounded-lg"
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                style={{ width: "100%", padding: 8, marginBottom: 10 }}
              />
            </div>
            {requiresTwoFactor && (
              <div className="mt-2 mb-2">
                <label className="block text-gray-700 font-bold">Verification code</label>
                <input
                  className="border border-gray-500 rounded-lg"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={form.twoFactorCode}
                  onChange={(e) => setForm({ ...form, twoFactorCode: e.target.value })}
                  style={{ width: "100%", padding: 8, marginBottom: 10 }}
                />
                <p style={{ color: "#6b7280", fontSize: 12, marginTop: -4 }}>
                  Leave this blank and submit again to request a fresh code.
                </p>
              </div>
            )}
            <div className="w-full flex justify-center items-center">
              <button type="submit" disabled={loading} className="bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 mt-2 mb-2">
                {loading ? (requiresTwoFactor ? "Verifying..." : "Logging in...") : (requiresTwoFactor ? "Verify code" : "Log In")}
              </button>
            </div>
          </form>

          <p className="mt-2">
            <Link href="/forgot-password" className="text-blue-500 hover:underline">
              Forgot password?
            </Link>
          </p>

          <hr className="my-4" />
          <p className="mt-2">
            Don&apos;t have an account? <Link href="/register" className="text-blue-500 hover:underline">Register</Link>
          </p>
        </div>
      </div>
    </>
  );
}
