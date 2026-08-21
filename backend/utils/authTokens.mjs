// utils/authTokens.mjs
import crypto from "node:crypto";
import jwt from "jsonwebtoken";

import { AUTH_CONFIG } from "../configs/auth.mjs";

function getAccessTokenSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if ( typeof secret !== "string" || secret.length < 32 ) {
    throw new Error(
      "JWT_ACCESS_SECRET must be configured with at least 32 characters",
    );
  }
  return secret;
}

function getRegistrationTokenSecret() {
  const secret = process.env.JWT_REGISTRATION_SECRET;

  if ( typeof secret !== "string" || secret.length < 32 ) {
    throw new Error( "JWT_REGISTRATION_SECRET must be configured with at least 32 characters");
  }
  return secret;
}

export function createAccessToken({ userId, role }) {
  return jwt.sign(
    {
      sub: userId.toString(),
      role,
      type: "access",
    },
    getAccessTokenSecret(),
    {
      expiresIn: AUTH_CONFIG.accessTokenExpiresIn,
      issuer: AUTH_CONFIG.accessTokenIssuer,
      audience: AUTH_CONFIG.accessTokenAudience,
      jwtid: crypto.randomUUID(),
    },
  );
}

export function verifyAccessToken(
  token,
) {
  return jwt.verify(
    token,
    getAccessTokenSecret(),
    {
      issuer: AUTH_CONFIG.accessTokenIssuer,
      audience: AUTH_CONFIG.accessTokenAudience,
      algorithms: ["HS256"],
    },
  );
}

export function generateRefreshToken() {
  return crypto
    .randomBytes(64)
    .toString("base64url");
}

export function hashRefreshToken(token) {
  return crypto
    .createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function generateTokenFamilyId() {
  return crypto.randomUUID();
}

export function createRegistrationToken({ googleId, email, name, emailVerified }) {
  return jwt.sign(
    {
      googleId,
      email: email.trim().toLowerCase(),
      name:typeof name === "string" ? name.trim() : "",
      emailVerified: emailVerified === true,
      type: "registration",
    },
    getRegistrationTokenSecret(),
    {
      expiresIn: AUTH_CONFIG.registrationTokenExpiresIn,
      issuer: AUTH_CONFIG.registrationTokenIssuer,
      audience: AUTH_CONFIG.registrationTokenAudience,
      jwtid: crypto.randomUUID(),
      algorithm: "HS256",
    },
  );
}

export function verifyRegistrationToken( token ) {
  return jwt.verify(
    token,
    getRegistrationTokenSecret(),
    {
      issuer: AUTH_CONFIG.registrationTokenIssuer,
      audience: AUTH_CONFIG.registrationTokenAudience,
      algorithms: ["HS256"],
    },
  );
}