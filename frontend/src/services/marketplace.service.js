const STORAGE_KEY = "releaf_marketplace_demo_state_v2";

/* =========================================================
   USERS
========================================================= */

const INDUSTRY = {
  id: "6a9296637efdd50c3038b7bb",
  role: "industry",
  companyName: "M/s GreenDistill Bio-Refineries",
  contactPerson: "Prakash Patil",
  email: "krishnakadukar004@gmail.com",
  phone: "+919146238835",
  location: "Gokul Shirgaon, Kolhapur, Maharashtra",
  industryId: "IND-2B61222C93D8",
  sector: "Distilleries & Ethanol",
  pollutionCategory: "Red",
};

const RECYCLER = {
  id: "6a9296fa7efdd50c3038b7c9",
  role: "recycler",
  companyName: "M/s EnviroCycle Resource Recovery LLP",
  contactPerson: "Tejas Powar",
  email: "official.codewave@gmail.com",
  phone: "+919146874452",
  location: "Chakan Industrial Area Phase II, Maharashtra",

  recoveryTechnologies: [
    "ammonia_stripping",
    "composting",
    "anaerobic_digestion",
  ],

  processingCapacity: {
    value: 200,
    unit: "kld",
  },
};

const BUYER = {
  id: "6a951a58d9c6d0728c4c4703",
  role: "buyer",
  companyName: "M/s AgriGrow Fertilizer Solutions",
  contactPerson: "Buyer Representative",
  location: "Hatkanangale, Kolhapur, Maharashtra",
};

/* =========================================================
   INDUSTRY MEASUREMENTS
========================================================= */

const measurements = [
  {
    id: "6a951ba1d9c6d0728c4c4712",

    industryUserId: INDUSTRY.id,

    sourceDocumentId: "6a951b5ed9c6d0728c4c470e",

    sampleDate: "2026-08-26T00:00:00.000Z",

    sector: "distillery",

    readings: {
      ammoniacalN: 48.2,
      tkn: 100,
      ph: 5.5,
      effluentVolume: 250,
      effluentVolumeUnit: "kld",
    },

    laboratory: {
      name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
      nablAccredited: true,
    },

    score: {
      nitrogenMassKgPerDay: 12.05,

      complianceRatio: 0.964,

      marketValue: {
        estimatedGrossValuePerDayAfterSubsidy: {
          min: 180.75,
          max: 662.75,
        },
      },

      viabilityClass: "viable",

      productType: "ammonium_sulphate",
    },
  },

  {
    id: "6a951894d9c6d0728c4c46fa",

    industryUserId: INDUSTRY.id,

    sourceDocumentId: "6a951868d9c6d0728c4c46f9",

    sampleDate: "2026-08-12T00:00:00.000Z",

    sector: "distillery",

    readings: {
      ammoniacalN: 44.5,
      tkn: 50,
      ph: 7.42,
      effluentVolume: 200,
      effluentVolumeUnit: "kld",
    },

    laboratory: {
      name: "ENVIROCARE ANALYTICAL & TESTING SERVICES PVT. LTD.",
      nablAccredited: true,
    },

    score: {
      nitrogenMassKgPerDay: 8.9,

      complianceRatio: 0.89,

      marketValue: {
        estimatedGrossValuePerDayAfterSubsidy: {
          min: 133.5,
          max: 489.5,
        },
      },

      viabilityClass: "viable",

      productType: "ammonium_sulphate",
    },
  },
];

/* =========================================================
   RECYCLER PRODUCTS
========================================================= */

