# ReLeaf 2.0 — Codebase Modules Reference

This document maps each implemented module to its exact files, inputs, outputs, and cross-module connections.

---

## 1. Auth, OAuth & Registration Onboarding

- **Purpose:** Authenticates users via Google OAuth 2.0, issues short-lived access JWTs, manages rotating refresh tokens (`HttpOnly` cookies) with CSRF validation, and handles multi-role onboarding (`industry`, `recycler`, `buyer`) plus rejection resubmission.
- **Files:**
  - Backend: [auth.routes.mjs](backend/routes/auth/auth.routes.mjs), [auth.controller.mjs](backend/controllers/auth/auth.controller.mjs), [auth.service.mjs](backend/services/auth/auth.service.mjs), [auth.mjs](backend/middlewares/auth.mjs), [authTokens.mjs](backend/utils/authTokens.mjs), [passport.mjs](backend/utils/passport.mjs), [cookieOptions.mjs](backend/utils/cookieOptions.mjs), [csrf.mjs](backend/utils/csrf.mjs), [oauthState.mjs](backend/utils/oauthState.mjs)
  - Registration: [registration.routes.mjs](backend/routes/registration/registration.routes.mjs), [registration.controller.mjs](backend/controllers/registration/registration.controller.mjs), [resubmit.controller.mjs](backend/controllers/registration/resubmit.controller.mjs), [status.controller.mjs](backend/controllers/registration/status.controller.mjs), [registration.service.mjs](backend/services/registration/registration.service.mjs), [resubmit.service.mjs](backend/services/registration/resubmit.service.mjs), [registration.validator.mjs](backend/validators/registration/registration.validator.mjs), [resubmit.validator.mjs](backend/validators/registration/resubmit.validator.mjs), [registrationAuth.mjs](backend/middlewares/registrationAuth.mjs)
  - Models: [users.model.mjs](backend/models/users.model.mjs), [refreshToken.model.mjs](backend/models/refreshToken.model.mjs), [registrationUploadSession.model.mjs](backend/models/registrationUploadSession.model.mjs)
  - Frontend: [AuthContext.jsx](frontend/src/context/AuthContext.jsx), [api.js](frontend/src/services/api.js), [auth.service.js](frontend/src/services/auth.service.js), [registration.service.js](frontend/src/services/registration.service.js), [Login.jsx](frontend/src/pages/auth/Login.jsx), [AuthCallback.jsx](frontend/src/pages/auth/AuthCallback.jsx), [RegistrationEntry.jsx](frontend/src/pages/registration/RegistrationEntry.jsx), [RegisterIndustry.jsx](frontend/src/pages/auth/RegisterIndustry.jsx), [RegisterRecycler.jsx](frontend/src/pages/auth/RegisterRecycler.jsx), [RegisterBuyer.jsx](frontend/src/pages/auth/RegisterBuyer.jsx), [RegistrationStatus.jsx](frontend/src/pages/auth/RegistrationStatus.jsx)
- **Inputs:** Google OAuth profile/callback, role-specific onboarding payloads (`industry`, `recycler`, `buyer`), Cloudinary document reference (`cto` or `gst_certificate`), `refresh_token` + CSRF token cookies.
- **Outputs:** Signed JWT access token + safe user profile summary, rotated `HttpOnly` refresh cookie + `csrf_token`, user registration status (`pending` / `approved` / `rejected`).
- **Connections:** Uses Document module for CTO/GST uploads & AI extraction hints; triggers Notification & Admin review queue upon submission/resubmission.

---

## 2. Admin Approval & Audit Log

