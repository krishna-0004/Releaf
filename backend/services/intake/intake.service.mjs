// backend/services/intake/intake.service.mjs
import mongoose from "mongoose";

import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";
import Measurement from "../../models/measurement.model.mjs";
import MarketplaceListing from "../../models/marketplaceListing.model.mjs";
import {
  calculateAndPersistMeasurementScore,
  markMeasurementScoreFailed,
} from "../score/score.service.mjs";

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

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

function normalizeString(value) {
  if (value === undefined || value === null) {
    return undefined;
  }

  const normalized = String(value).trim();

  return normalized || undefined;
}

function normalizeBatchNumber(value) {
  const normalized = normalizeString(value);

  if (!normalized) {
    throw createError("Batch number is required", 400, "INVALID_BATCH_NUMBER");
  }

  return normalized.toUpperCase();
}

function normalizeDate(value) {
  if (!value) {
    throw createError("Date is required", 400, "INVALID_DATE");
  }

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw createError("Invalid date", 400, "INVALID_DATE");
    }

    return value;
  }

  const normalized = String(value).trim();

  const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;

  const date = dateOnlyPattern.test(normalized)
    ? new Date(`${normalized}T00:00:00.000Z`)
    : new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    throw createError("Invalid date", 400, "INVALID_DATE");
  }

  return date;
}

function normalizeDateRange({ from, to, field = "date" }) {
  const filter = {};

  if (from !== undefined) {
    filter.$gte = normalizeDate(from);
  }

  if (to !== undefined) {
    const endDate = normalizeDate(to);

    if (/^\d{4}-\d{2}-\d{2}$/.test(String(to).trim())) {
      endDate.setUTCHours(23, 59, 59, 999);
    }

    filter.$lte = endDate;
  }

  if (
    filter.$gte &&
    filter.$lte &&
    filter.$gte.getTime() > filter.$lte.getTime()
  ) {
    throw createError(
      `${field} "from" date cannot be after "to" date`,
      400,
      "INVALID_DATE_RANGE",
    );
  }

  return Object.keys(filter).length ? filter : undefined;
}

function normalizeNumber(value, field, { min, max } = {}) {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw createError(`${field} must be a valid number`, 400, "INVALID_NUMBER");
  }

  if (min !== undefined && number < min) {
    throw createError(
      `${field} must be greater than or equal to ${min}`,
      400,
      "INVALID_NUMBER",
    );
  }

  if (max !== undefined && number > max) {
    throw createError(
      `${field} must be less than or equal to ${max}`,
      400,
      "INVALID_NUMBER",
    );
  }

  return number;
}

function calculateKgPerDay({ quantityTonnes, periodDays }) {
  const quantity = normalizeNumber(quantityTonnes, "Quantity", {
    min: Number.EPSILON,
  });

  const days = normalizeNumber(periodDays, "Period", {
    min: 1,
  });

  if (quantity === undefined || quantity <= 0) {
    throw createError(
      "Quantity must be greater than zero",
      400,
      "INVALID_QUANTITY",
    );
  }

  if (days === undefined || days <= 0) {
    throw createError(
      "Period must be greater than zero",
      400,
      "INVALID_PERIOD",
    );
  }

  return Number(((quantity * 1000) / days).toFixed(6));
}

function buildPagination(query = {}) {
  const page = Math.max(Number(query.page) || 1, 1);

  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

function buildPaginationResponse({ page, limit, total }) {
  const pages = total > 0 ? Math.ceil(total / limit) : 0;

  return {
    page,
    limit,
    total,
    pages,
    hasNextPage: pages > 0 && page < pages,
    hasPreviousPage: page > 1 && total > 0,
  };
}

function buildSort(query = {}, defaultSort = { createdAt: -1, _id: -1 }) {
  const sortBy = normalizeString(query.sortBy);
  const sortOrder = String(query.sortOrder || "desc").toLowerCase();

  const direction = sortOrder === "asc" ? 1 : -1;

  if (!sortBy) {
    return defaultSort;
  }

  const allowedSortFields = {
    createdAt: "createdAt",
    updatedAt: "updatedAt",
    sampleDate: "sampleDate",
    validFrom: "validFrom",
    productionDate: "productOffer.productionDate",
    offerPrice: "productOffer.offerPricePerKg",
    quantity: "productOffer.availableQuantityKgPerDay",
    targetPriceMin: "demand.targetPriceMinPerKg",
    targetPriceMax: "demand.targetPriceMaxPerKg",
    requiredQuantity: "demand.requiredQuantityKgPerDay",
  };

  const field = allowedSortFields[sortBy];

  if (!field) {
    return defaultSort;
  }

  return {
    [field]: direction,
    _id: direction,
  };
}

function buildRegexSearch(value) {
  const normalized = normalizeString(value);

  if (!normalized) {
    return undefined;
  }

  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return new RegExp(escaped, "i");
}

async function requireOperationalUser({ auth, requiredRole }) {
  const userId = getAuthUserId(auth);

  if (!userId) {
    throw unauthorized();
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw unauthorized("Invalid authentication identity");
  }

  const user = await User.findById(userId)
    .select("_id role status profileCompleted")
    .lean();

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
    throw forbidden("Complete your profile before accessing operational data");
  }

  return user;
}

