"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import {
  notificationsAPI,
  type UserNotificationData,
} from "@/lib/notifications";

interface NotificationContextType {
  notifications: UserNotificationData[];
  unreadCount: number;
  isConnected: boolean;
  markAsRead: (notificationId: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return ctx;
}

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<UserNotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const result = await notificationsAPI.list({ limit: 20 });
      setNotifications(result.data);
    } catch {
      // Silently fail - notifications are non-critical
    }
  }, []);

  const fetchUnreadCount = useCallback(async () => {
    try {
      const count = await notificationsAPI.getUnreadCount();
      setUnreadCount(count);
    } catch {
      // Silently fail
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    await Promise.all([fetchNotifications(), fetchUnreadCount()]);
  }, [fetchNotifications, fetchUnreadCount]);

  const markAsRead = useCallback(
    async (notificationId: number) => {
      try {
        await notificationsAPI.markAsRead(notificationId);
        setNotifications((prev) =>
          prev.map((n) =>
            n.notificationId === notificationId
              ? { ...n, read: true, readAt: new Date().toISOString() }
              : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // Silently fail
      }
    },
    []
  );

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationsAPI.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch {
      // Silently fail
    }
  }, []);

  // SSE connection
  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const connectSSE = async () => {
      const streamUrl = notificationsAPI.getStreamUrl();

      await fetchEventSource(streamUrl, {
        signal: controller.signal,
        credentials: "include",
        onopen: async () => {
          setIsConnected(true);
        },
        onmessage: (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "new_notification") {
              // Refresh full list and count on new notification
              refreshNotifications();
            }
          } catch {
            // Ignore malformed events
          }
        },
        onerror: () => {
          setIsConnected(false);
          // Return undefined to let the library handle reconnection
        },
        onclose: () => {
          setIsConnected(false);
        },
      });
    };

    connectSSE();

    return () => {
      controller.abort();
      abortControllerRef.current = null;
      setIsConnected(false);
    };
  }, [refreshNotifications]);

  // Initial data fetch
  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isConnected,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