const recyclerProducts = [
  {
    id: "6a952783289e44d1ad75a197",

    listingId: "LST-82037305A200",

    listingType: "recycler_product",

    ownerId: RECYCLER.id,

    status: "active",

    validFrom: "2026-08-31T07:04:35.267Z",

    createdAt: "2026-08-31T07:04:35.268Z",

    updatedAt: "2026-08-31T07:04:35.268Z",

    productOffer: {
      recyclerUserId: RECYCLER.id,

      productType: "ammonium_sulphate",

      availableQuantityKgPerDay: 2500,

      originalQuantityTonnes: 25,

      availabilityPeriodDays: 10,

      offerPricePerKg: 4,

      originalPricePerTonne: 4000,

      productionDate: "2026-08-31T00:00:00.000Z",

      batchNumber: "EAS-26-AUG-B04",

      certificateOfAnalysisDocumentId: "6a952764289e44d1ad75a196",

      quality: {
        ammoniacalNitrogenPercent: 20.82,
        moisturePercent: 0.62,
        freeAcidityPercent: 0.019,
        sulphurPercent: 23.45,
        fcoStatus: "passed",
      },
    },
  },

  {
    id: "6a9657977fd1940a9a21109e",

    listingId: "LST-516C52E69DE0",

    listingType: "recycler_product",

    ownerId: RECYCLER.id,

    status: "active",

    validFrom: "2026-09-01T04:41:59.479Z",

    createdAt: "2026-09-01T04:41:59.487Z",

    updatedAt: "2026-09-01T04:41:59.487Z",

    productOffer: {
      recyclerUserId: RECYCLER.id,

      productType: "ammonium_sulphate",

      availableQuantityKgPerDay: 5000,

      originalQuantityTonnes: 30,

      availabilityPeriodDays: 6,

      offerPricePerKg: 5,

      originalPricePerTonne: 5000,

      productionDate: "2026-09-01T00:00:00.000Z",

      batchNumber: "EAS-26-AUG-B09",

      certificateOfAnalysisDocumentId: "6a9656f182c05d8648da3d45",

      quality: {
        ammoniacalNitrogenPercent: 20.95,
        moisturePercent: 0.48,
        freeAcidityPercent: 0.015,
        sulphurPercent: 23.6,
        fcoStatus: "passed",
      },
    },
  },
];

/* =========================================================
   BUYER DEMAND
========================================================= */

const buyerDemands = [
  {
    id: "6a9526b8289e44d1ad75a193",

    listingId: "LST-CCF767ED2DF9",

    listingType: "buyer_demand",

    ownerId: BUYER.id,

    status: "active",

    validFrom: "2026-08-31T07:01:12.451Z",

    createdAt: "2026-08-31T07:01:12.451Z",

    updatedAt: "2026-08-31T07:01:12.451Z",

    demand: {
      buyerUserId: BUYER.id,

      productType: "ammonium_sulphate",

      requirementType: "one_time",

      requiredQuantityKgPerDay: 1285.714286,

      originalQuantityTonnes: 9,

      requirementPeriodDays: 7,

      minimumPurityPercent: 85,

      targetPriceMinPerKg: 2,

      targetPriceMaxPerKg: 5,

      deliveryLocation: {
        addressLine: "Gat No. 104",

        city: "Hatkanangale",

        district: "Kolhapur",

        state: "Maharashtra",

        pincode: "416122",
      },
    },
  },
];

/* =========================================================
   INITIAL INDUSTRY LISTINGS
========================================================= */

const initialIndustryListings = [
  {
    id: "listing-6a951ba1d9c6d0728c4c4712",

    measurementId: "6a951ba1d9c6d0728c4c4712",

    status: "matched",

    createdAt: "2026-08-31T06:20:00.000Z",

    listing: {
      materialName: "Distillery nitrogen-rich effluent",
      productPotential: "Ammonium Sulphate",
    },

    match: {
      status: "matched",

      recyclerId: RECYCLER.id,

      recyclerName: RECYCLER.companyName,

      compatibility: {
        technology: "ammonia_stripping",
        technologyMatch: true,
        capacityKld: 200,
      },
    },
  },
];

/* =========================================================
   INITIAL DEALS
========================================================= */

const initialDeals = [
  {
    id: "deal-industry-listing-6a951ba1d9c6d0728c4c4712",

    dealType: "industry_recycler",

    listingId: "listing-6a951ba1d9c6d0728c4c4712",

    status: "pending_recycler",

    requestedAt: "2026-08-31T06:30:00.000Z",

    acceptedAt: null,
    declinedAt: null,
    cancelledAt: null,

    industry: clone(INDUSTRY),
    recycler: clone(RECYCLER),
    buyer: null,
  },

  {
    id: "deal-buyer-product-6a952783289e44d1ad75a197",

    dealType: "recycler_buyer",

    productListingId: "6a952783289e44d1ad75a197",

    buyerDemandId: "6a9526b8289e44d1ad75a193",

    status: "pending_recycler",

    requestedAt: "2026-08-31T07:10:00.000Z",

    acceptedAt: null,
    declinedAt: null,
    cancelledAt: null,

    industry: null,
    recycler: clone(RECYCLER),
    buyer: clone(BUYER),
  },
];

/* =========================================================
   HELPERS
========================================================= */

