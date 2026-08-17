// routes/notification/notification.routes.mjs

import express from "express";
import rateLimit from "express-rate-limit";

import { requireAuth } from "../../middlewares/auth.mjs";

import { csrfProtect } from "../../middlewares/csrf.mjs";

import { validate } from "../../middlewares/validate.mjs";

import {
  notificationListSchema,
  notificationIdParamSchema,
} from "../../validators/notification/notification.validator.mjs";

import {
  listNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../controllers/notification/notification.controller.mjs";

const router = express.Router();

const notificationReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many notification requests. Please try again later.",
  },
});

router.get(
  "/",
  notificationReadLimiter,

  requireAuth,

  validate({
    query: notificationListSchema,
  }),

  listNotifications,
);

router.patch(
  "/read-all",
  notificationReadLimiter,

  requireAuth,

  csrfProtect,

  markAllNotificationsAsRead,
);

router.patch(
  "/:notificationId/read",
  notificationReadLimiter,

  requireAuth,

  csrfProtect,

  validate({
    params: notificationIdParamSchema,
  }),

  markNotificationAsRead,
);

export default router;
