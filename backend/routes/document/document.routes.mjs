// routes/document/document.routes.mjs

import express from "express";
import rateLimit from "express-rate-limit";

import { requireAuth, requireRole } from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import { requireRegistrationAuth } from "../../middlewares/registrationAuth.mjs";
import { validate } from "../../middlewares/validate.mjs";
import {
  getDocumentAccessUrl,
  extractDocument,
  getUploadSignature,
} from "../../controllers/document/document.controller.mjs";
import {
  createOperationalUploadSignatureHandler,
  prepareIndustryLabReportHandler,
  confirmIndustryMeasurementHandler,
  prepareRecyclerCertificateOfAnalysisHandler,
} from "../../controllers/document/operationalDocument.controller.mjs";
import {
  documentUploadSignatureSchema,
  documentExtractionSchema,
  documentIdParamsSchema,
  operationalDocumentUploadSignatureSchema,
  operationalIndustryLabReportPrepareSchema,
  operationalIndustryMeasurementConfirmSchema,
  operationalRecyclerCertificateOfAnalysisPrepareSchema,
} from "../../validators/document/document.validator.mjs";

const router = express.Router();

const uploadSignatureLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many document upload attempts. Please try again later.",
  },
});

const documentAccessLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many document access requests. Please try again later.",
  },
});

const documentExtractionLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many document extraction requests. Please try again later.",
  },
});

router.post(
  "/upload-signature",
  uploadSignatureLimiter,
  requireRegistrationAuth,
  csrfProtect,
  validate({
    body: documentUploadSignatureSchema,
  }),
  getUploadSignature,
);

router.get(
  "/access-url/:documentId",
  documentAccessLimiter,
  requireAuth,
  validate({
    params: documentIdParamsSchema,
  }),
  getDocumentAccessUrl,
);

router.post(
  "/:documentId/extract",
  documentExtractionLimiter,
  requireAuth,
  csrfProtect,
  validate({
    params: documentIdParamsSchema,
    body: documentExtractionSchema,
  }),
  extractDocument,
);

router.post(
  "/operational/upload-signature",
  uploadSignatureLimiter,
  requireAuth,
  csrfProtect,
  validate({
    body: operationalDocumentUploadSignatureSchema,
  }),
  createOperationalUploadSignatureHandler,
);

router.post(
  "/operational/industry/prepare",
  documentExtractionLimiter,
  requireAuth,
  requireRole("industry"),
  csrfProtect,
  validate({
    body: operationalIndustryLabReportPrepareSchema,
  }),
  prepareIndustryLabReportHandler,
);

router.post(
  "/operational/industry/confirm",
  documentExtractionLimiter,
  requireAuth,
  requireRole("industry"),
  csrfProtect,
  validate({
    body: operationalIndustryMeasurementConfirmSchema,
  }),
  confirmIndustryMeasurementHandler,
);

router.post(
  "/operational/recycler/prepare",
  documentExtractionLimiter,
  requireAuth,
  requireRole("recycler"),
  csrfProtect,
  validate({
    body: operationalRecyclerCertificateOfAnalysisPrepareSchema,
  }),
  prepareRecyclerCertificateOfAnalysisHandler,
);

export default router;
