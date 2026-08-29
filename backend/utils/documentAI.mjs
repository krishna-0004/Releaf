// utils/documentAI.mjs

import crypto from "node:crypto";

function parseTimeout(value, fallback) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, 300_000);
}

export const DOCUMENT_AI_CONFIG = Object.freeze({
  baseUrl: (
    process.env.AI_SERVICE_URL ||
    "http://127.0.0.1:8000"
  ).replace(/\/+$/, ""),
  serviceApiKey: process.env.AI_SERVICE_API_KEY || "",
  authHeader:
    process.env.AI_SERVICE_AUTH_HEADER ||
    "X-AI-Service-Key",
  timeoutMs: parseTimeout(
    process.env.AI_SERVICE_TIMEOUT_MS,
    180_000,
  ),
});

export function validateDocumentAIConfig() {
  if (!DOCUMENT_AI_CONFIG.serviceApiKey) {
    throw Object.assign(
      new Error("AI_SERVICE_API_KEY is not configured"),
      {
        status: 503,
        code: "AI_SERVICE_NOT_CONFIGURED",
      },
    );
  }

  if (!DOCUMENT_AI_CONFIG.baseUrl) {
    throw Object.assign(
      new Error("AI_SERVICE_URL is not configured"),
      {
        status: 503,
        code: "AI_SERVICE_URL_NOT_CONFIGURED",
      },
    );
  }
}

export function createAIRequestId() {
  return crypto.randomUUID();
}

export function createAbortSignal(
  timeoutMs = DOCUMENT_AI_CONFIG.timeoutMs,
) {
  return AbortSignal.timeout(timeoutMs);
}