// src/services/notification.service.js
import {
  api,
  normalizeApiError,
} from "./api.js";

export async function getNotifications({
  page = 1,
  limit = 20,
  unreadOnly = false,
} = {}) {
  try {
    const response = await api.get("/notifications", {
      params: {
        page,
        limit,
        unreadOnly,
      },
    });

    return (
      response.data?.data ?? {
        items: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
        unreadCount: 0,
      }
    );
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to load notifications.",
    );
  }
}

export async function markNotificationAsRead(
  notificationId,
) {
  if (!notificationId) {
    throw new Error(
      "Notification ID is required.",
    );
  }

  try {
    const response = await api.patch(
      `/notifications/${notificationId}/read`,
    );

    return (
      response.data?.data?.notification ??
      null
    );
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to mark notification as read.",
    );
  }
}

export async function markAllNotificationsAsRead() {
  try {
    const response = await api.patch(
      "/notifications/read-all",
    );

    return (
      response.data?.data ?? {
        modifiedCount: 0,
      }
    );
  } catch (error) {
    throw normalizeApiError(
      error,
      "Unable to mark notifications as read.",
    );
  }
}