// models/registrationUploadSession.model.mjs

import mongoose from "mongoose";

const { Schema } = mongoose;

const registrationUploadSessionSchema = new Schema(
  {
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      select: false,
    },

    provider: {
      type: String,
      enum: ["google"],
      required: true,
      immutable: true,
    },

    providerId: {
      type: String,
      required: true,
      immutable: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      immutable: true,
      maxlength: 254,
    },

    role: {
      type: String,
      enum: ["industry", "recycler", "buyer"],
      required: true,
      immutable: true,
    },

    purpose: {
      type: String,
      enum: ["registration", "resubmission"],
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

registrationUploadSessionSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
    name: "ttl_registrationUploadSessions_expiresAt",
  },
);

registrationUploadSessionSchema.index(
  {
    providerId: 1,
    email: 1,
    role: 1,
    consumedAt: 1,
  },
  {
    name: "idx_registrationUploadSessions_identity",
  },
);

const RegistrationUploadSession = mongoose.model(
  "RegistrationUploadSession",
  registrationUploadSessionSchema,
);

export default RegistrationUploadSession;
