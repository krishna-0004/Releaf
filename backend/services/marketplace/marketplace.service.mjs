// services/marketplace/marketplace.service.mjs

import mongoose from "mongoose";

import MarketplaceListing from "../../models/marketplaceListing.model.mjs";
import Measurement from "../../models/measurement.model.mjs";
import Document from "../../models/document.model.mjs";
import Deal from "../../models/deal.model.mjs";
import User from "../../models/users.model.mjs";
import CreditLedger from "../../models/creditLedger.model.mjs";

import {
  findIndustryRecyclerMatches,
  findRecyclerBuyerMatches,
  getMatchingEngineVersion,
} from "./marketplaceMatching.service.mjs";

/* ========================================================================== */
/* CONSTANTS                                                                  */
/* ========================================================================== */

const ACTIVE_LISTING_STATUSES = ["active", "partially_matched"];

const DEAL_OPEN_STATUSES = ["pending", "active"];

const DEAL_CLOSED_STATUSES = ["completed", "cancelled", "failed"];

const RECOVERY_CREDIT_CALCULATION_VERSION = "recovery_credit_v1";

/* ========================================================================== */
/* ERROR HELPERS                                                              */
/* ========================================================================== */

function createError(message, statusCode = 400) {
  const error = new Error(message);

  error.statusCode = statusCode;

  return error;
}

/* ========================================================================== */
/* GENERAL HELPERS                                                            */
/* ========================================================================== */

function getUserId(user) {
  return user?._id ?? user?.id ?? user?.userId ?? user?.sub ?? null;
}

function normalizeObjectId(value) {
  return value == null ? null : String(value);
}

function assertPositiveFiniteQuantity(quantity, message) {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createError(message, 400);
  }
}

function round(value, decimals = 6) {
  if (!Number.isFinite(value)) {
    return value;
  }

  const factor = 10 ** decimals;

  return Math.round(value * factor) / factor;
}

function tonnesToKgPerDay(tonnes, days) {
  if (
    !Number.isFinite(tonnes) ||
    tonnes <= 0 ||
    !Number.isFinite(days) ||
    days <= 0
  ) {
    throw createError("Invalid quantity conversion parameters.", 400);
  }

  return (tonnes * 1000) / days;
}

function isListingCurrentlyValid(listing, now = new Date()) {
  if (!listing) {
    return false;
  }

  if (listing.validFrom) {
    const validFrom = new Date(listing.validFrom);

    if (!Number.isFinite(validFrom.getTime())) {
      return false;
    }

    if (validFrom > now) {
      return false;
    }
  }

  if (listing.validUntil) {
    const validUntil = new Date(listing.validUntil);

    if (!Number.isFinite(validUntil.getTime())) {
      return false;
    }

    if (validUntil <= now) {
      return false;
    }
  }

  return true;
}

function getListingQuantityPerDay(listing) {
  switch (listing?.listingType) {
    case "industry_waste":
      return listing.wasteOffer?.remainingQuantityKgPerDay ?? 0;

    case "recycler_processing":
      return listing.processingOffer?.remainingCapacityKgPerDay ?? 0;

    case "recycler_product":
      return listing.productOffer?.remainingQuantityKgPerDay ?? 0;

    case "buyer_demand":
      return listing.demand?.remainingQuantityKgPerDay ?? 0;

    default:
      return 0;
  }
}

function getRemainingField(listingType) {
  switch (listingType) {
    case "industry_waste":
      return "wasteOffer.remainingQuantityKgPerDay";

    case "recycler_processing":
      return "processingOffer.remainingCapacityKgPerDay";

    case "recycler_product":
      return "productOffer.remainingQuantityKgPerDay";

    case "buyer_demand":
      return "demand.remainingQuantityKgPerDay";

    default:
      throw createError("Unsupported marketplace listing type.", 400);
  }
}

function getDealReservedFields(deal) {
  if (deal.dealType === "industry_recycler") {
    return [
      {
        listingId: deal.sourceListingId,
        field: "wasteOffer.remainingQuantityKgPerDay",
      },
      {
        listingId: deal.targetListingId,
        field: "processingOffer.remainingCapacityKgPerDay",
      },
    ];
  }

  if (deal.dealType === "recycler_buyer") {
    return [
      {
        listingId: deal.sourceListingId,
        field: "productOffer.remainingQuantityKgPerDay",
      },
      {
        listingId: deal.targetListingId,
        field: "demand.remainingQuantityKgPerDay",
      },
    ];
  }

  throw createError("Unsupported deal type.", 400);
}

function getOriginalPhysicalQuantity(listing) {
  switch (listing?.listingType) {
    case "industry_waste":
      return listing.wasteOffer?.availableQuantityKgPerDay ?? null;

    case "recycler_product":
      return listing.productOffer?.availableQuantityKgPerDay ?? null;

    case "buyer_demand":
      return listing.demand?.requiredQuantityKgPerDay ?? null;

    /*
     * IMPORTANT:
     *
     * Recycler processing listings do not have an
     * immutable "original capacity" field in the existing model.
     *
     * Therefore we deliberately do NOT use the current remaining
     * capacity as an artificial upper bound.
     *
     * Reservation accounting guarantees that an active deal
     * restores exactly what it previously reserved.
     */
    case "recycler_processing":
      return null;

    default:
      return null;
  }
}

