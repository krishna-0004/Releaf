// models/measurement.model.mjs

import mongoose from "mongoose";

const { Schema } = mongoose;

/* ========================================================================== */
/* Laboratory                                                                  */
/* ========================================================================== */

const laboratorySchema = new Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    nablAccredited: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Readings                                                                    */
/* ========================================================================== */

const readingsSchema = new Schema(
  {
    ammoniacalN: {
      type: Number,
      min: 0,
    },

    tkn: {
      type: Number,
      min: 0,
    },

    ph: {
      type: Number,
      min: 0,
      max: 14,
    },

    effluentVolume: {
      type: Number,
      min: 0,
    },

    effluentVolumeUnit: {
      type: String,
      enum: ["kld", "litres_day", "m3_day"],
    },

    /*
     * Canonical value used by Module 3.
     *
     * Always stored/interpreted as KLD.
     */
    effluentVolumeKld: {
      type: Number,
      min: 0,
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Numeric Range                                                               */
/* ========================================================================== */

const valueRangeSchema = new Schema(
  {
    min: {
      type: Number,
      required: true,
    },

    max: {
      type: Number,
      required: true,
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Market Value                                                                */
/* ========================================================================== */

/*
 * Module 3 requires the value to be based on:
 *
 * Nitrogen Mass × sector-specific ₹/kg-N range
 *
 * The range is represented both before and after subsidy.
 */
const marketValueSchema = new Schema(
  {
    pricePerKgNitrogenBeforeSubsidy: {
      type: valueRangeSchema,
    },

    pricePerKgNitrogenAfterSubsidy: {
      type: valueRangeSchema,
    },

    estimatedGrossValuePerDayBeforeSubsidy: {
      type: valueRangeSchema,
    },

    estimatedGrossValuePerDayAfterSubsidy: {
      type: valueRangeSchema,
    },

    marketReference: {
      basis: {
        type: String,
        trim: true,
        maxlength: 1000,
      },

      estimatedOnly: {
        type: Boolean,
        default: true,
      },

      disclaimer: {
        type: String,
        trim: true,
        maxlength: 1500,
      },

      referenceVersion: {
        type: String,
        trim: true,
        maxlength: 100,
      },
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Score Confidence                                                            */
/* ========================================================================== */

const scoreConfidenceSchema = new Schema(
  {
    nitrogenMass: {
      type: String,
      enum: ["standard_method"],
      default: "standard_method",
    },

    complianceRatio: {
      type: String,
      enum: ["verified_indian_data"],
      default: "verified_indian_data",
    },

    recoverableValue: {
      type: String,
      enum: ["illustrative_modelling"],
      default: "illustrative_modelling",
    },

    viabilityClass: {
      type: String,
      enum: ["illustrative_modelling"],
      default: "illustrative_modelling",
    },

    segregationFlag: {
      type: String,
      enum: ["verified_pattern"],
      default: "verified_pattern",
    },

    productType: {
      type: String,
      enum: ["direct_mapping"],
      default: "direct_mapping",
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Score                                                                       */
/* ========================================================================== */

const scoreSchema = new Schema(
  {
    nitrogenMassKgPerDay: {
      type: Number,
      min: 0,
      required: true,
    },

    complianceRatio: {
      type: Number,
      min: 0,
      required: true,
    },

    marketValue: {
      type: marketValueSchema,
    },

    viabilityClass: {
      type: String,
      enum: ["viable", "marginal", "loss_making", "not_applicable"],
      required: true,
    },

    segregationFlag: {
      type: Boolean,
      default: null,
    },

    productType: {
      type: String,
      enum: ["ammonium_sulphate", "none"],
      required: true,
    },

    confidence: {
      type: scoreConfidenceSchema,
      required: true,
    },

    footnote: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    calculationVersion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    calculatedAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Module 5 Explanation                                                        */
/* ========================================================================== */

const explanationSchema = new Schema(
  {
    text: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    model: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    generatedAt: {
      type: Date,
    },

    scoreFingerprint: {
      type: String,
      trim: true,
      maxlength: 128,
    },
  },
  { _id: false },
);

/* ========================================================================== */
/* Measurement                                                                 */
/* ========================================================================== */

const measurementSchema = new Schema(
  {
    industryUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    sourceDocumentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      immutable: true,
    },

    sampleDate: {
      type: Date,
      required: true,
    },

    sector: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    readings: {
      type: readingsSchema,
      required: true,
    },

    laboratory: {
      type: laboratorySchema,
    },

    /* ====================================================================== */
    /* Module 3                                                               */
    /* ====================================================================== */

    scoreStatus: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },

    scoreFailureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    score: {
      type: scoreSchema,
    },

    /* ====================================================================== */
    /* Module 5                                                               */
    /* ====================================================================== */

    explanation: {
      type: explanationSchema,
    },
  },
  {
    timestamps: true,
    minimize: true,
  },
);

/* ========================================================================== */
/* Indexes                                                                     */
/* ========================================================================== */

measurementSchema.index(
  {
    industryUserId: 1,
    sampleDate: -1,
  },
  {
    name: "idx_measurements_industry_sampleDate",
  },
);

measurementSchema.index(
  {
    sourceDocumentId: 1,
  },
  {
    unique: true,
    name: "uq_measurements_sourceDocument",
  },
);

measurementSchema.index(
  {
    industryUserId: 1,
    sampleDate: 1,
  },
  {
    unique: true,
    name: "uq_measurements_industry_sampleDate",
  },
);

const Measurement = mongoose.model("Measurement", measurementSchema);

export default Measurement;
