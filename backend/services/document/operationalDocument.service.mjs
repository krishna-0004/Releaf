// backend/services/document/operationalDocument.service.mjs

import mongoose from "mongoose";
import { cloudinary } from "../../configs/cloudinary.mjs";
import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";
import Measurement from "../../models/measurement.model.mjs";
import OperationalUploadSession from "../../models/operationalUploadSession.model.mjs";
import {
  generateUploadToken,
  hashUploadToken,
} from "../../utils/documentUpload.mjs";
import { extractDocumentWithAI } from "./documentAI.service.mjs";
import {
  calculateAndPersistMeasurementScore,
  markMeasurementScoreFailed,
} from "../score/score.service.mjs";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const UPLOAD_TOKEN_TTL_MS = 60 * 60 * 1000;

const ALLOWED_OPERATIONAL_DOCUMENT_TYPES = new Set([
  "lab_report",
  "certificate_of_analysis",
]);

const ALLOWED_FORMATS = ["pdf"];
const RESOURCE_TYPE = "raw";
const DELIVERY_TYPE = "authenticated";

function createError(message, status = 400, code) {
  const error = new Error(message);
  error.status = status;

  if (code) {
    error.code = code;
  }

  return error;
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

function getAuthUserId(auth) {
  return auth?.userId || auth?.sub || auth?._id || null;
}

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const missing = [];

  if (!cloudName) {
    missing.push("CLOUDINARY_CLOUD_NAME");
  }

  if (!apiKey) {
    missing.push("CLOUDINARY_API_KEY");
  }

  if (!apiSecret) {
    missing.push("CLOUDINARY_API_SECRET");
  }

  if (missing.length > 0) {
    throw createError(
      `Cloudinary configuration is incomplete: ${missing.join(", ")}`,
      500,
      "CLOUDINARY_CONFIGURATION_ERROR",
    );
  }

  return {
    cloudName,
    apiKey,
    apiSecret,
  };
}

function getRequiredRole(documentType) {
  switch (documentType) {
    case "lab_report":
      return "industry";
    case "certificate_of_analysis":
      return "recycler";
    default:
      throw createError(
        "Unsupported operational document type",
        400,
        "UNSUPPORTED_DOCUMENT_TYPE",
      );
  }
}

function getEntityType(documentType) {
  switch (documentType) {
    case "lab_report":
      return "Measurement";
    case "certificate_of_analysis":
      return "MarketplaceListing";
    default:
      throw createError(
        "Unsupported operational document type",
        400,
        "UNSUPPORTED_DOCUMENT_TYPE",
      );
  }
}

function normalizePublicId(publicId) {
  if (typeof publicId !== "string") {
    throw createError(
      "Invalid uploaded document identifier",
      400,
      "INVALID_UPLOAD_ASSET",
    );
  }

  const normalized = publicId.trim();

  if (!normalized) {
    throw createError(
      "Invalid uploaded document identifier",
      400,
      "INVALID_UPLOAD_ASSET",
    );
  }

  return normalized;
}

function createOperationalUploadFolder({ userId, documentType }) {
  return `releaf/operational/${userId.toString()}/${documentType}`;
}

async function requireOperationalUser({ auth, documentType }) {
  const userId = getAuthUserId(auth);

  if (!userId) {
    throw createError("Authentication required", 401, "UNAUTHORIZED");
  }

  const requiredRole = getRequiredRole(documentType);
  const user = await User.findById(userId);

  if (!user) {
    throw createError("User not found", 404, "USER_NOT_FOUND");
  }

  if (user.role !== requiredRole) {
    throw createError(
      "You are not authorized to upload this document type",
      403,
      "FORBIDDEN",
    );
  }

  if (user.status !== "active" || !user.profileCompleted) {
    throw createError(
      "Active completed profile is required",
      403,
      "PROFILE_NOT_READY",
    );
  }

  return user;
}

