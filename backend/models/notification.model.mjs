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

    /*
     * Required for real business entities.
     *
     * May be omitted only when type === "System".
     *
     * This conditional rule belongs to Zod/service layer.
     */
    id: {
      type: Schema.Types.ObjectId,
      immutable: true,
    },
  },
  {
    _id: false,
  }
);

/* -------------------------------------------------------------------------- */
/* Notification                                                               */
/* -------------------------------------------------------------------------- */

const notificationSchema = new Schema(
  {
    /* ---------------------------------------------------------------------- */
    /* Public Identifier                                                      */
    /* ---------------------------------------------------------------------- */

    notificationId: {
      type: String,

      required: true,

      unique: true,

      immutable: true,

      uppercase: true,

      default: () =>
        `NTF-${randomUUID()
          .replace(/-/g, "")
          .slice(0, 12)
          .toUpperCase()}`,
    },

    /* ---------------------------------------------------------------------- */
    /* Idempotency                                                             */
    /* ---------------------------------------------------------------------- */

    /*
     * Prevents duplicate notifications when the same
     * business event is processed more than once.
     *
     * Examples:
     *
     * DEAL:<dealId>:<event>
     *
     * CLAIM:<claimId>:<event>:<userId>
     *
     * CREDIT:<ledgerId>:<event>
     *
     * SYSTEM:<eventId>
     *
     * The exact key-generation strategy belongs
     * to the service layer.
     */
    idempotencyKey: {
      type: String,

      required: true,

      trim: true,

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
    /* Notification Type                                                      */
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
    /* Notification Event                                                     */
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
    /* User-Facing Content                                                    */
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
    /* Priority                                                               */
    /* ---------------------------------------------------------------------- */

    priority: {
      type: String,

      required: true,

      enum: [
        "low",
        "normal",
        "high",
        "critical",
      ],

      default: "normal",
    },

    /* ---------------------------------------------------------------------- */
    /* Read State                                                              */
    /* ---------------------------------------------------------------------- */

    /*
     * Mutable.
     *
     * Only notification state should update this field.
     */
    read: {
      type: Boolean,

      default: false,
    },

    /*
     * Mutable.
     *
     * Set when notification becomes read.
     */
    readAt: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Delivery State                                                          */
    /* ---------------------------------------------------------------------- */

    /*
     * Keep this because ReLeaf may process notifications
     * asynchronously.
     *
     * If the final system is strictly in-app synchronous
     * notifications, this field can later be removed.
     */
    deliveryStatus: {
      type: String,

      enum: [
        "queued",
        "delivered",
        "failed",
      ],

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

    /*
     * Frontend route/action.
     *
     * Presentation metadata only.
     */
    actionUrl: {
      type: String,

      trim: true,

      maxlength: 2048,

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Expiration                                                              */
    /* ---------------------------------------------------------------------- */

    /*
     * Optional business expiration.
     *
     * No TTL index is used because notifications may
     * be retained as historical records.
     */
    expiresAt: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Additional Metadata                                                     */
    /* ---------------------------------------------------------------------- */

    /*
     * Small presentation metadata only.
     *
     * Never store:
     * - passwords
     * - access tokens
     * - refresh tokens
     * - credentials
     * - unnecessary sensitive information
     */
    metadata: {
      type: Schema.Types.Mixed,

      default: undefined,

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Business Timestamp                                                     */
    /* ---------------------------------------------------------------------- */

    /*
     * Time at which the underlying business event occurred.
     *
     * createdAt:
     * notification record creation time.
     *
     * occurredAt:
     * actual business-event time.
     */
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
  }
);

/* -------------------------------------------------------------------------- */
/* Indexes                                                                    */
/* -------------------------------------------------------------------------- */

/*
 * CRITICAL:
 *
 * Prevents duplicate notifications caused by:
 *
 * - request retries
 * - worker retries
 * - duplicate queue messages
 * - application restarts
 * - repeated business-event processing
 */
notificationSchema.index(
  {
    idempotencyKey: 1,
  },
  {
    unique: true,

    name: "uq_notifications_idempotencyKey",
  }
);

/*
 * Primary notification inbox.
 *
 * Query:
 * "Give me this user's notifications,
 * newest first."
 */
notificationSchema.index(
  {
    userId: 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_user_createdAt",
  }
);

/*
 * Primary unread-notification query.
 *
 * Query:
 * "Give me this user's unread notifications."
 */
notificationSchema.index(
  {
    userId: 1,
    read: 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_user_read_createdAt",
  }
);

/*
 * User + notification category.
 *
 * Useful for:
 * - deal notifications
 * - credit notifications
 * - restoration notifications
 */
notificationSchema.index(
  {
    userId: 1,
    type: 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_user_type_createdAt",
  }
);

/*
 * Source history.
 *
 * Example:
 * "Find notifications generated by this Deal."
 */
notificationSchema.index(
  {
    "source.type": 1,
    "source.id": 1,
    createdAt: -1,
  },
  {
    name: "idx_notifications_source_createdAt",
  }
);

/*
 * Delivery worker queue.
 *
 * Used only if asynchronous notification processing
 * is enabled.
 */
notificationSchema.index(
  {
    deliveryStatus: 1,
    createdAt: 1,
  },
  {
    name: "idx_notifications_deliveryStatus_createdAt",
  }
);

/*
 * Expiration maintenance.
 *
 * Sparse because expiration is optional.
 *
 * Application/service layer decides whether to
 * hide, archive, or otherwise process expired records.
 */
notificationSchema.index(
  {
    expiresAt: 1,
  },
  {
    sparse: true,

    name: "idx_notifications_expiresAt",
  }
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;