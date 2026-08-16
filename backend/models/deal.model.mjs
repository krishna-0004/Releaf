// models/deal.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

/* -------------------------------------------------------------------------- */
/* Deal Party                                                                 */
/* -------------------------------------------------------------------------- */

const partySchema = new Schema(
  {
    /*
     * User involved in the transaction.
     *
     * This is a historical snapshot/reference.
     */
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    /*
     * Role at the time the Deal was created.
     *
     * Valid seller/buyer combinations are enforced
     * by Zod/service-layer business rules.
     */
    role: {
      type: String,
      enum: ["industry", "recycler", "buyer"],
      required: true,
      immutable: true,
    },
  },
  { _id: false }
);

/* -------------------------------------------------------------------------- */
/* Commercial Snapshot                                                        */
/* -------------------------------------------------------------------------- */

const commercialSchema = new Schema(
  {
    /*
     * Final agreed transaction quantity.
     *
     * Unit: kg.
     *
     * This is the authoritative transaction quantity.
     */
    quantityKg: {
      type: Number,
      required: true,
      min: 0,
    },

    /*
     * Agreed transaction price.
     *
     * Unit: INR/kg.
     */
    pricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },

    /*
     * Historical transaction amount.
     *
     * Service layer calculates:
     *
     * totalAmount = quantityKg × pricePerKg
     */
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    /*
     * ReLeaf currently operates in INR.
     */
    currency: {
      type: String,
      required: true,
      default: "INR",
      uppercase: true,
      enum: ["INR"],
    },

    /*
     * Material involved in this transaction.
     *
     * Industry -> Recycler:
     * waste type.
     *
     * Recycler -> Buyer:
     * recovered product type.
     *
     * Exact validity depends on dealType and is enforced
     * by Zod/service layer.
     */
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
    },
  },
  {
    _id: false,
  }
);

/* -------------------------------------------------------------------------- */
/* Matching Snapshot                                                          */
/* -------------------------------------------------------------------------- */

const matchingCriteriaSchema = new Schema(
  {
    /*
     * Criteria evaluated by the deterministic
     * Matching Engine.
     *
     * Only applicable criteria are populated.
     */
    wasteTypeMatched: {
      type: Boolean,
    },

    productTypeMatched: {
      type: Boolean,
    },

    quantityMatched: {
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
  },
  {
    _id: false,
  }
);

const matchingSchema = new Schema(
  {
    /*
     * Matching Engine classification.
     */
    matchingType: {
      type: String,

      enum: [
        "industry_recycler",
        "recycler_buyer",
      ],

      required: true,

      immutable: true,
    },

    /*
     * Matching score at Deal creation.
     *
     * Historical snapshot.
     */
    matchingScore: {
      type: Number,
      min: 0,
      max: 100,
    },

    /*
     * Criteria evaluated by the Matching Engine.
     */
    criteria: {
      type: matchingCriteriaSchema,
    },

    /*
     * Matching Engine version.
     *
     * Required for historical reproducibility.
     */
    engineVersion: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    /*
     * Time at which the match was generated.
     */
    matchedAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
  },
  {
    _id: false,
  }
);

/* -------------------------------------------------------------------------- */
/* Deal Timeline                                                              */
/* -------------------------------------------------------------------------- */

const timelineSchema = new Schema(
  {
    /*
     * Deal accepted by the required party.
     */
    acceptedAt: {
      type: Date,
    },

    /*
     * Recycler started processing.
     *
     * Primarily applicable to Industry -> Recycler.
     */
    processingStartedAt: {
      type: Date,
    },

    /*
     * Material/product dispatched.
     */
    dispatchedAt: {
      type: Date,
    },

    /*
     * Material/product delivered.
     */
    deliveredAt: {
      type: Date,
    },

    /*
     * Transaction completed.
     */
    completedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  }
);

/* -------------------------------------------------------------------------- */
/* Completion Information                                                     */
/* -------------------------------------------------------------------------- */

const completionSchema = new Schema(
  {
    /*
     * Actual successfully completed quantity.
     *
     * Unit: kg.
     *
     * Can be less than commercial.quantityKg when
     * partial completion is supported.
     */
    completedQuantityKg: {
      type: Number,
      min: 0,
    },

    completionNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },

    /*
     * User who recorded completion.
     */
    completedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    /*
     * Timestamp of completion.
     *
     * timeline.completedAt remains the lifecycle timestamp;
     * this field identifies when completion data was recorded.
     */
    recordedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  }
);

/* -------------------------------------------------------------------------- */
/* Closure Information                                                        */
/* -------------------------------------------------------------------------- */

const closureSchema = new Schema(
  {
    /*
     * Why the Deal was cancelled or failed.
     */
    reason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    /*
     * User who closed the Deal.
     */
    closedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    /*
     * Closure timestamp.
     */
    closedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  }
);

/* -------------------------------------------------------------------------- */
/* Deal                                                                       */
/* -------------------------------------------------------------------------- */