function buildMeasurementFilter({ userId, query = {} }) {
  const filter = {
    industryUserId: userId,
  };

  const sampleDateRange = normalizeDateRange({
    from: query.from,
    to: query.to,
    field: "Sample date",
  });

  if (sampleDateRange) {
    filter.sampleDate = sampleDateRange;
  }

  if (query.scoreStatus) {
    filter.scoreStatus = query.scoreStatus;
  }

  if (query.sector) {
    filter.sector = buildRegexSearch(query.sector);
  }

  if (query.productType) {
    filter["score.productType"] = query.productType;
  }

  if (query.viabilityClass) {
    filter["score.viabilityClass"] = query.viabilityClass;
  }

  if (query.segregationFlag !== undefined) {
    if (query.segregationFlag === "true" || query.segregationFlag === true) {
      filter["score.segregationFlag"] = true;
    }

    if (query.segregationFlag === "false" || query.segregationFlag === false) {
      filter["score.segregationFlag"] = false;
    }
  }

  if (query.search) {
    const searchRegex = buildRegexSearch(query.search);

    filter.$or = [
      {
        sector: searchRegex,
      },
      {
        "laboratory.name": searchRegex,
      },
    ];
  }

  return filter;
}

function buildRecyclerProductFilter({ userId, query = {} }) {
  const filter = {
    ownerId: userId,
    listingType: "recycler_product",
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.productType) {
    filter["productOffer.productType"] = query.productType;
  }

  if (query.fcoStatus) {
    filter["productOffer.quality.fcoStatus"] = query.fcoStatus;
  }

  if (query.batchNumber) {
    filter["productOffer.batchNumber"] = buildRegexSearch(query.batchNumber);
  }

  const createdAtRange = normalizeDateRange({
    from: query.from,
    to: query.to,
    field: "Created date",
  });

  if (createdAtRange) {
    filter.createdAt = createdAtRange;
  }

  const productionDateRange = normalizeDateRange({
    from: query.productionFrom,
    to: query.productionTo,
    field: "Production date",
  });

  if (productionDateRange) {
    filter["productOffer.productionDate"] = productionDateRange;
  }

  const minPrice = normalizeNumber(
    query.minPricePerKg,
    "Minimum price per kg",
    { min: 0 },
  );

  const maxPrice = normalizeNumber(
    query.maxPricePerKg,
    "Maximum price per kg",
    { min: 0 },
  );

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw createError(
      "Minimum price cannot be greater than maximum price",
      400,
      "INVALID_PRICE_RANGE",
    );
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter["productOffer.offerPricePerKg"] = {};

    if (minPrice !== undefined) {
      filter["productOffer.offerPricePerKg"].$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      filter["productOffer.offerPricePerKg"].$lte = maxPrice;
    }
  }

  const minQuantity = normalizeNumber(
    query.minQuantityKgPerDay,
    "Minimum quantity",
    { min: 0 },
  );

  const maxQuantity = normalizeNumber(
    query.maxQuantityKgPerDay,
    "Maximum quantity",
    { min: 0 },
  );

  if (
    minQuantity !== undefined &&
    maxQuantity !== undefined &&
    minQuantity > maxQuantity
  ) {
    throw createError(
      "Minimum quantity cannot be greater than maximum quantity",
      400,
      "INVALID_QUANTITY_RANGE",
    );
  }

  if (minQuantity !== undefined || maxQuantity !== undefined) {
    filter["productOffer.availableQuantityKgPerDay"] = {};

    if (minQuantity !== undefined) {
      filter["productOffer.availableQuantityKgPerDay"].$gte = minQuantity;
    }

    if (maxQuantity !== undefined) {
      filter["productOffer.availableQuantityKgPerDay"].$lte = maxQuantity;
    }
  }

  if (query.search) {
    const searchRegex = buildRegexSearch(query.search);

    filter.$or = [
      {
        listingId: searchRegex,
      },
      {
        "productOffer.batchNumber": searchRegex,
      },
    ];
  }

  return filter;
}

