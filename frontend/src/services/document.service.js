// src/services/document.service.js

import axios from "axios";
import { api, normalizeApiError } from "./api.js";

const cloudinaryUploadApi = axios.create({
  timeout: 120000,
});

const PDF_MIME_TYPE = "application/pdf";
const PDF_EXTENSION = ".pdf";

const REGISTRATION_ROLES = ["industry", "recycler", "buyer"];

const REGISTRATION_PURPOSES = ["registration", "resubmission"];

const DOCUMENT_TYPES = [
  "cto",
  "gst_certificate",
  "lab_report",
  "certificate_of_analysis",
];

const OPERATIONAL_DOCUMENT_TYPES = ["lab_report", "certificate_of_analysis"];

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const UPLOAD_TOKEN_REGEX = /^[a-f0-9]{64}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_MAX_SIZE_BYTES = 10 * 1024 * 1024;
const DEFAULT_ALLOWED_FORMATS = ["pdf"];
const DEFAULT_RESOURCE_TYPE = "raw";
const DEFAULT_DELIVERY_TYPE = "authenticated";

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function unwrap(response) {
  const body = response?.data;

  if (!body) {
    return body;
  }

  if (isObject(body) && "data" in body && body.data !== undefined) {
    return body.data;
  }

  return body;
}

function isValidObjectId(value) {
  return typeof value === "string" && OBJECT_ID_REGEX.test(value.trim());
}

function normalizeNumber(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.replace(/,/g, "").trim();

  if (!normalized) {
    return null;
  }

  const match = normalized.match(/[-+]?\d*\.?\d+/);

  if (!match) {
    return null;
  }

  const number = Number(match[0]);

  return Number.isFinite(number) ? number : null;
}

function normalizeText(value) {
  return isNonEmptyString(value) ? value.trim() : null;
}

function validateDocumentType(documentType) {
  if (!DOCUMENT_TYPES.includes(documentType)) {
    throw new Error("Invalid document type.");
  }
}

function validateOperationalDocumentType(documentType) {
  if (!OPERATIONAL_DOCUMENT_TYPES.includes(documentType)) {
    throw new Error("Invalid operational document type.");
  }
}

function validateUploadToken(uploadToken) {
  if (
    !isNonEmptyString(uploadToken) ||
    !UPLOAD_TOKEN_REGEX.test(uploadToken.trim())
  ) {
    throw new Error("Invalid upload token.");
  }
}

function validatePublicId(publicId) {
  if (!isNonEmptyString(publicId) || publicId.trim().length > 1000) {
    throw new Error("Invalid Cloudinary public ID.");
  }
}

function validateDocumentId(documentId) {
  if (!isValidObjectId(documentId)) {
    throw new Error("Invalid document ID.");
  }
}

function validateIsoDate(value, fieldName = "Date") {
  if (!isNonEmptyString(value) || !ISO_DATE_REGEX.test(value.trim())) {
    throw new Error(`${fieldName} must use YYYY-MM-DD format.`);
  }
}

