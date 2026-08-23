// src/services/auth.service.js

import {
  api,
  setAccessToken,
  clearAccessToken,
  normalizeApiError,
} from "./api.js";

export function startGoogleLogin() {
  const baseURL = api.defaults.baseURL?.replace(/\/+$/, "");

  if (!baseURL) {
    throw new Error("API base URL is not configured.");
  }

  window.location.assign(`${baseURL}/auth/google`);
}

export async function loginWithEmail({
  email,
  password,
}) {
  if (
    typeof email !== "string" ||
    !email.trim()
  ) {
    throw new Error("Email is required.");
  }

  if (
    typeof password !== "string" ||
    !password
  ) {
    throw new Error("Password is required.");
  }

  try {
    const response = await api.post(
      "/auth/login",
      {
        email: email.trim().toLowerCase(),
        password,
      },
      {
        timeout: 10000,
      },
    );

    const data = response.data?.data;

    const nextToken = data?.accessToken;
    const nextUser = data?.user;

    if (
      typeof nextToken !== "string" ||
      !nextToken.trim()
    ) {
      throw new Error(
        "Authentication response did not contain an access token.",
      );
    }

    if (
      !nextUser ||
      typeof nextUser !== "object"
    ) {
      throw new Error(
        "Authentication response did not contain a user.",
      );
    }

    setAccessToken(nextToken);

    return {
      accessToken: nextToken,
      user: nextUser,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      !error.response &&
      !error.isAxiosError
    ) {
      throw error;
    }

    throw normalizeApiError(
      error,
      "Unable to sign in with email and password.",
    );
  }
}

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
    const response = await api.post(
      "/auth/refresh",
      {},
      {
        timeout: 10000,
      },
    );

    const data = response.data;

    const nextToken =
      data?.data?.accessToken;

    const nextUser =
      data?.data?.user;

    if (
      typeof nextToken !== "string" ||
      !nextToken.trim()
    ) {
      throw new Error(
        "Authentication response did not contain an access token.",
      );
    }

    if (
      !nextUser ||
      typeof nextUser !== "object"
    ) {
      throw new Error(
        "Authentication response did not contain a user.",
      );
    }

    if (
      typeof nextUser.id !== "string" ||
      !nextUser.id
    ) {
      throw new Error(
        "Authentication response contains an invalid user ID.",
      );
    }

    if (
      typeof nextUser.role !== "string" ||
      !nextUser.role
    ) {
      throw new Error(
        "Authentication response contains an invalid user role.",
      );
    }

    if (
      typeof nextUser.status !== "string" ||
      !nextUser.status
    ) {
      throw new Error(
        "Authentication response contains an invalid account status.",
      );
    }

    setAccessToken(nextToken);

    return {
      accessToken: nextToken,
      user: nextUser,
    };
  } catch (error) {
    clearAccessToken();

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

export async function logout() {
  try {
    const response = await api.post(
      "/auth/logout",
    );

    clearAccessToken();

    return response.data;
  } catch (error) {
    clearAccessToken();

    throw normalizeApiError(
      error,
      "Logout failed.",
    );
  }
}