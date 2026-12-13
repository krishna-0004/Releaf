import { z } from "zod";

/* ========================================================================== */
/* Constants                                                                   */
/* ========================================================================== */

const PRODUCT_TYPES = ["ammonium_sulphate", "cbg", "fom"];

const RECURRENCE_TYPES = ["one_time", "recurring"];

const LISTING_STATUSES = ["active", "inactive", "closed", "expired"];

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

/* ========================================================================== */
/* Common Helpers                                                              */
/* ========================================================================== */

function firstDefined(...values) {
  return values.find(
    (value) => value !== undefined && value !== null && value !== "",
  );
}

function normalizeNumber(value) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").trim();

    if (!normalized) {
      return undefined;
    }

    const number = Number(normalized);

    return Number.isFinite(number) ? number : value;
  }

  return value;
}

function normalizeString(value) {
  if (value === undefined || value === null) {
    return undefined;
  }

  const normalized = String(value).trim();

  return normalized || undefined;
}

function normalizeProductType(value) {
  if (value === undefined || value === null) {
    return undefined;
  }

  const normalized = String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const aliases = {
    ammonium_sulfate: "ammonium_sulphate",
    ammonium_sulphate: "ammonium_sulphate",

    compressed_biogas: "cbg",
    compressedbiogas: "cbg",
    cbg: "cbg",

    fermented_organic_manure: "fom",
    fermentedorganicmanure: "fom",
    fom: "fom",
  };

  return aliases[normalized] ?? normalized;
}

function normalizeRequirementType(value) {
  if (value === undefined || value === null) {
    return undefined;
  }

  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function normalizeDate(value) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      return value;
    }

    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "string") {
    return value.trim().slice(0, 10);
  }

  return value;
}

/* ========================================================================== */
/* Zod Primitives                                                              */
/* ========================================================================== */

const positiveNumber = z
  .number({
    invalid_type_error: "Value must be a number",
  })
  .finite()
  .gt(0, "Value must be greater than 0");

const positiveInteger = z
  .number({
    invalid_type_error: "Value must be a number",
  })
  .int("Value must be an integer")
  .finite()
  .gt(0, "Value must be greater than 0");

const percentage = z
  .number({
    invalid_type_error: "Percentage must be a number",
  })
  .finite()
  .min(0, "Percentage cannot be negative")
  .max(100, "Percentage cannot exceed 100");

const objectId = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId");

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/* ========================================================================== */
/* Industry Measurement Create                                                 */
/* ========================================================================== */

const industryMeasurementReadingsSchema = z
  .object({
    ammoniacalN: z.number().finite().min(0).max(10000),
    tkn: z.number().finite().min(0).max(10000),
    ph: z.number().finite().min(0).max(14),
    effluentVolume: z.number().finite().min(0).max(10000000).optional(),
    effluentVolumeUnit: z.enum(["kld", "litres_day", "m3_day"]).optional(),
    effluentVolumeKld: z.number().finite().min(0).max(10000000).optional(),
  })
  .strict()
  .superRefine((readings, ctx) => {
    if (
      readings.effluentVolume === undefined &&
      readings.effluentVolumeKld === undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["effluentVolume"],
        message: "Effluent volume is required",
      });
    }
  });

const industryMeasurementLabSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    nablAccredited: z.boolean().default(false),
    nablAccreditationNumber: z.string().trim().max(200).optional(),
  })
  .strict();

export const industryMeasurementCreateSchema = z
  .object({
    documentId: objectId,

    measurement: z
      .object({
        sampleDate: z
          .string()
          .trim()
          .regex(ISO_DATE_REGEX, "Sample date must use YYYY-MM-DD format"),
        sector: z.string().trim().min(1).max(100),
        readings: industryMeasurementReadingsSchema,
        laboratory: industryMeasurementLabSchema.optional(),
      })
      .strict(),
  })
  .strict();

/* ========================================================================== */
/* Industry Measurement List Query                                             */
/* ========================================================================== */

export const industryMeasurementListQuerySchema = paginationSchema
  .extend({
    sector: z.string().trim().min(1).max(100).optional(),

    fromDate: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, "fromDate must use YYYY-MM-DD format")
      .optional(),

    toDate: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, "toDate must use YYYY-MM-DD format")
      .optional(),

    sourceDocumentId: objectId.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.fromDate && data.toDate && data.fromDate > data.toDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["toDate"],
        message: "toDate must be greater than or equal to fromDate",
      });
    }
  });

