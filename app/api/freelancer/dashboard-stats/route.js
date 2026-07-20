import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { dbConnect } from "@/lib/mongodb";

import Project from "@/models/Project";
import Freelancer from "@/models/Freelancer";

export const dynamic = "force-dynamic";

export async function GET(req) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Map logged-in User -> Freelancer profile using freelancer.email
    const userEmail = token.email;
    if (!userEmail) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const freelancer = await Freelancer.findOne({ email: String(userEmail).toLowerCase() }).lean();

    if (!freelancer) {
        return NextResponse.json({
            rating: 0,
            projectsCompleted: 0,
            earning: 0,
            monthlyEarnings: [],
            reviewCount: 0,
        });
    }

    // Rating: use stored freelancer.rating
    const rating = typeof freelancer.rating === "number" ? freelancer.rating : 0;

    // Completed projects: count projects where freelancer deliverable review accepted
    // (client accepts freelancer deliverable)
    const completedProjects = await Project.find({
        selectedFreelancer: freelancer._id,
        deliverableReviewStatus: "accepted",
    }).select("_id budget deliverableReviewedAt");

    const projectsCompleted = completedProjects.length;

    const earning = completedProjects.reduce((sum, p) => {
        const b = typeof p.budget === "number" ? p.budget : Number(p.budget);
        return sum + (Number.isFinite(b) ? b : 0);
    }, 0);

    const reviewCount = completedProjects.length;

    // Monthly earnings (basic grouping by YYYY-MM from deliverableReviewedAt)
    const monthlyEarningsMap = new Map();
    for (const p of completedProjects) {
        const d = p.deliverableReviewedAt;
        if (!d) continue;
        const date = new Date(d);
        const month = date.toLocaleString(undefined, { month: "short" });
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

        const prev = monthlyEarningsMap.get(key) || { month, amount: 0 };
        const b = typeof p.budget === "number" ? p.budget : Number(p.budget);
        prev.amount += Number.isFinite(b) ? b : 0;
        monthlyEarningsMap.set(key, prev);
    }

    // Sort by key (YYYY-MM)
    const monthlyEarnings = Array.from(monthlyEarningsMap.entries())
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([, v]) => ({ month: v.month, amount: v.amount }));

    // Also include avg rating placeholder based on freelancer.rating,
    // since rating is stored per freelancer.
    const avgRating = rating;

    return NextResponse.json({
        rating,
        projectsCompleted,
        earning,
        monthlyEarnings,
        totalEarnings: earning,
        // aliases for UI compatibility
        avgRating,
        reviewCount,
        avg_rating: avgRating,
        total_earnings: earning,
        // keep using `earning` for totalEarnings in the UI
        projects_completed: projectsCompleted,
    });
}

