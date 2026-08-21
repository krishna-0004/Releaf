// services/document/documentAI.service.mjs

import Document from "../../models/document.model.mjs";
import { cloudinary } from "../../configs/cloudinary.mjs";

import {
  DOCUMENT_AI_CONFIG,
  validateDocumentAIConfig,
  createAIRequestId,
  createAbortSignal,
} from "../../utils/documentAI.mjs";

import { validateAIExtractionResponse } from "../../validators/document/document.validator.mjs";

const DOCUMENT_ACCESS_TTL_SECONDS = 5 * 60;

const SUPPORTED_DOCUMENT_TYPES = new Set([
  "cto",
  "gst_certificate",
  "lab_report",
  "certificate_of_analysis",
]);

// ============================================================
// ERROR HELPERS
// ============================================================

function createError(message, status = 500, code = "AI_SERVICE_ERROR") {
  return Object.assign(new Error(message), {
    status,
    code,
  });
}

function unauthorized(message) {
  return createError(message, 401, "AUTHENTICATION_REQUIRED");
}

function forbidden(message) {
  return createError(message, 403, "DOCUMENT_ACCESS_DENIED");
}

function notFound(message) {
  return createError(message, 404, "DOCUMENT_NOT_FOUND");
}

function conflict(message) {
  return createError(message, 409, "DOCUMENT_EXTRACTION_CONFLICT");
}

// ============================================================
// DOCUMENT HELPERS
// ============================================================

function isSupportedDocumentType(documentType) {
  return SUPPORTED_DOCUMENT_TYPES.has(documentType);
}

function validateDocumentStorage(document) {
  if (document.storage?.provider !== "cloudinary") {
    throw createError(
      "Unsupported document storage provider",
      500,
      "INVALID_DOCUMENT_STORAGE",
    );
  }

  if (document.storage?.resourceType !== "raw") {
    throw createError(
      "Invalid document resource type",
      500,
      "INVALID_DOCUMENT_RESOURCE_TYPE",
    );
  }

  if (document.storage?.deliveryType !== "authenticated") {
    throw createError(
      "Document is not stored as an authenticated asset",
      500,
      "INVALID_DOCUMENT_DELIVERY_TYPE",
    );
  }

  if (
    typeof document.storage?.publicId !== "string" ||
    !document.storage.publicId
  ) {
    throw createError(
      "Document storage identity is invalid",
      500,
      "INVALID_DOCUMENT_STORAGE_ID",
    );
  }
}

function assertDocumentAccess(document, auth) {
  if (!auth?.userId) {
    throw unauthorized("Authentication required");
  }

  const isOwner = document.ownerId?.toString() === String(auth.userId);

  const isAdmin = auth.role === "admin";

  if (!isOwner && !isAdmin) {
    throw forbidden("You are not authorized to extract this document");
  }
}

// ============================================================
// LOAD DOCUMENT
// ============================================================

async function getDocumentForAI({ documentId, documentType, auth }) {
  const document = await Document.findById(documentId)
    .select(
      [
        "_id",
        "ownerId",
        "type",
        "storage.provider",
        "storage.publicId",
        "storage.resourceType",
        "storage.deliveryType",
        "storage.mimeType",
        "extraction.status",
        "extraction.startedAt",
        "extraction.aiRequestId",
      ].join(" "),
    )
    .lean();

  if (!document) {
    throw notFound("Document not found");
  }

  assertDocumentAccess(document, auth);

  if (!isSupportedDocumentType(document.type)) {
    throw createError(
      "This document type is not supported by AI extraction",
      400,
      "UNSUPPORTED_DOCUMENT_TYPE",
    );
  }

  if (document.type !== documentType) {
    throw conflict(
      "Requested document type does not match the stored document type",
    );
  }

  validateDocumentStorage(document);

  /*
   * IMPORTANT:
   *
   * completed and failed are intentionally allowed
   * because calling this endpoint is the explicit
   * re-extraction action.
   *
   * processing is the only state that cannot be
   * started again.
   */
  if (document.extraction?.status === "processing") {
    throw conflict("Document extraction is already in progress");
  }

  const now = Math.floor(Date.now() / 1000);

  const expiresAt = now + DOCUMENT_ACCESS_TTL_SECONDS;

  const documentUrl = cloudinary.utils.private_download_url(
    document.storage.publicId,
    "pdf",
    {
      resource_type: "raw",
      type: "authenticated",
      expires_at: expiresAt,
      attachment: false,
    },
  );

  return {
    document,
    documentUrl,
    expiresAt,
  };
}

