import mongoose, { Schema } from "mongoose";

const ProjectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    skills: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one skill is required.",
      },
    },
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
  },
  { timestamps: true }
);

export default mongoose.models.Project || mongoose.model("Project", ProjectSchema);

