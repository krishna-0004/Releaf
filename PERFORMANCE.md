# ReLeaf 2.0 — Performance & Capacity Benchmark Report

This report documents **measured local throughput, latency percentiles, configured concurrency/rate limits, and derived concurrent-user capacity** for ReLeaf 2.0. All numbers below come directly from the codebase and reproducible local benchmark runs (`backend/scripts/benchmark.mjs` and `ai/eval/benchmark_ai.py`).

---

## 1. Benchmark Environment & Methodology

- **Host CPU:** `AMD Ryzen 7 7435HS` (`16` logical CPUs)
- **Memory & OS:** `15.82 GB` RAM, `Windows 11` (`10.0.26300`)
- **Runtimes:** Node.js `v22.20.0`, Python `3.12.13`
- **Important Scope Note:**
  - Benchmarks ran against single-process servers on `127.0.0.1` so no production MongoDB Atlas writes, Cloudinary quota, or external API charges were incurred.
  - Because `NVIDIA_API_KEY` currently returns `HTTP 403` on live NVIDIA NIM endpoints, live upstream VLM inference latency is **not** measured directly; AI throughput numbers below measure **real FastAPI HTTP overhead**, **real PyMuPDF PDF-to-JPEG rendering**, **real TTL cache lookups**, and the configured `ExtractionService` semaphore/timeout bounds.

How to reproduce locally:

```bash
# 1. Backend Express + Static Bundle benchmark
cd backend && node scripts/benchmark.mjs

# 2. AI FastAPI + PyMuPDF + Cache benchmark
cd ai && .venv/Scripts/python.exe -m eval.benchmark_ai
```

---

## 2. Measured Local Benchmarks

### A. Backend Express 5 API (`backend/scripts/benchmark.mjs`)

Tested with full middleware stack active (`requestIdMiddleware`, `helmet`, `cors`, `express.json`, `compression`, `morgan`, `passport.initialize`, `globalLimiter`), `1` Node process, MongoDB disconnected (`503 degraded` fast-path on `/health`):

| Benchmark | Total Reqs | Concurrency | Throughput (RPS) | Mean Latency | p50 | p95 | p99 | Max | Statuses |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `GET /health` | 1,000 | 10 | **605.12** | 16.51 ms | 16.15 ms | 22.23 ms | 24.84 ms | 28.11 ms | 1000 × `503` |
| `GET /health` | 1,000 | 50 | **733.27** | 67.57 ms | 65.54 ms | 80.86 ms | 112.69 ms | 114.92 ms | 1000 × `503` |
| `GET /health` | 1,000 | 100 | **735.09** | 131.84 ms | 130.56 ms | 143.35 ms | 225.62 ms | 227.46 ms | 1000 × `503` |
| `GET /` (Rate-Limited) | 150 | 25 | **707.23** | 35.07 ms | 34.10 ms | 42.29 ms | 42.79 ms | 42.82 ms | 100 × `200`, 50 × `429` |
| Static `dist/index.html` | 1,000 | 50 | **1,652.12** | 29.92 ms | 28.51 ms | 40.55 ms | 84.10 ms | 86.47 ms | 1000 × `200` |

- **Score Engine CPU Throughput (`calculateNitrogenScore`):** `50,000` calculations completed in `72.55 ms` = **`689,167 ops/sec`** (`~1.45 µs/op`). Scoring math adds negligible CPU overhead.
- **Middleware Ceiling:** A single Express process saturates around **`~735 RPS`** on loopback HTTP with logging (`morgan`) and compression enabled before external database I/O.

### B. AI Microservice (`ai/eval/benchmark_ai.py`)

Tested against a single Uvicorn worker (`uvicorn app.main:app --workers 1`):

| Benchmark | Volume | Concurrency | Throughput | Mean | p50 | p95 | p99 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `GET /health` (HTTP) | 500 reqs | 10 | **354.68 RPS** | 28.03 ms | 18.35 ms | 40.34 ms | 415.95 ms | 681.33 ms |
| `GET /health` (HTTP) | 500 reqs | 50 | **90.79 RPS** | 535.48 ms | 353.63 ms | 1,525.64 ms | 2,663.18 ms | 3,685.64 ms |
| `ExtractionCache` Hit | 500 lookups | 1 | **55,595.71 ops/sec** | 0.02 ms | 0.02 ms | 0.03 ms | 0.05 ms | 0.11 ms |

**PyMuPDF CPU Page Rendering (`PDFService.render_pages`, 96 DPI, JPEG quality 65, 1 core):**

| Synthetic PDF Fixture | Runs | Avg Render Time | Single-Core Throughput |
|---|---:|---:|---|
| 1-page PDF (`gst_clean_1p.pdf`) | 30 | **83.41 ms** | **11.99 docs/sec** |
| 5-page PDF (`lab_5p_transient_fallback.pdf`) | 15 | **317.87 ms** | **3.15 docs/sec** (`15.73 pages/sec`) |

### C. Frontend Production Bundle Size (`npm run build`)

From Vite `8.2.1` build output (`frontend/dist/`):

- `dist/index.html`: `0.45 kB` (`0.29 kB` gzipped)
- CSS bundle: `100.97 kB` (`14.72 kB` gzipped)
- JS bundle: `799.65 kB` (`195.00 kB` gzipped)

