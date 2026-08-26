// controllers/intake/intake.controller.mjs

import {
  createRecyclerProductListing,
  getMyRecyclerProductListings,
  createBuyerDemand,
  getMyBuyerDemands,
} from "../../services/intake/intake.service.mjs";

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