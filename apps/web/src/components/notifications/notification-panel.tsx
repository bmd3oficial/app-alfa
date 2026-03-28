"use client";

import { useNotifications } from "./notification-provider";
import { NotificationItem } from "./notification-item";
import { ScrollArea } from "@/components/ui/scroll-area";

export function NotificationPanel() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <div className="w-80 rounded-lg border border-white/10 bg-[#1B2228] shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <h3 className="text-sm font-semibold text-white">Notificações</h3>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
          >
            Marcar todas como lidas
          </button>
        )}
      </div>
      <ScrollArea className="max-h-96">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-500">
            Nenhuma notificação
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {notifications.map((n) => (
              <NotificationItem
                key={n.id}
                notification={n}
                onMarkRead={markAsRead}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
