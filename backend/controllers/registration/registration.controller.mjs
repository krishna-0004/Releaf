// controllers/registration/registration.controller.mjs

import { registerUser } from "../../services/registration/registration.service.mjs";

import { AUTH_CONFIG } from "../../configs/auth.mjs";

import {
  registrationCookieOptions,
  csrfCookieOptions,
} from "../../utils/cookieOptions.mjs";

import { generateCsrfToken } from "../../utils/csrf.mjs";

export async function register(req, res, next) {
  try {
    const result = await registerUser({
      registrationData: req.validated.body,
      authUser: req.registrationAuth,
    });

    /*
     * IMPORTANT:
     *
     * Do NOT clear the registration authentication cookie.
     *
     * The registration session is intentionally kept alive
     * for the registration-status/resubmission workflow.
     *
     * We also do NOT create a normal refresh-token session
     * because pending users are not active application users.
     */

    const csrfToken = generateCsrfToken();

    res.cookie(
      AUTH_CONFIG.csrfCookieName,
      csrfToken,
      csrfCookieOptions,
    );

    return res.status(201).json({
      success: true,

      message: "Registration submitted successfully",

      data: {
        user: {
          id: result.user._id,
          role: result.user.role,
          status: result.user.status,
          profileCompleted: result.user.profileCompleted,
        },

        document: result.document,
      },
    });
  } catch (err) {
    return next(err);
  }
}