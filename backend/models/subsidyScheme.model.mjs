// models/subsidyScheme.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

/* -------------------------------------------------------------------------- */
/* Eligibility                                                                */
/* -------------------------------------------------------------------------- */

const eligibilitySchema = new Schema(
  {
    eligibleRoles: {
      type: [
        {
          type: String,
          enum: ["industry", "recycler", "buyer"],
        },
      ],
      default: [],
    },

    applicableActivities: {
      type: [String],
      default: [],
    },

    sectors: {
      type: [String],
      default: [],
    },

    organizationTypes: {
      type: [String],
      default: [],
    },

    states: {
      type: [String],
      default: [],
    },

    description: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    conditions: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Subsidy Rate                                                               */
/* -------------------------------------------------------------------------- */

const rateSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        "percentage",
        "fixed_amount",
        "per_unit",
        "per_tonne",
        "per_kg",
        "variable",
        "other",
      ],
    },

    value: {
      type: Number,
      min: 0,
    },

    minimumAmount: {
      type: Number,
      min: 0,
    },

    maximumAmount: {
      type: Number,
      min: 0,
    },

    currency: {
      type: String,
      uppercase: true,
      enum: ["INR"],
      default: "INR",
    },

    description: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Application Step                                                           */
/* -------------------------------------------------------------------------- */

const applicationStepSchema = new Schema(
  {
    stepNumber: {
      type: Number,
      required: true,
      min: 1,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
    },

    requiredDocuments: {
      type: [String],
      default: [],
    },

    url: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Source                                                                     */
/* -------------------------------------------------------------------------- */

const sourceSchema = new Schema(
  {
    authorityName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    department: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    type: {
      type: String,
      enum: [
        "government_portal",
        "government_notification",
        "government_guideline",
        "government_order",
        "scheme_document",
        "official_application_portal",
        "other",
      ],
      default: "government_portal",
    },

    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },

    referenceNumber: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    publishedAt: {
      type: Date,
    },

    verifiedAt: {
      type: Date,
    },

    title: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Confidence                                                                 */
/* -------------------------------------------------------------------------- */

const confidenceSchema = new Schema(
  {
    /*
     * Confidence in the curated subsidy information.
     *
     * This is not an AI confidence score.
     */
    level: {
      type: String,
      required: true,
      enum: ["high", "medium", "low"],
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Subsidy Scheme                                                             */
/* -------------------------------------------------------------------------- */

const subsidySchemeSchema = new Schema(
  {
    /* ---------------------------------------------------------------------- */
    /* Public Identifier                                                      */
    /* ---------------------------------------------------------------------- */

    schemeId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      uppercase: true,

      default: () =>
        `SCH-${randomUUID()
          .replace(/-/g, "")
          .slice(0, 12)
          .toUpperCase()}`,
    },

    /*
     * Stable API/search identifier.
     *
     * Examples:
     * nbs
     * gobardhan
     * clcss
     */
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      immutable: true,
      maxlength: 150,
    },

    /* ---------------------------------------------------------------------- */
    /* Scheme Identity                                                        */
    /* ---------------------------------------------------------------------- */

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 300,
    },

    shortName: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "fertilizer",
        "biogas",
        "waste_management",
        "capital_subsidy",
        "environment",
        "renewable_energy",
        "pollution_control",
        "other",
      ],
    },

    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 10000,
    },

    keywords: {
      type: [String],
      default: [],
    },

    /* ---------------------------------------------------------------------- */
    /* Eligibility                                                            */
    /* ---------------------------------------------------------------------- */

    eligibility: {
      type: eligibilitySchema,
      default: () => ({}),
    },

    /* ---------------------------------------------------------------------- */
    /* Subsidy Benefit                                                        */
    /* ---------------------------------------------------------------------- */

    rate: {
      type: rateSchema,
    },

    benefitDescription: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    /* ---------------------------------------------------------------------- */
    /* Application                                                            */
    /* ---------------------------------------------------------------------- */

    applicationSteps: {
      type: [applicationStepSchema],
      default: [],
    },

    applicationUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },

    requiredDocuments: {
      type: [String],
      default: [],
    },

    /* ---------------------------------------------------------------------- */
    /* Scheme Status                                                          */
    /* ---------------------------------------------------------------------- */

    /*
     * This status describes whether the subsidy information
     * should currently be shown to users.
     */
    status: {
      type: String,
      required: true,
      enum: ["active", "inactive"],
      default: "active",
    },

    /* ---------------------------------------------------------------------- */
    /* Government Scheme Validity                                             */
    /* ---------------------------------------------------------------------- */

    effectiveFrom: {
      type: Date,
    },

    effectiveUntil: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Sources                                                                */
    /* ---------------------------------------------------------------------- */

    /*
     * At least one authoritative source should normally
     * exist for every curated subsidy record.
     */
    sources: {
      type: [sourceSchema],
      required: true,
      default: [],
    },

    /* ---------------------------------------------------------------------- */
    /* Knowledge Quality                                                      */
    /* ---------------------------------------------------------------------- */

    confidence: {
      type: confidenceSchema,
      required: true,
    },

    /*
     * Last time the subsidy information was reviewed/verified.
     */
    lastReviewedAt: {
      type: Date,
    },

    /*
     * User-facing caveats.
     */
    importantNotes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    minimize: true,
  }
);