function wait(ms = 350) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getMeasurement(measurementId) {
  return measurements.find((item) => item.id === measurementId);
}

function formatMaterialName(measurement) {
  if (measurement?.sector === "distillery") {
    return "Distillery nitrogen-rich effluent";
  }

  return "Nitrogen-rich industrial effluent";
}

function formatProductType(productType) {
  if (productType === "ammonium_sulphate") {
    return "Ammonium Sulphate";
  }

  return productType || "Recovered Product";
}

/* =========================================================
   STORAGE
========================================================= */

const initialState = {
  industryListings: clone(initialIndustryListings),

  recyclerProducts: clone(recyclerProducts),

  buyerDemands: clone(buyerDemands),

  deals: clone(initialDeals),
};

function getStoredState() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      const state = clone(initialState);

      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(state),
      );

      return state;
    }

    const parsed = JSON.parse(stored);

    return {
      industryListings: Array.isArray(parsed?.industryListings)
        ? parsed.industryListings
        : clone(initialIndustryListings),

      recyclerProducts: Array.isArray(parsed?.recyclerProducts)
        ? parsed.recyclerProducts
        : clone(recyclerProducts),

      buyerDemands: Array.isArray(parsed?.buyerDemands)
        ? parsed.buyerDemands
        : clone(buyerDemands),

      deals: Array.isArray(parsed?.deals)
        ? parsed.deals
        : clone(initialDeals),
    };
  } catch {
    return clone(initialState);
  }
}

function saveState(state) {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(state),
  );

  window.dispatchEvent(
    new CustomEvent("releaf-marketplace-updated"),
  );
}

/* =========================================================
   MATCHING
========================================================= */

function createRecyclerMatch(measurement) {
  const productMatch =
    measurement?.score?.productType ===
    "ammonium_sulphate";

  const technologyMatch =
    RECYCLER.recoveryTechnologies.includes(
      "ammonia_stripping",
    );

  const matched =
    productMatch && technologyMatch;

  return {
    status: matched ? "matched" : "searching",

    recyclerId: matched
      ? RECYCLER.id
      : null,

    recyclerName: matched
      ? RECYCLER.companyName
      : null,

    compatibility: matched
      ? {
          technology: "ammonia_stripping",

          technologyMatch: true,

          capacityKld:
            RECYCLER.processingCapacity.value,
        }
      : null,
  };
}

function createBuyerMatch(product) {
  const offer = product?.productOffer;

  const demandRecord = buyerDemands.find(
    (item) =>
      item.status === "active" &&
      item.demand.productType ===
        offer?.productType,
  );

  if (!demandRecord) {
    return {
      status: "searching",
      buyerId: null,
      buyerName: null,
      demandId: null,
      compatibility: null,
    };
  }

  const quantityMatch =
    offer.availableQuantityKgPerDay >=
    demandRecord.demand.requiredQuantityKgPerDay;

  const priceMatch =
    offer.offerPricePerKg <=
    demandRecord.demand.targetPriceMaxPerKg;

  const purityMatch =
    offer.quality?.ammoniacalNitrogenPercent >= 0;

  const matched =
    quantityMatch &&
    priceMatch &&
    purityMatch;

  return {
    status: matched ? "matched" : "searching",

    buyerId: matched ? BUYER.id : null,

    buyerName: matched
      ? BUYER.companyName
      : null,

    demandId: matched
      ? demandRecord.id
      : null,

    compatibility: matched
      ? {
          productMatch: true,

          quantityMatch,

          priceMatch,

          purityMatch,

          buyerRequiredKgPerDay:
            demandRecord.demand
              .requiredQuantityKgPerDay,

          recyclerAvailableKgPerDay:
            offer.availableQuantityKgPerDay,

          buyerMaxPricePerKg:
            demandRecord.demand
              .targetPriceMaxPerKg,

          recyclerOfferPricePerKg:
            offer.offerPricePerKg,
        }
      : null,
  };
}

/* =========================================================
   LISTING HELPERS
========================================================= */

function getListingWithMeasurement(listing) {
  return {
    ...clone(listing),

    measurement: clone(
      getMeasurement(listing.measurementId),
    ),
  };
}

function findLatestDealForProduct(
  deals,
  productId,
) {
  return (
    deals
      .filter(
        (deal) =>
          deal.dealType ===
            "recycler_buyer" &&
          deal.productListingId ===
            productId,
      )
      .sort(
        (a, b) =>
          new Date(b.requestedAt) -
          new Date(a.requestedAt),
      )[0] || null
  );
}