async function verifyOperationalUpload({
  auth,
  uploadToken,
  publicId,
  documentType,
}) {
  if (!ALLOWED_OPERATIONAL_DOCUMENT_TYPES.has(documentType)) {
    throw createError(
      "Unsupported operational document type",
      400,
      "UNSUPPORTED_DOCUMENT_TYPE",
    );
  }

  const user = await requireOperationalUser({
    auth,
    documentType,
  });

  const normalizedPublicId = normalizePublicId(publicId);

  if (typeof uploadToken !== "string" || !uploadToken.trim()) {
    throw createError("Upload token is required", 400, "INVALID_UPLOAD_TOKEN");
  }

  const tokenHash = hashUploadToken(uploadToken.trim());
  const uploadSession = await OperationalUploadSession.findOne({
    tokenHash,
    userId: user._id,
    role: user.role,
    documentType,
    consumedAt: null,
    expiresAt: {
      $gt: new Date(),
    },
  }).select("+tokenHash");

  if (!uploadSession) {
    throw createError(
      "Upload token is invalid, expired, or already used",
      400,
      "INVALID_UPLOAD_TOKEN",
    );
  }

  const requiredFolder = createOperationalUploadFolder({
    userId: user._id,
    documentType,
  });

  const requiredPrefix = `${requiredFolder}/`;

  if (!normalizedPublicId.startsWith(requiredPrefix)) {
    throw createError(
      "Uploaded document does not belong to the authorized upload folder",
      400,
      "INVALID_UPLOAD_ASSET",
    );
  }

  let verifiedAsset;

  try {
    verifiedAsset = await cloudinary.api.resource(normalizedPublicId, {
      resource_type: RESOURCE_TYPE,
      type: DELIVERY_TYPE,
    });
  } catch {
    throw createError(
      "Uploaded document was not found",
      404,
      "UPLOAD_NOT_FOUND",
    );
  }

  if (verifiedAsset.resource_type !== RESOURCE_TYPE) {
    throw createError(
      "Invalid uploaded resource type",
      400,
      "INVALID_UPLOAD_RESOURCE_TYPE",
    );
  }

  if (verifiedAsset.type !== DELIVERY_TYPE) {
    throw createError(
      "Invalid document delivery type",
      400,
      "INVALID_UPLOAD_DELIVERY_TYPE",
    );
  }

  const assetFormat =
    typeof verifiedAsset.format === "string"
      ? verifiedAsset.format.trim().toLowerCase()
      : "";

  const assetMimeType =
    typeof verifiedAsset.mime_type === "string"
      ? verifiedAsset.mime_type.trim().toLowerCase()
      : "";

  const originalFilename =
    typeof verifiedAsset.original_filename === "string"
      ? verifiedAsset.original_filename.trim().toLowerCase()
      : "";

  const verifiedPublicId =
    typeof verifiedAsset.public_id === "string"
      ? verifiedAsset.public_id.trim().toLowerCase()
      : "";

  const isPdf =
    assetFormat === "pdf" ||
    assetMimeType === "application/pdf" ||
    originalFilename.endsWith(".pdf") ||
    verifiedPublicId.endsWith(".pdf");

  if (!isPdf) {
    throw createError(
      "Only PDF documents are allowed",
      400,
      "INVALID_DOCUMENT_TYPE",
    );
  }

  if (
    !Number.isFinite(verifiedAsset.bytes) ||
    verifiedAsset.bytes <= 0 ||
    verifiedAsset.bytes > MAX_FILE_SIZE_BYTES
  ) {
    throw createError(
      "Uploaded document size is invalid",
      400,
      "INVALID_DOCUMENT_SIZE",
    );
  }

  return {
    user,
    uploadSession,
    verifiedAsset,
  };
}

