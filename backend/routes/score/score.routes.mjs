// routes/score/score.routes.mjs

import express from "express";

import {
  requireAuth,
  requireRole,
} from "../../middlewares/auth.mjs";

import { validate } from "../../middlewares/validate.mjs";

import {
  measurementIdParamsSchema,
  scoreHistoryQuerySchema,
} from "../../validators/score/score.validator.mjs";

import {
  getScore,
  getLatestScore,
  getHistory,
} from "../../controllers/score/score.controller.mjs";

const router = express.Router();

/* ========================================================================== */
/* Latest Score                                                                */
/* ========================================================================== */

router.get(
  "/latest",
  requireAuth,
  requireRole("industry"),
  getLatestScore,
);

/* ========================================================================== */
/* Score History                                                               */
/* ========================================================================== */

router.get(
  "/history",
  requireAuth,
  requireRole("industry"),
  validate({
    query: scoreHistoryQuerySchema,
  }),
  getHistory,
);

/* ========================================================================== */
/* Specific Measurement Score                                                  */
/* ========================================================================== */

router.get(
  "/measurements/:measurementId",
  requireAuth,
  requireRole("industry"),
  validate({
    params: measurementIdParamsSchema,
  }),
  getScore,
);

export default router;