// src/context/NotificationContext.jsx
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "./AuthContext.jsx";

import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notification.service.js";

const NotificationContext = createContext(null);

const INITIAL_STATE = {
  items: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
  unreadCount: 0,
};

export function NotificationProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState(INITIAL_STATE);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState(null);

  const [panelOpen, setPanelOpen] = useState(false);

  const fetchNotifications = useCallback(
    async ({
      page = 1,
      limit = 20,
      unreadOnly = false,
      silent = false,
    } = {}) => {
      if (!isAuthenticated) {
        setNotifications(INITIAL_STATE);
        return;
      }

      if (!silent) {
        setLoading(true);
      }

      setError(null);

      try {
        const result = await getNotifications({
          page,
          limit,
          unreadOnly,
        });

        setNotifications({
          items: Array.isArray(result?.items) ? result.items : [],
          pagination: result?.pagination ?? INITIAL_STATE.pagination,
          unreadCount: Number(result?.unreadCount) || 0,
        });

        return result;
      } catch (err) {
        setError(err?.message || "Unable to load notifications.");

        throw err;
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [isAuthenticated],
  );

  const refreshNotifications = useCallback(async () => {
    try {
      return await fetchNotifications({
        page: notifications.pagination?.page || 1,
        limit: notifications.pagination?.limit || 20,
        silent: true,
      });
    } catch {
      return null;
    }
  }, [
    fetchNotifications,
    notifications.pagination?.page,
    notifications.pagination?.limit,
  ]);

  const markAsRead = useCallback(async (notificationId) => {
    if (!notificationId) {
      return null;
    }

    const notification = await markNotificationAsRead(notificationId);

    setNotifications((current) => {
      const alreadyRead = current.items.find(
        (item) =>
          item._id === notificationId || item.notificationId === notificationId,
      )?.read;

      if (alreadyRead) {
        return current;
      }

      return {
        ...current,
        items: current.items.map((item) => {
          const matches =
            item._id === notificationId ||
            item.notificationId === notificationId;

          return matches
            ? {
                ...item,
                read: true,
                readAt: notification?.readAt ?? new Date().toISOString(),
              }
            : item;
        }),
        unreadCount: Math.max(0, current.unreadCount - 1),
      };
    });

    return notification;
  }, []);

  const markAllAsRead = useCallback(async () => {
    await markAllNotificationsAsRead();

    setNotifications((current) => ({
      ...current,
      items: current.items.map((item) => ({
        ...item,
        read: true,
        readAt: item.readAt ?? new Date().toISOString(),
      })),
      unreadCount: 0,
    }));
  }, []);

  const togglePanel = useCallback(() => {
    setPanelOpen((current) => !current);
  }, []);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      return;
    }

    fetchNotifications({
      page: 1,
      limit: 20,
    }).catch(() => {});
  }, [authLoading, isAuthenticated, fetchNotifications]);

  const value = useMemo(
    () => ({
      notifications: notifications.items,

      pagination: notifications.pagination,

      unreadCount: notifications.unreadCount,

      loading,
      error,
      panelOpen,

      fetchNotifications,
      refreshNotifications,

      markAsRead,
      markAllAsRead,

      togglePanel,
      closePanel,
      setPanelOpen,
    }),
    [
      notifications,
      loading,
      error,
      panelOpen,
      fetchNotifications,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
      togglePanel,
      closePanel,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider.",
    );
  }

  return context;
}