function validateFiniteNumber(
  value,
  fieldName,
  { min = -Infinity, max = Infinity, required = true } = {},
) {
  if (value === undefined || value === null) {
    if (required) {
      throw new Error(`${fieldName} is required.`);
    }

    return;
  }

  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${fieldName} must be a valid number.`);
  }

  if (value < min || value > max) {
    throw new Error(`${fieldName} must be between ${min} and ${max}.`);
  }
}

function normalizeAllowedFormats(value) {
  if (Array.isArray(value)) {
    const formats = value
      .filter(isNonEmptyString)
      .map((format) => format.trim().toLowerCase());

    return formats.length ? formats : [...DEFAULT_ALLOWED_FORMATS];
  }

  if (isNonEmptyString(value)) {
    const formats = value
      .split(",")
      .map((format) => format.trim().toLowerCase())
      .filter(Boolean);

    return formats.length ? formats : [...DEFAULT_ALLOWED_FORMATS];
  }

  return [...DEFAULT_ALLOWED_FORMATS];
}

function normalizePositiveNumber(value, fallback) {
  const number = Number(value);

  return Number.isFinite(number) && number > 0 ? number : fallback;
}

function validateUploadConfig(config) {
  if (!isObject(config)) {
    throw new Error("Invalid document upload configuration.");
  }

  const normalizedConfig = {
    cloudName:
      config.cloudName ??
      config.cloud_name ??
      config.cloudinaryCloudName ??
      null,

    apiKey: config.apiKey ?? config.api_key ?? config.cloudinaryApiKey ?? null,

    timestamp: config.timestamp ?? null,
    signature: config.signature ?? null,

    folder: config.folder ?? config.uploadFolder ?? "",

    publicId: config.publicId ?? config.public_id ?? null,

    uploadToken: config.uploadToken ?? config.upload_token ?? null,

    documentType: config.documentType ?? config.document_type ?? null,

    maxSizeBytes: normalizePositiveNumber(
      config.maxSizeBytes ??
        config.max_size_bytes ??
        config.maxFileSize ??
        config.max_file_size,
      DEFAULT_MAX_SIZE_BYTES,
    ),

    allowedFormats: normalizeAllowedFormats(
      config.allowedFormats ?? config.allowed_formats ?? config.formats,
    ),

    resourceType:
      config.resourceType ?? config.resource_type ?? DEFAULT_RESOURCE_TYPE,

    deliveryType:
      config.deliveryType ??
      config.delivery_type ??
      config.type ??
      DEFAULT_DELIVERY_TYPE,
  };

  for (const field of ["cloudName", "apiKey", "timestamp", "signature"]) {
    const value = normalizedConfig[field];

    if (value === undefined || value === null || value === "") {
      throw new Error(`Invalid document upload configuration: ${field}.`);
    }
  }

  if (!isNonEmptyString(normalizedConfig.folder)) {
    throw new Error("Invalid document upload configuration: folder.");
  }

  return {
    ...normalizedConfig,

    cloudName: String(normalizedConfig.cloudName).trim(),

    apiKey: String(normalizedConfig.apiKey).trim(),

    signature: String(normalizedConfig.signature).trim(),

    folder: String(normalizedConfig.folder).trim(),

    resourceType: String(normalizedConfig.resourceType).trim(),

    deliveryType: String(normalizedConfig.deliveryType).trim(),

    uploadToken: isNonEmptyString(normalizedConfig.uploadToken)
      ? normalizedConfig.uploadToken.trim()
      : null,

    documentType: isNonEmptyString(normalizedConfig.documentType)
      ? normalizedConfig.documentType.trim()
      : null,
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
    typeof file.name === "string" ? file.name.trim().toLowerCase() : "";

  if (!fileName.endsWith(PDF_EXTENSION)) {
    throw new Error("Only PDF documents are allowed.");
  }

  if (file.type && file.type.toLowerCase() !== PDF_MIME_TYPE) {
    throw new Error("Only PDF documents are allowed.");
  }
}

function validateRegistrationContext({ role, purpose }) {
  if (!REGISTRATION_ROLES.includes(role)) {
    throw new Error("Invalid registration role.");
  }

  if (!REGISTRATION_PURPOSES.includes(purpose)) {
    throw new Error("Invalid document upload purpose.");
  }
}

function getCloudinaryError(error) {
  const cloudinaryError = error?.response?.data?.error;

  if (cloudinaryError && typeof cloudinaryError === "object") {
    const message =
      typeof cloudinaryError.message === "string"
        ? cloudinaryError.message
        : "Cloudinary rejected the upload.";

    const normalized = new Error(`Cloudinary upload failed: ${message}`);

    normalized.status = error?.response?.status;

    normalized.code = cloudinaryError.code;

    normalized.data = error?.response?.data;

    normalized.originalError = error;

    return normalized;
  }

  return null;
}

async function uploadToCloudinary({ file, uploadConfig, onProgress }) {
  validatePdfFile(file);

  const config = validateUploadConfig(uploadConfig);

  try {
    if (file.size > config.maxSizeBytes) {
      const maxSizeMb = config.maxSizeBytes / (1024 * 1024);

      throw new Error(
        `The selected document is too large. Maximum size is ${maxSizeMb.toFixed(
          1,
        )} MB.`,
      );
    }

    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", config.apiKey);
    formData.append("timestamp", String(config.timestamp));
    formData.append("signature", config.signature);
    formData.append("folder", config.folder);
    formData.append("type", config.deliveryType);
    formData.append("allowed_formats", config.allowedFormats.join(","));

    if (config.publicId) {
      formData.append("public_id", config.publicId);
    }

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      config.cloudName,
    )}/${encodeURIComponent(config.resourceType)}/upload`;

    const response = await cloudinaryUploadApi.post(cloudinaryUrl, formData, {
      withCredentials: false,

      onUploadProgress: (progressEvent) => {
        if (typeof onProgress !== "function" || !progressEvent.total) {
          return;
        }

        const percentage = Math.round(
          (progressEvent.loaded / progressEvent.total) * 100,
        );

        onProgress(Math.min(100, Math.max(0, percentage)));
      },
    });

    const data = response.data;

    if (!isObject(data)) {
      throw new Error("Cloudinary returned an invalid upload response.");
    }

    const publicId = data.public_id;

    if (!isNonEmptyString(publicId)) {
      throw new Error(
        "Cloudinary upload succeeded but no public ID was returned.",
      );
    }

    const expectedPrefix = `${config.folder}/`;

    if (!publicId.startsWith(expectedPrefix)) {
      throw new Error("Cloudinary returned an unexpected document location.");
    }

    if (data.resource_type && data.resource_type !== config.resourceType) {
      throw new Error("Cloudinary returned an unexpected resource type.");
    }

    if (data.type && data.type !== config.deliveryType) {
      throw new Error("Cloudinary returned an unexpected delivery type.");
    }

    if (data.format && data.format.toLowerCase() !== "pdf") {
      throw new Error("Cloudinary returned a non-PDF document.");
    }

    if (typeof onProgress === "function") {
      onProgress(100);
    }

    return {
      uploadToken: config.uploadToken,
      publicId,
      documentType: config.documentType,
      resourceType: config.resourceType,
      deliveryType: config.deliveryType,
      fileName: file.name,
      fileSize: file.size,
      mimeType: PDF_MIME_TYPE,
    };
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) {
      throw error;
    }

    const cloudinaryError = getCloudinaryError(error);

    if (cloudinaryError) {
      throw cloudinaryError;
    }

    throw normalizeApiError(error, "Document upload failed.");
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
    const response = await api.post("/documents/upload-signature", {
      role,
      purpose,
    });

    return validateUploadConfig(unwrap(response));
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) {
      throw error;
    }

    throw normalizeApiError(error, "Unable to prepare the document upload.");
  }
}

