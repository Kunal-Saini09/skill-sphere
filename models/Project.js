import mongoose, { Schema } from "mongoose";

const ProjectSchema = new Schema(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true },
        skills: { type: [String], required: true },
        budgetType: { type: String, enum: ["fixed", "hourly"], required: true },
        budget: { type: Number, required: true, min: 0 },
        timeline: { type: String },
        clientEmail: { type: String, required: true, lowercase: true, trim: true },
        status: { type: String, enum: ["open", "assigned"], default: "open" },
        selectedFreelancer: {
            type: Schema.Types.ObjectId,
            ref: "Freelancer",
            default: null,
        },

        // Deliverable uploaded/linked by freelancer for client review
        freelancerDeliverableUrl: { type: String, default: null },
        freelancerDeliverableUpdatedAt: { type: Date, default: null },

        // Deliverable review workflow
        deliverableReviewStatus: {
            type: String,
            enum: ["not_submitted", "under_review", "accepted", "reupload_requested"],
            default: "not_submitted",
        },
        deliverableReviewedAt: { type: Date, default: null },
        deliverableReviewNotes: { type: String, default: null },

        // Client rating submitted for this freelancer on this project
        freelancerClientRating: { type: Number, default: null },
        freelancerClientRatedAt: { type: Date, default: null },

        // Compatibility field for older/alternate UI checks
        clientFreelancerRating: { type: Number, default: null },

        // Payment (Razorpay) workflow
        paymentStatus: {
            type: String,
            enum: ["not_paid", "payment_pending", "paid", "failed"],
            default: "not_paid",
        },
        paymentPaidAt: { type: Date, default: null },
        razorpayOrderId: { type: String, default: null },
        razorpayPaymentId: { type: String, default: null },
        razorpaySignature: { type: String, default: null },
    },
    { timestamps: true }
);

export default mongoose.models.Project || mongoose.model("Project", ProjectSchema);


