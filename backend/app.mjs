
// app.mjs
import express from "express";
import crypto from "node:crypto";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import compression from "compression";
import morgan from "morgan";
import passport from "passport";

import healthRouters from "./routes/health.mjs";

import errorHandler from "./middlewares/error.mjs";

import documentRoutes from "./routes/document/document.routes.mjs"
import registrationRoutes from "./routes/registration/registration.routes.mjs";
import authRoutes from "./routes/auth/auth.routes.mjs";
import adminRoutes from "./routes/admin/admin.routes.mjs";
import intakeRoutes from "./routes/intake/intake.routes.mjs";
import scoreRoutes from "./routes/score/score.routes.mjs";
import complianceRoutes from "./routes/compliance/compliance.routes.mjs";
import marketplaceRoutes from "./routes/marketplace/marketplace.routes.mjs";

import notificationRoutes from "./routes/notification/notification.routes.mjs";
import auditRoutes from "./routes/audit/audit.routes.mjs";

import "./utils/passport.mjs"

const app = express();

const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");

if (isProduction) {
  app.set("trust proxy", 1);
}

const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9._:-]{1,128}$/;

app.use((req, res, next) => {
  const incoming = req.headers["x-request-id"];
  const requestId =
    typeof incoming === "string" && SAFE_REQUEST_ID_REGEX.test(incoming.trim())
      ? incoming.trim()
      : crypto.randomUUID();
  req.id = requestId;
  res.setHeader("X-Request-ID", requestId);
  next();
});

// * Security
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: "cross-origin",
    },
  }),
);

const frontendUrl = process.env.FRONTEND_URL;

if (isProduction && !frontendUrl) {
  throw new Error("FRONTEND_URL must be configured in production");
}
app.use(
  cors({
    origin: frontendUrl || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
  }),
);

// * Request parsing

app.use(express.json({ limit: "200kb" }));
app.use(express.urlencoded({ extended: false, limit: "50kb" }));
app.use(cookieParser());
app.use(passport.initialize());

// * Genral Middleware
app.use(compression());

app.use(
  morgan(isProduction ? ":method :url :status :response-time ms" : "dev"),
);


//* rate limiting

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) =>
    req.path === "/health" || req.path.startsWith("/api/health"),
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use(globalLimiter);

// ROUTES
app.use("/health", healthRouters);
app.use("/api/health", healthRouters);

app.use("/api/documents", documentRoutes)
app.use("/api/registration", registrationRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/intake", intakeRoutes);
app.use("/api/scores", scoreRoutes);
app.use("/api/compliance",complianceRoutes);
app.use("/api/marketplace", marketplaceRoutes);

app.use("/api/notifications", notificationRoutes);
app.use("/api/audit-logs", auditRoutes);

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "ReLeaf API",
  });
});

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use(errorHandler);

export default app;

