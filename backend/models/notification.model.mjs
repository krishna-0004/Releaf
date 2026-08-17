// models/notification.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

/* -------------------------------------------------------------------------- */
/* Source Reference                                                           */
/* -------------------------------------------------------------------------- */

const sourceSchema = new Schema(
  {
    type: {
      type: String,
      required: true,
      immutable: true,

      enum: [
        "User",
        "Measurement",
        "Deal",
        "CreditLedger",
        "RestorationClaim",
        "RestorationSite",
        "SubsidyScheme",
        "MarketplaceListing",
        "Document",
        "System",
      ],
    },

    id: {
      type: Schema.Types.ObjectId,
      immutable: true,
    },
  },
  {
    _id: false,
  },
);

/* -------------------------------------------------------------------------- */
/* Notification                                                               */
/* -------------------------------------------------------------------------- */

const notificationSchema = new Schema(
  {
    notificationId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      uppercase: true,

      default: () =>
        `NTF-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },

    /* ---------------------------------------------------------------------- */
    /* Idempotency                                                             */
    /* ---------------------------------------------------------------------- */

    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 300,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Recipient                                                               */
    /* ---------------------------------------------------------------------- */

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Category                                                                */
    /* ---------------------------------------------------------------------- */

    type: {
      type: String,
      required: true,
      immutable: true,

      enum: [
        "account",
        "compliance",
        "deal",
        "credit",
        "restoration",
        "subsidy",
        "marketplace",
        "document",
        "system",
      ],
    },

    /* ---------------------------------------------------------------------- */
    /* Event                                                                   */
    /* ---------------------------------------------------------------------- */

    event: {
      type: String,
      required: true,
      immutable: true,

      enum: [
        /* Account */
        "account_approved",
        "account_rejected",
        "account_suspended",
        "account_reactivated",
        "account_resubmitted",

        /* Compliance */
        "compliance_warning",
        "compliance_status_updated",

        /* Deal */
        "deal_matched",
        "deal_accepted",
        "deal_processing_started",
        "deal_dispatched",
        "deal_delivered",
        "deal_completed",
        "deal_cancelled",
        "deal_failed",

        /* Credit */
        "credit_issued",
        "credit_adjusted",
        "credit_retired",

        /* Restoration */
        "restoration_claim_submitted",
        "restoration_claim_under_review",
        "restoration_claim_needs_changes",
        "restoration_claim_approved",
        "restoration_claim_rejected",
        "restoration_claim_cancelled",
        "restoration_site_claimed",
        "restoration_site_restored",

        /* Subsidy */
        "subsidy_created",
        "subsidy_updated",
        "subsidy_deactivated",

        /* Marketplace */
        "listing_matched",
        "listing_partially_matched",
        "listing_closed",

        /* Documents */
        "document_verification_required",
        "document_approved",
        "document_rejected",

        /* Generic */
        "system_announcement",
        "system_alert",
      ],
    },

    /* ---------------------------------------------------------------------- */
    /* User-facing content                                                     */
    /* ---------------------------------------------------------------------- */

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      immutable: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Source                                                                  */
    /* ---------------------------------------------------------------------- */

    source: {
      type: sourceSchema,
      required: true,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Priority                                                                */
    /* ---------------------------------------------------------------------- */

    priority: {
      type: String,

      required: true,

      enum: ["low", "normal", "high", "critical"],

      default: "normal",
    },

    /* ---------------------------------------------------------------------- */
    /* Read State                                                              */
    /* ---------------------------------------------------------------------- */

    read: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Delivery                                                                */
    /* ---------------------------------------------------------------------- */

    deliveryStatus: {
      type: String,

      enum: ["queued", "delivered", "failed"],

      default: "queued",
    },

    deliveredAt: {
      type: Date,
    },

    deliveryFailureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    /* ---------------------------------------------------------------------- */
    /* Navigation                                                              */
    /* ---------------------------------------------------------------------- */

    actionUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Expiration                                                              */
    /* ---------------------------------------------------------------------- */

    expiresAt: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Presentation Metadata                                                   */
    /* ---------------------------------------------------------------------- */

    metadata: {
      type: Schema.Types.Mixed,
      default: undefined,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Business Timestamp                                                      */
    /* ---------------------------------------------------------------------- */

    occurredAt: {
      type: Date,
      required: true,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: true,
    minimize: true,
  },
);

/* -------------------------------------------------------------------------- */
/* Indexes                                                                    */
/* -------------------------------------------------------------------------- */

notificationSchema.index(
  {
    idempotencyKey: 1,
  },
  {
    unique: true,
    name: "uq_notifications_idempotencyKey",
  },
);

notificationSchema.index(
  {
    userId: 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_user_createdAt",
  },
);

notificationSchema.index(
  {
    userId: 1,
    read: 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_user_read_createdAt",
  },
);

notificationSchema.index(
  {
    userId: 1,
    type: 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_user_type_createdAt",
  },
);

notificationSchema.index(
  {
    "source.type": 1,
    "source.id": 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_source_createdAt",
  },
);

notificationSchema.index(
  {
    deliveryStatus: 1,
    createdAt: 1,
  },
  {
    name: "idx_notifications_deliveryStatus_createdAt",
  },
);

notificationSchema.index(
  {
    expiresAt: 1,
  },
  {
    sparse: true,
    name: "idx_notifications_expiresAt",
  },
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