function getListingStatusFromRemaining(remainingQuantity, listing) {
  if (!Number.isFinite(remainingQuantity)) {
    return listing.status;
  }

  if (remainingQuantity <= 0) {
    return "matched";
  }

  if (listing.validUntil && new Date(listing.validUntil) <= new Date()) {
    return "expired";
  }

  if (listing.validFrom && new Date(listing.validFrom) > new Date()) {
    return "draft";
  }

  return "partially_matched";
}

/* ========================================================================== */
/* ACTIVE USER AUTHORIZATION                                                  */
/* ========================================================================== */

async function assertActiveUser(user, expectedRole = null, session = null) {
  const userId = getUserId(user);

  if (!userId) {
    throw createError("Authenticated user could not be identified.", 401);
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw createError("Authenticated user identity is invalid.", 401);
  }

  const query = User.findById(userId).select(
    "_id role status profileCompleted",
  );

  if (session) {
    query.session(session);
  }

  const dbUser = await query.lean();

  if (!dbUser) {
    throw createError("User account not found.", 401);
  }

  if (dbUser.status !== "active") {
    throw createError("Your account is not active.", 403);
  }

  if (!dbUser.profileCompleted) {
    throw createError(
      "Complete your profile before using marketplace features.",
      403,
    );
  }

  if (expectedRole && dbUser.role !== expectedRole) {
    throw createError("You are not authorized for this operation.", 403);
  }

  return dbUser;
}

/* ========================================================================== */
/* LISTING CREATION                                                           */
/* ========================================================================== */

export async function createIndustryWasteListing(user, data) {
  const dbUser = await assertActiveUser(user, "industry");

  const userId = dbUser._id;

  if (!mongoose.isValidObjectId(data.measurementId)) {
    throw createError("Invalid measurement ID.", 400);
  }

  const measurement = await Measurement.findOne({
    _id: data.measurementId,

    industryUserId: userId,

    scoreStatus: "completed",
  }).lean();

  if (!measurement) {
    throw createError("Completed measurement not found.", 404);
  }

  const availableQuantity = Number(measurement?.score?.nitrogenMassKgPerDay);

  if (!Number.isFinite(availableQuantity) || availableQuantity <= 0) {
    throw createError(
      "Measurement does not contain a valid marketplace quantity.",
      400,
    );
  }

  const wasteType = measurement.sector;

  if (
    ![
      "distillery",
      "textile",
      "dairy",
      "pharma",
      "sewage_stp",
      "other",
    ].includes(wasteType)
  ) {
    throw createError(
      "Measurement sector is not supported by the marketplace.",
      400,
    );
  }

  const existing = await MarketplaceListing.findOne({
    listingType: "industry_waste",

    "wasteOffer.measurementId": measurement._id,

    status: {
      $in: ["draft", "active", "partially_matched", "matched", "paused"],
    },
  }).lean();

  if (existing) {
    throw createError(
      "An active marketplace listing already exists for this measurement.",
      409,
    );
  }

  const score = measurement.score;

  const recoverableValue = score?.marketValue
    ? {
        min: score.marketValue.estimatedGrossValuePerDayAfterSubsidy?.min,

        max: score.marketValue.estimatedGrossValuePerDayAfterSubsidy?.max,

        confidenceTier:
          score.confidence?.recoverableValue ?? "illustrative_modelling",

        sourceMeasurementId: measurement._id,
      }
    : undefined;

  return MarketplaceListing.create({
    listingType: "industry_waste",

    ownerId: userId,

    status: "active",

    wasteOffer: {
      industryUserId: userId,

      measurementId: measurement._id,

      sector: measurement.sector,

      wasteType,

      availableQuantityKgPerDay: availableQuantity,

      remainingQuantityKgPerDay: availableQuantity,

      recoverableValue,

      segregationFlag: score?.segregationFlag ?? null,
    },
  });
}

export async function createRecyclerProcessingListing(user, data) {
  const dbUser = await assertActiveUser(user, "recycler");

  const userId = dbUser._id;

  const existing = await MarketplaceListing.findOne({
    listingType: "recycler_processing",

    ownerId: userId,

    status: {
      $in: ["active", "partially_matched", "matched"],
    },
  }).lean();

  if (existing) {
    throw createError("An active processing listing already exists.", 409);
  }

  assertPositiveFiniteQuantity(
    data.remainingCapacityKgPerDay,
    "Remaining processing capacity must be greater than zero.",
  );

  if (!Number.isFinite(data.offeredPricePerKg) || data.offeredPricePerKg < 0) {
    throw createError("Processing price is invalid.", 400);
  }

  return MarketplaceListing.create({
    listingType: "recycler_processing",

    ownerId: userId,

    status: "active",

    processingOffer: {
      recyclerUserId: userId,

      acceptedWasteTypes: data.acceptedWasteTypes,

      processingTechnologies: data.processingTechnologies,

      remainingCapacityKgPerDay: data.remainingCapacityKgPerDay,

      offeredPricePerKg: data.offeredPricePerKg,
    },
  });
}

