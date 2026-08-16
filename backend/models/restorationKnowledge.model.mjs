// models/restorationKnowledge.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

/* -------------------------------------------------------------------------- */
/* Source Reference                                                           */
/* -------------------------------------------------------------------------- */

const sourceReferenceSchema = new Schema(
  {
    sourceType: {
      type: String,

      required: true,

      enum: [
        "government_document",
        "government_webpage",
        "restoration_site",
        "other",
      ],
    },

    url: {
      type: String,

      trim: true,

      maxlength: 2048,
    },

    title: {
      type: String,

      trim: true,

      maxlength: 500,
    },

    authorityName: {
      type: String,

      trim: true,

      maxlength: 300,
    },

    referenceNumber: {
      type: String,

      trim: true,

      uppercase: true,

      maxlength: 300,
    },

    publishedAt: {
      type: Date,
    },

    verifiedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  },
);

/* -------------------------------------------------------------------------- */
/* Document Reference                                                         */
/* -------------------------------------------------------------------------- */

const documentReferenceSchema = new Schema(
  {
    documentId: {
      type: Schema.Types.ObjectId,

      ref: "Document",
    },

    originalFilename: {
      type: String,

      trim: true,

      maxlength: 255,
    },
  },
  {
    _id: false,
  },
);

/* -------------------------------------------------------------------------- */
/* Chunk Metadata                                                             */
/* -------------------------------------------------------------------------- */

const chunkMetadataSchema = new Schema(
  {
    pageNumber: {
      type: Number,

      min: 1,
    },

    section: {
      type: String,

      trim: true,

      maxlength: 500,
    },

    subsection: {
      type: String,

      trim: true,

      maxlength: 500,
    },

    startOffset: {
      type: Number,

      min: 0,
    },

    endOffset: {
      type: Number,

      min: 0,
    },

    /*
     * Version of the chunking algorithm.
     *
     * Important when the same source is re-chunked.
     */
    chunkingVersion: {
      type: String,

      trim: true,

      maxlength: 50,
    },
  },
  {
    _id: false,
  },
);

/* -------------------------------------------------------------------------- */
/* Embedding Metadata                                                         */
/* -------------------------------------------------------------------------- */

const embeddingMetadataSchema = new Schema(
  {
    /*
     * Embedding model identifier.
     *
     * Example:
     * text-embedding-3-small
     */
    model: {
      type: String,

      required: true,

      trim: true,

      maxlength: 150,
    },

    /*
     * Number of dimensions in the embedding vector.
     *
     * The actual vector length must match this value.
     *
     * Enforced in Zod/service layer.
     */
    dimensions: {
      type: Number,

      required: true,

      min: 1,
    },

    /*
     * Version of the embedding pipeline.
     */
    version: {
      type: String,

      trim: true,

      maxlength: 50,
    },

    generatedAt: {
      type: Date,
    },
  },
  {
    _id: false,
  },
);

/* -------------------------------------------------------------------------- */
/* Knowledge Metadata                                                         */
/* -------------------------------------------------------------------------- */

const knowledgeMetadataSchema = new Schema(
  {
    category: {
      type: String,

      enum: [
        "restoration_method",
        "site_assessment",
        "soil_restoration",
        "water_body_restoration",
        "wetland_restoration",
        "afforestation",
        "reforestation",
        "land_remediation",
        "wasteland_restoration",
        "environmental_guideline",
        "government_policy",
        "other",
      ],
    },

    state: {
      type: String,

      trim: true,

      maxlength: 100,
    },

    district: {
      type: String,

      trim: true,

      maxlength: 100,
    },

    workTypes: {
      type: [
        {
          type: String,

          enum: [
            "afforestation",
            "reforestation",
            "soil_restoration",
            "wetland_restoration",
            "water_body_restoration",
            "land_remediation",
            "wasteland_restoration",
            "other",
          ],
        },
      ],

      default: [],
    },

    authorityLevel: {
      type: String,

      enum: ["government", "government_agency", "official_project", "other"],
    },

    language: {
      type: String,

      trim: true,

      maxlength: 20,

      default: "en",
    },

    /*
     * Non-authoritative ingestion metadata.
     *
     * Keep this small.
     */
    additional: {
      type: Schema.Types.Mixed,

      default: undefined,
    },
  },
  {
    _id: false,
  },
);

