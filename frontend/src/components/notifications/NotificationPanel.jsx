// src/components/notifications/NotificationPanel.jsx

import {
  Bell,
  CheckCheck,
  RefreshCw,
  X,
} from "lucide-react";

import NotificationItem from "./NotificationItem.jsx";

export default function NotificationPanel({
  notifications,
  unreadCount,
  loading,
  error,
  onRead,
  onMarkAllRead,
  onRefresh,
  onClose,
  onNavigate,
}) {
  return (
    <div className="absolute right-0 top-full z-50 mt-3 w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Notifications
            </h2>

            {unreadCount > 0 && (
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {unreadCount > 99
                  ? "99+"
                  : unreadCount}{" "}
                new
              </span>
            )}
          </div>

          <p className="mt-0.5 text-xs text-slate-400">
            Recent activity from ReLeaf
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh notifications"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700 disabled:opacity-50"
          >
            <RefreshCw
              className={[
                "h-4 w-4",
                loading
                  ? "animate-spin"
                  : "",
              ].join(" ")}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
          >
            <X
              className="h-4 w-4"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {unreadCount > 0 && (
        <div className="flex items-center justify-end border-b border-slate-100 px-4 py-2">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 transition hover:text-emerald-800"
          >
            <CheckCheck
              className="h-3.5 w-3.5"
              aria-hidden="true"
            />
            Mark all as read
          </button>
        </div>
      )}

      <div className="max-h-[min(32rem,65vh)] overflow-y-auto">
        {loading &&
        notifications.length === 0 ? (
          <div className="flex items-center justify-center px-6 py-12">
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-600" />
              Loading notifications...
            </div>
          </div>
        ) : error &&
          notifications.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Unable to load notifications
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-400">
              {error}
            </p>

            <button
              type="button"
              onClick={onRefresh}
              className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              Try again
            </button>
          </div>
        ) : notifications.length ===
          0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-slate-400">
              <Bell
                className="h-5 w-5"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </div>

            <p className="mt-4 text-sm font-semibold text-slate-800">
              You're all caught up
            </p>

            <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">
              New account, marketplace, document,
              compliance and system activity will
              appear here.
            </p>
          </div>
        ) : (
          notifications.map(
            (notification) => (
              <NotificationItem
                key={
                  notification._id ||
                  notification.notificationId
                }
                notification={
                  notification
                }
                onRead={onRead}
                onNavigate={
                  onNavigate
                }
              />
            ),
          )
        )}
      </div>
    </div>
  );
}