export async function createRecyclerProductListing(user, data) {
  const dbUser = await assertActiveUser(user, "recycler");

  const userId = dbUser._id;

  const document = await Document.findOne({
    _id: data.certificateOfAnalysisDocumentId,

    ownerId: userId,
  }).lean();

  if (!document) {
    throw createError("Certificate of Analysis document not found.", 404);
  }

  const productionDate = new Date(data.productionDate);

  if (!Number.isFinite(productionDate.getTime())) {
    throw createError("Production date is invalid.", 400);
  }

  if (productionDate > new Date()) {
    throw createError("Production date cannot be in the future.", 400);
  }

  const availableQuantity = tonnesToKgPerDay(
    data.originalQuantityTonnes,
    data.availabilityPeriodDays,
  );

  assertPositiveFiniteQuantity(
    availableQuantity,
    "Product quantity must be greater than zero.",
  );

  return MarketplaceListing.create({
    listingType: "recycler_product",

    ownerId: userId,

    status: "active",

    productOffer: {
      recyclerUserId: userId,

      productType: data.productType,

      availableQuantityKgPerDay: availableQuantity,

      remainingQuantityKgPerDay: availableQuantity,

      originalQuantityTonnes: data.originalQuantityTonnes,

      availabilityPeriodDays: data.availabilityPeriodDays,

      offerPricePerKg: data.offerPricePerKg,

      originalPricePerTonne: data.originalPricePerTonne,

      productionDate,

      batchNumber: data.batchNumber,

      certificateOfAnalysisDocumentId: data.certificateOfAnalysisDocumentId,

      quality: data.quality,
    },
  });
}

export async function createBuyerDemandListing(user, data) {
  const dbUser = await assertActiveUser(user, "buyer");

  const userId = dbUser._id;

  const requiredQuantity = tonnesToKgPerDay(
    data.originalQuantityTonnes,
    data.requirementPeriodDays,
  );

  assertPositiveFiniteQuantity(
    requiredQuantity,
    "Buyer demand quantity must be greater than zero.",
  );

  return MarketplaceListing.create({
    listingType: "buyer_demand",

    ownerId: userId,

    status: "active",

    demand: {
      buyerUserId: userId,

      productType: data.productType,

      requirementType: data.requirementType,

      requiredQuantityKgPerDay: requiredQuantity,

      remainingQuantityKgPerDay: requiredQuantity,

      originalQuantityTonnes: data.originalQuantityTonnes,

      requirementPeriodDays: data.requirementPeriodDays,

      minimumPurityPercent: data.minimumPurityPercent,

      targetPriceMinPerKg: data.targetPriceMinPerKg,

      targetPriceMaxPerKg: data.targetPriceMaxPerKg,

      deliveryLocation: data.deliveryLocation,
    },
  });
}

/* ========================================================================== */
/* LISTINGS                                                                   */
/* ========================================================================== */

export async function getMarketplaceListings(user, query) {
  await assertActiveUser(user);

  const page = query.page;

  const limit = query.limit;

  const now = new Date();

  const filter = {
    status: {
      $in: ACTIVE_LISTING_STATUSES,
    },

    $and: [
      {
        $or: [
          {
            validFrom: {
              $exists: false,
            },
          },
          {
            validFrom: null,
          },
          {
            validFrom: {
              $lte: now,
            },
          },
        ],
      },

      {
        $or: [
          {
            validUntil: {
              $exists: false,
            },
          },
          {
            validUntil: null,
          },
          {
            validUntil: {
              $gt: now,
            },
          },
        ],
      },
    ],
  };

  if (query.productType) {
    filter.$and.push({
      $or: [
        {
          "productOffer.productType": query.productType,
        },
        {
          "demand.productType": query.productType,
        },
      ],
    });
  }

  if (query.wasteType) {
    filter.$and.push({
      "wasteOffer.wasteType": query.wasteType,
    });
  }

  if (query.listingType) {
    filter.listingType = query.listingType;
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter)
      .populate("ownerId", "company.name address.city address.state role")
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    MarketplaceListing.countDocuments(filter),
  ]);

  return {
    items,

    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1,
    },
  };
}

export async function getMyListings(user, query) {
  const dbUser = await assertActiveUser(user);

  const page = query.page;

  const limit = query.limit;

  const skip = (page - 1) * limit;

  const filter = {
    ownerId: dbUser._id,
  };

  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter)
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    MarketplaceListing.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function closeMarketplaceListing(user, listingId) {
  const dbUser = await assertActiveUser(user);

  if (!mongoose.isValidObjectId(listingId)) {
    throw createError("Invalid marketplace listing ID.", 400);
  }

  const listing = await MarketplaceListing.findOne({
    _id: listingId,
    ownerId: dbUser._id,
  });

  if (!listing) {
    throw createError("Marketplace listing not found.", 404);
  }

  const openDealExists = await Deal.exists({
    $or: [{ sourceListingId: listing._id }, { targetListingId: listing._id }],
    status: { $in: DEAL_OPEN_STATUSES },
  });

  if (openDealExists) {
    throw createError(
      "Close or cancel open deals on this listing before closing it.",
      409,
    );
  }

  listing.status = "closed";
  listing.closedAt = listing.closedAt || new Date();
  await listing.save();

  return listing;
}