export async function uploadDocument({
  file,
  role,
  purpose = "registration",
  onProgress,
}) {
  validateRegistrationContext({
    role,
    purpose,
  });

  const uploadConfig = await getDocumentUploadSignature({
    role,
    purpose,
  });

  return uploadToCloudinary({
    file,
    uploadConfig,
    onProgress,
  });
}

export async function getDocumentAccessUrl({ documentId }) {
  validateDocumentId(documentId);

  try {
    const response = await api.get(
      `/documents/access-url/${encodeURIComponent(documentId.trim())}`,
    );

    return unwrap(response);
  } catch (error) {
    throw normalizeApiError(error, "Unable to access the document.");
  }
}

export async function extractDocument({ documentId, documentType }) {
  validateDocumentId(documentId);
  validateDocumentType(documentType);

  try {
    const response = await api.post(
      `/documents/${encodeURIComponent(documentId.trim())}/extract`,
      {
        documentType,
      },
    );

    return unwrap(response);
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to extract information from the document.",
    );
  }
}

export async function getOperationalDocumentUploadSignature({ documentType }) {
  validateOperationalDocumentType(documentType);

  try {
    const response = await api.post("/documents/operational/upload-signature", {
      documentType,
    });

    const config = unwrap(response);

    const validatedConfig = validateUploadConfig({
      ...config,
      documentType: config?.documentType ?? documentType,
    });

    validateUploadToken(validatedConfig.uploadToken);

    return validatedConfig;
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) {
      throw error;
    }

    throw normalizeApiError(
      error,
      "Unable to prepare the operational document upload.",
    );
  }
}

