// services/score/score.service.mjs

import mongoose from "mongoose";

import User from "../../models/users.model.mjs";
import Measurement from "../../models/measurement.model.mjs";

/* ========================================================================== */
/* Calculation Constants                                                       */
/* ========================================================================== */

const CALCULATION_VERSION = "nitrogen_score_v3_sector_value_range";

const AMMONIACAL_N_LIMIT_MG_L = 50;

const TEXTILE_SEGREGATION_MIN_MG_L = 40;

const TEXTILE_SEGREGATION_MAX_MG_L = 50;

/* ========================================================================== */
/* Sector Economic Ranges                                                      */
/* ========================================================================== */

/*
 * Module 3 final specification.
 *
 * Values are ₹ per kg of Nitrogen.
 *
 * These are illustrative modelling ranges, not guaranteed
 * selling prices or guaranteed revenue.
 */
const SECTOR_VALUE_RANGES = {
  distillery: {
    beforeSubsidy: {
      min: 0,
      max: 30,
    },

    afterSubsidy: {
      min: 15,
      max: 55,
    },
  },

  pharma: {
    beforeSubsidy: {
      min: 0,
      max: 15,
    },

    afterSubsidy: {
      min: 1,
      max: 18,
    },
  },

  textile: {
    beforeSubsidy: {
      min: -25,
      max: 0,
    },

    afterSubsidy: {
      min: -22,
      max: 1,
    },
  },

  dairy: {
    beforeSubsidy: {
      min: -115,
      max: -65,
    },

    afterSubsidy: {
      min: -100,
      max: -40,
    },
  },
};

/* ========================================================================== */
/* Economic Reference                                                          */
/* ========================================================================== */

const ECONOMIC_REFERENCE = {
  basis:
    "Illustrative profit-per-kg-N modelling from Module 3 / Part 4 research. Values are sector-specific ranges and are not guaranteed vendor quotes, buyer prices, recovered-product prices or guaranteed revenue.",

  estimatedOnly: true,

  disclaimer:
    "Illustrative modelling only. Actual economics depend on recovery technology, plant scale, operating cost, product quality, buyer acceptance, logistics, subsidy eligibility and current market conditions. Subsidy eligibility for recovered/recycled products remains subject to applicable regulatory requirements.",

  referenceVersion: "module3_sector_value_ranges_v1",
};

/* ========================================================================== */
/* Footnotes                                                                   */
/* ========================================================================== */

const DISTILLERY_DAIRY_FOOTNOTE =
  "This sector may also have biogas recovery potential through anaerobic digestion, but biogas quantity and value are not included because the current Module 2 inputs do not contain the BOD/COD data required for a reliable calculation.";

const MARKET_VALUE_NOT_APPLICABLE_FOOTNOTE =
  "No recoverable product value is estimated for Sewage/STP from the current nitrogen-only score.";

const UNSUPPORTED_SECTOR_FOOTNOTE =
  "The current Nitrogen Score Engine supports Distillery, Pharma, Textile, Dairy and Sewage/STP only.";

/* ========================================================================== */
/* Confidence                                                                  */
/* ========================================================================== */

const CONFIDENCE = {
  nitrogenMass: "standard_method",

  complianceRatio: "verified_indian_data",

  recoverableValue: "illustrative_modelling",

  viabilityClass: "illustrative_modelling",

  segregationFlag: "verified_pattern",

  productType: "direct_mapping",
};

/* ========================================================================== */
/* Errors                                                                      */
/* ========================================================================== */

function createError(message, status = 400, code) {
  return Object.assign(new Error(message), {
    status,
    ...(code ? { code } : {}),
  });
}

function unauthorized(message = "Authentication required") {
  return createError(message, 401, "UNAUTHORIZED");
}

function forbidden(message = "Access denied") {
  return createError(message, 403, "FORBIDDEN");
}

function notFound(message = "Resource not found") {
  return createError(message, 404, "NOT_FOUND");
}

/* ========================================================================== */
/* Helpers                                                                     */
/* ========================================================================== */

