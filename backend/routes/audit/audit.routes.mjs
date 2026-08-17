// routes/audit/audit.routes.mjs

import express from "express";
import rateLimit from "express-rate-limit";

import { requireAuth, requireRole } from "../../middlewares/auth.mjs";

import { validate } from "../../middlewares/validate.mjs";

import { auditListSchema } from "../../validators/audit/audit.validator.mjs";

import { listAuditLogsController } from "../../controllers/audit/audit.controller.mjs";

const router = express.Router();

const auditReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many audit-log requests. Please try again later.",
  },
});

router.get(
  "/",
  auditReadLimiter,

  requireAuth,

  requireRole("admin"),

  validate({
    query: auditListSchema,
  }),

  listAuditLogsController,
);

export default router;
