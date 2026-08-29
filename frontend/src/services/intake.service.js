// frontend/src/services/intake.service.js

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
   Industry Measurements
   ========================================================================== */

/**
 * Create a new industry measurement.
 *
 * POST /intake/industry/measurements
 */
export function createIndustryMeasurement(payload) {
  return request(
    "post",
    "/intake/industry/measurements",
    {
      data: payload,
    },
    "Unable to submit the industry measurement.",
  );
}

/**
 * Get the authenticated industry's measurements.
 *
 * GET /intake/industry/measurements
 *
 * Supported params depend on the backend validator, for example:
 * {
 *   page: 1,
 *   limit: 20,
 *   status: "...",
 *   sector: "..."
 * }
 */
export function getIndustryMeasurements(params = {}) {
  return request(
    "get",
    "/intake/industry/measurements",
    {
      params,
    },
    "Unable to load industry measurements.",
  );
}

/**
 * Alias for measurement history.
 *
 * Uses:
 * GET /intake/industry/measurements
 */
export function getIndustryMeasurementHistory(params = {}) {
  return getIndustryMeasurements(params);
}

/**
 * Get one industry measurement.
 *
 * GET /intake/industry/measurements/:measurementId
 */
export function getIndustryMeasurement(measurementId) {
  if (!measurementId) {
    return Promise.reject(
      new Error("Measurement ID is required to load the measurement."),
    );
  }

  return request(
    "get",
    `/intake/industry/measurements/${encodeURIComponent(measurementId)}`,
    {},
    "Unable to load the industry measurement.",
  );
}

/* ==========================================================================
   Recycler Products
   ========================================================================== */

/**
 * Create a recycler product listing.
 *
 * POST /intake/recycler/products
 */
export function createRecyclerProduct(payload) {
  return request(
    "post",
    "/intake/recycler/products",
    {
      data: payload,
    },
    "Unable to create the product batch.",
  );
}

/**
 * Get authenticated recycler's product listings.
 *
 * GET /intake/recycler/products
 *
 * Example params:
 * {
 *   page: 1,
 *   limit: 20,
 *   status: "active",
 *   productType: "ammonium_sulphate"
 * }
 */
export function getRecyclerProducts(params = {}) {
  return request(
    "get",
    "/intake/recycler/products",
    {
      params,
    },
    "Unable to load product batches.",
  );
}

/**
 * Get one recycler product listing.
 *
 * GET /intake/recycler/products/:listingId
 */
export function getRecyclerProduct(listingId) {
  if (!listingId) {
    return Promise.reject(
      new Error("Listing ID is required to load the product batch."),
    );
  }

  return request(
    "get",
    `/intake/recycler/products/${encodeURIComponent(listingId)}`,
    {},
    "Unable to load the product batch.",
  );
}

/* ==========================================================================
   Buyer Demands
   ========================================================================== */

/**
 * Create a buyer demand.
 *
 * POST /intake/buyer/demands
 */
export function createBuyerDemand(payload) {
  return request(
    "post",
    "/intake/buyer/demands",
    {
      data: payload,
    },
    "Unable to create buyer demand.",
  );
}

/**
 * Get authenticated buyer's demand listings.
 *
 * GET /intake/buyer/demands
 *
 * Example params:
 * {
 *   page: 1,
 *   limit: 20,
 *   status: "active",
 *   productType: "ammonium_sulphate",
 *   requirementType: "recurring"
 * }
 */
export function getBuyerDemands(params = {}) {
  return request(
    "get",
    "/intake/buyer/demands",
    {
      params,
    },
    "Unable to load buyer demands.",
  );
}

/**
 * Get one buyer demand listing.
 *
 * GET /intake/buyer/demands/:listingId
 */
export function getBuyerDemand(listingId) {
  if (!listingId) {
    return Promise.reject(
      new Error("Listing ID is required to load the buyer demand."),
    );
  }

  return request(
    "get",
    `/intake/buyer/demands/${encodeURIComponent(listingId)}`,
    {},
    "Unable to load the buyer demand.",
  );
}