function buildBuyerDemandFilter({ userId, query = {} }) {
  const filter = {
    ownerId: userId,
    listingType: "buyer_demand",
  };

  if (query.status) {
    filter.status = query.status;
  }

  if (query.productType) {
    filter["demand.productType"] = query.productType;
  }

  if (query.requirementType) {
    filter["demand.requirementType"] = query.requirementType;
  }

  if (query.state) {
    filter["demand.deliveryLocation.state"] = buildRegexSearch(query.state);
  }

  if (query.city) {
    filter["demand.deliveryLocation.city"] = buildRegexSearch(query.city);
  }

  const createdAtRange = normalizeDateRange({
    from: query.from,
    to: query.to,
    field: "Created date",
  });

  if (createdAtRange) {
    filter.createdAt = createdAtRange;
  }

  const minPrice = normalizeNumber(
    query.minPricePerKg,
    "Minimum target price per kg",
    { min: 0 },
  );

  const maxPrice = normalizeNumber(
    query.maxPricePerKg,
    "Maximum target price per kg",
    { min: 0 },
  );

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw createError(
      "Minimum price cannot be greater than maximum price",
      400,
      "INVALID_PRICE_RANGE",
    );
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter["demand.targetPriceMaxPerKg"] = {};

    if (minPrice !== undefined) {
      filter["demand.targetPriceMaxPerKg"].$gte = minPrice;
    }

    if (maxPrice !== undefined) {
      filter["demand.targetPriceMaxPerKg"].$lte = maxPrice;
    }
  }

  const minQuantity = normalizeNumber(
    query.minQuantityKgPerDay,
    "Minimum required quantity",
    { min: 0 },
  );

  const maxQuantity = normalizeNumber(
    query.maxQuantityKgPerDay,
    "Maximum required quantity",
    { min: 0 },
  );

  if (
    minQuantity !== undefined &&
    maxQuantity !== undefined &&
    minQuantity > maxQuantity
  ) {
    throw createError(
      "Minimum quantity cannot be greater than maximum quantity",
      400,
      "INVALID_QUANTITY_RANGE",
    );
  }

  if (minQuantity !== undefined || maxQuantity !== undefined) {
    filter["demand.requiredQuantityKgPerDay"] = {};

    if (minQuantity !== undefined) {
      filter["demand.requiredQuantityKgPerDay"].$gte = minQuantity;
    }

    if (maxQuantity !== undefined) {
      filter["demand.requiredQuantityKgPerDay"].$lte = maxQuantity;
    }
  }

  if (query.search) {
    const searchRegex = buildRegexSearch(query.search);

    filter.$or = [
      {
        listingId: searchRegex,
      },
      {
        "demand.deliveryLocation.city": searchRegex,
      },
      {
        "demand.deliveryLocation.state": searchRegex,
      },
    ];
  }

  return filter;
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

  const nitrogen =
    ammoniacalNitrogenPercent !== undefined &&
    ammoniacalNitrogenPercent !== null
      ? Number(ammoniacalNitrogenPercent)
      : null;

  const moisture =
    moisturePercent !== undefined && moisturePercent !== null
      ? Number(moisturePercent)
      : null;

  const sulphur =
    sulphurPercent !== undefined && sulphurPercent !== null
      ? Number(sulphurPercent)
      : null;

  const checks = [
    {
      field: "ammoniacalNitrogenPercent",
      rule: "minimum",
      threshold: 20.6,
      actual: nitrogen,
      passed: nitrogen !== null && nitrogen >= 20.6,
    },
    {
      field: "moisturePercent",
      rule: "maximum",
      threshold: 1,
      actual: moisture,
      passed: moisture !== null && moisture <= 1,
    },
    {
      field: "sulphurPercent",
      rule: "minimum",
      threshold: 23,
      actual: sulphur,
      passed: sulphur !== null && sulphur >= 23,
    },
  ];

  if (freeAcidityPercent !== undefined && freeAcidityPercent !== null) {
    checks.push({
      field: "freeAcidityPercent",
      rule: "recorded",
      actual: Number(freeAcidityPercent),
      passed: true,
    });
  }

  return {
    applicable: true,
    status: checks.every((check) => check.passed) ? "passed" : "failed",
    checks,
  };
}

