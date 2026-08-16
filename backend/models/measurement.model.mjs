// models/measurement.model.mjs
import mongoose from "mongoose";

const { Schema } = mongoose;

// * lab information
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
  { _id: false }
);

// * raw envormental/ laboretry reading 
const readingsSchema = new Schema(
  {
    //* Ammoniacal Nitrogen concentration. Unit: mg/L Used by the v1 Nitrogen Score Engine. */
    ammoniacalN: {
      type: Number,
      min: 0,
    },
  
    // * Total Kjeldahl Nitrogen. Unit: mg/L Stored for environmental reporting and future Score Engine expansion. v1 scoring remains based on Ammoniacal N.
    tkn: {
      type: Number,
      min: 0,
    },

    // * Effluent pH.
    ph: {
      type: Number,
      min: 0,
      max: 14,
    },

    /*
     * Original effluent volume reported by the
     * Industry/laboratory.
     */
    effluentVolume: {
      type: Number,
      min: 0,
    },

    /*
     * Unit of the original reported volume.
     *
     * The original value is preserved for traceability.
     */
    effluentVolumeUnit: {
      type: String,
      enum: ["kld", "litres_day", "m3_day"],
    },

    /*
     * Normalized volume used by the deterministic
     * Nitrogen Score Engine.
     *
     * Unit: KLD.
     *
     * This is derived/calculated data and should be
     * populated by the service layer.
     */
    effluentVolumeKld: {
      type: Number,
      min: 0,
    },
  },
  { _id: false }
);

// * recoverabale value range
const valueRangeSchema = new Schema(
  {
    /*
     * Lower bound of the estimated value range.
     *
     * Negative values are valid.
     */
    min: {
      type: Number,
    },

    /*
     * Upper bound of the estimated value range.
     *
     * Negative values are valid.
     */
    max: {
      type: Number,
    },
  },
  { _id: false }
);

// * score confidance
const scoreConfidenceSchema = new Schema(
  {
    /*
     * Nitrogen mass:
     * standard mass-loading calculation.
     */
    nitrogenMass: {
      type: String,
      enum: ["standard_method"],
      default: "standard_method",
    },

    /*
     * Compliance ratio:
     * verified Indian regulatory data.
     */
    complianceRatio: {
      type: String,
      enum: ["verified_indian_data"],
      default: "verified_indian_data",
    },

    /*
     * Recoverable value:
     * illustrative modelling.
     */
    recoverableValue: {
      type: String,
      enum: ["illustrative_modelling"],
      default: "illustrative_modelling",
    },

    /*
     * Viability class inherits the confidence
     * of the recoverable value calculation.
     */
    viabilityClass: {
      type: String,
      enum: ["illustrative_modelling"],
      default: "illustrative_modelling",
    },

    /*
     * Textile segregation pattern.
     */
    segregationFlag: {
      type: String,
      enum: ["verified_pattern"],
      default: "verified_pattern",
    },

    /*
     * Product mapping is a direct deterministic mapping.
     */
    productType: {
      type: String,
      enum: ["direct_mapping"],
      default: "direct_mapping",
    },
  },
  { _id: false }
);

// * Nitrigen score
const scoreSchema = new Schema(
  {
    /*
     * Total nitrogen mass.
     *
     * Formula:
     *
     * Ammoniacal N (mg/L) × Effluent Volume (KLD) ÷ 1000
     *
     * Unit: kg/day
     */
    nitrogenMassKgPerDay: {
      type: Number,
      min: 0,
    },

    /*
     * Compliance ratio.
     *
     * Formula:
     *
     * Ammoniacal N / 50
     */
    complianceRatio: {
      type: Number,
      min: 0,
    },

    /*
     * Estimated recoverable economic value.
     */
    recoverableValue: {
      beforeSubsidy: {
        type: valueRangeSchema,
      },

      afterSubsidy: {
        type: valueRangeSchema,
      },
    },

    /*
     * Economic viability classification.
     */
    viabilityClass: {
      type: String,
      enum: ["viable", "marginal", "loss_making"],
    },

    /*
     * Textile-only segregation signal.
     *
     * null = not applicable / not evaluated.
     */
    segregationFlag: {
      type: Boolean,
      default: null,
    },

    /*
     * Product determined by the Score Engine.
     *
     * Sewage/STP:
     * "none"
     */
    productType: {
      type: String,
      enum: ["ammonium_sulphate", "none"],
    },

    /*
     * Confidence for each deterministic output.
     */
    confidence: {
      type: scoreConfidenceSchema,
      required: true,
    },

    /*
     * Version of the deterministic calculation logic.
     *
     * Example:
     * v1.0
     */
    calculationVersion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    /*
     * Timestamp when the Score Engine generated
     * this result.
     */
    calculatedAt: {
      type: Date,
    },
  },
  { _id: false }
);

