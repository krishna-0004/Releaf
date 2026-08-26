// validators/intake/intake.validator.mjs

import { z } from "zod";

const PRODUCT_TYPES = ["ammonium_sulphate", "cbg", "fom"];

const RECURRENCE_TYPES = ["one_time", "recurring"];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const positiveNumber = z.number().finite().gt(0);
const positiveInteger = z.number().int().finite().gt(0);
const percentage = z.number().finite().min(0).max(100);
const objectId = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId");

const isoDate = z
  .string()
  .trim()
  .regex(ISO_DATE_REGEX, "Date must use YYYY-MM-DD format")
  .superRefine((value, ctx) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const isValid =
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day;

    if (!isValid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid calendar date",
      });
      return;
    }

    if (date.getTime() > Date.now()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Production date cannot be in the future",
      });
    }
  });

const deliveryLocationSchema = z
  .object({
    line1: z.string().trim().min(2).max(200),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
    district: z.string().trim().max(100).optional(),
    state: z.string().trim().min(2).max(100),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Pincode must contain 6 digits"),
    country: z.string().trim().min(2).max(100).default("India"),
    location: z
      .object({
        longitude: z.number().finite().min(-180).max(180),
        latitude: z.number().finite().min(-90).max(90),
      })
      .strict()
      .optional(),
  })
  .strict();

export const recyclerProductCreateSchema = z
  .object({
    productType: z.enum(PRODUCT_TYPES),
    batchNumber: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .transform((value) => value.toUpperCase()),
    batchQuantityTonnes: positiveNumber.max(100000),
    availabilityPeriodDays: positiveInteger.max(3650),
    productionDate: isoDate,
    offerPricePerTonne: positiveNumber.max(100000000),
    ammoniacalNitrogenPercent: percentage.optional(),
    moisturePercent: percentage.optional(),
    freeAcidityPercent: percentage.optional(),
    sulphurPercent: percentage.optional(),
    certificateOfAnalysisDocumentId: objectId,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.productType === "ammonium_sulphate") {
      const requiredFields = [
        [
          "ammoniacalNitrogenPercent",
          "Ammoniacal nitrogen percentage is required for Ammonium Sulphate",
        ],
        [
          "moisturePercent",
          "Moisture percentage is required for Ammonium Sulphate",
        ],
        [
          "sulphurPercent",
          "Sulphur percentage is required for Ammonium Sulphate",
        ],
      ];

      for (const [field, message] of requiredFields) {
        if (data[field] == null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [field],
            message,
          });
        }
      }
    }
  });

export const recyclerProductListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const buyerDemandCreateSchema = z
  .object({
    productType: z.enum(PRODUCT_TYPES),
    requirementType: z.enum(RECURRENCE_TYPES),
    requiredQuantityTonnes: positiveNumber.max(100000),
    requirementPeriodDays: positiveInteger.max(3650),
    minimumPurityPercent: percentage.optional(),
    targetPriceMinPerTonne: positiveNumber.max(100000000),
    targetPriceMaxPerTonne: positiveNumber.max(100000000),
    deliveryLocation: deliveryLocationSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.targetPriceMaxPerTonne < data.targetPriceMinPerTonne) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetPriceMaxPerTonne"],
        message:
          "Maximum target price must be greater than or equal to minimum target price",
      });
    }
  });

export const buyerDemandListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
