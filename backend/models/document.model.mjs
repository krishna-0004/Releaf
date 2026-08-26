// models/document.model.mjs

import mongoose from "mongoose";

const { Schema } = mongoose;

const extractionSchema = new Schema(
  {
    status: {
      type: String,
      enum: ["not_started", "processing", "completed", "failed"],
      default: "not_started",
    },
    fields: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    model: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    extractedAt: {
      type: Date,
    },
    startedAt: {
      type: Date,
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    confirmedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    confirmedAt: {
      type: Date,
    },
    backendRequestId: {
      type: String,
      trim: true,
      maxlength: 128,
    },
    aiRequestId: {
      type: String,
      trim: true,
      maxlength: 128,
    },
    pageCount: {
      type: Number,
      min: 1,
      max: 100,
    },
  },
  { _id: false },
);

const verificationSchema = new Schema(
  {
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { _id: false },
);

const restorationEvidenceSchema = new Schema(
  {
    stage: {
      type: String,
      enum: ["before", "during", "after", "context"],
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
            "Evidence location must contain [longitude, latitude] with valid GeoJSON ranges.",
        },
      },
    },
    capturedAt: {
      type: Date,
    },
  },
  { _id: false },
);

const storageSchema = new Schema(
  {
    provider: {
      type: String,
      enum: ["cloudinary"],
      required: true,
      default: "cloudinary",
    },
    publicId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    resourceType: {
      type: String,
      enum: ["image", "raw", "video"],
      required: true,
    },
    deliveryType: {
      type: String,
      enum: ["upload", "private", "authenticated"],
      default: "upload",
    },
    mimeType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    sizeBytes: {
      type: Number,
      min: 0,
    },
    originalFilename: {
      type: String,
      trim: true,
      maxlength: 255,
    },
    checksum: {
      type: String,
      trim: true,
      maxlength: 128,
    },
  },
  { _id: false },
);

const documentSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      refPath: "entityType",
      default: null,
    },
    entityType: {
      type: String,
      required: true,
      enum: [
        "User",
        "Measurement",
        "MarketplaceListing",
        "RestorationClaim",
      ],
      immutable: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "cto",
        "gst_certificate",
        "lab_report",
        "certificate_of_analysis",
        "restoration_photo",
        "restoration_context_photo",
        "other",
      ],
      immutable: true,
    },
    storage: {
      type: storageSchema,
      required: true,
    },
    extraction: {
      type: extractionSchema,
      default: () => ({}),
    },
    verification: {
      type: verificationSchema,
    },
    restorationEvidence: {
      type: restorationEvidenceSchema,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
  },
  {
    timestamps: true,
    minimize: true,
  },
);

documentSchema.index(
  {
    ownerId: 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_owner_createdAt",
  },
);

documentSchema.index(
  {
    entityType: 1,
    entityId: 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_entity_createdAt",
  },
);

documentSchema.index(
  {
    ownerId: 1,
    type: 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_owner_type_createdAt",
  },
);

documentSchema.index(
  {
    type: 1,
    "verification.status": 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_type_verification_createdAt",
    sparse: true,
  },
);

documentSchema.index(
  {
    "extraction.status": 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_extraction_status_createdAt",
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
    "restorationEvidence.location": "2dsphere",
  },
  {
    sparse: true,
    name: "idx_documents_restoration_location_2dsphere",
  },
);

documentSchema.index(
  {
    "extraction.status": 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_extraction_status_createdAt",
  },
);

const Document = mongoose.model("Document", documentSchema);

export default Document;