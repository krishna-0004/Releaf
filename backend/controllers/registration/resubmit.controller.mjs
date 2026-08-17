// controllers/registration/resubmit.controller.mjs

import { resubmitRegistration } from "../../services/registration/resubmit.service.mjs";

import { AUTH_CONFIG } from "../../configs/auth.mjs";

import {
  registrationCookieOptions,
  csrfCookieOptions,
} from "../../utils/cookieOptions.mjs";

export async function resubmit(req, res, next) {
  try {
    const result = await resubmitRegistration({
      registrationData: req.validated.body,

      authUser: req.registrationAuth,
    });

    res.clearCookie(
      AUTH_CONFIG.registrationCookieName,
      registrationCookieOptions,
    );

    res.clearCookie(AUTH_CONFIG.csrfCookieName, csrfCookieOptions);

    return res.status(200).json({
      success: true,

      message: "Registration re-submitted successfully",

      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
