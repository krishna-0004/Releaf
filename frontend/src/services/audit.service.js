// src/services/audit.service.js

import { api, normalizeApiError } from "./api.js";

export async function getAuditLogs({
  page = 1,
  limit = 20,
  search,
  action,
  entity,
  userId,
  startDate,
  endDate,
} = {}) {
  try {
    const params = {
      page,
      limit,
    };

    if (typeof search === "string" && search.trim()) {
      params.search = search.trim();
    }

    if (typeof action === "string" && action.trim()) {
      params.action = action.trim();
    }

    if (typeof entity === "string" && entity.trim()) {
      params.entity = entity.trim();
    }

    if (typeof userId === "string" && userId.trim()) {
      params.userId = userId.trim();
    }

    if (startDate) {
      params.startDate = startDate;
    }

    if (endDate) {
      params.endDate = endDate;
    }

    const response = await api.get("/admin/audit-logs", {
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
    throw normalizeApiError(
      error,
      "Unable to load audit logs.",
    );
  }
}

export async function getAuditLog(auditLogId) {
  if (!auditLogId) {
    throw new Error("Audit log ID is required.");
  }

  try {
    const response = await api.get(
      `/admin/audit-logs/${auditLogId}`,
    );

    return response.data?.data ?? null;
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to load audit log details.",
    );
  }
}
