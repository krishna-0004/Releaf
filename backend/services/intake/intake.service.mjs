// services/intake/intake.service.mjs

import mongoose from "mongoose";
import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";
import MarketplaceListing from "../../models/marketplaceListing.model.mjs";

function createError(message, status = 400, code) {
  return Object.assign(new Error(message), {
    status,
    ...(code ? { code } : {}),
  });
}

function unauthorized(message = "Authentication required") {
  return createError(message, 401, "UNAUTHORIZED");
}

function forbidden(message = "Access denied") {
  return createError(message, 403, "FORBIDDEN");
}

function notFound(message = "Resource not found") {
  return createError(message, 404, "NOT_FOUND");
}

function conflict(message) {
  return createError(message, 409, "CONFLICT");
}

function getAuthUserId(auth) {
  return auth?.userId || auth?.sub || auth?._id || null;
}

async function requireOperationalUser({ auth, requiredRole }) {
  const userId = getAuthUserId(auth);

  if (!userId) throw unauthorized();

  const user = await User.findById(userId).select(
    ["_id", "role", "status", "profileCompleted"].join(" "),
  );

  if (!user) {
    throw unauthorized("Authenticated user no longer exists");
  }

  if (user.role !== requiredRole) {
    throw forbidden("You are not authorized for this action");
  }

  if (user.status !== "active") {
    throw forbidden("Your account is not active");
  }

  if (!user.profileCompleted) {
    throw forbidden("Complete your profile before submitting operational data");
  }

  return user;
}

function normalizeBatchNumber(value) {
  return value.trim().toUpperCase();
}

function normalizeDate(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

function calculateKgPerDay({ quantityTonnes, periodDays }) {
  const quantityKg = quantityTonnes * 1000;
  return quantityKg / periodDays;
}

function calculateFcoQuality({
  productType,
  ammoniacalNitrogenPercent,
  moisturePercent,
  sulphurPercent,
  freeAcidityPercent,
}) {
  if (productType !== "ammonium_sulphate") {
    return {
      applicable: false,
      status: "not_applicable",
      checks: [],
    };
  }

  const checks = [
    {
      field: "ammoniacalNitrogenPercent",
      rule: "minimum",
      threshold: 20.6,
      actual: ammoniacalNitrogenPercent,
      passed: ammoniacalNitrogenPercent >= 20.6,
    },
    {
      field: "moisturePercent",
      rule: "maximum",
      threshold: 1,
      actual: moisturePercent,
      passed: moisturePercent <= 1,
    },
    {
      field: "sulphurPercent",
      rule: "minimum",
      threshold: 23,
      actual: sulphurPercent,
      passed: sulphurPercent >= 23,
    },
  ];

  if (freeAcidityPercent != null) {
    checks.push({
      field: "freeAcidityPercent",
      rule: "recorded",
      actual: freeAcidityPercent,
      passed: true,
    });
  }

  const passed = checks.every((check) => check.passed);

  return {
    applicable: true,
    status: passed ? "passed" : "failed",
    checks,
  };
}

/* -------------------------------------------------------------------------- */
/* Recycler                                                                   */
/* -------------------------------------------------------------------------- */

export async function createRecyclerProductListing({ auth, input }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "recycler",
  });

  const batchNumber = normalizeBatchNumber(input.batchNumber);
  const availableQuantityKgPerDay = calculateKgPerDay({
    quantityTonnes: input.batchQuantityTonnes,
    periodDays: input.availabilityPeriodDays,
  });
  const offerPricePerKg = input.offerPricePerTonne / 1000;

  const session = await mongoose.startSession();
  let listing;
  let fcoQuality;

  try {
    await session.withTransaction(
      async () => {
        const duplicate = await MarketplaceListing.exists({
          listingType: "recycler_product",
          "productOffer.recyclerUserId": user._id,
          "productOffer.batchNumber": batchNumber,
        }).session(session);

        if (duplicate) {
          throw conflict(
            "A product listing already exists for this batch number",
          );
        }

        const coaDocument = await Document.findOne({
          _id: input.certificateOfAnalysisDocumentId,
          ownerId: user._id,
          entityType: "MarketplaceListing",
          entityId: null,
          type: "certificate_of_analysis",
          "extraction.status": "completed",
        }).session(session);

        if (!coaDocument) {
          throw notFound(
            "A completed unused Certificate of Analysis was not found",
          );
        }

        const extractedFields = coaDocument.extraction?.fields || {};

        if (extractedFields.batch_number) {
          const extractedBatchNumber = normalizeBatchNumber(
            extractedFields.batch_number,
          );

          if (extractedBatchNumber !== batchNumber) {
            throw createError(
              "Batch number does not match the Certificate of Analysis",
              400,
              "COA_BATCH_MISMATCH",
            );
          }
        }

        fcoQuality = calculateFcoQuality({
          productType: input.productType,
          ammoniacalNitrogenPercent: input.ammoniacalNitrogenPercent,
          moisturePercent: input.moisturePercent,
          sulphurPercent: input.sulphurPercent,
          freeAcidityPercent: input.freeAcidityPercent,
        });

        const created = await MarketplaceListing.create(
          [
            {
              listingType: "recycler_product",
              ownerId: user._id,
              status: "active",
              productOffer: {
                recyclerUserId: user._id,
                productType: input.productType,
                batchNumber,
                productionDate: normalizeDate(input.productionDate),
                availableQuantityKgPerDay,
                originalQuantityTonnes: input.batchQuantityTonnes,
                availabilityPeriodDays: input.availabilityPeriodDays,
                offerPricePerKg,
                originalPricePerTonne: input.offerPricePerTonne,
                certificateOfAnalysisDocumentId: coaDocument._id,
                quality: {
                  ammoniacalNitrogenPercent: input.ammoniacalNitrogenPercent,
                  moisturePercent: input.moisturePercent,
                  sulphurPercent: input.sulphurPercent,
                  freeAcidityPercent: input.freeAcidityPercent,
                  fcoStatus: fcoQuality.status,
                },
              },
            },
          ],
          { session },
        );

        listing = created[0];

        const claimResult = await Document.updateOne(
          {
            _id: coaDocument._id,
            ownerId: user._id,
            entityType: "MarketplaceListing",
            entityId: null,
            type: "certificate_of_analysis",
            "extraction.status": "completed",
          },
          {
            $set: {
              entityId: listing._id,
              "extraction.confirmedBy": user._id,
              "extraction.confirmedAt": new Date(),
            },
          },
          { session },
        );

        if (claimResult.modifiedCount !== 1) {
          throw conflict("Certificate of Analysis was already used");
        }
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      },
    );
  } catch (error) {
    if (error?.code === 11000) {
      throw conflict(
        "A duplicate Recycler batch or Certificate of Analysis already exists",
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }

  return {
    listing,
    fcoQuality,
  };
}

export async function getMyRecyclerProductListings({ auth, query }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "recycler",
  });

  const skip = (query.page - 1) * query.limit;
  const filter = {
    ownerId: user._id,
    listingType: "recycler_product",
  };

  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    MarketplaceListing.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Buyer                                                                      */
