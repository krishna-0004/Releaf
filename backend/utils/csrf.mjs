// utils/csrf.mjs

import crypto from "node:crypto";

import { AUTH_CONFIG } from "../configs/auth.mjs";

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function verifyCsrf(req) {
  const headerToken = req.headers["x-csrf-token"];

  const cookieToken = req.cookies?.[AUTH_CONFIG.csrfCookieName];

  if (
    typeof headerToken !== "string" ||
    typeof cookieToken !== "string"
  ) {
    return false;
  }

  const headerBuffer = Buffer.from(headerToken, "utf8");
  const cookieBuffer = Buffer.from(cookieToken, "utf8");

  if (headerBuffer.length !== cookieBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(headerBuffer, cookieBuffer);
}