// routes/intake/intake.routes.mjs

import express from "express";
import rateLimit from "express-rate-limit";

import { requireAuth, requireRole } from "../../middlewares/auth.mjs";

import { csrfProtect } from "../../middlewares/csrf.mjs";
import { validate } from "../../middlewares/validate.mjs";

import {
  industryMeasurementCreateSchema,
  industryMeasurementListQuerySchema,
  measurementIdParamsSchema,
  recyclerProductCreateSchema,
  recyclerProductListQuerySchema,
  listingIdParamsSchema,
  buyerDemandCreateSchema,
  buyerDemandListQuerySchema,
} from "../../validators/intake/intake.validator.mjs";

import {
  createIndustryMeasurement,
  getIndustryMeasurements,
  getIndustryMeasurementById,
  createRecyclerProduct,
  getRecyclerProducts,
  getRecyclerProductById,
  createBuyerDemandHandler,
  getBuyerDemands,
  getBuyerDemandById,
} from "../../controllers/intake/intake.controller.mjs";

const router = express.Router();

/* ========================================================================== */
/* Rate Limiter                                                                */
/* ========================================================================== */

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

/* ========================================================================== */
/* Industry Measurements                                                       */
/* ========================================================================== */

router.post(
  "/industry/measurements",
  createLimiter,
  requireAuth,
  requireRole("industry"),
  csrfProtect,

  validate({
    body: industryMeasurementCreateSchema,
  }),

  createIndustryMeasurement,
);

router.get(
  "/industry/measurements",
  requireAuth,
  requireRole("industry"),

  validate({
    query: industryMeasurementListQuerySchema,
  }),

  getIndustryMeasurements,
);

router.get(
  "/industry/measurements/:measurementId",
  requireAuth,
  requireRole("industry"),

  validate({
    params: measurementIdParamsSchema,
  }),

  getIndustryMeasurementById,
);

/* ========================================================================== */
/* Recycler Products                                                           */
/* ========================================================================== */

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

router.get(
  "/recycler/products/:listingId",
  requireAuth,
  requireRole("recycler"),

  validate({
    params: listingIdParamsSchema,
  }),

  getRecyclerProductById,
);

/* ========================================================================== */
/* Buyer Demands                                                               */
/* ========================================================================== */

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

router.get(
  "/buyer/demands/:listingId",
  requireAuth,
  requireRole("buyer"),

  validate({
    params: listingIdParamsSchema,
  }),

  getBuyerDemandById,
);

export default router;