/* =========================================================
   INDUSTRY MARKETPLACE
========================================================= */

export async function getIndustryMarketplaceData() {
  await wait();

  const state = getStoredState();

  return {
    industry: clone(INDUSTRY),

    recycler: clone(RECYCLER),

    measurements: clone(measurements),

    listings:
      state.industryListings.map(
        getListingWithMeasurement,
      ),

    deals: clone(state.deals),
  };
}

export async function createIndustryListing(
  measurementId,
) {
  await wait(450);

  const state = getStoredState();

  const measurement =
    getMeasurement(measurementId);

  if (!measurement) {
    throw new Error(
      "Measurement record was not found.",
    );
  }

  const alreadyListed =
    state.industryListings.some(
      (item) =>
        item.measurementId ===
        measurementId,
    );

  if (alreadyListed) {
    throw new Error(
      "This measurement is already published.",
    );
  }

  const match =
    createRecyclerMatch(measurement);

  const newListing = {
    id: `listing-${measurementId}`,

    measurementId,

    status: match.status,

    createdAt: new Date().toISOString(),

    listing: {
      materialName:
        formatMaterialName(measurement),

      productPotential:
        formatProductType(
          measurement.score?.productType,
        ),
    },

    match,
  };

  state.industryListings.unshift(
    newListing,
  );

  if (match.status === "matched") {
    state.deals.unshift({
      id: `deal-industry-${newListing.id}`,

      dealType: "industry_recycler",

      listingId: newListing.id,

      status: "pending_recycler",

      requestedAt:
        new Date().toISOString(),

      acceptedAt: null,
      declinedAt: null,
      cancelledAt: null,

      industry: clone(INDUSTRY),

      recycler: clone(RECYCLER),

      buyer: null,
    });
  }

  saveState(state);

  return getListingWithMeasurement(
    newListing,
  );
}

/* =========================================================
   REMOVE INDUSTRY LISTING
========================================================= */

export async function removeIndustryListing(
  listingId,
) {
  await wait(300);

  const state = getStoredState();

  /*
   * Check that the listing exists.
   */
  const listing =
    state.industryListings.find(
      (item) =>
        item.id === listingId,
    );

  if (!listing) {
    throw new Error(
      "Marketplace listing was not found.",
    );
  }

  /*
   * Always allow removal.
   *
   * Pending and accepted deals do not
   * block the listing from being removed.
   */
  state.industryListings =
    state.industryListings.filter(
      (item) =>
        item.id !== listingId,
    );

  /*
   * Remove all industry-recycler deals
   * connected to this listing.
   *
   * This prevents orphaned deals from
   * remaining in localStorage.
   */
  state.deals =
    state.deals.filter(
      (deal) =>
        !(
          deal.dealType ===
            "industry_recycler" &&
          deal.listingId === listingId
        ),
    );

  saveState(state);

  return state.industryListings.map(
    getListingWithMeasurement,
  );
}

/* =========================================================
   INDUSTRY DEAL REQUEST
========================================================= */

export async function createIndustryDealRequest(
  listingId,
) {
  await wait(450);

  const state = getStoredState();

  const listing =
    state.industryListings.find(
      (item) =>
        item.id === listingId,
    );

  if (!listing) {
    throw new Error(
      "Marketplace listing was not found.",
    );
  }

  if (
    listing.match?.status !==
    "matched"
  ) {
    throw new Error(
      "A compatible recycler has not been matched yet.",
    );
  }

  const existingDeal =
    state.deals.find(
      (deal) =>
        deal.dealType ===
          "industry_recycler" &&
        deal.listingId === listingId &&
        [
          "pending_recycler",
          "accepted",
        ].includes(deal.status),
    );

  if (existingDeal) {
    throw new Error(
      "There is already an active deal for this listing.",
    );
  }

  const newDeal = {
    id: `deal-industry-${listing.id}-${Date.now()}`,

    dealType: "industry_recycler",

    listingId: listing.id,

    status: "pending_recycler",

    requestedAt:
      new Date().toISOString(),

    acceptedAt: null,
    declinedAt: null,
    cancelledAt: null,

    industry: clone(INDUSTRY),

    recycler: clone(RECYCLER),

    buyer: null,
  };

  state.deals.unshift(newDeal);

  saveState(state);

  return clone(newDeal);
}

/* =========================================================
   RECYCLER MARKETPLACE
========================================================= */

