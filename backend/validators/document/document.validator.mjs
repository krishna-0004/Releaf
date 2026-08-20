// validators/document/document.validator.mjs

import { z } from "zod";

const PUBLIC_ROLES = [
  "industry",
  "recycler",
  "buyer",
];

const CLOUDINARY_PUBLIC_ID_REGEX =
  /^releaf\/registration\/[a-f0-9]{64}\/[^/]+$/;

export const documentUploadSignatureSchema = z
  .object({
    purpose: z.enum([
      "registration",
      "resubmission",
    ]),

    role: z.enum(PUBLIC_ROLES),
  })
  .strict();

export const documentCreateSchema = z
  .object({
    uploadToken: z
      .string()
      .regex(
        /^[a-f0-9]{64}$/,
        "Invalid upload token",
      ),

    publicId: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .regex(
        CLOUDINARY_PUBLIC_ID_REGEX,
        "Invalid Cloudinary public ID",
      ),

    purpose: z.enum([
      "registration",
      "resubmission",
    ]),
  })
  .strict();

  export const documentExtractionSchema =
  z
    .object({
      documentType: z.enum([
        "cto",
        "gst_certificate",
        "lab_report",
        "certificate_of_analysis",
      ]),
    })
    .strict();