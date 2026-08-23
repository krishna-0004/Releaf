// models/document.model.mjs
import mongoose from "mongoose";

const { Schema } = mongoose;
// AI Extraction
const extractionSchema = new Schema(
  {
    status: {
      type: String,
      enum: ["not_started", "processing", "completed", "failed"],
      default: "not_started",
    },

    // * Type-specific extracted fields. Exact structure is validated by Zod in the AI/service layer.
    fields: {
      type: Schema.Types.Mixed,
      default: undefined,
    },

    // * AI model/version used for extraction.
    model: {
      type: String,
      trim: true,
      maxlength: 150,
    },

    // * Successful extraction timestamp.
    extractedAt: {
      type: Date,
    },

    startedAt: {
      type: Date,
    },

    // * Technical failure reason. Do not store sensitive document content here.
    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },

    // * User/Admin who confirmed the extracted values. AI output is never automatically treated as the authoritative business value.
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

// * Document Verification
const verificationSchema = new Schema(
  {
    // Used only when a document requires human verification. Mainly: - CTO - GST Certificate Other document types can omit this object.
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

//* Restoring Nitrogen Credit Metadata
const restorationEvidenceSchema = new Schema(
  {
    // Required for restoration evidence.
    stage: {
      type: String,
      enum: ["before", "during", "after", "context"],
    },

    // * GPS coordinates extracted from the original image metadata. GeoJSON: [longitude, latitude]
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
            "Evidence location must contain [longitude, latitude] with valid GeoJSON ranges.",
        },
      },
    },

    // Original image capture timestamp.
    capturedAt: {
      type: Date,
    },
  },
  { _id: false },
);

// Cloudinary storage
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

    /*
     * DO NOT store a Cloudinary delivery URL.
     *
     * Authenticated document URLs are generated
     * server-side on demand and expire shortly after
     * generation.
     */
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

// * final document
const documentSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    /*
     * The actual ReLeaf entity this document belongs to.
     *
     * Examples:
     *
     * cto                         -> User
     * gst_certificate             -> User
     * lab_report                  -> Measurement
     * certificate_of_analysis    -> MarketplaceListing
     * restoration_photo           -> RestorationClaim
     * restoration_context_photo   -> RestorationClaim
     *
     * Valid combinations are enforced by Zod
     * and the service layer.
     */
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },
    entityType: {
      type: String,
      required: true,
      enum: ["User", "Measurement", "MarketplaceListing", "RestorationClaim"],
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
    /*
     * Optional because not every document needs
     * Admin verification.
     *
     * CTO/GST can use this.
     * Lab/CoA/restoration evidence can omit it.
     */
    verification: {
      type: verificationSchema,
    },
    /*
     * Populated only for restoration evidence documents.
     */
    restorationEvidence: {
      type: restorationEvidenceSchema,
    },
    /*
     * Non-authoritative provider/file metadata.
     *
     * Keep this small.
     */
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

/*
 * Documents belonging to a particular business entity.
 *
 * Important for:
 * - Measurement -> Lab Report
 * - RestorationClaim -> Evidence
 * - Listing -> CoA
 */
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

/*
 * User + document type lookup.
 *
 * Example:
 * - latest CTO
 * - latest GST certificate
 * - latest Lab Report
 * - latest CoA
 */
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

/*
 * Admin verification queue.
 *
 * Sparse because documents without verification.status
 * should not participate in this index.
 */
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

/*
 * AI extraction worker queue.
 */
documentSchema.index(
  {
    "extraction.status": 1,
    createdAt: -1,
  },
  {
    name: "idx_documents_extraction_status_createdAt",
  },
);

/*
 * Prevent the same Cloudinary asset from being
 * registered more than once.
 */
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

/*
 * Restoration Agent location queries.
 *
 * Only restoration evidence contains this field.
 */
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