export async function createIndustryMeasurementRecord({ auth, input }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "industry",
  });

  if (!mongoose.isValidObjectId(input.documentId)) {
    throw createError("Invalid document ID", 400, "INVALID_DOCUMENT_ID");
  }

  const measurementInput = input.measurement;

  if (!measurementInput || typeof measurementInput !== "object") {
    throw createError(
      "Measurement data is required",
      400,
      "MEASUREMENT_REQUIRED",
    );
  }

  if (
    !measurementInput.readings ||
    typeof measurementInput.readings !== "object"
  ) {
    throw createError(
      "Measurement readings are required",
      400,
      "READINGS_REQUIRED",
    );
  }

  const session = await mongoose.startSession();
  let measurement;

  try {
    await session.withTransaction(
      async () => {
        const sourceDocument = await Document.findOne({
          _id: input.documentId,
          ownerId: user._id,
          entityType: "Measurement",
          entityId: null,
          type: "lab_report",
          "extraction.status": "completed",
        })
          .select("_id")
          .session(session);

        if (!sourceDocument) {
          throw notFound(
            "A completed unused Lab Report document was not found",
          );
        }

        const created = await Measurement.create(
          [
            {
              industryUserId: user._id,
              sourceDocumentId: sourceDocument._id,
              sampleDate: normalizeDate(measurementInput.sampleDate),
              sector: normalizeString(measurementInput.sector),
              readings: measurementInput.readings,
              ...(measurementInput.laboratory && {
                laboratory: {
                  name: normalizeString(measurementInput.laboratory.name),
                  nablAccredited: Boolean(
                    measurementInput.laboratory.nablAccredited,
                  ),
                },
              }),
            },
          ],
          { session },
        );

        measurement = created[0];

        const linkResult = await Document.updateOne(
          {
            _id: sourceDocument._id,
            ownerId: user._id,
            entityType: "Measurement",
            entityId: null,
            type: "lab_report",
            "extraction.status": "completed",
          },
          {
            $set: {
              entityId: measurement._id,
              "extraction.confirmedBy": user._id,
              "extraction.confirmedAt": new Date(),
            },
          },
          { session },
        );

        if (linkResult.modifiedCount !== 1) {
          throw conflict("Lab Report document was already used");
        }
      },
      {
        readConcern: { level: "snapshot" },
        writeConcern: { w: "majority" },
      },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      if (Object.keys(error.keyPattern || {}).includes("sourceDocumentId")) {
        throw conflict("A measurement already exists for this source document");
      }

      if (Object.keys(error.keyPattern || {}).includes("industryUserId")) {
        throw conflict("A measurement already exists for this sample date");
      }

      throw conflict("A duplicate measurement already exists");
    }

    throw error;
  } finally {
    await session.endSession();
  }

  /*
   * ========================================================================
   * Module 3 Automatic Score Calculation
   * ========================================================================
   *
   * The measurement is already safely stored.
   *
   * Score failure must NOT destroy valid
   * measurement data.
   */

  try {
    await calculateAndPersistMeasurementScore({
      measurement,
    });
  } catch (scoreError) {
    try {
      await markMeasurementScoreFailed({
        measurement,
        error: scoreError,
      });
    } catch {
      /*
       * We intentionally preserve the original
       * score error handling.
       *
       * The measurement has already been created.
       */
    }
  }

  return measurement;
}

export async function getMyIndustryMeasurements({ auth, query }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "industry",
  });

  const { page, limit, skip } = buildPagination(query);

  const filter = buildMeasurementFilter({
    userId: user._id,
    query,
  });

  const sort = buildSort(query, {
    sampleDate: -1,
    createdAt: -1,
    _id: -1,
  });

  const [items, total] = await Promise.all([
    Measurement.find(filter)
      .select(
        [
          "_id",
          "sampleDate",
          "sector",
          "readings",
          "laboratory",
          "scoreStatus",
          "scoreFailureReason",

          "score.nitrogenMassKgPerDay",
          "score.complianceRatio",

          "score.marketValue",

          "score.viabilityClass",
          "score.segregationFlag",
          "score.productType",
          "score.confidence",

          "score.footnote",
          "score.calculationVersion",
          "score.calculatedAt",

          "createdAt",
          "updatedAt",
        ].join(" "),
      )
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),

    Measurement.countDocuments(filter),
  ]);

  return {
    items,

    pagination: buildPaginationResponse({
      page,
      limit,
      total,
    }),
  };
}
export async function getMyIndustryMeasurementById({ auth, measurementId }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "industry",
  });

  if (!mongoose.isValidObjectId(measurementId)) {
    throw createError("Invalid measurement ID", 400, "INVALID_MEASUREMENT_ID");
  }

  const measurement = await Measurement.findOne({
    _id: measurementId,
    industryUserId: user._id,
  })
    .populate({
      path: "sourceDocumentId",
      select: "_id documentId originalName mimeType type createdAt",
    })
    .lean();

  if (!measurement) {
    throw notFound("Measurement was not found");
  }

  return measurement;
}

