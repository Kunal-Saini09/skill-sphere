import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        // password is optional because Google OAuth users won't have one
        password: { type: String, select: false },

        role: {
            type: String,
            enum: ["admin", "teacher", "student"],
            default: "student",
        },

        provider: {
            type: String,
            enum: ["credentials", "google"],
            default: "credentials",
        },

        isVerified: { type: Boolean, default: false },

        // Used by admin suspend/unsuspend + middleware protection
        isSuspended: { type: Boolean, default: false },

        twoFactorEnabled: { type: Boolean, default: false },

        twoFactorCodeHash: { type: String, select: false },
        twoFactorCodeExpiry: { type: Date, select: false },

        verificationToken: { type: String, select: false },
        verificationTokenExpiry: { type: Date, select: false },

        resetPasswordToken: { type: String, select: false },
        resetPasswordExpiry: { type: Date, select: false },
    },
    { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
