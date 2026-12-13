// routes/auth/auth.routes.mjs

import express from "express";
import passport from "../../utils/passport.mjs";
import rateLimit from "express-rate-limit";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import {
  beginGoogleOAuth,
  verifyGoogleOAuthState,
} from "../../utils/oauthState.mjs";
import {
  googleCallback,
  issueCsrfToken,
  refreshAccessToken,
  logout,
} from "../../controllers/auth/auth.controller.mjs";

const router = express.Router();

const frontendBaseUrl = (
  process.env.FRONTEND_URL || "http://localhost:5173"
).replace(/\/+$/, "");

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

const refreshLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many token refresh attempts. Please try again later.",
  },
});

const csrfLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many CSRF initialization requests. Please try again later.",
  },
});

router.get("/csrf", csrfLimiter, issueCsrfToken);

router.get("/google", authLimiter, beginGoogleOAuth, (req, res, next) => {
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
    state: req.oauthState,
  })(req, res, next);
});

router.get(
  "/google/callback",
  verifyGoogleOAuthState,
  passport.authenticate("google", {
    session: false,
    failureRedirect: `${frontendBaseUrl}/login?error=google_auth_failed`,
  }),
  googleCallback,
);

router.post("/refresh", refreshLimiter, csrfProtect, refreshAccessToken);

router.post("/logout", csrfProtect, logout);

export default router;
