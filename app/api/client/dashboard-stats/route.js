import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { dbConnect } from "@/lib/mongodb";
import Project from "@/models/Project";

export const dynamic = "force-dynamic";

export async function GET(req) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const email = token.email;
    if (!email || typeof email !== "string") {
        return NextResponse.json(
            { error: "Unable to resolve client email from session." },
            { status: 400 }
        );
    }

    await dbConnect();

    const clientEmail = email.toLowerCase();

    // projectsPosted: all projects created by this clientEmail
    // projectsHired: projects where status === "assigned"
    // amountGiven: sum of budget for projects that are both hired and accepted
    const projectsAgg = await Project.aggregate([
        {
            $match: {
                clientEmail,
            },
        },
        {
            $group: {
                _id: null,
                projectsPosted: { $sum: 1 },
                projectsHired: {
                    $sum: {
                        $cond: [{ $eq: ["$status", "assigned"] }, 1, 0],
                    },
                },
                amountGiven: {
                    $sum: {
                        $cond: [
                            {
                                $and: [
                                    { $eq: ["$status", "assigned"] },
                                    { $eq: ["$deliverableReviewStatus", "accepted"] },
                                ],
                            },
                            { $ifNull: ["$budget", 0] },
                            0,
                        ],
                    },
                },
            },
        },
    ]);

    const row = projectsAgg?.[0] || {
        projectsPosted: 0,
        projectsHired: 0,
        amountGiven: 0,
    };

    return NextResponse.json({
        projectsPosted: row.projectsPosted || 0,
        projectsHired: row.projectsHired || 0,
        amountGiven: row.amountGiven || 0,
    });
}

