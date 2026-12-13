// validators/marketplace/marketplace.validator.mjs

import { z } from "zod";

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const objectId = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, "Invalid MongoDB ObjectId");

const WASTE_TYPES = [
  "distillery",
  "textile",
  "dairy",
  "pharma",
  "sewage_stp",
  "other",
];

const PRODUCT_TYPES = ["ammonium_sulphate", "cbg", "fom"];

const PROCESSING_TECHNOLOGIES = [
  "ammonia_stripping",
  "anaerobic_digestion",
  "composting",
  "other",
];

const DEAL_TYPES = ["industry_recycler", "recycler_buyer"];

const DEAL_STAGES = ["processing", "dispatched", "delivered"];

const DEAL_STATUSES = [
  "pending",
  "active",
  "completed",
  "cancelled",
  "failed",
];

const LISTING_TYPES = [
  "industry_waste",
  "recycler_processing",
  "recycler_product",
  "buyer_demand",
];

/* ========================================================================== */
/* Params                                                                     */
/* ========================================================================== */

export const listingIdParamSchema = {
  params: z
    .object({
      listingId: objectId,
    })
    .strict(),
};

export const dealIdParamSchema = {
  params: z
    .object({
      dealId: objectId,
    })
    .strict(),
};

/* ========================================================================== */
/* Queries                                                                    */
/* ========================================================================== */

export const listingQuerySchema = {
  query: z
    .object({
      page: z.coerce.number().int().min(1).max(100000).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      productType: z.enum(PRODUCT_TYPES).optional(),
      wasteType: z.enum(WASTE_TYPES).optional(),
      listingType: z.enum(LISTING_TYPES).optional(),
      status: z.enum(DEAL_STATUSES).optional(),
      dealType: z.enum(DEAL_TYPES).optional(),
    })
    .strict(),
};

/* ========================================================================== */
/* Listings                                                                   */
/* ========================================================================== */

export const createIndustryWasteListingSchema = {
  body: z
    .object({
      measurementId: objectId,
    })
    .strict(),
};

export const createRecyclerProcessingListingSchema = {
  body: z
    .object({
      acceptedWasteTypes: z
        .array(z.enum(WASTE_TYPES))
        .min(1, "At least one accepted waste type is required")
        .max(10),
      processingTechnologies: z
        .array(z.enum(PROCESSING_TECHNOLOGIES))
        .min(1, "At least one processing technology is required")
        .max(10),
      remainingCapacityKgPerDay: z.number().finite().positive().max(10000000),
      offeredPricePerKg: z.number().finite().min(0).max(1000000),
    })
    .strict(),
};

export const createRecyclerProductListingSchema = {
  body: z
    .object({
      productType: z.enum(PRODUCT_TYPES),
      originalQuantityTonnes: z.number().finite().positive().max(100000),
      availabilityPeriodDays: z.number().int().positive().max(3650),
      offerPricePerKg: z.number().finite().min(0).max(1000000),
      originalPricePerTonne: z.number().finite().min(0).max(100000000),
      productionDate: z.string().trim().min(1).max(40),
      batchNumber: z.string().trim().min(2).max(100),
      certificateOfAnalysisDocumentId: objectId,
      quality: z
        .object({
          ammoniacalNitrogenPercent: z.number().finite().min(0).max(100).optional(),
          moisturePercent: z.number().finite().min(0).max(100).optional(),
          freeAcidityPercent: z.number().finite().min(0).max(100).optional(),
          sulphurPercent: z.number().finite().min(0).max(100).optional(),
          fcoStatus: z.enum(["passed", "failed", "not_applicable"]).optional(),
        })
        .strict()
        .optional(),
    })
    .strict(),
};

export const createBuyerDemandListingSchema = {
  body: z
    .object({
      productType: z.enum(PRODUCT_TYPES),
      requirementType: z.enum(["one_time", "recurring"]),
      originalQuantityTonnes: z.number().finite().positive().max(100000),
      requirementPeriodDays: z.number().int().positive().max(3650),
      minimumPurityPercent: z.number().finite().min(0).max(100).optional(),
      targetPriceMinPerKg: z.number().finite().min(0).max(1000000),
      targetPriceMaxPerKg: z.number().finite().min(0).max(1000000),
      deliveryLocation: z
        .object({
          addressLine: z.string().trim().min(2).max(300).optional(),
          city: z.string().trim().min(2).max(100),
          district: z.string().trim().max(100).optional(),
          state: z.string().trim().min(2).max(100),
          pincode: z.string().trim().regex(/^\d{6}$/, "Invalid pincode"),
        })
        .strict(),
    })
    .strict()
    .superRefine((data, ctx) => {
      if (data.targetPriceMaxPerKg < data.targetPriceMinPerKg) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["targetPriceMaxPerKg"],
          message: "Maximum target price must be >= minimum target price",
        });
      }
    }),
};

/* ========================================================================== */
/* Deals                                                                      */
/* ========================================================================== */

export const matchListingSchema = {
  body: z
    .object({
      dealType: z.enum(DEAL_TYPES),
      sourceListingId: objectId,
      targetListingId: objectId,
      quantityKg: z.number().finite().positive().max(10000000),
      pricePerKg: z.number().finite().min(0).max(1000000),
    })
    .strict(),
};

export const updateDealStageSchema = {
  params: dealIdParamSchema.params,
  body: z
    .object({
      stage: z.enum(DEAL_STAGES),
    })
    .strict(),
};

export const completeDealSchema = {
  params: dealIdParamSchema.params,
  body: z
    .object({
      completedQuantityKg: z.number().finite().positive().max(10000000),
      completionNotes: z.string().trim().max(2000).optional(),
    })
    .strict(),
};

export const cancelDealSchema = {
  params: dealIdParamSchema.params,
  body: z
    .object({
      reason: z.string().trim().min(1).max(1000).default("Cancelled by user"),
    })
    .strict(),
};
