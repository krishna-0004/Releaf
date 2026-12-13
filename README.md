# ReLeaf 2.0

A circular economy and industrial wastewater nitrogen-recovery platform built with React, Node.js/Express, MongoDB, and a Python FastAPI Document AI service.

---

## Problem

Industrial facilities (distilleries, textiles, dairy, pharmaceuticals, and STPs) generate nitrogen-rich effluent subject to CPCB discharge limits (such as the 50 mg/L ammoniacal nitrogen reference threshold). Rather than treating nitrogen purely as a disposal liability, recyclers can recover it into agricultural inputs (ammonium sulphate, CBG, FOM) for downstream buyers—provided stakeholders can verify regulatory permits, quantify recoverable nitrogen mass from lab reports, track compliance trends, and execute auditable B2B deals.

---

## Implemented Features

- **Google OAuth & Document-Gated Onboarding:** Role-based onboarding for **Industry**, **Recycler**, and **Buyer** accounts using Google OAuth 2.0, JWT access tokens, rotating HttpOnly refresh cookies, CSRF protection, and role-specific compliance uploads (Consent to Operate for Industry/Recycler; GST Certificate for Buyer) with rejection resubmission support.
- **Admin Control & Audit Logging:** Admin approval/rejection workflow with side-by-side document metadata and signed Cloudinary file access, backed by an append-only `AuditLog` collection (`GET /api/audit-logs`).
- **AI Document Extraction & Intake:** FastAPI microservice (`ai/`) converts uploaded PDFs via PyMuPDF and extracts structured JSON via NVIDIA NIM vision-language models for `cto`, `gst_certificate`, `lab_report`, and `certificate_of_analysis` documents, feeding Industry Measurements, Recycler Products, and Buyer Demands (`POST /api/documents/...`, `/api/intake/...`).
- **Nitrogen Recovery Score Engine:** Deterministic calculation (`backend/services/score/score.service.mjs`) computing daily nitrogen mass (`kg/day`), CPCB 50 mg/L compliance ratio, sector-specific recovery assumptions, and illustrative value ranges (`beforeSubsidy` / `afterSubsidy`).
- **Compliance Early Warning:** Multi-reading trend analyzer (`GET /api/compliance/early-warning`) tracking rising ammoniacal nitrogen trends and threshold proximity across recent facility measurements.
- **B2B Circular Marketplace & Deal Lifecycle:** Full backend and frontend marketplace connecting `industry_waste` ↔ `recycler_processing` and `recycler_product` ↔ `buyer_demand` listings, weighted match scoring, deal creation, stage progression (`processing` → `dispatched` → `delivered`), atomic remaining-quantity updates, completion, and cancellation (`/api/marketplace/...`).
- **Notifications & Keep-Alive Monitoring:** In-app notification feed (`/api/notifications`), `/health` endpoints on both backend and AI services, and a timezone-aware active-hours self-ping scheduler (`backend/utils/keepAlive.mjs`).
- **Demo Preview Pages (Frontend Only):** [IndustryCredits.jsx](frontend/src/pages/credit/IndustryCredits.jsx), [RecyclerCredits.jsx](frontend/src/pages/credit/RecyclerCredits.jsx), and [RecyclerSubsidies.jsx](frontend/src/pages/Subsidies/RecyclerSubsidies.jsx) pull live scores or marketplace listings where available and clearly label unbacked credit/subsidy estimates as `"Demo data"`.

---

## Screenshots

No application UI screenshots are currently checked into the repository (`frontend/src/assets/hero.png` is a template asset). Capture screenshots from a running local instance (`npm run dev` in `frontend/`) and place them under `docs/screenshots/` before showcasing externally.

---

## Architecture

```mermaid
flowchart LR
    U["Browser SPA (React + Vite)"] -->|"HTTPS / Cookies + Bearer JWT + X-CSRF-Token"| BE["Backend API (Express 5 + Node.js)"]
    U -->|"Direct Signed Upload"| CLD["Cloudinary Storage"]
    BE -->|"Mongoose 9"| DB["MongoDB"]
    BE -->|"Signed URL Management & Cleanup"| CLD
    BE -->|"Google OAuth 2.0"| OAUTH["Google Identity"]
    BE -->|"POST /api/v1/documents/extract + X-AI-Service-Key"| AI["AI Service (FastAPI + PyMuPDF)"]
    AI -->|"SSR-Safe Pinned HTTPS Download"| CLD
    AI -->|"OpenAI SDK Chat Completions"| NIM["NVIDIA NIM API"]
    BE -->|"Every 5 min Keep-Alive (ACTIVE_HOURS)"| BE_H["BACKEND_HEALTH_URL"]
    BE -->|"Every 5 min Keep-Alive (ACTIVE_HOURS)"| AI_H["AI_HEALTH_URL"]
```

