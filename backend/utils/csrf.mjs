// csrd.mjs
import crypto from "crypto";

export function generateCsrfToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function verifyCsrf(req) {
  const csrfHeader = req.headers["x-csrf-token"];
  const csrfCookie = req.cookies?.csrfToken;

  return Boolean(csrfHeader && csrfCookie && csrfHeader === csrfCookie);
}
