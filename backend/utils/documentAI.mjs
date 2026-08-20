// utils/documentAI.mjs

import crypto from "node:crypto";


export const DOCUMENT_AI_CONFIG = Object.freeze({
  baseUrl: (
    process.env.AI_SERVICE_URL ||
    "http://127.0.0.1:8000"
  ).replace(/\/+$/, ""),

  serviceApiKey:
    process.env.AI_SERVICE_API_KEY || "",

  authHeader:
    process.env.AI_SERVICE_AUTH_HEADER ||
    "X-AI-Service-Key",

  timeoutMs: Number(
    process.env.AI_SERVICE_TIMEOUT_MS ||
    180000,
  ),
});


export function validateDocumentAIConfig() {
  if (!DOCUMENT_AI_CONFIG.serviceApiKey) {
    throw new Error(
      "AI_SERVICE_API_KEY is not configured",
    );
  }
}


export function createAIRequestId() {
  return crypto.randomUUID();
}


export function createAbortSignal(
  timeoutMs = DOCUMENT_AI_CONFIG.timeoutMs,
) {
  return AbortSignal.timeout(
    timeoutMs,
  );
}