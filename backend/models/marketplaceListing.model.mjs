// models/marketplaceListing.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

const deliveryLocationSchema = new Schema(
  {
    addressLine: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    city: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    district: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    pincode: {
      type: String,
      trim: true,
      maxlength: 10,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
        validate: {
          validator(value) {
            if (value == null) return true;
            if (!Array.isArray(value) || value.length !== 2) return false;

            const [longitude, latitude] = value;

            return (
              Number.isFinite(longitude) &&
              Number.isFinite(latitude) &&
              longitude >= -180 &&
              longitude <= 180 &&
              latitude >= -90 &&
              latitude <= 90
            );
          },
          message:
            "Delivery location must contain [longitude, latitude] with valid GeoJSON ranges.",
        },
      },
    },
  },
  { _id: false },
);

const recoverableValueSchema = new Schema(
  {
    min: {
      type: Number,
    },
    max: {
      type: Number,
    },
    confidenceTier: {
      type: String,
      enum: [
        "standard_method",
        "verified_indian_data",
        "illustrative_modelling",
      ],
      default: "illustrative_modelling",
    },
    sourceMeasurementId: {
      type: Schema.Types.ObjectId,
      ref: "Measurement",
    },
  },
  { _id: false },
);

const wasteOfferSchema = new Schema(
  {
    industryUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    measurementId: {
      type: Schema.Types.ObjectId,
      ref: "Measurement",
      required: true,
      immutable: true,
    },
    sector: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    wasteType: {
      type: String,
      required: true,
      enum: ["distillery", "textile", "dairy", "pharma", "sewage_stp", "other"],
    },
    availableQuantityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
    },
    remainingQuantityKgPerDay: {
      type: Number,
      min: 0,
    },
    recoverableValue: {
      type: recoverableValueSchema,
    },
    segregationFlag: {
      type: Boolean,
      default: null,
    },
  },
  { _id: false },
);

const processingOfferSchema = new Schema(
  {
    recyclerUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    acceptedWasteTypes: {
      type: [
        {
          type: String,
          enum: [
            "distillery",
            "textile",
            "dairy",
            "pharma",
            "sewage_stp",
            "other",
          ],
        },
      ],
      required: true,
      default: [],
    },
    processingTechnologies: {
      type: [
        {
          type: String,
          enum: [
            "ammonia_stripping",
            "anaerobic_digestion",
            "composting",
            "other",
          ],
        },
      ],
      default: [],
    },
    remainingCapacityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
    },
    offeredPricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

const productQualitySchema = new Schema(
  {
    ammoniacalNitrogenPercent: {
      type: Number,
      min: 0,
      max: 100,
    },
    moisturePercent: {
      type: Number,
      min: 0,
      max: 100,
    },
    freeAcidityPercent: {
      type: Number,
      min: 0,
      max: 100,
    },
    sulphurPercent: {
      type: Number,
      min: 0,
      max: 100,
    },

    fcoStatus: {
      type: String,
      enum: ["passed", "failed", "not_applicable"],
    },
  },
  { _id: false },
);

const productOfferSchema = new Schema(
  {
    recyclerUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    productType: {
      type: String,
      required: true,
      enum: ["ammonium_sulphate", "cbg", "fom"],
    },

    availableQuantityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    remainingQuantityKgPerDay: {
      type: Number,
      min: 0,
    },

    originalQuantityTonnes: {
      type: Number,
      required: true,
      min: 0,
    },

    availabilityPeriodDays: {
      type: Number,
      required: true,
      min: 1,
      max: 3650,
    },

    offerPricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },

    originalPricePerTonne: {
      type: Number,
      required: true,
      min: 0,
    },

    productionDate: {
      type: Date,
      required: true,
    },

    batchNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },

    certificateOfAnalysisDocumentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      immutable: true,
    },

    quality: {
      type: productQualitySchema,
    },
  },
  { _id: false },
);

const demandSchema = new Schema(
  {
    buyerUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    productType: {
      type: String,
      required: true,
      enum: ["ammonium_sulphate", "cbg", "fom"],
    },

    requirementType: {
      type: String,
      required: true,
      enum: ["one_time", "recurring"],
      immutable: true,
    },

    requiredQuantityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },

    remainingQuantityKgPerDay: {
      type: Number,
      min: 0,
    },

    originalQuantityTonnes: {
      type: Number,
      required: true,
      min: 0,
    },

    requirementPeriodDays: {
      type: Number,
      required: true,
      min: 1,
      max: 3650,
    },

    minimumPurityPercent: {
      type: Number,
      min: 0,
      max: 100,
    },

    targetPriceMinPerKg: {
      type: Number,
      required: true,
      min: 0,
    },

    targetPriceMaxPerKg: {
      type: Number,
      required: true,
      min: 0,
    },

    deliveryLocation: {
      type: deliveryLocationSchema,
      required: true,
    },
  },
  { _id: false },
);

