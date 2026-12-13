// routes/registration/registration.routes.mjs

import express from "express";
import { validate } from "../../middlewares/validate.mjs";
import { requireRegistrationAuth } from "../../middlewares/registrationAuth.mjs";
import { requireRegistrationStatusAuth } from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import { AUTH_CONFIG } from "../../configs/auth.mjs";
import { csrfCookieOptions } from "../../utils/cookieOptions.mjs";
import { generateCsrfToken } from "../../utils/csrf.mjs";
import registrationSchema from "../../validators/registration/registration.validator.mjs";
import { resubmitSchema } from "../../validators/registration/resubmit.validator.mjs";
import { register } from "../../controllers/registration/registration.controller.mjs";
import { resubmit } from "../../controllers/registration/resubmit.controller.mjs";
import { getRegistrationStatus } from "../../controllers/registration/status.controller.mjs";

const router = express.Router();

router.get("/session", requireRegistrationAuth, (req, res) => {
  const existing = req.cookies?.[AUTH_CONFIG.csrfCookieName];
  const csrfToken =
    typeof existing === "string" && /^[a-f0-9]{32,128}$/i.test(existing)
      ? existing
      : generateCsrfToken();

  res.cookie(AUTH_CONFIG.csrfCookieName, csrfToken, csrfCookieOptions);

  return res.status(200).json({
    success: true,
    data: {
      csrfToken,
      registration: {
        provider: req.registrationAuth.provider,
        email: req.registrationAuth.email,
        name: req.registrationAuth.name,
        emailVerified: req.registrationAuth.emailVerified,
      },
    },
  });
});

router.get("/status", requireRegistrationAuth, getRegistrationStatus);

router.post(
  "/",
  requireRegistrationAuth,
  csrfProtect,
  validate({
    body: registrationSchema,
  }),
  register,
);

router.post(
  "/resubmit",
  requireRegistrationAuth,
  csrfProtect,
  validate({
    body: resubmitSchema,
  }),
  resubmit,
);

export default router;
