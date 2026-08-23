# ReLeaf — Full Module Specifications

---

## Module 0 — Authentication & Registration (Final)

### 1. Concept

Every signup: fill form → upload one document → Admin approves/rejects. Document and verification rules differ by role.

### 2. Roles Overview

| Role | Document | Proves |
|---|---|---|
| Industry | CTO (Consent to Operate) | Real, operating, pollution-compliant factory |
| Recycler | CTO (Consent to Operate) | Real facility legally permitted to process waste |
| Buyer | GST Certificate | Real registered Indian business |
| Admin | None | Pre-provisioned, never self-registered |

Recycler uses CTO, not Hazardous Waste Authorization: that authorization only applies if the specific waste is Schedule-listed hazardous, which is unconfirmed for our streams (spent wash, textile effluent). CTO is guaranteed for every recycler regardless. If Hazardous Waste Authorization does apply, it appears as a section within the same combined CTO document in most states.

### 3. Registration Form Fields (per role)

| Field | Industry | Recycler | Buyer |
|---|---|---|---|
| Company name | ✅ | ✅ | ✅ |
| Business address | ✅ | ✅ | ✅ |
| Contact person + phone/email | ✅ | ✅ | ✅ |
| Sector type (dairy/distillery/textile/etc.) | ✅ | — | — |
| Pollution category (Red/Orange/Green/White) | ✅ | — | — |
| Recovery technology used | — | ✅ | — |
| Processing capacity (tonnes/day or KLD) | — | ✅ | — |
| Product(s) they intend to buy | — | — | ✅ |
| Document upload | CTO | CTO | GST Certificate |

### 4. Verification Rules — What Admin Checks on the Document

**Industry (CTO):**

| Field on document | Check |
|---|---|
| Unit name | Matches signup name |
| Validity dates | Not expired |
| Issuing SPCB + state | Matches declared location |
| Pollution category | Matches form's self-selected category |
| Discharge limit + effluent volume | Record as Score Engine baseline |
| Consent number | Unique ID for future cross-check |

**Recycler (CTO):**

| Field on document | Check |
|---|---|
| Unit name | Matches signup name |
| Validity dates | Not expired |
| Issuing SPCB + state | Matches declared location |
| Authorized activity description | Must state recycling/recovery/treatment, not discharge only |
| Hazardous Waste Authorization section (if present) | Bonus signal, not required |

**Buyer (GST Certificate):**

| Field on document | Check |
|---|---|
| GSTIN | Valid format |
| Legal business name | Matches signup name |
| Registration status | Active (not cancelled/suspended) |

### 5. Verification Strength by Role

| Role | Strength | Reason |
|---|---|---|
| Industry | Strong | Document content = usable Score Engine data |
| Recycler | Strong | Document proves legal right to process; capacity is self-declared, not verified |
| Buyer | Moderate | GSTIN confirms real business; declared products/sector not government-verified |

Buyer's lighter bar is intentional, not a shortcut — buyers don't generate or handle waste, so they carry the least compliance risk in the chain. GSTIN is also the only field that's live-checkable for free against the government GST portal — good Version 2 upgrade, not needed for prototype.

### 6. Flow & Status

Pending (submitted) → Admin reviews form + document → Approved (active, can log in) or Rejected (reason given, can re-submit) → Suspended possible later if fraud is found post-approval.

### 7. Prototype Scope

Admin visually checks document against the fields above and makes a judgment call — no automated cross-verification (live GST lookup, capacity matching) needed for the demo. Approve/Reject + document-viewer pattern is reused in Module 9 (Restoration Site claim review).

---

## Module 1 — Admin Control Center (Final)

### 1. Concept

Admin is the only role that sees the whole platform at once — approving new users, watching live nitrogen/marketplace numbers, and making judgment calls wherever automation shouldn't decide alone.

### 2. Feature List

| Feature | What it does |
|---|---|
| Pending Approvals Queue | Reviews new signups (form + CTO/GST document) → Approve/Reject |
| Global Oversight Dashboard | Platform-wide live numbers |
| User Directory | Search/filter/manage all approved users |
| Document Viewer | In-browser viewer, reused across modules |
| Audit Log | Permanent record of every admin action |
| Restoration Claims Review | Reviews Industry site-cleanup claims from Module 9 |
| Credit Verification Assist Agent output | Shows agent's confidence flag on each claim before Admin decides |
| Subsidy Scheme Registry | Admin adds/updates entries in the Subsidy Agent's knowledge base |

### 3. Global Oversight Dashboard — Metrics

