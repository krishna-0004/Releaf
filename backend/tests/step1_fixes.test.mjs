import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import mongoose from "mongoose";

// Provide isolated test-only env placeholders before loading app config modules.
process.env.CLOUDINARY_CLOUD_NAME ??= "test-cloud";
process.env.CLOUDINARY_API_KEY ??= "test-cloudinary-key";
process.env.CLOUDINARY_API_SECRET ??= "test-cloudinary-secret";
process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
process.env.JWT_REGISTRATION_SECRET ??= "test-registration-secret";
process.env.GOOGLE_CLIENT_ID ??= "test-google-client-id";
process.env.GOOGLE_CLIENT_SECRET ??= "test-google-client-secret";
process.env.GOOGLE_CALLBACK_URL ??= "http://localhost:5000/api/auth/google/callback";
process.env.FRONTEND_URL ??= "http://localhost:5173";
process.env.MONGO_URL ??= "mongodb://127.0.0.1:27017/releaf_test";
process.env.AI_SERVICE_URL ??= "http://127.0.0.1:8000";
process.env.AI_SERVICE_API_KEY ??= "test-ai-key";

const { default: app } = await import("../app.mjs");
const { default: Deal } = await import("../models/deal.model.mjs");
const { default: MarketplaceListing } = await import(
  "../models/marketplaceListing.model.mjs"
);
const { calculateNitrogenScore } = await import(
  "../services/score/score.service.mjs"
);
const { industryMeasurementCreateSchema } = await import(
  "../validators/intake/intake.validator.mjs"
);
const {
  createIndustryWasteListingSchema,
  listingIdParamSchema,
} = await import("../validators/marketplace/marketplace.validator.mjs");

test("Express app attaches X-Request-ID header on responses", async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/non-existent-route`);
    assert.equal(res.status, 404);
    const requestId = res.headers.get("x-request-id");
    assert.ok(requestId && requestId.length > 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("intake measurement validator rejects unknown fields and out-of-range pH", () => {
  const valid = industryMeasurementCreateSchema.safeParse({
    documentId: new mongoose.Types.ObjectId().toString(),
    measurement: {
      sampleDate: "2026-08-26",
      sector: "distillery",
      readings: {
        ammoniacalN: 48.2,
        tkn: 100,
        ph: 7.2,
        effluentVolume: 250,
      },
      laboratory: {
        name: "Test NABL Lab",
        nablAccredited: true,
      },
    },
  });
  assert.equal(valid.success, true);

  const invalidExtra = industryMeasurementCreateSchema.safeParse({
    documentId: new mongoose.Types.ObjectId().toString(),
    measurement: {
      sampleDate: "2026-08-26",
      sector: "distillery",
      readings: {
        ammoniacalN: 48.2,
        effluentVolume: 250,
        injectedField: "malicious",
      },
    },
  });
  assert.equal(invalidExtra.success, false);

  const invalidPh = industryMeasurementCreateSchema.safeParse({
    documentId: new mongoose.Types.ObjectId().toString(),
    measurement: {
      sampleDate: "2026-08-26",
      sector: "distillery",
      readings: {
        ammoniacalN: 48.2,
        effluentVolume: 250,
        ph: 19,
      },
    },
  });
  assert.equal(invalidPh.success, false);
});

test("marketplace validator rejects malformed listingId and validates waste listing body", () => {
  const badId = listingIdParamSchema.params.safeParse({
    listingId: "not-an-id",
  });
  assert.equal(badId.success, false);

  const goodId = listingIdParamSchema.params.safeParse({
    listingId: new mongoose.Types.ObjectId().toString(),
  });
  assert.equal(goodId.success, true);

  const validWaste = createIndustryWasteListingSchema.body.safeParse({
    measurementId: new mongoose.Types.ObjectId().toString(),
  });
  assert.equal(validWaste.success, true);

  const extraFieldWaste = createIndustryWasteListingSchema.body.safeParse({
    measurementId: new mongoose.Types.ObjectId().toString(),
    unexpected: "bad",
  });
  assert.equal(extraFieldWaste.success, false);
});

test("MarketplaceListing initializes remainingQuantityKgPerDay before validation", async () => {
  const userId = new mongoose.Types.ObjectId();
  const measurementId = new mongoose.Types.ObjectId();
  const doc = new MarketplaceListing({
    listingId: "LST-TEST00000001",
    listingType: "industry_waste",
    ownerId: userId,
    wasteOffer: {
      industryUserId: userId,
      measurementId,
      sector: "distillery",
      wasteType: "distillery",
      availableQuantityKgPerDay: 420,
    },
  });

  await doc.validate();
  assert.equal(doc.wasteOffer.remainingQuantityKgPerDay, 420);
});

test("Deal pre-validate rejects same seller/buyer and accepts valid party roles", async () => {
  const userA = new mongoose.Types.ObjectId();
  const userB = new mongoose.Types.ObjectId();
  const listingA = new mongoose.Types.ObjectId();
  const listingB = new mongoose.Types.ObjectId();

  const matching = {
    matchingType: "industry_recycler",
    matchingScore: 85,
    criteria: {
      wasteTypeMatched: true,
      quantityMatched: true,
    },
    engineVersion: "v1",
    matchedAt: new Date(),
  };

  const commercial = {
    materialType: "distillery",
    quantityKg: 100,
    pricePerKg: 10,
    totalAmount: 1000,
    currency: "INR",
    paymentTerms: "net_15",
  };

  const sameUserDeal = new Deal({
    dealId: "DEAL-TEST0000001",
    dealType: "industry_recycler",
    sourceListingId: listingA,
    targetListingId: listingB,
    seller: { userId: userA, role: "industry", companyName: "Plant A" },
    buyer: { userId: userA, role: "recycler", companyName: "Plant A" },
    commercial,
    matching,
    lifecycle: { stage: "processing" },
  });

  await assert.rejects(
    sameUserDeal.validate(),
    /seller and buyer must be different/i,
  );

  const validDeal = new Deal({
    dealId: "DEAL-TEST0000002",
    dealType: "industry_recycler",
    sourceListingId: listingA,
    targetListingId: listingB,
    seller: { userId: userA, role: "industry", companyName: "Plant A" },
    buyer: { userId: userB, role: "recycler", companyName: "Plant B" },
    commercial,
    matching,
    lifecycle: { stage: "processing" },
  });

  await validDeal.validate();
});

test("GET /api/auth/csrf issues CSRF cookie and returns token payload", async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/csrf`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.match(body.data.csrfToken, /^[a-f0-9]{64}$/i);
    const setCookie = res.headers.get("set-cookie") || "";
    assert.ok(setCookie.includes("releaf_csrf="));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("calculateNitrogenScore computes deterministic recovery mass and compliance ratio", () => {
  const result = calculateNitrogenScore({
    ammoniacalN: 50,
    effluentVolumeKld: 200,
    sector: "distillery",
  });
  assert.equal(result.nitrogenMassKgPerDay, 10);
  assert.equal(result.complianceRatio, 1);
});
