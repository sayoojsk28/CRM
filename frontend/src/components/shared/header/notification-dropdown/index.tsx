
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useTranslations } from "@/i18n";
import { BellIcon, DotIcon, XIcon } from "@/icons";
import { cn } from "@/utils";
import { Fragment, useEffect, useState } from "react";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  type Notification,
} from "@/services/userService";

export default function NotificationDropdown() {
  const t = useTranslations("header.notifications");

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getNotifications();
      setNotifications(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);

    if (open) {
      loadNotifications();
    }
  };

  const handleMarkAsRead = async (notification: Notification) => {
    if (notification.is_read) return;

    try {
      await markNotificationAsRead(notification.id);

      setNotifications((current) =>
        current.map((item) =>
          item.id === notification.id
            ? { ...item, is_read: true }
            : item
        )
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update notification."
      );
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true }))
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update notifications."
      );
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();

    const difference = Math.max(
      0,
      now.getTime() - date.getTime()
    );

    const minutes = Math.floor(difference / 60000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} min ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours} hr ago`;

    const days = Math.floor(hours / 24);

    if (days < 7) return `${days} day(s) ago`;

    return date.toLocaleDateString();
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            className="relative"
            aria-label="Toggle notifications"
          >
            {unreadCount > 0 && (
              <span className="absolute inset-e-0 -top-0.5 z-10 flex h-2 w-2 translate-x-1/2 rounded-full bg-orange-400 rtl:-inset-e-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
              </span>
            )}

            <BellIcon className="size-auto!" />
          </Button>
        }
      />

      <DropdownMenuContent
        align="end"
        sideOffset={12}
        className="w-87.5 overflow-hidden p-3 sm:w-90.25 dark:bg-[#1E2635]"
      >
        <div className="flex items-center justify-between pb-3">
          <div>
            <h5 className="text-title-sm font-semibold text-gray-800 dark:text-gray-200">
              {t("title")}
            </h5>

            <p className="text-xs text-gray-500">
              {unreadCount} unread
            </p>
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleMarkAllAsRead}
              >
                Mark all read
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setIsOpen(false)}
              aria-label="Close notifications"
            >
              <XIcon className="size-5" />
            </Button>
          </div>
        </div>

        <DropdownMenuSeparator className="my-0" />

        <ScrollArea scrollbars="vertical" className="h-96">
          <div className="flex flex-col pe-2">
            {loading && notifications.length === 0 && (
              <p className="p-6 text-center text-sm text-gray-500">
                Loading notifications...
              </p>
            )}

            {error && (
              <p className="p-4 text-center text-sm text-red-500">
                {error}
              </p>
            )}

            {!loading && !error && notifications.length === 0 && (
              <p className="p-6 text-center text-sm text-gray-500">
                No notifications yet.
              </p>
            )}

            {notifications.map((item) => (
              <Fragment key={item.id}>
                <DropdownMenuItem
                  onClick={() => handleMarkAsRead(item)}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg p-3",
                    "hover:bg-gray-100 dark:hover:bg-white/5",
                    !item.is_read && "bg-blue-50/60 dark:bg-white/5"
                  )}
                >
                  <span className="mt-1">
                    {!item.is_read && (
                      <span className="block size-2 rounded-full bg-blue-500" />
                    )}
                  </span>

                  <span className="block flex-1 text-start">
                    <span className="mb-1 block text-sm font-semibold text-gray-800 dark:text-white/90">
                      {item.title}
                    </span>

                    <span className="mb-1 block text-sm text-gray-500 dark:text-gray-400">
                      {item.message}
                    </span>

                    <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <span>Post #{item.post}</span>
                      <DotIcon className="size-2 text-gray-400" />
                      <span>{formatTime(item.created_at)}</span>
                    </span>
                  </span>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="my-0.5 bg-gray-100 last-of-type:hidden dark:bg-gray-700" />
              </Fragment>
            ))}
          </div>
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