| Category | Shown |
|---|---|
| Nitrogen impact | Total scored, total recovered, this month vs last |
| Users | Active count per role, pending approvals count |
| Marketplace | Total transactions, ₹ value traded, average deal size |
| Compliance | Active early-warning flags, resolved vs open |
| Credits | Recovery Credits issued, Restoration Bonus (pilot-labeled), retired, in circulation |

### 4. Pending Approvals Queue

Filter by role → click application → view form + document side-by-side → Approve (active, notified) or Reject (reason required, notified, can re-apply).

### 5. Restoration Claims Review (ties to Module 9)

Industry submits site + geotagged photos + description → Credit Verification Assist Agent pre-reviews and flags a confidence level → Admin sees claim + confidence flag together → Admin approves (credit issued) or rejects (site returns to Available).

Rule carried over: the agent never auto-approves — it only assists. Admin always makes the final call on anything that issues real credit value.

### 6. User Directory

Search/filter by role, status, region, sector. Profile view shows company details, document, transaction history. Suspend/Reactivate available for accounts found non-compliant after approval.

### 7. Audit Log

Permanent record of: user approved/rejected, user suspended/reactivated, restoration claim approved/rejected, subsidy scheme added/updated. Who, what, when, why.

### 8. Prototype Scope

All buildable at small scale — a handful of seeded pending users, a couple of seeded restoration claims, live dashboard numbers pulled from real Module 3/7/8 data, not fabricated. Same discipline as every other module: real logic, small dataset.

---

## Module 2 — Facility & Operational Data Intake (All Roles)

### 1. Concept

Every role feeds different data into the platform because they do different things: Industry reports what it wastes, Recycler reports what it can sell, Buyer reports what it wants to buy. Same principle throughout — use data they'd already have anyway, don't invent new paperwork.

### 2. Who Submits What

| Role | Feeds into | Data type |
|---|---|---|
| Industry | Score Engine (Module 3) | Waste/effluent data |
| Recycler | Marketplace listing / Matching Engine | Product-for-sale data |
| Buyer | Matching Engine | Product-demand data |

### 3. Industry — Fields

| Field | Research basis | Varies by sector? |
|---|---|---|
| Ammoniacal N (mg/L) | CPCB Schedule VI parameter | ✅ range check |
| TKN (mg/L) | CPCB Schedule VI parameter | ✅ range check |
| pH | Standard NABL report field | — |
| Effluent volume (KLD) | Matches CTO/Form V unit | — |
| Sample date | Trend detection | — |
| Lab accreditation (NABL Y/N) | Trust signal | — |

**Document: Lab Report (PDF)**

| Extract | Purpose |
|---|---|
| Ammoniacal N value | Score Engine input |
| TKN value | Score Engine input |
| pH | Recovery-readiness signal |
| Sample date | Trend tracking |
| Lab name/accreditation | Trust score |

### 4. Recycler — Fields

| Field | Research basis |
|---|---|
| Product type (Ammonium Sulphate / CBG / FOM) | Part 4 product list |
| Batch quantity available (tonnes) | Marketplace listing size |
| Ammoniacal N content (%) | FCO minimum: ≥20.6% for Ammonium Sulphate |
| Moisture (%) | FCO maximum: ≤1.0% |
| Batch/production date | Freshness, traceability |
| Offer price (₹/tonne) | Marketplace listing |

**Document: Certificate of Analysis (CoA)**

| Extract | Purpose |
|---|---|
| Ammoniacal N % | Check against FCO's 20.6% minimum |
| Moisture % | Check against FCO's 1.0% maximum |
| Free acidity % | FCO quality parameter |
| Sulphur % | FCO minimum: ≥23.0% |
| Batch number | Traceability |
| Testing lab name | Trust signal, same NABL logic as Industry |

Note: this CoA/FCO-spec check tells us whether the product is FCO-grade quality — it does not answer whether recovered/recycled Ammonium Sulphate is legally eligible for FCO certification and NBS subsidy at that rate, which remains our open unverified question.

### 5. Buyer — Fields

| Field | Research basis |
|---|---|
| Product wanted (Ammonium Sulphate / CBG / FOM) | Matches Recycler's listing categories |
| Required quantity (tonnes, one-time or recurring) | Matching Engine input |
| Minimum purity/spec required (%) | Buyer's own procurement standard |
| Delivery location | Logistics matching |
| Target price range (₹/tonne) | Matching Engine input |

No document required here — GST from Module 0 already confirms Buyer's business legitimacy. Product-demand data is self-declared, same trust tier as Module 0's "moderate" Buyer verification.

### 6. Validation Pattern (all roles)

| Check | Applies to |
|---|---|
| Missing required field | All |
| Value outside sector/product realistic range | Industry (sector), Recycler (FCO spec) |
| Duplicate entry for same period | Industry, Recycler |

### 7. Prototype Scope

