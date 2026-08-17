// validators/admin/adminReview.validator.mjs

import { z } from "zod";

export const adminReviewSchema = z
  .object({
    decision: z.enum(["approve", "reject"]),

    rejectionReason: z
      .string()
      .trim()
      .min(10, "Rejection reason must be at least 10 characters")
      .max(1000, "Rejection reason cannot exceed 1000 characters")
      .optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      value.decision === "reject" &&
      !value.rejectionReason
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message: "Rejection reason is required",
      });
    }

    if (
      value.decision === "approve" &&
      value.rejectionReason
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message:
          "Rejection reason must not be provided when approving",
      });
    }
  });