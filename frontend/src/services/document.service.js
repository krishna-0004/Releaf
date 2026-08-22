// src/services/document.service.js

import axios from "axios";

import {
  api,
  normalizeApiError,
} from "./api.js";

/*
 * ============================================================
 * CLOUDINARY CLIENT
 * ============================================================
 *
 * This Axios instance is ONLY for Cloudinary.
 *
 * Never use the ReLeaf `api` instance for the actual
 * Cloudinary upload because the ReLeaf client is responsible
 * for application authentication and CSRF handling.
 */

const cloudinaryUploadApi = axios.create({
  timeout: 120000,
});

/*
 * ============================================================
 * CONSTANTS
 * ============================================================
 */

const PDF_MIME_TYPE =
  "application/pdf";

const PDF_EXTENSION =
  ".pdf";

/*
 * ============================================================
 * BASIC HELPERS
 * ============================================================
 */

function isObject(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function isNonEmptyString(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0
  );
}

function isPositiveFiniteNumber(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

/*
 * ============================================================
 * UPLOAD CONFIG VALIDATION
 * ============================================================
 *
 * This validates the response received from our backend before
 * anything is sent to Cloudinary.
 */

function validateUploadConfig(config) {
  if (!isObject(config)) {
    throw new Error(
      "Invalid document upload configuration received.",
    );
  }

  const requiredStrings = [
    "cloudName",
    "apiKey",
    "signature",
    "folder",
    "resourceType",
    "deliveryType",
    "uploadToken",
    "documentType",
  ];

  for (const field of requiredStrings) {
    if (
      !isNonEmptyString(
        config[field],
      )
    ) {
      throw new Error(
        `Invalid document upload configuration: ${field}.`,
      );
    }
  }

  /*
   * The REST upload endpoint must use raw for documents.
   */
  if (
    config.resourceType !== "raw"
  ) {
    throw new Error(
      "Unsupported Cloudinary resource type.",
    );
  }

  /*
   * ReLeaf requires authenticated Cloudinary assets.
   */
  if (
    config.deliveryType !==
    "authenticated"
  ) {
    throw new Error(
      "Unsupported Cloudinary delivery type.",
    );
  }

  /*
   * Timestamp can arrive as a number or numeric string.
   */
  const timestamp =
    Number(config.timestamp);

  if (
    !Number.isInteger(timestamp) ||
    timestamp <= 0
  ) {
    throw new Error(
      "Invalid Cloudinary upload timestamp.",
    );
  }

  /*
   * Allowed formats must be supplied by the backend.
   */
  if (
    !Array.isArray(
      config.allowedFormats,
    ) ||
    config.allowedFormats.length === 0
  ) {
    throw new Error(
      "Invalid Cloudinary allowed formats.",
    );
  }

  const normalizedFormats =
    config.allowedFormats
      .map((format) =>
        typeof format === "string"
          ? format.trim().toLowerCase()
          : "",
      )
      .filter(Boolean);

  if (
    !normalizedFormats.includes(
      "pdf",
    )
  ) {
    throw new Error(
      "The backend upload policy does not allow PDF documents.",
    );
  }

  /*
   * Backend must provide a valid maximum size.
   */
  if (
    !isPositiveFiniteNumber(
      config.maxSizeBytes,
    )
  ) {
    throw new Error(
      "Invalid document size configuration.",
    );
  }

  return {
    ...config,

    timestamp,

    allowedFormats:
      normalizedFormats,
  };
}

/*
 * ============================================================
 * PDF VALIDATION
 * ============================================================
 */

function validatePdfFile(file) {
  if (!(file instanceof File)) {
    throw new Error(
      "Please select a valid document.",
    );
  }

  if (file.size <= 0) {
    throw new Error(
      "The selected document is empty.",
    );
  }

  const fileName =
    typeof file.name === "string"
      ? file.name
          .trim()
          .toLowerCase()
      : "";

  if (
    !fileName.endsWith(
      PDF_EXTENSION,
    )
  ) {
    throw new Error(
      "Only PDF documents are allowed.",
    );
  }

  /*
   * Some browsers may provide an empty MIME type.
   * Therefore don't reject solely because file.type
   * is empty.
   *
   * If the browser provides a MIME type, however,
   * it must be application/pdf.
   */
  if (
    file.type &&
    file.type.toLowerCase() !==
      PDF_MIME_TYPE
  ) {
    throw new Error(
      "Only PDF documents are allowed.",
    );
  }
}

/*
 * ============================================================
 * ROLE / PURPOSE VALIDATION
 * ============================================================
 */

function validateRegistrationContext({
  role,
  purpose,
}) {
  const validRoles = [
    "industry",
    "recycler",
    "buyer",
  ];

  const validPurposes = [
    "registration",
    "resubmission",
  ];

  if (
    !validRoles.includes(role)
  ) {
    throw new Error(
      "Invalid registration role.",
    );
  }

  if (
    !validPurposes.includes(
      purpose,
    )
  ) {
    throw new Error(
      "Invalid document upload purpose.",
    );
  }
}

/*
 * ============================================================
 * REQUEST SIGNED UPLOAD CONFIGURATION
 * ============================================================
 */

export async function getDocumentUploadSignature({
  role,
  purpose = "registration",
}) {
  validateRegistrationContext({
    role,
    purpose,
  });

  try {
    const response =
      await api.post(
        "/documents/upload-signature",
        {
          role,
          purpose,
        },
      );

    const config =
      response.data?.data;

    return validateUploadConfig(
      config,
    );
  } catch (error) {
    /*
     * Preserve errors generated by our own validation.
     */
    if (
      error instanceof Error &&
      !error.response &&
      !error.isAxiosError
    ) {
      throw error;
    }

    throw normalizeApiError(
      error,
      "Unable to prepare the document upload.",
    );
  }
}

/*
 * ============================================================
 * CLOUDINARY ERROR EXTRACTION
 * ============================================================
 */

function getCloudinaryError(
  error,
) {
  const cloudinaryError =
    error?.response?.data?.error;

  if (
    cloudinaryError &&
    typeof cloudinaryError ===
      "object"
  ) {
    const message =
      typeof cloudinaryError.message ===
      "string"
        ? cloudinaryError.message
        : "Cloudinary rejected the upload.";

    const normalized =
      new Error(
        `Cloudinary upload failed: ${message}`,
      );

    normalized.status =
      error?.response?.status;

    normalized.code =
      cloudinaryError.code;

    normalized.data =
      error?.response?.data;

    normalized.originalError =
      error;

    return normalized;
  }

  return null;
}

/*
 * ============================================================
 * UPLOAD DOCUMENT
 * ============================================================
 */

export async function uploadDocument({
  file,
  role,
  purpose = "registration",
  onProgress,
}) {
  /*
   * Validate the local file before requesting
   * an upload signature.
   */
  validatePdfFile(file);

  validateRegistrationContext({
    role,
    purpose,
  });

  /*
   * ----------------------------------------------------------
   * STEP 1
   * ----------------------------------------------------------
   *
   * Request a short-lived signed upload configuration
   * from our backend.
   */
  const uploadConfig =
    await getDocumentUploadSignature({
      role,
      purpose,
    });

  /*
   * ----------------------------------------------------------
   * STEP 2
   * ----------------------------------------------------------
   *
   * Enforce the backend-provided maximum file size.
   */
  if (
    file.size >
    uploadConfig.maxSizeBytes
  ) {
    const maxSizeMb =
      uploadConfig.maxSizeBytes /
      (1024 * 1024);

    throw new Error(
      `The selected document is too large. Maximum size is ${maxSizeMb.toFixed(
        1,
      )} MB.`,
    );
  }

  /*
   * ----------------------------------------------------------
   * STEP 3
   * ----------------------------------------------------------
   *
   * Build the Cloudinary request.
   *
   * IMPORTANT:
   *
   * Cloudinary's REST API signature rules mean:
   *
   * SIGNED:
   *   folder
   *   type
   *   allowed_formats
   *   timestamp
   *
   * NOT SIGNED:
   *   file
   *   api_key
   *   resource_type
   *
   * resource_type is represented by the URL:
   *
   * /raw/upload
   */
  const formData =
    new FormData();

  /*
   * File itself.
   *
   * `file` is NEVER included in the signature.
   */
  formData.append(
    "file",
    file,
  );

  /*
   * API key.
   *
   * Public Cloudinary API key is safe to send
   * to the browser.
   */
  formData.append(
    "api_key",
    uploadConfig.apiKey,
  );

  /*
   * Timestamp.
   *
   * MUST exactly match the timestamp that the
   * backend used when generating the signature.
   */
  formData.append(
    "timestamp",
    String(
      uploadConfig.timestamp,
    ),
  );

  /*
   * Signature generated by our backend.
   */
  formData.append(
    "signature",
    uploadConfig.signature,
  );

  /*
   * SIGNED PARAMETER #1
   */
  formData.append(
    "folder",
    uploadConfig.folder,
  );

  /*
   * SIGNED PARAMETER #2
   *
   * Delivery type.
   */
  formData.append(
    "type",
    uploadConfig.deliveryType,
  );

  /*
   * SIGNED PARAMETER #3
   *
   * Cloudinary expects a comma-separated string.
   *
   * Example:
   *
   * pdf
   */
  formData.append(
    "allowed_formats",
    uploadConfig.allowedFormats.join(
      ",",
    ),
  );

  /*
   * ----------------------------------------------------------
   * STEP 4
   * ----------------------------------------------------------
   *
   * Cloudinary REST endpoint.
   *
   * resourceType = raw
   *
   * Therefore:
   *
   * /raw/upload
   *
   * IMPORTANT:
   *
   * Do NOT add resource_type to FormData.
   *
   * Cloudinary explicitly places it in the
   * REST endpoint path.
   */
  const cloudinaryUrl =
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      uploadConfig.cloudName,
    )}/raw/upload`;

  try {
    /*
     * --------------------------------------------------------
     * STEP 5
     * --------------------------------------------------------
     *
     * Upload directly to Cloudinary.
     *
     * No ReLeaf Authorization header.
     * No ReLeaf CSRF header.
     * No cookies.
     *
     * Also do NOT manually set Content-Type.
     *
     * The browser must generate the multipart boundary.
     */
    const response =
      await cloudinaryUploadApi.post(
        cloudinaryUrl,
        formData,
        {
          withCredentials: false,

          onUploadProgress: (
            progressEvent,
          ) => {
            if (
              typeof onProgress !==
                "function" ||
              !progressEvent.total
            ) {
              return;
            }

            const percentage =
              Math.round(
                (progressEvent.loaded /
                  progressEvent.total) *
                  100,
              );

            onProgress(
              Math.min(
                100,
                Math.max(
                  0,
                  percentage,
                ),
              ),
            );
          },
        },
      );

    /*
     * --------------------------------------------------------
     * STEP 6
     * --------------------------------------------------------
     *
     * Validate Cloudinary response.
     */
    const data =
      response.data;

    if (
      !data ||
      typeof data !== "object"
    ) {
      throw new Error(
        "Cloudinary returned an invalid upload response.",
      );
    }

    const publicId =
      data.public_id;

    if (
      !isNonEmptyString(
        publicId,
      )
    ) {
      throw new Error(
        "Cloudinary upload succeeded but no public ID was returned.",
      );
    }

    /*
     * The backend generated the folder.
     *
     * The uploaded asset must remain inside
     * that exact folder.
     */
    const expectedPrefix =
      `${uploadConfig.folder}/`;

    if (
      !publicId.startsWith(
        expectedPrefix,
      )
    ) {
      throw new Error(
        "Cloudinary returned an unexpected document location.",
      );
    }

    /*
     * Cloudinary should report the raw resource type.
     */
    if (
      data.resource_type &&
      data.resource_type !==
        uploadConfig.resourceType
    ) {
      throw new Error(
        "Cloudinary returned an unexpected resource type.",
      );
    }

    /*
     * Cloudinary should report authenticated
     * delivery type.
     */
    if (
      data.type &&
      data.type !==
        uploadConfig.deliveryType
    ) {
      throw new Error(
        "Cloudinary returned an unexpected delivery type.",
      );
    }

    /*
     * Cloudinary should report PDF.
     */
    if (
      data.format &&
      data.format.toLowerCase() !==
        "pdf"
    ) {
      throw new Error(
        "Cloudinary returned a non-PDF document.",
      );
    }

    /*
     * Final progress update.
     */
    if (
      typeof onProgress ===
      "function"
    ) {
      onProgress(100);
    }

    /*
     * --------------------------------------------------------
     * STEP 7
     * --------------------------------------------------------
     *
     * Return only the information needed by
     * registration.service.js.
     */
    return {
      uploadToken:
        uploadConfig.uploadToken,

      publicId,

      documentType:
        uploadConfig.documentType,

      resourceType:
        uploadConfig.resourceType,

      deliveryType:
        uploadConfig.deliveryType,

      fileName:
        file.name,

      fileSize:
        file.size,

      mimeType:
        PDF_MIME_TYPE,
    };
  } catch (error) {
    /*
     * Preserve our own validation/security errors.
     */
    if (
      error instanceof Error &&
      !error.response &&
      !error.isAxiosError
    ) {
      throw error;
    }

    /*
     * Give Cloudinary's actual error to the UI
     * instead of hiding it behind "upload failed".
     */
    const cloudinaryError =
      getCloudinaryError(
        error,
      );

    if (cloudinaryError) {
      throw cloudinaryError;
    }

    throw normalizeApiError(
      error,
      "Document upload failed.",
    );
  }
}