// backend/routes/compliance/compliance.routes.mjs
import { Router } from "express";

import {
  requireAuth,
  requireRole,
} from "../../middlewares/auth.mjs";

import {
  getEarlyWarning,
} from "../../controllers/compliance/compliance.controller.mjs";

const router = Router();

/* ========================================================================== */
/* Compliance Early Warning                                                   */
/* ========================================================================== */

router.get(
  "/early-warning",
  requireAuth,
  requireRole("industry"),
  getEarlyWarning,
);

export default router;