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

export function setAccessToken(token) {
  accessToken = typeof token === "string" && token.trim() ? token.trim() : null;
}

export function clearAccessToken() {
  accessToken = null;
}

export function getAccessToken() {
  return accessToken;
}

const CSRF_COOKIE_NAMES = ["__Host-releaf_csrf", "releaf_csrf"];

export function getCsrfToken() {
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

function isWriteMethod(method) {
  return ["POST", "PUT", "PATCH", "DELETE"].includes(method);
}

api.interceptors.request.use(
  (config) => {
    const method = String(config.method || "GET").toUpperCase();

    config.headers = config.headers || {};

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    if (isWriteMethod(method)) {
      const csrfToken = getCsrfToken();

      if (csrfToken) {
        config.headers["X-CSRF-Token"] = csrfToken;
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

export function normalizeApiError(
  error,
  fallbackMessage = "Something went wrong. Please try again.",
) {
  const response = error?.response;
  const normalizedError = new Error(response?.data?.message || fallbackMessage);

  normalizedError.status = response?.status;
  normalizedError.code = response?.data?.code;
  normalizedError.data = response?.data;
  normalizedError.originalError = error;

  return normalizedError;
}

export function isAuthError(error) {
  return error?.status === 401 || error?.status === 403;
}
