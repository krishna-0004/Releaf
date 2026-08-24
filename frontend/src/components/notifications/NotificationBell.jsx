// src/components/notifications/NotificationBell.jsx
import { Bell } from "lucide-react";

import { useEffect, useRef } from "react";

import { useNavigate } from "react-router-dom";

import { useNotifications } from "../../context/NotificationContext.jsx";

import NotificationPanel from "./NotificationPanel.jsx";

export default function NotificationBell() {
  const navigate = useNavigate();

  const containerRef = useRef(null);

  const {
    notifications,
    unreadCount,
    loading,
    error,
    panelOpen,
    togglePanel,
    closePanel,
    markAsRead,
    markAllAsRead,
    refreshNotifications,
  } = useNotifications();

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        closePanel();
      }
    }

    if (panelOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [panelOpen, closePanel]);

  function handleNavigate(actionUrl) {
    closePanel();

    if (!actionUrl) {
      return;
    }

    if (actionUrl.startsWith("http://") || actionUrl.startsWith("https://")) {
      window.location.assign(actionUrl);
      return;
    }

    navigate(actionUrl);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={togglePanel}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-expanded={panelOpen}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        <Bell className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />

        {unreadCount > 0 && (
          <span
            className="absolute right-1 top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white"
            aria-hidden="true"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {panelOpen && (
        <NotificationPanel
          notifications={notifications}
          unreadCount={unreadCount}
          loading={loading}
          error={error}
          onRead={markAsRead}
          onMarkAllRead={markAllAsRead}
          onRefresh={refreshNotifications}
          onClose={closePanel}
          onNavigate={handleNavigate}
        />
      )}
    </div>
  );
}
