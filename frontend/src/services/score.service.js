// src/services/score.service.js

import { api, normalizeApiError } from "./api.js";

/* ==========================================================================
   Helpers
   ========================================================================== */

function unwrap(response) {
  return response?.data?.data ?? response?.data;
}

async function request(
  method,
  url,
  options = {},
  fallbackMessage = "Something went wrong.",
) {
  try {
    const response = await api({
      method,
      url,
      ...options,
    });

    return unwrap(response);
  } catch (error) {
    throw normalizeApiError(error, fallbackMessage);
  }
}

/* ==========================================================================
   Industry Scores
   ========================================================================== */

/**
 * Get the authenticated industry's latest calculated score.
 *
 * GET /scores/latest
 */
export function getLatestScore() {
  return request(
    "get",
    "/scores/latest",
    {},
    "Unable to load the latest score.",
  );
}

/**
 * Get paginated score history for the authenticated industry.
 *
 * GET /scores/history?page=&limit=
 */
export function getScoreHistory(params = {}) {
  return request(
    "get",
    "/scores/history",
    {
      params,
    },
    "Unable to load score history.",
  );
}

/**
 * Get the calculated score for one specific measurement.
 *
 * GET /scores/measurements/:measurementId
 */
export function getMeasurementScore(measurementId) {
  if (!measurementId) {
    return Promise.reject(
      new Error("Measurement ID is required to load the score."),
    );
  }

  return request(
    "get",
    `/scores/measurements/${encodeURIComponent(measurementId)}`,
    {},
    "Unable to load the measurement score.",
  );
}
