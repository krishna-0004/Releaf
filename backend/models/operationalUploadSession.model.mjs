// models/operationalUploadSession.model.mjs

import mongoose from "mongoose";

const { Schema } = mongoose;

const operationalUploadSessionSchema = new Schema(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      select: false,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    role: {
      type: String,
      enum: ["industry", "recycler"],
      required: true,
      immutable: true,
    },
    documentType: {
      type: String,
      enum: ["lab_report", "certificate_of_analysis"],
      required: true,
      immutable: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    minimize: true,
  },
);

operationalUploadSessionSchema.index(
  { expiresAt: 1 },
  {
    expireAfterSeconds: 0,
    name: "ttl_operationalUploadSessions_expiresAt",
  },
);

operationalUploadSessionSchema.index(
  {
    tokenHash: 1,
    userId: 1,
    role: 1,
    documentType: 1,
    expiresAt: 1,
  },
  {
    partialFilterExpression: { consumedAt: null },
    name: "idx_operationalUploadSessions_active_claim",
  },
);

const OperationalUploadSession = mongoose.model(
  "OperationalUploadSession",
  operationalUploadSessionSchema,
);

export default OperationalUploadSession;