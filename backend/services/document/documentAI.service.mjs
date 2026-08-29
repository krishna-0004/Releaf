// services/document/documentAI.service.mjs

import Document from "../../models/document.model.mjs";
import { cloudinary } from "../../configs/cloudinary.mjs";
import {
  DOCUMENT_AI_CONFIG,
  validateDocumentAIConfig,
  createAIRequestId,
} from "../../utils/documentAI.mjs";
import { validateAIExtractionResponse } from "../../validators/document/document.validator.mjs";

const SUPPORTED_DOCUMENT_TYPES = new Set([
  "cto",
  "gst_certificate",
  "lab_report",
  "certificate_of_analysis",
]);

const AI_REQUEST_TIMEOUT_MS = Number(
  process.env.DOCUMENT_AI_TIMEOUT_MS || DOCUMENT_AI_CONFIG.timeoutMs || 120000,
);

const AI_MAX_RETRIES = Number(process.env.DOCUMENT_AI_MAX_RETRIES || 1);

const AI_RETRY_DELAY_MS = Number(
  process.env.DOCUMENT_AI_RETRY_DELAY_MS || 1500,
);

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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isSupportedDocumentType(documentType) {
  return SUPPORTED_DOCUMENT_TYPES.has(documentType);
}

function isTimeoutError(error) {
  return (
    error?.name === "AbortError" ||
    error?.name === "TimeoutError" ||
    error?.code === "ABORT_ERR"
  );
}

function isRetryableStatus(status) {
  return status === 408 || status === 429 || status >= 500;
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
    !document.storage.publicId.trim()
  ) {
    throw createError(
      "Document storage identity is invalid",
      500,
      "INVALID_DOCUMENT_STORAGE_ID",
    );
  }
}

function parseDocumentUrl(documentUrl) {
  try {
    return new URL(documentUrl);
  } catch {
    throw createError(
      "Generated document URL is invalid",
      500,
      "INVALID_DOCUMENT_URL",
    );
  }
}

function validateGeneratedDocumentUrl(documentUrl) {
  if (typeof documentUrl !== "string" || !documentUrl.trim()) {
    throw createError(
      "Cloudinary document URL was not generated",
      500,
      "DOCUMENT_URL_GENERATION_FAILED",
    );
  }

  const parsedUrl = parseDocumentUrl(documentUrl);
  const hostname = parsedUrl.hostname.trim().toLowerCase();

  if (hostname !== "res.cloudinary.com") {
    throw createError(
      `Invalid Cloudinary delivery host: ${hostname}`,
      500,
      "INVALID_DOCUMENT_DELIVERY_HOST",
    );
  }

  if (parsedUrl.protocol !== "https:") {
    throw createError(
      "Document delivery URL must use HTTPS",
      500,
      "INVALID_DOCUMENT_DELIVERY_PROTOCOL",
    );
  }

  return parsedUrl;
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

function createAuthenticatedDocumentUrl(publicId) {
  if (typeof publicId !== "string" || !publicId.trim()) {
    throw createError(
      "Cloudinary public ID is required",
      500,
      "INVALID_DOCUMENT_STORAGE_ID",
    );
  }

  const documentUrl = cloudinary.url(publicId, {
    resource_type: "raw",
    type: "authenticated",
    secure: true,
    sign_url: true,
    secure_distribution: "res.cloudinary.com",
  });

  if (typeof documentUrl !== "string" || !documentUrl) {
    throw createError(
      "Could not generate authenticated Cloudinary URL",
      500,
      "DOCUMENT_URL_GENERATION_FAILED",
    );
  }

  return documentUrl;
}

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
        "storage.sizeBytes",
        "storage.originalFilename",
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

  if (document.extraction?.status === "processing") {
    throw conflict("Document extraction is already in progress");
  }

  const documentUrl = createAuthenticatedDocumentUrl(document.storage.publicId);

  validateGeneratedDocumentUrl(documentUrl);

  return {
    document,
    documentUrl,
  };
}

async function markExtractionProcessing({
  documentId,
  aiRequestId,
  backendRequestId,
}) {
  const result = await Document.findOneAndUpdate(
    {
      _id: documentId,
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
        "extraction.fields": undefined,
        "extraction.model": undefined,
        "extraction.extractedAt": undefined,
        "extraction.failureReason": undefined,
      },
    },
    {
      returnDocument: "after",
    },
  )
    .select("_id extraction.status extraction.aiRequestId")
    .lean();

  if (!result) {
    throw conflict("Document extraction is already in progress");
  }

  return result;
}

