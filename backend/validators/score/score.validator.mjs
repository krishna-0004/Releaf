// validators/score/score.validator.mjs

import { z } from "zod";

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const objectId = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId");

/* ========================================================================== */
/* Measurement ID                                                              */
/* ========================================================================== */

export const measurementIdParamsSchema = z
  .object({
    measurementId: objectId,
  })
  .strict();

/* ========================================================================== */
/* Score History Query                                                         */
/* ========================================================================== */

export const scoreHistoryQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),
  })
  .strict();
