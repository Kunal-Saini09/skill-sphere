// app/api/payments/webhook/route.js
//
// Set this route's full URL (e.g. https://yourapp.com/api/payments/webhook)
// in Razorpay Dashboard -> Settings -> Webhooks, subscribed to "payment.captured"
// and "payment.failed". Set RAZORPAY_WEBHOOK_SECRET to the secret shown there.
//
// Why this exists in addition to /verify: the browser-side /verify call only
// fires if the user's browser stays alive and the request succeeds. The webhook
// is Razorpay calling YOU directly, so it's the reliable source of truth —
// treat /verify as the fast path for good UX, and this as the guarantee.

import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/mongodb";
import Payment from "@/models/Payment";


export async function POST(request) {
    try {
        // Must read the RAW body (not parsed JSON) to verify the signature correctly.
        const rawBody = await request.text();
        const signature = request.headers.get("x-razorpay-signature");

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
            .update(rawBody)
            .digest("hex");

        if (expectedSignature !== signature) {
            return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
        }

        const event = JSON.parse(rawBody);

        await dbConnect();

        if (event.event === "payment.captured") {
            const orderId = event.payload.payment.entity.order_id;
            const paymentId = event.payload.payment.entity.id;

            const payment = await Payment.findOneAndUpdate(
                { razorpayOrderId: orderId },
                { razorpayPaymentId: paymentId, status: "paid" },
                { new: true }
            );

            // Update project paymentStatus (idempotent)
            if (payment?.project) {
                const Project = (await import("@/models/Project")).default;
                await Project.findByIdAndUpdate(payment.project, {
                    paymentStatus: "paid",
                    paymentPaidAt: new Date(),
                    razorpayOrderId: orderId,
                    razorpayPaymentId: paymentId,
                });
            }
        }


        if (event.event === "payment.failed") {
            const orderId = event.payload.payment.entity.order_id;

            const payment = await Payment.findOneAndUpdate(
                { razorpayOrderId: orderId },
                { status: "failed" },
                { new: true }
            );

            if (payment?.project) {
                const Project = (await import("@/models/Project")).default;
                await Project.findByIdAndUpdate(payment.project, {
                    paymentStatus: "failed",
                });
            }
        }


        return NextResponse.json({ received: true });
    } catch (err) {
        console.error("webhook error:", err);
        return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
    }
}
