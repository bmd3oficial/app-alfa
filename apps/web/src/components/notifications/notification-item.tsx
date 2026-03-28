"use client";

import { FileWarning, Car, IdCard, AlertTriangle } from "lucide-react";
import type { UserNotificationData } from "@/lib/notifications";

function getIcon(type: string) {
  switch (type) {
    case "contract_expiring":
      return <FileWarning className="h-5 w-5 text-yellow-400" />;
    case "vehicle_docs_expiring":
      return <Car className="h-5 w-5 text-orange-400" />;
    case "driver_cnh_expiring":
      return <IdCard className="h-5 w-5 text-blue-400" />;
    case "incident_created":
      return <AlertTriangle className="h-5 w-5 text-red-400" />;
    default:
      return <AlertTriangle className="h-5 w-5 text-gray-400" />;
  }
}

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diffMs = now - date;
  const diffMinutes = Math.floor(diffMs / 60_000);

  if (diffMinutes < 1) return "agora";
  if (diffMinutes < 60) return `há ${diffMinutes} min`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `há ${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "há 1 dia";
  return `há ${diffDays} dias`;
}

interface NotificationItemProps {
  notification: UserNotificationData;
  onMarkRead: (notificationId: number) => void;
}

export function NotificationItem({ notification, onMarkRead }: NotificationItemProps) {
  const { read, notification: data } = notification;

  return (
    <button
      type="button"
      onClick={() => {
        if (!read) onMarkRead(notification.notificationId);
      }}
      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5 ${
        !read ? "bg-white/[0.03]" : ""
      }`}
    >
      <div className="mt-0.5 shrink-0">{getIcon(data.type)}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={`text-sm ${!read ? "font-semibold text-white" : "text-gray-300"}`}>
            {data.title}
          </span>
          {!read && (
            <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />
          )}
        </div>
        <p className="mt-0.5 text-xs text-gray-400 line-clamp-2">{data.message}</p>
        <span className="mt-1 text-[11px] text-gray-500">{timeAgo(data.createdAt)}</span>
      </div>
    </button>
  );
}