- **Purpose:** Lets pre-provisioned `admin` accounts inspect pending/reviewed applications alongside extracted document fields, approve or reject registrations with reasons, and view an immutable audit trail.
- **Files:**
  - Backend: [admin.routes.mjs](backend/routes/admin/admin.routes.mjs), [admin.controller.mjs](backend/controllers/admin/admin.controller.mjs), [adminRegistration.service.mjs](backend/services/admin/adminRegistration.service.mjs), [adminRegistrationDetail.service.mjs](backend/services/admin/adminRegistrationDetail.service.mjs), [adminReview.service.mjs](backend/services/admin/adminReview.service.mjs), validators in `backend/validators/admin/`, [audit.routes.mjs](backend/routes/audit/audit.routes.mjs), [audit.controller.mjs](backend/controllers/audit/audit.controller.mjs), [audit.service.mjs](backend/services/audit/audit.service.mjs), [auditLog.model.mjs](backend/models/auditLog.model.mjs)
  - Frontend: [admin.service.js](frontend/src/services/admin.service.js), [audit.service.js](frontend/src/services/audit.service.js), [AdminDashboard.jsx](frontend/src/pages/admin/AdminDashboard.jsx), [AdminRegistrations.jsx](frontend/src/pages/admin/AdminRegistrations.jsx), [AdminRegistrationReview.jsx](frontend/src/pages/admin/AdminRegistrationReview.jsx), [AdminAuditLog.jsx](frontend/src/pages/admin/AdminAuditLog.jsx)
- **Inputs:** Filter queries (`status`, `role`, `search`, pagination), review action (`approved` / `rejected`) and optional rejection notes.
- **Outputs:** Registration lists/details with signed document URLs, updated `User` approval status, append-only `AuditLog` entries (update/delete hooks throw immutability errors).
- **Connections:** Dispatches user notifications (`notification.service.mjs`) and generates signed Cloudinary URLs via `document.service.mjs`.

---

## 3. Document Upload & AI Extraction Bridge

- **Purpose:** Issues signed Cloudinary upload parameters for registration and operational PDFs, tracks upload sessions, invokes the Python AI microservice with authenticated requests, stores extraction results on `Document`, and supports Industry measurement confirmation from lab reports.
- **Files:**
  - Backend: [document.routes.mjs](backend/routes/document/document.routes.mjs), [document.controller.mjs](backend/controllers/document/document.controller.mjs), [operationalDocument.controller.mjs](backend/controllers/document/operationalDocument.controller.mjs), [document.service.mjs](backend/services/document/document.service.mjs), [documentAI.service.mjs](backend/services/document/documentAI.service.mjs), [operationalDocument.service.mjs](backend/services/document/operationalDocument.service.mjs), [document.validator.mjs](backend/validators/document/document.validator.mjs), [documentAI.mjs](backend/utils/documentAI.mjs), [documentUpload.mjs](backend/utils/documentUpload.mjs), [cloudinaryCleanup.mjs](backend/utils/cloudinaryCleanup.mjs)
  - Models: [document.model.mjs](backend/models/document.model.mjs), [operationalUploadSession.model.mjs](backend/models/operationalUploadSession.model.mjs)
  - Frontend: [document.service.js](frontend/src/services/document.service.js), [DocumentUpload.jsx](frontend/src/components/auth/DocumentUpload.jsx), [OperationalDocumentUpload.jsx](frontend/src/components/intake/OperationalDocumentUpload.jsx), [ExtractionStatus.jsx](frontend/src/components/intake/ExtractionStatus.jsx)
- **Inputs:** PDF upload signature requests (`documentType`: `cto`, `gst_certificate`, `lab_report`, `certificate_of_analysis`), Cloudinary metadata, `confirm` measurement edits.
- **Outputs:** Signed Cloudinary upload tokens, short-lived signed access URLs, persisted `Document.extraction` state (`pending`/`processing`/`completed`/`failed`), and confirmed `Measurement` records.
- **Connections:** Calls AI service (`POST /api/v1/documents/extract`); `confirmIndustryMeasurement` atomically creates a `Measurement`, links `Document.entityId`, and triggers `score.service.mjs`.

---

## 4. Facility & Operational Intake

