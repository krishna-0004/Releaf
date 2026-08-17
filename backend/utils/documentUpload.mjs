// utils/documentUpload.mjs

import crypto from "node:crypto";

export const DOCUMENT_UPLOAD_CONFIG = Object.freeze({
  maxSizeBytes: 10 * 1024 * 1024,
  allowedMimeTypes: Object.freeze(["application/pdf"]),
  allowedFormats: Object.freeze(["pdf"]),
  allowedResourceType: "raw",

  // Sensitive registration documents must never be public.
  allowedDeliveryType: "authenticated",

  /*
   * Cloudinary signed upload signatures are valid for
   * 1 hour from their timestamp.
   *
   * We therefore use the same 1-hour lifetime for our
   * server-side registration upload session.
   */
  signatureValiditySeconds: 60 * 60,
  signatureValidityMs: 60 * 60 * 1000,
  folderPrefix: "releaf/registration",
});

export function generateUploadToken() {
  return crypto.randomBytes(32).toString("hex");
}

export function hashUploadToken(token) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new Error("Invalid upload token");
  }

  return crypto
    .createHash("sha256")
    .update(token, "utf8")
    .digest("hex");
}

export function generateUploadFolder(uploadToken) {
  if (
    typeof uploadToken !== "string" ||
    !/^[a-f0-9]{64}$/.test(uploadToken)
  ) {
    throw new Error("Invalid upload token");
  }

  return `${DOCUMENT_UPLOAD_CONFIG.folderPrefix}/${uploadToken}`;
}

export function getRequiredDocumentType(role) {
  switch (role) {
    case "industry":
    case "recycler":
      return "cto";

    case "buyer":
      return "gst_certificate";

    default:
      throw Object.assign(
        new Error("Unsupported registration role"),
        { status: 400 },
      );
  }
}