export async function createRecyclerProductListing({ auth, input }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "recycler",
  });

  if (!mongoose.isValidObjectId(input.certificateOfAnalysisDocumentId)) {
    throw createError(
      "Invalid Certificate of Analysis document ID",
      400,
      "INVALID_COA_DOCUMENT_ID",
    );
  }

  const batchNumber = normalizeBatchNumber(input.batchNumber);

  const availableQuantityKgPerDay = calculateKgPerDay({
    quantityTonnes: input.batchQuantityTonnes,
    periodDays: input.availabilityPeriodDays,
  });

  const originalPricePerTonne = normalizeNumber(
    input.offerPricePerTonne,
    "Offer price per tonne",
    { min: 0 },
  );

  const offerPricePerKg = Number((originalPricePerTonne / 1000).toFixed(6));

  const fcoQuality = calculateFcoQuality({
    productType: input.productType,
    ammoniacalNitrogenPercent: input.ammoniacalNitrogenPercent,
    moisturePercent: input.moisturePercent,
    sulphurPercent: input.sulphurPercent,
    freeAcidityPercent: input.freeAcidityPercent,
  });

  const session = await mongoose.startSession();

  let listing;

  try {
    await session.withTransaction(
      async () => {
        const duplicate = await MarketplaceListing.exists({
          listingType: "recycler_product",
          ownerId: user._id,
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

        const extractedBatchNumber =
          extractedFields.batch_number ||
          extractedFields.batchNumber ||
          extractedFields.batch;

        if (extractedBatchNumber) {
          const normalizedExtractedBatchNumber =
            normalizeBatchNumber(extractedBatchNumber);

          if (normalizedExtractedBatchNumber !== batchNumber) {
            throw createError(
              "Batch number does not match the Certificate of Analysis",
              400,
              "COA_BATCH_MISMATCH",
            );
          }
        }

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
                originalQuantityTonnes: Number(input.batchQuantityTonnes),
                availabilityPeriodDays: Number(input.availabilityPeriodDays),
                offerPricePerKg,
                originalPricePerTonne,
                certificateOfAnalysisDocumentId: coaDocument._id,
                quality: {
                  ...(input.ammoniacalNitrogenPercent !== undefined && {
                    ammoniacalNitrogenPercent: Number(
                      input.ammoniacalNitrogenPercent,
                    ),
                  }),
                  ...(input.moisturePercent !== undefined && {
                    moisturePercent: Number(input.moisturePercent),
                  }),
                  ...(input.freeAcidityPercent !== undefined && {
                    freeAcidityPercent: Number(input.freeAcidityPercent),
                  }),
                  ...(input.sulphurPercent !== undefined && {
                    sulphurPercent: Number(input.sulphurPercent),
                  }),
                  fcoStatus: fcoQuality.status,
                },
              },
            },
          ],
          {
            session,
          },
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
          {
            session,
          },
        );

        if (claimResult.modifiedCount !== 1) {
          throw conflict("Certificate of Analysis was already used");
        }
      },
      {
        readConcern: {
          level: "snapshot",
        },
        writeConcern: {
          w: "majority",
        },
      },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw conflict(
        "A duplicate recycler batch or Certificate of Analysis already exists",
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

  const { page, limit, skip } = buildPagination(query);

  const filter = buildRecyclerProductFilter({
    userId: user._id,
    query,
  });

  const sort = buildSort(query, {
    createdAt: -1,
    _id: -1,
  });

  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter)
      .select(
        [
          "_id",
          "listingId",
          "listingType",
          "status",
          "validFrom",
          "validUntil",
          "closedAt",
          "productOffer.productType",
          "productOffer.batchNumber",
          "productOffer.productionDate",
          "productOffer.availableQuantityKgPerDay",
          "productOffer.originalQuantityTonnes",
          "productOffer.availabilityPeriodDays",
          "productOffer.offerPricePerKg",
          "productOffer.originalPricePerTonne",
          "productOffer.quality",
          "createdAt",
          "updatedAt",
        ].join(" "),
      )
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    MarketplaceListing.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationResponse({
      page,
      limit,
      total,
    }),
  };
}

