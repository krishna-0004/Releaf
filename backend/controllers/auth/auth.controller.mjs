// controllers/auth/auth.controller.mjs
import {
  loginWithGoogle,
  rotateRefreshToken,
  revokeRefreshToken,
} from "../../services/auth/auth.service.mjs";
import { createRegistrationToken } from "../../utils/authTokens.mjs";
import { generateCsrfToken } from "../../utils/csrf.mjs";
import { AUTH_CONFIG } from "../../configs/auth.mjs";
import {
  refreshCookieOptions,
  csrfCookieOptions,
  registrationCookieOptions,
} from "../../utils/cookieOptions.mjs";

function getFrontendUrl() {
  const url = process.env.FRONTEND_URL;
  if (!url) {
    throw new Error("FRONTEND_URL is not configured");
  }
  return url.replace(/\/+$/, "");
}

// Google Callback
export async function googleCallback(req, res, next) {
  try {
    const googleUser = req.user;

    if (!googleUser) {
      return res.redirect(`${getFrontendUrl()}/login?error=google_auth_failed`);
    }

    const result = await loginWithGoogle({ googleUser });

    if (result.registered === false) {
      const registrationToken = createRegistrationToken({
        googleId: googleUser.providerId,
        email: googleUser.email,
        name: googleUser.name,
        emailVerified: googleUser.emailVerified,
      });

      const csrfToken = generateCsrfToken();

      res.cookie(
        AUTH_CONFIG.registrationCookieName,
        registrationToken,
        registrationCookieOptions,
      );

      res.cookie(AUTH_CONFIG.csrfCookieName, csrfToken, csrfCookieOptions);

      return res.redirect(`${getFrontendUrl()}/register`);
    }

    /*
     * Account exists but isn't active.
     */
    if (result.blocked) {
      /*
       * Rejected users are allowed to enter the
       * re-submission flow.
       *
       * This does NOT authenticate them as an
       * active application user.
       *
       * It only creates a short-lived registration
       * authentication session bound to the same
       * Google identity.
       */
      if (result.status === "rejected") {
        issueRegistrationSession(res, googleUser);

        return res.redirect(`${getFrontendUrl()}/register?mode=resubmit`);
      }

      return res.redirect(
        `${getFrontendUrl()}/login?error=account_${result.status}`,
      );
    }

    /*
     * Create fresh CSRF token for the
     * authenticated browser session.
     */
    const csrfToken = generateCsrfToken();

    res.cookie(
      AUTH_CONFIG.refreshCookieName,
      result.refreshToken,
      refreshCookieOptions,
    );

    res.cookie(AUTH_CONFIG.csrfCookieName, csrfToken, csrfCookieOptions);

    console.log("[OAuth] Active login successful");

    console.log("[OAuth] User:", {
      id: result.user._id.toString(),
      role: result.user.role,
      status: result.user.status,
    });

    console.log("[OAuth] Refresh cookie:", {
      name: AUTH_CONFIG.refreshCookieName,
      hasToken: Boolean(result.refreshToken),
    });

    return res.redirect(`${getFrontendUrl()}/auth/callback`);
  } catch (err) {
    return next(err);
  }
}

// Refresh Access Token
export async function refreshAccessToken(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[AUTH_CONFIG.refreshCookieName];

    if (typeof rawRefreshToken !== "string" || !rawRefreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh authentication required",
      });
    }

    const result = await rotateRefreshToken(rawRefreshToken);

    /*
     * A successful rotation always replaces
     * both authentication cookies.
     */
    const csrfToken = generateCsrfToken();

    res.cookie(
      AUTH_CONFIG.refreshCookieName,
      result.refreshToken,
      refreshCookieOptions,
    );

    res.cookie(AUTH_CONFIG.csrfCookieName, csrfToken, csrfCookieOptions);

    return res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        user: {
          id: result.user._id,
          role: result.user.role,
          status: result.user.status,
          profileCompleted: result.user.profileCompleted,
        },
      },
    });
  } catch (err) {
    /*
     * IMPORTANT:
     * Never blindly clear the refresh cookie for every error.
     * A transient/server-side failure must not destroy a still-valid browser session.
     * The service itself is responsible for  revoking tokens when a security event actually occurs.
     */
    if (err?.code === "REFRESH_TOKEN_REUSE") {
      res.clearCookie(AUTH_CONFIG.refreshCookieName, refreshCookieOptions);

      res.clearCookie(AUTH_CONFIG.csrfCookieName, csrfCookieOptions);
    }

    return next(err);
  }
}

// helper

function issueRegistrationSession(res, googleUser) {
  const registrationToken = createRegistrationToken({
    googleId: googleUser.providerId,
    email: googleUser.email,
    name: googleUser.name,
    emailVerified: googleUser.emailVerified,
  });

  const csrfToken = generateCsrfToken();

  res.cookie(
    AUTH_CONFIG.registrationCookieName,
    registrationToken,
    registrationCookieOptions,
  );

  res.cookie(AUTH_CONFIG.csrfCookieName, csrfToken, csrfCookieOptions);
}

// Logout
export async function logout(req, res, next) {
  try {
    const refreshToken = req.cookies?.[AUTH_CONFIG.refreshCookieName];
    await revokeRefreshToken(refreshToken);
    res.clearCookie(AUTH_CONFIG.refreshCookieName, refreshCookieOptions);

    res.clearCookie(AUTH_CONFIG.csrfCookieName, csrfCookieOptions);

    res.clearCookie(
      AUTH_CONFIG.registrationCookieName,
      registrationCookieOptions,
    );

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (err) {
    return next(err);
  }
}
