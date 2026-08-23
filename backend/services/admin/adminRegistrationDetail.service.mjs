// services/admin/adminRegistrationDetail.service.mjs

import mongoose from "mongoose";
import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";

function createError(message, status = 500) {
  return Object.assign(new Error(message), { status });
}

function getRegistrationDocumentId(user) {
  if (user.role === "industry") {
    return user.industryProfile?.cto?.documentId;
  }

  if (user.role === "recycler") {
    return user.recyclerProfile?.cto?.documentId;
  }

  if (user.role === "buyer") {
    return user.buyerProfile?.gst?.documentId;
  }

  return null;
}

function getExpectedDocumentType(role) {
  if (role === "industry" || role === "recycler") {
    return "cto";
  }

  if (role === "buyer") {
    return "gst_certificate";
  }

  return null;
}

function serializeAddress(address) {
  if (!address) {
    return null;
  }

  return {
    line1: address.line1 ?? null,
    line2: address.line2 ?? null,
    city: address.city ?? null,
    district: address.district ?? null,
    state: address.state ?? null,
    pincode: address.pincode ?? null,
    country: address.country ?? null,
  };
}

function serializeDocument(document) {
  if (!document) {
    return null;
  }

  return {
    id: document._id.toString(),
    type: document.type,
    verification: {
      status: document.verification?.status ?? "pending",
      reviewedBy: document.verification?.reviewedBy
        ? document.verification.reviewedBy.toString()
        : null,
      reviewedAt: document.verification?.reviewedAt ?? null,
      notes: document.verification?.notes ?? null,
    },
    storage: {
      originalFilename: document.storage?.originalFilename ?? null,
      mimeType: document.storage?.mimeType ?? null,
      sizeBytes: document.storage?.sizeBytes ?? null,
    },
    extraction: {
      status: document.extraction?.status ?? "not_started",
      fields: document.extraction?.fields ?? null,
      model: document.extraction?.model ?? null,
      extractedAt: document.extraction?.extractedAt ?? null,
      startedAt: document.extraction?.startedAt ?? null,
      failureReason: document.extraction?.failureReason ?? null,
      pageCount: document.extraction?.pageCount ?? null,
      backendRequestId: document.extraction?.backendRequestId ?? null,
      aiRequestId: document.extraction?.aiRequestId ?? null,
    },
    createdAt: document.createdAt ?? null,
    updatedAt: document.updatedAt ?? null,
  };
}

function serializeRegistration(user, document) {
  const result = {
    id: user._id.toString(),
    role: user.role,
    status: user.status,
    profileCompleted: Boolean(user.profileCompleted),
    profileCompletedAt: user.profileCompletedAt ?? null,
    company: {
      name: user.company?.name ?? null,
      legalName: user.company?.legalName ?? null,
    },
    contact: {
      personName: user.contact?.personName ?? null,
      phone: user.contact?.phone ?? null,
      email: user.contact?.email ?? null,
    },
    address: serializeAddress(user.address),
    approval: {
      reviewedBy: user.approval?.reviewedBy
        ? user.approval.reviewedBy.toString()
        : null,
      reviewedAt: user.approval?.reviewedAt ?? null,
      rejectionReason: user.approval?.rejectionReason ?? null,
      resubmissionCount: user.approval?.resubmissionCount ?? 0,
    },
    profile: null,
    document: serializeDocument(document),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  if (user.role === "industry") {
    result.profile = {
      industryId: user.industryProfile?.industryId ?? null,
      sector: user.industryProfile?.sector ?? null,
      pollutionCategory: user.industryProfile?.pollutionCategory ?? null,
      cto: user.industryProfile?.cto
        ? {
            documentId: user.industryProfile.cto.documentId
              ? user.industryProfile.cto.documentId.toString()
              : null,
            consentNumber: user.industryProfile.cto.consentNumber ?? null,
            issuingSpcb: user.industryProfile.cto.issuingSpcb ?? null,
            issuingState: user.industryProfile.cto.issuingState ?? null,
            validFrom: user.industryProfile.cto.validFrom ?? null,
            validUntil: user.industryProfile.cto.validUntil ?? null,
            authorizedActivityDescription:
              user.industryProfile.cto.authorizedActivityDescription ?? null,
            hazardousWasteAuthorizationPresent:
              user.industryProfile.cto.hazardousWasteAuthorizationPresent ??
              null,
          }
        : null,
    };
  }

  if (user.role === "recycler") {
    result.profile = {
      recoveryTechnologies: user.recyclerProfile?.recoveryTechnologies ?? [],
      processingCapacity: user.recyclerProfile?.processingCapacity
        ? {
            value: user.recyclerProfile.processingCapacity.value ?? null,
            unit: user.recyclerProfile.processingCapacity.unit ?? null,
          }
        : null,
      cto: user.recyclerProfile?.cto
        ? {
            documentId: user.recyclerProfile.cto.documentId
              ? user.recyclerProfile.cto.documentId.toString()
              : null,
            consentNumber: user.recyclerProfile.cto.consentNumber ?? null,
            issuingSpcb: user.recyclerProfile.cto.issuingSpcb ?? null,
            issuingState: user.recyclerProfile.cto.issuingState ?? null,
            validFrom: user.recyclerProfile.cto.validFrom ?? null,
            validUntil: user.recyclerProfile.cto.validUntil ?? null,
            authorizedActivityDescription:
              user.recyclerProfile.cto.authorizedActivityDescription ?? null,
            hazardousWasteAuthorizationPresent:
              user.recyclerProfile.cto.hazardousWasteAuthorizationPresent ??
              null,
          }
        : null,
    };
  }

  if (user.role === "buyer") {
    result.profile = {
      productsWanted: user.buyerProfile?.productsWanted ?? [],
      gst: user.buyerProfile?.gst
        ? {
            documentId: user.buyerProfile.gst.documentId
              ? user.buyerProfile.gst.documentId.toString()
              : null,
            gstin: user.buyerProfile.gst.gstin ?? null,
            legalBusinessName: user.buyerProfile.gst.legalBusinessName ?? null,
            registrationStatus:
              user.buyerProfile.gst.registrationStatus ?? null,
          }
        : null,
    };
  }

  return result;
}

export async function getAdminRegistrationDetail(userId) {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw createError("Invalid user ID", 400);
  }

  const user = await User.findById(userId)
    .select(
      [
        "_id",
        "role",
        "status",
        "profileCompleted",
        "profileCompletedAt",
        "company",
        "contact",
        "address",
        "approval",
        "createdAt",
        "updatedAt",
        "industryProfile",
        "recyclerProfile",
        "buyerProfile",
      ].join(" "),
    )
    .lean();

  if (!user) {
    throw createError("Registration not found", 404);
  }

  if (!["industry", "recycler", "buyer"].includes(user.role)) {
    throw createError("This user does not have a reviewable registration", 409);
  }

  const documentId = getRegistrationDocumentId(user);

  if (!documentId) {
    throw createError("Registration document is missing", 409);
  }

  const expectedType = getExpectedDocumentType(user.role);

  const document = await Document.findOne({
    _id: documentId,
    ownerId: user._id,
    entityId: user._id,
    entityType: "User",
    type: expectedType,
  })
    .select(
      [
        "_id",
        "type",
        "storage.originalFilename",
        "storage.mimeType",
        "storage.sizeBytes",
        "verification",
        "extraction",
        "createdAt",
        "updatedAt",
      ].join(" "),
    )
    .lean();

  if (!document) {
    throw createError("Registration document not found", 409);
  }

  return serializeRegistration(user, document);
}