/* ========================================================================== */
/* MATCHING                                                                   */
/* ========================================================================== */

export async function getListingMatches(user, listingId) {
  const dbUser = await assertActiveUser(user);

  if (!mongoose.isValidObjectId(listingId)) {
    throw createError("Invalid marketplace listing ID.", 400);
  }

  const listing = await MarketplaceListing.findOne({
    _id: listingId,

    ownerId: dbUser._id,

    status: {
      $in: ACTIVE_LISTING_STATUSES,
    },
  }).lean();

  if (!listing) {
    throw createError("Marketplace listing not found.", 404);
  }

  if (!isListingCurrentlyValid(listing)) {
    throw createError(
      "This marketplace listing has expired or is not yet active.",
      400,
    );
  }

  if (listing.listingType === "industry_waste") {
    return {
      matchingType: "industry_recycler",

      sourceListing: listing,

      matches: await findIndustryRecyclerMatches(listing),
    };
  }

  if (listing.listingType === "recycler_product") {
    return {
      matchingType: "recycler_buyer",

      sourceListing: listing,

      matches: await findRecyclerBuyerMatches(listing),
    };
  }

  throw createError(
    "This listing type cannot initiate marketplace matching.",
    400,
  );
}

/* ========================================================================== */
/* CREATE DEAL                                                                */
/* ========================================================================== */