---

## Tech Stack

| Layer | Technologies (from package manifests) |
|---|---|
| **Frontend** | React `19.2`, Vite `8.2`, React Router `7.18`, Tailwind CSS `4.3`, Axios `1.19`, Lucide React |
| **Backend** | Node.js `>=22.20`, Express `5.2`, Mongoose `9.9`, Zod `4.4`, Passport Google OAuth 2.0, Helmet `8.3`, `csurf` `1.11`, `express-rate-limit` `8.6`, Cloudinary SDK `2.10` |
| **AI Service** | Python `3.12`, FastAPI `>=0.141`, Pydantic `>=2.13`, PyMuPDF `>=1.28`, `httpx` `>=0.28`, OpenAI Python SDK `>=3.3`, Uvicorn |

---

## Local Setup

### Prerequisites

- Node.js `22.x` and npm `10.x`
- Python `3.12` (`uv` or `venv`)
- MongoDB connection string, Google OAuth 2.0 credentials, Cloudinary account, and an active NVIDIA NIM API key

### 1. Backend (`backend/`)

```bash
cd backend
cp .env.example .env
# Fill in MongoDB, Google OAuth, Cloudinary, JWT secrets, and AI service key
npm install
npm start
```

Runs by default on `http://localhost:4000` (`server.mjs`).

### 2. AI Service (`ai/`)

```bash
cd ai
cp .env.example .env
# Fill in AI_SERVICE_API_KEY (matching backend) and NVIDIA_API_KEY
python -m venv .venv
# Windows: .venv\Scripts\activate
# Linux/macOS: source .venv/bin/activate
pip install -e .
python run.py
```

Runs by default on `http://localhost:8000`.

### 3. Frontend (`frontend/`)

```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:4000/api
npm install
npm run dev
```

Runs by default on `http://localhost:5173`.

### Running Tests, Lint, and Build

```bash
# Backend unit tests (node --test)
cd backend && npm test

# AI unit tests
cd ai && .venv/Scripts/python.exe -m unittest discover -s tests -v

# Frontend lint & production build
cd frontend && npm run lint && npm run build
```

---

## Environment Variables

### Backend (`backend/.env.example`)

| Variable | Description |
|---|---|
| `NODE_ENV`, `PORT`, `BACKEND_URL`, `FRONTEND_URL` | Runtime mode, HTTP port, public URLs (CORS & OAuth callbacks) |
| `MONGO_URL`, `DB_NAME` | MongoDB URI and database name |
| `JWT_ACCESS_SECRET`, `JWT_REGISTRATION_SECRET`, `ACCESS_TOKEN_EXPIRES_IN`, `REFRESH_TOKEN_EXPIRES_IN_DAYS` | Token signing secrets (>=32 chars) and TTLs |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google OAuth 2.0 credentials |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Document storage & signed upload/download keys |
| `AI_SERVICE_URL`, `AI_SERVICE_AUTH_HEADER`, `AI_SERVICE_API_KEY` | AI microservice endpoint & shared secret header |
| `AI_SERVICE_TIMEOUT_MS`, `DOCUMENT_AI_TIMEOUT_MS`, `DOCUMENT_AI_MAX_RETRIES`, `DOCUMENT_AI_RETRY_DELAY_MS` | Backend-to-AI timeout and retry settings |
| `KEEP_ALIVE_ENABLED`, `BACKEND_HEALTH_URL`, `AI_HEALTH_URL`, `KEEP_ALIVE_INTERVAL_MS`, `KEEP_ALIVE_TIMEOUT_MS`, `ACTIVE_HOURS`, `ACTIVE_TIMEZONE` | Keep-alive scheduler config (no `localhost` allowed in production) |

### AI Service (`ai/.env.example`)

