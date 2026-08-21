// src/services/auth.service.js

import {
  api,
  setAccessToken,
  clearAccessToken,
  normalizeApiError,
} from "./api.js";

/*
 * ============================================================
 * Google OAuth
 * ============================================================
 */

export function startGoogleLogin() {
  const baseURL = api.defaults.baseURL?.replace(/\/+$/, "");

  if (!baseURL) {
    throw new Error("API base URL is not configured.");
  }

  window.location.assign(`${baseURL}/auth/google`);
}

/*
 * ============================================================
 * Refresh single-flight
 * ============================================================
 *
 * Multiple parts of the frontend can try to restore the session
 * at the same time.
 *
 * Only ONE /auth/refresh request is allowed to run at a time.
 *
 * This is especially important with:
 *
 * - React StrictMode
 * - AuthProvider initialization
 * - multiple tabs/components
 *
 * The backend also protects refresh rotation, but the frontend
 * should avoid unnecessary duplicate requests in the first place.
 */

let refreshPromise = null;

export async function refreshAccessToken() {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = performRefresh();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

async function performRefresh() {
  try {
    const response = await api.post("/auth/refresh");

    const data = response.data;

    const nextToken = data?.data?.accessToken;
    const nextUser = data?.data?.user;

    if (
      typeof nextToken !== "string" ||
      !nextToken.trim() ||
      !nextUser ||
      typeof nextUser.id !== "string" ||
      typeof nextUser.role !== "string" ||
      typeof nextUser.status !== "string"
    ) {
      clearAccessToken();

      throw new Error("Invalid authentication response.");
    }

    setAccessToken(nextToken);

    return {
      accessToken: nextToken,
      user: nextUser,
    };
  } catch (error) {
    clearAccessToken();

    /*
     * Preserve normal API errors.
     */
    if (
      error instanceof Error &&
      !error.response &&
      !error.isAxiosError
    ) {
      throw error;
    }

    throw normalizeApiError(
      error,
      "Authentication session expired.",
    );
  }
}

/*
 * ============================================================
 * Logout
 * ============================================================
 */

export async function logout() {
  try {
    const response = await api.post("/auth/logout");

    clearAccessToken();

    return response.data;
  } catch (error) {
    /*
     * The browser must be considered logged out locally even
     * if the backend request fails.
     */
    clearAccessToken();

    throw normalizeApiError(
      error,
      "Logout failed.",
    );
  }
}