/* -------------------------------------------------------------------------- */

export async function createBuyerDemand({ auth, input }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "buyer",
  });

  const requiredQuantityKgPerDay = calculateKgPerDay({
    quantityTonnes: input.requiredQuantityTonnes,
    periodDays: input.requirementPeriodDays,
  });

  const targetPriceMinPerKg = input.targetPriceMinPerTonne / 1000;
  const targetPriceMaxPerKg = input.targetPriceMaxPerTonne / 1000;

  const location = input.deliveryLocation.location
    ? {
        type: "Point",
        coordinates: [
          input.deliveryLocation.location.longitude,
          input.deliveryLocation.location.latitude,
        ],
      }
    : undefined;

  return MarketplaceListing.create({
    listingType: "buyer_demand",
    ownerId: user._id,
    status: "active",
    demand: {
      buyerUserId: user._id,
      productType: input.productType,
      requirementType: input.requirementType,
      requiredQuantityKgPerDay,
      originalQuantityTonnes: input.requiredQuantityTonnes,
      requirementPeriodDays: input.requirementPeriodDays,
      minimumPurityPercent: input.minimumPurityPercent,
      targetPriceMinPerKg,
      targetPriceMaxPerKg,
      deliveryLocation: {
        line1: input.deliveryLocation.line1,
        line2: input.deliveryLocation.line2,
        city: input.deliveryLocation.city,
        district: input.deliveryLocation.district,
        state: input.deliveryLocation.state,
        pincode: input.deliveryLocation.pincode,
        country: input.deliveryLocation.country,
        ...(location ? { location } : {}),
      },
    },
  });
}

export async function getMyBuyerDemands({ auth, query }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "buyer",
  });

  const skip = (query.page - 1) * query.limit;
  const filter = {
    ownerId: user._id,
    listingType: "buyer_demand",
  };

  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean(),
    MarketplaceListing.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      pages: Math.ceil(total / query.limit),
    },
  };
}