async function createOperationalDocument({
  auth,
  uploadToken,
  publicId,
  documentType,
}) {
  const { user, uploadSession, verifiedAsset } = await verifyOperationalUpload({
    auth,
    uploadToken,
    publicId,
    documentType,
  });

  const entityType = getEntityType(documentType);
  const session = await mongoose.startSession();

  let document;

  try {
    await session.withTransaction(
      async () => {
        const consumed = await OperationalUploadSession.updateOne(
          {
            _id: uploadSession._id,
            tokenHash: uploadSession.tokenHash,
            userId: user._id,
            role: user.role,
            documentType,
            consumedAt: null,
            expiresAt: {
              $gt: new Date(),
            },
          },
          {
            $set: {
              consumedAt: new Date(),
            },
          },
          {
            session,
          },
        );

        if (consumed.modifiedCount !== 1) {
          throw createError(
            "Upload token was already used or expired",
            409,
            "UPLOAD_TOKEN_ALREADY_USED",
          );
        }

        const existingDocument = await Document.exists({
          "storage.provider": "cloudinary",
          "storage.publicId": verifiedAsset.public_id,
          "storage.resourceType": RESOURCE_TYPE,
        }).session(session);

        if (existingDocument) {
          throw createError(
            "This uploaded document has already been registered",
            409,
            "DOCUMENT_ALREADY_REGISTERED",
          );
        }

        const created = await Document.create(
          [
            {
              ownerId: user._id,
              entityType,
              entityId: null,
              type: documentType,
              storage: {
                provider: "cloudinary",
                publicId: verifiedAsset.public_id,
                resourceType: RESOURCE_TYPE,
                deliveryType: DELIVERY_TYPE,
                mimeType: "application/pdf",
                sizeBytes: verifiedAsset.bytes,
                originalFilename: verifiedAsset.original_filename || undefined,
              },
              extraction: {
                status: "not_started",
              },
            },
          ],
          {
            session,
          },
        );

        document = created[0];
      },
      {
        readConcern: {
          level: "snapshot",
        },
        writeConcern: {
          w: "majority",
        },
      },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw createError(
        "This uploaded document has already been registered",
        409,
        "DOCUMENT_ALREADY_REGISTERED",
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }

  return {
    user,
    document,
  };
}

export async function createOperationalUploadSignature({ auth, documentType }) {
  if (!ALLOWED_OPERATIONAL_DOCUMENT_TYPES.has(documentType)) {
    throw createError(
      "Unsupported operational document type",
      400,
      "UNSUPPORTED_DOCUMENT_TYPE",
    );
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();

  const user = await requireOperationalUser({
    auth,
    documentType,
  });

  const uploadToken = generateUploadToken();
  const tokenHash = hashUploadToken(uploadToken);
  const expiresAt = new Date(Date.now() + UPLOAD_TOKEN_TTL_MS);

  const folder = createOperationalUploadFolder({
    userId: user._id,
    documentType,
  });

  const timestamp = Math.floor(Date.now() / 1000);

  const signatureParams = {
    folder,
    type: DELIVERY_TYPE,
    allowed_formats: ALLOWED_FORMATS.join(","),
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(
    signatureParams,
    apiSecret,
  );

  await OperationalUploadSession.create({
    tokenHash,
    userId: user._id,
    role: user.role,
    documentType,
    expiresAt,
  });

  return {
    provider: "cloudinary",
    cloudName,
    apiKey,
    signature,
    timestamp,
    folder,
    resourceType: RESOURCE_TYPE,
    deliveryType: DELIVERY_TYPE,
    allowedFormats: ALLOWED_FORMATS,
    allowedMimeTypes: ["application/pdf"],
    maxSizeBytes: MAX_FILE_SIZE_BYTES,
    uploadToken,
    documentType,
    expiresAt: expiresAt.toISOString(),
    expiresIn: Math.floor(UPLOAD_TOKEN_TTL_MS / 1000),
  };
}

export async function prepareIndustryLabReport({
  auth,
  uploadToken,
  publicId,
}) {
  const { document } = await createOperationalDocument({
    auth,
    uploadToken,
    publicId,
    documentType: "lab_report",
  });

  const extraction = await extractDocumentWithAI({
    documentId: document._id,
    documentType: "lab_report",
    auth,
    requestId: undefined,
  });

  return {
    documentId: document._id.toString(),
    extraction,
  };
}

export async function prepareRecyclerCertificateOfAnalysis({
  auth,
  uploadToken,
  publicId,
}) {
  const { document } = await createOperationalDocument({
    auth,
    uploadToken,
    publicId,
    documentType: "certificate_of_analysis",
  });

  const extraction = await extractDocumentWithAI({
    documentId: document._id,
    documentType: "certificate_of_analysis",
    auth,
    requestId: undefined,
  });

  return {
    documentId: document._id.toString(),
    extraction,
  };
}

export async function confirmIndustryMeasurement({
  auth,
  documentId,
  measurement: measurementInput,
}) {
  const user = await requireOperationalUser({
    auth,
    documentType: "lab_report",
  });

  const dbSession = await mongoose.startSession();
  let measurement;

  try {
    await dbSession.withTransaction(
      async () => {
        const freshDocument = await Document.findOne({
          _id: documentId,
          ownerId: user._id,
          entityType: "Measurement",
          entityId: null,
          type: "lab_report",
          "extraction.status": "completed",
        }).session(dbSession);

        if (!freshDocument) {
          throw createError(
            "Completed unused Lab Report was not found",
            404,
            "LAB_REPORT_NOT_AVAILABLE",
          );
        }

        const sampleDate = new Date(
          `${measurementInput.sampleDate}T00:00:00.000Z`,
        );

        if (Number.isNaN(sampleDate.getTime())) {
          throw createError("Invalid sample date", 400, "INVALID_SAMPLE_DATE");
        }

        const existingMeasurement = await Measurement.exists({
          industryUserId: user._id,
          sampleDate,
        }).session(dbSession);

        if (existingMeasurement) {
          throw createError(
            "A measurement already exists for this sample date",
            409,
            "DUPLICATE_MEASUREMENT",
          );
        }

        const sector =
          (typeof measurementInput.sector === "string" &&
            measurementInput.sector.trim()) ||
          user.industryProfile?.sector;

        if (!sector) {
          throw createError(
            "Industry sector is required for measurement confirmation",
            400,
            "SECTOR_REQUIRED",
          );
        }

        const created = await Measurement.create(
          [
            {
              industryUserId: user._id,
              sourceDocumentId: freshDocument._id,
              sampleDate,
              sector,
              readings: {
                ammoniacalN: measurementInput.ammoniacalN,
                tkn: measurementInput.tkn,
                ph: measurementInput.ph,
                effluentVolumeKld: measurementInput.effluentVolumeKld,
              },
              laboratory: {
                name: measurementInput.labName,
                nablAccredited: measurementInput.nablAccredited,
              },
              scoreStatus: "pending",
            },
          ],
          {
            session: dbSession,
          },
        );

        measurement = created[0];

        const linkedDocument = await Document.findOneAndUpdate(
          {
            _id: freshDocument._id,
            ownerId: user._id,
            entityType: "Measurement",
            entityId: null,
            type: "lab_report",
            "extraction.status": "completed",
          },
          {
            $set: {
              entityId: measurement._id,
              "extraction.confirmedBy": user._id,
              "extraction.confirmedAt": new Date(),
            },
          },
          {
            new: true,
            session: dbSession,
          },
        );

        if (!linkedDocument) {
          throw createError(
            "Lab Report was already used",
            409,
            "DOCUMENT_ALREADY_USED",
          );
        }
      },
      {
        readConcern: {
          level: "snapshot",
        },
        writeConcern: {
          w: "majority",
        },
      },
    );
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw createError(
        "A measurement already exists for this sample date or Lab Report",
        409,
        "DUPLICATE_MEASUREMENT",
      );
    }

    throw error;
  } finally {
    await dbSession.endSession();
  }

  try {
    await calculateAndPersistMeasurementScore({ measurement });
  } catch (scoreError) {
    try {
      await markMeasurementScoreFailed({
        measurement,
        error: scoreError,
      });
    } catch {
      // Preserve measurement persistence even if scoring fails.
    }
  }

  return {
    measurement: {
      id: measurement._id.toString(),
      sourceDocumentId: measurement.sourceDocumentId.toString(),
      sampleDate: measurement.sampleDate,
      sector: measurement.sector,
      readings: measurement.readings,
      laboratory: measurement.laboratory,
      scoreStatus: measurement.scoreStatus,
      score: measurement.score,
    },
  };
}
