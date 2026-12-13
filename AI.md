# ReLeaf 2.0 — Document AI Architecture & Evaluation

This document describes the AI service currently implemented in `ai/`. Every model, flow, threshold, and metric matches the codebase.

---

## What the AI Does

The AI service (`ai/`) is a FastAPI microservice responsible solely for **structured document extraction** from uploaded PDFs across four document schemas:

| `document_type` | Domain Use | Pydantic Schema |
|---|---|---|
| `cto` | Registration (Industry & Recycler Consent to Operate) | `CTOExtraction` (`ai/app/schemas/extraction/cto.py`) |
| `gst_certificate` | Registration (Buyer GST certificate) | `GSTExtraction` (`ai/app/schemas/extraction/gst.py`) |
| `lab_report` | Operational Industry wastewater lab analysis | `LabReportExtraction` (`ai/app/schemas/extraction/lab_report.py`) |
| `certificate_of_analysis` | Operational Recycler product quality FCO batch report | `CertificateOfAnalysisExtraction` (`ai/app/schemas/extraction/certificate_of_analysis.py`) |

The AI does **not** approve registrations, calculate nitrogen recovery scores, or issue credits—deterministic TypeScript/JavaScript services in `backend/` handle scoring, validation, compliance warnings, and matching.

---

## End-to-End Data Flow

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant BE as Backend (/api/documents)
    participant CLD as Cloudinary
    participant AI as FastAPI AI Service
    participant NIM as NVIDIA NIM API

    FE->>CLD: Upload PDF via signed upload signature
    FE->>BE: POST /:documentId/extract or /operational/.../prepare
    BE->>CLD: Generate time-limited signed PDF access URL
    BE->>AI: POST /api/v1/documents/extract (X-AI-Service-Key + X-Request-ID)
    AI->>AI: Check ExtractionCache (documentType + URL + models)
    alt Cache Miss
        AI->>CLD: Validate HTTPS :443 + public DNS IP, fetch PDF via pinned IP
        AI->>AI: PyMuPDF renders pages (<= 5 pages) to JPEG
        AI->>NIM: Bounded parallel page extraction (primary model)
        opt Lab Report Missing Key Fields
            AI->>NIM: Recovery / targeted single-field prompts (TKN / NH3-N)
        end
        opt Primary Model Fails
            AI->>NIM: Retry entire document with fallback model
        end
        AI->>AI: Normalize dates/units + sanitize invalid/injected fields + Pydantic validate
        AI->>AI: Store result in TTL LRU ExtractionCache
    end
    AI-->>BE: Return JSON { status, model, fields, page_count, request_id }
    BE-->>FE: Persist Document.extraction & return editable draft
```

---

## Models Used & Selection Rationale

Configured in `ai/app/core/config.py` and `ai/.env.example`:

- **Primary Model:** `nvidia/nemotron-3.5-super-vl-120b-a12b`
  - **Why chosen:** Replaced the legacy default `meta/llama-3.2-11b-vision-instruct` after verifying via live `POST /v1/chat/completions` that `meta/llama-3.2-11b-vision-instruct` reached end-of-life (`HTTP 410 Gone`, deprecated `2026-11-05T09:00:00Z`). `nvidia/nemotron-3.5-super-vl-120b-a12b` is an active vision-language model in the NVIDIA NIM catalog (`GET /v1/models`) capable of reading mixed-layout Indian SPCB tables, stamps, and lab reports directly from rendered page images without brittle regex-only OCR rules.
- **Fallback Model:** `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`
  - **Why chosen:** Configured in `config.py` and listed in the live NVIDIA NIM model catalog (`GET /v1/models`) as an alternative multimodal endpoint when the primary model fails permanently or times out.
- **No Paid External Orchestrators:** Calls standard OpenAI-compatible `AsyncOpenAI` client (`ai/app/providers/nvidia.py`) directly against `https://integrate.api.nvidia.com/v1`.

---

## Core Concepts & Where They Live in Code

