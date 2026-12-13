// services/marketplace/marketplaceMatching.service.mjs

import MarketplaceListing from "../../models/marketplaceListing.model.mjs";

/* ========================================================================== */
/* CONSTANTS                                                                  */
/* ========================================================================== */

const ENGINE_VERSION = "marketplace_matching_v5";

const ACTIVE_STATUSES = Object.freeze(["active", "partially_matched"]);

const WASTE_TYPES = Object.freeze([
  "distillery",
  "textile",
  "dairy",
  "pharma",
  "sewage_stp",
  "other",
]);

const PRODUCT_TYPES = Object.freeze(["ammonium_sulphate", "cbg", "fom"]);

/*
 * Explicit technology compatibility.
 *
 * "other" is intentionally NOT a wildcard.
 *
 * sewage_stp is currently excluded from marketplace matching
 * because Module 7 does not define a compatible recovery path
 * for that stream.
 */
const TECHNOLOGY_WASTE_MAP = Object.freeze({
  ammonia_stripping: new Set(["distillery", "textile", "dairy", "pharma"]),

  anaerobic_digestion: new Set(["distillery", "dairy"]),

  composting: new Set(["other"]),

  other: new Set(),
});

/*
 * Stage 1:
 *
 * Hard filters:
 *   - compatible waste type
 *   - compatible technology
 *   - sufficient capacity
 *   - textile segregation not blocked
 *
 * Ranking:
 *   - price competitiveness: 70%
 *   - capacity fit: 30%
 *
 * There is no Industry-side target processing price in
 * the current model, so Stage 1 price scoring is relative
 * to the valid candidate set.
 *
 * Stage 2:
 *
 * Hard filters:
 *   - exact product type
 *   - sufficient quantity
 *
 * Ranking:
 *   - buyer price fit: 70%
 *   - quantity fit: 30%
 */

/* ========================================================================== */
/* HELPERS                                                                    */
/* ========================================================================== */

function roundScore(value, decimals = 2) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  const factor = 10 ** decimals;

  return Math.round(Math.max(0, Math.min(100, value)) * factor) / factor;
}

