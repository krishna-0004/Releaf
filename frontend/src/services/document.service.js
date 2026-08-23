// src/services/document.service.js

import axios from "axios";
import {
  api,
  normalizeApiError,
} from "./api.js";

const cloudinaryUploadApi = axios.create({
  timeout: 120000,
});

const PDF_MIME_TYPE = "application/pdf";
const PDF_EXTENSION = ".pdf";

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
    if (!isNonEmptyString(config[field])) {
      throw new Error(
        `Invalid document upload configuration: ${field}.`,
      );
    }
  }

  if (config.resourceType !== "raw") {
    throw new Error(
      "Unsupported Cloudinary resource type.",
    );
  }

  if (config.deliveryType !== "authenticated") {
    throw new Error(
      "Unsupported Cloudinary delivery type.",
    );
  }

  const timestamp = Number(config.timestamp);

  if (!Number.isInteger(timestamp) || timestamp <= 0) {
    throw new Error(
      "Invalid Cloudinary upload timestamp.",
    );
  }

  if (
    !Array.isArray(config.allowedFormats) ||
    config.allowedFormats.length === 0
  ) {
    throw new Error(
      "Invalid Cloudinary allowed formats.",
    );
  }

  const normalizedFormats = config.allowedFormats
    .map((format) =>
      typeof format === "string"
        ? format.trim().toLowerCase()
        : "",
    )
    .filter(Boolean);

  if (!normalizedFormats.includes("pdf")) {
    throw new Error(
      "The backend upload policy does not allow PDF documents.",
    );
  }

  if (!isPositiveFiniteNumber(config.maxSizeBytes)) {
    throw new Error(
      "Invalid document size configuration.",
    );
  }

  return {
    ...config,
    timestamp,
    allowedFormats: normalizedFormats,
  };
}

function validatePdfFile(file) {
  if (!(file instanceof File)) {
    throw new Error("Please select a valid document.");
  }

  if (file.size <= 0) {
    throw new Error("The selected document is empty.");
  }

  const fileName =
    typeof file.name === "string"
      ? file.name.trim().toLowerCase()
      : "";

  if (!fileName.endsWith(PDF_EXTENSION)) {
    throw new Error("Only PDF documents are allowed.");
  }

  if (
    file.type &&
    file.type.toLowerCase() !== PDF_MIME_TYPE
  ) {
    throw new Error("Only PDF documents are allowed.");
  }
}

function validateRegistrationContext({ role, purpose }) {
  const validRoles = [
    "industry",
    "recycler",
    "buyer",
  ];

  const validPurposes = [
    "registration",
    "resubmission",
  ];

  if (!validRoles.includes(role)) {
    throw new Error("Invalid registration role.");
  }

  if (!validPurposes.includes(purpose)) {
    throw new Error(
      "Invalid document upload purpose.",
    );
  }
}

export async function getDocumentUploadSignature({
  role,
  purpose = "registration",
}) {
  validateRegistrationContext({
    role,
    purpose,
  });

  try {
    const response = await api.post(
      "/documents/upload-signature",
      {
        role,
        purpose,
      },
    );

    return validateUploadConfig(
      response.data?.data,
    );
  } catch (error) {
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

function getCloudinaryError(error) {
  const cloudinaryError =
    error?.response?.data?.error;

  if (
    cloudinaryError &&
    typeof cloudinaryError === "object"
  ) {
    const message =
      typeof cloudinaryError.message === "string"
        ? cloudinaryError.message
        : "Cloudinary rejected the upload.";

    const normalized = new Error(
      `Cloudinary upload failed: ${message}`,
    );

    normalized.status =
      error?.response?.status;

    normalized.code = cloudinaryError.code;
    normalized.data = error?.response?.data;
    normalized.originalError = error;

    return normalized;
  }

  return null;
}

export async function uploadDocument({
  file,
  role,
  purpose = "registration",
  onProgress,
}) {
  validatePdfFile(file);

  validateRegistrationContext({
    role,
    purpose,
  });

  const uploadConfig =
    await getDocumentUploadSignature({
      role,
      purpose,
    });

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

  const formData = new FormData();

  formData.append("file", file);
  formData.append(
    "api_key",
    uploadConfig.apiKey,
  );
  formData.append(
    "timestamp",
    String(uploadConfig.timestamp),
  );
  formData.append(
    "signature",
    uploadConfig.signature,
  );
  formData.append(
    "folder",
    uploadConfig.folder,
  );
  formData.append(
    "type",
    uploadConfig.deliveryType,
  );
  formData.append(
    "allowed_formats",
    uploadConfig.allowedFormats.join(","),
  );

  const cloudinaryUrl =
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      uploadConfig.cloudName,
    )}/raw/upload`;

  try {
    const response =
      await cloudinaryUploadApi.post(
        cloudinaryUrl,
        formData,
        {
          withCredentials: false,
          onUploadProgress: (progressEvent) => {
            if (
              typeof onProgress !== "function" ||
              !progressEvent.total
            ) {
              return;
            }

            const percentage = Math.round(
              (progressEvent.loaded /
                progressEvent.total) *
                100,
            );

            onProgress(
              Math.min(
                100,
                Math.max(0, percentage),
              ),
            );
          },
        },
      );

    const data = response.data;

    if (
      !data ||
      typeof data !== "object"
    ) {
      throw new Error(
        "Cloudinary returned an invalid upload response.",
      );
    }

    const publicId = data.public_id;

    if (!isNonEmptyString(publicId)) {
      throw new Error(
        "Cloudinary upload succeeded but no public ID was returned.",
      );
    }

    const expectedPrefix =
      `${uploadConfig.folder}/`;

    if (!publicId.startsWith(expectedPrefix)) {
      throw new Error(
        "Cloudinary returned an unexpected document location.",
      );
    }

    if (
      data.resource_type &&
      data.resource_type !==
        uploadConfig.resourceType
    ) {
      throw new Error(
        "Cloudinary returned an unexpected resource type.",
      );
    }

    if (
      data.type &&
      data.type !==
        uploadConfig.deliveryType
    ) {
      throw new Error(
        "Cloudinary returned an unexpected delivery type.",
      );
    }

    if (
      data.format &&
      data.format.toLowerCase() !== "pdf"
    ) {
      throw new Error(
        "Cloudinary returned a non-PDF document.",
      );
    }

    if (typeof onProgress === "function") {
      onProgress(100);
    }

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
      fileName: file.name,
      fileSize: file.size,
      mimeType: PDF_MIME_TYPE,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      !error.response &&
      !error.isAxiosError
    ) {
      throw error;
    }

    const cloudinaryError =
      getCloudinaryError(error);

    if (cloudinaryError) {
      throw cloudinaryError;
    }

    throw normalizeApiError(
      error,
      "Document upload failed.",
    );
  }
}