export async function createDeal(user, data) {
  const dbUser = await assertActiveUser(user);

  const userId = dbUser._id;

  if (
    !mongoose.isValidObjectId(data.sourceListingId) ||
    !mongoose.isValidObjectId(data.targetListingId)
  ) {
    throw createError("Invalid marketplace listing ID.", 400);
  }

  if (
    normalizeObjectId(data.sourceListingId) ===
    normalizeObjectId(data.targetListingId)
  ) {
    throw createError("Source and target listings must be different.", 400);
  }

  assertPositiveFiniteQuantity(
    data.quantityKg,
    "Deal quantity must be greater than zero.",
  );

  if (!Number.isFinite(data.pricePerKg) || data.pricePerKg < 0) {
    throw createError("Deal price is invalid.", 400);
  }

  const session = await mongoose.startSession();

  try {
    let createdDeal;

    await session.withTransaction(async () => {
      const [source, target] = await Promise.all([
        MarketplaceListing.findById(data.sourceListingId).session(session),

        MarketplaceListing.findById(data.targetListingId).session(session),
      ]);

      if (!source || !target) {
        throw createError("Marketplace listing not found.", 404);
      }

      if (
        !isListingCurrentlyValid(source) ||
        !isListingCurrentlyValid(target)
      ) {
        throw createError(
          "One or both marketplace listings are expired or not yet valid.",
          400,
        );
      }

      if (
        !ACTIVE_LISTING_STATUSES.includes(source.status) ||
        !ACTIVE_LISTING_STATUSES.includes(target.status)
      ) {
        throw createError("Both marketplace listings must be available.", 400);
      }

      if (normalizeObjectId(source.ownerId) !== normalizeObjectId(userId)) {
        throw createError(
          "You can only create a deal from your own listing.",
          403,
        );
      }

      if (
        normalizeObjectId(source.ownerId) === normalizeObjectId(target.ownerId)
      ) {
        throw createError(
          "You cannot create a deal with your own listing.",
          400,
        );
      }

      let dealType;
      let seller;
      let buyer;
      let match;
      let materialType;
      let expectedPricePerKg;

      /* ------------------------------------------------------------------ */
      /* STAGE 1                                                           */
      /* ------------------------------------------------------------------ */

      if (
        source.listingType === "industry_waste" &&
        target.listingType === "recycler_processing"
      ) {
        if (data.dealType !== "industry_recycler") {
          throw createError(
            "Deal type does not match the selected marketplace listings.",
            400,
          );
        }

        const matches = await findIndustryRecyclerMatches(source.toObject());

        match = matches.find(
          (item) =>
            normalizeObjectId(item.listing?._id) ===
            normalizeObjectId(target._id),
        );

        if (!match) {
          throw createError(
            "The selected recycler is not compatible with this waste listing.",
            400,
          );
        }

        dealType = "industry_recycler";

        seller = {
          userId: source.ownerId,
          role: "industry",
        };

        buyer = {
          userId: target.ownerId,
          role: "recycler",
        };

        materialType = source.wasteOffer.wasteType;

        expectedPricePerKg = target.processingOffer?.offeredPricePerKg;
      } else if (

      /* ------------------------------------------------------------------ */
      /* STAGE 2                                                           */
      /* ------------------------------------------------------------------ */
        source.listingType === "recycler_product" &&
        target.listingType === "buyer_demand"
      ) {
        if (data.dealType !== "recycler_buyer") {
          throw createError(
            "Deal type does not match the selected marketplace listings.",
            400,
          );
        }

        const matches = await findRecyclerBuyerMatches(source.toObject());

        match = matches.find(
          (item) =>
            normalizeObjectId(item.listing?._id) ===
            normalizeObjectId(target._id),
        );

        if (!match) {
          throw createError(
            "The selected buyer requirement is not compatible with this product listing.",
            400,
          );
        }

        dealType = "recycler_buyer";

        seller = {
          userId: source.ownerId,
          role: "recycler",
        };

        buyer = {
          userId: target.ownerId,
          role: "buyer",
        };

        materialType = source.productOffer.productType;

        expectedPricePerKg = source.productOffer?.offerPricePerKg;
      } else {
        throw createError("Invalid marketplace listing combination.", 400);
      }

      /* ------------------------------------------------------------------ */
      /* QUANTITY                                                           */
      /* ------------------------------------------------------------------ */

      const sourceAvailable = getListingQuantityPerDay(source);

      const targetAvailable = getListingQuantityPerDay(target);

      const maximumQuantity = Math.min(sourceAvailable, targetAvailable);

      if (!Number.isFinite(maximumQuantity) || maximumQuantity <= 0) {
        throw createError(
          "No quantity is currently available for this match.",
          409,
        );
      }

      if (data.quantityKg > maximumQuantity) {
        throw createError(
          "Requested quantity exceeds the remaining quantity or capacity available for this match.",
          400,
        );
      }

      /* ------------------------------------------------------------------ */
      /* PRICE                                                              */
      /* ------------------------------------------------------------------ */

      if (!Number.isFinite(expectedPricePerKg) || expectedPricePerKg < 0) {
        throw createError(
          "The marketplace listing does not contain a valid seller price.",
          400,
        );
      }

      /*
       * Client-provided price is only a confirmation value.
       *
       * Server-side marketplace price remains authoritative.
       */
      if (Math.abs(data.pricePerKg - expectedPricePerKg) > 0.000001) {
        throw createError(
          `Deal price must match the marketplace offer of ₹${expectedPricePerKg}/kg.`,
          409,
        );
      }

      const totalAmount = round(data.quantityKg * expectedPricePerKg, 2);

      if (!Number.isFinite(totalAmount) || totalAmount < 0) {
        throw createError("Unable to calculate a valid deal amount.", 400);
      }

      /* ------------------------------------------------------------------ */
      /* DUPLICATE ACTIVE/PENDING DEAL                                      */
      /* ------------------------------------------------------------------ */

      const duplicate = await Deal.findOne({
        dealType,

        sourceListingId: source._id,

        targetListingId: target._id,

        status: {
          $in: DEAL_OPEN_STATUSES,
        },
      })
        .session(session)
        .lean();

      if (duplicate) {
        throw createError(
          "An active or pending deal already exists for this marketplace match.",
          409,
        );
      }

      /* ------------------------------------------------------------------ */
      /* CREATE                                                              */
      /* ------------------------------------------------------------------ */

      try {
        const deals = await Deal.create(
          [
            {
              dealType,

              seller,

              buyer,

              sourceListingId: source._id,

              targetListingId: target._id,

              matching: {
                matchingType: dealType,

                matchingScore: match.matchingScore,

                criteria: match.criteria,

                engineVersion: getMatchingEngineVersion(),

                matchedAt: new Date(),
              },

              commercial: {
                quantityKg: data.quantityKg,

                pricePerKg: expectedPricePerKg,

                totalAmount,

                currency: "INR",

                materialType,
              },

              stage: "matched",

              status: "pending",
            },
          ],
          {
            session,
          },
        );

        createdDeal = deals[0];
      } catch (error) {
        if (error?.code === 11000) {
          throw createError(
            "An active or pending deal already exists for this marketplace match.",
            409,
          );
        }

        throw error;
      }
    });

    return createdDeal;
  } finally {
    await session.endSession();
  }
}

/* ========================================================================== */
/* ACCEPT DEAL                                                                */
/* ========================================================================== */