/* -------------------------------------------------------------------------- */
/* Indexes                                                                    */
/* -------------------------------------------------------------------------- */

/*
 * Main subsidy browsing.
 */
subsidySchemeSchema.index(
  {
    status: 1,
    category: 1,
    createdAt: -1,
  },
  {
    name: "idx_subsidySchemes_status_category_createdAt",
  }
);

/*
 * Scheme name lookup.
 */
subsidySchemeSchema.index(
  {
    name: 1,
  },
  {
    name: "idx_subsidySchemes_name",
  }
);

/*
 * Acronym lookup.
 */
subsidySchemeSchema.index(
  {
    shortName: 1,
  },
  {
    sparse: true,
    name: "idx_subsidySchemes_shortName",
  }
);

/*
 * Activity-based subsidy matching.
 */
subsidySchemeSchema.index(
  {
    "eligibility.applicableActivities": 1,
    status: 1,
  },
  {
    name: "idx_subsidySchemes_activity_status",
  }
);

/*
 * Role-based subsidy matching.
 */
subsidySchemeSchema.index(
  {
    "eligibility.eligibleRoles": 1,
    status: 1,
  },
  {
    name: "idx_subsidySchemes_role_status",
  }
);

/*
 * Sector-based subsidy matching.
 */
subsidySchemeSchema.index(
  {
    "eligibility.sectors": 1,
    status: 1,
  },
  {
    name: "idx_subsidySchemes_sector_status",
  }
);

/*
 * State-based subsidy matching.
 */
subsidySchemeSchema.index(
  {
    "eligibility.states": 1,
    status: 1,
  },
  {
    name: "idx_subsidySchemes_state_status",
  }
);

/*
 * Government authority lookup.
 */
subsidySchemeSchema.index(
  {
    "sources.authorityName": 1,
    status: 1,
  },
  {
    name: "idx_subsidySchemes_source_authority_status",
  }
);

/*
 * Government scheme validity filtering.
 */
subsidySchemeSchema.index(
  {
    status: 1,
    effectiveFrom: 1,
    effectiveUntil: 1,
  },
  {
    name: "idx_subsidySchemes_status_effectiveDates",
  }
);

/*
 * Knowledge freshness / review lookup.
 */
subsidySchemeSchema.index(
  {
    lastReviewedAt: 1,
    status: 1,
  },
  {
    name: "idx_subsidySchemes_review_status",
  }
);

/*
 * Find lower-confidence records when
 * the subsidy knowledge needs verification.
 */
subsidySchemeSchema.index(
  {
    "confidence.level": 1,
    updatedAt: -1,
  },
  {
    name: "idx_subsidySchemes_confidence_updatedAt",
  }
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const SubsidyScheme = mongoose.model(
  "SubsidyScheme",
  subsidySchemeSchema
);

export default SubsidyScheme;