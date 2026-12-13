// routes/marketplace/marketplace.routes.mjs

import { Router } from "express";

import { requireAuth } from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import { validate } from "../../middlewares/validate.mjs";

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
  csrfProtect,
  validate(createIndustryWasteListingSchema),
  controller.createIndustryWasteListing,
);

router.post(
  "/recycler/processing",
  csrfProtect,
  validate(createRecyclerProcessingListingSchema),
  controller.createRecyclerProcessingListing,
);

router.post(
  "/recycler/product",
  csrfProtect,
  validate(createRecyclerProductListingSchema),
  controller.createRecyclerProductListing,
);

router.post(
  "/buyer/demand",
  csrfProtect,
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

router.patch(
  "/listings/:listingId/close",
  csrfProtect,
  validate(listingIdParamSchema),
  controller.closeMarketplaceListing,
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

router.post(
  "/deals",
  csrfProtect,
  validate(matchListingSchema),
  controller.createDeal,
);

router.post(
  "/deals/:dealId/accept",
  csrfProtect,
  validate(zodCompatibleDealIdSchema()),
  controller.acceptDeal,
);

router.patch(
  "/deals/:dealId/stage",
  csrfProtect,
  validate(updateDealStageSchema),
  controller.updateDealStage,
);

router.post(
  "/deals/:dealId/complete",
  csrfProtect,
  validate(completeDealSchema),
  controller.completeDeal,
);

router.post(
  "/deals/:dealId/cancel",
  csrfProtect,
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