export async function getRecyclerMarketplaceData() {
  await wait();

  const state = getStoredState();

  const industryMatches =
    state.industryListings
      .filter(
        (listing) =>
          listing.match?.recyclerId ===
          RECYCLER.id,
      )
      .map((listing) => {
        const deal =
          state.deals.find(
            (item) =>
              item.dealType ===
                "industry_recycler" &&
              item.listingId ===
                listing.id &&
              item.status !==
                "cancelled",
          );

        return {
          ...getListingWithMeasurement(
            listing,
          ),

          industry: clone(INDUSTRY),

          deal: deal
            ? clone(deal)
            : null,
        };
      });

  const productMatches =
    state.recyclerProducts.map(
      (product) => {
        const match =
          createBuyerMatch(product);

        const deal =
          findLatestDealForProduct(
            state.deals,
            product.id,
          );

        return {
          ...clone(product),

          match,

          buyer:
            match.status === "matched"
              ? clone(BUYER)
              : null,

          deal: deal
            ? clone(deal)
            : null,
        };
      },
    );

  return {
    recycler: clone(RECYCLER),

    industryMatches,

    productMatches,
  };
}

/* =========================================================
   BUYER MARKETPLACE
========================================================= */

export async function getBuyerMarketplaceData() {
  await wait();

  const state = getStoredState();

  const matchedProducts =
    state.recyclerProducts.map(
      (product) => {
        const match =
          createBuyerMatch(product);

        const deal =
          findLatestDealForProduct(
            state.deals,
            product.id,
          );

        return {
          ...clone(product),

          recycler: clone(RECYCLER),

          match,

          deal: deal
            ? clone(deal)
            : null,
        };
      },
    );

  /*
   * Buyer requests are derived from the
   * buyer's recycler_buyer deals.
   *
   * This keeps the response compatible with
   * BuyerMarketplace.jsx, which expects:
   *
   * data.buyerRequests
   */
  const buyerRequests =
    state.deals
      .filter(
        (deal) =>
          deal.dealType ===
            "recycler_buyer" &&
          deal.buyer?.id === BUYER.id,
      )
      .sort(
        (a, b) =>
          new Date(b.requestedAt) -
          new Date(a.requestedAt),
      )
      .map((deal) => {
        const product =
          state.recyclerProducts.find(
            (item) =>
              item.id ===
              deal.productListingId,
          );

        return {
          ...clone(deal),

          deal: clone(deal),

          recycler:
            clone(deal.recycler),

          buyer: clone(deal.buyer),

          productOffer:
            product
              ? clone(product.productOffer)
              : null,
        };
      });

  return {
    buyer: clone(BUYER),

    demands: clone(
      state.buyerDemands,
    ),

    matchedProducts,

    buyerRequests,
  };
}

/* =========================================================
   BUYER CREATE DEAL REQUEST
========================================================= */

export async function createBuyerDealRequest(
  productListingId,
  buyerDemandId,
) {
  await wait(450);

  const state = getStoredState();

  const product =
    state.recyclerProducts.find(
      (item) =>
        item.id ===
        productListingId,
    );

  if (!product) {
    throw new Error(
      "Product listing was not found.",
    );
  }

  const demand =
    state.buyerDemands.find(
      (item) =>
        item.id ===
        buyerDemandId,
    );

  if (!demand) {
    throw new Error(
      "Buyer demand was not found.",
    );
  }

  /*
   * Ensure the requested demand belongs
   * to the current buyer.
   */
  if (
    demand.demand?.buyerUserId !==
    BUYER.id
  ) {
    throw new Error(
      "This buyer demand does not belong to the current buyer.",
    );
  }

  const match =
    createBuyerMatch(product);

  if (
    match.status !== "matched"
  ) {
    throw new Error(
      "This product is not currently compatible with your demand.",
    );
  }

  /*
   * Prevent duplicate active requests
   * for the same product.
   */
  const activeDeal =
    state.deals.find(
      (deal) =>
        deal.dealType ===
          "recycler_buyer" &&
        deal.productListingId ===
          productListingId &&
        deal.buyer?.id === BUYER.id &&
        [
          "pending_recycler",
          "accepted",
        ].includes(deal.status),
    );

  if (activeDeal) {
    throw new Error(
      "An active deal request already exists for this product.",
    );
  }

  const newDeal = {
    id: `deal-buyer-${productListingId}-${Date.now()}`,

    dealType: "recycler_buyer",

    productListingId,

    buyerDemandId,

    status: "pending_recycler",

    requestedAt:
      new Date().toISOString(),

    acceptedAt: null,
    declinedAt: null,
    cancelledAt: null,

    industry: null,

    recycler: clone(RECYCLER),

    buyer: clone(BUYER),
  };

  state.deals.unshift(newDeal);

  saveState(state);

  return clone(newDeal);
}

