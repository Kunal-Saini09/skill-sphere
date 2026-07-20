import mongoose, { Schema } from 'mongoose';

/* ---------- Sub-schemas ---------- */

const SkillSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    // 1-100, rendered as a proficiency bar; also bucketed into a label
    level: { type: Number, min: 0, max: 100, required: true },
    category: { type: String, trim: true, default: 'General' },
    order: { type: Number, default: 0 } // display sequence, lower shows first
  },
  { _id: true }
);

const PortfolioItemSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    imageUrl: { type: String, required: true },
    projectUrl: { type: String, trim: true },
    tags: [{ type: String, trim: true }],
    order: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const CertificationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    issuer: { type: String, required: true, trim: true },
    issueDate: { type: Date, required: true },
    expiryDate: { type: Date },
    credentialId: { type: String, trim: true },
    credentialUrl: { type: String, trim: true },
    badgeImageUrl: { type: String, trim: true },
    verified: { type: Boolean, default: false },
    order: { type: Number, default: 0 }
  },
  { _id: true }
);

const ExperienceSchema = new Schema(
  {
    role: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date }, // null/undefined = current role
    isCurrent: { type: Boolean, default: false },
    description: { type: String, trim: true },
    skillsUsed: [{ type: String, trim: true }],
    order: { type: Number, default: 0 }
  },
  { _id: true }
);

// One record per available slot/day; kept simple so the calendar can be
// generated for any month by querying a date range.
const AvailabilitySlotSchema = new Schema(
  {
    date: { type: Date, required: true },
    status: {
      type: String,
      enum: ['available', 'booked', 'unavailable'],
      default: 'available'
    },
    note: { type: String, trim: true }
  },
  { _id: false }
);

const MilestoneRateSchema = new Schema(
  {
    label: { type: String, required: true, trim: true }, // e.g. "MVP Build"
    description: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    estimatedDays: { type: Number, min: 0 },
    order: { type: Number, default: 0 }
  },
  { _id: true }
);

const PricingSchema = new Schema(
  {
    hourlyRate: { type: Number, min: 0 },
    currency: { type: String, default: 'USD' },
    milestonePlans: [MilestoneRateSchema]
  },
  { _id: false }
);

const VerificationSchema = new Schema(
  {
    identityVerified: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    phoneVerified: { type: Boolean, default: false },
    paymentVerified: { type: Boolean, default: false },
    topRated: { type: Boolean, default: false } // performance-based badge
  },
  { _id: false }
);

/* ---------- Root Profile schema ---------- */

const ProfileSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, lowercase: true },
    // note: `unique: true` above already creates an index; see ProfileSchema.index below
    fullName: { type: String, required: true, trim: true },
    title: { type: String, trim: true }, // e.g. "Full-Stack Developer"
    bio: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    location: { type: String, trim: true },

    skills: [SkillSchema],
    portfolio: [PortfolioItemSchema],

    resume: {
      fileUrl: { type: String, trim: true },
      fileName: { type: String, trim: true },
      uploadedAt: { type: Date }
    },

    certifications: [CertificationSchema],
    experience: [ExperienceSchema],
    availability: [AvailabilitySlotSchema],
    pricing: PricingSchema,
    verification: VerificationSchema
  },
  { timestamps: true }
);

export default mongoose.models.Profile || mongoose.model('Profile', ProfileSchema);
