// app/api/payments/verify/route.js
import { NextResponse } from "next/server";
import crypto from "crypto";
import dbConnect from "@/lib/mongodb";
import Payment from "@/models/Payment";
// import Project from "@/models/Project";

export async function POST(request) {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
        } = await request.json();

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return NextResponse.json(
                { error: "Missing payment verification fields" },
                { status: 400 }
            );
        }

        // Razorpay's documented way to verify a checkout payment:
        // HMAC-SHA256(order_id + "|" + payment_id, key_secret) must equal the signature sent back.
        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        const isValid = expectedSignature === razorpay_signature;

        if (!isValid) {
            await Payment.findOneAndUpdate(
                { razorpayOrderId: razorpay_order_id },
                { status: "failed" }
            );
            return NextResponse.json(
                { error: "Payment verification failed" },
                { status: 400 }
            );
        }

        await dbConnect();

        const payment = await Payment.findOneAndUpdate(
            { razorpayOrderId: razorpay_order_id },
            {
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature,
                status: "paid",
            },
            { new: true }
        );

        // Mark the associated project as paid (idempotent)
        if (payment?.project) {
            const Project = (await import("@/models/Project")).default;
            await Project.findByIdAndUpdate(payment.project, {
                paymentStatus: "paid",
                paymentPaidAt: new Date(),
                razorpayOrderId: razorpay_order_id,
                razorpayPaymentId: razorpay_payment_id,
                razorpaySignature: razorpay_signature,
            });
        }


        if (!payment) {
            return NextResponse.json(
                { error: "Payment record not found" },
                { status: 404 }
            );
        }

        // Reflect the payment on your existing Project document too.
        // await Project.findByIdAndUpdate(payment.project, { status: "paid" });

        return NextResponse.json({ success: true, paymentId: payment._id });
    } catch (err) {
        console.error("verify error:", err);
        return NextResponse.json(
            { error: "Failed to verify payment" },
            { status: 500 }
        );
    }
}
