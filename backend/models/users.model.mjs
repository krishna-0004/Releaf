// models/users.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

// * Contact
const contactSchema = new Schema(
  {
    personName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
  },
  { _id: false }
);

// * Address
const addressSchema = new Schema(
  {
    line1: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    line2: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    district: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    pincode: {
      type: String,
      trim: true,
      maxlength: 10,
    },
    country: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "India",
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
        default: undefined,

        validate: {
          validator(value) {
            if (value == null) return true;

            if (!Array.isArray(value) || value.length !== 2) {
              return false;
            }

            const [longitude, latitude] = value;

            return (
              Number.isFinite(longitude) &&
              Number.isFinite(latitude) &&
              longitude >= -180 &&
              longitude <= 180 &&
              latitude >= -90 &&
              latitude <= 90
            );
          },

          message:
            "Location must contain [longitude, latitude] with valid GeoJSON ranges.",
        },
      },
    },
  },
  { _id: false }
);


// * Authentication
const authSchema = new Schema(
  {
    provider: {
      type: String,
      enum: ["google"],
      required: true,
      default: "google",
      immutable: true,
    },
    providerId: {
      type: String,
      required: true,
      trim: true,
      select: false,
      immutable: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

// * Producer Industry
const industryProfileSchema = new Schema(
  {
    industryId: {
      type: String,
      required: true,
      immutable: true,
      uppercase: true,
      default: () =>
        `IND-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },
    sector: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    pollutionCategory: {
      type: String,
      enum: ["Red", "Orange", "Green", "White"],
    },
    cto: {
      consentNumber: {
        type: String,
        trim: true,
        uppercase: true,
        maxlength: 100,
      },
      issuingSpcb: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      issuingState: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      validFrom: {
        type: Date,
      },
      validUntil: {
        type: Date,
      },
      documentId: {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    },
  },
  { _id: false }
);

// * Recyler Industry
const recyclerProfileSchema = new Schema(
  {
    recoveryTechnologies: {
      type: [
        {
          type: String,
          enum: [
            "ammonia_stripping",
            "anaerobic_digestion",
            "composting",
            "other",
          ],
        },
      ],

      default: [],
    },
    
     /*
     * Keep the original declared capacity.
     *
     * Do NOT convert KLD into kg/day here.
     *
     * KLD is a volume/day measurement and cannot
     * safely be converted to mass/day without a
     * defined material density/business conversion.
     *
     * Marketplace matching must perform an explicit
     * domain-specific conversion when its business
     * rules are finalized.
     */
    processingCapacity: {
      value: {
        type: Number,
        min: 0,
      },

      unit: {
        type: String,
        enum: [
          "tonnes_day",
          "kld",
        ],
      },
    },

    cto: {
      consentNumber: {
        type: String,
        trim: true,
        uppercase: true,
        maxlength: 100,
      },
      issuingSpcb: {
        type: String,
        trim: true,
        maxlength: 150,
      },
      issuingState: {
        type: String,
        trim: true,
        maxlength: 100,
      },
      validFrom: {
        type: Date,
      },
      validUntil: {
        type: Date,
      },
      authorizedActivityDescription: {
        type: String,
        trim: true,
        maxlength: 1000,
      },
      hazardousWasteAuthorizationPresent: {
        type: Boolean,
        default: false,
      },
      documentId: {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    },
  },
  { _id: false }
);

// * Buyers
const buyerProfileSchema = new Schema(
  {
    productsWanted: {
      type: [
        {
          type: String,
          enum: ["ammonium_sulphate", "cbg", "fom"],
        },
      ],
      default: [],
    },
    gst: {
      gstin: {
        type: String,
        trim: true,
        uppercase: true,
        maxlength: 15,
      },
      legalBusinessName: {
        type: String,
        trim: true,
        maxlength: 200,
      },
      registrationStatus: {
        type: String,
        enum: ["active", "cancelled", "suspended"],
      },
      documentId: {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    },
  },
  { _id: false }
);

// * Admin Approval
const approvalSchema = new Schema(
  {
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    resubmissionCount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
);

// * Final User Schema
const userSchema = new Schema(
  {
    role: {
      type: String,
      required: true,
      enum: ["industry", "recycler", "buyer", "admin"],
      immutable: true,
    },
    
    // * Account lifecycle. pending   -> waiting for Admin review active    -> approved and allowed to use the platform rejected  -> application rejected suspended -> previously approved but currently disabled Status transitions are handled by the service layer.
    status: {
      type: String,
      required: true,
      enum: ["pending", "active", "rejected", "suspended"],
      default: "pending",
    },

    /*
     * Indicates whether the user has completed the required profile information for their role. This is intentionally kept separate from account status.
     * Example: profileCompleted = true status = pending means the profile is complete but Admin approval has not happened yet.
     */
    profileCompleted: {
      type: Boolean,
      default: false,
    },
    profileCompletedAt: {
      type: Date,
    },
    company: {
      name: {
        type: String,
        trim: true,
        minlength: 2,
        maxlength: 200,
      },
      legalName: {
        type: String,
        trim: true,
        maxlength: 200,
      },
    },
    contact: {
      type: contactSchema,
      required: true,
    },
    address: {
      type: addressSchema,
    },
    auth: {
      type: authSchema,
      required: true,
    },
    industryProfile: {
      type: industryProfileSchema,
    },
    recyclerProfile: {
      type: recyclerProfileSchema,
    },
    buyerProfile: {
      type: buyerProfileSchema,
    },
    approval: {
      type: approvalSchema,
      default: () => ({}),
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    minimize: true,
  }
);

userSchema.index(
  {"auth.provider": 1, "auth.providerId": 1,},
  { unique: true, name: "uq_users_auth_provider_providerId",}
);

userSchema.index(
  { "contact.email": 1, },
  { unique: true, name: "uq_users_contact_email",}
);

userSchema.index(
  { role: 1, status: 1, createdAt: -1, },
  { name: "idx_users_role_status_createdAt", }
);

userSchema.index(
  { role: 1, profileCompleted: 1, status: 1, },
  { name: "idx_users_role_profileCompleted_status",}
);

userSchema.index(
  { status: 1, "address.state": 1, "address.city": 1, },
  { name: "idx_users_status_state_city",}
);

userSchema.index(
  { "buyerProfile.gst.gstin": 1, },
  { unique: true, sparse: true, name: "uq_users_buyer_gstin",}
);

userSchema.index(
  { "industryProfile.industryId": 1,},
  { unique: true, sparse: true, name: "uq_users_industry_industryId",}
);

userSchema.index(
  { "address.location": "2dsphere", },
  { sparse: true, name: "idx_users_location_2dsphere",}
);

userSchema.index(
  { status: 1, "approval.reviewedAt": -1, createdAt: -1 },
  { name: "idx_users_status_reviewedAt_createdAt"},
);
const User = mongoose.model("User", userSchema);

export default User;