export async function getMyRecyclerProductListingById({ auth, listingId }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "recycler",
  });

  if (!mongoose.isValidObjectId(listingId)) {
    throw createError("Invalid listing ID", 400, "INVALID_LISTING_ID");
  }

  const listing = await MarketplaceListing.findOne({
    _id: listingId,
    ownerId: user._id,
    listingType: "recycler_product",
  })
    .populate({
      path: "productOffer.certificateOfAnalysisDocumentId",
      select:
        "_id documentId originalName mimeType type extraction.status createdAt",
    })
    .lean();

  if (!listing) {
    throw notFound("Product listing was not found");
  }

  return listing;
}

export async function createBuyerDemand({ auth, input }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "buyer",
  });

  const requiredQuantityKgPerDay = calculateKgPerDay({
    quantityTonnes: input.requiredQuantityTonnes,
    periodDays: input.requirementPeriodDays,
  });

  const originalMinPricePerTonne = normalizeNumber(
    input.targetPriceMinPerTonne,
    "Minimum target price per tonne",
    { min: 0 },
  );

  const originalMaxPricePerTonne = normalizeNumber(
    input.targetPriceMaxPerTonne,
    "Maximum target price per tonne",
    { min: 0 },
  );

  if (originalMinPricePerTonne > originalMaxPricePerTonne) {
    throw createError(
      "Minimum target price cannot be greater than maximum target price",
      400,
      "INVALID_PRICE_RANGE",
    );
  }

  const targetPriceMinPerKg = Number(
    (originalMinPricePerTonne / 1000).toFixed(6),
  );

  const targetPriceMaxPerKg = Number(
    (originalMaxPricePerTonne / 1000).toFixed(6),
  );

  const location = input.deliveryLocation.location
    ? {
        type: "Point",
        coordinates: [
          Number(input.deliveryLocation.location.longitude),
          Number(input.deliveryLocation.location.latitude),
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
      originalQuantityTonnes: Number(input.requiredQuantityTonnes),
      requirementPeriodDays: Number(input.requirementPeriodDays),
      ...(input.minimumPurityPercent !== undefined && {
        minimumPurityPercent: Number(input.minimumPurityPercent),
      }),
      targetPriceMinPerKg,
      targetPriceMaxPerKg,
      deliveryLocation: {
        addressLine:
          input.deliveryLocation.addressLine || input.deliveryLocation.line1,
        city: input.deliveryLocation.city,
        ...(input.deliveryLocation.district && {
          district: input.deliveryLocation.district,
        }),
        state: input.deliveryLocation.state,
        pincode: input.deliveryLocation.pincode,
        ...(location && {
          location,
        }),
      },
    },
  });
}

export async function getMyBuyerDemands({ auth, query }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "buyer",
  });

  const { page, limit, skip } = buildPagination(query);

  const filter = buildBuyerDemandFilter({
    userId: user._id,
    query,
  });

  const sort = buildSort(query, {
    createdAt: -1,
    _id: -1,
  });

  const [items, total] = await Promise.all([
    MarketplaceListing.find(filter)
      .select(
        [
          "_id",
          "listingId",
          "listingType",
          "status",
          "validFrom",
          "validUntil",
          "closedAt",
          "demand.productType",
          "demand.requirementType",
          "demand.requiredQuantityKgPerDay",
          "demand.originalQuantityTonnes",
          "demand.requirementPeriodDays",
          "demand.minimumPurityPercent",
          "demand.targetPriceMinPerKg",
          "demand.targetPriceMaxPerKg",
          "demand.deliveryLocation",
          "createdAt",
          "updatedAt",
        ].join(" "),
      )
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    MarketplaceListing.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationResponse({
      page,
      limit,
      total,
    }),
  };
}

export async function getMyBuyerDemandById({ auth, listingId }) {
  const user = await requireOperationalUser({
    auth,
    requiredRole: "buyer",
  });

  if (!mongoose.isValidObjectId(listingId)) {
    throw createError("Invalid listing ID", 400, "INVALID_LISTING_ID");
  }

  const listing = await MarketplaceListing.findOne({
    _id: listingId,
    ownerId: user._id,
    listingType: "buyer_demand",
  }).lean();

  if (!listing) {
    throw notFound("Buyer demand was not found");
  }

  return listing;
}
