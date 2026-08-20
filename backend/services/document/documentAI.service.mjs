// services/document/documentAI.service.mjs

import {
  DOCUMENT_AI_CONFIG,
  validateDocumentAIConfig,
  createAIRequestId,
  createAbortSignal,
} from "../../utils/documentAI.mjs";


function createError(
  message,
  status = 500,
  code = "AI_SERVICE_ERROR",
) {
  return Object.assign(
    new Error(message),
    {
      status,
      code,
    },
  );
}


function isSupportedDocumentType(
  documentType,
) {
  return [
    "cto",
    "gst_certificate",
    "lab_report",
    "certificate_of_analysis",
  ].includes(documentType);
}


export async function extractDocumentWithAI({
  documentId,
  documentType,
  documentUrl,
}) {
  validateDocumentAIConfig();

  if (!documentId) {
    throw createError(
      "Document ID is required",
      400,
      "DOCUMENT_ID_REQUIRED",
    );
  }

  if (
    !isSupportedDocumentType(
      documentType,
    )
  ) {
    throw createError(
      "Unsupported document type for AI extraction",
      400,
      "UNSUPPORTED_DOCUMENT_TYPE",
    );
  }

  if (
    typeof documentUrl !== "string" ||
    !documentUrl.startsWith("https://")
  ) {
    throw createError(
      "Invalid document access URL",
      400,
      "INVALID_DOCUMENT_URL",
    );
  }

  const requestId =
    createAIRequestId();

  let response;

  try {
    response = await fetch(
      `${DOCUMENT_AI_CONFIG.baseUrl}/api/v1/documents/extract`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",

          [DOCUMENT_AI_CONFIG.authHeader]:
            DOCUMENT_AI_CONFIG.serviceApiKey,

          "X-Request-ID":
            requestId,
        },

        body: JSON.stringify({
          document_id: String(
            documentId,
          ),

          document_type:
            documentType,

          document_url:
            documentUrl,
        }),

        signal:
          createAbortSignal(),
      },
    );
  } catch (err) {
    if (
      err?.name ===
      "TimeoutError"
    ) {
      throw createError(
        "AI extraction timed out",
        504,
        "AI_SERVICE_TIMEOUT",
      );
    }

    throw createError(
      "Could not connect to AI service",
      503,
      "AI_SERVICE_UNAVAILABLE",
    );
  }

  let body;

  try {
    body = await response.json();
  } catch {
    throw createError(
      "AI service returned an invalid response",
      502,
      "AI_SERVICE_INVALID_RESPONSE",
    );
  }

  if (!response.ok) {
    const detail =
      body?.detail;

    const message =
      typeof detail === "string"
        ? detail
        : detail?.message ||
          "AI extraction failed";

    throw createError(
      message,
      response.status >= 500
        ? 502
        : response.status,
      detail?.code ||
        "AI_EXTRACTION_FAILED",
    );
  }

  if (
    !body ||
    body.status !==
      "completed" ||
    !body.fields ||
    typeof body.fields !==
      "object"
  ) {
    throw createError(
      "AI service returned incomplete extraction data",
      502,
      "AI_EXTRACTION_INVALID",
    );
  }

  return {
    requestId,

    status:
      body.status,

    documentId:
      body.document_id,

    documentType:
      body.document_type,

    model:
      body.model,

    fields:
      body.fields,

    pageCount:
      body.page_count,

    aiRequestId:
      body.request_id,
  };
}

export async function getDocumentForAI({
  documentId,
}) {
  if (!documentId) {
    throw badRequest(
      "Document ID is required",
    );
  }

  const document =
    await Document.findById(
      documentId,
    )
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
        ].join(" "),
      )
      .lean();

  if (!document) {
    throw Object.assign(
      new Error(
        "Document not found",
      ),
      {
        status: 404,
      },
    );
  }

  if (
    document.storage.provider !==
    "cloudinary"
  ) {
    throw Object.assign(
      new Error(
        "Unsupported document storage provider",
      ),
      {
        status: 500,
      },
    );
  }

  if (
    document.storage.resourceType !==
    "raw"
  ) {
    throw Object.assign(
      new Error(
        "Invalid document resource type",
      ),
      {
        status: 500,
      },
    );
  }

  if (
    document.storage.deliveryType !==
    "authenticated"
  ) {
    throw Object.assign(
      new Error(
        "Document is not stored as an authenticated asset",
      ),
      {
        status: 500,
      },
    );
  }

  if (
    document.type ===
      "restoration_photo" ||
    document.type ===
      "restoration_context_photo"
  ) {
    throw badRequest(
      "This document type is not supported by the current PDF extraction pipeline",
    );
  }

  const now =
    Math.floor(
      Date.now() / 1000,
    );

  const expiresAt =
    now + DOCUMENT_ACCESS_TTL_SECONDS;

  const url =
    cloudinary.utils.private_download_url(
      document.storage.publicId,
      "pdf",
      {
        resource_type:
          "raw",

        type:
          "authenticated",

        expires_at:
          expiresAt,

        attachment:
          false,
      },
    );

  return {
    document,

    url,

    expiresAt:
      new Date(
        expiresAt * 1000,
      ).toISOString(),

    expiresIn:
      DOCUMENT_ACCESS_TTL_SECONDS,
  };
}