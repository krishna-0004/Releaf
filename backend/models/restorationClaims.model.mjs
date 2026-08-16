// models/restorationClaim.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

const restorationWorkSchema = new Schema(
  {
    workType: {
      type: String,
      required: true,
      enum: [
        "afforestation",
        "reforestation",
        "soil_restoration",
        "wetland_restoration",
        "water_body_restoration",
        "land_remediation",
        "wasteland_restoration",
        "other",
      ],
    },

    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },

    method: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    materialsUsed: {
      type: String,
      trim: true,
      maxlength: 3000,
    },
  },
  { _id: false }
);

const restoredAreaSchema = new Schema(
  {
    /*
     * Original area submitted by the Industry.
     */
    value: {
      type: Number,
      required: true,
      min: 0,
    },

    /*
     * Original unit submitted by the Industry.
     */
    unit: {
      type: String,
      required: true,
      enum: ["sq_m", "hectare", "acre"],
    },

    /*
     * Normalized area used by the deterministic
     * credit calculation service.
     *
     * Unit: hectare.
     *
     * Not required while the claim is a draft.
     * The service calculates this before submission/
     * credit calculation.
     */
    areaHectare: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Restoration Evidence                                                       */
/* -------------------------------------------------------------------------- */

/*
 * Actual evidence files are stored in Document.
 *
 * This schema only stores references to those documents.
 */
const evidenceSchema = new Schema(
  {
    /*
     * Primary before-restoration evidence.
     */
    before: {
      type: Schema.Types.ObjectId,
      ref: "Document",
    },

    /*
     * Supporting during-restoration evidence.
     */
    during: [
      {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    ],

    /*
     * Primary after-restoration evidence.
     */
    after: {
      type: Schema.Types.ObjectId,
      ref: "Document",
    },

    /*
     * Additional contextual evidence.
     */
    context: [
      {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    ],
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Restoration Agent Result                                                   */
/* -------------------------------------------------------------------------- */

const restorationAgentSchema = new Schema(
  {
    /*
     * Agent processing lifecycle.
     *
     * Business workflow is handled by the service layer.
     */
    status: {
      type: String,
      required: true,
      enum: [
        "not_started",
        "processing",
        "completed",
        "failed",
      ],
      default: "not_started",
    },

    /*
     * Advisory Agent result.
     *
     * This NEVER represents final Admin approval.
     */
    result: {
      type: String,
      enum: [
        "verified",
        "partially_verified",
        "not_verified",
        "insufficient_evidence",
      ],
    },

    confidence: {
      type: Number,
      min: 0,
      max: 100,
    },

    /*
     * Evidence validation results.
     */
    evidenceChecks: {
      before: {
        type: Boolean,
      },

      during: {
        type: Boolean,
      },

      after: {
        type: Boolean,
      },

      location: {
        type: Boolean,
      },

      timestamp: {
        type: Boolean,
      },
    },

    findings: {
      type: String,
      trim: true,
      maxlength: 5000,
    },

    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    /*
     * Model used by the Restoration Agent.
     */
    model: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    /*
     * Version of the Restoration Agent logic.
     */
    agentVersion: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    evaluatedAt: {
      type: Date,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Credit Calculation                                                         */
/* -------------------------------------------------------------------------- */

const creditCalculationSchema = new Schema(
  {
    /*
     * Credit calculation lifecycle.
     */
    status: {
      type: String,
      required: true,
      enum: [
        "not_calculated",
        "calculated",
        "failed",
      ],
      default: "not_calculated",
    },

    /*
     * Historical calculation input snapshot.
     *
     * Unit: hectare.
     */
    restoredAreaHectare: {
      type: Number,
      min: 0,
    },

    /*
     * Area eligible for credits.
     *
     * Unit: hectare.
     */
    eligibleAreaHectare: {
      type: Number,
      min: 0,
    },

    /*
     * Credit rate used by the deterministic engine.
     *
     * Unit: credits/hectare.
     */
    creditRatePerHectare: {
      type: Number,
      min: 0,
    },

    /*
     * Deterministically calculated credit quantity.
     */
    calculatedCredits: {
      type: Number,
      min: 0,
    },

    /*
     * Version of the deterministic credit formula.
     */
    calculationVersion: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    calculatedAt: {
      type: Date,
    },

    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Admin Decision                                                             */
/* -------------------------------------------------------------------------- */

const adminDecisionSchema = new Schema(
  {
    /*
     * Final business decision.
     *
     * Restoration Agent is advisory only.
     */
    decision: {
      type: String,
      enum: [
        "approved",
        "rejected",
        "needs_changes",
      ],
    },

    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    reviewedAt: {
      type: Date,
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    /*
     * Required by service/Zod for rejected/
     * needs_changes decisions.
     */
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    /*
     * Final credit quantity approved by Admin.
     *
     * This is NOT the credit issuance record.
     *
     * Actual issuance is recorded in creditLedger.
     */
    approvedCredits: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Cancellation                                                               */
/* -------------------------------------------------------------------------- */

const cancellationSchema = new Schema(
  {
    cancelledBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    cancelledAt: {
      type: Date,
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
/* Restoration Claim                                                          */
/* -------------------------------------------------------------------------- */

const restorationClaimSchema = new Schema(
  {
    /* ---------------------------------------------------------------------- */
    /* Public Identifier                                                      */
    /* ---------------------------------------------------------------------- */

    claimId: {
      type: String,

      required: true,

      unique: true,

      immutable: true,

      uppercase: true,

      default: () =>
        `CLM-${randomUUID()
          .replace(/-/g, "")
          .slice(0, 12)
          .toUpperCase()}`,
    },

    /* ---------------------------------------------------------------------- */
    /* Ownership / Relationships                                              */
    /* ---------------------------------------------------------------------- */

    /*
     * Industry submitting the claim.
     *
     * User.role === "industry" is validated by
     * Zod/service layer.
     */
    industryUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    /*
     * Government restoration site.
     */
    restorationSiteId: {
      type: Schema.Types.ObjectId,
      ref: "RestorationSite",
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Claim Status                                                            */
    /* ---------------------------------------------------------------------- */

    /*
     * Claim lifecycle.
     *
     * Business transitions are enforced by service layer.
     */
    status: {
      type: String,

      required: true,

      enum: [
        "draft",
        "submitted",
        "under_review",
        "needs_changes",
        "approved",
        "rejected",
        "cancelled",
      ],

      default: "draft",
    },

    /* ---------------------------------------------------------------------- */
    /* Restoration Work                                                       */
    /* ---------------------------------------------------------------------- */

    work: {
      type: restorationWorkSchema,
      required: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Restored Area                                                          */
    /* ---------------------------------------------------------------------- */

    restoredArea: {
      type: restoredAreaSchema,
      required: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Restoration Dates                                                      */
    /* ---------------------------------------------------------------------- */

    /*
     * Required for submitted claims.
     *
     * Draft completeness is handled by Zod/service layer.
     */
    restorationStartDate: {
      type: Date,
    },

    restorationEndDate: {
      type: Date,
    },

    /*
     * Date the Industry submitted the claim.
     */
    submittedAt: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Evidence                                                                */
    /* ---------------------------------------------------------------------- */

    evidence: {
      type: evidenceSchema,
    },

    /* ---------------------------------------------------------------------- */
    /* Restoration Agent                                                       */
    /* ---------------------------------------------------------------------- */

    restorationAgent: {
      type: restorationAgentSchema,
      default: () => ({}),
    },

    /* ---------------------------------------------------------------------- */
    /* Credit Calculation                                                      */
    /* ---------------------------------------------------------------------- */

    /*
     * Deterministic credit calculation snapshot.
     *
     * Credit issuance itself belongs to creditLedger.
     */
    creditCalculation: {
      type: creditCalculationSchema,
      default: () => ({}),
    },

    /* ---------------------------------------------------------------------- */
    /* Admin Decision                                                         */
    /* ---------------------------------------------------------------------- */

    adminDecision: {
      type: adminDecisionSchema,
    },

    /* ---------------------------------------------------------------------- */
    /* Cancellation                                                           */
    /* ---------------------------------------------------------------------- */

    cancellation: {
      type: cancellationSchema,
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
 * Industry dashboard:
 *
 * "Show my restoration claims."
 */
restorationClaimSchema.index(
  {
    industryUserId: 1,
    createdAt: -1,
  },
  {
    name: "idx_restorationClaims_industry_createdAt",
  }
);

/*
 * Industry + status filtering.
 */
restorationClaimSchema.index(
  {
    industryUserId: 1,
    status: 1,
    createdAt: -1,
  },
  {
    name: "idx_restorationClaims_industry_status_createdAt",
  }
);

/*
 * Complete claim history for a restoration site.
 */
restorationClaimSchema.index(
  {
    restorationSiteId: 1,
    createdAt: -1,
  },
  {
    name: "idx_restorationClaims_site_createdAt",
  }
);

/*
 * Only one active claim may exist for a site.
 *
 * Active claim states:
 * - submitted
 * - under_review
 * - needs_changes
 *
 * The service layer must still atomically coordinate
 * this with RestorationSite.activeClaimId.
 */
restorationClaimSchema.index(
  {
    restorationSiteId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      status: {
        $in: [
          "submitted",
          "under_review",
          "needs_changes",
        ],
      },
    },

    name: "uq_restorationClaims_site_active",
  }
);

/*
 * Admin review queue.
 *
 * Finds submitted claims waiting for review.
 */
restorationClaimSchema.index(
  {
    status: 1,
    submittedAt: 1,
  },
  {
    name: "idx_restorationClaims_review_queue",
  }
);

/*
 * Claims reviewed by a specific Admin.
 */
restorationClaimSchema.index(
  {
    "adminDecision.reviewedBy": 1,
    "adminDecision.reviewedAt": -1,
  },
  {
    sparse: true,
    name: "idx_restorationClaims_admin_reviewedAt",
  }
);

/*
 * Approved claims used for reporting and
 * credit-processing workflows.
 */
restorationClaimSchema.index(
  {
    "adminDecision.reviewedAt": -1,
  },
  {
    partialFilterExpression: {
      status: "approved",
    },

    name: "idx_restorationClaims_approved_reviewedAt",
  }
);

/*
 * Restoration Agent processing queue.
 */
restorationClaimSchema.index(
  {
    "restorationAgent.status": 1,
    createdAt: 1,
  },
  {
    name: "idx_restorationClaims_agent_status_createdAt",
  }
);

/*
 * Credit calculation processing queue.
 */
restorationClaimSchema.index(
  {
    "creditCalculation.status": 1,
    createdAt: 1,
  },
  {
    name: "idx_restorationClaims_credit_status_createdAt",
  }
);

/*
 * Evidence-document lookup.
 *
 * Useful if the application needs to locate a claim
 * from a Document ID.
 */
restorationClaimSchema.index(
  {
    "evidence.before": 1,
  },
  {
    sparse: true,
    name: "idx_restorationClaims_evidence_before",
  }
);

restorationClaimSchema.index(
  {
    "evidence.after": 1,
  },
  {
    sparse: true,
    name: "idx_restorationClaims_evidence_after",
  }
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const RestorationClaim = mongoose.model(
  "RestorationClaim",
  restorationClaimSchema
);

export default RestorationClaim;