async function markExtractionCompleted({ documentId, aiRequestId, result }) {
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

async function markExtractionFailed({ documentId, aiRequestId, reason }) {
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

  return updateResult.matchedCount === 1;
}

async function failExtractionSafely({ documentId, aiRequestId, reason }) {
  try {
    await markExtractionFailed({
      documentId,
      aiRequestId,
      reason,
    });
  } catch {
    // Preserve the original extraction error.
  }
}

async function requestAIExtraction({ aiEndpoint, payload, aiRequestId }) {
  const maxAttempts = AI_MAX_RETRIES + 1;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort(
        new Error(`AI request timed out after ${AI_REQUEST_TIMEOUT_MS}ms`),
      );
    }, AI_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(aiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          [DOCUMENT_AI_CONFIG.authHeader]: DOCUMENT_AI_CONFIG.serviceApiKey,
          "X-Request-ID": aiRequestId,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      let body;

      try {
        body = await response.json();
      } catch {
        throw createError(
          "AI service returned an invalid JSON response",
          502,
          "AI_SERVICE_INVALID_RESPONSE",
        );
      }

      if (response.ok) {
        return {
          response,
          body,
        };
      }

      const errorObject =
        body?.error && typeof body.error === "object" ? body.error : null;
      const detail = body?.detail;
      const responseMessage =
        errorObject?.message ||
        (typeof detail === "string" ? detail : detail?.message) ||
        body?.message ||
        null;
      const responseCode =
        errorObject?.code || detail?.code || body?.code || null;

      if (!isRetryableStatus(response.status) || attempt === maxAttempts) {
        return {
          response,
          body,
        };
      }

      await sleep(AI_RETRY_DELAY_MS * attempt);
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;

      const isLastAttempt = attempt === maxAttempts;

      if (isTimeoutError(error)) {
        if (isLastAttempt) {
          throw createError(
            `AI extraction timed out after ${AI_REQUEST_TIMEOUT_MS}ms`,
            504,
            "AI_SERVICE_TIMEOUT",
          );
        }

        await sleep(AI_RETRY_DELAY_MS * attempt);
        continue;
      }

      if (error?.status && !isRetryableStatus(error.status)) {
        throw error;
      }

      if (isLastAttempt) {
        throw createError(
          `Could not connect to AI service: ${
            error?.message || "Unknown connection error"
          }`,
          503,
          "AI_SERVICE_UNAVAILABLE",
        );
      }

      await sleep(AI_RETRY_DELAY_MS * attempt);
    }
  }

  throw createError(
    lastError?.message || "AI extraction failed",
    503,
    "AI_SERVICE_UNAVAILABLE",
  );
}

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

  const backendRequestId = requestId || createAIRequestId();
  const aiRequestId = createAIRequestId();

  let document;
  let documentUrl;

  try {
    const result = await getDocumentForAI({
      documentId,
      documentType,
      auth,
    });

    document = result.document;
    documentUrl = result.documentUrl;
  } catch (error) {
    throw error;
  }

  try {
    await markExtractionProcessing({
      documentId,
      aiRequestId,
      backendRequestId,
    });
  } catch (error) {
    throw error;
  }

  const aiEndpoint = `${DOCUMENT_AI_CONFIG.baseUrl.replace(
    /\/$/,
    "",
  )}/api/v1/documents/extract`;

  let aiResponse;

  try {
    aiResponse = await requestAIExtraction({
      aiEndpoint,
      aiRequestId,
      payload: {
        document_id: String(document._id),
        document_type: documentType,
        document_url: documentUrl,
      },
    });
  } catch (error) {
    await failExtractionSafely({
      documentId,
      aiRequestId,
      reason: error?.message || "AI extraction failed",
    });

    throw error;
  }

  const { response, body } = aiResponse;

  if (!response.ok) {
    const errorObject =
      body?.error && typeof body.error === "object" ? body.error : null;
    const detail = body?.detail;
    const message =
      errorObject?.message ||
      (typeof detail === "string" ? detail : detail?.message) ||
      body?.message ||
      "AI extraction failed";
    const errorCode =
      errorObject?.code || detail?.code || body?.code || "AI_EXTRACTION_FAILED";

    await failExtractionSafely({
      documentId,
      aiRequestId,
      reason: message,
    });

    throw createError(
      message,
      response.status >= 500 ? 502 : response.status,
      errorCode,
    );
  }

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
  } catch {
    throw createError(
      "AI extraction succeeded but the result could not be persisted",
      503,
      "AI_EXTRACTION_PERSISTENCE_FAILED",
    );
  }

  return result;
}