/* ========================================================================== */
/* Measurement ID Params                                                       */
/* ========================================================================== */

export const measurementIdParamsSchema = z
  .object({
    measurementId: objectId,
  })
  .strict();

/* ========================================================================== */
/* ISO Date                                                                    */
/* ========================================================================== */

const productionDateSchema = z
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

    const now = new Date();

    const todayUtc = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    );

    const inputUtc = Date.UTC(year, month - 1, day);

    if (inputUtc > todayUtc) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Production date cannot be in the future",
      });
    }
  });

/* ========================================================================== */
/* Delivery Location                                                           */
/* ========================================================================== */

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

/* ========================================================================== */
/* Recycler Product Normalization                                              */
/* ========================================================================== */

function normalizeRecyclerProductInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return input;
  }

  return {
    productType: normalizeProductType(
      firstDefined(input.productType, input.product_type),
    ),

    batchNumber: normalizeString(
      firstDefined(input.batchNumber, input.batch_number),
    ),

    batchQuantityTonnes: normalizeNumber(
      firstDefined(
        input.batchQuantityTonnes,
        input.batchQuantity,
        input.batch_quantity_tonnes,
        input.batch_quantity,
      ),
    ),

    availabilityPeriodDays: normalizeNumber(
      firstDefined(
        input.availabilityPeriodDays,
        input.availabilityPeriod,
        input.availabilityDays,
        input.availableDays,
        input.availability_period_days,
      ),
    ),

    productionDate: normalizeDate(
      firstDefined(input.productionDate, input.production_date),
    ),

    offerPricePerTonne: normalizeNumber(
      firstDefined(
        input.offerPricePerTonne,
        input.offerPrice,
        input.offer_price_per_tonne,
      ),
    ),

    ammoniacalNitrogenPercent: normalizeNumber(
      firstDefined(
        input.ammoniacalNitrogenPercent,
        input.ammoniacalN,
        input.ammoniacal_n,
        input.ammoniacal_nitrogen_percent,
      ),
    ),

    moisturePercent: normalizeNumber(
      firstDefined(
        input.moisturePercent,
        input.moisture,
        input.moisture_percent,
      ),
    ),

    freeAcidityPercent: normalizeNumber(
      firstDefined(
        input.freeAcidityPercent,
        input.freeAcidity,
        input.free_acidity_percent,
      ),
    ),

    sulphurPercent: normalizeNumber(
      firstDefined(
        input.sulphurPercent,
        input.sulfurPercent,
        input.sulphur,
        input.sulfur,
        input.sulphur_percent,
        input.sulfur_percent,
      ),
    ),

    certificateOfAnalysisDocumentId: normalizeString(
      firstDefined(
        input.certificateOfAnalysisDocumentId,
        input.documentId,
        input.document_id,
        input.certificate_document_id,
        input.certificateOfAnalysisId,
      ),
    ),
  };
}

/* ========================================================================== */
/* Recycler Product Create                                                     */
/* ========================================================================== */

const recyclerProductCreateBaseSchema = z
  .object({
    productType: z.enum(PRODUCT_TYPES),

    batchNumber: z
      .string()
      .trim()
      .min(2, "Batch number must contain at least 2 characters")
      .max(100)
      .transform((value) => value.toUpperCase()),

    batchQuantityTonnes: positiveNumber.max(
      100000,
      "Batch quantity is too large",
    ),

    availabilityPeriodDays: positiveInteger.max(
      3650,
      "Availability period cannot exceed 3650 days",
    ),

    productionDate: productionDateSchema,

    offerPricePerTonne: positiveNumber.max(
      100000000,
      "Offer price is too large",
    ),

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
        if (data[field] === undefined || data[field] === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,

            path: [field],

            message,
          });
        }
      }
    }
  });

export const recyclerProductCreateSchema = z.preprocess(
  normalizeRecyclerProductInput,
  recyclerProductCreateBaseSchema,
);

/* ========================================================================== */
/* Recycler Product List Query                                                 */
/* ========================================================================== */

