// services/notification/notification.service.mjs

import mongoose from "mongoose";
import Notification from "../../models/notification.model.mjs";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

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
/* Create Notification                                                        */
/* -------------------------------------------------------------------------- */

export async function createNotification({
  userId,
  type,
  event,
  title,
  message,
  source,
  priority = "normal",
  actionUrl,
  metadata,
  occurredAt = new Date(),
  expiresAt,
  idempotencyKey,
  session,
}) {
  const recipientId = normalizeObjectId(userId, "userId");

  if (
    !idempotencyKey ||
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim()
  ) {
    throw createError("Notification idempotency key is required", 400);
  }

  const normalizedKey = idempotencyKey.trim();

  /*
   * $setOnInsert makes notification creation naturally
   * idempotent.
   *
   * The same business event can safely be processed
   * multiple times.
   */
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        idempotencyKey: normalizedKey,
      },
      {
        $setOnInsert: {
          userId: recipientId,

          type,

          event,

          title: title.trim(),

          message: message.trim(),

          source,

          priority,

          ...(actionUrl
            ? {
                actionUrl: actionUrl.trim(),
              }
            : {}),

          ...(metadata !== undefined
            ? {
                metadata,
              }
            : {}),

          occurredAt,

          ...(expiresAt
            ? {
                expiresAt,
              }
            : {}),

          idempotencyKey: normalizedKey,

          deliveryStatus: "queued",
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        ...(session ? { session } : {}),
      },
    ).lean();

    return notification;
  } catch (err) {
    /*
     * Concurrent creation with the same idempotency key
     * can race against the unique index.
     *
     * In that case, return the already-created record.
     */
    if (err?.code === 11000) {
      const existing = await Notification.findOne({
        idempotencyKey: normalizedKey,
      })
        .session(session || null)
        .lean();

      if (existing) {
        return existing;
      }
    }

    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/* List User Notifications                                                    */
/* -------------------------------------------------------------------------- */

export async function listUserNotifications({
  userId,
  page = 1,
  limit = DEFAULT_PAGE_SIZE,
  unreadOnly = false,
}) {
  const recipientId = normalizeObjectId(userId, "userId");

  const normalizedPage = Math.max(
    Number.isInteger(Number(page)) ? Number(page) : 1,
    1,
  );

  const normalizedLimit = normalizePageSize(limit);

  const filter = {
    userId: recipientId,
  };

  if (unreadOnly) {
    filter.read = false;
  }

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .skip((normalizedPage - 1) * normalizedLimit)
      .limit(normalizedLimit)
      .select(
        [
          "_id",
          "notificationId",
          "type",
          "event",
          "title",
          "message",
          "source",
          "priority",
          "read",
          "readAt",
          "actionUrl",
          "occurredAt",
          "expiresAt",
          "createdAt",
        ].join(" "),
      )
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      userId: recipientId,
      read: false,
    }),
  ]);

  return {
    items,

    pagination: {
      page: normalizedPage,
      limit: normalizedLimit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / normalizedLimit),
    },

    unreadCount,
  };
}

/* -------------------------------------------------------------------------- */
/* Mark One Notification Read                                                 */
/* -------------------------------------------------------------------------- */

export async function markNotificationRead({ notificationId, userId }) {
  const recipientId = normalizeObjectId(userId, "userId");

  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw createError("Invalid notification ID", 400);
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,

      userId: recipientId,

      read: false,
    },
    {
      $set: {
        read: true,
        readAt: new Date(),
      },
    },
    {
      new: true,
    },
  )
    .select(["_id", "notificationId", "read", "readAt"].join(" "))
    .lean();

  if (!notification) {
    const existing = await Notification.findOne({
      _id: notificationId,
      userId: recipientId,
    })
      .select(["_id", "notificationId", "read", "readAt"].join(" "))
      .lean();

    if (!existing) {
      throw createError("Notification not found", 404);
    }

    return existing;
  }

  return notification;
}

/* -------------------------------------------------------------------------- */
/* Mark All Read                                                              */
/* -------------------------------------------------------------------------- */

export async function markAllNotificationsRead({ userId }) {
  const recipientId = normalizeObjectId(userId, "userId");

  const result = await Notification.updateMany(
    {
      userId: recipientId,
      read: false,
    },
    {
      $set: {
        read: true,
        readAt: new Date(),
      },
    },
  );

  return {
    modifiedCount: result.modifiedCount || 0,
  };
}

/* -------------------------------------------------------------------------- */
/* Internal Delivery State                                                    */
/* -------------------------------------------------------------------------- */

export async function markNotificationDelivered({ notificationId }) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw createError("Invalid notification ID", 400);
  }

  return Notification.findByIdAndUpdate(
    notificationId,
    {
      $set: {
        deliveryStatus: "delivered",
        deliveredAt: new Date(),
      },
      $unset: {
        deliveryFailureReason: 1,
      },
    },
    {
      new: true,
    },
  ).lean();
}

export async function markNotificationFailed({ notificationId, reason }) {
  if (!mongoose.Types.ObjectId.isValid(notificationId)) {
    throw createError("Invalid notification ID", 400);
  }

  return Notification.findByIdAndUpdate(
    notificationId,
    {
      $set: {
        deliveryStatus: "failed",
        deliveryFailureReason:
          typeof reason === "string"
            ? reason.trim().slice(0, 1000)
            : "Notification delivery failed",
      },
    },
    {
      new: true,
    },
  ).lean();
}