// ============================================================
// EXTRACTION STATE
// ============================================================

async function markExtractionProcessing({
  documentId,
  aiRequestId,
  backendRequestId,
}) {
  /*
   * Atomic state transition.
   *
   * Only one request can change the document
   * into processing at a time.
   */
  const result = await Document.findOneAndUpdate(
    {
      _id: documentId,

      /*
       * Explicitly reject an already running attempt.
       *
       * Missing status is treated as not_started.
       */
      $or: [
        {
          "extraction.status": {
            $exists: false,
          },
        },
        {
          "extraction.status": {
            $in: ["not_started", "completed", "failed"],
          },
        },
      ],
    },

    {
      $set: {
        "extraction.status": "processing",

        "extraction.startedAt": new Date(),

        "extraction.aiRequestId": aiRequestId,

        "extraction.backendRequestId": backendRequestId,

        /*
         * Remove old result/error state.
         */
        "extraction.fields": undefined,

        "extraction.model": undefined,

        "extraction.extractedAt": undefined,

        "extraction.failureReason": undefined,
      },
    },

    {
      new: true,
    },
  )
    .select("_id extraction.status extraction.aiRequestId")
    .lean();

  if (!result) {
    throw conflict("Document extraction is already in progress");
  }

  return result;
}

// ============================================================
// COMPLETED STATE
// ============================================================

async function markExtractionCompleted({ documentId, aiRequestId, result }) {
  /*
   * CRITICAL:
   *
   * The completion update can only modify the same
   * extraction attempt that started this request.
   *
   * This prevents stale/late requests from overwriting
   * a newer extraction.
   */
  const updateResult = await Document.updateOne(
    {
      _id: documentId,

      "extraction.status": "processing",

      "extraction.aiRequestId": aiRequestId,
    },

    {
      $set: {
        "extraction.status": "completed",

        "extraction.fields": result.fields,

        "extraction.model": result.model,

        "extraction.extractedAt": new Date(),

        "extraction.failureReason": undefined,
      },

      $unset: {
        "extraction.startedAt": "",
      },
    },
  );

  if (updateResult.matchedCount !== 1) {
    throw conflict(
      "Extraction attempt is no longer active or has been superseded",
    );
  }
}

// ============================================================
// FAILED STATE
// ============================================================

async function markExtractionFailed({ documentId, aiRequestId, reason }) {
  /*
   * Only the active extraction attempt may mark itself failed.
   */
  const updateResult = await Document.updateOne(
    {
      _id: documentId,

      "extraction.status": "processing",

      "extraction.aiRequestId": aiRequestId,
    },

    {
      $set: {
        "extraction.status": "failed",

        "extraction.failureReason": String(reason).slice(0, 1000),
      },

      $unset: {
        "extraction.startedAt": "",
      },
    },
  );

  /*
   * Do not throw here by default.
   *
   * If the extraction attempt has already been replaced,
   * another attempt owns the document now.
   */
  return updateResult.matchedCount === 1;
}

// ============================================================
// SAFE FAILURE HANDLER
// ============================================================

async function failExtractionSafely({ documentId, aiRequestId, reason }) {
  try {
    await markExtractionFailed({
      documentId,
      aiRequestId,
      reason,
    });
  } catch {
    /*
     * Never hide the original AI/network failure
     * because failure-state persistence itself failed.
     *
     * Operational monitoring should detect DB failures.
     */
  }
}

// ============================================================
// MAIN AI EXTRACTION
// ============================================================

