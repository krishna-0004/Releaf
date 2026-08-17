// utils/oauthState.mjs
import crypto from "node:crypto";
import { AUTH_CONFIG } from "../configs/auth.mjs";
import { oauthStateCookieOptions } from "./cookieOptions.mjs";

function createState() {
  return crypto.randomBytes(32).toString("base64url");
}

export function beginGoogleOAuth(req, res, next) {
  const state = createState();

  res.cookie(
    AUTH_CONFIG.oauthStateCookieName,
    state,
    oauthStateCookieOptions,
  );

  req.oauthState = state;

  return next();
}

export function verifyGoogleOAuthState(req, res, next) {
  const expectedState =
    req.cookies?.[AUTH_CONFIG.oauthStateCookieName];

  const returnedState = req.query?.state;

  if (
    typeof expectedState !== "string" ||
    typeof returnedState !== "string"
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid OAuth authentication state",
    });
  }

  const expected = Buffer.from(expectedState, "utf8");
  const returned = Buffer.from(returnedState, "utf8");

  if (expected.length !== returned.length) {
    return res.status(401).json({
      success: false,
      message: "Invalid OAuth authentication state",
    });
  }

  if (!crypto.timingSafeEqual(expected, returned)) {
    return res.status(401).json({
      success: false,
      message: "Invalid OAuth authentication state",
    });
  }

  res.clearCookie(
    AUTH_CONFIG.oauthStateCookieName,
    oauthStateCookieOptions,
  );

  return next();
}