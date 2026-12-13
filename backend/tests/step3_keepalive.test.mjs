import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";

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
const {
  isDisallowedProductionHealthUrl,
  isWithinActiveHours,
  parseActiveHours,
  pingHealthTarget,
  runKeepAliveTick,
} = await import("../utils/keepAlive.mjs");

test("GET /health is mounted on backend and returns JSON status", async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    // Without live MongoDB connection, checkMongoHealth() is false -> 503 degraded JSON.
    assert.equal(res.status, 503);
    const body = await res.json();
    assert.equal(body.status, "degraded");
    assert.equal(body.mongo, false);
    assert.ok(res.headers.get("x-request-id"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("parseActiveHours and isWithinActiveHours respect timezone and wraparound windows", () => {
  const silentLogger = { info: () => {}, warn: () => {}, error: () => {} };

  assert.deepEqual(parseActiveHours("08:00-23:00", silentLogger), {
    startMinutes: 480,
    endMinutes: 1380,
  });

  // 2026-12-13T10:00:00Z = 15:30 IST (inside 08:00-23:00 Asia/Kolkata)
  assert.equal(
    isWithinActiveHours(
      new Date("2026-12-13T10:00:00.000Z"),
      "08:00-23:00",
      "Asia/Kolkata",
      silentLogger,
    ),
    true,
  );

  // 2026-12-13T20:00:00Z = 01:30 IST (outside 08:00-23:00 Asia/Kolkata)
  assert.equal(
    isWithinActiveHours(
      new Date("2026-12-13T20:00:00.000Z"),
      "08:00-23:00",
      "Asia/Kolkata",
      silentLogger,
    ),
    false,
  );

  // Wrap-around overnight window 22:00-06:00 at 01:30 IST -> active
  assert.equal(
    isWithinActiveHours(
      new Date("2026-12-13T20:00:00.000Z"),
      "22:00-06:00",
      "Asia/Kolkata",
      silentLogger,
    ),
    true,
  );

  // Invalid timezone safely falls back to UTC without throwing
  assert.equal(
    isWithinActiveHours(
      new Date("2026-12-13T10:00:00.000Z"),
      "08:00-23:00",
      "Invalid/Zone",
      silentLogger,
    ),
    true,
  );
});

test("isDisallowedProductionHealthUrl blocks localhost in production", () => {
  assert.ok(
    isDisallowedProductionHealthUrl("http://localhost:4000/health", true),
  );
  assert.ok(
    isDisallowedProductionHealthUrl("http://127.0.0.1:8000/health", true),
  );
  assert.equal(
    isDisallowedProductionHealthUrl("https://releaf-backend.onrender.com/health", true),
    null,
  );
  assert.equal(
    isDisallowedProductionHealthUrl("http://localhost:4000/health", false),
    null,
  );
});

test("pingHealthTarget and runKeepAliveTick log failures and never crash", async () => {
  const logs = [];
  const logger = {
    info: (m) => logs.push(m),
    warn: (m) => logs.push(m),
    error: (m) => logs.push(m),
  };

  const failTimeoutResult = await pingHealthTarget({
    name: "ai",
    url: "https://releaf-ai.onrender.com/health",
    timeoutMs: 20,
    isProduction: true,
    logger,
    fetchFn: async (_url, opts) =>
      new Promise((_resolve, reject) => {
        opts.signal.addEventListener("abort", () => {
          const err = new Error("Aborted");
          err.name = "AbortError";
          reject(err);
        });
      }),
  });
  assert.equal(failTimeoutResult.ok, false);
  assert.match(failTimeoutResult.error, /Timed out/i);

  const tick = await runKeepAliveTick({
    backendHealthUrl: "https://releaf-backend.onrender.com/health",
    aiHealthUrl: "https://releaf-ai.onrender.com/health",
    activeHours: "00:00-23:59",
    activeTimezone: "UTC",
    isProduction: true,
    logger,
    fetchFn: async (url) =>
      url.includes("backend")
        ? { ok: true, status: 200 }
        : Promise.reject(new Error("ECONNREFUSED")),
  });

  assert.equal(tick.skippedOutsideActiveHours, false);
  assert.equal(tick.results.length, 2);
  assert.equal(tick.results[0].ok, true);
  assert.equal(tick.results[1].ok, false);
  assert.ok(logs.some((l) => l.includes("KEEP_ALIVE_PING_FAILED")));
});