export async function acceptDeal(user, dealId) {
  const dbUser = await assertActiveUser(user);

  const userId = dbUser._id;

  if (!mongoose.isValidObjectId(dealId)) {
    throw createError("Invalid deal ID.", 400);
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const deal = await Deal.findById(dealId).session(session);

      if (!deal) {
        throw createError("Deal not found.", 404);
      }

      if (deal.status !== "pending") {
        throw createError("This deal is no longer awaiting acceptance.", 400);
      }

      const isSeller =
        normalizeObjectId(deal.seller.userId) === normalizeObjectId(userId);

      const isBuyer =
        normalizeObjectId(deal.buyer.userId) === normalizeObjectId(userId);

      if (!isSeller && !isBuyer) {
        throw createError("You are not a party to this deal.", 403);
      }

      const now = new Date();

      let alreadyAccepted = false;

      if (isSeller) {
        if (deal.acceptance?.sellerAcceptedAt) {
          alreadyAccepted = true;
        } else {
          deal.acceptance = deal.acceptance || {};

          deal.acceptance.sellerAcceptedAt = now;
        }
      }

      if (isBuyer) {
        if (deal.acceptance?.buyerAcceptedAt) {
          alreadyAccepted = true;
        } else {
          deal.acceptance = deal.acceptance || {};

          deal.acceptance.buyerAcceptedAt = now;
        }
      }

      const bothAccepted =
        Boolean(deal.acceptance?.sellerAcceptedAt) &&
        Boolean(deal.acceptance?.buyerAcceptedAt);

      if (!bothAccepted) {
        await deal.save({
          session,
        });

        result = {
          deal,

          fullyConfirmed: false,

          alreadyAccepted,
        };

        return;
      }

      /*
       * Both parties accepted.
       *
       * Reservation occurs atomically here.
       */
      await reserveListingQuantity(deal, session);

      deal.status = "active";

      deal.stage = "accepted";

      deal.timeline = deal.timeline || {};

      deal.timeline.acceptedAt = now;

      await deal.save({
        session,
      });

      await refreshDealListingStatuses(deal, session);

      result = {
        deal,

        fullyConfirmed: true,

        alreadyAccepted,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

/* ========================================================================== */
/* RESERVE QUANTITY                                                           */
/* ========================================================================== */

async function reserveListingQuantity(deal, session) {
  const quantity = deal.commercial.quantityKg;

  assertPositiveFiniteQuantity(
    quantity,
    "Deal quantity must be greater than zero.",
  );

  const reservations = getDealReservedFields(deal);

  /*
   * Important:
   *
   * We reserve each side using an atomic conditional
   * update.
   *
   * If another transaction consumes the quantity first,
   * modifiedCount becomes 0 and the whole transaction
   * rolls back.
   */
  for (const reservation of reservations) {
    const result = await MarketplaceListing.updateOne(
      {
        _id: reservation.listingId,

        status: {
          $in: ACTIVE_LISTING_STATUSES,
        },

        [reservation.field]: {
          $gte: quantity,
        },
      },
      {
        $inc: {
          [reservation.field]: -quantity,
        },
      },
      {
        session,
      },
    );

    if (result.modifiedCount !== 1) {
      throw createError(
        "Listing quantity or capacity changed before the deal was accepted.",
        409,
      );
    }
  }
}

/* ========================================================================== */
/* RELEASE RESERVED QUANTITY                                                  */
/* ========================================================================== */

async function releaseListingQuantity(deal, quantityToRelease, session) {
  if (!Number.isFinite(quantityToRelease) || quantityToRelease <= 0) {
    return;
  }

  const reservations = getDealReservedFields(deal);

  for (const reservation of reservations) {
    const listing = await MarketplaceListing.findById(
      reservation.listingId,
    ).session(session);

    if (!listing) {
      throw createError(
        "Marketplace listing not found while restoring quantity.",
        404,
      );
    }

    const current = getListingQuantityPerDay(listing);

    if (!Number.isFinite(current)) {
      throw createError("Marketplace listing quantity is invalid.", 409);
    }

    /*
     * For immutable physical quantities we can verify
     * against the model's original amount.
     *
     * Recycler processing capacity intentionally has no
     * immutable original capacity in the current model,
     * so we do not compare it against the current value.
     */
    const originalMaximum = getOriginalPhysicalQuantity(listing);

    if (
      Number.isFinite(originalMaximum) &&
      current + quantityToRelease > originalMaximum
    ) {
      throw createError(
        "Marketplace quantity restoration would exceed the original listing quantity.",
        409,
      );
    }

    const result = await MarketplaceListing.updateOne(
      {
        _id: reservation.listingId,
      },
      {
        $inc: {
          [reservation.field]: quantityToRelease,
        },
      },
      {
        session,
      },
    );

    if (result.modifiedCount !== 1) {
      throw createError("Unable to restore marketplace quantity.", 409);
    }
  }
}

/* ========================================================================== */
/* REFRESH LISTING STATUS                                                     */
/* ========================================================================== */

async function refreshDealListingStatuses(deal, session) {
  const listings = await MarketplaceListing.find({
    _id: {
      $in: [deal.sourceListingId, deal.targetListingId],
    },
  }).session(session);

  for (const listing of listings) {
    const now = new Date();

    if (listing.validUntil && new Date(listing.validUntil) <= now) {
      if (listing.status !== "expired") {
        listing.status = "expired";

        listing.closedAt = listing.closedAt || now;

        await listing.save({
          session,
        });
      }

      continue;
    }

    if (listing.validFrom && new Date(listing.validFrom) > now) {
      continue;
    }

    const remaining = getListingQuantityPerDay(listing);

    const nextStatus = getListingStatusFromRemaining(remaining, listing);

    if (listing.status !== nextStatus) {
      listing.status = nextStatus;

      await listing.save({
        session,
      });
    }
  }
}

/* ========================================================================== */
/* DEAL STAGES                                                                */
/* ========================================================================== */

const STAGE_TRANSITIONS = Object.freeze({
  industry_recycler: Object.freeze({
    accepted: ["processing"],
  }),

  recycler_buyer: Object.freeze({
    accepted: ["dispatched"],

    dispatched: ["delivered"],
  }),
});

function getStageActorRole(deal, stage) {
  /*
   * Seller advances the operational stage.
   */
  if (stage === "processing") {
    return "seller";
  }

  if (stage === "dispatched") {
    return "seller";
  }

  if (stage === "delivered") {
    return "seller";
  }

  return null;
}

export async function updateDealStage(user, dealId, data) {
  const dbUser = await assertActiveUser(user);

  const userId = dbUser._id;

  if (!mongoose.isValidObjectId(dealId)) {
    throw createError("Invalid deal ID.", 400);
  }

  const deal = await Deal.findById(dealId);

  if (!deal) {
    throw createError("Deal not found.", 404);
  }

  if (deal.status !== "active") {
    throw createError("Only active deals can be updated.", 400);
  }

  const isSeller =
    normalizeObjectId(deal.seller.userId) === normalizeObjectId(userId);

  if (!isSeller) {
    throw createError("Only the seller can update this deal stage.", 403);
  }

  const allowed = STAGE_TRANSITIONS[deal.dealType]?.[deal.stage] || [];

  if (!allowed.includes(data.stage)) {
    throw createError("Invalid deal stage transition.", 400);
  }

  const expectedActor = getStageActorRole(deal, data.stage);

  if (expectedActor === "seller" && !isSeller) {
    throw createError(
      "Only the seller can perform this stage transition.",
      403,
    );
  }

  const now = new Date();

  deal.stage = data.stage;

  deal.timeline = deal.timeline || {};

  if (data.stage === "processing") {
    deal.timeline.processingStartedAt = now;
  }

  if (data.stage === "dispatched") {
    deal.timeline.dispatchedAt = now;
  }

  if (data.stage === "delivered") {
    deal.timeline.deliveredAt = now;
  }

  await deal.save();

  return deal;
}

/* ========================================================================== */
/* RECOVERY CREDIT                                                            */
/* ========================================================================== */

async function issueRecoveryCreditForDeal({
  deal,
  completedQuantityKg,
  performedBy,
  session,
}) {
  /*
   * Only Industry -> Recycler creates Recovery Credit.
   *
   * Module 9:
   * 1 Recovery Credit = 1 kg nitrogen actually recovered.
   */
  if (deal.dealType !== "industry_recycler" || completedQuantityKg <= 0) {
    return null;
  }

  const quantity = round(completedQuantityKg, 6);

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createError("Recovery Credit quantity is invalid.", 400);
  }

  const idempotencyKey = `DEAL:${deal._id.toString()}:RECOVERY_CREDIT`;

  const existing = await CreditLedger.findOne({
    idempotencyKey,
  })
    .session(session)
    .lean();

  if (existing) {
    return existing;
  }

  try {
    const entries = await CreditLedger.create(
      [
        {
          idempotencyKey,

          userId: deal.seller.userId,

          creditType: "recovery_credit",

          operation: "issue",

          direction: "increase",

          quantity,

          source: {
            type: "Deal",

            id: deal._id,
          },

          description:
            "Recovery Credit issued automatically from a completed Industry-to-Recycler marketplace deal.",

          performedBy,

          calculation: {
            version: RECOVERY_CREDIT_CALCULATION_VERSION,

            calculatedAt: new Date(),
          },

          occurredAt: new Date(),
        },
      ],
      {
        session,
      },
    );

    return entries[0];
  } catch (error) {
    /*
     * Unique idempotency protection handles concurrent
     * issuance attempts.
     */
    if (error?.code === 11000) {
      const existing = await CreditLedger.findOne({
        idempotencyKey,
      })
        .session(session)
        .lean();

      if (existing) {
        return existing;
      }
    }

    throw error;
  }
}

/* ========================================================================== */
/* COMPLETE DEAL                                                              */
/* ========================================================================== */

export async function completeDeal(user, dealId, data) {
  const dbUser = await assertActiveUser(user);

  const userId = dbUser._id;

  assertPositiveFiniteQuantity(
    data.completedQuantityKg,
    "Completed quantity must be greater than zero.",
  );

  if (!mongoose.isValidObjectId(dealId)) {
    throw createError("Invalid deal ID.", 400);
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const deal = await Deal.findById(dealId).session(session);

      if (!deal) {
        throw createError("Deal not found.", 404);
      }

      const isSeller =
        normalizeObjectId(deal.seller.userId) === normalizeObjectId(userId);

      const isBuyer =
        normalizeObjectId(deal.buyer.userId) === normalizeObjectId(userId);

      if (!isSeller && !isBuyer) {
        throw createError("You are not a party to this deal.", 403);
      }

      /*
       * Completion authority is directional:
       *
       * Industry -> Recycler:
       *   Recycler confirms completion.
       *
       * Recycler -> Buyer:
       *   Buyer confirms completion/delivery.
       */
      const completionRole =
        deal.dealType === "industry_recycler" ? "recycler" : "buyer";

      const canComplete =
        completionRole === "recycler"
          ? isBuyer && deal.buyer.role === "recycler"
          : isBuyer && deal.buyer.role === "buyer";

      if (!canComplete) {
        throw createError(
          `Only the ${completionRole} can confirm completion of this deal.`,
          403,
        );
      }

      /*
       * Idempotent retry protection.
       *
       * A completed deal cannot be completed again.
       */
      if (deal.status === "completed") {
        throw createError("This deal has already been completed.", 409);
      }

      if (deal.status !== "active") {
        throw createError("Only active deals can be completed.", 400);
      }

      const requiredStage =
        deal.dealType === "industry_recycler" ? "processing" : "delivered";

      if (deal.stage !== requiredStage) {
        throw createError("The deal is not ready for completion.", 400);
      }

      const agreedQuantity = deal.commercial.quantityKg;

      const completedQuantity = data.completedQuantityKg;

      if (completedQuantity > agreedQuantity) {
        throw createError(
          "Completed quantity cannot exceed the agreed deal quantity.",
          400,
        );
      }

      const unusedQuantity = agreedQuantity - completedQuantity;

      const now = new Date();

      /*
       * Only the unused portion is returned.
       *
       * The completed portion remains consumed.
       */
      if (unusedQuantity > 0) {
        await releaseListingQuantity(deal, unusedQuantity, session);
      }

      deal.stage = "completed";

      deal.status = "completed";

      deal.timeline = deal.timeline || {};

      deal.timeline.completedAt = now;

      deal.completion = {
        completedQuantityKg: completedQuantity,

        completionNotes: data.completionNotes,

        completedBy: userId,

        recordedAt: now,
      };

      await deal.save({
        session,
      });

      await refreshDealListingStatuses(deal, session);

      const recoveryCredit = await issueRecoveryCreditForDeal({
        deal,

        completedQuantityKg: completedQuantity,

        performedBy: userId,

        session,
      });

      result = {
        deal,

        recoveryCredit,
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

/* ========================================================================== */
/* CANCEL DEAL                                                                */
/* ========================================================================== */

export async function cancelDeal(user, dealId, data) {
  const dbUser = await assertActiveUser(user);

  const userId = dbUser._id;

  if (!mongoose.isValidObjectId(dealId)) {
    throw createError("Invalid deal ID.", 400);
  }

  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const deal = await Deal.findById(dealId).session(session);

      if (!deal) {
        throw createError("Deal not found.", 404);
      }

      const isSeller =
        normalizeObjectId(deal.seller.userId) === normalizeObjectId(userId);

      const isBuyer =
        normalizeObjectId(deal.buyer.userId) === normalizeObjectId(userId);

      if (!isSeller && !isBuyer) {
        throw createError("You are not a party to this deal.", 403);
      }

      if (DEAL_CLOSED_STATUSES.includes(deal.status)) {
        throw createError("This deal can no longer be cancelled.", 400);
      }

      /*
       * Pending deals have not reserved quantity.
       *
       * Active deals have reserved quantity and must
       * release the full reservation.
       */
      const wasActive = deal.status === "active";

      if (wasActive) {
        await releaseListingQuantity(deal, deal.commercial.quantityKg, session);
      }

      deal.status = "cancelled";

      deal.closure = {
        reason: data.reason,

        closedBy: userId,

        closedAt: new Date(),
      };

      await deal.save({
        session,
      });

      if (wasActive) {
        await refreshDealListingStatuses(deal, session);
      }

      result = deal;
    });

    return result;
  } finally {
    await session.endSession();
  }
}

/* ========================================================================== */
/* MY DEALS                                                                   */
/* ========================================================================== */

export async function getMyDeals(user, query) {
  const dbUser = await assertActiveUser(user);

  const page = query.page;

  const limit = query.limit;

  const skip = (page - 1) * limit;

  const filter = {
    $or: [
      {
        "seller.userId": dbUser._id,
      },
      {
        "buyer.userId": dbUser._id,
      },
    ],
  };

  /*
   * The existing validator may not expose these filters yet,
   * but supporting them here is safe and keeps the service
   * ready for the expanded query schema.
   */
  if (query.status) {
    filter.status = query.status;
  }

  if (query.dealType) {
    filter.dealType = query.dealType;
  }

  const [items, total] = await Promise.all([
    Deal.find(filter)
      .populate("seller.userId", "company.name address.city address.state role")
      .populate("buyer.userId", "company.name address.city address.state role")
      .populate("sourceListingId", "listingId listingType status")
      .populate("targetListingId", "listingId listingType status")
      .sort({
        updatedAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    Deal.countDocuments(filter),
  ]);

  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);

  return {
    items,

    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

/* ========================================================================== */
/* OPTIONAL ALIASES                                                           */
/* ========================================================================== */

/*
 * These aliases make the service compatible with both the current
 * controller naming and the newer Module 7 naming used elsewhere
 * in the project.
 *
 * They do not change the models or route behavior.
 */

export const createMarketplaceDeal = createDeal;

export const confirmMarketplaceDeal = acceptDeal;

export const completeMarketplaceDeal = completeDeal;

export const getMyMarketplaceDeals = getMyDeals;