const marketplaceListingSchema = new Schema(
  {
    listingId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      uppercase: true,
      default: () =>
        `LST-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },
    listingType: {
      type: String,
      required: true,
      enum: [
        "industry_waste",
        "recycler_processing",
        "recycler_product",
        "buyer_demand",
      ],
      immutable: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      required: true,
      enum: [
        "draft",
        "active",
        "partially_matched",
        "matched",
        "paused",
        "expired",
        "closed",
      ],
      default: "draft",
    },
    wasteOffer: {
      type: wasteOfferSchema,
    },
    processingOffer: {
      type: processingOfferSchema,
    },
    productOffer: {
      type: productOfferSchema,
    },
    demand: {
      type: demandSchema,
    },
    validFrom: {
      type: Date,
      default: Date.now,
    },
    validUntil: {
      type: Date,
    },
    closedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    minimize: true,
  },
);

marketplaceListingSchema.index(
  {
    ownerId: 1,
    createdAt: -1,
  },
  {
    name: "idx_marketplaceListings_owner_createdAt",
  },
);

marketplaceListingSchema.index(
  {
    "wasteOffer.wasteType": 1,
    "wasteOffer.availableQuantityKgPerDay": 1,
  },
  {
    name: "idx_marketplaceListings_waste_matching",
    partialFilterExpression: {
      listingType: "industry_waste",
      status: "active",
    },
  },
);

marketplaceListingSchema.index(
  {
    "processingOffer.remainingCapacityKgPerDay": -1,
  },
  {
    name: "idx_marketplaceListings_processing_capacity",
    partialFilterExpression: {
      listingType: "recycler_processing",
      status: "active",
    },
  },
);

marketplaceListingSchema.index(
  {
    "productOffer.productType": 1,
    "productOffer.availableQuantityKgPerDay": 1,
    "productOffer.offerPricePerKg": 1,
  },
  {
    name: "idx_marketplaceListings_product_matching",
    partialFilterExpression: {
      listingType: "recycler_product",
      status: "active",
    },
  },
);

marketplaceListingSchema.index(
  {
    "demand.productType": 1,
    "demand.requiredQuantityKgPerDay": 1,
    "demand.targetPriceMinPerKg": 1,
    "demand.targetPriceMaxPerKg": 1,
  },
  {
    name: "idx_marketplaceListings_demand_matching",
    partialFilterExpression: {
      listingType: "buyer_demand",
      status: "active",
    },
  },
);

marketplaceListingSchema.index(
  {
    "productOffer.recyclerUserId": 1,
    "productOffer.batchNumber": 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      listingType: "recycler_product",
    },
    name: "uq_marketplaceListings_recycler_batchNumber",
  },
);

marketplaceListingSchema.index(
  {
    "productOffer.certificateOfAnalysisDocumentId": 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      listingType: "recycler_product",
    },
    name: "uq_marketplaceListings_product_coa",
  },
);

marketplaceListingSchema.index(
  {
    "demand.deliveryLocation.location": "2dsphere",
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_demand_location_2dsphere",
  },
);

marketplaceListingSchema.index(
  {
    status: 1,
    validUntil: 1,
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_status_validUntil",
  },
);

marketplaceListingSchema.index(
  {
    "wasteOffer.wasteType": 1,
    "wasteOffer.remainingQuantityKgPerDay": 1,
  },
  {
    name: "idx_marketplaceListings_waste_remaining",
    partialFilterExpression: {
      listingType: "industry_waste",
      status: {
        $in: ["active", "partially_matched"],
      },
    },
  },
);

marketplaceListingSchema.index(
  {
    "productOffer.productType": 1,
    "productOffer.remainingQuantityKgPerDay": 1,
    "productOffer.offerPricePerKg": 1,
  },
  {
    name: "idx_marketplaceListings_product_remaining",
    partialFilterExpression: {
      listingType: "recycler_product",
      status: {
        $in: ["active", "partially_matched"],
      },
    },
  },
);

marketplaceListingSchema.index(
  {
    "demand.productType": 1,
    "demand.remainingQuantityKgPerDay": 1,
  },
  {
    name: "idx_marketplaceListings_demand_remaining",
    partialFilterExpression: {
      listingType: "buyer_demand",
      status: {
        $in: ["active", "partially_matched"],
      },
    },
  },
);

marketplaceListingSchema.pre("validate", function ensureRemainingQuantity(next) {
  if (
    this.listingType === "industry_waste" &&
    this.wasteOffer &&
    this.wasteOffer.remainingQuantityKgPerDay == null
  ) {
    this.wasteOffer.remainingQuantityKgPerDay =
      this.wasteOffer.availableQuantityKgPerDay;
  }

  if (
    this.listingType === "recycler_product" &&
    this.productOffer &&
    this.productOffer.remainingQuantityKgPerDay == null
  ) {
    this.productOffer.remainingQuantityKgPerDay =
      this.productOffer.availableQuantityKgPerDay;
  }

  if (
    this.listingType === "buyer_demand" &&
    this.demand &&
    this.demand.remainingQuantityKgPerDay == null
  ) {
    this.demand.remainingQuantityKgPerDay =
      this.demand.requiredQuantityKgPerDay;
  }

  next();
});

const MarketplaceListing = mongoose.model(
  "MarketplaceListing",
  marketplaceListingSchema,
);

export default MarketplaceListing;