| Variable | Description |
|---|---|
| `AI_SERVICE_NAME`, `AI_SERVICE_VERSION`, `AI_ENVIRONMENT`, `AI_HOST`, `AI_PORT`, `AI_LOG_LEVEL` | Service identity, bind host/port, log verbosity |
| `AI_CORS_ENABLED`, `AI_CORS_ORIGINS`, `AI_REQUEST_ID_HEADER` | CORS & `X-Request-ID` propagation |
| `AI_SERVICE_AUTH_HEADER`, `AI_SERVICE_API_KEY` | Shared key authenticating backend calls |
| `AI_MAX_REQUEST_BODY_BYTES`, `AI_ALLOWED_DOCUMENT_HOSTS` | Streaming body limit (`1048576`) & HTTPS host allowlist (`res.cloudinary.com`) |
| `NVIDIA_API_KEY`, `NVIDIA_BASE_URL`, `NVIDIA_PRIMARY_MODEL`, `NVIDIA_FALLBACK_MODEL` | NVIDIA NIM API config (`nvidia/nemotron-3.5-super-vl-120b-a12b` primary, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning` fallback) |
| `NVIDIA_TIMEOUT_SECONDS`, `NVIDIA_MAX_TOKENS`, `NVIDIA_TEMPERATURE`, `NVIDIA_TOP_P`, `NVIDIA_MAX_RETRIES`, `NVIDIA_RETRY_DELAY_SECONDS` | Inference timeout, token budget, and retry controls |
| `AI_PDF_MAX_PAGES`, `AI_PDF_MAX_DOWNLOAD_BYTES`, `AI_PDF_DOWNLOAD_TIMEOUT_SECONDS`, `AI_PDF_RENDER_DPI`, `AI_PDF_IMAGE_QUALITY`, `AI_PDF_PAGES_PER_AI_REQUEST`, `AI_PDF_MAX_AI_REQUESTS` | PDF safety and rendering parameters |
| `AI_MAX_CONCURRENT_EXTRACTIONS`, `AI_PAGE_CONCURRENCY`, `AI_CACHE_TTL_SECONDS`, `AI_CACHE_MAX_ENTRIES` | Request semaphore, bounded page parallelism, and TTL cache |

### Frontend (`frontend/.env.example`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL ending in `/api` (for example `http://localhost:4000/api`) |

---

## API Reference

### Backend (`backend/app.mjs`)

- **Health:** `GET /health`, `GET /api/health`
- **Auth (`/api/auth`):** `GET /csrf`, `GET /google`, `GET /google/callback`, `POST /refresh` (CSRF), `POST /logout` (CSRF)
- **Registration (`/api/registration`):** `GET /session`, `GET /status`, `POST /`, `POST /resubmit`
- **Admin (`/api/admin`):** `GET /registrations`, `GET /registrations/:userId`, `PATCH /registrations/:userId/review`
- **Audit Logs (`/api/audit-logs`):** `GET /` (Admin)
- **Documents (`/api/documents`):**
  - Registration: `POST /upload-signature`, `GET /access-url/:documentId`, `POST /:documentId/extract`
  - Operational: `POST /operational/upload-signature`, `POST /operational/industry/prepare`, `POST /operational/industry/confirm`, `POST /operational/recycler/prepare`
- **Intake (`/api/intake`):**
  - Industry: `POST /industry/measurements`, `GET /industry/measurements`, `GET /industry/measurements/:measurementId`
  - Recycler: `POST /recycler/products`, `GET /recycler/products`, `GET /recycler/products/:listingId`
  - Buyer: `POST /buyer/demands`, `GET /buyer/demands`, `GET /buyer/demands/:listingId`
- **Scores (`/api/scores`):** `GET /latest`, `GET /history`, `GET /measurements/:measurementId`
- **Compliance (`/api/compliance`):** `GET /early-warning`
- **Marketplace (`/api/marketplace`):**
  - Create listings: `POST /industry/waste`, `POST /recycler/processing`, `POST /recycler/product`, `POST /buyer/demand`
  - Browse/Manage: `GET /listings`, `GET /listings/me`, `PATCH /listings/:listingId/close`, `GET /listings/:listingId/matches`
  - Deals: `POST /deals`, `GET /deals/me`, `POST /deals/:dealId/accept`, `PATCH /deals/:dealId/stage`, `POST /deals/:dealId/complete`, `POST /deals/:dealId/cancel`
- **Notifications (`/api/notifications`):** `GET /`, `PATCH /read-all`, `PATCH /:notificationId/read`

### AI Service (`ai/app/main.py`)

- `GET /health` — process liveness check (`200 ok`)
- `GET /ready` — checks `AI_SERVICE_API_KEY` and `NVIDIA_API_KEY` presence (`200` / `503`)
- `POST /api/v1/service/test` — authenticated connectivity test (`X-AI-Service-Key`)
- `POST /api/v1/documents/extract` — extracts schema-validated JSON from a Cloudinary PDF (`cto`, `gst_certificate`, `lab_report`, `certificate_of_analysis`)

---

## Deployment (Render + Vercel)

### 1. AI Service on Render (Python Web Service)

- **Root Directory:** `ai`
- **Build Command:** `pip install -e .`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/health`
- **Environment:** Set `AI_ENVIRONMENT=production`, a rotated `NVIDIA_API_KEY`, a strong `AI_SERVICE_API_KEY`, and `AI_ALLOWED_DOCUMENT_HOSTS=res.cloudinary.com`.

### 2. Backend API on Render (Node Web Service)

- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/health`
- **Environment:** Set `NODE_ENV=production`, `BACKEND_URL`, `FRONTEND_URL` (your Vercel URL), `GOOGLE_CALLBACK_URL`, `AI_SERVICE_URL` (your Render AI service HTTPS URL), `AI_SERVICE_API_KEY`, `MONGO_URL`, Cloudinary secrets, and keep-alive variables:
  - `BACKEND_HEALTH_URL=https://<your-backend>.onrender.com/health`
  - `AI_HEALTH_URL=https://<your-ai-service>.onrender.com/health`
  - `ACTIVE_HOURS=08:00-23:00`
  - `ACTIVE_TIMEZONE=Asia/Kolkata`
  - **Important:** Do **not** use `localhost`, `127.0.0.1`, or `0.0.0.0` in `BACKEND_HEALTH_URL` or `AI_HEALTH_URL` in production; `backend/utils/keepAlive.mjs` explicitly rejects and skips localhost URLs when `NODE_ENV=production`.

### 3. Frontend on Vercel (Vite SPA)

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_URL=https://<your-backend>.onrender.com/api`
- Ensure SPA fallback rewrites unknown routes to `/index.html` if deep-linking directly to React Router paths.

### 4. External Keep-Alive Monitor Setup (Required for Sleeping Free Tiers)

> A sleeping Render free-tier web service pauses its Node.js event loop and therefore **cannot wake itself** using its own internal `setInterval` scheduler. The backend's built-in scheduler (`keepAlive.mjs`) helps keep both services warm while awake during `ACTIVE_HOURS`, but an **external monitor** is required to wake them after sleep or restarts.

Recommended setup (e.g., **UptimeRobot**, **Better Stack**, or **cron-job.org**):

1. Create **two HTTP(S) monitors**:
   - Monitor 1: `GET https://<your-backend>.onrender.com/health`
   - Monitor 2: `GET https://<your-ai-service>.onrender.com/health`
2. Set the check interval to **5 minutes** (matching free-tier idle timeouts).
3. Set request timeout to **10–15 seconds** (Render cold starts may exceed 5s initially).
4. Treat HTTP `200` as healthy (`/health` on the backend returns `503` if MongoDB is disconnected, so alerts surface DB outages too).
5. Optionally configure maintenance windows on the external monitor to align with your `ACTIVE_HOURS` window in `ACTIVE_TIMEZONE` so free instance hours are conserved outside working hours.

---

## Roadmap

The following components have Mongoose schemas or UI placeholders on disk but are **not** yet implemented as live backend routes, services, or AI agents:

- **Persisted Recovery Credit Ledger & Issuance Workflow** (`backend/models/creditLedger.model.mjs`)
- **Admin User Directory, Account Suspension, & Profile/My Documents Endpoints** (currently `WorkspacePlaceholder` routes in `AppRoutes.jsx`)
- **Subsidy Scheme Registry & Subsidy Agent** (`backend/models/subsidyScheme.model.mjs`)
- **Restoration Sites, Claims, & Knowledge Base** (`restorationSite.model.mjs`, `restorationClaims.model.mjs`, `restorationKnowledge.model.mjs`)
- **Planned AI Agents (Not Yet Implemented):** Plain-Language Explainer Agent, Registration Trust Agent, Credit Verification Assist Agent, Subsidy Eligibility Agent, and Restoration Matching Agent.
