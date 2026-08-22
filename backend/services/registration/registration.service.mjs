// services/registration/registration.service.mjs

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

async function verifyRegistrationUpload({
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
    throw Object.assign(new Error("Authenticated email is required"), {
      status: 401,
    });
  }

  const now = new Date();

  /*
   * Registration uploads can only consume
   * sessions explicitly created for the
   * registration purpose.
   *
   * Identity + role + purpose + expiry +
   * unused state are all checked atomically.
   */
  const consumedSession = await RegistrationUploadSession.findOneAndUpdate(
    {
      tokenHash,

      provider: "google",

      providerId: authUser.providerId,

      email,

      role,

      purpose: "registration",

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
    throw Object.assign(
      new Error("Invalid, expired, or already used document upload session"),
      { status: 400 },
    );
  }

  const expectedFolder = generateUploadFolder(uploadToken);

  const expectedPrefix = `${expectedFolder}/`;

  if (typeof publicId !== "string" || !publicId.startsWith(expectedPrefix)) {
    throw Object.assign(
      new Error("Uploaded document does not belong to this registration"),
      { status: 400 },
    );
  }

  let resource;

  try {
    resource = await cloudinary.api.resource(publicId, {
      resource_type: DOCUMENT_UPLOAD_CONFIG.allowedResourceType,

      type: DOCUMENT_UPLOAD_CONFIG.allowedDeliveryType,
    });
  } catch {
    throw Object.assign(new Error("Uploaded document could not be verified"), {
      status: 400,
    });
  }

  if (!resource || resource.public_id !== publicId) {
    throw Object.assign(new Error("Cloudinary asset identity mismatch"), {
      status: 400,
    });
  }

  if (!resource.public_id.startsWith(expectedPrefix)) {
    throw Object.assign(new Error("Invalid document upload location"), {
      status: 400,
    });
  }

  if (resource.resource_type !== DOCUMENT_UPLOAD_CONFIG.allowedResourceType) {
    throw Object.assign(new Error("Invalid document resource type"), {
      status: 400,
    });
  }

  if (resource.type !== DOCUMENT_UPLOAD_CONFIG.allowedDeliveryType) {
    throw Object.assign(new Error("Invalid document delivery type"), {
      status: 400,
    });
  }

  const resourceFormat =
    typeof resource.format === "string"
      ? resource.format.trim().toLowerCase()
      : null;

  if (resourceFormat && resourceFormat !== "pdf") {
    throw Object.assign(new Error("Only PDF documents are allowed"), {
      status: 400,
    });
  }

  if (
    !Number.isInteger(resource.bytes) ||
    resource.bytes <= 0 ||
    resource.bytes > DOCUMENT_UPLOAD_CONFIG.maxSizeBytes
  ) {
    throw Object.assign(new Error("Invalid document size"), { status: 400 });
  }

  return {
    publicId: resource.public_id,

    resourceType: resource.resource_type,

    deliveryType: resource.type,

    mimeType: "application/pdf",

    sizeBytes: resource.bytes,

    originalFilename: resource.original_filename || "registration-document.pdf",

    documentType: expectedDocumentType,
  };
}

export async function registerUser({ registrationData, authUser }) {
  if (!authUser) {
    throw Object.assign(new Error("Authenticated user is required"), {
      status: 401,
    });
  }

  if (
    authUser.provider !== "google" ||
    typeof authUser.providerId !== "string" ||
    !authUser.providerId.trim()
  ) {
    throw Object.assign(new Error("Invalid Google authentication identity"), {
      status: 401,
    });
  }

  if (authUser.emailVerified !== true) {
    throw Object.assign(new Error("Verified Google email is required"), {
      status: 403,
    });
  }

  const email = authUser.email?.trim().toLowerCase();

  if (!email) {
    throw Object.assign(new Error("Authenticated email is required"), {
      status: 401,
    });
  }

  const documentType = getRequiredDocumentType(registrationData.role);

  let uploadedDocument;
  let committed = false;

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    uploadedDocument = await verifyRegistrationUpload({
      uploadToken: registrationData.document.uploadToken,

      publicId: registrationData.document.publicId,

      expectedDocumentType: documentType,

      authUser,

      role: registrationData.role,

      session,
    });

    const existingUser = await User.findOne({
      $or: [
        {
          "auth.provider": "google",

          "auth.providerId": authUser.providerId,
        },

        {
          "contact.email": email,
        },
      ],
    })
      .select("_id")
      .session(session)
      .lean();

    if (existingUser) {
      throw Object.assign(
        new Error("An account already exists for this Google account or email"),
        { status: 409 },
      );
    }

    const userData = {
      role: registrationData.role,

      status: "pending",

      profileCompleted: true,

      profileCompletedAt: new Date(),

      company: registrationData.company,

      contact: {
        ...registrationData.contact,

        email,
      },

      address: registrationData.address,

      auth: {
        provider: "google",

        providerId: authUser.providerId,

        emailVerified: true,
      },
    };

    if (registrationData.role === "industry") {
      userData.industryProfile = registrationData.industryProfile;
    } else if (registrationData.role === "recycler") {
      userData.recyclerProfile = registrationData.recyclerProfile;
    } else {
      userData.buyerProfile = registrationData.buyerProfile;
    }

    const [createdUser] = await User.create([userData], { session });

    const document = new Document({
      ownerId: createdUser._id,

      entityId: createdUser._id,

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
      createdUser.industryProfile = createdUser.industryProfile || {};

      createdUser.industryProfile.cto = createdUser.industryProfile.cto || {};

      createdUser.industryProfile.cto.documentId = document._id;
    } else if (registrationData.role === "recycler") {
      createdUser.recyclerProfile = createdUser.recyclerProfile || {};

      createdUser.recyclerProfile.cto = createdUser.recyclerProfile.cto || {};

      createdUser.recyclerProfile.cto.documentId = document._id;
    } else {
      createdUser.buyerProfile = createdUser.buyerProfile || {};

      createdUser.buyerProfile.gst = createdUser.buyerProfile.gst || {};

      createdUser.buyerProfile.gst.documentId = document._id;
    }

    await createdUser.save({
      session,

      validateModifiedOnly: true,
    });

    await session.commitTransaction();

    committed = true;

    return {
      user: createdUser,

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
      throw Object.assign(
        new Error("An account already exists for this Google account or email"),
        { status: 409 },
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