// * AI explanation
const explanationSchema = new Schema(
  {
    /*
     * Human-readable explanation generated only
     * from deterministic score outputs.
     *
     * AI must not introduce new numbers.
     */
    text: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    /*
     * AI model used to generate the explanation.
     */
    model: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    /*
     * Explanation generation timestamp.
     */
    generatedAt: {
      type: Date,
    },

    /*
     * Fingerprint of the score data used to generate
     * this explanation.
     *
     * If the score changes, the fingerprint changes
     * and the explanation should be regenerated.
     */
    scoreFingerprint: {
      type: String,
      trim: true,
      maxlength: 128,
    },
  },
  { _id: false }
);

// * magerment
const measurementSchema = new Schema(
  {
    /*
     * User._id of the Industry that submitted
     * this measurement.
     *
     * Business validation that the user is actually
     * an Industry belongs to the service layer.
     */
    industryUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    /*
     * Lab Report associated with this measurement.
     *
     * Optional because:
     *
     * 1. Manual measurement can be created first.
     * 2. Document can then be created with:
     *
     *    entityType: "Measurement"
     *    entityId: measurement._id
     *
     * 3. sourceDocumentId can then be linked back.
     *
     * This avoids a creation-order problem between
     * Measurement and Document.
     */
    sourceDocumentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
    },

    /*
     * Date on which the environmental sample
     * was collected.
     *
     * Used by Module 6 trend calculations.
     */
    sampleDate: {
      type: Date,
      required: true,
    },

    /*
     * Industry sector snapshot.
     *
     * Preserves historical meaning if the Industry's
     * current profile changes later.
     */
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

    /*
     * Score calculation is intentionally separated
     * from measurement creation.
     *
     * pending   -> measurement saved, score not calculated
     * completed -> deterministic score successfully generated
     * failed    -> calculation failed and can be retried
     */
    scoreStatus: {
      type: String,
      enum: ["pending", "completed", "failed"],
      default: "pending",
    },

    /*
     * Technical score calculation failure reason.
     *
     * Do not store raw sensitive document content here.
     */
    scoreFailureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    /*
     * Deterministic Score Engine output.
     *
     * Optional during initial measurement creation.
     *
     * Once generated, this represents a historical
     * snapshot of the calculation result.
     */
    score: {
      type: scoreSchema,
    },

    /*
     * Cached presentation-layer explanation.
     *
     * Not authoritative business data.
     */
    explanation: {
      type: explanationSchema,
    },
  },
  {
    timestamps: true,
    minimize: true,
  }
);


/*
 * Primary Module 6 query:
 *
 * "Get this Industry's measurements from newest
 * to oldest."
 *
 * Also supports compliance trend history.
 */
measurementSchema.index(
  {
    industryUserId: 1,
    sampleDate: -1,
  },
  {
    name: "idx_measurements_industry_sampleDate",
  }
);

/*
 * Direct Lab Report -> Measurement lookup.
 *
 * Sparse because manual measurements may not have
 * a source document.
 *
 * Unique because one Lab Report should represent
 * one Measurement record.
 */
measurementSchema.index(
  {
    sourceDocumentId: 1,
  },
  {
    unique: true,
    sparse: true,
    name: "uq_measurements_sourceDocument",
  }
);

const Measurement = mongoose.model("Measurement", measurementSchema);

export default Measurement;