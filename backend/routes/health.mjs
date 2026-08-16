// routes/health.mjs

import express from "express";
import { checkMongoHealth } from "../configs/db.mjs";

const router = express.Router();

router.get("/", (_req, res) => {
  const mongo = checkMongoHealth();

  res.status(mongo ? 200 : 503).json({
    success: mongo,
    status: mongo ? "ok" : "degraded",
    mongo,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

export default router;