// validators/registration.validator.mjs

import { z } from "zod";

const PUBLIC_ROLES = [
  "industry",
  "recycler",
  "buyer",
];

const POLLUTION_CATEGORIES = [
  "Red",
  "Orange",
  "Green",
  "White",
];

const RECOVERY_TECHNOLOGIES = [
  "ammonia_stripping",
  "anaerobic_digestion",
  "composting",
  "other",
];

const BUYER_PRODUCTS = [
  "ammonium_sulphate",
  "cbg",
  "fom",
];

const requiredString = (fieldName, maxLength) =>
  z
    .string({
      required_error: `${fieldName} is required`,
      invalid_type_error: `${fieldName} must be a string`,
    })
    .trim()
    .min(1)
    .max(maxLength);

const optionalString = (fieldName, maxLength) =>
  z
    .string({
      invalid_type_error: `${fieldName} must be a string`,
    })
    .trim()
    .max(maxLength)
    .optional();

const phoneSchema = z
  .string({
    required_error: "contact.phone is required",
    invalid_type_error: "contact.phone must be a string",
  })
  .trim()
  .min(7)
  .max(20)
  .regex(
    /^\+?[0-9][0-9\s()-]{5,18}[0-9]$/,
    "contact.phone is invalid",
  );

const emailSchema = z
  .string({
    required_error: "contact.email is required",
    invalid_type_error: "contact.email must be a string",
  })
  .trim()
  .toLowerCase()
  .email()
  .max(254);

const contactSchema = z
  .object({
    personName: requiredString(
      "contact.personName",
      100,
    ),

    phone: phoneSchema,

    email: emailSchema,
  })
  .strict();

const coordinateSchema = z
  .array(z.number().finite())
  .length(2)
  .superRefine(
    ([longitude, latitude], ctx) => {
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
    },
  );

const locationSchema = z
  .object({
    type: z.literal("Point"),
    coordinates: coordinateSchema,
  })
  .strict();

const addressSchema = z
  .object({
    line1: requiredString(
      "address.line1",
      200,
    ),

    line2: optionalString(
      "address.line2",
      200,
    ),

    city: requiredString(
      "address.city",
      100,
    ),

    district: requiredString(
      "address.district",
      100,
    ),

    state: requiredString(
      "address.state",
      100,
    ),

    pincode: z
      .string()
      .trim()
      .regex(
        /^\d{6}$/,
        "address.pincode is invalid",
      ),

    country: z
      .string()
      .trim()
      .max(100)
      .default("India")
      .refine(
        (value) =>
          value.toLowerCase() === "india",
        "Only India is supported",
      ),

    location: locationSchema.optional(),
  })
  .strict();

const companySchema = z
  .object({
    name: requiredString(
      "company.name",
      200,
    ),

    legalName: optionalString(
      "company.legalName",
      200,
    ),
  })
  .strict();

const ctoFields = {
  consentNumber: optionalString(
    "cto.consentNumber",
    100,
  ),

  issuingSpcb: optionalString(
    "cto.issuingSpcb",
    150,
  ),

  issuingState: optionalString(
    "cto.issuingState",
    100,
  ),

  validFrom: z.coerce.date().optional(),

  validUntil: z.coerce.date().optional(),

  authorizedActivityDescription: optionalString(
    "cto.authorizedActivityDescription",
    1000,
  ),

  hazardousWasteAuthorizationPresent:
    z.boolean().optional(),
};

const ctoSchema = z
  .object(ctoFields)
  .strict()
  .superRefine(
    (value, ctx) => {
      if (
        value.validFrom &&
        value.validUntil &&
        value.validUntil < value.validFrom
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["validUntil"],
          message:
            "validUntil must be on or after validFrom",
        });
      }
    },
  );

const industryCtoSchema = z
  .object({
    consentNumber: ctoFields.consentNumber,

    issuingSpcb: ctoFields.issuingSpcb,

    issuingState: ctoFields.issuingState,

    validFrom: ctoFields.validFrom,

    validUntil: ctoFields.validUntil,
  })
  .strict();

const industryProfileSchema = z
  .object({
    sector: requiredString(
      "industryProfile.sector",
      100,
    ),

    pollutionCategory: z.enum(
      POLLUTION_CATEGORIES,
    ),

    cto: industryCtoSchema.optional(),
  })
  .strict();

const processingCapacitySchema = z
  .object({
    value: z
      .number()
      .finite()
      .positive(),

    unit: z.enum([
      "tonnes_day",
      "kld",
    ]),
  })
  .strict();

const recyclerProfileSchema = z
  .object({
    recoveryTechnologies: z
      .array(
        z.enum(
          RECOVERY_TECHNOLOGIES,
        ),
      )
      .min(1)
      .max(10)
      .refine(
        (values) =>
          new Set(values).size === values.length,
        "Duplicate recovery technologies are not allowed",
      ),

    processingCapacity:
      processingCapacitySchema,

    cto: ctoSchema.optional(),
  })
  .strict();

const buyerProfileSchema = z
  .object({
    productsWanted: z
      .array(
        z.enum(
          BUYER_PRODUCTS,
        ),
      )
      .min(1)
      .max(10)
      .refine(
        (values) =>
          new Set(values).size === values.length,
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

        legalBusinessName:
          requiredString(
            "buyerProfile.gst.legalBusinessName",
            200,
          ),
      })
      .strict(),
  })
  .strict();

const registrationDocumentSchema = z
  .object({
    uploadToken: z
      .string()
      .regex(
        /^[a-f0-9]{64}$/,
      ),

    publicId: z
      .string()
      .trim()
      .max(500)
      .regex(
        /^releaf\/registration\/[a-f0-9]{64}\/[^/]+$/,
      ),
  })
  .strict();

const baseRegistrationSchema = {
  role: z.enum(PUBLIC_ROLES),

  company: companySchema,

  contact: contactSchema,

  address: addressSchema,

  document: registrationDocumentSchema,
};

const industryRegistrationSchema = z
  .object({
    ...baseRegistrationSchema,

    role: z.literal("industry"),

    industryProfile:
      industryProfileSchema,
  })
  .strict();

const recyclerRegistrationSchema = z
  .object({
    ...baseRegistrationSchema,

    role: z.literal("recycler"),

    recyclerProfile:
      recyclerProfileSchema,
  })
  .strict();

const buyerRegistrationSchema = z
  .object({
    ...baseRegistrationSchema,

    role: z.literal("buyer"),

    buyerProfile:
      buyerProfileSchema,
  })
  .strict();

const registrationSchema =
  z.discriminatedUnion(
    "role",
    [
      industryRegistrationSchema,
      recyclerRegistrationSchema,
      buyerRegistrationSchema,
    ],
  );

export default registrationSchema;