// routes/admin/admin.routes.mjs

import express from "express";
import { z } from "zod";
import { validate } from "../../middlewares/validate.mjs";
import {
  requireAuth,
  requireRole,
} from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import {
  reviewRegistrationController,
} from "../../controllers/admin/admin.controller.mjs";
import {
  adminReviewSchema,
} from "../../validators/admin/adminReview.validator.mjs";

const router = express.Router();

router.patch(
  "/registrations/:userId/review",

  requireAuth,

  requireRole("admin"),

  csrfProtect,

  validate({
    params: z
      .object({
        userId: z
          .string()
          .regex(
            /^[a-f\d]{24}$/i,
            "Invalid userId",
          ),
      })
      .strict(),

    body: adminReviewSchema,
  }),

  reviewRegistrationController,
);

export default router;