// services/audit/audit.service.mjs

import mongoose from "mongoose";
import AuditLog from "../../models/auditLog.model.mjs";

const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;

function createError(message, status = 400) {
  return Object.assign(new Error(message), {
    status,
  });
}

function normalizeObjectId(value, fieldName) {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    throw createError(`Invalid ${fieldName}`, 400);
  }

  return new mongoose.Types.ObjectId(value);
}

function normalizePageSize(value) {
  const size = Number(value);

  if (!Number.isInteger(size) || size < 1) {
    return DEFAULT_PAGE_SIZE;
  }

  return Math.min(size, MAX_PAGE_SIZE);
}

/* -------------------------------------------------------------------------- */
/* Create Audit Event                                                         */
/* -------------------------------------------------------------------------- */

export async function createAuditLog({
  actor,
  action,
  target,
  description,
  changes,
  reason,
  request,
  metadata,
  occurredAt = new Date(),
  session,
}) {
  if (!actor || !mongoose.Types.ObjectId.isValid(actor.userId)) {
    throw createError("Valid audit actor is required", 400);
  }

  if (!target || typeof target.type !== "string") {
    throw createError("Valid audit target is required", 400);
  }

  if (target.type !== "System" && !mongoose.Types.ObjectId.isValid(target.id)) {
    throw createError("Audit target ID is required", 400);
  }

  if (typeof description !== "string" || !description.trim()) {
    throw createError("Audit description is required", 400);
  }

  const audit = new AuditLog({
    actor: {
      userId: actor.userId,
      role: actor.role,
    },

    action,

    target: {
      type: target.type,

      ...(target.type !== "System"
        ? {
            id: target.id,
          }
        : {}),
    },

    description: description.trim(),

    ...(changes
      ? {
          changes,
        }
      : {}),

    ...(reason
      ? {
          reason: reason.trim(),
        }
      : {}),

    ...(request
      ? {
          request,
        }
      : {}),

    ...(metadata !== undefined
      ? {
          metadata,
        }
      : {}),

    occurredAt,
  });

  await audit.save(
    session
      ? {
          session,
        }
      : undefined,
  );

  return audit.toObject();
}

/* -------------------------------------------------------------------------- */
/* List Audit Logs                                                            */
/* -------------------------------------------------------------------------- */

export async function listAuditLogs({
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  action,
  actorUserId,
  targetType,
  targetId,
}) {
  const normalizedPage = Math.max(
    Number.isInteger(Number(page)) ? Number(page) : 1,
    1,
  );

  const normalizedLimit = normalizePageSize(limit);

  const filter = {};

  if (action) {
    filter.action = action;
  }

  if (actorUserId) {
    filter["actor.userId"] = normalizeObjectId(actorUserId, "actorUserId");
  }

  if (targetType) {
    filter["target.type"] = targetType;
  }

  if (targetId) {
    filter["target.id"] = normalizeObjectId(targetId, "targetId");
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({
        occurredAt: -1,
        _id: -1,
      })
      .skip((normalizedPage - 1) * normalizedLimit)
      .limit(normalizedLimit)
      .select(
        [
          "_id",
          "auditId",
          "actor",
          "action",
          "target",
          "description",
          "changes",
          "reason",
          "request",
          "metadata",
          "occurredAt",
          "createdAt",
        ].join(" "),
      )
      .lean(),

    AuditLog.countDocuments(filter),
  ]);

  return {
    items,

    pagination: {
      page: normalizedPage,
      limit: normalizedLimit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / normalizedLimit),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Get Audit History For Target                                               */
/* -------------------------------------------------------------------------- */

export async function getAuditHistory({
  targetType,
  targetId,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
}) {
  if (!targetType) {
    throw createError("Target type is required", 400);
  }

  if (targetType !== "System" && !mongoose.Types.ObjectId.isValid(targetId)) {
    throw createError("Valid target ID is required", 400);
  }

  return listAuditLogs({
    page,
    limit,
    targetType,
    targetId,
  });
}
