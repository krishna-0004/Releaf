// src/services/registration.service.js

import {
  api,
  normalizeApiError,
} from "./api.js";

/*
 * Submit registration.
 */
export async function submitRegistration(
  payload,
) {
  try {
    const response =
      await api.post(
        "/registration",
        payload,
      );

    return (
      response.data?.data ??
      null
    );
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to submit your registration.",
    );
  }
}

/*
 * Get registration status.
 *
 * Authentication is handled by the
 * HttpOnly registration cookie.
 */
export async function getRegistrationStatus() {
  try {
    const response =
      await api.get(
        "/registration/status",
      );

    return (
      response.data
        ?.data
        ?.registration ??
      null
    );
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to load your registration status.",
    );
  }
}

/*
 * Re-submit registration.
 */
export async function resubmitRegistration(
  payload,
) {
  try {
    const response =
      await api.post(
        "/registration/resubmit",
        payload,
      );

    return (
      response.data?.data ??
      null
    );
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to resubmit your registration.",
    );
  }
}