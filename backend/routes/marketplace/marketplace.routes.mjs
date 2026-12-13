// routes/marketplace/marketplace.routes.mjs

import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.mjs";

import validate from "../../middlewares/validate.mjs";

import * as controller from "../../controllers/marketplace/marketplace.controller.mjs";

import {
  createIndustryWasteListingSchema,
  createRecyclerProcessingListingSchema,
  createRecyclerProductListingSchema,
  createBuyerDemandListingSchema,
  listingIdParamSchema,
  dealIdParamSchema,
  matchListingSchema,
  completeDealSchema,
  cancelDealSchema,
  updateDealStageSchema,
  listingQuerySchema,
} from "../../validators/marketplace/marketplace.validator.mjs";

const router = Router();

/* ========================================================================== */
/* AUTHENTICATION                                                             */
/* ========================================================================== */

router.use(requireAuth);

/* ========================================================================== */
/* LISTINGS                                                                   */
/* ========================================================================== */

router.post(
  "/industry/waste",
  validate(createIndustryWasteListingSchema),
  controller.createIndustryWasteListing,
);

router.post(
  "/recycler/processing",
  validate(createRecyclerProcessingListingSchema),
  controller.createRecyclerProcessingListing,
);

router.post(
  "/recycler/product",
  validate(createRecyclerProductListingSchema),
  controller.createRecyclerProductListing,
);

router.post(
  "/buyer/demand",
  validate(createBuyerDemandListingSchema),
  controller.createBuyerDemandListing,
);

router.get(
  "/listings",
  validate(listingQuerySchema),
  controller.getMarketplaceListings,
);

router.get(
  "/listings/me",
  validate(listingQuerySchema),
  controller.getMyListings,
);

/* ========================================================================== */
/* MATCHING                                                                   */
/* ========================================================================== */

/*
 * The matching endpoint is intentionally unified.
 *
 * The service determines whether the source listing is:
 *
 * industry_waste
 * OR
 * recycler_product
 *
 * and invokes the single matching engine accordingly.
 */
router.get(
  "/listings/:listingId/matches",
  validate(listingIdParamSchema),
  controller.getListingMatches,
);

/* ========================================================================== */
/* DEALS                                                                      */
/* ========================================================================== */

router.post("/deals", validate(matchListingSchema), controller.createDeal);

router.post(
  "/deals/:dealId/accept",
  validate(zodCompatibleDealIdSchema()),
  controller.acceptDeal,
);

router.patch(
  "/deals/:dealId/stage",
  validate(updateDealStageSchema),
  controller.updateDealStage,
);

router.post(
  "/deals/:dealId/complete",
  validate(completeDealSchema),
  controller.completeDeal,
);

router.post(
  "/deals/:dealId/cancel",
  validate(cancelDealSchema),
  controller.cancelDeal,
);

router.get("/deals/me", validate(listingQuerySchema), controller.getMyDeals);

/* ========================================================================== */
/* LOCAL SCHEMA HELPER                                                        */
/* ========================================================================== */

/*
 * The accept endpoint only needs dealId params.
 *
 * This helper keeps the route declaration explicit without
 * introducing another validator file.
 */
function zodCompatibleDealIdSchema() {
  return dealIdParamSchema;
}

export default router;
