"use client";

import { Bell } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useNotifications } from "./notification-provider";
import { NotificationPanel } from "./notification-panel";

export function NotificationBell() {
  const { unreadCount } = useNotifications();

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#FD0544] text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            aria-label="Notificações"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-500 px-1 text-[11px] font-bold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          sideOffset={8}
          className="w-80 border-0 bg-transparent p-0 shadow-none"
        >
          <NotificationPanel />
        </PopoverContent>
      </Popover>
    </div>
  );
}
