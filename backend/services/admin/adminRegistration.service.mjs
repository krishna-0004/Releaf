// services/admin/adminRegistration.service.mjs

import User from "../../models/users.model.mjs";
import Document from "../../models/document.model.mjs";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

const REGISTRATION_ROLES = new Set(["industry", "recycler", "buyer"]);

const REGISTRATION_DOCUMENT_TYPES = {
  industry: "cto",
  recycler: "cto",
  buyer: "gst_certificate",
};

function createError(message, status = 400) {
  return Object.assign(new Error(message), {
    status,
  });
}

function normalizePage(value) {
  const page = Number(value);

  if (!Number.isInteger(page) || page < 1) {
    return 1;
  }

  return page;
}

function normalizeLimit(value) {
  const limit = Number(value);

  if (!Number.isInteger(limit) || limit < 1) {
    return DEFAULT_PAGE_SIZE;
  }

  return Math.min(limit, MAX_PAGE_SIZE);
}

function normalizeSearch(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, 100);
}

function buildSearchFilter(search) {
  if (!search) {
    return null;
  }

  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "i");

  return {
    $or: [
      {
        "company.name": regex,
      },
      {
        "company.legalName": regex,
      },
      {
        "contact.personName": regex,
      },
      {
        "contact.email": regex,
      },
      {
        "industryProfile.industryId": regex,
      },
      {
        "buyerProfile.gst.gstin": regex,
      },
      {
        "buyerProfile.gst.legalBusinessName": regex,
      },
    ],
  };
}

function getRegistrationDocumentId(user) {
  if (user.role === "industry") {
    return user.industryProfile?.cto?.documentId ?? null;
  }

  if (user.role === "recycler") {
    return user.recyclerProfile?.cto?.documentId ?? null;
  }

  if (user.role === "buyer") {
    return user.buyerProfile?.gst?.documentId ?? null;
  }

  return null;
}

function serializeRegistration(user, document) {
  const registration = {
    id: user._id.toString(),
    role: user.role,
    status: user.status,
    profileCompleted: Boolean(user.profileCompleted),
    profileCompletedAt: user.profileCompletedAt ?? null,
    company: user.company
      ? {
          name: user.company.name ?? null,
          legalName: user.company.legalName ?? null,
        }
      : null,
    contact: user.contact
      ? {
          personName: user.contact.personName ?? null,
          email: user.contact.email ?? null,
        }
      : null,
    approval: {
      reviewedAt: user.approval?.reviewedAt ?? null,
      rejectionReason:
        user.status === "rejected"
          ? (user.approval?.rejectionReason ?? null)
          : null,
      resubmissionCount: user.approval?.resubmissionCount ?? 0,
    },
    document: document
      ? {
          id: document._id.toString(),
          type: document.type,
          verificationStatus: document.verification?.status ?? null,
          originalFilename: document.storage?.originalFilename ?? null,
          mimeType: document.storage?.mimeType ?? null,
          sizeBytes: document.storage?.sizeBytes ?? null,
          extractionStatus: document.extraction?.status ?? "not_started",
          createdAt: document.createdAt ?? null,
        }
      : null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  if (user.role === "industry") {
    registration.profile = {
      industryId: user.industryProfile?.industryId ?? null,
      sector: user.industryProfile?.sector ?? null,
      pollutionCategory: user.industryProfile?.pollutionCategory ?? null,
    };
  }

  if (user.role === "recycler") {
    registration.profile = {
      recoveryTechnologies: user.recyclerProfile?.recoveryTechnologies ?? [],
      processingCapacity: user.recyclerProfile?.processingCapacity
        ? {
            value: user.recyclerProfile.processingCapacity.value ?? null,
            unit: user.recyclerProfile.processingCapacity.unit ?? null,
          }
        : null,
    };
  }

  if (user.role === "buyer") {
    registration.profile = {
      productsWanted: user.buyerProfile?.productsWanted ?? [],
      gst: user.buyerProfile?.gst
        ? {
            gstin: user.buyerProfile.gst.gstin ?? null,
            legalBusinessName: user.buyerProfile.gst.legalBusinessName ?? null,
            registrationStatus:
              user.buyerProfile.gst.registrationStatus ?? null,
          }
        : null,
    };
  }

  return registration;
}

export async function listAdminRegistrations({
  status = "pending",
  role,
  search,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
}) {
  if (!["pending", "active", "rejected", "suspended"].includes(status)) {
    throw createError("Invalid registration status", 400);
  }

  if (role && !REGISTRATION_ROLES.has(role)) {
    throw createError("Invalid registration role", 400);
  }

  const normalizedPage = normalizePage(page);
  const normalizedLimit = normalizeLimit(limit);
  const normalizedSearch = normalizeSearch(search);

  const filter = {
    status,
    role: role
      ? role
      : {
          $in: Array.from(REGISTRATION_ROLES),
        },
  };

  const searchFilter = buildSearchFilter(normalizedSearch);

  if (searchFilter) {
    filter.$and = [searchFilter];
  }

  const skip = (normalizedPage - 1) * normalizedLimit;

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip(skip)
      .limit(normalizedLimit)
      .select(
        [
          "_id",
          "role",
          "status",
          "profileCompleted",
          "profileCompletedAt",
          "company.name",
          "company.legalName",
          "contact.personName",
          "contact.email",
          "approval.reviewedAt",
          "approval.rejectionReason",
          "approval.resubmissionCount",
          "industryProfile.industryId",
          "industryProfile.sector",
          "industryProfile.pollutionCategory",
          "industryProfile.cto.documentId",
          "recyclerProfile.recoveryTechnologies",
          "recyclerProfile.processingCapacity",
          "recyclerProfile.cto.documentId",
          "buyerProfile.productsWanted",
          "buyerProfile.gst.gstin",
          "buyerProfile.gst.legalBusinessName",
          "buyerProfile.gst.registrationStatus",
          "buyerProfile.gst.documentId",
          "createdAt",
          "updatedAt",
        ].join(" "),
      )
      .lean(),
    User.countDocuments(filter),
  ]);

  const documentIds = users.map(getRegistrationDocumentId).filter(Boolean);

  const documents =
    documentIds.length > 0
      ? await Document.find({
          _id: {
            $in: documentIds,
          },
        })
          .select(
            [
              "_id",
              "type",
              "storage.originalFilename",
              "storage.mimeType",
              "storage.sizeBytes",
              "verification.status",
              "extraction.status",
              "createdAt",
            ].join(" "),
          )
          .lean()
      : [];

  const documentMap = new Map(
    documents.map((document) => [document._id.toString(), document]),
  );

  const items = users.map((user) => {
    const documentId = getRegistrationDocumentId(user);

    const document = documentId
      ? (documentMap.get(documentId.toString()) ?? null)
      : null;

    return serializeRegistration(user, document);
  });

  const totalPages = total === 0 ? 0 : Math.ceil(total / normalizedLimit);

  return {
    items,
    pagination: {
      page: normalizedPage,
      limit: normalizedLimit,
      total,
      totalPages,
      hasNextPage: normalizedPage < totalPages,
      hasPreviousPage: normalizedPage > 1,
    },
    filters: {
      status,
      role: role ?? null,
      search: normalizedSearch || null,
    },
  };
}
