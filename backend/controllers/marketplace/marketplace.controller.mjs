// controllers/marketplace/marketplace.controller.mjs

import * as marketplaceService from "../../services/marketplace/marketplace.service.mjs";

/* ========================================================================== */
/* LISTINGS                                                                   */
/* ========================================================================== */

export async function createIndustryWasteListing(req, res, next) {
  try {
    const listing = await marketplaceService.createIndustryWasteListing(
      req.user,
      req.body,
    );

    return res.status(201).json({
      success: true,

      data: listing,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createRecyclerProcessingListing(req, res, next) {
  try {
    const listing = await marketplaceService.createRecyclerProcessingListing(
      req.user,
      req.body,
    );

    return res.status(201).json({
      success: true,

      data: listing,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createRecyclerProductListing(req, res, next) {
  try {
    const listing = await marketplaceService.createRecyclerProductListing(
      req.user,
      req.body,
    );

    return res.status(201).json({
      success: true,

      data: listing,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createBuyerDemandListing(req, res, next) {
  try {
    const listing = await marketplaceService.createBuyerDemandListing(
      req.user,
      req.body,
    );

    return res.status(201).json({
      success: true,

      data: listing,
    });
  } catch (error) {
    return next(error);
  }
}

/* ========================================================================== */
/* LISTING QUERIES                                                            */
/* ========================================================================== */

export async function getMarketplaceListings(req, res, next) {
  try {
    const result = await marketplaceService.getMarketplaceListings(
      req.user,
      req.query,
    );

    return res.json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyListings(req, res, next) {
  try {
    const result = await marketplaceService.getMyListings(req.user, req.query);

    return res.json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/* ========================================================================== */
/* MATCHING                                                                   */
/* ========================================================================== */

export async function getListingMatches(req, res, next) {
  try {
    const result = await marketplaceService.getListingMatches(
      req.user,
      req.params.listingId,
    );

    return res.json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/* ========================================================================== */
/* DEALS                                                                      */
/* ========================================================================== */

export async function createDeal(req, res, next) {
  try {
    const deal = await marketplaceService.createDeal(req.user, req.body);

    return res.status(201).json({
      success: true,

      data: deal,
    });
  } catch (error) {
    return next(error);
  }
}

export async function acceptDeal(req, res, next) {
  try {
    const result = await marketplaceService.acceptDeal(
      req.user,
      req.params.dealId,
    );

    return res.json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateDealStage(req, res, next) {
  try {
    const deal = await marketplaceService.updateDealStage(
      req.user,
      req.params.dealId,
      req.body,
    );

    return res.json({
      success: true,

      data: deal,
    });
  } catch (error) {
    return next(error);
  }
}

export async function completeDeal(req, res, next) {
  try {
    const result = await marketplaceService.completeDeal(
      req.user,
      req.params.dealId,
      req.body,
    );

    return res.json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function cancelDeal(req, res, next) {
  try {
    const deal = await marketplaceService.cancelDeal(
      req.user,
      req.params.dealId,
      req.body,
    );

    return res.json({
      success: true,

      data: deal,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyDeals(req, res, next) {
  try {
    const result = await marketplaceService.getMyDeals(req.user, req.query);

    return res.json({
      success: true,

      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
