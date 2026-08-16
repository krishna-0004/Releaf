// app.mjs
import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import compression from "compression";
import morgan from "morgan";
// import passport from "passport";

import healthRouters from "./routes/health.mjs";

import mongoSanitize from "./middlewares/mongoSanitize.mjs";
import errorHandler from "./middlewares/error.mjs";

// import "./utils/passport.mjs"
const app = express();

const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");

if (isProduction) {
  app.set("trust proxy", 1);
}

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

// * Genral Middleware
app.use(compression());
app.use(mongoSanitize);

app.use(
  morgan(isProduction ? ":method :url :status :response-time ms" : "dev"),
);

// app.use(passport.initialize());

//* rate limiting

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: (req) => req.path.startsWith("/api/health"),
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use(globalLimiter);

// ROUTES
app.use("/api/health", healthRouters);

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