Industry: manual entry + PDF/GenAI extraction, full build. Recycler: manual listing form + CoA upload (same GenAI extraction pattern, reused). Buyer: manual demand form only — no document, so no extraction logic needed here, lightest of the three to build.

Open item still carried forward: BOD/COD as Score Engine inputs for distillery/dairy's two-step chain — undecided. Open item still carried forward: FCO/NBS eligibility for recovered Ammonium Sulphate — the CoA check above validates product quality, not subsidy eligibility.

---

## Module 3 — Nitrogen Score Engine (Final)

### 1. Concept

This module takes the raw numbers Module 2 collected (ammoniacal N, effluent volume) and turns them into something a factory can actually act on: is this waste a legal risk, and is it worth money? Every output is a deterministic formula run on real research data — never an LLM guess. GenAI's only job downstream is explaining the result in plain language, never producing it.

Each output below is tagged with a confidence tier, so if a judge asks "is this formula scientific," the answer is instant and specific rather than defensive:

| Tier | Meaning |
|---|---|
| 🟢 Standard method | Used by regulators globally (EPA, CPCB) — not our invention |
| 🟡 Verified Indian data | Real government/market figures |
| 🟠 Illustrative modelling | Our own Part 4 research, built on stated assumptions, pending a real vendor quote |

### 2. Inputs (from Module 2 + Module 0, nothing new asked)

| Input | Source |
|---|---|
| Ammoniacal N (mg/L) | Module 2 |
| Effluent volume (KLD) | Module 2 |
| Sector type | Module 0 profile |

### 3. Output 1 — Total Nitrogen Mass 🟢

| | |
|---|---|
| Formula | Mass (kg/day) = Ammoniacal N (mg/L) × Volume (KLD) ÷ 1000 |
| Purpose | Converts a lab concentration into an actual sellable quantity |
| Basis | Standard mass-loading equation (Load = Concentration × Flow) — the same method the US EPA's NPDES Loading Tool uses to calculate pollutant discharge, and the principle behind CPCB's own load-based standards. Universal, not proprietary. |

### 4. Output 2 — Compliance Ratio 🟡

| | |
|---|---|
| Formula | Ammoniacal N (mg/L) ÷ 50 (legal limit) |
| >1.0 | Currently non-compliant |
| Approaching 1.0 | Feeds Module 6's early-warning trigger |
| Purpose | Answers "am I in legal trouble" |
| Basis | 50 mg/L is CPCB's actual ammoniacal-nitrogen discharge limit under the Environment (Protection) Rules, 1986, Schedule VI — confirmed unchanged in the 2026 norms |

### 5. Output 3 — Recoverable Value Range 🟠

Pulled directly from Part 4's profit-per-kg-N research (before/after subsidy):

| Sector | ₹/kg N — before subsidy | ₹/kg N — after subsidy |
|---|---|---|
| Distillery | +0 to +30 | +15 to +55 |
| Pharma | 0 to +15 | +1 to +18 |
| Textile | 0 to –25 | +1 to –22 |
| Dairy | –65 to –115 | –40 to –100 |
| Sewage/STP | No product possible | — |

| | |
|---|---|
| Formula | Value range (₹/day) = Nitrogen Mass (kg/day) × sector's ₹/kg N range |
| Basis | The multiplication itself is trivial, correct arithmetic — mass × price = value. The uncertainty lives entirely in the ₹/kg-N inputs, which come from Part 4's illustrative modelling (₹5 crore plant, 10-year payback, 100 tonnes N/year assumptions), not a verified India cost |
| Judge-ready line | "The formula is standard — mass times price. The honest caveat is the price range itself, built from global-study cost data and India-verified market prices, clearly labeled pending a real vendor quote. We'd rather show a labeled estimate than a fake precise number." |

### 6. Output 4 — Sector Viability Class 🟠

| Range sign | Class shown |
|---|---|
| Positive both ends | Viable |
| Straddles zero | Marginal |
| Negative both ends, even after subsidy | Loss-making |

Inherits Output 3's confidence tier directly — it's a bucketing of the same illustrative ₹/kg-N ranges, not a separate calculation. Shown plainly, including loss-making cases — no hiding a bad number.

### 7. Output 5 — Segregation Flag (Textile only) 🟡

| Condition | Flag shown |
|---|---|
| Textile sector + ammoniacal N in ~40–50 mg/L range | "Stream appears diluted — segregate before mixing for recovery economics to apply" |
| Textile sector + ammoniacal N well above that | No flag — stream already usable |

Basis: directly observed pattern from Part 4 waste-characterization data — textile nitrogen is strong only at source (up to 1,257 mg/L), drops to 40–50 mg/L once mixed with the rest of the plant's discharge. Verified pattern, not modelled economics.