function isFinitePositive(value) {
  return Number.isFinite(value) && value > 0;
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

function buildValidityFilter(now = new Date()) {
  return {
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
}

function getQuantityFitRatio(available, required) {
  if (
    !Number.isFinite(available) ||
    !Number.isFinite(required) ||
    required <= 0
  ) {
    return 0;
  }

  /*
   * Exactly enough capacity/quantity = 100.
   * Additional excess does not increase the score.
   */
  return Math.min(available / required, 1);
}

function getProductPurity(productOffer) {
  const purity = productOffer?.quality?.ammoniacalNitrogenPercent;

  return Number.isFinite(purity) ? purity : null;
}

function hasTechnologyForWaste(processingOffer, wasteType) {
  if (!processingOffer) {
    return false;
  }

  const technologies = Array.isArray(processingOffer.processingTechnologies)
    ? processingOffer.processingTechnologies
    : [];

  return technologies.some((technology) => {
    const supportedWasteTypes = TECHNOLOGY_WASTE_MAP[technology];

    return (
      supportedWasteTypes instanceof Set && supportedWasteTypes.has(wasteType)
    );
  });
}

function calculateRelativeStage1PriceScores(candidates) {
  const prices = candidates
    .map((candidate) => candidate.processingOffer?.offeredPricePerKg)
    .filter((price) => Number.isFinite(price) && price >= 0);

  const scores = new Map();

  if (!prices.length) {
    return scores;
  }

  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);

  for (const candidate of candidates) {
    const price = candidate.processingOffer?.offeredPricePerKg;

    if (!Number.isFinite(price) || price < 0) {
      scores.set(String(candidate._id), 0);

      continue;
    }

    if (maxPrice === minPrice) {
      scores.set(String(candidate._id), 100);

      continue;
    }

    /*
     * Cheapest valid candidate = 100.
     * Most expensive valid candidate = 0.
     */
    const score = ((maxPrice - price) / (maxPrice - minPrice)) * 100;

    scores.set(String(candidate._id), roundScore(score));
  }

  return scores;
}

function calculateStage2PriceFit(price, minPrice, maxPrice) {
  if (
    !Number.isFinite(price) ||
    !Number.isFinite(minPrice) ||
    !Number.isFinite(maxPrice) ||
    minPrice < 0 ||
    maxPrice < minPrice
  ) {
    return 0;
  }

  if (price >= minPrice && price <= maxPrice) {
    return 100;
  }

  /*
   * Outside the buyer range, score by distance
   * from the nearest range boundary.
   *
   * This is ranking only.
   */
  if (price < minPrice) {
    const difference = minPrice - price;

    return Math.max(0, 100 * (1 - difference / Math.max(minPrice, 1)));
  }

  const difference = price - maxPrice;

  return Math.max(0, 100 * (1 - difference / Math.max(maxPrice, 1)));
}

function buildStage1Explanation({
  wasteType,
  capacity,
  requiredQuantity,
  offeredPrice,
}) {
  return (
    `Matched because the recycler accepts ${wasteType} waste, ` +
    `has compatible processing technology, and has sufficient ` +
    `remaining capacity (${capacity} kg/day) for the required ` +
    `quantity (${requiredQuantity} kg/day). ` +
    `The ranking uses relative recycler price competitiveness ` +
    `and capacity fit. ` +
    `Recycler processing price: ₹${offeredPrice}/kg.`
  );
}

function buildStage2Explanation({
  productType,
  availableQuantity,
  requiredQuantity,
  offerPrice,
  minPrice,
  maxPrice,
  priceMatched,
}) {
  if (priceMatched) {
    return (
      `Matched because the product type is ${productType}, ` +
      `available quantity (${availableQuantity} kg/day) is ` +
      `sufficient for the buyer requirement (${requiredQuantity} kg/day), ` +
      `and the offer price of ₹${offerPrice}/kg is within ` +
      `the buyer's target range of ₹${minPrice}–₹${maxPrice}/kg.`
    );
  }

  return (
    `Matched because the product type is ${productType} and ` +
    `available quantity (${availableQuantity} kg/day) is sufficient ` +
    `for the buyer requirement (${requiredQuantity} kg/day). ` +
    `The offer price of ₹${offerPrice}/kg is outside the buyer's ` +
    `target range of ₹${minPrice}–₹${maxPrice}/kg, so price fit ` +
    `reduces the ranking score instead of rejecting the match.`
  );
}

/* ========================================================================== */
/* STAGE 1 - INDUSTRY -> RECYCLER                                             */
/* ========================================================================== */

export async function findIndustryRecyclerMatches(industryListing) {
  const wasteOffer = industryListing?.wasteOffer;

  if (!wasteOffer || !isFinitePositive(wasteOffer.remainingQuantityKgPerDay)) {
    return [];
  }

  const wasteType = wasteOffer.wasteType;

  if (!WASTE_TYPES.includes(wasteType)) {
    return [];
  }

  /*
   * sewage_stp currently has no defined
   * compatible recovery technology.
   */
  if (wasteType === "sewage_stp") {
    return [];
  }

  /*
   * Textile waste is blocked when the measurement
   * explicitly says segregation is required.
   */
  const segregationBlocked =
    wasteType === "textile" && wasteOffer.segregationFlag === true;

  if (segregationBlocked) {
    return [];
  }

  const requiredQuantity = wasteOffer.remainingQuantityKgPerDay;

  const now = new Date();

  /*
   * IMPORTANT:
   *
   * This query applies all database-level hard filters.
   * The remaining technology check is deterministic and
   * performed in memory.
   *
   * This means one database query serves the entire
   * Stage 1 candidate set.
   */
  const recyclers = await MarketplaceListing.find({
    listingType: "recycler_processing",

    status: {
      $in: ACTIVE_STATUSES,
    },

    ...buildValidityFilter(now),

    "processingOffer.acceptedWasteTypes": wasteType,

    "processingOffer.remainingCapacityKgPerDay": {
      $gte: requiredQuantity,
    },
  })
    .populate("ownerId", "company.name address.city address.state role")
    .select(
      [
        "_id",
        "listingId",
        "ownerId",
        "status",
        "validFrom",
        "validUntil",
        "processingOffer",
        "createdAt",
        "updatedAt",
      ].join(" "),
    )
    .lean();

  if (!recyclers.length) {
    return [];
  }

  const validRecyclers = recyclers.filter((recycler) =>
    isListingCurrentlyValid(recycler, now),
  );

  const priceScores = calculateRelativeStage1PriceScores(validRecyclers);

  const results = [];

  for (const recycler of validRecyclers) {
    const processingOffer = recycler.processingOffer;

    if (!processingOffer) {
      continue;
    }

    const technologyMatched = hasTechnologyForWaste(processingOffer, wasteType);

    if (!technologyMatched) {
      continue;
    }

    const capacity = processingOffer.remainingCapacityKgPerDay;

    const capacityMatched =
      Number.isFinite(capacity) && capacity >= requiredQuantity;

    if (!capacityMatched) {
      continue;
    }

    const quantityFit = getQuantityFitRatio(capacity, requiredQuantity);

    const priceFit = priceScores.get(String(recycler._id)) ?? 0;

    /*
     * SINGLE SOURCE OF TRUTH:
     *
     * Stage 1 score =
     *   70% price
     *   30% capacity fit
     */
    const score = priceFit * 0.7 + quantityFit * 100 * 0.3;

    results.push({
      listing: recycler,

      matchingScore: roundScore(score),

      ranking: {
        score: roundScore(score),

        priceFit: roundScore(priceFit),

        quantityFit: roundScore(quantityFit * 100),

        offeredPricePerKg: processingOffer.offeredPricePerKg,

        rankingMethod: "price_competitiveness_70_capacity_fit_30",
      },

      criteria: {
        wasteTypeMatched: true,

        productTypeMatched: null,

        quantityMatched: true,

        purityMatched: null,

        capacityMatched: true,

        priceMatched: null,

        locationMatched: null,

        technologyMatched: true,

        segregationBlocked: false,
      },

      explanation: buildStage1Explanation({
        wasteType,

        capacity,

        requiredQuantity,

        offeredPrice: processingOffer.offeredPricePerKg,
      }),
    });
  }

  return results.sort((a, b) => {
    if (b.matchingScore !== a.matchingScore) {
      return b.matchingScore - a.matchingScore;
    }

    const aPrice = a.ranking?.offeredPricePerKg ?? Number.POSITIVE_INFINITY;

    const bPrice = b.ranking?.offeredPricePerKg ?? Number.POSITIVE_INFINITY;

    if (aPrice !== bPrice) {
      return aPrice - bPrice;
    }

    const aCapacity =
      a.listing?.processingOffer?.remainingCapacityKgPerDay ?? 0;

    const bCapacity =
      b.listing?.processingOffer?.remainingCapacityKgPerDay ?? 0;

    if (aCapacity !== bCapacity) {
      return aCapacity - bCapacity;
    }

    return String(a.listing._id).localeCompare(String(b.listing._id));
  });
}

/* ========================================================================== */
/* STAGE 2 - RECYCLER -> BUYER                                                */
/* ========================================================================== */

export async function findRecyclerBuyerMatches(productListing) {
  const productOffer = productListing?.productOffer;

  if (
    !productOffer ||
    !isFinitePositive(productOffer.remainingQuantityKgPerDay)
  ) {
    return [];
  }

  const productType = productOffer.productType;

  if (!PRODUCT_TYPES.includes(productType)) {
    return [];
  }

  const availableQuantity = productOffer.remainingQuantityKgPerDay;

  const now = new Date();

  /*
   * One candidate query for all buyers.
   *
   * No per-buyer database query is performed.
   */
  const buyers = await MarketplaceListing.find({
    listingType: "buyer_demand",

    status: {
      $in: ACTIVE_STATUSES,
    },

    ...buildValidityFilter(now),

    "demand.productType": productType,

    "demand.remainingQuantityKgPerDay": {
      $gt: 0,
    },
  })
    .populate("ownerId", "company.name address.city address.state role")
    .select(
      [
        "_id",
        "listingId",
        "ownerId",
        "status",
        "validFrom",
        "validUntil",
        "demand",
        "createdAt",
        "updatedAt",
      ].join(" "),
    )
    .lean();

  if (!buyers.length) {
    return [];
  }

  const purity = getProductPurity(productOffer);

  const results = [];

  for (const buyer of buyers) {
    const demand = buyer.demand;

    if (!demand) {
      continue;
    }

    if (!isListingCurrentlyValid(buyer, now)) {
      continue;
    }

    /*
     * HARD FILTER #1:
     * exact product type.
     */
    if (demand.productType !== productType) {
      continue;
    }

    /*
     * HARD FILTER #2:
     * sufficient quantity.
     */
    const requiredQuantity = demand.remainingQuantityKgPerDay;

    if (
      !Number.isFinite(requiredQuantity) ||
      requiredQuantity <= 0 ||
      availableQuantity < requiredQuantity
    ) {
      continue;
    }

    /*
     * Purity is intentionally a ranking/criteria
     * field and not a hard Stage 2 filter.
     */
    const purityMatched =
      demand.minimumPurityPercent == null
        ? true
        : purity != null && purity >= demand.minimumPurityPercent;

    const priceFit = calculateStage2PriceFit(
      productOffer.offerPricePerKg,

      demand.targetPriceMinPerKg,

      demand.targetPriceMaxPerKg,
    );

    const quantityFit = getQuantityFitRatio(
      availableQuantity,
      requiredQuantity,
    );

    /*
     * SINGLE SOURCE OF TRUTH:
     *
     * Stage 2 score =
     *   70% price fit
     *   30% quantity fit
     */
    const score = priceFit * 0.7 + quantityFit * 100 * 0.3;

    const priceMatched =
      Number.isFinite(productOffer.offerPricePerKg) &&
      productOffer.offerPricePerKg >= demand.targetPriceMinPerKg &&
      productOffer.offerPricePerKg <= demand.targetPriceMaxPerKg;

    results.push({
      listing: buyer,

      matchingScore: roundScore(score),

      ranking: {
        score: roundScore(score),

        priceFit: roundScore(priceFit),

        quantityFit: roundScore(quantityFit * 100),

        offerPricePerKg: productOffer.offerPricePerKg,

        targetPriceMinPerKg: demand.targetPriceMinPerKg,

        targetPriceMaxPerKg: demand.targetPriceMaxPerKg,

        rankingMethod: "price_fit_70_quantity_fit_30",
      },

      criteria: {
        wasteTypeMatched: null,

        productTypeMatched: true,

        quantityMatched: true,

        purityMatched,

        capacityMatched: null,

        priceMatched,

        locationMatched: null,

        technologyMatched: null,

        segregationBlocked: false,
      },

      explanation: buildStage2Explanation({
        productType,

        availableQuantity,

        requiredQuantity,

        offerPrice: productOffer.offerPricePerKg,

        minPrice: demand.targetPriceMinPerKg,

        maxPrice: demand.targetPriceMaxPerKg,

        priceMatched,
      }),
    });
  }

  return results.sort((a, b) => {
    if (b.matchingScore !== a.matchingScore) {
      return b.matchingScore - a.matchingScore;
    }

    const aPrice = a.ranking?.offerPricePerKg ?? Number.POSITIVE_INFINITY;

    const bPrice = b.ranking?.offerPricePerKg ?? Number.POSITIVE_INFINITY;

    if (aPrice !== bPrice) {
      return aPrice - bPrice;
    }

    return String(a.listing._id).localeCompare(String(b.listing._id));
  });
}

/* ========================================================================== */
/* ENGINE VERSION                                                             */
/* ========================================================================== */

export function getMatchingEngineVersion() {
  return ENGINE_VERSION;
}