/* -------------------------------------------------------------------------- */
/* Restoration Knowledge                                                      */
/* -------------------------------------------------------------------------- */

const restorationKnowledgeSchema = new Schema(
  {
    /* ---------------------------------------------------------------------- */
    /* Public Identifier                                                      */
    /* ---------------------------------------------------------------------- */

    knowledgeId: {
      type: String,

      required: true,

      unique: true,

      immutable: true,

      uppercase: true,

      default: () =>
        `KNW-${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`,
    },

    /* ---------------------------------------------------------------------- */
    /* Chunk Identity / Idempotency                                           */
    /* ---------------------------------------------------------------------- */

    /*
     * Deterministic identity for one indexed chunk.
     *
     * Recommended construction by the ingestion service:
     *
     * sourceChecksum +
     * chunkIndex +
     * chunkingVersion +
     * embeddingModel +
     * embeddingVersion
     *
     * This prevents duplicate chunks during retries/re-indexing.
     */
    chunkKey: {
      type: String,

      required: true,

      trim: true,

      maxlength: 300,

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Source                                                                  */
    /* ---------------------------------------------------------------------- */

    source: {
      type: sourceReferenceSchema,

      required: true,

      immutable: true,
    },

    document: {
      type: documentReferenceSchema,
    },

    /*
     * Optional site-specific knowledge.
     */
    restorationSiteId: {
      type: Schema.Types.ObjectId,

      ref: "RestorationSite",

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Extracted Text                                                         */
    /* ---------------------------------------------------------------------- */

    /*
     * Actual text supplied to the embedding/RAG pipeline.
     */
    text: {
      type: String,

      required: true,

      trim: true,

      maxlength: 20000,

      immutable: true,
    },

    title: {
      type: String,

      trim: true,

      maxlength: 500,

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Chunk Information                                                      */
    /* ---------------------------------------------------------------------- */

    chunkIndex: {
      type: Number,

      required: true,

      min: 0,

      immutable: true,
    },

    totalChunks: {
      type: Number,

      min: 1,

      immutable: true,
    },

    chunkMetadata: {
      type: chunkMetadataSchema,

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Embedding                                                               */
    /* ---------------------------------------------------------------------- */

    /*
     * Vector used by MongoDB Atlas Vector Search.
     *
     * IMPORTANT:
     *
     * Do NOT create a normal MongoDB index on this field.
     *
     * The vector index is configured separately in MongoDB Atlas.
     */
    embedding: {
      type: [Number],

      required: true,

      immutable: true,

      validate: {
        validator(value) {
          return (
            Array.isArray(value) &&
            value.length > 0 &&
            value.every((number) => Number.isFinite(number))
          );
        },

        message:
          "Embedding must be a non-empty array containing only finite numbers.",
      },
    },

    embeddingMetadata: {
      type: embeddingMetadataSchema,

      required: true,

      immutable: true,
    },

    /* ---------------------------------------------------------------------- */
    /* Search Metadata                                                        */
    /* ---------------------------------------------------------------------- */

    metadata: {
      type: knowledgeMetadataSchema,

      default: () => ({}),
    },

    /* ---------------------------------------------------------------------- */
    /* Ingestion Lifecycle                                                    */
    /* ---------------------------------------------------------------------- */

    status: {
      type: String,

      required: true,

      enum: ["processing", "active", "archived", "failed"],

      default: "processing",
    },

    failureReason: {
      type: String,

      trim: true,

      maxlength: 1000,
    },

    /* ---------------------------------------------------------------------- */
    /* Source Version / Fingerprint                                           */
    /* ---------------------------------------------------------------------- */

    /*
     * Hash/fingerprint of the original source content.
     *
     * Used to detect whether a government source has changed.
     */
    sourceChecksum: {
      type: String,

      required: true,

      trim: true,

      maxlength: 128,

      immutable: true,
    },

    /*
     * Timestamp when this chunk was ingested.
     */
    ingestedAt: {
      type: Date,

      immutable: true,
    },

    /*
     * Timestamp when this knowledge was last verified.
     */
    lastVerifiedAt: {
      type: Date,
    },

    /* ---------------------------------------------------------------------- */
    /* Administrative Information                                             */
    /* ---------------------------------------------------------------------- */

    approvedBy: {
      type: Schema.Types.ObjectId,

      ref: "User",
    },

    approvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,

    minimize: true,
  },
);

/* -------------------------------------------------------------------------- */
/* Indexes                                                                    */
/* -------------------------------------------------------------------------- */

/*
 * CRITICAL:
 *
 * One chunkKey must exist only once.
 *
 * This protects against duplicate ingestion caused by:
 *
 * - worker retry
 * - API retry
 * - application restart
 * - re-processing the same source
 * - duplicate queue messages
 */
restorationKnowledgeSchema.index(
  {
    chunkKey: 1,
  },
  {
    unique: true,

    name: "uq_restorationKnowledge_chunkKey",
  },
);

/*
 * Source -> ordered chunks.
 *
 * Useful for rebuilding/inspecting the original document.
 */
restorationKnowledgeSchema.index(
  {
    sourceChecksum: 1,
    chunkIndex: 1,
  },
  {
    name: "idx_restorationKnowledge_source_chunk",
  },
);

/*
 * Uploaded Document -> chunks.
 */
restorationKnowledgeSchema.index(
  {
    "document.documentId": 1,
    chunkIndex: 1,
  },
  {
    sparse: true,

    name: "idx_restorationKnowledge_document_chunk",
  },
);

/*
 * Site-specific knowledge.
 */
restorationKnowledgeSchema.index(
  {
    restorationSiteId: 1,
    chunkIndex: 1,
  },
  {
    sparse: true,

    name: "idx_restorationKnowledge_site_chunk",
  },
);

/*
 * Active knowledge filtering.
 */
restorationKnowledgeSchema.index(
  {
    status: 1,
    "metadata.category": 1,
  },
  {
    name: "idx_restorationKnowledge_status_category",
  },
);

/*
 * Geographic filtering.
 */
restorationKnowledgeSchema.index(
  {
    status: 1,
    "metadata.state": 1,
    "metadata.district": 1,
  },
  {
    name: "idx_restorationKnowledge_status_region",
  },
);

/*
 * Restoration work-type filtering.
 */
restorationKnowledgeSchema.index(
  {
    status: 1,
    "metadata.workTypes": 1,
  },
  {
    name: "idx_restorationKnowledge_status_workType",
  },
);

/*
 * Ingestion worker queue.
 */
restorationKnowledgeSchema.index(
  {
    status: 1,
    createdAt: 1,
  },
  {
    name: "idx_restorationKnowledge_status_createdAt",
  },
);

/*
 * Verification queue.
 */
restorationKnowledgeSchema.index(
  {
    status: 1,
    lastVerifiedAt: 1,
  },
  {
    name: "idx_restorationKnowledge_verification",
  },
);

/*
 * Source-level duplicate/change detection.
 */
restorationKnowledgeSchema.index(
  {
    sourceChecksum: 1,
  },
  {
    name: "idx_restorationKnowledge_sourceChecksum",
  },
);

/* -------------------------------------------------------------------------- */
/* Model                                                                      */
/* -------------------------------------------------------------------------- */

const RestorationKnowledge = mongoose.model(
  "RestorationKnowledge",
  restorationKnowledgeSchema,
);

export default RestorationKnowledge;
