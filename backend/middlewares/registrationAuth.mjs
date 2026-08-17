// middlewares/registrationAuth.mjs
import { verifyRegistrationToken } from "../utils/authTokens.mjs";
import { AUTH_CONFIG } from "../configs/auth.mjs";

export function requireRegistrationAuth(req, res, next) {
  try {
    const token =
      req.cookies?.[AUTH_CONFIG.registrationCookieName];

    if (typeof token !== "string" || token.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Google authentication required",
      });
    }

    const payload = verifyRegistrationToken(token);

    if (
      payload.type !== "registration" ||
      typeof payload.googleId !== "string" ||
      payload.googleId.trim().length === 0 ||
      typeof payload.email !== "string" ||
      payload.email.trim().length === 0 ||
      payload.emailVerified !== true
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid registration authentication",
      });
    }

    req.registrationAuth = {
      provider: "google",
      providerId: payload.googleId,
      email: payload.email.trim().toLowerCase(),
      name: typeof payload.name === "string" ? payload.name.trim() : "",
      emailVerified: true,
      tokenId: payload.jti,
    };

    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Registration authentication expired",
    });
  }
}