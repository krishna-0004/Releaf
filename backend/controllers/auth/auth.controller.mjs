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

export async function googleCallback(req, res, next) {
  try {
    const googleUser = req.user;

    if (!googleUser) {
      return res.redirect(
        `${getFrontendUrl()}/login?error=google_auth_failed`,
      );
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
      res.cookie(
        AUTH_CONFIG.csrfCookieName,
        csrfToken,
        csrfCookieOptions,
      );

      return res.redirect(`${getFrontendUrl()}/register`);
    }

    if (result.blocked) {
      if (result.status === "rejected") {
        issueRegistrationSession(res, googleUser);

        return res.redirect(
          `${getFrontendUrl()}/register?mode=resubmit`,
        );
      }

      return res.redirect(
        `${getFrontendUrl()}/login?error=account_${result.status}`,
      );
    }

    const csrfToken = generateCsrfToken();

    res.cookie(
      AUTH_CONFIG.refreshCookieName,
      result.refreshToken,
      refreshCookieOptions,
    );
    res.cookie(
      AUTH_CONFIG.csrfCookieName,
      csrfToken,
      csrfCookieOptions,
    );

    return res.redirect(`${getFrontendUrl()}/auth/callback`);
  } catch (err) {
    return next(err);
  }
}

const CSRF_TOKEN_PATTERN = /^[a-f0-9]{32,128}$/i;

export function issueCsrfToken(req, res) {
  const existing = req.cookies?.[AUTH_CONFIG.csrfCookieName];
  const csrfToken =
    typeof existing === "string" && CSRF_TOKEN_PATTERN.test(existing)
      ? existing
      : generateCsrfToken();

  res.cookie(AUTH_CONFIG.csrfCookieName, csrfToken, csrfCookieOptions);

  return res.status(200).json({
    success: true,
    data: {
      csrfToken,
    },
  });
}

export async function refreshAccessToken(req, res, next) {
  try {
    const refreshCookieName = AUTH_CONFIG.refreshCookieName;
    const rawRefreshToken = req.cookies?.[refreshCookieName];

    if (typeof rawRefreshToken !== "string" || !rawRefreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh authentication required",
      });
    }

    const result = await rotateRefreshToken(rawRefreshToken);
    const csrfToken = generateCsrfToken();

    res.cookie(
      AUTH_CONFIG.refreshCookieName,
      result.refreshToken,
      refreshCookieOptions,
    );
    res.cookie(
      AUTH_CONFIG.csrfCookieName,
      csrfToken,
      csrfCookieOptions,
    );

    return res.status(200).json({
      success: true,
      data: {
        accessToken: result.accessToken,
        csrfToken,
        user: {
          id: result.user._id,
          role: result.user.role,
          status: result.user.status,
          profileCompleted: result.user.profileCompleted,
          company: result.user.company,
          contact: result.user.contact,
          address: result.user.address,
          ...(result.user.industryProfile
            ? { industryProfile: result.user.industryProfile }
            : {}),
          ...(result.user.recyclerProfile
            ? { recyclerProfile: result.user.recyclerProfile }
            : {}),
          ...(result.user.buyerProfile
            ? { buyerProfile: result.user.buyerProfile }
            : {}),
        },
      },
    });
  } catch (err) {
    if (err?.code === "REFRESH_TOKEN_REUSE") {
      res.clearCookie(
        AUTH_CONFIG.refreshCookieName,
        refreshCookieOptions,
      );
      res.clearCookie(
        AUTH_CONFIG.csrfCookieName,
        csrfCookieOptions,
      );
    }

    return next(err);
  }
}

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
  res.cookie(
    AUTH_CONFIG.csrfCookieName,
    csrfToken,
    csrfCookieOptions,
  );
}

export async function logout(req, res, next) {
  try {
    const refreshToken =
      req.cookies?.[AUTH_CONFIG.refreshCookieName];

    await revokeRefreshToken(refreshToken);

    res.clearCookie(
      AUTH_CONFIG.refreshCookieName,
      refreshCookieOptions,
    );
    res.clearCookie(
      AUTH_CONFIG.csrfCookieName,
      csrfCookieOptions,
    );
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