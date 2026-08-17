// utils/cookieOptions.mjs

import { AUTH_CONFIG } from "../configs/auth.mjs";

const isProduction = process.env.NODE_ENV === "production";

const sameSite = isProduction ? "none" : "lax";

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite,
  path: "/",
  maxAge: AUTH_CONFIG.refreshTokenExpiresInMs,
};

export const csrfCookieOptions = {
  httpOnly: false,
  secure: isProduction,
  sameSite,
  path: "/",
  maxAge: AUTH_CONFIG.refreshTokenExpiresInMs,
};

export const registrationCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite,
  path: "/",
  maxAge: 10 * 60 * 1000,
};

export const oauthStateCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
  maxAge: AUTH_CONFIG.oauthStateExpiresInMs,
};