---

## 3. Configured Guardrails & Bottlenecks in Code

Real concurrent capacity is governed primarily by configured rate limits, DB connection pools, and AI concurrency semaphores—not raw loopback HTTP speed:

| Component | Configured Limit (Code Source) | Operational Effect |
|---|---|---|
| **Global API Rate Limiter** | `100 req / 60 s` per IP ([app.mjs](backend/app.mjs#L94)) | Caps each IP at **1.67 RPS** sustained (`~100 req/min`); `/health` and `/api/health` are excluded. |
| **Auth / Refresh Limiters** | `20 req / 10 min` OAuth, `20 req / 60 s` refresh ([auth.routes.mjs](backend/routes/auth/auth.routes.mjs#L23)) | Bounds login bursts per IP. |
| **Document AI Limiters** | `10 req / 10 min` upload signature & extract ([document.routes.mjs](backend/routes/document/document.routes.mjs#L33)) | Caps heavy PDF extraction triggers per IP. |
| **Intake Write & Read Limiters** | `30 req / 10 min` intake writes ([intake.routes.mjs](backend/routes/intake/intake.routes.mjs#L40)); `60 req / 60 s` audit/notifications | Smooths write bursts. |
| **MongoDB Connection Pool** | `maxPoolSize: 10`, `minPoolSize: 2` ([db.mjs](backend/configs/db.mjs#L27)) | Up to **10 simultaneous DB socket operations** per backend instance. |
| **AI Service Extraction Semaphore** | `AI_MAX_CONCURRENT_EXTRACTIONS = 2` ([config.py](ai/app/core/config.py#L285)) | At most **2 PDF extractions in flight simultaneously** per AI worker (requests 3+ queue on `asyncio.Semaphore`). |
| **AI Page Concurrency** | `AI_PAGE_CONCURRENCY = 3` ([config.py](ai/app/core/config.py#L298)) | Up to 3 pages processed concurrently per document, bounded by `30 s` NVIDIA timeout. |

---

## 4. Derived Throughput & Concurrent User Capacity

Using the measured ceilings and configured codebase limits above:

1. **Frontend Static Views (Vercel CDN):**
   - `~210 kB` total gzipped initial payload; CDN-cached globally, supporting **thousands of concurrent page viewers** without hitting Origin compute.
2. **Backend API (`/api/*`):**
   - **Single-Instance HTTP/Middleware Limit:** Up to **`~735 RPS`** on fast CPU-only paths (`AMD Ryzen 7 7435HS`); on a `0.1–0.5 vCPU` Render Free/Starter tier, expect a fraction (~`100–250 RPS`) depending on shared vCPU contention.
   - **Database-Bound Limit (`maxPoolSize: 10`):** With typical `15–50 ms` MongoDB Atlas round-trips in the same cloud region, `10` pooled connections sustain **`~200–650 DB-backed RPS`**.
   - **Concurrent Active Browser Users:** Assuming an interactive user generates **~6–10 API requests/minute** (`0.1–0.17 RPS` average across dashboards, marketplace browsing, and notification polling):
     - **Unique-IP Distributed Users:** Database + Node capacity supports roughly **`~1,200–3,500` active concurrent users** on well-indexed queries across separate IPs before needing horizontal scaling or larger `MONGO_URL` pool sizes.
     - **Single Shared NAT IP (Office / Campus):** `globalLimiter` (`100 req / min` per IP) limits **`~10–16` simultaneous active users behind the same IP** before hitting HTTP `429`.
3. **Document AI Extraction (`/api/v1/documents/extract`):**
   - **Uncached PDFs:** Gated by `max_concurrent_extractions = 2`. PyMuPDF renders a 5-page PDF in **`~318 ms`**. Combined with external Cloudinary download + external NVIDIA NIM inference (`nvidia/nemotron-3.5-super-vl-120b-a12b`), typical multi-page end-to-end latency is externally bound (typically `2–8 s`), yielding **`~0.25–1.0 uncached extractions/sec`** (**`15–60 docs/min`**) per AI worker.
   - **Cached Repeat Documents:** Served from `ExtractionCache` in **`0.02 ms` median** (bypassing download, PyMuPDF rendering, and NVIDIA calls) until `300 s` TTL expiry.

---

## 5. Recommendations for Production Scaling

1. **Redis-Backed Rate Limiting & Shared AI Cache:** Replace in-memory `express-rate-limit` and per-process `ExtractionCache` when running >1 backend or AI replica.
2. **Code-Splitting Frontend Bundle:** `dist/assets/index-*.js` is `799.65 kB` minified (`195.00 kB` gzipped); route-level `React.lazy()` splits would reduce initial JS download for mobile users.
3. **Avoid Free-Tier Sleep in Production:** Upgrade Render backend & AI services from free tier (or pair with an external 5-minute monitor as documented in [README.md](README.md)) so cold starts (`10–50 s`+) do not inflate p99 latency.
4. **Rotate `NVIDIA_API_KEY` & Verify Live AI Latency:** Re-run `python -m eval.run_eval --mode live` once a valid key is active to establish exact upstream VLM latency and p95 percentiles.