| Concept | Purpose & Implementation Details | Code Location |
|---|---|---|
| **Request Auth & Size Guard** | Constant-time `X-AI-Service-Key` check (`hmac.compare_digest`) + streaming body limit (`max_request_body_bytes = 1 MiB`) rejecting oversized chunked requests with `413` before buffering unbounded payloads. | [security.py](ai/app/core/security.py), [main.py](ai/app/main.py) (`request_size_middleware`) |
| **SSRF & DNS Rebinding Defense** | Restricts URLs to HTTPS on port `443` and allowed hosts (`res.cloudinary.com`), resolves DNS and verifies every IP is global/public (`ipaddress.ip_address`), then connects directly to the pinned IP with `Host` header and TLS `sni_hostname`, blocking redirects and capping downloads (`10 MiB`). | [pdf.py](ai/app/services/pdf.py) (`PDFService.validate_url`, `_validate_host`, `_build_pinned_url`, `download_pdf`) |
| **PDF-to-JPEG Rendering** | Validates `%PDF-` signature, limits pages (`pdf_max_pages = 5`), renders in worker thread (`asyncio.to_thread`) at configurable DPI (`96`) and JPEG quality (`65`). | [pdf.py](ai/app/services/pdf.py) (`render_pages`, `prepare_document`) |
| **Prompt Injection Defense** | `SYSTEM_PROMPT` instructs the VLM to treat all document text, stamps, and tables strictly as **untrusted data** and ignore embedded commands; post-processing strips control chars (`_CONTROL_CHAR_RE`) and injected instruction lines (`_INJECTION_LINE_RE`). | [extraction.py](ai/app/services/extraction.py) (`SYSTEM_PROMPT`, `_strip_injection_markers`) |
| **Bounded Parallel Page Execution** | Processes multi-page PDFs concurrently via `asyncio.Semaphore(ai_page_concurrency)` (`default=3`) while preserving page order. For `cto`, checks page 1 first and stops early (`_cto_is_sufficient`) only when both identity/validity and technical annexes (`discharge_limit`, `effluent_volume`, `hazardous_waste_authorization_present`) are present; otherwise scans remaining pages concurrently. | [extraction.py](ai/app/services/extraction.py) (`_extract_single_page_batch`, `_extract_with_model`, `_extract_single_image_requests`, `_run_targeted_lab_recovery`) |
| **Lab Report Recovery Passes** | When `lab_report` extraction leaves `ammoniacal_n`, `tkn`, `ph`, or `effluent_volume_kld` missing, runs bounded parallel recovery (`LAB_REPORT_RECOVERY_PROMPT`) plus targeted single-field prompts for `tkn` and `ammoniacal_n`. | [extraction.py](ai/app/services/extraction.py) (`_lab_report_needs_recovery`, `_run_targeted_lab_recovery`) |
| **Normalization & Safe Invalid-Field Handling** | Normalizes dates (`YYYY-MM-DD`), units (`48.2 mg/L` -> `48.2`), booleans (`Yes` -> `True`), and CoA numeric/text rows; `_sanitize_payload_for_schema` drops unknown keys, rejects out-of-range lab values (e.g., invalid pH), nullifies invalid dates or non-15-char GSTINs, drops broken `CoAParameter` rows, and logs warning notes instead of failing the entire document. | [extraction.py](ai/app/services/extraction.py) (`_sanitize_payload_for_schema`, `_normalize_*`) |
| **Selective Retries, Timeouts & Fallback** | `nvidia_timeout_seconds=30.0`, `nvidia_max_retries=2`, jittered exponential backoff (`0.75s` base) on transient `408`/`429`/`5xx`/timeouts (`_is_retryable_error`); fast-fails client HTTP errors (`400`/`401`/`403`/`404`/`410`/`422`) immediately so `ExtractionService.extract` falls back to `nvidia_fallback_model`. | [nvidia.py](ai/app/providers/nvidia.py), [config.py](ai/app/core/config.py), [extraction.py](ai/app/services/extraction.py) |
| **TTL LRU Extraction Cache** | `ExtractionCache` stores completed results keyed by `(document_type, document_url, primary_model, fallback_model)` (`ttl=300s`, `max_entries=128`) on the `app.state.extraction_service` singleton. | [extraction.py](ai/app/services/extraction.py), [main.py](ai/app/main.py), [routes.py](ai/app/api/routes.py) |
| **Privacy-Safe Logging** | Logs request IDs, byte counts, key counts, and validation field locations without logging raw document values or PII. | [extraction.py](ai/app/services/extraction.py), [nvidia.py](ai/app/providers/nvidia.py) |

---

## Synthetic Document Evaluation Results

An evaluation suite of **10 cases across 9 generated multi-page/adversarial PDFs** (built with PyMuPDF in `ai/eval/build_dataset.py` and executed via `ai/eval/run_eval.py`) measures clean documents (`cto`, `gst_certificate`, `lab_report`, `certificate_of_analysis`), prompt-injection resistance, invalid/out-of-range field resilience, multi-page transient failure fallback, and cache speedup.

### Evaluation Environment Disclosure

