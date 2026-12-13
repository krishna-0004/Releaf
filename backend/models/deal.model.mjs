
// models/deal.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

/* ========================================================================== */
/* Party                                                                      */
/* ========================================================================== */

const partySchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    role: {
      type: String,

      enum: ["industry", "recycler", "buyer"],

      required: true,

      immutable: true,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Commercial Snapshot                                                        */
/* ========================================================================== */

const commercialSchema = new Schema(
  {
    quantityKg: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    pricePerKg: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    currency: {
      type: String,

      required: true,

      default: "INR",

      uppercase: true,

      enum: ["INR"],

      immutable: true,
    },

    materialType: {
      type: String,

      required: true,

      enum: [
        "distillery",
        "textile",
        "dairy",
        "pharma",
        "sewage_stp",
        "other",
        "ammonium_sulphate",
        "cbg",
        "fom",
      ],

      immutable: true,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Matching Snapshot                                                          */
/* ========================================================================== */

const matchingCriteriaSchema = new Schema(
  {
    wasteTypeMatched: {
      type: Boolean,
    },

    productTypeMatched: {
      type: Boolean,
    },

    quantityMatched: {
      type: Boolean,
    },

    purityMatched: {
      type: Boolean,
    },

    capacityMatched: {
      type: Boolean,
    },

    priceMatched: {
      type: Boolean,
    },

    locationMatched: {
      type: Boolean,
    },

    technologyMatched: {
      type: Boolean,
    },

    segregationBlocked: {
      type: Boolean,
    },
  },
  {
    _id: false,
  },
);

const matchingSchema = new Schema(
  {
    matchingType: {
      type: String,

      enum: ["industry_recycler", "recycler_buyer"],

      required: true,

      immutable: true,
    },

    matchingScore: {
      type: Number,

      min: 0,

      max: 100,

      required: true,

      immutable: true,
    },

    criteria: {
      type: matchingCriteriaSchema,

      required: true,

      immutable: true,
    },

    engineVersion: {
      type: String,

      trim: true,

      maxlength: 50,

      required: true,

      immutable: true,
    },

    matchedAt: {
      type: Date,

      required: true,

      default: Date.now,

      immutable: true,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Acceptance                                                                 */
/* ========================================================================== */

const acceptanceSchema = new Schema(
  {
    sellerAcceptedAt: {
      type: Date,
    },

    buyerAcceptedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Timeline                                                                   */
/* ========================================================================== */

const timelineSchema = new Schema(
  {
    acceptedAt: {
      type: Date,
    },

    processingStartedAt: {
      type: Date,
    },

    dispatchedAt: {
      type: Date,
    },

    deliveredAt: {
      type: Date,
    },

    completedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Completion                                                                 */
/* ========================================================================== */

const completionSchema = new Schema(
  {
    completedQuantityKg: {
      type: Number,

      min: 0,
    },

    completionNotes: {
      type: String,

      trim: true,

      maxlength: 2000,
    },

    completedBy: {
      type: Schema.Types.ObjectId,

      ref: "User",
    },

    recordedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Closure                                                                    */
/* ========================================================================== */

const closureSchema = new Schema(
  {
    reason: {
      type: String,

      trim: true,

      maxlength: 1000,
    },

    closedBy: {
      type: Schema.Types.ObjectId,

      ref: "User",
    },

    closedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  },
);

/* ========================================================================== */
/* Deal                                                                       */
/* ========================================================================== */

const dealSchema = new Schema(
  {
    dealId: {
      type: String,

      required: true,

      unique: true,

      immutable: true,

      uppercase: true,

      default: () =>
        `DEAL-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },

    dealType: {
      type: String,

      required: true,

      enum: ["industry_recycler", "recycler_buyer"],

      immutable: true,
    },

    seller: {
      type: partySchema,

      required: true,

      immutable: true,
    },

    buyer: {
      type: partySchema,

      required: true,

      immutable: true,
    },

    sourceListingId: {
      type: Schema.Types.ObjectId,

      ref: "MarketplaceListing",

      required: true,

      immutable: true,
    },

    targetListingId: {
      type: Schema.Types.ObjectId,

      ref: "MarketplaceListing",

      required: true,

      immutable: true,
    },

    matching: {
      type: matchingSchema,

      required: true,

      immutable: true,
    },

    commercial: {
      type: commercialSchema,

      required: true,

      immutable: true,
    },

    acceptance: {
      type: acceptanceSchema,

      default: () => ({}),
    },

    stage: {
      type: String,

      required: true,

      enum: [
        "matched",
        "accepted",
        "processing",
        "dispatched",
        "delivered",
        "completed",
      ],

      default: "matched",
    },

    status: {
      type: String,

      required: true,

      enum: ["pending", "active", "completed", "cancelled", "failed"],

      default: "pending",
    },

    timeline: {
      type: timelineSchema,

      default: () => ({}),
    },

    completion: {
      type: completionSchema,
    },

    closure: {
      type: closureSchema,
    },
  },
  {
    timestamps: true,

    minimize: true,
  },
);

dealSchema.pre("validate", function validateDeal(next) {
  const expectedRoles = {
    industry_recycler: {
      seller: "industry",
      buyer: "recycler",
    },

    recycler_buyer: {
      seller: "recycler",
      buyer: "buyer",
    },
  };

  const expected = expectedRoles[this.dealType];

  if (!expected) {
    return next(new Error("Invalid deal type"));
  }

  if (
    this.seller?.role !== expected.seller ||
    this.buyer?.role !== expected.buyer
  ) {
    return next(
      new Error("Deal parties do not match the selected deal type"),
    );
  }

  if (
    this.seller?.userId &&
    this.buyer?.userId &&
    String(this.seller.userId) === String(this.buyer.userId)
  ) {
    return next(new Error("Deal seller and buyer must be different users"));
  }

  if (
    this.sourceListingId &&
    this.targetListingId &&
    String(this.sourceListingId) === String(this.targetListingId)
  ) {
    return next(new Error("Deal source and target listings must be different"));
  }

  return next();
});

/* ========================================================================== */
/* Indexes                                                                    */
/* ========================================================================== */

dealSchema.index(
  {
    "seller.userId": 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_seller_createdAt",
  },
);

dealSchema.index(
  {
    "buyer.userId": 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_buyer_createdAt",
  },
);

dealSchema.index(
  {
    "seller.userId": 1,
    status: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_seller_status_createdAt",
  },
);

dealSchema.index(
  {
    "buyer.userId": 1,
    status: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_buyer_status_createdAt",
  },
);

dealSchema.index(
  {
    status: 1,
    stage: 1,
    updatedAt: -1,
  },
  {
    name: "idx_deals_status_stage_updatedAt",
  },
);

dealSchema.index(
  {
    sourceListingId: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_sourceListing_createdAt",
  },
);

dealSchema.index(
  {
    targetListingId: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_targetListing_createdAt",
  },
);

dealSchema.index(
  {
    status: 1,
    "timeline.completedAt": -1,
  },
  {
    name: "idx_deals_completedAt",

    partialFilterExpression: {
      status: "completed",
    },
  },
);

/*
 * Critical race-condition protection.
 *
 * Only one pending/active Deal may exist for the
 * exact same marketplace match.
 *
 * Completed historical Deals remain allowed.
 */
dealSchema.index(
  {
    dealType: 1,
    sourceListingId: 1,
    targetListingId: 1,
  },
  {
    unique: true,

    partialFilterExpression: {
      status: {
        $in: ["pending", "active"],
      },
    },

    name: "uq_deals_active_match",
  },
);

const Deal = mongoose.model("Deal", dealSchema);

export default Deal;