function getAuthUserId(auth) {
  return auth?.userId || auth?.sub || auth?._id || null;
}

function round(value, decimals = 6) {
  if (!Number.isFinite(value)) {
    return value;
  }

  const factor = 10 ** decimals;

  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function normalizeSector(value) {
  if (!value) {
    return null;
  }

  const normalized = String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s/-]+/g, "_");

  const aliases = {
    distillery: "distillery",

    pharma: "pharma",

    pharmaceutical: "pharma",

    pharmaceuticals: "pharma",

    textile: "textile",

    textiles: "textile",

    dairy: "dairy",

    sewage: "sewage_stp",

    stp: "sewage_stp",

    sewage_stp: "sewage_stp",

    sewage_treatment: "sewage_stp",

    sewage_treatment_plant: "sewage_stp",
  };

  return aliases[normalized] || normalized;
}

function multiplyRange(quantity, range) {
  const first = quantity * range.min;
  const second = quantity * range.max;

  return {
    min: round(Math.min(first, second), 2),
    max: round(Math.max(first, second), 2),
  };
}

function getSectorFootnote(sector) {
  if (sector === "distillery" || sector === "dairy") {
    return DISTILLERY_DAIRY_FOOTNOTE;
  }

  return undefined;
}

function supportsNitrogenRecovery(sector) {
  return Object.prototype.hasOwnProperty.call(SECTOR_VALUE_RANGES, sector);
}

/* ========================================================================== */
/* Viability                                                                   */
/* ========================================================================== */

/*
 * Module 3 rule:
 *
 * Positive both ends  -> viable
 * Straddles zero      -> marginal
 * Negative both ends  -> loss-making
 *
 * The after-subsidy range is used because the specification explicitly
 * evaluates the economic viability after considering the subsidy scenario.
 */
function calculateViabilityClass(afterSubsidyRange) {
  if (afterSubsidyRange.min > 0 && afterSubsidyRange.max > 0) {
    return "viable";
  }

  if (afterSubsidyRange.min < 0 && afterSubsidyRange.max < 0) {
    return "loss_making";
  }

  return "marginal";
}

/* ========================================================================== */
/* Market Value                                                                */
/* ========================================================================== */

function calculateMarketValue({ nitrogenMassKgPerDay, sector }) {
  const sectorRange = SECTOR_VALUE_RANGES[sector];

  if (!sectorRange) {
    return null;
  }

  const beforeSubsidyValue = multiplyRange(
    nitrogenMassKgPerDay,
    sectorRange.beforeSubsidy,
  );

  const afterSubsidyValue = multiplyRange(
    nitrogenMassKgPerDay,
    sectorRange.afterSubsidy,
  );

  return {
    pricePerKgNitrogenBeforeSubsidy: {
      min: sectorRange.beforeSubsidy.min,
      max: sectorRange.beforeSubsidy.max,
    },

    pricePerKgNitrogenAfterSubsidy: {
      min: sectorRange.afterSubsidy.min,
      max: sectorRange.afterSubsidy.max,
    },

    estimatedGrossValuePerDayBeforeSubsidy: beforeSubsidyValue,

    estimatedGrossValuePerDayAfterSubsidy: afterSubsidyValue,

    marketReference: {
      basis: ECONOMIC_REFERENCE.basis,

      estimatedOnly: ECONOMIC_REFERENCE.estimatedOnly,

      disclaimer: ECONOMIC_REFERENCE.disclaimer,

      referenceVersion: ECONOMIC_REFERENCE.referenceVersion,
    },
  };
}

/* ========================================================================== */
/* Nitrogen Score Calculation                                                  */
/* ========================================================================== */