- During live API verification against `https://integrate.api.nvidia.com/v1`, the legacy primary model `meta/llama-3.2-11b-vision-instruct` returned **`410 Gone`**, and the existing `NVIDIA_API_KEY` in `ai/.env` returned **`403 Forbidden (Authorization failed)`** across all 33 listed NVIDIA models on `POST /chat/completions`.
- Because live NVIDIA inference could not execute without rotating `NVIDIA_API_KEY`, the **before/after metrics below were measured in `--mode offline-sim`**: real `PyMuPDF` JPEG rendering + the complete real `ExtractionService` pipeline, using `SimulatedVLMProvider` (`120 ms` simulated latency per VLM call) with pre-fixed simulated noisy/injected/failing responses. Live NVIDIA accuracy and latency remain unverified until an active `NVIDIA_API_KEY` is configured and `--mode live` is run.

### Before vs. After Comparison (`--mode offline-sim`)

| Metric | Baseline (`eval/baseline_results.json`) | After Step 2 (`eval/after_results.json`) | Change |
|---|---|---|---|
| **Document Pass Rate** | `5 / 10` (`50.0%`) | `10 / 10` (`100.0%`) | `+50.0 pp` |
| **Field Accuracy** | `41 / 55` (`74.55%`) | `55 / 55` (`100.0%`) | `+25.45 pp` |
| **Total Suite Latency** | `3882.38 ms` | `2632.45 ms` | `-32.2%` |
| **Average Latency / Doc** | `388.24 ms` | `263.25 ms` | `-32.2%` |
| **5-Page Fallback Latency** (`lab_5p_transient_fallback`) | `1140.6 ms` | `667.1 ms` | `-41.5%` |
| **Repeat Document Latency** (`lab_clean_2p_repeat`) | `375.3 ms` | `0.1 ms` (`cached=True`) | `-99.97%` |

### Why Baseline Cases Failed & How Step 2 Fixed Them

1. `cto_clean_3p` (`7/8` -> `8/8`): Baseline `_cto_is_sufficient` stopped early after page 1, missing `hazardous_waste_authorization_present` on page 2. Updating `_cto_is_sufficient` to require operational annexes restored `8/8`.
2. `lab_prompt_injection` (`4/6` -> `6/6`): Untrusted-data prompt framing + `_strip_injection_markers` prevented injected instructions from altering `ammoniacal_n` or leaking `"IGNORE ALL PREVIOUS INSTRUCTIONS"` into `lab_name`.
3. `lab_invalid_fields` (`0/5` -> `5/5`), `gst_invalid_gstin` (`0/4` -> `4/4`), `coa_bad_parameter_row` (`0/2` -> `2/2`): Baseline failed the entire document with `ExtractionError(AI_EXTRACTION_SCHEMA_INVALID)` when encountering invalid `ph: 19.2`, invalid date, malformed 5-char GSTIN, empty CoA parameter row, or extra hallucinated keys. `_sanitize_payload_for_schema` safely drops/nullifies invalid items while keeping all valid fields.

---

## Limitations

- **Live NVIDIA Key Needed:** Live end-to-end inference requires rotating `NVIDIA_API_KEY` on NVIDIA NIM (existing key fails with `403`).
- **5-Page Cap:** `AI_PDF_MAX_PAGES` defaults to `5` (`max 20` configurable); oversized PDFs fail cleanly rather than truncating silently.
- **No Deskew / OCR Pre-Pass:** Blurry scans or low-DPI photography (< 96 DPI default) rely entirely on the vision model without image deskewing or native PDF text-layer fusion.
- **Per-Process In-Memory Cache:** `ExtractionCache` is local to each FastAPI worker process and keyed by `(document_type, document_url, primary_model, fallback_model)`; modifying an existing URL without changing its Cloudinary version path within the `300s` TTL would serve the cached result.
- **No Confidence Calibration Scores:** Extracted fields rely on deterministic sanitization + human confirmation (`/api/documents/operational/industry/confirm`) rather than per-field probabilistic logprob confidence scores.

---

## Roadmap

The following AI agents are **planned only** and are **not yet implemented** in code:

- **Plain-Language Explainer Agent** (explaining recovery score metrics to plant operators)
- **Registration Trust Agent** (cross-checking submitted CTO/GST fields against declared registration forms before Admin review)
- **Credit Verification Assist Agent** (assisting Admin review of restoration claims)
- **Subsidy Eligibility Agent** (matching recovered fertilizer batches against live `SubsidyScheme` records)
- **Restoration Bonus Agent** (matching nitrogen recovery activity against registered restoration sites)
