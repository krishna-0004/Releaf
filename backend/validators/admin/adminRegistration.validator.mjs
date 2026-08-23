// validators/admin/adminRegistration.validator.mjs

import { z } from "zod";

const ADMIN_REGISTRATION_STATUSES = [
  "pending",
  "active",
  "rejected",
  "suspended",
];

const REGISTRATION_ROLES = ["industry", "recycler", "buyer"];

export const adminRegistrationListQuerySchema = z
  .object({
    status: z.enum(ADMIN_REGISTRATION_STATUSES).default("pending"),

    role: z.enum(REGISTRATION_ROLES).optional(),

    search: z
      .string()
      .trim()
      .max(100, "Search cannot exceed 100 characters")
      .optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();
