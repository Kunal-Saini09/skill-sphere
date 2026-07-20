"use client";

import { useState } from "react";

// Drop this into a project page, e.g.:
// <PaymentButton projectId={project._id} projectTitle={project.title} />
export default function PaymentButton({ projectId, projectTitle = "Project payment" }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [paid, setPaid] = useState(false);

    const loadRazorpayScript = () =>
        new Promise((resolve) => {
            if (document.getElementById("razorpay-checkout-script")) {
                resolve(true);
                return;
            }
            const script = document.createElement("script");
            script.id = "razorpay-checkout-script";
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });

    const handlePay = async () => {
        setError("");
        setLoading(true);

        try {
            const scriptLoaded = await loadRazorpayScript();
            if (!scriptLoaded) {
                throw new Error("Could not load Razorpay checkout. Check your connection.");
            }

            // 1. Ask our backend to create an order (amount is decided server-side).
            const orderRes = await fetch("/api/payments/create-order", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ projectId }),
            });
            const orderData = await orderRes.json();

            if (!orderRes.ok) {
                throw new Error(orderData.error || "Could not start payment");
            }

            // 2. Open Razorpay's checkout modal.
            const options = {
                key: orderData.keyId,
                amount: orderData.amount,
                currency: orderData.currency,
                name: "Your Platform Name",
                description: projectTitle,
                order_id: orderData.orderId,
                handler: async function (response) {
                    // 3. On success, verify the signature server-side.
                    try {
                        const verifyRes = await fetch("/api/payments/verify", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_signature: response.razorpay_signature,
                            }),
                        });
                        const verifyData = await verifyRes.json();

                        if (!verifyRes.ok) {
                            throw new Error(verifyData.error || "Payment verification failed");
                        }

                        setPaid(true);
                    } catch (err) {
                        setError(err.message);
                    }
                },
                modal: {
                    ondismiss: function () {
                        setLoading(false);
                    },
                },
                theme: { color: "#3B82F6" },
            };

            const rzp = new window.Razorpay(options);
            rzp.on("payment.failed", function (response) {
                setError(response.error.description || "Payment failed");
            });
            rzp.open();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    if (paid) {
        return <p className="text-green-600 font-medium">Payment successful ✅</p>;
    }

    return (
        <div>
            <button
                onClick={handlePay}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium disabled:opacity-50"
            >
                {loading ? "Processing..." : "Pay for this project"}
            </button>
            {error && <p className="text-red-600 text-sm mt-2">{error}</p>}
        </div>
    );
}
