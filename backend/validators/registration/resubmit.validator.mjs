// validators/registration/resubmit.validator.mjs

import { z } from "zod";

const optionalString = (fieldName, maxLength) =>
  z
    .string({
      invalid_type_error: `${fieldName} must be a string`,
    })
    .trim()
    .max(maxLength)
    .optional();

const requiredString = (fieldName, maxLength) =>
  z
    .string({
      required_error: `${fieldName} is required`,
      invalid_type_error: `${fieldName} must be a string`,
    })
    .trim()
    .min(1)
    .max(maxLength);

const phoneSchema = z
  .string({
    required_error: "contact.phone is required",
    invalid_type_error: "contact.phone must be a string",
  })
  .trim()
  .min(7)
  .max(20)
  .regex(/^\+?[0-9][0-9\s()-]{5,18}[0-9]$/, "contact.phone is invalid");

const contactSchema = z
  .object({
    personName: requiredString("contact.personName", 100),

    phone: phoneSchema,

    email: z
      .string({
        required_error: "contact.email is required",
        invalid_type_error: "contact.email must be a string",
      })
      .trim()
      .toLowerCase()
      .email()
      .max(254),
  })
  .strict();

const coordinateSchema = z
  .array(z.number().finite())
  .length(2)
  .superRefine(([longitude, latitude], ctx) => {
    if (longitude < -180 || longitude > 180) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [0],
        message: "Invalid longitude",
      });
    }

    if (latitude < -90 || latitude > 90) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [1],
        message: "Invalid latitude",
      });
    }
  });

const addressSchema = z
  .object({
    line1: requiredString("address.line1", 200),

    line2: optionalString("address.line2", 200),

    city: requiredString("address.city", 100),

    district: requiredString("address.district", 100),

    state: requiredString("address.state", 100),

    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "address.pincode is invalid"),

    country: z
      .string()
      .trim()
      .max(100)
      .default("India")
      .refine(
        (value) => value.toLowerCase() === "india",
        "Only India is supported",
      ),

    location: z
      .object({
        type: z.literal("Point"),
        coordinates: coordinateSchema,
      })
      .strict()
      .optional(),
  })
  .strict();

const companySchema = z
  .object({
    name: requiredString("company.name", 200),

    legalName: optionalString("company.legalName", 200),
  })
  .strict();

const ctoSchema = z
  .object({
    consentNumber: optionalString("cto.consentNumber", 100),

    issuingSpcb: optionalString("cto.issuingSpcb", 150),

    issuingState: optionalString("cto.issuingState", 100),

    validFrom: z.coerce.date().optional(),

    validUntil: z.coerce.date().optional(),

    authorizedActivityDescription: optionalString(
      "cto.authorizedActivityDescription",
      1000,
    ),

    hazardousWasteAuthorizationPresent: z.boolean().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      value.validFrom &&
      value.validUntil &&
      value.validUntil < value.validFrom
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["validUntil"],
        message: "validUntil must be on or after validFrom",
      });
    }
  });

const industryProfileSchema = z
  .object({
    sector: requiredString("industryProfile.sector", 100),

    pollutionCategory: z.enum(["Red", "Orange", "Green", "White"]),

    cto: ctoSchema.optional(),
  })
  .strict();

const recyclerProfileSchema = z
  .object({
    recoveryTechnologies: z
      .array(
        z.enum([
          "ammonia_stripping",
          "anaerobic_digestion",
          "composting",
          "other",
        ]),
      )
      .min(1)
      .max(10)
      .refine(
        (values) => new Set(values).size === values.length,
        "Duplicate recovery technologies are not allowed",
      ),

    processingCapacity: z
      .object({
        value: z.number().finite().positive(),

        unit: z.enum(["tonnes_day", "kld"]),
      })
      .strict(),

    cto: ctoSchema.optional(),
  })
  .strict();

const buyerProfileSchema = z
  .object({
    productsWanted: z
      .array(z.enum(["ammonium_sulphate", "cbg", "fom"]))
      .min(1)
      .max(10)
      .refine(
        (values) => new Set(values).size === values.length,
        "Duplicate products are not allowed",
      ),

    gst: z
      .object({
        gstin: z
          .string()
          .trim()
          .toUpperCase()
          .regex(
            /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
            "Invalid GSTIN",
          ),

        legalBusinessName: requiredString(
          "buyerProfile.gst.legalBusinessName",
          200,
        ),
      })
      .strict(),
  })
  .strict();

const registrationDocumentSchema = z
  .object({
    uploadToken: z.string().regex(/^[a-f0-9]{64}$/, "Invalid upload token"),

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

const baseSchema = {
  role: z.enum(["industry", "recycler", "buyer"]),

  company: companySchema,

  contact: contactSchema,

  address: addressSchema,

  document: registrationDocumentSchema,
};

const industrySchema = z
  .object({
    ...baseSchema,

    role: z.literal("industry"),

    industryProfile: industryProfileSchema,
  })
  .strict();

const recyclerSchema = z
  .object({
    ...baseSchema,

    role: z.literal("recycler"),

    recyclerProfile: recyclerProfileSchema,
  })
  .strict();

const buyerSchema = z
  .object({
    ...baseSchema,

    role: z.literal("buyer"),

    buyerProfile: buyerProfileSchema,
  })
  .strict();

export const resubmitSchema = z.discriminatedUnion("role", [
  industrySchema,
  recyclerSchema,
  buyerSchema,
]);