export async function extractDocumentWithAI({
  documentId,
  documentType,
  auth,
  requestId,
}) {
  validateDocumentAIConfig();

  if (!documentId) {
    throw createError("Document ID is required", 400, "DOCUMENT_ID_REQUIRED");
  }

  if (!isSupportedDocumentType(documentType)) {
    throw createError(
      "Unsupported document type for AI extraction",
      400,
      "UNSUPPORTED_DOCUMENT_TYPE",
    );
  }

  /*
   * Backend request ID.
   *
   * req.id should normally already exist.
   * createAIRequestId() is only a fallback.
   */
  const backendRequestId = requestId || createAIRequestId();

  /*
   * A unique ID for THIS exact extraction attempt.
   *
   * This is deliberately different from the
   * backend request ID.
   */
  const aiRequestId = createAIRequestId();

  const { document, documentUrl } = await getDocumentForAI({
    documentId,
    documentType,
    auth,
  });

  /*
   * Atomic:
   *
   * completed/failed/not_started
   *          ↓
   *      processing
   *
   * processing → rejected
   */
  await markExtractionProcessing({
    documentId,
    aiRequestId,
    backendRequestId,
  });

  let response;

  // ==========================================================
  // CALL AI SERVICE
  // ==========================================================

  try {
    response = await fetch(
      `${DOCUMENT_AI_CONFIG.baseUrl}/api/v1/documents/extract`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",

          [DOCUMENT_AI_CONFIG.authHeader]: DOCUMENT_AI_CONFIG.serviceApiKey,

          /*
           * Correlation ID sent to AI service.
           *
           * The AI service must return this exact
           * value as request_id.
           */
          "X-Request-ID": aiRequestId,
        },

        body: JSON.stringify({
          document_id: String(document._id),

          document_type: documentType,

          document_url: documentUrl,
        }),

        signal: createAbortSignal(),
      },
    );
  } catch (err) {
    const isTimeout = err?.name === "TimeoutError";

    await failExtractionSafely({
      documentId,
      aiRequestId,
      reason: isTimeout
        ? "AI extraction timed out"
        : "Could not connect to AI service",
    });

    if (isTimeout) {
      throw createError("AI extraction timed out", 504, "AI_SERVICE_TIMEOUT");
    }

    throw createError(
      "Could not connect to AI service",
      503,
      "AI_SERVICE_UNAVAILABLE",
    );
  }

  // ==========================================================
  // PARSE AI HTTP RESPONSE
  // ==========================================================

  let body;

  try {
    body = await response.json();
  } catch {
    await failExtractionSafely({
      documentId,
      aiRequestId,
      reason: "AI service returned an invalid response",
    });

    throw createError(
      "AI service returned an invalid response",
      502,
      "AI_SERVICE_INVALID_RESPONSE",
    );
  }

  // ==========================================================
  // AI SERVICE ERROR
  // ==========================================================

  if (!response.ok) {
    const detail = body?.detail;

    const message =
      typeof detail === "string"
        ? detail
        : detail?.message || "AI extraction failed";

    await failExtractionSafely({
      documentId,
      aiRequestId,
      reason: message,
    });

    throw createError(
      "AI extraction failed",
      response.status >= 500 ? 502 : response.status,
      detail?.code || "AI_EXTRACTION_FAILED",
    );
  }

  // ==========================================================
  // STRICT AI RESPONSE VALIDATION
  // ==========================================================

  const validation = validateAIExtractionResponse({
    body,

    expectedDocumentId: document._id,

    expectedDocumentType: documentType,

    expectedRequestId: aiRequestId,
  });

  if (!validation.success) {
    await failExtractionSafely({
      documentId,
      aiRequestId,
      reason:
        "AI service returned data that did not match the expected extraction contract",
    });

    throw createError(
      "AI service returned invalid extraction data",
      502,
      "AI_EXTRACTION_INVALID",
    );
  }

  const validated = validation.data;

  // ==========================================================
  // SAVE COMPLETED RESULT
  // ==========================================================

  const result = {
    requestId: backendRequestId,

    backendRequestId,

    aiRequestId,

    status: validated.status,

    documentId: validated.document_id,

    documentType: validated.document_type,

    model: validated.model,

    fields: validated.fields,

    pageCount: validated.page_count,

    aiRequestIdFromService: validated.request_id,
  };

  try {
    await markExtractionCompleted({
      documentId,
      aiRequestId,
      result,
    });
  } catch (err) {
    /*
     * The AI succeeded but the database state transition
     * did not complete.
     *
     * Do NOT mark this as a normal AI failure.
     */
    throw createError(
      "AI extraction succeeded but the result could not be persisted",
      503,
      "AI_EXTRACTION_PERSISTENCE_FAILED",
    );
  }

  return result;
}