export async function uploadOperationalDocument({
  file,
  documentType,
  onProgress,
}) {
  validateOperationalDocumentType(documentType);

  validatePdfFile(file);

  const uploadConfig = await getOperationalDocumentUploadSignature({
    documentType,
  });

  const result = await uploadToCloudinary({
    file,
    uploadConfig: {
      ...uploadConfig,
      documentType,
    },
    onProgress,
  });

  validateUploadToken(result.uploadToken);

  validatePublicId(result.publicId);

  return result;
}

export async function uploadOperationalPdf(file, documentType) {
  return uploadOperationalDocument({
    file,
    documentType,
  });
}

export async function prepareIndustryLabReport({ uploadToken, publicId }) {
  validateUploadToken(uploadToken);
  validatePublicId(publicId);

  try {
    const response = await api.post(
      "/documents/operational/industry/prepare",
      {
        uploadToken: uploadToken.trim(),
        publicId: publicId.trim(),
      },
      {
        timeout: 210000,
      },
    );

    const result = unwrap(response);

    if (!result) {
      throw new Error(
        "The server returned an empty response while preparing the laboratory report.",
      );
    }

    return result;
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) {
      throw error;
    }

    throw normalizeApiError(
      error,
      "Unable to prepare and extract the laboratory report.",
    );
  }
}

function validateIndustryMeasurement(measurement) {
  if (!isObject(measurement)) {
    throw new Error("Measurement must be a valid object.");
  }

  validateIsoDate(measurement.sampleDate, "Sample date");

  validateFiniteNumber(measurement.ammoniacalN, "Ammoniacal nitrogen", {
    min: 0,
    max: 10000,
  });

  validateFiniteNumber(measurement.tkn, "TKN", {
    min: 0,
    max: 10000,
  });

  validateFiniteNumber(measurement.ph, "pH", {
    min: 0,
    max: 14,
  });

  validateFiniteNumber(measurement.effluentVolumeKld, "Effluent volume", {
    min: 0,
    max: 10000000,
  });

  if (
    !isNonEmptyString(measurement.labName) ||
    measurement.labName.trim().length > 300
  ) {
    throw new Error("A valid laboratory name is required.");
  }

  if (typeof measurement.nablAccredited !== "boolean") {
    throw new Error("NABL accreditation status is required.");
  }

  const allowedFields = new Set([
    "sampleDate",
    "ammoniacalN",
    "tkn",
    "ph",
    "effluentVolumeKld",
    "labName",
    "nablAccredited",
  ]);

  for (const key of Object.keys(measurement)) {
    if (!allowedFields.has(key)) {
      throw new Error(`Unexpected measurement field: ${key}.`);
    }
  }

  return {
    sampleDate: measurement.sampleDate.trim(),
    ammoniacalN: measurement.ammoniacalN,
    tkn: measurement.tkn,
    ph: measurement.ph,
    effluentVolumeKld: measurement.effluentVolumeKld,
    labName: measurement.labName.trim(),
    nablAccredited: measurement.nablAccredited,
  };
}

export async function confirmIndustryMeasurement({ documentId, measurement }) {
  validateDocumentId(documentId);

  const normalizedMeasurement = validateIndustryMeasurement(measurement);

  try {
    const response = await api.post("/documents/operational/industry/confirm", {
      documentId: documentId.trim(),
      measurement: normalizedMeasurement,
    });

    return unwrap(response);
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to confirm the industry measurement.",
    );
  }
}

