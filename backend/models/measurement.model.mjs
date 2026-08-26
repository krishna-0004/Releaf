// models/measurement.model.mjs

import mongoose from "mongoose";

const { Schema } = mongoose;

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
    effluentVolumeKld: {
      type: Number,
      min: 0,
    },
  },
  { _id: false },
);

const valueRangeSchema = new Schema(
  {
    min: {
      type: Number,
    },
    max: {
      type: Number,
    },
  },
  { _id: false },
);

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

const scoreSchema = new Schema(
  {
    nitrogenMassKgPerDay: {
      type: Number,
      min: 0,
    },
    complianceRatio: {
      type: Number,
      min: 0,
    },
    recoverableValue: {
      beforeSubsidy: {
        type: valueRangeSchema,
      },
      afterSubsidy: {
        type: valueRangeSchema,
      },
    },
    viabilityClass: {
      type: String,
      enum: ["viable", "marginal", "loss_making"],
    },
    segregationFlag: {
      type: Boolean,
      default: null,
    },
    productType: {
      type: String,
      enum: ["ammonium_sulphate", "none"],
    },
    confidence: {
      type: scoreConfidenceSchema,
      required: true,
    },
    calculationVersion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    calculatedAt: {
      type: Date,
    },
  },
  { _id: false },
);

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
      required: true,
      ref: "Document",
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
    explanation: {
      type: explanationSchema,
    },
  },
  {
    timestamps: true,
    minimize: true,
  },
);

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

documentSchema.index(
  {
    "storage.provider": 1,
    "storage.publicId": 1,
    "storage.resourceType": 1,
  },
  {
    unique: true,
    name: "uq_documents_storage_asset",
  },
);

documentSchema.index(
  {
    ownerId: 1,
    entityType: 1,
    entityId: 1,
  },
  {
    name: "idx_documents_owner_entity",
  },
);

documentSchema.index(
  {
    ownerId: 1,
    type: 1,
    "extraction.status": 1,
  },
  {
    name: "idx_documents_owner_type_extraction",
  },
);

const Measurement = mongoose.model("Measurement", measurementSchema);

export default Measurement;