// models/marketplaceListing.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

// * delevary location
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

            if (!Array.isArray(value) || value.length !== 2) {
              return false;
            }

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
  { _id: false }
);

// * recovery value range
const recoverableValueSchema = new Schema(
  {
    /*
     * Negative values are valid for loss-making recovery scenarios.
     */
    min: {
      type: Number,
    },

    max: {
      type: Number,
    },

    /*
     * Confidence/source classification for the value estimate.
     */
    confidenceTier: {
      type: String,
      enum: [
        "standard_method",
        "verified_indian_data",
        "illustrative_modelling",
      ],
      default: "illustrative_modelling",
    },

    /*
     * Measurement from which this value was derived.
     */
    sourceMeasurementId: {
      type: Schema.Types.ObjectId,
      ref: "Measurement",
    },
  },
  { _id: false }
);

// * industry weast leasting
const wasteOfferSchema = new Schema(
  {
    industryUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    /*
     * Environmental measurement supporting this waste listing.
     *
     * A single measurement can support multiple listings
     * over its lifecycle.
     */
    measurementId: {
      type: Schema.Types.ObjectId,
      ref: "Measurement",
      required: true,
      immutable: true,
    },

    /*
     * Historical sector snapshot.
     */
    sector: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    wasteType: {
      type: String,
      required: true,
      enum: [
        "distillery",
        "textile",
        "dairy",
        "pharma",
        "sewage_stp",
        "other",
      ],
    },

    /*
     * Canonical marketplace quantity.
     *
     * Unit: kg/day.
     */
    availableQuantityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
    },

    recoverableValue: {
      type: recoverableValueSchema,
    },

    /*
     * Textile-specific segregation result.
     *
     * null = not applicable.
     */
    segregationFlag: {
      type: Boolean,
      default: null,
    },
  },
  { _id: false }
);

// * recyclers weast producing 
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

    /*
     * Capacity currently available through THIS listing.
     *
     * Unit: kg/day.
     *
     * This is different from the Recycler profile's
     * registered total processing capacity.
     */
    remainingCapacityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
    },

    offeredPricePerKg: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

// * recoverd product listing
const productQualitySchema = new Schema(
  {
    ammoniacalNPercent: {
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

    testingLabName: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    nablAccredited: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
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

    /*
     * Canonical marketplace quantity.
     *
     * Unit: kg/day.
     */
    availableQuantityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
    },

    offerPricePerKg: {
      type: Number,
      required: true,
      min: 0,
    },

    productionDate: {
      type: Date,
    },

    /*
     * Batch identifier assigned by the Recycler.
     */
    batchNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },

    /*
     * Certificate of Analysis associated with this product.
     */
    certificateOfAnalysisDocumentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
    },

    quality: {
      type: productQualitySchema,
    },
  },
  { _id: false }
);

// * buyers deamand listing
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

    /*
     * Canonical matching quantity.
     *
     * Unit: kg/day.
     */
    requiredQuantityKgPerDay: {
      type: Number,
      required: true,
      min: 0,
    },

    /*
     * Optional Buyer-facing convenience input.
     *
     * Matching always uses requiredQuantityKgPerDay.
     */
    requestedQuantityTonnesPerMonth: {
      type: Number,
      min: 0,
    },

    minimumPurityPercent: {
      type: Number,
      min: 0,
      max: 100,
    },

    targetPriceMinPerKg: {
      type: Number,
      min: 0,
    },

    targetPriceMaxPerKg: {
      type: Number,
      min: 0,
    },

    deliveryLocation: {
      type: deliveryLocationSchema,
    },
  },
  { _id: false }
);

// * markert place listing
const marketplaceListingSchema = new Schema(
  {
    /*
     * Human-friendly public listing identifier.
     */
    listingId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      uppercase: true,

      default: () =>
        `LST-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },

    /*
     * Determines which embedded offer object is valid.
     *
     * The exact listingType -> offer relationship is
     * enforced by Zod/service-layer business rules.
     */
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

    /*
     * User who owns the listing.
     */
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    /*
     * Marketplace lifecycle.
     *
     * partial_match:
     * Some quantity has been matched but
     * some quantity remains available.
     */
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

    /*
     * Listing becomes eligible for matching from this time.
     */
    validFrom: {
      type: Date,
      default: Date.now,
    },

    /*
     * Optional expiration date.
     */
    validUntil: {
      type: Date,
    },

    /*
     * Timestamp when the listing was permanently closed.
     */
    closedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    minimize: true,
  }
);


/*
 * Owner dashboard/history.
 */
marketplaceListingSchema.index(
  {
    ownerId: 1,
    createdAt: -1,
  },
  {
    name: "idx_marketplaceListings_owner_createdAt",
  }
);

/*
 * Stage 1:
 *
 * Industry waste -> Recycler processing.
 *
 * The partial index keeps the index focused on
 * active Industry waste listings.
 */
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
  }
);

/*
 * Recycler processing capacity matching.
 */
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
  }
);

/*
 * Stage 2:
 *
 * Recycler recovered product -> Buyer demand.
 *
 * Product type, quantity and price are the
 * primary matching dimensions.
 */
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
  }
);

/*
 * Buyer demand matching.
 */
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
  }
);

/*
 * Batch lookup scoped to Recycler.
 *
 * The same batch number can legitimately exist
 * under different Recycler accounts.
 */
marketplaceListingSchema.index(
  {
    "productOffer.recyclerUserId": 1,
    "productOffer.batchNumber": 1,
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_recycler_batchNumber",
  }
);

/*
 * Industry waste -> source Measurement lookup.
 *
 * NOT unique.
 *
 * A single Measurement can support multiple
 * marketplace listings over time.
 */
marketplaceListingSchema.index(
  {
    "wasteOffer.measurementId": 1,
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_waste_measurement",
  }
);

/*
 * CoA lookup.
 */
marketplaceListingSchema.index(
  {
    "productOffer.certificateOfAnalysisDocumentId": 1,
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_product_coa",
  }
);

/*
 * Buyer delivery-location matching.
 */
marketplaceListingSchema.index(
  {
    "demand.deliveryLocation.location": "2dsphere",
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_demand_location_2dsphere",
  }
);

/*
 * Expiration / active-listing maintenance.
 *
 * Used by a scheduled service to identify
 * listings whose validity window has ended.
 */
marketplaceListingSchema.index(
  {
    status: 1,
    validUntil: 1,
  },
  {
    sparse: true,
    name: "idx_marketplaceListings_status_validUntil",
  }
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const MarketplaceListing = mongoose.model(
  "MarketplaceListing",
  marketplaceListingSchema
);

export default MarketplaceListing;