function normalizeParameterName(value) {
  if (!isNonEmptyString(value)) {
    return "";
  }

  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function findCoAParameter(parameters, aliases) {
  if (!Array.isArray(parameters)) {
    return null;
  }

  const normalizedAliases = aliases.map(normalizeParameterName);

  return (
    parameters.find((item) => {
      if (!isObject(item)) {
        return false;
      }

      const parameterName = normalizeParameterName(item.parameter);

      if (!parameterName) {
        return false;
      }

      return normalizedAliases.some(
        (alias) =>
          parameterName === alias ||
          parameterName.includes(alias) ||
          alias.includes(parameterName),
      );
    }) ?? null
  );
}

function getCoAParameterValue(parameter) {
  if (!parameter) {
    return null;
  }

  const value = normalizeNumber(parameter.value);

  return value !== null ? value : normalizeNumber(parameter.text_value);
}

export function normalizeRecyclerCoAExtraction(extractionResult) {
  const root = isObject(extractionResult) ? extractionResult : {};

  const fields = isObject(root.fields) ? root.fields : root;

  const parameters = Array.isArray(fields.parameters) ? fields.parameters : [];

  const ammoniacalNParameter = findCoAParameter(parameters, [
    "Ammoniacal Nitrogen",
    "Ammoniacal N",
    "Ammoniacal Nitrogen as N",
    "NH3-N",
    "NH4-N",
    "Nitrogen as Ammoniacal Nitrogen",
  ]);

  const moistureParameter = findCoAParameter(parameters, [
    "Moisture",
    "Moisture Content",
  ]);

  const sulphurParameter = findCoAParameter(parameters, [
    "Sulphur",
    "Sulfur",
    "Sulphur as S",
    "Sulfur as S",
  ]);

  const freeAcidityParameter = findCoAParameter(parameters, [
    "Free Acidity",
    "Free Acidity as H2SO4",
    "Acidity",
  ]);

  return {
    certificateNumber: normalizeText(fields.certificate_number),

    issueDate: normalizeText(fields.issue_date),

    manufacturerName: normalizeText(fields.manufacturer_name),

    productName: normalizeText(fields.product_name),

    batchNumber: normalizeText(fields.batch_number),

    batchQuantity: normalizeNumber(fields.quantity),

    batchQuantityUnit: normalizeText(fields.quantity_unit),

    conclusion: normalizeText(fields.conclusion),

    extractionNotes: normalizeText(fields.extraction_notes),

    ammoniacalN: getCoAParameterValue(ammoniacalNParameter),

    ammoniacalNUnit: normalizeText(ammoniacalNParameter?.unit),

    moisture: getCoAParameterValue(moistureParameter),

    moistureUnit: normalizeText(moistureParameter?.unit),

    sulphur: getCoAParameterValue(sulphurParameter),

    sulphurUnit: normalizeText(sulphurParameter?.unit),

    freeAcidity: getCoAParameterValue(freeAcidityParameter),

    freeAcidityUnit: normalizeText(freeAcidityParameter?.unit),

    parameters,
    rawFields: fields,
  };
}

export function getRecyclerBatchFormData(extractionResult) {
  const extracted = normalizeRecyclerCoAExtraction(extractionResult);

  return {
    batchNumber: extracted.batchNumber ?? "",

    batchQuantity: extracted.batchQuantity ?? "",

    batchQuantityUnit: extracted.batchQuantityUnit ?? "tonnes",

    productionDate: extracted.issueDate ?? "",

    ammoniacalN: extracted.ammoniacalN ?? "",

    moisture: extracted.moisture ?? "",

    sulphur: extracted.sulphur ?? "",

    freeAcidity: extracted.freeAcidity ?? "",

    offerPrice: "",
  };
}

export async function prepareRecyclerCertificateOfAnalysis({
  uploadToken,
  publicId,
}) {
  validateUploadToken(uploadToken);
  validatePublicId(publicId);

  try {
    const response = await api.post(
      "/documents/operational/recycler/prepare",
      {
        uploadToken: uploadToken.trim(),
        publicId: publicId.trim(),
      },
      {
        timeout: 210000,
      },
    );

    const result = unwrap(response);

    if (!result) {
      throw new Error(
        "The server returned an empty response while preparing the Certificate of Analysis.",
      );
    }

    return {
      ...result,
      normalized: normalizeRecyclerCoAExtraction(result),
      formData: getRecyclerBatchFormData(result),
    };
  } catch (error) {
    if (error instanceof Error && !error.response && !error.isAxiosError) {
      throw error;
    }

    throw normalizeApiError(
      error,
      "Unable to prepare and extract the Certificate of Analysis.",
    );
  }
}

export async function prepareRecyclerCoA({ uploadToken, publicId }) {
  return prepareRecyclerCertificateOfAnalysis({
    uploadToken,
    publicId,
  });
}
