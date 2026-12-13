// backend/scripts/benchmark.mjs
// Local HTTP and compute benchmark for ReLeaf 2.0 Express backend.
// Measures single-process capacity without writing to production MongoDB.

import http from "node:http";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";

import { fileURLToPath } from "node:url";

process.env.NODE_ENV ??= "test";
process.env.CLOUDINARY_CLOUD_NAME ??= "bench-cloud";
process.env.CLOUDINARY_API_KEY ??= "bench-key";
process.env.CLOUDINARY_API_SECRET ??= "bench-secret";
process.env.JWT_ACCESS_SECRET ??= "bench-access-secret-32-chars-minimum";
process.env.JWT_REFRESH_SECRET ??= "bench-refresh-secret-32-chars-minimum";
process.env.JWT_REGISTRATION_SECRET ??= "bench-reg-secret-32-chars-minimum";
process.env.GOOGLE_CLIENT_ID ??= "bench-google-id";
process.env.GOOGLE_CLIENT_SECRET ??= "bench-google-secret";
process.env.GOOGLE_CALLBACK_URL ??= "http://localhost:5000/api/auth/google/callback";
process.env.FRONTEND_URL ??= "http://localhost:5173";
process.env.MONGO_URL ??= "mongodb://127.0.0.1:27017/releaf_bench";
process.env.AI_SERVICE_URL ??= "http://127.0.0.1:8000";
process.env.AI_SERVICE_API_KEY ??= "bench-ai-key";

const { default: app } = await import("../app.mjs");
const { calculateNitrogenScore } = await import("../services/score/score.service.mjs");

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return sorted[idx];
}

function summarize(latenciesMs, totalMs, statuses) {
  const sorted = [...latenciesMs].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const total = sorted.length;
  return {
    requests: total,
    durationMs: Number(totalMs.toFixed(2)),
    rps: Number(((total / totalMs) * 1000).toFixed(2)),
    meanMs: Number((sum / total).toFixed(2)),
    p50Ms: Number(percentile(sorted, 50).toFixed(2)),
    p95Ms: Number(percentile(sorted, 95).toFixed(2)),
    p99Ms: Number(percentile(sorted, 99).toFixed(2)),
    maxMs: Number((sorted[sorted.length - 1] ?? 0).toFixed(2)),
    statuses,
  };
}

async function runHttpLoad({ url, totalRequests, concurrency, agent }) {
  const latencies = [];
  const statuses = {};
  let nextIdx = 0;

  async function worker() {
    while (true) {
      const idx = nextIdx++;
      if (idx >= totalRequests) break;
      const start = performance.now();
      const status = await new Promise((resolve) => {
        const req = http.get(url, { agent }, (res) => {
          res.resume();
          res.on("end", () => resolve(res.statusCode || 0));
        });
        req.on("error", () => resolve("ERR"));
      });
      latencies.push(performance.now() - start);
      statuses[status] = (statuses[status] || 0) + 1;
    }
  }

  const startedAt = performance.now();
  await Promise.all(
    Array.from({ length: concurrency }, () => worker()),
  );
  const totalMs = performance.now() - startedAt;
  return summarize(latencies, totalMs, statuses);
}

async function main() {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 256 });

  try {
    // Warmup
    await runHttpLoad({
      url: `${baseUrl}/health`,
      totalRequests: 50,
      concurrency: 10,
      agent,
    });

    const healthC10 = await runHttpLoad({
      url: `${baseUrl}/health`,
      totalRequests: 1000,
      concurrency: 10,
      agent,
    });
    const healthC50 = await runHttpLoad({
      url: `${baseUrl}/health`,
      totalRequests: 1000,
      concurrency: 50,
      agent,
    });
    const healthC100 = await runHttpLoad({
      url: `${baseUrl}/health`,
      totalRequests: 1000,
      concurrency: 100,
      agent,
    });

    // Global rate limiter verification (limit=100 req/min on non-health routes)
    const rateLimitedRun = await runHttpLoad({
      url: `${baseUrl}/`,
      totalRequests: 150,
      concurrency: 25,
      agent,
    });

    // Pure CPU score calculation throughput
    const scoreCount = 50000;
    const scoreStart = performance.now();
    for (let i = 0; i < scoreCount; i++) {
      calculateNitrogenScore({
        ammoniacalN: 48.2 + (i % 20),
        effluentVolumeKld: 250,
        sector: "distillery",
      });
    }
    const scoreMs = performance.now() - scoreStart;

    // Static frontend dist HTTP throughput (if built)
    let staticPerf = null;
    const distHtmlPath = fileURLToPath(
      new URL("../../frontend/dist/index.html", import.meta.url),
    );
    if (fs.existsSync(distHtmlPath)) {
      const htmlBuf = fs.readFileSync(distHtmlPath);
      const staticServer = http.createServer((_req, res) => {
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(htmlBuf);
      });
      await new Promise((r) => staticServer.listen(0, "127.0.0.1", r));
      const staticPort = staticServer.address().port;
      staticPerf = await runHttpLoad({
        url: `http://127.0.0.1:${staticPort}/index.html`,
        totalRequests: 1000,
        concurrency: 50,
        agent,
      });
      await new Promise((r) => staticServer.close(r));
    }

    const report = {
      environment: {
        nodeVersion: process.version,
        platform: `${os.platform()} ${os.release()}`,
        cpuModel: os.cpus()[0]?.model?.trim(),
        logicalCpus: os.cpus().length,
        totalRamGb: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
      },
      backendHealthBenchmarks: {
        concurrency10: healthC10,
        concurrency50: healthC50,
        concurrency100: healthC100,
      },
      globalRateLimiterCheck: rateLimitedRun,
      scoreEngineCpuBenchmark: {
        iterations: scoreCount,
        durationMs: Number(scoreMs.toFixed(2)),
        opsPerSec: Number(((scoreCount / scoreMs) * 1000).toFixed(0)),
      },
      staticIndexBenchmark: staticPerf,
    };

    console.log("BENCHMARK_JSON_START");
    console.log(JSON.stringify(report, null, 2));
  } finally {
    agent.destroy();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