### 8. Output 6 — Product Type 🟢

Defaults to Ammonium Sulphate for all recoverable sectors (the common output of ammonia stripping). Direct sector mapping, no calculation, no confidence question applies.

### 9. Scope decision — BOD/COD, resolved

Distillery and Dairy are two-step chains (biogas first, ammonium sulphate second per Part 4), but biogas revenue depends on BOD/COD, which Module 2 doesn't capture. Resolution: v1 score stays nitrogen-only and says so explicitly — a footnote on Distillery/Dairy results: "This sector also typically yields biogas revenue via anaerobic digestion, not included in this score." Honest scoping beats a fake or silently missing number.

### 10. Dashboard display decision, resolved

Open question was full range vs. a collapsed midpoint. Resolution: show the full range as the primary number. A confident single number invites "how exact is that?" — a range is honest about what illustrative modelling supports. A midpoint can sit above the range as a scannable headline, but the range stays visible, never hidden behind a tooltip.

### 11. Full Output Summary

| Field | Type | Confidence |
|---|---|---|
| Total Nitrogen Mass (kg/day) | Deterministic | 🟢 Standard method |
| Compliance Ratio | Deterministic | 🟡 Verified Indian data |
| Recoverable Value Range (₹/day) | Deterministic | 🟠 Illustrative modelling |
| Sector Viability Class | Deterministic | 🟠 Illustrative modelling |
| Segregation Flag (Textile only) | Deterministic | 🟡 Verified pattern |
| Product Type | Deterministic | 🟢 Direct mapping |
| Plain-language explanation | GenAI — explains only, never calculates | — |

Dashboard note: show the confidence tier as a small badge next to each output. A judge who sees "🟠 Illustrative — vendor quote pending" trusts the platform more, not less — it shows you know exactly which numbers are solid and which aren't.

### 12. Prototype Scope

All six outputs are formula-driven and fully buildable — no ML model needed, just research data as lookup tables plus a one-field confidence tag per output. GenAI wraps the numbers in plain language for the dashboard. Sewage/STP sector shows "no recoverable product" honestly rather than a forced score.

---

## Module 5 — GenAI Plain-Language Explainer (Detailed)

### Full AI Inventory — ReLeaf Platform

**GenAI (single-step, language-only, never calculates or judges)**

| # | Name | Module(s) | Purpose | How it works |
|---|---|---|---|---|
| 1 | Document Extraction | Module 0 (CTO/GST at registration) + Module 2 (Lab Report/CoA at data intake) | Reads a digital PDF, pulls out structured fields | Upload → GenAI extracts fields → shown to user/Admin for confirmation before saving. Same capability, reused across two modules — not two separate builds. Never modifies, calculates, or auto-approves anything. |
| 2 | Plain-Language Explainer | Module 5, displayed on Module 4 (Dashboard) | Turns Module 3's deterministic numbers into a short honest paragraph a plant manager can understand | Structured hand-off from Score Engine (numbers only, no raw data) → GenAI writes 3–4 sentences → cached, regenerated only if the score changes. Strictly forbidden from introducing any number not already on the dashboard. |

**Agentic AI (multi-step, always ends in human decision)**

| # | Name | Module(s) | Job | Admin/User still decides? |
|---|---|---|---|---|
| 3 | Subsidy Discovery Agent | Standalone, used by Industry + Recycler | Searches curated scheme knowledge base, dual-role output | User applies themselves |
| 4 | Registration Trust Agent | Module 0/1 | Web-searches the applicant's public reputation, compiles it as supporting points alongside the CTO/GST document | Admin makes final Approve/Reject |
| 5 | Restoration Agent | Module 9, two stages | Stage 1: discovers + lists government polluted sites by location, removes claimed sites from view. Stage 2: cross-checks geotagged photos against the claimed site to flag plausibility | Admin makes final Approve/Reject |

**Total: 2 GenAI + 3 Agentic AI = 5 AI touchpoints, across Modules 0, 1, 2, 3/5, 4, and 9.**

---

## Module 6 — Compliance Early-Warning (Detailed)

### 1. Concept, Plain English

Module 3 tells a factory "you're over the limit today." This module answers a more useful question: "are you heading toward a breach, even if you're not there yet?" It looks at a facility's readings over time and warns them before the breach happens — not after they've already been fined.

### 2. Inputs

- A facility's Compliance Ratio history (from Module 3, one value per data submission over time)
- Minimum 2 readings needed to detect any trend at all; 3+ readings enable a more robust projection (see below)

### 3. The fix — why "pull 3, but formula only uses 2" was a problem