- **Purpose:** Manages operational records submitted by approved users: Industry effluent `Measurement`s, Recycler product offerings (backing `recycler_product` listings with capacity & CoA links), and Buyer procurement requirements (`buyer_demand` listings).
- **Files:**
  - Backend: [intake.routes.mjs](backend/routes/intake/intake.routes.mjs), [intake.controller.mjs](backend/controllers/intake/intake.controller.mjs), [intake.service.mjs](backend/services/intake/intake.service.mjs), [intake.validator.mjs](backend/validators/intake/intake.validator.mjs), [measurement.model.mjs](backend/models/measurement.model.mjs), [capacity.mjs](backend/utils/capacity.mjs)
  - Frontend: [intake.service.js](frontend/src/services/intake.service.js), [IndustryIntake.jsx](frontend/src/pages/intake/IndustryIntake.jsx), [RecyclerIntake.jsx](frontend/src/pages/intake/RecyclerIntake.jsx), [BuyerIntake.jsx](frontend/src/pages/intake/BuyerIntake.jsx)
- **Inputs:** Strict Zod-validated effluent readings (`ammoniacalN`, `tkn`, `ph`, `effluentVolume`, `sampleDate`, `sector`, optional NABL lab info), Recycler batch details (`productType`, `originalQuantityTonnes`, `offerPricePerKg`, quality metrics), Buyer demand specs.
- **Outputs:** Persisted `Measurement` or `MarketplaceListing` documents, capacity utilization summaries.
- **Connections:** Creating an Industry measurement links any `lab_report` `Document` inside a Mongoose transaction and invokes Score calculation; Recycler/Buyer records feed directly into Marketplace matching.

---

## 5. Nitrogen Recovery Score Engine

- **Purpose:** Deterministically computes recoverable nitrogen mass (`kg/day`), compliance ratio relative to the `50 mg/L` CPCB ammoniacal nitrogen reference, recovery viability, recoverable value per kg, and illustrative pre/post-subsidy gross value ranges.
- **Files:**
  - Backend: [score.routes.mjs](backend/routes/score/score.routes.mjs), [score.controller.mjs](backend/controllers/score/score.controller.mjs), [score.service.mjs](backend/services/score/score.service.mjs), [score.validator.mjs](backend/validators/score/score.validator.mjs)
  - Frontend: [score.service.js](frontend/src/services/score.service.js), [IndustryScore.jsx](frontend/src/pages/score/IndustryScore.jsx), `frontend/src/components/score/`
- **Inputs:** Measurement readings (`ammoniacalN`, `effluentVolume`, `sector`).
- **Outputs:** Structured `measurement.score` object persisted on `Measurement` (`score.status`: `completed` or `failed`) + paginated history endpoints.
- **Connections:** Invoked automatically on manual intake and AI lab-report confirmation; consumed by Industry Dashboard, Industry Score, Industry Credits preview, and Marketplace waste-listing creation.

---

## 6. Compliance Early Warning

- **Purpose:** Analyzes historical facility `Measurement` records to detect consecutive worsening ammoniacal nitrogen trends, CPCB 50 mg/L proximity, and sudden concentration spikes.
- **Files:**
  - Backend: [compliance.routes.mjs](backend/routes/compliance/compliance.routes.mjs), [compliance.controller.mjs](backend/controllers/compliance/compliance.controller.mjs), [compliance.service.mjs](backend/services/compliance/compliance.service.mjs)
  - Frontend: [compliance.service.js](frontend/src/services/compliance.service.js), [IndustryCompliance.jsx](frontend/src/pages/compliance/IndustryCompliance.jsx)
- **Inputs:** Authenticated `industry` user's recent `Measurement` documents ordered chronologically.
- **Outputs:** `alertLevel` summary, trend metrics, threshold distance, and readable warning flags.
- **Connections:** Consumed by Compliance page and `IndustryDashboard.jsx`.

---

## 7. Circular B2B Marketplace & Deal Lifecycle