const dealSchema = new Schema(
  {
    /* ---------------------------------------------------------------------- */
    /* Public Deal ID                                                         */
    /* ---------------------------------------------------------------------- */

    /*
     * Human-friendly business identifier.
     *
     * MongoDB _id remains the internal identifier.
     */
    dealId: {
      type: String,

      required: true,

      unique: true,

      immutable: true,

      uppercase: true,

      default: () =>
        `DEAL-${randomUUID()
          .replace(/-/g, "")
          .slice(0, 12)
          .toUpperCase()}`,
    },

    /* ---------------------------------------------------------------------- */
    /* Deal Type                                                              */
    /* ---------------------------------------------------------------------- */

    /*
     * Stage 1:
     * Industry -> Recycler
     *
     * Stage 2:
     * Recycler -> Buyer
     */
    dealType: {
      type: String,

      required: true,

      enum: [
        "industry_recycler",
        "recycler_buyer",
      ],

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Parties                                                                */
    /* ---------------------------------------------------------------------- */

    /*
     * Seller snapshot.
     *
     * Exact role relationship is enforced by
     * Zod/service layer.
     */
    seller: {
      type: partySchema,
      required: true,
      immutable: true,
    },

    /*
     * Buyer snapshot.
     *
     * Exact role relationship is enforced by
     * Zod/service layer.
     */
    buyer: {
      type: partySchema,
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Marketplace Source                                                     */
    /* ---------------------------------------------------------------------- */

    /*
     * Listing that supplied the seller side.
     *
     * Immutable historical reference.
     */
    sourceListingId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceListing",
      required: true,
      immutable: true,
    },

    /*
     * Listing that supplied the buyer/processing side.
     *
     * Immutable historical reference.
     */
    targetListingId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceListing",
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Matching Snapshot                                                      */
    /* ---------------------------------------------------------------------- */

    /*
     * Immutable explanation of why the Matching Engine
     * produced this Deal.
     *
     * Original listings can change later without changing
     * the historical matching result.
     */
    matching: {
      type: matchingSchema,
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Commercial Terms                                                       */
    /* ---------------------------------------------------------------------- */

    /*
     * Immutable transaction terms.
     */
    commercial: {
      type: commercialSchema,
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Operational Stage                                                      */
    /* ---------------------------------------------------------------------- */

    /*
     * Current operational progression.
     *
     * Valid transitions are enforced by the service layer.
     */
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

    /* ---------------------------------------------------------------------- */
    /* Overall Status                                                         */
    /* ---------------------------------------------------------------------- */

    /*
     * Overall lifecycle state.
     *
     * stage describes operational progress.
     *
     * status describes whether the Deal is currently
     * active, completed, cancelled, or failed.
     *
     * Valid stage/status combinations are enforced
     * by the service layer.
     */
    status: {
      type: String,

      required: true,

      enum: [
        "pending",
        "active",
        "completed",
        "cancelled",
        "failed",
      ],

      default: "pending",
    },

    /* ---------------------------------------------------------------------- */
    /* Timeline                                                               */
    /* ---------------------------------------------------------------------- */

    timeline: {
      type: timelineSchema,
      default: () => ({}),
    },

    /* ---------------------------------------------------------------------- */
    /* Completion                                                             */
    /* ---------------------------------------------------------------------- */

    /*
     * Populated when the Deal reaches completion.
     *
     * Credit issuance itself is NOT stored here.
     *
     * creditLedger is the authoritative credit history
     * and should reference this Deal.
     */
    completion: {
      type: completionSchema,
    },

    /* ---------------------------------------------------------------------- */
    /* Closure                                                                */
    /* ---------------------------------------------------------------------- */

    /*
     * Populated when the Deal is cancelled or fails.
     */
    closure: {
      type: closureSchema,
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
 * Seller dashboard.
 *
 * "Show my Deals, newest first."
 */
dealSchema.index(
  {
    "seller.userId": 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_seller_createdAt",
  }
);

/*
 * Buyer dashboard.
 */
dealSchema.index(
  {
    "buyer.userId": 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_buyer_createdAt",
  }
);

/*
 * Seller status filtering.
 */
dealSchema.index(
  {
    "seller.userId": 1,
    status: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_seller_status_createdAt",
  }
);

/*
 * Buyer status filtering.
 */
dealSchema.index(
  {
    "buyer.userId": 1,
    status: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_buyer_status_createdAt",
  }
);

/*
 * Admin/system operational queue.
 *
 * Useful for:
 * - pending acceptance
 * - active processing
 * - dispatch
 * - delivery
 */
dealSchema.index(
  {
    status: 1,
    stage: 1,
    updatedAt: -1,
  },
  {
    name: "idx_deals_status_stage_updatedAt",
  }
);

/*
 * Listing -> Deal history.
 *
 * One listing can participate in multiple Deals
 * because partial matching is supported.
 */
dealSchema.index(
  {
    sourceListingId: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_sourceListing_createdAt",
  }
);

dealSchema.index(
  {
    targetListingId: 1,
    createdAt: -1,
  },
  {
    name: "idx_deals_targetListing_createdAt",
  }
);

/*
 * Completed transaction reporting.
 */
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
  }
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const Deal = mongoose.model("Deal", dealSchema);

export default Deal;