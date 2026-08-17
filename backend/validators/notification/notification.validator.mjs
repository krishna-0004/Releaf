// validators/notification/notification.validator.mjs

import { z } from "zod";

export const notificationListSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(20),

    unreadOnly: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .default("false"),
  })
  .strict();

export const notificationIdParamSchema = z
  .object({
    notificationId: z
      .string()
      .regex(/^[a-f\d]{24}$/i, "Invalid notificationId"),
  })
  .strict();