- **Purpose:** Connects waste streams (`industry_waste` ↔ `recycler_processing`) and recovered products (`recycler_product` ↔ `buyer_demand`) with scored candidate matching and transactional deal management.
- **Files:**
  - Backend: [marketplace.routes.mjs](backend/routes/marketplace/marketplace.routes.mjs), [marketplace.controller.mjs](backend/controllers/marketplace/marketplace.controller.mjs), [marketplace.service.mjs](backend/services/marketplace/marketplace.service.mjs), [marketplaceMatching.service.mjs](backend/services/marketplace/marketplaceMatching.service.mjs), [marketplace.validator.mjs](backend/validators/marketplace/marketplace.validator.mjs), [marketplaceListing.model.mjs](backend/models/marketplaceListing.model.mjs), [deal.model.mjs](backend/models/deal.model.mjs)
  - Frontend: [marketplace.service.js](frontend/src/services/marketplace.service.js), [IndustryMarketplace.jsx](frontend/src/pages/marketplace/IndustryMarketplace.jsx), [RecyclerMarketplace.jsx](frontend/src/pages/marketplace/RecyclerMarketplace.jsx), [BuyerMarketplace.jsx](frontend/src/pages/marketplace/BuyerMarketplace.jsx), [MarketplaceDeals.jsx](frontend/src/pages/marketplace/MarketplaceDeals.jsx)
- **Inputs:** Listing creation payloads (`measurementId` for waste; accepted wastes/technologies/capacity for processing; product offers; buyer demands), `matchListingSchema` deal proposals, lifecycle actions (`accept`, `stage`, `complete`, `cancel`).
- **Outputs:** Ranked matching candidates with criterion flags, persisted `Deal` documents, atomically updated `remainingQuantityKgPerDay` / `remainingCapacityKgPerDay`, and role-scoped deal history.
- **Connections:** Consumes Industry `Measurement` + Score outputs and Recycler capacity utilities (`capacity.mjs`); triggers counterparty notifications (`notification.service.mjs`).

---

## 8. Notifications, Keep-Alive & AI Extraction Service

- **Notifications:** [notification.routes.mjs](backend/routes/notification/notification.routes.mjs), [notification.controller.mjs](backend/controllers/notification/notification.controller.mjs), [notification.service.mjs](backend/services/notification/notification.service.mjs), [notification.model.mjs](backend/models/notification.model.mjs), frontend `NotificationContext.jsx` and `components/notifications/`.
- **Health & Keep-Alive:** [health.mjs](backend/routes/health.mjs) (`GET /health`, `GET /api/health`), [keepAlive.mjs](backend/utils/keepAlive.mjs), [server.mjs](backend/server.mjs), [ai/app/api/health.py](ai/app/api/health.py).
- **AI Document Service:** Standalone Python service in `ai/app/` — see [AI.md](AI.md) for architecture, hardening, models, and evaluation details.
- **Frontend Demo Preview Pages (No Dedicated Ledger/Subsidy Backend Yet):** [IndustryCredits.jsx](frontend/src/pages/credit/IndustryCredits.jsx), [RecyclerCredits.jsx](frontend/src/pages/credit/RecyclerCredits.jsx), [RecyclerSubsidies.jsx](frontend/src/pages/Subsidies/RecyclerSubsidies.jsx).

---

## Roadmap (Models / Placeholders Without Active Implementation)

- **Backend Models Unused by Live Routes:** [creditLedger.model.mjs](backend/models/creditLedger.model.mjs), [subsidyScheme.model.mjs](backend/models/subsidyScheme.model.mjs), [restorationSite.model.mjs](backend/models/restorationSite.model.mjs), [restorationClaims.model.mjs](backend/models/restorationClaims.model.mjs), [restorationKnowledge.model.mjs](backend/models/restorationKnowledge.model.mjs).
- **Frontend Placeholders (`WorkspacePlaceholder` in [AppRoutes.jsx](frontend/src/routes/AppRoutes.jsx)):** `/admin/users`, `/admin/restoration-claims`, `/admin/subsidy-schemes`, `/industry/profile`, `/recycler/profile`, `/buyer/profile`.
- **Planned AI Agents:** Plain-Language Explainer Agent, Registration Trust Agent, Credit Verification Assist Agent, Subsidy Eligibility Agent, Restoration Bonus Agent.