/* =========================================================
   RECYCLER ACCEPT / DECLINE DEAL
========================================================= */

export async function updateRecyclerDealStatus(
  dealId,
  action,
) {
  await wait(400);

  const state = getStoredState();

  const deal =
    state.deals.find(
      (item) =>
        item.id === dealId,
    );

  if (!deal) {
    throw new Error(
      "Deal was not found.",
    );
  }

  if (
    deal.status !==
    "pending_recycler"
  ) {
    throw new Error(
      "This request has already been processed.",
    );
  }

  if (action === "accept") {
    deal.status = "accepted";

    deal.acceptedAt =
      new Date().toISOString();
  } else if (action === "decline") {
    deal.status = "declined";

    deal.declinedAt =
      new Date().toISOString();
  } else {
    throw new Error(
      "Invalid deal action.",
    );
  }

  saveState(state);

  return clone(deal);
}

/* =========================================================
   BUYER DEAL STATUS
========================================================= */

/*
 * This is the missing export that caused:
 *
 * Uncaught SyntaxError:
 * The requested module ... does not provide an
 * export named 'updateBuyerDealStatus'
 *
 * Buyer can cancel only their own recycler_buyer
 * request while it is still pending_recycler.
 */
export async function updateBuyerDealStatus(
  dealId,
  action,
) {
  await wait(350);

  const state = getStoredState();

  const deal =
    state.deals.find(
      (item) =>
        item.id === dealId,
    );

  if (!deal) {
    throw new Error(
      "Deal was not found.",
    );
  }

  /*
   * Only buyer-side deals can be changed
   * through this function.
   */
  if (
    deal.dealType !==
    "recycler_buyer"
  ) {
    throw new Error(
      "This deal cannot be updated by the buyer.",
    );
  }

  /*
   * Prevent one buyer from changing
   * another buyer's deal.
   */
  if (
    deal.buyer?.id !== BUYER.id
  ) {
    throw new Error(
      "You are not authorized to update this deal.",
    );
  }

  /*
   * Buyer can cancel while the request
   * is waiting for Recycler response.
   *
   * Once accepted/declined/cancelled,
   * the deal is immutable from buyer side.
   */
  if (
    deal.status !==
    "pending_recycler"
  ) {
    throw new Error(
      "Only pending requests can be cancelled by the buyer.",
    );
  }

  if (action !== "cancel") {
    throw new Error(
      "Invalid buyer deal action.",
    );
  }

  deal.status = "cancelled";

  deal.cancelledAt =
    new Date().toISOString();

  saveState(state);

  return clone(deal);
}

/* =========================================================
   CANCEL INDUSTRY DEAL
========================================================= */

export async function cancelIndustryDeal(
  dealId,
) {
  await wait(300);

  const state = getStoredState();

  const deal =
    state.deals.find(
      (item) =>
        item.id === dealId,
    );

  if (!deal) {
    throw new Error(
      "Deal was not found.",
    );
  }

  if (
    deal.status !==
    "pending_recycler"
  ) {
    throw new Error(
      "Only pending requests can be cancelled.",
    );
  }

  deal.status = "cancelled";

  deal.cancelledAt =
    new Date().toISOString();

  saveState(state);

  return clone(deal);
}

/* =========================================================
   DEAL LIST
========================================================= */

export async function getMarketplaceDeals(
  role,
) {
  await wait();

  const state = getStoredState();

  let deals = [
    ...state.deals,
  ];

  if (role === "industry") {
    deals = deals.filter(
      (deal) =>
        deal.industry?.id ===
        INDUSTRY.id,
    );
  }

  if (role === "recycler") {
    deals = deals.filter(
      (deal) =>
        deal.recycler?.id ===
        RECYCLER.id,
    );
  }

  if (role === "buyer") {
    deals = deals.filter(
      (deal) =>
        deal.buyer?.id ===
        BUYER.id,
    );
  }

  return clone(
    deals.sort(
      (a, b) =>
        new Date(b.requestedAt) -
        new Date(a.requestedAt),
    ),
  );
}