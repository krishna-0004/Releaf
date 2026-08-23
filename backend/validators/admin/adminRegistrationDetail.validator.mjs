// validators/admin/adminRegistrationDetail.validator.mjs

import { z } from "zod";

export const adminRegistrationUserIdParamsSchema = z
  .object({
    userId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid userId"),
  })
  .strict();
