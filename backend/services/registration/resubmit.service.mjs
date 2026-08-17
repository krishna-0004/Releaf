// services/registration/resubmit.service.mjs

import mongoose from "mongoose";

import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";
import RegistrationUploadSession from "../../models/registrationUploadSession.model.mjs";

import { cloudinary } from "../../configs/cloudinary.mjs";

import {
  DOCUMENT_UPLOAD_CONFIG,
  generateUploadFolder,
  hashUploadToken,
  getRequiredDocumentType,
} from "../../utils/documentUpload.mjs";

import { cleanupCloudinaryAsset } from "../../utils/cloudinaryCleanup.mjs";

import { createNotification } from "../notification/notification.service.mjs";

import { createAuditLog } from "../audit/audit.service.mjs";

function createError(message, status, code) {
  return Object.assign(new Error(message), {
    status,
    ...(code ? { code } : {}),
  });
}

async function verifyResubmissionUpload({
  uploadToken,
  publicId,
  expectedDocumentType,
  authUser,
  role,
  session,
}) {
  const tokenHash = hashUploadToken(uploadToken);

  const email = authUser.email?.trim().toLowerCase();

  if (!email) {
    throw createError("Authenticated email is required", 401);
  }

  if (
    authUser.provider !== "google" ||
    typeof authUser.providerId !== "string" ||
    !authUser.providerId.trim()
  ) {
    throw createError("Invalid Google authentication identity", 401);
  }

  if (authUser.emailVerified !== true) {
    throw createError("Verified Google email is required", 403);
  }

  const now = new Date();

  const consumedSession = await RegistrationUploadSession.findOneAndUpdate(
    {
      tokenHash,

      provider: "google",

      providerId: authUser.providerId,

      email,

      role,

      purpose: "resubmission",

      consumedAt: null,

      expiresAt: {
        $gt: now,
      },
    },

    {
      $set: {
        consumedAt: now,
      },
    },

    {
      session,

      new: true,
    },
  );

  if (!consumedSession) {
    throw createError(
      "Invalid, expired, or already used document upload session",
      400,
    );
  }

  const expectedFolder = generateUploadFolder(uploadToken);

  const expectedPrefix = `${expectedFolder}/`;

  if (typeof publicId !== "string" || !publicId.startsWith(expectedPrefix)) {
    throw createError(
      "Uploaded document does not belong to this registration",
      400,
    );
  }

  let resource;

  try {
    resource = await cloudinary.api.resource(publicId, {
      resource_type: DOCUMENT_UPLOAD_CONFIG.allowedResourceType,

      type: DOCUMENT_UPLOAD_CONFIG.allowedDeliveryType,
    });
  } catch {
    throw createError("Uploaded document could not be verified", 400);
  }

  if (!resource || resource.public_id !== publicId) {
    throw createError("Cloudinary asset identity mismatch", 400);
  }

  if (!resource.public_id.startsWith(expectedPrefix)) {
    throw createError("Invalid document upload location", 400);
  }

  if (resource.resource_type !== DOCUMENT_UPLOAD_CONFIG.allowedResourceType) {
    throw createError("Invalid document resource type", 400);
  }

  if (resource.type !== DOCUMENT_UPLOAD_CONFIG.allowedDeliveryType) {
    throw createError("Invalid document delivery type", 400);
  }

  if (resource.format?.toLowerCase() !== "pdf") {
    throw createError("Only PDF documents are allowed", 400);
  }

  if (
    !Number.isInteger(resource.bytes) ||
    resource.bytes <= 0 ||
    resource.bytes > DOCUMENT_UPLOAD_CONFIG.maxSizeBytes
  ) {
    throw createError("Invalid document size", 400);
  }

  return {
    publicId: resource.public_id,

    resourceType: resource.resource_type,

    deliveryType: resource.type,

    mimeType: "application/pdf",

    sizeBytes: resource.bytes,

    originalFilename: resource.original_filename || "resubmission-document.pdf",

    documentType: expectedDocumentType,
  };
}

