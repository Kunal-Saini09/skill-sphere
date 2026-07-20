"use client";

import { useEffect, useState } from "react";

function fmtMoney(n) {
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 0,
        }).format(n || 0);
    } catch {
        return `$${Math.round(n || 0)}`;
    }
}

export default function FreelancerReviewsPage() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        monthlyEarnings: [],
        totalEarnings: 0,
        avgRating: 0,
        reviewCount: 0,
    });

    useEffect(() => {
        const t = setTimeout(async () => {
            try {
                const res = await fetch("/api/freelancer/dashboard-stats");
                const data = await res.json();
                if (res.ok && data) {
                    setStats({
                        monthlyEarnings: Array.isArray(data.monthlyEarnings)
                            ? data.monthlyEarnings
                            : [],
                        totalEarnings:
                            typeof data.earning === "number" ? data.earning : 0,
                        avgRating:
                            typeof data.rating === "number" ? data.rating : 0,
                        reviewCount:
                            typeof data.reviewCount === "number" ? data.reviewCount : 0,
                    });
                }
            } catch {
                // keep defaults
            } finally {
                setLoading(false);
            }
        }, 0);

        return () => clearTimeout(t);
    }, []);

    const months = stats.monthlyEarnings.map((m) => m.month);
    const values = stats.monthlyEarnings.map((m) => m.amount);
    const max = Math.max(0, ...values);

    return (
        <div className="min-h-screen w-full bg-linear-to-r from-blue-600 via-blue-400 to-blue-200">
            <div className="mx-auto max-w-5xl px-6 py-14">
                <div className="mb-8 rounded-lg border border-[#E4E0D4] bg-white p-7">
                    <h1
                        className="text-3xl"
                        style={{ fontFamily: "Georgia, serif" }}
                    >
                        Review analytics
                    </h1>
                    <p className="mt-2 text-sm text-[#5B6472]">
                        Earnings and client feedback overview.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
                        <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                            Total earnings
                        </p>
                        <p className="mt-3 text-4xl font-bold" style={{ color: "#1B2430" }}>
                            <span className="tabular-nums">{fmtMoney(stats.totalEarnings)}</span>
                        </p>
                    </div>

                    <div className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
                        <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                            Avg rating
                        </p>
                        <p className="mt-3 text-4xl font-bold" style={{ color: "#1B2430" }}>
                            <span className="tabular-nums">{stats.avgRating.toFixed(1)}</span>
                            <span className="text-lg font-semibold ml-1 text-[#5B6472]">/ 5</span>
                        </p>
                    </div>

                    <div className="rounded-3xl bg-white/90 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
                        <p className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">
                            Review count
                        </p>
                        <p className="mt-3 text-4xl font-bold" style={{ color: "#1B2430" }}>
                            <span className="tabular-nums">{loading ? "--" : stats.reviewCount}</span>
                        </p>
                    </div>
                </div>

                <div className="rounded-lg border border-[#E4E0D4] bg-white p-6">
                    <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                        Monthly revenue (accepted projects)
                    </p>

                    {loading ? (
                        <p className="text-[#5B6472]">Loading…</p>
                    ) : stats.monthlyEarnings.length === 0 ? (
                        <div className="w-full">
                            <div className="flex items-end gap-3 h-56">
                                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map((m) => (
                                    <div key={m} className="flex-1 flex flex-col items-center gap-2">
                                        <div
                                            className="w-full rounded-t-lg bg-[#E4E0D4]"
                                            style={{ height: '18%' }}
                                            title={`${m}: $0`}
                                        />
                                        <div className="text-xs text-[#5B6472] text-center">{m}</div>
                                    </div>
                                ))}
                            </div>
                            <p className="mt-3 text-sm text-[#5B6472]">
                                No accepted projects yet — once clients accept deliverables, your monthly earnings graph will appear.
                            </p>
                        </div>
                    ) : (
                        <div className="w-full">
                            {/* Pie chart + legend */}
                            {(() => {
                                const total = values.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
                                const safeTotal = total > 0 ? total : 1;
                                const palette = [
                                    "#2563EB", // blue
                                    "#60A5FA", // light blue
                                    "#10B981", // emerald
                                    "#F59E0B", // amber
                                    "#EF4444", // red
                                    "#8B5CF6", // violet
                                    "#06B6D4", // cyan
                                ];

                                let acc = 0;
                                const radius = 58;
                                const stroke = 16;
                                const circumference = 2 * Math.PI * radius;

                                return (
                                    <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
                                        <div className="relative w-[160px] h-[160px]">
                                            <svg
                                                viewBox="0 0 150 150"
                                                className="w-[160px] h-[160px]"
                                                aria-label="Monthly revenue pie chart"
                                            >
                                                <circle
                                                    cx="75"
                                                    cy="75"
                                                    r={radius}
                                                    stroke="#E4E0D4"
                                                    strokeWidth={stroke}
                                                    fill="transparent"
                                                    transform="rotate(-90 75 75)"
                                                />

                                                {values.map((val, idx) => {
                                                    const v = Number.isFinite(val) ? val : 0;
                                                    const frac = v / safeTotal;
                                                    const dash = frac * circumference;
                                                    const gap = circumference - dash;
                                                    const color = palette[idx % palette.length];

                                                    const dasharray = `${dash} ${gap}`;
                                                    const dashoffset = -acc;
                                                    acc += dash;

                                                    return (
                                                        <circle
                                                            key={months[idx] ?? idx}
                                                            cx="75"
                                                            cy="75"
                                                            r={radius}
                                                            stroke={color}
                                                            strokeWidth={stroke}
                                                            fill="transparent"
                                                            strokeLinecap="round"
                                                            strokeDasharray={dasharray}
                                                            strokeDashoffset={dashoffset}
                                                            transform="rotate(-90 75 75)"
                                                        >
                                                            <title>
                                                                {months[idx]}: {fmtMoney(v)}
                                                            </title>
                                                        </circle>
                                                    );
                                                })}
                                            </svg>

                                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                <div className="text-xs uppercase tracking-[0.25em] text-[#8A8F98]">Total</div>
                                                <div className="text-lg font-bold text-[#1B2430] tabular-nums">{fmtMoney(stats.totalEarnings)}</div>
                                            </div>
                                        </div>

                                        <div className="w-full md:flex-1">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {months.slice(0, 6).map((m, idx) => {
                                                    const v = values[idx] ?? 0;
                                                    const pct = Math.round((v / safeTotal) * 100);
                                                    const color = palette[idx % palette.length];
                                                    return (
                                                        <div key={m} className="flex items-center gap-3">
                                                            <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                                                            <span className="text-sm text-[#5B6472]">{m}</span>
                                                            <span className="ml-auto text-sm font-semibold text-[#1B2430] tabular-nums">{pct}%</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>

                                            <div className="mt-4 text-sm text-[#5B6472]">
                                                Highest month:{" "}
                                                <span className="font-semibold text-[#1B2430]">
                                                    {months[values.indexOf(Math.max(...values))] || '-'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Bar chart */}
                            <div className="mt-6 flex items-end gap-3 h-56">
                                {months.map((month, idx) => {
                                    const val = values[idx] ?? 0;
                                    const height = max === 0 ? 0 : Math.round((val / max) * 100);
                                    return (
                                        <div key={month} className="flex-1 flex flex-col items-center gap-2">
                                            <div
                                                className="w-full rounded-t-lg bg-blue-600"
                                                style={{
                                                    height: `${Math.max(10, height)}%`,
                                                    boxShadow:
                                                        "0 10px 25px rgba(37, 99, 235, 0.25), inset 0 1px 0 rgba(255,255,255,0.35)",
                                                }}
                                                title={`${month}: ${fmtMoney(val)}`}
                                            />
                                            <div className="text-xs text-[#5B6472] text-center">
                                                {month}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-6 rounded-lg border border-[#E4E0D4] bg-white p-6">
                    <p className="mb-2 text-xs uppercase tracking-[0.25em] text-[#8FA686]">
                        Client review analytics
                    </p>

                    {/* Review rating bar */}
                    <div className="mt-3">
                        <p className="text-sm text-[#5B6472] mb-3">
                            Rating distribution (estimated from your current average)
                        </p>
                        {loading ? (
                            <p className="text-[#5B6472]">Loading…</p>
                        ) : (
                            <div className="space-y-2">
                                {[5, 4, 3, 2, 1].map((star) => {
                                    // simple visualization: stars near avg get higher weight
                                    const diff = Math.abs(stats.avgRating - star);
                                    const weight = Math.max(0, 1.6 - diff / 1.2);
                                    const pct = Math.round((weight / 1.6) * 100);
                                    return (
                                        <div key={star} className="flex items-center gap-3">
                                            <div className="w-10 text-sm text-[#1B2430] font-semibold">{star}★</div>
                                            <div className="flex-1 h-3 rounded bg-[#F7F5F0] overflow-hidden">
                                                <div
                                                    className="h-full bg-blue-600 rounded"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                            <div className="w-12 text-right text-xs text-[#5B6472] tabular-nums">{pct}%</div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <p className="mt-4 text-sm text-[#5B6472]">
                        This graph gives a quick view of your review quality. As more accepted deliverables come in, your average rating updates.
                    </p>
                </div>
            </div>
        </div>
    );
}

