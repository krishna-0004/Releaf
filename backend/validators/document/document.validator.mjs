// validators/document/document.validator.mjs

import { z } from "zod";

export const documentUploadSignatureSchema = z.object({}).strict();

export const documentCreateSchema = z
  .object({
    uploadToken: z
      .string()
      .regex(/^[a-f0-9]{64}$/, "Invalid upload token"),

    publicId: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .regex(
        /^releaf\/registration\/[a-f0-9]{64}\/[^/]+$/,
        "Invalid Cloudinary public ID",
      ),
  })
  .strict();