// backend/services/compliance/compliance.service.mjs

import mongoose from "mongoose";

import User from "../../models/users.model.mjs";
import Measurement from "../../models/measurement.model.mjs";

/* ========================================================================== */
/* Constants                                                                   */
/* ========================================================================== */

const CALCULATION_VERSION = "compliance_early_warning_v1";

const AMMONIACAL_N_LIMIT_MG_L = 50;

const COMPLIANCE_THRESHOLD = 1;

const WARNING_WINDOW_DAYS = 30;

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/* ========================================================================== */
/* Error Helpers                                                               */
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

/* ========================================================================== */
/* Authentication                                                              */
/* ========================================================================== */

function getAuthUserId(auth) {
  return auth?.userId || auth?.sub || auth?._id || null;
}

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
    throw forbidden("You are not authorized for compliance data");
  }

  if (user.status !== "active") {
    throw forbidden("Your account is not active");
  }

  if (!user.profileCompleted) {
    throw forbidden("Complete your profile before accessing compliance data");
  }

  return user;
}

/* ========================================================================== */
/* Numeric Helpers                                                             */
/* ========================================================================== */

function round(value, decimals = 6) {
  if (!Number.isFinite(value)) {
    return null;
  }

  const factor = 10 ** decimals;

  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function daysBetween(startDate, endDate) {
  const start = new Date(startDate).getTime();

  const end = new Date(endDate).getTime();

  return (end - start) / MS_PER_DAY;
}

/* ========================================================================== */
/* Trend Direction                                                             */
/* ========================================================================== */

function getTrendDirection(slope) {
  if (!Number.isFinite(slope)) {
    return "unknown";
  }

  /*
   * Exact zero means stable.
   *
   * Compliance ratios are already rounded by Module 3, so introducing
   * an arbitrary tolerance would make the output less transparent.
   */
  if (slope > 0) {
    return "worsening";
  }

  if (slope < 0) {
    return "improving";
  }

  return "stable";
}

/* ========================================================================== */
/* Two Point Rate                                                              */
/* ========================================================================== */

function calculateTwoPointRate(readings) {
  const previous = readings[0];

  const latest = readings[1];

  const elapsedDays = daysBetween(previous.sampleDate, latest.sampleDate);

  /*
   * Same-day readings cannot produce a meaningful rate per day.
   */
  if (!Number.isFinite(elapsedDays) || elapsedDays <= 0) {
    return {
      slopePerDay: null,
      method: "two_point_rate",
      trendDirection: "unknown",
    };
  }

  const slopePerDay =
    (latest.complianceRatio - previous.complianceRatio) / elapsedDays;

  return {
    slopePerDay: round(slopePerDay, 8),

    method: "two_point_rate",

    trendDirection: getTrendDirection(slopePerDay),
  };
}

/* ========================================================================== */
/* Linear Regression                                                           */
/* ========================================================================== */

function calculateRegressionSlope(readings) {
  const originDate = new Date(readings[0].sampleDate).getTime();

  const points = readings.map((reading) => ({
    x: (new Date(reading.sampleDate).getTime() - originDate) / MS_PER_DAY,

    y: reading.complianceRatio,
  }));

  const count = points.length;

  const meanX = points.reduce((sum, point) => sum + point.x, 0) / count;

  const meanY = points.reduce((sum, point) => sum + point.y, 0) / count;

  let numerator = 0;

  let denominator = 0;

  for (const point of points) {
    const xDifference = point.x - meanX;

    numerator += xDifference * (point.y - meanY);

    denominator += xDifference * xDifference;
  }

  /*
   * This can happen if all readings have the same sample date.
   */
  if (denominator === 0) {
    return {
      slopePerDay: null,
      method: "linear_regression",
      trendDirection: "unknown",
    };
  }

  const slopePerDay = numerator / denominator;

  return {
    slopePerDay: round(slopePerDay, 8),

    method: "linear_regression",

    trendDirection: getTrendDirection(slopePerDay),
  };
}

/* ========================================================================== */
/* Trend Calculation                                                           */
/* ========================================================================== */

function calculateTrend(readings) {
  if (readings.length < 2) {
    return {
      slopePerDay: null,

      method: "insufficient_data",

      trendDirection: "unknown",
    };
  }

  if (readings.length === 2) {
    return calculateTwoPointRate(readings);
  }

  return calculateRegressionSlope(readings);
}

/* ========================================================================== */
/* Breach Projection                                                           */
/* ========================================================================== */

function calculateProjection({ latestReading, slopePerDay }) {
  if (!latestReading || latestReading.complianceRatio >= COMPLIANCE_THRESHOLD) {
    return {
      projectedBreachDate: null,

      daysUntilBreach: null,

      withinWarningWindow: false,
    };
  }

  if (!Number.isFinite(slopePerDay) || slopePerDay <= 0) {
    return {
      projectedBreachDate: null,

      daysUntilBreach: null,

      withinWarningWindow: false,
    };
  }

  const rawDaysUntilBreach =
    (COMPLIANCE_THRESHOLD - latestReading.complianceRatio) / slopePerDay;

  if (!Number.isFinite(rawDaysUntilBreach) || rawDaysUntilBreach < 0) {
    return {
      projectedBreachDate: null,

      daysUntilBreach: null,

      withinWarningWindow: false,
    };
  }

  const latestDate = new Date(latestReading.sampleDate);

  const projectedBreachDate = new Date(
    latestDate.getTime() + rawDaysUntilBreach * MS_PER_DAY,
  );

  const daysUntilBreach = Math.ceil(rawDaysUntilBreach);

  return {
    projectedBreachDate,

    daysUntilBreach,

    withinWarningWindow: rawDaysUntilBreach <= WARNING_WINDOW_DAYS,
  };
}

/* ========================================================================== */
/* Alert Classification                                                        */
/* ========================================================================== */

function classifyAlert({
  readingCount,
  currentComplianceRatio,
  trendDirection,
  projection,
}) {
  /*
   * RED always takes priority.
   */
  if (
    Number.isFinite(currentComplianceRatio) &&
    currentComplianceRatio >= COMPLIANCE_THRESHOLD
  ) {
    return {
      alertLevel: "red",

      message: "Currently over the legal limit.",
    };
  }

  /*
   * Module 6 explicitly requires insufficient data when fewer than
   * two readings are available.
   */
  if (readingCount < 2) {
    return {
      alertLevel: "insufficient_data",

      message: "Not enough history yet to detect a trend.",
    };
  }

  /*
   * YELLOW means the facility is currently compliant but is trending
   * upward and projected to breach within the configured warning window.
   */
  if (trendDirection === "worsening" && projection.withinWarningWindow) {
    return {
      alertLevel: "yellow",

      message: "Approaching breach at the current trend.",
    };
  }

  /*
   * GREEN includes:
   *
   * - stable trend
   * - improving trend
   * - worsening trend where projected breach is beyond the warning window
   */
  return {
    alertLevel: "green",

    message:
      "Currently compliant with no projected breach inside the warning window.",
  };
}

/* ========================================================================== */
/* Current Compliance Summary                                                  */
/* ========================================================================== */

function buildCurrentCompliance(latestReading) {
  if (!latestReading) {
    return null;
  }

  const ammoniacalN = latestReading.ammoniacalN;

  const complianceRatio = latestReading.complianceRatio;

  const percentOfLimit = Number.isFinite(complianceRatio)
    ? round(complianceRatio * 100, 2)
    : null;

  const remainingRatioToLimit = Number.isFinite(complianceRatio)
    ? round(COMPLIANCE_THRESHOLD - complianceRatio, 6)
    : null;

  const remainingMgL = Number.isFinite(ammoniacalN)
    ? round(AMMONIACAL_N_LIMIT_MG_L - ammoniacalN, 6)
    : null;

  return {
    measurementId: latestReading.measurementId,

    sampleDate: latestReading.sampleDate,

    ammoniacalN,

    legalLimitMgL: AMMONIACAL_N_LIMIT_MG_L,

    complianceRatio,

    percentOfLimit,

    remainingRatioToLimit,

    remainingMgL,

    isCurrentlyCompliant: complianceRatio < COMPLIANCE_THRESHOLD,
  };
}

/* ========================================================================== */
/* History Formatter                                                           */
/* ========================================================================== */

function formatHistory(measurements) {
  return measurements.map((measurement) => ({
    measurementId: measurement._id,

    sampleDate: measurement.sampleDate,

    ammoniacalN: measurement.readings?.ammoniacalN ?? null,

    complianceRatio: measurement.score?.complianceRatio ?? null,
  }));
}

/* ========================================================================== */
/* Main Service                                                                */
/* ========================================================================== */

export async function getComplianceEarlyWarning({ auth }) {
  const user = await requireActiveIndustryUser(auth);

  /*
   * Only completed Module 3 scores are valid Module 6 inputs.
   *
   * Sorting ascending is important because:
   *
   * - regression uses chronological x-values
   * - history is returned directly to the frontend chart
   */
  const measurements = await Measurement.find({
    industryUserId: user._id,

    scoreStatus: "completed",

    "score.complianceRatio": {
      $exists: true,
    },
  })
    .select(
      [
        "_id",
        "sampleDate",
        "readings.ammoniacalN",
        "score.complianceRatio",
      ].join(" "),
    )
    .sort({
      sampleDate: 1,
      _id: 1,
    })
    .lean();

  /*
   * Defensive filtering protects the calculation from malformed
   * historical records.
   */
  const history = formatHistory(measurements).filter(
    (reading) => reading.sampleDate && Number.isFinite(reading.complianceRatio),
  );

  const readingCount = history.length;

  const latestReading = readingCount > 0 ? history[readingCount - 1] : null;

  const trend = calculateTrend(history);

  const projection = calculateProjection({
    latestReading,

    slopePerDay: trend.slopePerDay,
  });

  const alert = classifyAlert({
    readingCount,

    currentComplianceRatio: latestReading?.complianceRatio ?? null,

    trendDirection: trend.trendDirection,

    projection,
  });

  return {
    summary: {
      alertLevel: alert.alertLevel,

      message: alert.message,

      readingCount,
    },

    currentCompliance: buildCurrentCompliance(latestReading),

    trend: {
      direction: trend.trendDirection,

      method: trend.method,

      slopePerDay: trend.slopePerDay,

      isIncreasing: trend.slopePerDay !== null && trend.slopePerDay > 0,
    },

    projection,

    history,

    metadata: {
      legalLimitMgL: AMMONIACAL_N_LIMIT_MG_L,

      complianceThreshold: COMPLIANCE_THRESHOLD,

      warningWindowDays: WARNING_WINDOW_DAYS,

      calculationVersion: CALCULATION_VERSION,

      trendConfidence: "standard_method",

      warningWindowConfidence: "design_choice",
    },
  };
}
