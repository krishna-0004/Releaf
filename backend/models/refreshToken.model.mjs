// models/refreshToken.model.mjs

import mongoose from "mongoose";

const { Schema } = mongoose;

const refreshTokenSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      select: false,
    },

    familyId: {
      type: String,
      required: true,
      immutable: true,
      index: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },

    lastUsedAt: {
      type: Date,
    },

    revokedAt: {
      type: Date,
    },

    replacedByTokenHash: {
      type: String,
      select: false,
    },

    reuseDetectedAt: {
      type: Date,
    },
  },
  {
    timestamps: false,
  },
);

refreshTokenSchema.index(
  {
    userId: 1,
    createdAt: -1,
  },
  {
    name: "idx_refreshTokens_user_createdAt",
  },
);

refreshTokenSchema.index(
  {
    familyId: 1,
    revokedAt: 1,
  },
  {
    name: "idx_refreshTokens_family_revokedAt",
  },
);

refreshTokenSchema.index(
  {
    expiresAt: 1,
  },
  {
    expireAfterSeconds: 0,
    name: "ttl_refreshTokens_expiresAt",
  },
);

const RefreshToken = mongoose.model(
  "RefreshToken",
  refreshTokenSchema,
);

export default RefreshToken;