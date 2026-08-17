// services/document/document.service.mjs

import { cloudinary } from "../../configs/cloudinary.mjs";

import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";
import RegistrationUploadSession from "../../models/registrationUploadSession.model.mjs";

import {
  DOCUMENT_UPLOAD_CONFIG,
  generateUploadToken,
  generateUploadFolder,
  hashUploadToken,
  getRequiredDocumentType,
} from "../../utils/documentUpload.mjs";

const DOCUMENT_ACCESS_TTL_SECONDS = 5 * 60;

function unauthorized(message = "Authentication required") {
  return Object.assign(new Error(message), {
    status: 401,
  });
}

function forbidden(message) {
  return Object.assign(new Error(message), {
    status: 403,
  });
}

function badRequest(message) {
  return Object.assign(new Error(message), {
    status: 400,
  });
}

function conflict(message) {
  return Object.assign(new Error(message), {
    status: 409,
  });
}

export async function createDocumentUploadSignature({
  authUser,
  role,
  purpose,
}) {
  if (!authUser) {
    throw unauthorized("Registration authentication is required");
  }

  if (
    authUser.provider !== "google" ||
    typeof authUser.providerId !== "string" ||
    !authUser.providerId.trim()
  ) {
    throw unauthorized("Invalid Google authentication identity");
  }

  if (authUser.emailVerified !== true) {
    throw forbidden("Verified Google email is required");
  }

  if (purpose !== "registration" && purpose !== "resubmission") {
    throw badRequest("Invalid document upload purpose");
  }

  if (role !== "industry" && role !== "recycler" && role !== "buyer") {
    throw badRequest("Invalid registration role");
  }

  const email = authUser.email?.trim().toLowerCase();

  if (!email) {
    throw unauthorized("Authenticated email is required");
  }

  const existingUser = await User.findOne({
    "auth.provider": "google",
    "auth.providerId": authUser.providerId,
  })
    .select("_id role status contact.email")
    .lean();

  if (purpose === "registration") {
    if (existingUser) {
      throw conflict("An account already exists for this Google account");
    }
  }

  if (purpose === "resubmission") {
    if (!existingUser) {
      throw Object.assign(new Error("Registration account not found"), {
        status: 404,
      });
    }

    if (existingUser.contact?.email !== email) {
      throw unauthorized(
        "Google identity email does not match the registered account",
      );
    }

    if (existingUser.status !== "rejected") {
      throw forbidden("Only rejected registrations can be re-submitted");
    }

    if (existingUser.role !== role) {
      throw conflict("Registration role does not match the existing account");
    }
  }

  const documentType = getRequiredDocumentType(role);

  const uploadToken = generateUploadToken();

  const tokenHash = hashUploadToken(uploadToken);

  const folder = generateUploadFolder(uploadToken);

  const timestamp = Math.floor(Date.now() / 1000);

  const expiresAt = new Date(
    Date.now() + DOCUMENT_UPLOAD_CONFIG.signatureValidityMs,
  );

  await RegistrationUploadSession.create({
    tokenHash,

    provider: "google",

    providerId: authUser.providerId,

    email,

    role,

    purpose,

    expiresAt,
  });

  const signatureParams = {
    folder,

    resource_type: DOCUMENT_UPLOAD_CONFIG.allowedResourceType,

    type: DOCUMENT_UPLOAD_CONFIG.allowedDeliveryType,

    allowed_formats: DOCUMENT_UPLOAD_CONFIG.allowedFormats.join(","),

    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(
    signatureParams,
    process.env.CLOUDINARY_API_SECRET,
  );

  return {
    provider: "cloudinary",

    cloudName: process.env.CLOUDINARY_CLOUD_NAME,

    apiKey: process.env.CLOUDINARY_API_KEY,

    signature,

    timestamp,

    folder,

    resourceType: DOCUMENT_UPLOAD_CONFIG.allowedResourceType,

    deliveryType: DOCUMENT_UPLOAD_CONFIG.allowedDeliveryType,

    allowedFormats: DOCUMENT_UPLOAD_CONFIG.allowedFormats,

    allowedMimeTypes: DOCUMENT_UPLOAD_CONFIG.allowedMimeTypes,

    maxSizeBytes: DOCUMENT_UPLOAD_CONFIG.maxSizeBytes,

    uploadToken,

    documentType,

    expiresAt: expiresAt.toISOString(),

    expiresIn: DOCUMENT_UPLOAD_CONFIG.signatureValiditySeconds,
  };
}

export async function createDocumentAccessUrl({ documentId, auth }) {
  if (!auth?.userId) {
    throw unauthorized();
  }

  if (!documentId) {
    throw badRequest("Document ID is required");
  }

  const document = await Document.findById(documentId)
    .select(
      [
        "_id",
        "ownerId",
        "storage.provider",
        "storage.publicId",
        "storage.resourceType",
        "storage.deliveryType",
        "storage.mimeType",
      ].join(" "),
    )
    .lean();

  if (!document) {
    throw Object.assign(new Error("Document not found"), { status: 404 });
  }

  const isOwner = document.ownerId.toString() === auth.userId;

  const isAdmin = auth.role === "admin";

  if (!isOwner && !isAdmin) {
    throw forbidden("You are not authorized to access this document");
  }

  if (document.storage.provider !== "cloudinary") {
    throw Object.assign(new Error("Unsupported document storage provider"), {
      status: 500,
    });
  }

  if (document.storage.resourceType !== "raw") {
    throw Object.assign(new Error("Invalid document resource type"), {
      status: 500,
    });
  }

  if (document.storage.deliveryType !== "authenticated") {
    throw Object.assign(
      new Error("Document is not stored as an authenticated asset"),
      { status: 500 },
    );
  }

  if (
    typeof document.storage.publicId !== "string" ||
    !document.storage.publicId
  ) {
    throw Object.assign(new Error("Document storage identity is invalid"), {
      status: 500,
    });
  }

  let resource;

  try {
    resource = await cloudinary.api.resource(document.storage.publicId, {
      resource_type: "raw",
      type: "authenticated",
    });
  } catch {
    throw Object.assign(new Error("Document asset is unavailable"), {
      status: 404,
    });
  }

  if (
    !resource ||
    resource.public_id !== document.storage.publicId ||
    resource.resource_type !== "raw" ||
    resource.type !== "authenticated"
  ) {
    throw Object.assign(
      new Error("Document asset security verification failed"),
      { status: 500 },
    );
  }

  const now = Math.floor(Date.now() / 1000);

  const expiresAt = now + DOCUMENT_ACCESS_TTL_SECONDS;

  const url = cloudinary.utils.private_download_url(
    document.storage.publicId,
    "pdf",
    {
      resource_type: "raw",
      type: "authenticated",
      expires_at: expiresAt,
      attachment: false,
    },
  );

  return {
    url,

    expiresAt: new Date(expiresAt * 1000).toISOString(),

    expiresIn: DOCUMENT_ACCESS_TTL_SECONDS,
  };
}
