// controllers/intake/intake.controller.mjs
import {
  createIndustryMeasurementRecord,
  getMyIndustryMeasurements,
  getMyIndustryMeasurementById,
  createRecyclerProductListing,
  getMyRecyclerProductListings,
  getMyRecyclerProductListingById,
  createBuyerDemand,
  getMyBuyerDemands,
  getMyBuyerDemandById,
} from "../../services/intake/intake.service.mjs";

/* ========================================================================== */
/* Industry                                                                    */
/* ========================================================================== */

export async function createIndustryMeasurement(req, res, next) {
  try {
    const result = await createIndustryMeasurementRecord({
      auth: req.auth,
      input: req.validated.body,
    });

    return res.status(201).json({
      success: true,
      message: "Industry measurement created successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getIndustryMeasurements(req, res, next) {
  try {
    const result = await getMyIndustryMeasurements({
      auth: req.auth,
      query: req.validated.query,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getIndustryMeasurementById(req, res, next) {
  try {
    const result = await getMyIndustryMeasurementById({
      auth: req.auth,
      measurementId: req.validated.params.measurementId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/* ========================================================================== */
/* Recycler                                                                    */
/* ========================================================================== */

export async function createRecyclerProduct(req, res, next) {
  try {
    const result = await createRecyclerProductListing({
      auth: req.auth,
      input: req.validated.body,
    });

    return res.status(201).json({
      success: true,
      message: "Recycler product batch created successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRecyclerProducts(req, res, next) {
  try {
    const result = await getMyRecyclerProductListings({
      auth: req.auth,
      query: req.validated.query,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRecyclerProductById(req, res, next) {
  try {
    const result = await getMyRecyclerProductListingById({
      auth: req.auth,
      listingId: req.validated.params.listingId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/* ========================================================================== */
/* Buyer                                                                       */
/* ========================================================================== */

export async function createBuyerDemandHandler(req, res, next) {
  try {
    const result = await createBuyerDemand({
      auth: req.auth,
      input: req.validated.body,
    });

    return res.status(201).json({
      success: true,
      message: "Buyer demand created successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getBuyerDemands(req, res, next) {
  try {
    const result = await getMyBuyerDemands({
      auth: req.auth,
      query: req.validated.query,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getBuyerDemandById(req, res, next) {
  try {
    const result = await getMyBuyerDemandById({
      auth: req.auth,
      listingId: req.validated.params.listingId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
