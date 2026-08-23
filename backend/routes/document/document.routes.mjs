// routes/document/document.routes.mjs

import express from "express";
import rateLimit from "express-rate-limit";
import { validate } from "../../middlewares/validate.mjs";
import { requireRegistrationAuth } from "../../middlewares/registrationAuth.mjs";
import { requireAuth } from "../../middlewares/auth.mjs";
import { csrfProtect } from "../../middlewares/csrf.mjs";
import {
  documentUploadSignatureSchema,
  documentExtractionSchema,
  documentIdParamsSchema,
} from "../../validators/document/document.validator.mjs";
import {
  getUploadSignature,
  getDocumentAccessUrl,
  extractDocument,
} from "../../controllers/document/document.controller.mjs";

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

export default router;