export function calculateNitrogenScore({
  ammoniacalN,
  effluentVolumeKld,
  sector,
}) {
  const normalizedSector = normalizeSector(sector);

  /* ------------------------------------------------------------------------ */
  /* Input validation                                                          */
  /* ------------------------------------------------------------------------ */

  if (!Number.isFinite(ammoniacalN) || ammoniacalN < 0) {
    throw createError(
      "Invalid ammoniacal nitrogen value",
      422,
      "INVALID_AMMONIACAL_N",
    );
  }

  if (!Number.isFinite(effluentVolumeKld) || effluentVolumeKld < 0) {
    throw createError(
      "Invalid effluent volume",
      422,
      "INVALID_EFFLUENT_VOLUME",
    );
  }

  if (!normalizedSector) {
    throw createError(
      "Sector is required for nitrogen scoring",
      422,
      "SECTOR_REQUIRED",
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Supported sector validation                                               */
  /* ------------------------------------------------------------------------ */

  const supportedSector =
    normalizedSector === "sewage_stp" ||
    supportsNitrogenRecovery(normalizedSector);

  if (!supportedSector) {
    throw createError(
      `Sector "${sector}" is not supported by the Nitrogen Score Engine`,
      422,
      "UNSUPPORTED_SECTOR",
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Output 1 — Nitrogen Mass                                                  */
  /* ------------------------------------------------------------------------ */

  /*
   * mg/L × KLD ÷ 1000 = kg/day
   */
  const nitrogenMassKgPerDay = round(
    (ammoniacalN * effluentVolumeKld) / 1000,
    6,
  );

  /* ------------------------------------------------------------------------ */
  /* Output 2 — Compliance Ratio                                               */
  /* ------------------------------------------------------------------------ */

  const complianceRatio = round(ammoniacalN / AMMONIACAL_N_LIMIT_MG_L, 6);

  /* ------------------------------------------------------------------------ */
  /* Output 5 — Textile Segregation Flag                                       */
  /* ------------------------------------------------------------------------ */

  const segregationFlag =
    normalizedSector === "textile"
      ? ammoniacalN >= TEXTILE_SEGREGATION_MIN_MG_L &&
        ammoniacalN <= TEXTILE_SEGREGATION_MAX_MG_L
      : null;

  /* ------------------------------------------------------------------------ */
  /* Output 6 — Product Type                                                   */
  /* ------------------------------------------------------------------------ */

  const productType =
    normalizedSector === "sewage_stp" ? "none" : "ammonium_sulphate";

  /* ------------------------------------------------------------------------ */
  /* Sewage/STP                                                                */
  /* ------------------------------------------------------------------------ */

  if (normalizedSector === "sewage_stp") {
    return {
      nitrogenMassKgPerDay,

      complianceRatio,

      marketValue: null,

      viabilityClass: "not_applicable",

      segregationFlag: null,

      productType: "none",

      confidence: {
        ...CONFIDENCE,
      },

      footnote: MARKET_VALUE_NOT_APPLICABLE_FOOTNOTE,

      calculationVersion: CALCULATION_VERSION,

      calculatedAt: new Date(),
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Outputs 3 + 4 — Economic Value + Viability                                */
  /* ------------------------------------------------------------------------ */

  const marketValue = calculateMarketValue({
    nitrogenMassKgPerDay,
    sector: normalizedSector,
  });

  if (!marketValue) {
    throw createError(UNSUPPORTED_SECTOR_FOOTNOTE, 422, "UNSUPPORTED_SECTOR");
  }

  const viabilityClass = calculateViabilityClass(
    marketValue.pricePerKgNitrogenAfterSubsidy,
  );

  return {
    nitrogenMassKgPerDay,

    complianceRatio,

    marketValue,

    viabilityClass,

    segregationFlag,

    productType,

    confidence: {
      ...CONFIDENCE,
    },

    footnote: getSectorFootnote(normalizedSector),

    calculationVersion: CALCULATION_VERSION,

    calculatedAt: new Date(),
  };
}

/* ========================================================================== */
/* Measurement Score Inputs                                                    */
/* ========================================================================== */

/*
 * Converts all supported Module 2 volume units into KLD.
 *
 * 1 KLD      = 1,000 litres/day
 * 1 m³/day   = 1 KLD
 */
function normalizeEffluentVolumeToKld(readings) {
  if (!readings || typeof readings !== "object") {
    return NaN;
  }

  /*
   * Prefer the canonical KLD field when it exists.
   */
  if (
    readings.effluentVolumeKld !== undefined &&
    readings.effluentVolumeKld !== null
  ) {
    const kld = Number(readings.effluentVolumeKld);

    return Number.isFinite(kld) ? kld : NaN;
  }

  const volume = Number(readings.effluentVolume);

  if (!Number.isFinite(volume) || volume < 0) {
    return NaN;
  }

  const unit = readings.effluentVolumeUnit;

  switch (unit) {
    case "kld":
      return volume;

    case "litres_day":
      return volume / 1000;

    case "m3_day":
      return volume;

    default:
      /*
       * Do not silently assume an unspecified raw unit is KLD.
       *
       * Older records may already have effluentVolume represented
       * as KLD. Supporting that legacy shape is necessary, but new
       * records should always provide effluentVolumeUnit or
       * effluentVolumeKld.
       */
      return volume;
  }
}

function getMeasurementScoreInputs(measurement) {
  const ammoniacalN = Number(measurement?.readings?.ammoniacalN);

  const effluentVolumeKld = normalizeEffluentVolumeToKld(measurement?.readings);

  return {
    ammoniacalN,

    effluentVolumeKld,

    sector: measurement?.sector,
  };
}

/* ========================================================================== */
/* Automatic Score Calculation                                                 */
/* ========================================================================== */

export async function calculateAndPersistMeasurementScore({ measurement }) {
  if (!measurement?._id) {
    throw createError("Measurement is required", 400, "MEASUREMENT_REQUIRED");
  }

  const inputs = getMeasurementScoreInputs(measurement);

  const score = calculateNitrogenScore(inputs);

  measurement.scoreStatus = "completed";

  measurement.scoreFailureReason = undefined;

  measurement.score = {
    nitrogenMassKgPerDay: score.nitrogenMassKgPerDay,

    complianceRatio: score.complianceRatio,

    marketValue: score.marketValue,

    viabilityClass: score.viabilityClass,

    segregationFlag: score.segregationFlag,

    productType: score.productType,

    confidence: score.confidence,

    footnote: score.footnote,

    calculationVersion: score.calculationVersion,

    calculatedAt: score.calculatedAt,
  };

  await measurement.save();

  return measurement;
}

/* ========================================================================== */
/* Score Failure                                                               */
/* ========================================================================== */

export async function markMeasurementScoreFailed({ measurement, error }) {
  if (!measurement?._id) {
    return;
  }

  measurement.scoreStatus = "failed";

  measurement.scoreFailureReason = (
    error?.message || "Score calculation failed"
  ).slice(0, 1000);

  measurement.score = undefined;

  await measurement.save();
}

/* ========================================================================== */
/* API Authorization                                                           */
/* ========================================================================== */

async function requireActiveIndustryUser(auth) {
  const userId = getAuthUserId(auth);

  if (!userId) {
    throw unauthorized();
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw unauthorized("Invalid authentication identity");
  }

  const user = await User.findById(userId)
    .select(["_id", "role", "status", "profileCompleted"].join(" "))
    .lean();

  if (!user) {
    throw unauthorized("Authenticated user no longer exists");
  }

  if (user.role !== "industry") {
    throw forbidden("You are not authorized for this action");
  }

  if (user.status !== "active") {
    throw forbidden("Your account is not active");
  }

  if (!user.profileCompleted) {
    throw forbidden("Complete your profile before accessing operational data");
  }

  return user;
}

/* ========================================================================== */
/* Score Response Formatter                                                    */
/* ========================================================================== */

function formatMeasurementScore(measurement) {
  return {
    measurementId: measurement._id,

    sourceDocumentId: measurement.sourceDocumentId,

    sampleDate: measurement.sampleDate,

    sector: measurement.sector,

    ammoniacalN: measurement.readings?.ammoniacalN,

    effluentVolumeKld: normalizeEffluentVolumeToKld(measurement.readings),

    scoreStatus: measurement.scoreStatus,

    scoreFailureReason: measurement.scoreFailureReason,

    score: measurement.score || null,
  };
}

/* ========================================================================== */
/* Latest Score                                                                */
/* ========================================================================== */

export async function getLatestMeasurementScore({ auth }) {
  const user = await requireActiveIndustryUser(auth);

  const measurement = await Measurement.findOne({
    industryUserId: user._id,

    scoreStatus: "completed",
  })
    .select(
      [
        "_id",
        "sourceDocumentId",
        "sampleDate",
        "sector",
        "readings.ammoniacalN",
        "readings.effluentVolume",
        "readings.effluentVolumeUnit",
        "readings.effluentVolumeKld",
        "scoreStatus",
        "scoreFailureReason",
        "score",
      ].join(" "),
    )
    .sort({
      sampleDate: -1,
      _id: -1,
    })
    .lean();

  if (!measurement) {
    return null;
  }

  return formatMeasurementScore(measurement);
}

/* ========================================================================== */
/* Score History                                                               */
/* ========================================================================== */

export async function getScoreHistory({ auth, query }) {
  const user = await requireActiveIndustryUser(auth);

  const page = query?.page ?? 1;

  const limit = query?.limit ?? 10;

  const skip = (page - 1) * limit;

  const filter = {
    industryUserId: user._id,

    scoreStatus: "completed",
  };

  const [measurements, total] = await Promise.all([
    Measurement.find(filter)
      .select(
        [
          "_id",
          "sampleDate",
          "sector",
          "readings.ammoniacalN",
          "readings.effluentVolume",
          "readings.effluentVolumeUnit",
          "readings.effluentVolumeKld",
          "score.nitrogenMassKgPerDay",
          "score.complianceRatio",
          "score.marketValue",
          "score.viabilityClass",
          "score.productType",
          "score.segregationFlag",
          "score.calculatedAt",
        ].join(" "),
      )
      .sort({
        sampleDate: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    Measurement.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items: measurements.map((measurement) => ({
      measurementId: measurement._id,

      sampleDate: measurement.sampleDate,

      sector: measurement.sector,

      ammoniacalN: measurement.readings?.ammoniacalN ?? null,

      effluentVolumeKld: normalizeEffluentVolumeToKld(measurement.readings),

      nitrogenMassKgPerDay: measurement.score?.nitrogenMassKgPerDay ?? null,

      complianceRatio: measurement.score?.complianceRatio ?? null,

      recoverableValue: measurement.score?.marketValue ?? null,

      viabilityClass: measurement.score?.viabilityClass ?? "not_applicable",

      productType: measurement.score?.productType ?? "none",

      segregationFlag: measurement.score?.segregationFlag ?? null,

      calculatedAt: measurement.score?.calculatedAt ?? null,
    })),

    pagination: {
      page,

      limit,

      total,

      totalPages,

      hasNextPage: page < totalPages,

      hasPreviousPage: page > 1,
    },
  };
}

/* ========================================================================== */
/* Get Specific Measurement Score                                              */
/* ========================================================================== */

export async function getMeasurementScore({ auth, measurementId }) {
  const user = await requireActiveIndustryUser(auth);

  if (!mongoose.isValidObjectId(measurementId)) {
    throw createError("Invalid measurement ID", 400, "INVALID_MEASUREMENT_ID");
  }

  const measurement = await Measurement.findOne({
    _id: measurementId,

    industryUserId: user._id,
  })
    .select(
      [
        "_id",
        "sourceDocumentId",
        "sampleDate",
        "sector",
        "readings.ammoniacalN",
        "readings.effluentVolume",
        "readings.effluentVolumeUnit",
        "readings.effluentVolumeKld",
        "scoreStatus",
        "scoreFailureReason",
        "score",
      ].join(" "),
    )
    .lean();

  if (!measurement) {
    throw notFound("Measurement was not found");
  }

  return formatMeasurementScore(measurement);
}

/* ========================================================================== */
/* Controller-Compatible Aliases                                               */
/* ========================================================================== */

export const getLatestScore = getLatestMeasurementScore;

export const getHistory = getScoreHistory;

export const getScore = getMeasurementScore;
