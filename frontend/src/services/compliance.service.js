// src/services/compliance.service.js

import { api, normalizeApiError } from "./api.js";

/* ========================================================================== */
/* Response Helper                                                            */
/* ========================================================================== */

function unwrapComplianceResponse(response) {
  if (!response) {
    return null;
  }

  // Axios response:
  // {
  //   data: {
  //     success: true,
  //     data: { ...actual compliance data }
  //   }
  // }

  const body = response.data ?? response;

  if (!body) {
    return null;
  }

  // Standard backend wrapper:
  // { success: true, data: {...} }
  if (
    typeof body === "object" &&
    body !== null &&
    Object.prototype.hasOwnProperty.call(body, "data")
  ) {
    return body.data;
  }

  return body;
}

/* ========================================================================== */
/* Compliance Early Warning                                                   */
/* ========================================================================== */

export async function getComplianceEarlyWarning() {
  try {
    const response = await api.get("/compliance/early-warning");

    return unwrapComplianceResponse(response);
  } catch (error) {
    throw normalizeApiError(error);
  }
}