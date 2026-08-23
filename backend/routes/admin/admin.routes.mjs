// routes/admin/admin.routes.mjs

import express from "express";
import { z } from "zod";
import { validate } from "../../middlewares/validate.mjs";
import { requireAuth, requireRole } from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import {
  listAdminRegistrationsController,
  getAdminRegistrationDetailController,
  reviewRegistrationController,
} from "../../controllers/admin/admin.controller.mjs";
import { adminReviewSchema } from "../../validators/admin/adminReview.validator.mjs";
import { adminRegistrationListQuerySchema } from "../../validators/admin/adminRegistration.validator.mjs";
import { adminRegistrationUserIdParamsSchema } from "../../validators/admin/adminRegistrationDetail.validator.mjs";

const router = express.Router();

router.get(
  "/registrations",
  requireAuth,
  requireRole("admin"),
  validate({
    query: adminRegistrationListQuerySchema,
  }),
  listAdminRegistrationsController,
);

router.patch(
  "/registrations/:userId/review",
  requireAuth,
  requireRole("admin"),
  csrfProtect,
  validate({
    params: z
      .object({
        userId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid userId"),
      })
      .strict(),
    body: adminReviewSchema,
  }),
  reviewRegistrationController,
);

router.get(
  "/registrations/:userId",
  requireAuth,
  requireRole("admin"),
  validate({
    params: adminRegistrationUserIdParamsSchema,
  }),
  getAdminRegistrationDetailController,
);

export default router;