The original logic said "pull the last 3 readings," but the rate formula only used the latest 2, silently ignoring the third. That's a real gap — if a judge asks "why fetch 3 points and only use 2," there's no good answer. Fixed below by actually using all available readings.

### 4. Deterministic Trend Logic (No AI — Simple Math) 🟢

| Readings available | Method used |
|---|---|
| Exactly 2 | 2-point rate: (Latest Ratio − Previous Ratio) ÷ days between readings |
| 3 or more | Linear regression slope across all available readings — still basic statistics, not a forecasting model, but uses every data point instead of discarding one |

**Step-by-step:**

1. Pull all available Compliance Ratio readings, in date order
2. If 2 readings → 2-point rate. If 3+ → compute the least-squares regression slope (standard trend-line formula, same one used in any spreadsheet's "trendline" feature — not ML, not a black box)
3. Classify current status: Compliance Ratio ≥ 1.0 today → 🔴 RED: currently in breach
4. If not currently in breach, project forward using the slope: at this rate, how many days until Ratio reaches 1.0?
5. Classify the projection (see Alert Levels)

Confidence tag: 🟢 the math itself (rate of change / linear regression) is standard statistical method, not our invention. 🟠 the 30-day warning window (below) is our own design choice — worth being upfront that it's not derived from any CPCB regulation, it's a judgment call about giving a factory reasonable time to act.

### 5. Alert Levels

| Level | Trigger | Message shown |
|---|---|---|
| 🔴 Red | Compliance Ratio ≥ 1.0 right now | "Currently over the legal limit — [X]× over 50 mg/L" |
| 🟡 Yellow | Under the limit today, trending upward, projected to breach within 30 days | "Approaching breach — projected in ~[X] days at current trend" |
| 🟢 Green | Under the limit, trend flat or improving | "Compliant and stable" |
| ⚪ Insufficient data | Only 1 reading exists | "Not enough history yet to detect a trend" |

### 6. Worked Example (now using regression, since 3 readings exist)

Facility: Textile unit

| Reading | Day | Ammoniacal N | Compliance Ratio |
|---|---|---|---|
| 1 | 0 | 35 mg/L | 0.70 |
| 2 | 15 | 40 mg/L | 0.80 |
| 3 | 30 | 44 mg/L | 0.88 |

Regression slope across all 3 points ≈ +0.006/day (vs. +0.0053/day if only the last 2 points had been used — close, but the 3-point version is the more defensible number since it isn't silently discarding a data point).

Projected day Ratio reaches 1.0 ≈ Day 49, i.e. ~19 days from now.

**Result: 🟡 YELLOW — "Approaching breach, projected in ~19 days at current trend."**

### 7. Outputs (What Feeds the Rest of the Platform)

| Output | Goes to |
|---|---|
| Alert level (Red/Yellow/Green/Insufficient data) | Module 4 (Dashboard banner), Module 1 (Admin's active compliance flags count) |
| Projected breach date (if applicable) | Module 4, Module 11 (Notifications) |
| Trend direction | Module 5 (Explainer can optionally reference it — still grounded, not invented) |

### 8. Prototype Scope Note

Demo needs at least 2–3 seeded readings per showcase facility — a single-reading facility only ever shows "Insufficient data," which isn't useful to show judges. Worth flagging for Day 4 seeding. Trend chart visualization stays a safe cut if time is tight — the alert badge itself is the essential piece, the chart is a nice-to-have layered on working logic that already exists without it. The regression fix above adds negligible build time — it's one formula swap, not new architecture.

---

## Module 7 — Marketplace & Matching (Detailed)

### 1. Concept, Plain English

This is the Uber-style matchmaking core. Three sides post what they have or need, and ReLeaf's rule-based logic connects them — no black-box AI deciding who matches with whom, just transparent, explainable rules anyone could audit line by line.

### 2. Two-Stage Marketplace

```
STAGE 1: Industry ↔ Recycler        STAGE 2: Recycler ↔ Buyer
   (waste changes hands)                (recovered product changes hands)
```

### 3. What Each Role Lists

| Role | Lists | Data source | Unit |
|---|---|---|---|
| Industry | Waste available: sector, quantity, Recoverable Value estimate (🟠 tagged) | Auto-populated from Module 3 | kg/day |
| Recycler | Buyer-side: waste types accepted, remaining capacity, price offered. Seller-side: product type, quantity, price | Manually entered + Module 2 tech data | kg/day |
| Buyer | Product wanted, quantity needed, price range | Entered directly in this module | kg/day (converted from any tonnes/month input the Buyer types, shown to them both ways) |

Fix applied: the original spec had Industry/Recycler in kg/day but Buyer in tonnes/month — a silent unit mismatch that would break the Stage 2 quantity filter (Recycler's available quantity ≥ Buyer's minimum requirement) the moment real numbers hit it. Standardized on kg/day everywhere; Buyer's input field can still accept tonnes/month for convenience, but it's converted immediately, not carried through as a mismatched unit.

Fix applied: Industry's listed Recoverable Value now explicitly carries Module 3's 🟠 "illustrative modelling" tag into the marketplace view. Without this, a Recycler could reasonably treat that number as a firm quote and dispute a deal later — the confidence tag has to survive the handoff from Score Engine to Marketplace, not just live on the dashboard.

### 4. Rule-Based Matching Logic — Stage 1 (Industry ↔ Recycler)

**Step 1 — FILTER (hard requirements)**

- Waste type must be in the Recycler's accepted-technology list (explicit mapping: ammonia stripping accepts Distillery / Textile-segregated / Dairy / Pharma; a Textile listing with Module 3's segregation flag active is excluded automatically — reuses the flag directly, no separate logic needed)
- Recycler's remaining capacity ≥ Industry's available quantity (kg/day)

**Step 2 — RANK (soft criteria)**

- Price fit — closest to Recycler's offered rate
- Quantity fit — best use of Recycler's remaining capacity
- (Full Product only) Location proximity — deferred for prototype

### 5. Rule-Based Matching Logic — Stage 2 (Recycler ↔ Buyer)

**Step 1 — FILTER**

- Product type = exact match
- Recycler's available quantity ≥ Buyer's minimum requirement (both in kg/day now)

**Step 2 — RANK**

- Price fit — within Buyer's stated range, closest to it
- Quantity fit — best match to Buyer's stated need

### 6. Why Rule-Based, Not AI Matching

Every match can be explained in one sentence: "Matched because product type matched exactly, and this Recycler's price was closest to your stated range." Stronger trust signal on a marketplace handling real money than an opaque AI ranking — same design philosophy as the deterministic Score Engine, applied consistently.

### 7. Deal Formation

```
Deal created → status: Pending → Confirmed → Completed
```

Completion triggers:

- Module 9's Recovery Credit issued to the Industry (Stage 1 completion — verified diversion of waste from discharge into a legitimate, authorized recovery pathway)
- Module 8's Subsidy Agent output becomes relevant to the Recycler (now has a completed, subsidy-eligible transaction)

### 8. Worked Example

```
Industry: Distillery, 1,000 kg N/day available, 🟠 Recoverable Value from Module 3
Recycler: "GreenCycle Recovery" — ammonia stripping + anaerobic digestion,
          accepts Distillery waste, capacity 1,200 kg/day, offers ₹X/kg

Stage 1: FILTER passes (waste type + capacity) → RANK by price/quantity fit
   → Deal created: Industry ↔ GreenCycle Recovery

GreenCycle lists: Ammonium Sulphate, 300 kg/day available, ₹35/kg
Buyer: "NPK Blenders Co." — wants Ammonium Sulphate, 250 kg/day min, ₹30–40/kg range

Stage 2: FILTER passes (product type + quantity, both in kg/day) → RANK by price fit
   → Deal created: GreenCycle Recovery ↔ NPK Blenders Co.
```

### 9. Prototype Scope Note

Full chain built and demoable: Industry → Recycler → Buyer, real filter/rank logic on seeded demo listings, same honest "seeded data" pattern used elsewhere. Location-based ranking deferred to Full Product — needs real geolocation data not yet available. Unit standardization (Section 3) and confidence-tag carryover are both small, low-risk fixes — no new architecture, just consistent field handling.

---

## Module 8 — Subsidy Discovery Agent (Detailed, Research-Grounded)

### 1. Concept, Plain English

A factory or recycler doesn't lose money on nitrogen because subsidies don't exist — they lose money because nobody tells them these schemes exist or whether they qualify. This agent reads a user's own facility/product data, checks it against real Indian government schemes, and explains — honestly, with uncertainty flagged — what they might be eligible for.

### 2. Agent Pipeline

```
Step 1 — Read facility/product data (sector, product type, from Module 0/2/3)
Step 2 — Identify applicable scheme(s) — curated knowledge base + live web search
Step 3 — Check basic eligibility conditions against user's data
Step 4 — Compute estimated subsidy value using real published rates
Step 5 — Flag uncertainty explicitly (e.g. "registration status unconfirmed")
Step 6 — Explain the result in plain language
```

Live web search included from prototype stage — since it's free within our build, there's no reason to defer it to Full Product. This also directly fixes a real weakness the curated-only approach had: NBS rates change every season and GOBARdhan just launched this year — a static knowledge base would go stale fast. Live search keeps the agent's scheme data current without us manually updating it every season.

### 3. Output Framing Differs by Role

| Role | Framing |
|---|---|
| Industry | "Here's what you're eligible for" — informational |
| Recycler | "Here's what boosts your product's economics" — actionable |

### 4. Real Indian Subsidy Schemes (seeded starting knowledge base, refreshed live)

**Scheme 1 — NBS (Nutrient Based Subsidy) — Recycler, Ammonium Sulphate**

| | |
|---|---|
| Who receives it | Recycler (must be registered fertilizer manufacturer) |
| Rate (Kharif 2026) | ₹47.32/kg Nitrogen, ₹3.16/kg Sulphur |
| Calculated AS subsidy (FCO minimum spec) | ≈ ₹10,475/tonne |
| Confidence | 🟡 Verified government rate; per-tonne figure is our own calculation |

**Steps to apply:**

1. Register as a fertilizer manufacturer under the Fertilizer (Control) Order — product must be FCO-notified grade (collides with our open FCO-eligibility question for recycled AS)
2. Obtain Certificate of Registration for manufacture
3. Integrate sales through iFMS/DBT via retailer point-of-sale
4. Subsidy released to manufacturer's account based on verified sales data

**Scheme 2 — GOBARdhan / National Circular Bioenergy Scheme — Recycler, CBG from spent wash/press mud**

| | |
|---|---|
| Who receives it | Recycler (or Industry with own digestion step) |
| Scale | ₹23,731 crore outlay, FY 2026-27 to FY 2035-36, Ministry of Petroleum and Natural Gas |
| What it offers | Assured demand, stable pricing, capital assistance, pipeline infrastructure, credit support |
| Administered CBG price | ~₹100/kg CBG, 10-year revenue visibility |
| Capital subsidy | Up to ₹10 crore central financial assistance |
| Eligible feedstock | Includes press mud — direct sugarcane/distillery byproduct |
| Confidence | 🟡 Verified, very recent |

**Steps to apply:**

1. Register the project on the GOBARdhan/CBG portal (SATAT framework)
2. Submit a Detailed Project Report
3. Sign offtake agreement with an Oil Marketing Company or City Gas Distribution entity
4. Commission plant, install SCADA/remote monitoring
5. Share 3 months of performance data at minimum 80% Plant Load Factor to claim full assistance

**Scheme 3 — CLCSS — Industry, mainly Textile**

| | |
|---|---|
| Who receives it | Industry (capital investment support, e.g. segregation equipment) |
| Confidence | 🟠 Lower — general MSME scheme, previously flagged as insufficient to flip Textile's loss-making economics |

**Steps to apply:**

1. Apply through State MSME nodal agency for technology upgradation
2. Take a bank loan for the capital investment
3. Subsidy credited against the loan, not paid as direct cash

### 5. Confidence Tagging

| Scheme | Tier |
|---|---|
| NBS rate | 🟡 Verified |
| NBS per-tonne AS estimate | 🟠 Our calculation |
| GOBARdhan | 🟡 Verified |
| CLCSS | 🟠 Weakest fit |

### 6. Prototype Scope

3 schemes seeded as starting knowledge base (NBS, GOBARdhan, CLCSS), Admin can add more via Module 1's Subsidy Registry. Live web search runs from prototype stage, keeping rates current without manual upkeep. Agent still never auto-decides eligibility — output always carries the confidence tier, and the FCO-registration step stays flagged as unresolved until that question is answered.

---

## Module 9 — Nitrogen Credit System (Exact Calculation Design)

### 1. Two Credit Types, Two Calculation Methods

| Credit Type | How it's calculated |
|---|---|
| Recovery Credit | Fully automatic formula — no Admin judgment needed |
| Restoration Bonus | Formula gives Admin a suggested number, Admin confirms or adjusts within a capped range — human judgment stays, but it's not a blank guess anymore |

### 2. Recovery Credit — Exact Formula (Fully Deterministic)

| | |
|---|---|
| Formula | 1 Recovery Credit = 1 kg of Nitrogen actually recovered |
| Where the number comes from | Module 3's Nitrogen Mass, for the exact quantity in a Module 7 deal that reached Completed status |
| When it fires | Automatically, the moment a deal status changes to Completed — no separate approval step needed, since the deal completion itself is already the proof |
| Admin's role | None — this one runs itself |

Example: Distillery deal completes at 1,000 kg N/day recovered → 1,000 Recovery Credits issued automatically.

### 3. Restoration Bonus — Exact Scorecard (Formula + Admin Confirms)

Simple idea: bigger site pollution, bigger area cleaned, harder type of work, stronger evidence = more credits. Four numbers multiply together.

**Step 1 — Site Severity Weight (from government data, already known when site was listed)**

| Site condition | Weight |
|---|---|
| Severe/critical polluted site | 3 |
| Moderately polluted | 2 |
| Mildly degraded | 1 |

**Step 2 — Area Restored (from the claim form, in Section 5 below)**

| | |
|---|---|
| Base unit | 1 credit-unit per 100 sq. meters restored |
| Example | 500 sq. meters restored = 5 unit |

**Step 3 — Activity Type Weight (what kind of work was actually done)**

| Activity | Weight | Why |
|---|---|---|
| Waste/debris removal + soil treatment | 3 | Most intensive, most impactful |
| Water body cleaning | 3 | Directly targets nitrogen runoff |
| Plantation/afforestation | 2 | Restorative but slower-acting |
| General site cleanup/maintenance | 1 | Lowest impact tier |

**Step 4 — Confidence Multiplier (from the Restoration Agent's Stage 2 check)**

| Agent's confidence flag | Multiplier |
|---|---|
| High | × 1.0 (full credit) |
| Moderate | × 0.7 |
| Low | × 0.4 |

**The Full Formula**

```
Restoration Credit = (Area ÷ 100 sqm) × Site Severity Weight × Activity Weight × Confidence Multiplier
```

Worked example: Severe site (3) + 500 sqm restored (5 units) + water body cleaning (3) + High confidence (1.0)
`= 5 × 3 × 3 × 1.0 = 45 Restoration Credits suggested`

**Admin's actual job now**

Admin sees this suggested number pre-calculated, next to the evidence. Admin can:

- Approve as-is (most cases)
- Adjust within ±20% with a required reason (e.g., photos show less coverage than claimed)
- Reject (site returns to Available)

This keeps Admin as the final human decision-maker — exactly as we've protected everywhere else — but Admin is now confirming a calculated number, not inventing one from nothing.

### 4. Confidence Tagging

| Element | Tier |
|---|---|
| Recovery Credit formula | 🟢 Deterministic, transaction-verified |
| Restoration Bonus formula | 🟡 Structured scorecard, Admin-confirmed |
| Weight values themselves (3/2/1 tiers) | 🟠 Our own design choice — reasonable, but not derived from an external standard, worth being upfront about if asked |

### 5. Restoration Claim Submission Form (Full Detail)

This is exactly what the Industry fills in when claiming a site and submitting proof.

**Section A — Site Info (auto-filled, not typed by Industry)**

| Field | Source |
|---|---|
| Site name/ID | Government dataset, pulled when site was claimed |
| Location (coordinates + address) | Government dataset |
| Site Severity tier | Government dataset — feeds Step 1 of the formula |

**Section B — Work Details (Industry types this in)**

| Field | Type | Notes |
|---|---|---|
| Activity type | Dropdown: Waste removal / Water body cleaning / Plantation / General cleanup | Feeds Step 3 of the formula |
| Area restored | Number, sq. meters | Feeds Step 2 — this is self-declared, cross-checked loosely against photo coverage by the Agent |
| Work start date | Date picker | |
| Work completion date | Date picker | Must be after claim date, checked automatically |
| Description of work | Free text, 50–300 words | What was physically done — methods used, materials/resources involved. Not a marketing paragraph — a factual account an Admin could act on |

**Section C — Evidence (Industry uploads)**

| Field | Requirement |
|---|---|
| Geotagged photos | Minimum 3 — Before / During / After. Each must carry geotag + timestamp metadata |
| Photo of surrounding area (context shot) | 1 required — helps Admin judge site match, not just close-up cleanup shots |

**Section D — Declaration**

| Field | Type |
|---|---|
| Self-declaration checkbox | "I confirm this work was performed by [Company Name] and the information provided is accurate" — required before submission |

### 6. What the Restoration Agent Actually Checks Against This Form

| Form field | Agent's check |
|---|---|
| Photo geotags | Within ~200m of Section A's site coordinates |
| Photo timestamps | Fall between Section B's start and completion dates |
| Area restored (self-declared) | Loosely cross-checked against visible coverage in photos — flagged, not blocked, if it looks inconsistent |
| Output | Confidence flag (High/Moderate/Low) → feeds Step 4 of the credit formula directly |

### 7. Retirement Mechanic (unchanged, still non-negotiable)

Once a credit is used — sold, redeemed, or claimed in an Impact Certificate — it's permanently retired, never reusable. This is what stops the same restored site or recovered nitrogen from being counted as "impact" more than once.

### 8. Prototype Scope

Recovery Credit formula: trivial to build, runs on existing deal-completion data. Restoration scorecard: 4 lookup tables + one multiplication — same low-complexity pattern as the Score Engine, no ML needed. Claim form: standard structured form + file upload, same UI pattern already built for Module 0/2. Admin's ±20% adjustment range: one bounded input field, not new architecture.
