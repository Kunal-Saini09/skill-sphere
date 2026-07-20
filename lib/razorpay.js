// lib/razorpay.js
import Razorpay from "razorpay";

// Single shared Razorpay instance, reused across API routes.
// Requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your .env.local (server-side only, never NEXT_PUBLIC_).
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error(
        "Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET in environment variables"
    );
}

// NOTE: environment variables must be available in the Node runtime.
// Do not log secrets in production.
export const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});


