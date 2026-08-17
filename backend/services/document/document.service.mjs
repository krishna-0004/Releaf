// services/document/document.service.mjs

import { cloudinary } from "../../configs/cloudinary.mjs";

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

export async function createDocumentUploadSignature({ authUser, role }) {
  if (!authUser) {
    throw Object.assign(
      new Error("Registration authentication is required"),
      { status: 401 },
    );
  }

  if (
    authUser.provider !== "google" ||
    typeof authUser.providerId !== "string" ||
    !authUser.providerId.trim()
  ) {
    throw Object.assign(
      new Error("Invalid Google authentication identity"),
      { status: 401 },
    );
  }

  if (authUser.emailVerified !== true) {
    throw Object.assign(
      new Error("Verified Google email is required"),
      { status: 403 },
    );
  }

  const email = authUser.email?.trim().toLowerCase();

  if (!email) {
    throw Object.assign(
      new Error("Authenticated email is required"),
      { status: 401 },
    );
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

/*
 * Generate a short-lived Cloudinary URL.
 *
 * IMPORTANT:
 * This function does not store the generated URL.
 *
 * Every call produces a fresh signed URL with a
 * five-minute expiration.
 */
export async function createDocumentAccessUrl({ documentId, auth }) {
  if (!auth?.userId) {
    throw Object.assign(
      new Error("Authentication required"),
      { status: 401 },
    );
  }

  if (!documentId) {
    throw Object.assign(
      new Error("Document ID is required"),
      { status: 400 },
    );
  }

  const document = await Document.findById(documentId)
    .select(
      "_id ownerId type storage.provider storage.publicId storage.resourceType storage.deliveryType storage.mimeType",
    )
    .lean();

  if (!document) {
    throw Object.assign(
      new Error("Document not found"),
      { status: 404 },
    );
  }

  const isOwner = document.ownerId.toString() === auth.userId;

  const isAdmin = auth.role === "admin";

  if (!isOwner && !isAdmin) {
    throw Object.assign(
      new Error("You are not authorized to access this document"),
      { status: 403 },
    );
  }

  if (document.storage.provider !== "cloudinary") {
    throw Object.assign(
      new Error("Unsupported document storage provider"),
      { status: 500 },
    );
  }

  if (document.storage.resourceType !== "raw") {
    throw Object.assign(
      new Error("Invalid document resource type"),
      { status: 500 },
    );
  }

  if (document.storage.deliveryType !== "authenticated") {
    throw Object.assign(
      new Error(
        "Document is not stored as an authenticated asset",
      ),
      { status: 500 },
    );
  }

  if (
    typeof document.storage.publicId !== "string" ||
    !document.storage.publicId
  ) {
    throw Object.assign(
      new Error("Document storage identity is invalid"),
      { status: 500 },
    );
  }

  /*
   * Verify that the asset still exists and has
   * the expected security properties.
   */
  let resource;

  try {
    resource = await cloudinary.api.resource(
      document.storage.publicId,
      {
        resource_type: "raw",

        type: "authenticated",
      },
    );
  } catch {
    throw Object.assign(
      new Error("Document asset is unavailable"),
      { status: 404 },
    );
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

  /*
   * Cloudinary explicitly supports
   * private_download_url() for time-limited,
   * signed access to private/authenticated assets.
   */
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