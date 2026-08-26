// routes/intake/intake.routes.mjs

import express from "express";
import rateLimit from "express-rate-limit";
import { requireAuth, requireRole } from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import { validate } from "../../middlewares/validate.mjs";
import {
  recyclerProductCreateSchema,
  recyclerProductListQuerySchema,
  buyerDemandCreateSchema,
  buyerDemandListQuerySchema,
} from "../../validators/intake/intake.validator.mjs";
import {
  createRecyclerProduct,
  getRecyclerProducts,
  createBuyerDemandHandler,
  getBuyerDemands,
} from "../../controllers/intake/intake.controller.mjs";

const router = express.Router();

const createLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

router.post(
  "/recycler/products",
  createLimiter,
  requireAuth,
  requireRole("recycler"),
  csrfProtect,
  validate({
    body: recyclerProductCreateSchema,
  }),
  createRecyclerProduct,
);

router.get(
  "/recycler/products",
  requireAuth,
  requireRole("recycler"),
  validate({
    query: recyclerProductListQuerySchema,
  }),
  getRecyclerProducts,
);

router.post(
  "/buyer/demands",
  createLimiter,
  requireAuth,
  requireRole("buyer"),
  csrfProtect,
  validate({
    body: buyerDemandCreateSchema,
  }),
  createBuyerDemandHandler,
);

router.get(
  "/buyer/demands",
  requireAuth,
  requireRole("buyer"),
  validate({
    query: buyerDemandListQuerySchema,
  }),
  getBuyerDemands,
);

export default router;
