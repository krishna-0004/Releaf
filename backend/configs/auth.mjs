// configs/auth.mjs
const isProduction = process.env.NODE_ENV === "production";

const refreshTokenExpiresInDays = Number(
  process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS || 30,
);

if ( !Number.isInteger(refreshTokenExpiresInDays) || refreshTokenExpiresInDays < 1 || refreshTokenExpiresInDays > 90) {
  throw new Error(
    "REFRESH_TOKEN_EXPIRES_IN_DAYS must be an integer between 1 and 90",
  );
}

if (isProduction) {
  const requiredSecrets = [
    "JWT_ACCESS_SECRET",
    "JWT_REGISTRATION_SECRET",
  ];

  for (const key of requiredSecrets) {
    if (!process.env[key]) {
      throw new Error(`${key} is not configured`);
    }
  }
}

export const AUTH_CONFIG = Object.freeze({
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
  refreshTokenExpiresInDays,
  refreshTokenExpiresInMs: refreshTokenExpiresInDays * 24 * 60 * 60 * 1000,
  refreshCookieName: isProduction
    ? "__Host-releaf_refresh"
    : "releaf_refresh",

  csrfCookieName: isProduction
    ? "__Host-releaf_csrf"
    : "releaf_csrf",

  registrationCookieName: isProduction
    ? "__Host-releaf_registration"
    : "releaf_registration",

  oauthStateCookieName: isProduction
    ? "__Host-releaf_oauth_state"
    : "releaf_oauth_state",

  accessTokenIssuer: "releaf-api",
  accessTokenAudience: "releaf-web",

  registrationTokenIssuer: "releaf-api",
  registrationTokenAudience: "releaf-registration",
  registrationTokenExpiresIn: "10m",

  oauthStateExpiresInMs: 10 * 60 * 1000,
});