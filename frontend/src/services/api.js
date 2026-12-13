// src/services/api.js

import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  throw new Error("VITE_API_URL is not configured");
}

export const api = axios.create({
  baseURL: API_URL.replace(/\/+$/, ""),
  withCredentials: true,
  timeout: 30_000,
  headers: {
    "Content-Type": "application/json",
  },
});

let accessToken = null;
let csrfTokenMemory = null;
let csrfInitPromise = null;
let unauthorizedRefreshHandler = null;

export function setUnauthorizedRefreshHandler(handler) {
  unauthorizedRefreshHandler = typeof handler === "function" ? handler : null;
}

export function setAccessToken(token) {
  accessToken = typeof token === "string" && token.trim() ? token.trim() : null;
}

export function clearAccessToken() {
  accessToken = null;
}

export function getAccessToken() {
  return accessToken;
}

export function setCsrfToken(token) {
  csrfTokenMemory =
    typeof token === "string" && token.trim() ? token.trim() : null;
}

export function clearCsrfToken() {
  csrfTokenMemory = null;
}

const CSRF_COOKIE_NAMES = ["__Host-releaf_csrf", "releaf_csrf"];

function readCsrfCookie() {
  if (typeof document === "undefined") {
    return null;
  }

  const cookies = document.cookie.split(";").map((cookie) => cookie.trim());

  for (const cookieName of CSRF_COOKIE_NAMES) {
    const prefix = `${cookieName}=`;
    const cookie = cookies.find((value) => value.startsWith(prefix));

    if (cookie) {
      return decodeURIComponent(cookie.slice(prefix.length));
    }
  }

  return null;
}

export function getCsrfToken() {
  return csrfTokenMemory || readCsrfCookie();
}

export async function initializeCsrfToken(forceRefresh = false) {
  if (!forceRefresh) {
    const existing = getCsrfToken();
    if (existing) {
      return existing;
    }
  }

  if (csrfInitPromise) {
    return csrfInitPromise;
  }

  csrfInitPromise = (async () => {
    const response = await api.get("/auth/csrf", { timeout: 10_000 });
    const token = response?.data?.data?.csrfToken;
    if (typeof token === "string" && token.trim()) {
      setCsrfToken(token);
      return token.trim();
    }
    const cookieFallback = readCsrfCookie();
    if (cookieFallback) {
      setCsrfToken(cookieFallback);
      return cookieFallback;
    }
    return null;
  })();

  try {
    return await csrfInitPromise;
  } finally {
    csrfInitPromise = null;
  }
}

function isWriteMethod(method) {
  return ["POST", "PUT", "PATCH", "DELETE"].includes(method);
}

api.interceptors.request.use(
  async (config) => {
    const method = String(config.method || "GET").toUpperCase();

    config.headers = config.headers || {};

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    if (isWriteMethod(method)) {
      let csrfToken = getCsrfToken();

      if (!csrfToken) {
        try {
          csrfToken = await initializeCsrfToken();
        } catch {
          csrfToken = null;
        }
      }

      if (csrfToken) {
        config.headers["X-CSRF-Token"] = csrfToken;
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;
    const url = String(originalRequest?.url || "");
    const method = String(originalRequest?.method || "GET").toUpperCase();
    const message = String(error?.response?.data?.message || "").toLowerCase();

    if (
      status === 403 &&
      originalRequest &&
      !originalRequest._csrfRetry &&
      isWriteMethod(method) &&
      message.includes("csrf")
    ) {
      originalRequest._csrfRetry = true;
      try {
        const refreshedCsrf = await initializeCsrfToken(true);
        if (refreshedCsrf) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers["X-CSRF-Token"] = refreshedCsrf;
          return api(originalRequest);
        }
      } catch {
        // Fall through to normal error handling.
      }
    }

    const isAuthRefreshOrLogout =
      url.includes("/auth/refresh") || url.includes("/auth/logout");

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthRefreshOrLogout &&
      unauthorizedRefreshHandler
    ) {
      originalRequest._retry = true;
      try {
        const nextToken = await unauthorizedRefreshHandler();
        if (nextToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${nextToken}`;
          return api(originalRequest);
        }
      } catch {
        // Fall through and reject the original error.
      }
    }

    return Promise.reject(error);
  },
);

export function normalizeApiError(
  error,
  fallbackMessage = "Something went wrong. Please try again.",
) {
  const response = error?.response;

  const responseData = response?.data ?? null;

  let message = responseData?.message || fallbackMessage;

  if (error?.code === "ECONNABORTED") {
    message = "The request took too long to complete. Please try again.";
  }

  if (error?.code === "ERR_NETWORK") {
    message = "Unable to connect to the server. Please check your connection.";
  }

  const validationErrors =
    responseData?.errors ??
    responseData?.details ??
    responseData?.issues ??
    null;

  if (validationErrors) {
    if (import.meta.env.DEV) {
      console.group("❌ API VALIDATION ERRORS");
      console.log("Status:", response?.status);
      console.log("Response:", responseData);
      console.log("Validation errors:", validationErrors);
      console.groupEnd();
    }

    if (Array.isArray(validationErrors) && validationErrors.length > 0) {
      const firstError = validationErrors[0];

      const field = Array.isArray(firstError?.path)
        ? firstError.path.join(".")
        : firstError?.field;

      const errorMessage = firstError?.message;

      if (field && errorMessage) {
        message = `${field}: ${errorMessage}`;
      } else if (errorMessage) {
        message = errorMessage;
      }
    }
  }

  const normalizedError = new Error(message);

  normalizedError.status = response?.status ?? null;

  normalizedError.code = responseData?.code ?? error?.code ?? null;

  normalizedError.data = responseData;

  normalizedError.validationErrors = validationErrors;

  normalizedError.originalError = error;

  return normalizedError;
}

export function isAuthError(error) {
  return error?.status === 401 || error?.status === 403;
}
