// backend/validators/document/document.validator.mjs
import { z } from "zod";

// Constants
const DOCUMENT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const REQUEST_ID_REGEX = /^[A-Za-z0-9._:-]{1,128}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const nullableString = (maxLength) =>
  z.string().trim().max(maxLength).nullable();

const nullableNumber = z.number().finite().nullable();

const nullableIsoDate = z
  .string()
  .regex(ISO_DATE_REGEX, "Date must use YYYY-MM-DD format")
  .nullable();

// CTO extraction
const CTODischargeLimitSchema = z
  .object({
    parameter: nullableString(300),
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
    consent_number: nullableString(200),
    company_name: nullableString(300),
    issue_date: nullableIsoDate,
    consent_valid_from: nullableIsoDate,
    consent_valid_to: nullableIsoDate,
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

// GST extraction
const GSTExtractionSchema = z
  .object({
    gstin: z
      .string()
      .trim()
      .min(15)
      .max(15)
      .nullable(),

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

// Lab report extraction
const LabMeasurementSchema = z
  .object({
    parameter: z.string().trim().min(1).max(200),
    value: nullableNumber,
    unit: nullableString(100),
    method: nullableString(300),
    specification: nullableString(300),
  })
  .strict();

const LabReportExtractionSchema = z
  .object({
    ammoniacal_n: z
      .number()
      .finite()
      .min(0)
      .max(10000)
      .nullable(),

    ammoniacal_n_unit: nullableString(100),

    tkn: z
      .number()
      .finite()
      .min(0)
      .max(10000)
      .nullable(),

    tkn_unit: nullableString(100),

    ph: z
      .number()
      .finite()
      .min(0)
      .max(14)
      .nullable(),

    effluent_volume_kld: z
      .number()
      .finite()
      .min(0)
      .max(10000000)
      .nullable(),

    effluent_volume_unit: nullableString(100),
    sample_date: nullableIsoDate,
    lab_name: nullableString(300),
    nabl_accredited: z.boolean().nullable(),
    nabl_accreditation_number: nullableString(200),
    extraction_notes: nullableString(2000),
  })
  .strict();

// Certificate of Analysis extraction
const CoAParameterSchema = z
  .object({
    parameter: z.string().trim().min(1).max(200),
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

    parameters: z
      .array(CoAParameterSchema)
      .max(100),

    conclusion: nullableString(2000),
    extraction_notes: nullableString(2000),
  })
  .strict();

// AI extraction field schemas
export const AI_EXTRACTION_FIELD_SCHEMAS = Object.freeze({
  cto: CTOExtractionSchema,
  gst_certificate: GSTExtractionSchema,
  lab_report: LabReportExtractionSchema,
  certificate_of_analysis:
    CertificateOfAnalysisExtractionSchema,
});

// AI response schema
const AIExtractionResponseBaseSchema = z
  .object({
    status: z.literal("completed"),

    document_id: z
      .string()
      .regex(
        DOCUMENT_ID_REGEX,
        "Invalid AI document_id",
      ),

    document_type: z.enum([
      "cto",
      "gst_certificate",
      "lab_report",
      "certificate_of_analysis",
    ]),

    model: z.string().trim().min(1).max(300),

    page_count: z
      .number()
      .int()
      .min(1)
      .max(100),

    request_id: z
      .string()
      .regex(
        REQUEST_ID_REGEX,
        "Invalid AI request_id",
      ),

    fields: z.record(z.string(), z.unknown()),
  })
  .strict();

function normalizeAIResponse(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return body;
  }

  return {
    ...body,
    document_id: body.document_id ?? body.documentId,
    document_type:
      body.document_type ?? body.documentType,
    page_count: body.page_count ?? body.pageCount,
    request_id: body.request_id ?? body.requestId,
  };
}

function normalizeCTOFields(fields) {
  if (
    !fields ||
    typeof fields !== "object" ||
    Array.isArray(fields)
  ) {
    return fields;
  }

  const {
    valid_from,
    valid_until,
    consent_valid_from,
    consent_valid_to,
    ...remainingFields
  } = fields;

  return {
    ...remainingFields,
    consent_valid_from:
      consent_valid_from ?? valid_from ?? null,
    consent_valid_to:
      consent_valid_to ?? valid_until ?? null,
  };
}

function normalizeAIExtractionFields(
  documentType,
  fields,
) {
  switch (documentType) {
    case "cto":
      return normalizeCTOFields(fields);

    default:
      return fields;
  }
}

export function validateAIExtractionResponse({
  body,
  expectedDocumentId,
  expectedDocumentType,
  expectedRequestId,
}) {
  const normalizedBody = normalizeAIResponse(body);

  const rootResult =
    AIExtractionResponseBaseSchema.safeParse(
      normalizedBody,
    );

  if (!rootResult.success) {
    return {
      success: false,
      error: rootResult.error,
    };
  }

  const response = rootResult.data;

  if (
    response.document_id !==
    String(expectedDocumentId)
  ) {
    return {
      success: false,
      error: new Error(
        "AI response document ID does not match the requested document.",
      ),
    };
  }

  if (
    response.document_type !==
    expectedDocumentType
  ) {
    return {
      success: false,
      error: new Error(
        "AI response document type does not match the requested document type.",
      ),
    };
  }

  if (
    response.request_id !==
    expectedRequestId
  ) {
    return {
      success: false,
      error: new Error(
        "AI response request ID does not match the current extraction attempt.",
      ),
    };
  }

  const fieldSchema =
    AI_EXTRACTION_FIELD_SCHEMAS[
      expectedDocumentType
    ];

  if (!fieldSchema) {
    return {
      success: false,
      error: new Error(
        "No AI response schema is configured for this document type.",
      ),
    };
  }

  const normalizedFields =
    normalizeAIExtractionFields(
      expectedDocumentType,
      response.fields,
    );

  const fieldsResult =
    fieldSchema.safeParse(
      normalizedFields,
    );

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

// API validation schemas
const DOCUMENT_TYPES = [
  "cto",
  "gst_certificate",
  "lab_report",
  "certificate_of_analysis",
];

const REGISTRATION_ROLES = [
  "industry",
  "recycler",
  "buyer",
];

const OPERATIONAL_DOCUMENT_TYPES = [
  "lab_report",
  "certificate_of_analysis",
];

// Document upload
export const documentUploadSignatureSchema = z
  .object({
    role: z.enum(REGISTRATION_ROLES),
    purpose: z.enum([
      "registration",
      "resubmission",
    ]),
  })
  .strict();

// Document ID
export const documentIdParamsSchema = z
  .object({
    documentId: z
      .string()
      .trim()
      .regex(
        DOCUMENT_ID_REGEX,
        "Invalid document ID",
      ),
  })
  .strict();

// Document extraction
export const documentExtractionSchema = z
  .object({
    documentType: z.enum(DOCUMENT_TYPES),
  })
  .strict();

// Operational document upload
export const operationalDocumentUploadSignatureSchema =
  z
    .object({
      documentType: z.enum(
        OPERATIONAL_DOCUMENT_TYPES,
      ),
    })
    .strict();

// Industry lab report
export const operationalIndustryLabReportPrepareSchema =
  z
    .object({
      uploadToken: z
        .string()
        .trim()
        .regex(
          /^[a-f0-9]{64}$/,
          "Invalid upload token",
        ),

      publicId: z
        .string()
        .trim()
        .min(1, "Public ID is required")
        .max(1000),
    })
    .strict();

// Recycler certificate of analysis
export const operationalRecyclerCertificateOfAnalysisPrepareSchema =
  z
    .object({
      uploadToken: z
        .string()
        .trim()
        .regex(
          /^[a-f0-9]{64}$/,
          "Invalid upload token",
        ),

      publicId: z
        .string()
        .trim()
        .min(1, "Public ID is required")
        .max(1000),
    })
    .strict();

// Industry measurement confirmation
export const operationalIndustryMeasurementConfirmSchema =
  z
    .object({
      documentId: z
        .string()
        .trim()
        .regex(
          DOCUMENT_ID_REGEX,
          "Invalid document ID",
        ),

      measurement: z
        .object({
          sampleDate: z
            .string()
            .regex(
              ISO_DATE_REGEX,
              "Sample date must use YYYY-MM-DD format",
            ),

          sector: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional(),

          ammoniacalN: z
            .number()
            .finite()
            .min(0)
            .max(10000),

          tkn: z
            .number()
            .finite()
            .min(0)
            .max(10000),

          ph: z
            .number()
            .finite()
            .min(0)
            .max(14),

          effluentVolumeKld: z
            .number()
            .finite()
            .min(0)
            .max(10000000),

          labName: z
            .string()
            .trim()
            .min(1)
            .max(300),

          nablAccredited: z.boolean(),
        })
        .strict(),
    })
    .strict();
    