export const recyclerProductListQuerySchema = paginationSchema
  .extend({
    productType: z.enum(PRODUCT_TYPES).optional(),

    status: z.enum(LISTING_STATUSES).optional(),

    batchNumber: z.string().trim().min(1).max(100).optional(),

    fcoStatus: z.enum(["passed", "failed", "not_applicable"]).optional(),

    minPricePerTonne: z.coerce.number().finite().gt(0).optional(),

    maxPricePerTonne: z.coerce.number().finite().gt(0).optional(),

    fromDate: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, "fromDate must use YYYY-MM-DD format")
      .optional(),

    toDate: z
      .string()
      .trim()
      .regex(ISO_DATE_REGEX, "toDate must use YYYY-MM-DD format")
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.minPricePerTonne !== undefined &&
      data.maxPricePerTonne !== undefined &&
      data.maxPricePerTonne < data.minPricePerTonne
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,

        path: ["maxPricePerTonne"],

        message: "Maximum price must be greater than or equal to minimum price",
      });
    }

    if (data.fromDate && data.toDate && data.fromDate > data.toDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,

        path: ["toDate"],

        message: "toDate must be greater than or equal to fromDate",
      });
    }
  });

/* ========================================================================== */
/* Listing ID Params                                                           */
/* ========================================================================== */

export const listingIdParamsSchema = z
  .object({
    listingId: objectId,
  })
  .strict();

/* ========================================================================== */
/* Buyer Demand Normalization                                                  */
/* ========================================================================== */

function normalizeBuyerDemandInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return input;
  }

  const deliveryLocation = input.deliveryLocation ?? input.delivery_location;

  return {
    productType: normalizeProductType(
      firstDefined(input.productType, input.product_type),
    ),

    requirementType: normalizeRequirementType(
      firstDefined(input.requirementType, input.requirement_type),
    ),

    requiredQuantityTonnes: normalizeNumber(
      firstDefined(
        input.requiredQuantityTonnes,
        input.requiredQuantity,
        input.required_quantity_tonnes,
      ),
    ),

    requirementPeriodDays: normalizeNumber(
      firstDefined(
        input.requirementPeriodDays,
        input.requirementDays,
        input.requirementPeriod,
        input.requirement_period_days,
      ),
    ),

    minimumPurityPercent: normalizeNumber(
      firstDefined(
        input.minimumPurityPercent,
        input.minimumPurity,
        input.minimum_purity_percent,
      ),
    ),

    targetPriceMinPerTonne: normalizeNumber(
      firstDefined(
        input.targetPriceMinPerTonne,
        input.targetPriceMin,
        input.target_price_min_per_tonne,
      ),
    ),

    targetPriceMaxPerTonne: normalizeNumber(
      firstDefined(
        input.targetPriceMaxPerTonne,
        input.targetPriceMax,
        input.target_price_max_per_tonne,
      ),
    ),

    deliveryLocation,
  };
}

/* ========================================================================== */
/* Buyer Demand Create                                                         */
/* ========================================================================== */

const buyerDemandCreateBaseSchema = z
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

export const buyerDemandCreateSchema = z.preprocess(
  normalizeBuyerDemandInput,
  buyerDemandCreateBaseSchema,
);

/* ========================================================================== */
/* Buyer Demand List Query                                                     */
/* ========================================================================== */

export const buyerDemandListQuerySchema = paginationSchema
  .extend({
    productType: z.enum(PRODUCT_TYPES).optional(),

    status: z.enum(LISTING_STATUSES).optional(),

    requirementType: z.enum(RECURRENCE_TYPES).optional(),

    state: z.string().trim().min(2).max(100).optional(),

    city: z.string().trim().min(2).max(100).optional(),

    minPricePerTonne: z.coerce.number().finite().gt(0).optional(),

    maxPricePerTonne: z.coerce.number().finite().gt(0).optional(),

    minQuantityTonnes: z.coerce.number().finite().gt(0).optional(),

    maxQuantityTonnes: z.coerce.number().finite().gt(0).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.minPricePerTonne !== undefined &&
      data.maxPricePerTonne !== undefined &&
      data.maxPricePerTonne < data.minPricePerTonne
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,

        path: ["maxPricePerTonne"],

        message: "Maximum price must be greater than or equal to minimum price",
      });
    }

    if (
      data.minQuantityTonnes !== undefined &&
      data.maxQuantityTonnes !== undefined &&
      data.maxQuantityTonnes < data.minQuantityTonnes
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,

        path: ["maxQuantityTonnes"],

        message:
          "Maximum quantity must be greater than or equal to minimum quantity",
      });
    }
  });
