import { createAxiosInstance } from "./axios-config";
import { unwrapResponse } from "./api-helpers";

const api = createAxiosInstance();

export interface NotificationData {
  id: number;
  type: string;
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface UserNotificationData {
  id: number;
  userId: string;
  notificationId: number;
  read: boolean;
  readAt: string | null;
  createdAt: string;
  notification: NotificationData;
}

export const notificationsAPI = {
  list: async (params?: { limit?: number; offset?: number; unread_only?: boolean }) => {
    const response = await api.get("/api/v1/notifications", { params });
    return {
      data: unwrapResponse<UserNotificationData[]>(response.data),
      total: (response.data as { total?: number }).total ?? 0,
    };
  },

  getUnreadCount: async (): Promise<number> => {
    const response = await api.get("/api/v1/notifications/unread-count");
    const data = unwrapResponse<{ count: number }>(response.data);
    return data.count;
  },

  markAsRead: async (notificationId: number): Promise<void> => {
    await api.patch(`/api/v1/notifications/${notificationId}/read`);
  },

  markAllAsRead: async (): Promise<number> => {
    const response = await api.patch("/api/v1/notifications/read-all");
    const data = unwrapResponse<{ count: number }>(response.data);
    return data.count;
  },

  getStreamUrl: (): string => {
    const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";
    return `${baseURL}/api/v1/notifications/stream`;
  },
};
