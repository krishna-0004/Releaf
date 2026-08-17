// validators/audit/audit.validator.mjs

import { z } from "zod";

const AUDIT_ACTIONS = [
  "user_registered",
  "user_resubmitted",
  "user_approved",
  "user_rejected",
  "user_suspended",
  "user_unsuspended",

  "restoration_site_created",
  "restoration_site_updated",
  "restoration_site_unavailable",
  "restoration_site_restored",

  "restoration_claim_submitted",
  "restoration_claim_reviewed",
  "restoration_claim_approved",
  "restoration_claim_rejected",
  "restoration_claim_needs_changes",
  "restoration_claim_cancelled",

  "subsidy_created",
  "subsidy_updated",
  "subsidy_activated",
  "subsidy_deactivated",

  "credit_issued",
  "credit_adjusted",
  "credit_retired",

  "deal_cancelled",
  "deal_failed",
  "deal_completed",

  "listing_created",
  "listing_updated",
  "listing_paused",
  "listing_closed",

  "document_approved",
  "document_rejected",

  "admin_action",
  "system_action",
];

const TARGET_TYPES = [
  "User",
  "RestorationSite",
  "RestorationClaim",
  "SubsidyScheme",
  "CreditLedger",
  "Deal",
  "MarketplaceListing",
  "Measurement",
  "Document",
  "System",
];

export const auditListSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(50),

    action: z.enum(AUDIT_ACTIONS).optional(),

    actorUserId: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid actorUserId")
      .optional(),

    targetType: z.enum(TARGET_TYPES).optional(),

    targetId: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid targetId")
      .optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.targetType && value.targetType !== "System" && !value.targetId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetId"],
        message: "targetId is required when targetType is not System",
      });
    }

    if (value.targetType === "System" && value.targetId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetId"],
        message: "targetId must not be provided for System targets",
      });
    }
  });
