// models/creditLedger.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;
// *Credit Ledger    

/*
 * CreditLedger is the authoritative, append-only history of the ReLeaf credit system.
 * IMPORTANT:
 * Existing ledger entries must never be modified or deleted.
 * Corrections are represented by creating a new ledger entry:
 * adjustment
 * retirement
 * The usable credit balance is derived from ledger entries.
 */

// * Source Reference 
const sourceReferenceSchema = new Schema(
  {
    /*
     * Business entity responsible for this ledger entry.
     * Deal:
     *   Recovery Credit
     * RestorationClaim:
     *   Restoration Bonus
     * CreditLedger:
     *   Adjustment / Retirement
     * Exact source validity is enforced by
     * Zod/service layer.
     */
    type: {
      type: String,
      required: true,
      enum: [
        "Deal",
        "RestorationClaim",
        "CreditLedger",
      ],
    },

    id: {
      type: Schema.Types.ObjectId,
      required: true,
    },
  },
  {
    _id: false,
  }
);

//* Calculation Snapshot
const calculationSchema = new Schema(
  {
    //* Version of the deterministic calculation engine that produced the credit quantity.
  
    version: {
      type: String,
      trim: true,
      maxlength: 50,
      immutable: true,
    },

    //* When the deterministic calculation was performed.
    calculatedAt: {
      type: Date,
      immutable: true,
    },
  },
  {
    _id: false,
  }
);

//* Credit Ledger 
const creditLedgerSchema = new Schema(
  {
    //* Human-readable credit transaction ID. MongoDB _id remains the internal identifier.
    transactionId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      uppercase: true,
      default: () =>
        `CR-${randomUUID()
          .replace(/-/g, "")
          .slice(0, 12)
          .toUpperCase()}`,
    },
    /*
     * Prevents duplicate credit issuance.
     * Examples:
     * DEAL:<dealId>:RECOVERY_CREDIT
     * CLAIM:<claimId>:RESTORATION_BONUS
     * ADJUSTMENT:<uniqueOperationId>
     * The service layer generates this deterministically
     * for automatically generated entries.
     */
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      immutable: true,
    },

    //* Credit Owner 
    // User whose credit balance is affected.
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    creditType: {
      type: String,
      required: true,
      enum: [
        "recovery_credit",
        "restoration_bonus",
      ],

      immutable: true,
    },
    /*
     * issue:
     *   New credits enter circulation.
     * adjustment:
     *   Existing credit history is corrected.
     * retirement:
     *   Credits are permanently removed from circulation.
     */
    operation: {
      type: String,
      required: true,
      enum: [
        "issue",
        "adjustment",
        "retirement",
      ],
      immutable: true,
    },

    /*
     * Determines the effect on the user's balance.
     * increase -> +quantity
     * decrease -> -quantity
     * Valid operation/direction combinations are enforced by Zod/service layer.
     * Expected combinations:
     * issue:
     *   increase
     * adjustment:
     *   increase OR decrease
     * retirement:
     *   decrease
     */
    direction: {
      type: String,
      required: true,
      enum: [
        "increase",
        "decrease",
      ],
      immutable: true,
    },
    //* Always stored as a positive quantity. direction determines whether this quantity is added to or removed from the user's balance.

    quantity: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },
    //Business event that caused this ledger entry.
    source: {
      type: sourceReferenceSchema,
      required: true,
      immutable: true,
    },

    /*
     * Used for:
     * adjustment
     * retirement
     * Points to the original/affected ledger entry.
     */
    relatedLedgerEntryId: {
      type: Schema.Types.ObjectId,
      ref: "CreditLedger",
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Description                                                             */
    /* ---------------------------------------------------------------------- */

    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Reason                                                                  */
    /* ---------------------------------------------------------------------- */

    /*
     * Business reason for adjustment/retirement.
     *
     * Required by Zod/service layer when applicable.
     */
    reason: {
      type: String,
      trim: true,
      maxlength: 2000,
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Performed By                                                            */
    /* ---------------------------------------------------------------------- */

    /*
     * Admin/user responsible for the operation.
     *
     * Automated operations may use the application's
     * designated system identity according to the auth design.
     */
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Calculation Snapshot                                                    */
    /* ---------------------------------------------------------------------- */

    /*
     * Optional calculation metadata.
     *
     * Automated credit issuance can store the
     * calculation version.
     *
     * Administrative adjustments may omit it.
     */
    calculation: {
      type: calculationSchema,
    },

    /* ---------------------------------------------------------------------- */
    /* Business Timestamp                                                      */
    /* ---------------------------------------------------------------------- */

    /*
     * Timestamp when the credit operation occurred.
     *
     * createdAt remains the database record timestamp.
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
 * Prevents duplicate credit issuance.
 *
 * Example:
 *
 * The same approved RestorationClaim cannot accidentally
 * generate two Restoration Bonus entries.
 *
 * The same completed Deal cannot accidentally generate
 * two Recovery Credit entries.
 */
creditLedgerSchema.index(
  {
    idempotencyKey: 1,
  },
  {
    unique: true,
    name: "uq_creditLedger_idempotencyKey",
  }
);

/*
 * Primary user credit history.
 *
 * "Show this user's credit transactions,
 * newest first."
 */
creditLedgerSchema.index(
  {
    userId: 1,
    occurredAt: -1,
  },
  {
    name: "idx_creditLedger_user_occurredAt",
  }
);

/*
 * User + credit type.
 *
 * Useful for:
 *
 * Recovery Credit history
 * Restoration Bonus history
 */
creditLedgerSchema.index(
  {
    userId: 1,
    creditType: 1,
    occurredAt: -1,
  },
  {
    name: "idx_creditLedger_user_type_occurredAt",
  }
);

/*
 * User + operation.
 *
 * Useful for reporting:
 *
 * issues
 * adjustments
 * retirements
 */
creditLedgerSchema.index(
  {
    userId: 1,
    operation: 1,
    occurredAt: -1,
  },
  {
    name: "idx_creditLedger_user_operation_occurredAt",
  }
);

/*
 * Business source lookup.
 *
 * Examples:
 *
 * Deal -> all credit entries
 *
 * RestorationClaim -> all credit entries
 */
creditLedgerSchema.index(
  {
    "source.type": 1,
    "source.id": 1,
    occurredAt: -1,
  },
  {
    name: "idx_creditLedger_source",
  }
);

/*
 * Find adjustments/retirements associated with
 * an original ledger entry.
 */
creditLedgerSchema.index(
  {
    relatedLedgerEntryId: 1,
    occurredAt: -1,
  },
  {
    sparse: true,
    name: "idx_creditLedger_relatedEntry_occurredAt",
  }
);

/*
 * Admin/system reporting.
 */
creditLedgerSchema.index(
  {
    operation: 1,
    creditType: 1,
    occurredAt: -1,
  },
  {
    name: "idx_creditLedger_operation_type_occurredAt",
  }
);

/*
 * Calculation-version reporting.
 *
 * Useful when auditing credits generated by
 * different versions of the deterministic engine.
 */
creditLedgerSchema.index(
  {
    "calculation.version": 1,
    occurredAt: -1,
  },
  {
    sparse: true,

    name: "idx_creditLedger_calculationVersion_occurredAt",
  }
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const CreditLedger = mongoose.model(
  "CreditLedger",
  creditLedgerSchema
);

export default CreditLedger;