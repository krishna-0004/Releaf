// models/restorationSite.model.mjs

import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

const { Schema } = mongoose;

// * Location
const locationSchema = new Schema(
  {
    addressLine: {
      type: String,
      trim: true,
      maxlength: 300,
    },

    village: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    taluka: {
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

    /*
     * GeoJSON Point.
     *
     * coordinates = [longitude, latitude]
     */
    coordinates: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },

      coordinates: {
        type: [Number],
        required: true,

        validate: {
          validator(value) {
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
            "Site coordinates must contain [longitude, latitude] with valid GeoJSON ranges.",
        },
      },
    },
  },
  { _id: false }
);

// * Goverment score
const governmentSourceSchema = new Schema(
  {
    /*
     * Government department / authority.
     */
    department: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    /*
     * Primary authoritative source.
     */
    authorityName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    /*
     * Government reference number.
     */
    referenceNumber: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 150,
    },

    /*
     * Original government source URL.
     */
    sourceUrl: {
      type: String,
      trim: true,
      maxlength: 2048,
    },

    /*
     * Date published/issued by the government source.
     */
    publishedAt: {
      type: Date,
    },

    /*
     * Last time ReLeaf verified the source.
     */
    lastVerifiedAt: {
      type: Date,
    },
  },
  { _id: false }
);

// * severity
const severitySchema = new Schema(
  {
    /*
     * Overall site severity.
     */
    level: {
      type: String,
      required: true,
      enum: ["low", "moderate", "high", "critical"],
    },

    /*
     * Optional source-provided severity score.
     *
     * Scale is source-dependent and validated
     * by Zod/service layer.
     */
    score: {
      type: Number,
      min: 0,
    },

    /*
     * Government/source description.
     */
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
  },
  { _id: false }
);

// * Restoration 
const restorationSiteSchema = new Schema(
  {
    /* ---------------------------------------------------------------------- */
    /* Public Identifier                                                      */
    /* ---------------------------------------------------------------------- */

    siteId: {
      type: String,

      required: true,

      unique: true,

      immutable: true,

      uppercase: true,

      default: () =>
        `SITE-${randomUUID()
          .replace(/-/g, "")
          .slice(0, 12)
          .toUpperCase()}`,
    },

    /*
     * Original identifier supplied by the government.
     *
     * Optional because not every source necessarily
     * provides a stable site ID.
     */
    governmentSiteId: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 150,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 300,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 3000,
    },

    location: {
      type: locationSchema,
      required: true,
    },

    severity: {
      type: severitySchema,
      required: true,
    },

    governmentSource: {
      type: governmentSourceSchema,
      required: true,
    },

    /*
     * Current availability state.
     *
     * available:
     *   Site can currently be claimed.
     *
     * claimed:
     *   Site has an active restoration claim.
     *
     * unavailable:
     *   Site cannot currently be claimed.
     *
     * restored:
     *   Restoration has been completed.
     *
     * State transitions are handled by the service layer.
     */
    status: {
      type: String,

      required: true,

      enum: [
        "available",
        "claimed",
        "unavailable",
        "restored",
      ],

      default: "available",
    },
    /*
     * Current active RestorationClaim.
     *
     * This is the SINGLE current-claim reference.
     *
     * Claimant information is obtained from the
     * RestorationClaim document.
     *
     * Historical claims belong in restorationClaims.
     */
    activeClaimId: {
      type: Schema.Types.ObjectId,
      ref: "RestorationClaim",
    },

    /*
     * Timestamp at which the current claim started.
     *
     * This is optional denormalized state useful for
     * fast site-level queries/UI.
     *
     * Complete claim history belongs to RestorationClaim.
     */
    claimedAt: {
      type: Date,
    },

    /*
     * Timestamp when restoration was completed.
     */
    restoredAt: {
      type: Date,
    },

    /*
     * Last time this site record was synchronized
     * with the government source.
     */
    sourceLastSyncedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    minimize: true,
  }
);

/*
 * Government source lookup.
 *
 * Useful when importing/updating government records.
 */
restorationSiteSchema.index(
  {
    "governmentSource.authorityName": 1,
    "governmentSource.referenceNumber": 1,
  },
  {
    sparse: true,
    name: "idx_restorationSites_governmentSource_reference",
  }
);

/*
 * Prevent duplicate site records when the government
 * source provides a stable site identifier.
 */
restorationSiteSchema.index(
  {
    "governmentSource.authorityName": 1,
    governmentSiteId: 1,
  },
  {
    unique: true,
    sparse: true,
    name: "uq_restorationSites_governmentSiteId",
  }
);

/*
 * Main Restoration Agent / site-discovery query:
 *
 * "Find restoration sites near this location."
 */
restorationSiteSchema.index(
  {
    "location.coordinates": "2dsphere",
  },
  {
    name: "idx_restorationSites_location_2dsphere",
  }
);

/*
 * Available-site filtering.
 *
 * Supports:
 * - available sites
 * - severity filtering
 * - newest records
 */
restorationSiteSchema.index(
  {
    status: 1,
    "severity.level": 1,
    createdAt: -1,
  },
  {
    name: "idx_restorationSites_status_severity_createdAt",
  }
);

/*
 * Current claim lookup.
 *
 * Useful for finding the site associated with
 * an active RestorationClaim.
 */
restorationSiteSchema.index(
  {
    activeClaimId: 1,
  },
  {
    sparse: true,
    name: "idx_restorationSites_activeClaimId",
  }
);

/*
 * Government-source synchronization.
 *
 * Allows the sync service to efficiently find
 * records based on their last synchronization time.
 */
restorationSiteSchema.index(
  {
    sourceLastSyncedAt: 1,
  },
  {
    name: "idx_restorationSites_sourceLastSyncedAt",
  }
);

const RestorationSite = mongoose.model(
  "RestorationSite",
  restorationSiteSchema
);

export default RestorationSite;