export async function resubmitRegistration({
  registrationData,
  authUser,
  requestMetadata,
}) {
  if (!authUser) {
    throw createError("Authenticated user is required", 401);
  }

  if (
    authUser.provider !== "google" ||
    typeof authUser.providerId !== "string" ||
    !authUser.providerId.trim()
  ) {
    throw createError("Invalid Google authentication identity", 401);
  }

  if (authUser.emailVerified !== true) {
    throw createError("Verified Google email is required", 403);
  }

  const email = authUser.email?.trim().toLowerCase();

  if (!email) {
    throw createError("Authenticated email is required", 401);
  }

  const documentType = getRequiredDocumentType(registrationData.role);

  let uploadedDocument;
  let committed = false;

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findOne({
      "auth.provider": "google",

      "auth.providerId": authUser.providerId,

      "contact.email": email,
    })
      .session(session)
      .select(
        [
          "_id",
          "role",
          "status",
          "contact.email",
          "approval",
          "company",
          "address",
          "industryProfile",
          "recyclerProfile",
          "buyerProfile",
        ].join(" "),
      );

    if (!user) {
      throw createError("Registration account not found", 404);
    }

    if (user.role !== registrationData.role) {
      throw createError(
        "Registration role does not match the existing account",
        409,
      );
    }

    if (user.status !== "rejected") {
      throw createError("Only rejected registrations can be re-submitted", 409);
    }

    const previousStatus = user.status;

    uploadedDocument = await verifyResubmissionUpload({
      uploadToken: registrationData.document.uploadToken,

      publicId: registrationData.document.publicId,

      expectedDocumentType: documentType,

      authUser,

      role: registrationData.role,

      session,
    });

    user.company = registrationData.company;

    user.contact = {
      ...registrationData.contact,
      email,
    };

    user.address = registrationData.address;

    if (registrationData.role === "industry") {
      user.industryProfile = registrationData.industryProfile;
    } else if (registrationData.role === "recycler") {
      user.recyclerProfile = registrationData.recyclerProfile;
    } else {
      user.buyerProfile = registrationData.buyerProfile;
    }

    user.status = "pending";

    user.profileCompleted = true;

    user.profileCompletedAt = new Date();

    user.approval = user.approval || {};

    user.approval.reviewedBy = undefined;

    user.approval.reviewedAt = undefined;

    user.approval.rejectionReason = undefined;

    user.approval.resubmissionCount =
      (user.approval.resubmissionCount || 0) + 1;

    const document = new Document({
      ownerId: user._id,

      entityId: user._id,

      entityType: "User",

      type: uploadedDocument.documentType,

      storage: {
        provider: "cloudinary",

        publicId: uploadedDocument.publicId,

        resourceType: uploadedDocument.resourceType,

        deliveryType: uploadedDocument.deliveryType,

        mimeType: uploadedDocument.mimeType,

        sizeBytes: uploadedDocument.sizeBytes,

        originalFilename: uploadedDocument.originalFilename,
      },

      extraction: {
        status: "not_started",
      },

      verification: {
        status: "pending",
      },
    });

    await document.save({
      session,
    });

    if (registrationData.role === "industry") {
      user.industryProfile = user.industryProfile || {};

      user.industryProfile.cto = user.industryProfile.cto || {};

      user.industryProfile.cto.documentId = document._id;
    } else if (registrationData.role === "recycler") {
      user.recyclerProfile = user.recyclerProfile || {};

      user.recyclerProfile.cto = user.recyclerProfile.cto || {};

      user.recyclerProfile.cto.documentId = document._id;
    } else {
      user.buyerProfile = user.buyerProfile || {};

      user.buyerProfile.gst = user.buyerProfile.gst || {};

      user.buyerProfile.gst.documentId = document._id;
    }

    await user.save({
      session,

      validateModifiedOnly: true,
    });

    const now = new Date();

    /* ---------------------------------------------------------------------- */
    /* Audit                                                                   */
    /* ---------------------------------------------------------------------- */

    await createAuditLog({
      actor: {
        userId: user._id,
        role: user.role,
      },

      action: "user_resubmitted",

      target: {
        type: "User",
        id: user._id,
      },

      description: "User re-submitted a previously rejected registration.",

      changes: {
        fields: [
          "status",
          "profileCompleted",
          "profileCompletedAt",
          "approval.resubmissionCount",
          "approval.rejectionReason",
        ],

        before: {
          status: previousStatus,

          resubmissionCount: user.approval.resubmissionCount - 1,
        },

        after: {
          status: "pending",

          resubmissionCount: user.approval.resubmissionCount,
        },
      },

      metadata: {
        documentId: document._id.toString(),

        documentType: document.type,
      },

      request: requestMetadata,

      occurredAt: now,

      session,
    });

    /* ---------------------------------------------------------------------- */
    /* Notification                                                            */
    /* ---------------------------------------------------------------------- */

    await createNotification({
      userId: user._id,

      type: "account",

      event: "account_resubmitted",

      title: "Registration resubmitted",

      message:
        "Your updated registration has been submitted successfully and is waiting for Admin review.",

      source: {
        type: "User",

        id: user._id,
      },

      priority: "normal",

      actionUrl: "/registration/status",

      metadata: {
        resubmissionCount: user.approval.resubmissionCount,
      },

      occurredAt: now,

      idempotencyKey: `USER:${user._id}:ACCOUNT_RESUBMITTED:${user.approval.resubmissionCount}`,

      session,
    });

    await session.commitTransaction();

    committed = true;

    return {
      user: {
        id: user._id,

        role: user.role,

        status: user.status,

        profileCompleted: user.profileCompleted,

        resubmissionCount: user.approval.resubmissionCount,
      },

      document: {
        id: document._id,

        type: document.type,

        verificationStatus: document.verification?.status || "pending",
      },
    };
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    if (err?.code === 11000) {
      throw createError(
        "Registration update conflicts with an existing account or document",
        409,
      );
    }

    throw err;
  } finally {
    await session.endSession();

    if (!committed && uploadedDocument) {
      await cleanupCloudinaryAsset({
        publicId: uploadedDocument.publicId,

        resourceType: uploadedDocument.resourceType,

        deliveryType: uploadedDocument.deliveryType,
      });
    }
  }
}
