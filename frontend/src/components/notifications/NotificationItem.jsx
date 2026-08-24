// src/components/notifications/NotificationItem.jsx

import {
  ArrowUpRight,
  Check,
} from "lucide-react";

import {
  formatNotificationTime,
  getNotificationIcon,
  getPriorityClasses,
} from "./notification.utils.js";

export default function NotificationItem({
  notification,
  onRead,
  onNavigate,
}) {
  const Icon = getNotificationIcon(
    notification?.event,
  );

  const priorityClasses =
    getPriorityClasses(
      notification?.priority,
    );

  const isUnread =
    !notification?.read;

  async function handleClick() {
    if (isUnread) {
      await onRead(
        notification._id,
      );
    }

    if (notification?.actionUrl) {
      onNavigate(
        notification.actionUrl,
      );
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={[
        "group flex w-full gap-3 border-b px-4 py-4 text-left transition",
        priorityClasses.border,
        isUnread
          ? "bg-white hover:bg-slate-50"
          : "bg-slate-50/40 hover:bg-slate-50",
      ].join(" ")}
    >
      <div
        className={[
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
          priorityClasses.icon,
        ].join(" ")}
      >
        <Icon
          className="h-4.5 w-4.5"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p
            className={[
              "text-sm leading-5",
              isUnread
                ? "font-semibold text-slate-900"
                : "font-medium text-slate-700",
            ].join(" ")}
          >
            {notification?.title ||
              "Notification"}
          </p>

          {isUnread && (
            <span
              className={[
                "mt-1 h-2 w-2 shrink-0 rounded-full",
                priorityClasses.dot,
              ].join(" ")}
              aria-label="Unread"
            />
          )}
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
          {notification?.message}
        </p>

        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            {formatNotificationTime(
              notification?.occurredAt ||
                notification?.createdAt,
            )}
          </span>

          {notification?.actionUrl && (
            <ArrowUpRight
              className="h-3.5 w-3.5 text-slate-300 transition group-hover:text-emerald-600"
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </button>
  );
}
