// controllers/document/operationalDocument.controller.mjs

import {
  createOperationalUploadSignature,
  prepareIndustryLabReport,
  confirmIndustryMeasurement,
  prepareRecyclerCertificateOfAnalysis,
} from "../../services/document/operationalDocument.service.mjs";

export async function createOperationalUploadSignatureHandler(req, res, next) {
  try {
    const result = await createOperationalUploadSignature({
      auth: req.auth,
      documentType: req.validated.body.documentType,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function prepareIndustryLabReportHandler(req, res, next) {
  try {
    const result = await prepareIndustryLabReport({
      auth: req.auth,
      uploadToken: req.validated.body.uploadToken,
      publicId: req.validated.body.publicId,
    });

    return res.status(201).json({
      success: true,
      message:
        "Lab Report uploaded and extracted successfully. Review the extracted values before confirming.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function prepareRecyclerCertificateOfAnalysisHandler(
  req,
  res,
  next,
) {
  try {
    const result = await prepareRecyclerCertificateOfAnalysis({
      auth: req.auth,
      uploadToken: req.validated.body.uploadToken,
      publicId: req.validated.body.publicId,
    });

    return res.status(201).json({
      success: true,
      message:
        "Certificate of Analysis uploaded and extracted successfully. Review the extracted values before continuing.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function confirmIndustryMeasurementHandler(req, res, next) {
  try {
    const result = await confirmIndustryMeasurement({
      auth: req.auth,
      documentId: req.validated.body.documentId,
      measurement: req.validated.body.measurement,
    });

    return res.status(201).json({
      success: true,
      message: "Industry measurement confirmed and submitted successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
