// controllers/notification/notification.controller.mjs

import {
  listUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../../services/notification/notification.service.mjs";

/* -------------------------------------------------------------------------- */
/* List                                                                       */
/* -------------------------------------------------------------------------- */

export async function listNotifications(req, res, next) {
  try {
    const result = await listUserNotifications({
      userId: req.auth.userId,

      page: req.validated.query.page,

      limit: req.validated.query.limit,

      unreadOnly: req.validated.query.unreadOnly,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

/* -------------------------------------------------------------------------- */
/* Mark One Read                                                              */
/* -------------------------------------------------------------------------- */

export async function markNotificationAsRead(req, res, next) {
  try {
    const result = await markNotificationRead({
      notificationId: req.validated.params.notificationId,

      userId: req.auth.userId,
    });

    return res.status(200).json({
      success: true,

      data: {
        notification: result,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/* -------------------------------------------------------------------------- */
/* Mark All Read                                                              */
/* -------------------------------------------------------------------------- */

export async function markAllNotificationsAsRead(req, res, next) {
  try {
    const result = await markAllNotificationsRead({
      userId: req.auth.userId,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
