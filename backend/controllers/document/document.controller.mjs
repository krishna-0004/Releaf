// controllers/document/document.controller.mjs

import {
  createDocumentUploadSignature,
  createDocumentAccessUrl,
} from "../../services/document/document.service.mjs";

export async function getUploadSignature(req, res, next) {
  try {
    const result = await createDocumentUploadSignature({
      authUser: req.registrationAuth,

      role: req.validated.body.role,

      purpose: req.validated.body.purpose,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getDocumentAccessUrl(req, res, next) {
  try {
    const result = await createDocumentAccessUrl({
      documentId: req.validated.params.documentId,

      auth: req.auth,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
