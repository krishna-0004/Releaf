// validators/document/document.validator.mjs

import { z } from "zod";

// ============================================================
// COMMON VALIDATORS
// ============================================================

const PUBLIC_ROLES = Object.freeze(["industry", "recycler", "buyer"]);

const DOCUMENT_ID_REGEX = /^[a-f\d]{24}$/i;

const CLOUDINARY_PUBLIC_ID_REGEX =
  /^releaf\/registration\/[a-f0-9]{64}\/[^/]+$/;

const REQUEST_ID_REGEX = /^[A-Za-z0-9._:-]{1,128}$/;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const isoDate = z
  .string()
  .regex(ISO_DATE_REGEX, "Date must use YYYY-MM-DD format");

const nullableIsoDate = isoDate.nullable();

const nullableString = (maxLength) => z.string().max(maxLength).nullable();

const nullableNumber = z.number().finite().nullable();

// ============================================================
// DOCUMENT UPLOAD
// ============================================================

export const documentUploadSignatureSchema = z
  .object({
    purpose: z.enum(["registration", "resubmission"]),

    role: z.enum(PUBLIC_ROLES),
  })
  .strict();

export const documentCreateSchema = z
  .object({
    uploadToken: z.string().regex(/^[a-f0-9]{64}$/, "Invalid upload token"),

    publicId: z
      .string()
      .trim()
      .min(1)
      .max(500)
      .regex(CLOUDINARY_PUBLIC_ID_REGEX, "Invalid Cloudinary public ID"),

    purpose: z.enum(["registration", "resubmission"]),
  })
  .strict();

// ============================================================
// DOCUMENT EXTRACTION REQUEST
// ============================================================

export const documentExtractionSchema = z
  .object({
    documentType: z.enum([
      "cto",
      "gst_certificate",
      "lab_report",
      "certificate_of_analysis",
    ]),
  })
  .strict();

// ============================================================
// DOCUMENT ID
// ============================================================

export const documentIdParamsSchema = z
  .object({
    documentId: z.string().regex(DOCUMENT_ID_REGEX, "Invalid documentId"),
  })
  .strict();

// ============================================================
// AI EXTRACTION FIELD SCHEMAS
// ============================================================

const CTODischargeLimitSchema = z
  .object({
    parameter: nullableString(200),

    value: nullableNumber,

    unit: nullableString(100),
  })
  .strict();

const CTOEffluentVolumeSchema = z
  .object({
    value: nullableNumber,

    unit: nullableString(100),
  })
  .strict();

const CTOExtractionSchema = z
  .object({
    consent_number: nullableString(300),

    company_name: nullableString(500),

    issue_date: nullableIsoDate,

    valid_from: nullableIsoDate,

    valid_until: nullableIsoDate,

    issuing_spcb: nullableString(300),

    issuing_state: nullableString(100),

    pollution_category: nullableString(200),

    authorized_activity_description: nullableString(4000),

    discharge_limit: CTODischargeLimitSchema,

    effluent_volume: CTOEffluentVolumeSchema,

    hazardous_waste_authorization_present: z.boolean().nullable(),

    extraction_notes: nullableString(2000),
  })
  .strict();

const GSTExtractionSchema = z
  .object({
    gstin: z.string().min(15).max(15).nullable(),

    legal_business_name: nullableString(300),

    trade_name: nullableString(300),

    registration_date: nullableIsoDate,

    registration_status: nullableString(100),

    constitution_of_business: nullableString(200),

    principal_place_of_business: nullableString(1000),

    state: nullableString(100),

    extraction_notes: nullableString(2000),
  })
  .strict();

const LabMeasurementSchema = z
  .object({
    parameter: z.string().min(1).max(200),

    value: nullableNumber,

    unit: nullableString(100),

    method: nullableString(300),

    specification: nullableString(300),
  })
  .strict();

const LabReportExtractionSchema = z
  .object({
    report_number: nullableString(200),

    report_date: nullableIsoDate,

    laboratory_name: nullableString(300),

    sample_name: nullableString(300),

    sample_id: nullableString(200),

    sample_collection_date: nullableIsoDate,

    measurements: z.array(LabMeasurementSchema).max(100),

    conclusion: nullableString(2000),

    extraction_notes: nullableString(2000),
  })
  .strict();

const CoAParameterSchema = z
  .object({
    parameter: z.string().min(1).max(200),

    value: nullableNumber,

    text_value: nullableString(500),

    unit: nullableString(100),

    specification: nullableString(300),
  })
  .strict();

const CertificateOfAnalysisExtractionSchema = z
  .object({
    certificate_number: nullableString(200),

    issue_date: nullableIsoDate,

    manufacturer_name: nullableString(300),

    product_name: nullableString(300),

    batch_number: nullableString(200),

    quantity: nullableNumber,

    quantity_unit: nullableString(100),

    parameters: z.array(CoAParameterSchema).max(100),

    conclusion: nullableString(2000),

    extraction_notes: nullableString(2000),
  })
  .strict();

// ============================================================
// AI FIELD SCHEMA MAP
// ============================================================

export const AI_EXTRACTION_FIELD_SCHEMAS = Object.freeze({
  cto: CTOExtractionSchema,

  gst_certificate: GSTExtractionSchema,

  lab_report: LabReportExtractionSchema,

  certificate_of_analysis: CertificateOfAnalysisExtractionSchema,
});

// ============================================================
// AI RESPONSE CONTRACT
// ============================================================

const AIExtractionResponseBaseSchema = z
  .object({
    status: z.literal("completed"),

    document_id: z.string().regex(DOCUMENT_ID_REGEX, "Invalid AI document_id"),

    document_type: z.enum([
      "cto",
      "gst_certificate",
      "lab_report",
      "certificate_of_analysis",
    ]),

    model: z.string().trim().min(1).max(300),

    page_count: z.number().int().min(1).max(100),

    request_id: z.string().regex(REQUEST_ID_REGEX, "Invalid AI request_id"),

    fields: z.record(z.string(), z.unknown()),
  })
  .strict();

// ============================================================
// STRICT AI RESPONSE VALIDATION
// ============================================================

export function validateAIExtractionResponse({
  body,
  expectedDocumentId,
  expectedDocumentType,
  expectedRequestId,
}) {
  const rootResult = AIExtractionResponseBaseSchema.safeParse(body);

  if (!rootResult.success) {
    return {
      success: false,
      error: rootResult.error,
    };
  }

  const response = rootResult.data;

  if (response.document_id !== String(expectedDocumentId)) {
    return {
      success: false,
      error: new Error(
        "AI response document ID does not match the requested document.",
      ),
    };
  }

  if (response.document_type !== expectedDocumentType) {
    return {
      success: false,
      error: new Error(
        "AI response document type does not match the requested document type.",
      ),
    };
  }

  if (response.request_id !== expectedRequestId) {
    return {
      success: false,
      error: new Error(
        "AI response request ID does not match the current extraction attempt.",
      ),
    };
  }

  const fieldSchema = AI_EXTRACTION_FIELD_SCHEMAS[expectedDocumentType];

  if (!fieldSchema) {
    return {
      success: false,
      error: new Error(
        "No AI response schema is configured for this document type.",
      ),
    };
  }

  const fieldsResult = fieldSchema.safeParse(response.fields);

  if (!fieldsResult.success) {
    return {
      success: false,
      error: fieldsResult.error,
    };
  }

  return {
    success: true,

    data: {
      ...response,

      fields: fieldsResult.data,
    },
  };
}
