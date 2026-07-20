// app/api/payments/create-order/route.js
import { NextResponse } from "next/server";
import { razorpay } from "@/lib/razorpay";
import dbConnect from "@/lib/mongodb";

import Payment from "@/models/Payment";
import Project from "@/models/Project";


// POST /api/payments/create-order
// Creates Razorpay order + Payment record.
// Payment release is gated in this route based on project deliverable acceptance + client rating.
export async function POST(request) {
    try {
        const { projectId } = await request.json();


        if (!projectId) {
            return NextResponse.json(
                { error: "projectId is required" },
                { status: 400 }
            );
        }

        await dbConnect();

        // Fetch freelancer + client lookups.
        // Payment schema expects: client (User) + freelancer (Freelancer)
        const project = await Project.findById(projectId).exec();

        if (!project) {
            return NextResponse.json({ error: "Project not found" }, { status: 404 });
        }

        const freelancerId = project.selectedFreelancer;

        if (project.deliverableReviewStatus !== "accepted" || project.freelancerClientRating == null) {

            return NextResponse.json(
                {
                    error:
                        "Payment can only be initiated after deliverable acceptance and client rating.",
                },
                { status: 400 }
            );
        }

        if (project.paymentStatus === "paid") {
            return NextResponse.json({ error: "Project is already paid." }, { status: 400 });
        }

        project.paymentStatus = "payment_pending";
        await project.save();



        // TODO: verify the logged-in user actually is project.client before letting them pay.
        // const session = await getServerSession(...);
        // if (session.user.id !== String(project.client._id)) {
        //   return NextResponse.json({ error: "Not authorized" }, { status: 403 });
        // }

        // Razorpay amount must be a positive integer in the smallest currency unit (paise)
        // Your Project schema uses `budget`.
        const rawBudget = Number(project.budget);
        const amountInPaise = Math.round((Number.isFinite(rawBudget) ? rawBudget : 0) * 100);



        if (!amountInPaise || amountInPaise < 1) {
            return NextResponse.json(
                { error: "Invalid project amount for payment" },
                { status: 400 }
            );
        }


        const order = await razorpay.orders.create({
            amount: amountInPaise,
            currency: "INR",
            // Razorpay requires receipt length <= 40
            receipt: `project_${projectId}`.slice(0, 40),
            notes: {
                projectId: String(project._id),
                clientId: String(project.clientEmail || ""),
                freelancerId: String(project.selectedFreelancer || ""),
            },
        });


        // Payment model requires client & freelancer references.
        // Project schema stores only clientEmail + selectedFreelancer (Freelancer ref),
        // so we look up client user + freelancer user ids if possible.
        const { default: User } = await import("@/models/User");
        const clientUser = await User.findOne({ email: project.clientEmail }).select("_id");

        // Freelancer model is a profile; Payment expects a User ref.
        // If your Freelancer model has a linked User id, populate it. Otherwise, this app currently
        // does not support Payment.client/payment.freelancer reliably.
        // For now, we use null-like placeholders only if your schema/DB allows; otherwise this will fail.
        // Better fix is to adjust Payment schema to reference Freelancer (not User).

        await Payment.create({
            project: project._id,
            client: clientUser?._id,
            freelancer: project.selectedFreelancer || undefined,
            amount: amountInPaise,
            currency: "INR",
            razorpayOrderId: order.id,
            status: "created",
        });

        // Debug: ensure key id is available
        // console.log("RAZORPAY_KEY_ID present?", Boolean(process.env.RAZORPAY_KEY_ID));




        return NextResponse.json({
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
        });
    } catch (err) {
        console.error("create-order error:", err);
        return NextResponse.json(
            {
                error: "Failed to create order",
                details: err?.message ?? String(err),
            },
            { status: 500 }
        );
    }
}

