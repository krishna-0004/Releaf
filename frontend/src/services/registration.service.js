// src/services/registration.service.js

import {
  api,
  normalizeApiError,
} from "./api.js";

export async function submitRegistration(
  payload,
) {
  try {
    const response =
      await api.post(
        "/registration",
        payload,
      );

    return response.data?.data;
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to submit your registration.",
    );
  }
}

export async function resubmitRegistration(
  payload,
) {
  try {
    const response =
      await api.post(
        "/registration/resubmit",
        payload,
      );

    return response.data?.data;
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to resubmit your registration.",
    );
  }
}