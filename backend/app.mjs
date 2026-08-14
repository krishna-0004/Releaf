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

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);


app.use(express.json({ limit: "200kb" }));
app.use(cookieParser());
app.use(compression());
app.use(mongoSanitize);

// app.use(passport.initialize());

app.use(morgan(":method :url :status :response-time ms"));


app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 100,
  })
);

// const apiLimiter = rateLimit({
//   windowMs: 60 * 1000,
//   max: 300, // relaxed
// });



// ROUTES
app.use("/api/health", healthRouters);


app.get("/", (_req, res) => {
  res.send("ReLeaf API");
});

app.use(errorHandler);

export default app;
