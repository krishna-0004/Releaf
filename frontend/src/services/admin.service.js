// src/services/admin.service.js

import { api, normalizeApiError } from "./api.js";

export async function getAdminRegistrations({
  status = "pending",
  role,
  search,
  page = 1,
  limit = 20,
} = {}) {
  try {
    const params = {
      status,
      page,
      limit,
    };

    if (role) {
      params.role = role;
    }

    if (typeof search === "string" && search.trim()) {
      params.search = search.trim();
    }

    const response = await api.get("/admin/registrations", {
      params,
    });

    return (
      response.data?.data ?? {
        items: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }
    );
  } catch (error) {
    throw normalizeApiError(error, "Unable to load registration applications.");
  }
}

export async function getAdminRegistration(userId) {
  if (!userId) {
    throw new Error("Registration user ID is required.");
  }

  try {
    const response = await api.get(`/admin/registrations/${userId}`);

    return response.data?.data ?? null;
  } catch (error) {
    throw normalizeApiError(error, "Unable to load registration details.");
  }
}

export async function extractAdminRegistrationDocument({
  documentId,
  documentType,
}) {
  if (!documentId) {
    throw new Error("Document ID is required.");
  }

  if (!documentType) {
    throw new Error("Document type is required.");
  }

  try {
    const response = await api.post(
      `/documents/${documentId}/extract`,
      { documentType },
      { timeout: 200000 },
    );

    return response.data?.data ?? null;
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to analyze the registration document.",
    );
  }
}

export async function getAdminDocumentAccessUrl(documentId) {
  if (!documentId) {
    throw new Error("Document ID is required.");
  }

  try {
    const response = await api.get(`/documents/access-url/${documentId}`);

    return response.data?.data ?? null;
  } catch (error) {
    throw normalizeApiError(error, "Unable to open the registration document.");
  }
}

export async function reviewRegistration({
  userId,
  decision,
  rejectionReason,
}) {
  if (!userId) {
    throw new Error("Registration user ID is required.");
  }

  if (decision !== "approve" && decision !== "reject") {
    throw new Error("Invalid registration decision.");
  }

  try {
    const payload = { decision };

    if (
      decision === "reject" &&
      typeof rejectionReason === "string" &&
      rejectionReason.trim()
    ) {
      payload.rejectionReason = rejectionReason.trim();
    }

    const response = await api.patch(
      `/admin/registrations/${userId}/review`,
      payload,
    );

    return response.data?.data ?? null;
  } catch (error) {
    throw normalizeApiError(
      error,
      decision === "approve"
        ? "Unable to approve this registration."
        : "Unable to reject this registration.",
    );
  }
}
