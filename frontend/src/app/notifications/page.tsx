"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useNotificationCount } from "@/hooks/use-notification-count";
import { apiGet, createBrowserApiClient } from "@/lib/api-client";
import { Notification } from "@/types/notification";
import { useAuth } from "@clerk/nextjs";
import { Inbox, MessageCircle, ThumbsUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

function formatText(n: Notification) {
  const actor =
    n.actor.handle !== null && n.actor.handle !== ""
      ? `@${n.actor.handle}`
      : n.actor.displayName ?? "Someone";

  if (n.type === "REPLY_ON_THREAD") {
    return `${actor} commented on your thread`;
  }

  if (n.type === "LIKE_ON_THREAD") {
    return `${actor} liked your thread`;
  }

  return `${actor} interacted with your thread`;
}

function NotificationsPage() {
  const { getToken } = useAuth();
  const router = useRouter();

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  const { decrementUnread } = useNotificationCount();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        setIsLoading(true);

        const data = await apiGet<Notification[]>(
          apiClient,
          "/api/notifications"
        );

        if (!isMounted) return;

        setNotifications(data);
      } catch (error) {
        console.log(error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [apiClient]);

  async function openNoti(n: Notification) {
    try {
      if (!n.readAt) {
        await apiClient.post(`/api/notifications/${n.id}/read`);
        setNotifications((prev) =>
          prev.map((noti) =>
            noti.id === n.id ? { ...n, readAt: new Date().toISOString() } : n
          )
        );
        decrementUnread();
      }
    } catch (err) {
      console.log(err);
    }

    router.push(`/threads/${n.threadId}`);
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            <Inbox className="h-7 w-7 text-primary" />
            Notifications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Stay up to date with replies and likes on your threads.
          </p>
        </div>
        {unreadCount > 0 && (
          <Badge className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary ring-1 ring-primary/30">
            {unreadCount} unread
          </Badge>
        )}
      </div>

      <Card className="overflow-hidden border-border bg-card shadow-sm">
        {isLoading && (
          <CardContent className="space-y-3 p-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex animate-pulse items-center gap-3 rounded-xl bg-secondary/40 p-4"
              >
                <div className="h-9 w-9 rounded-full bg-secondary" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/2 rounded bg-secondary" />
                  <div className="h-3 w-1/3 rounded bg-secondary/70" />
                </div>
              </div>
            ))}
          </CardContent>
        )}

        {!isLoading && notifications.length === 0 && (
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
              <Inbox className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              All caught up!
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              No notifications yet. Activity on your threads will show up here.
            </p>
          </CardContent>
        )}

        {!isLoading && notifications.length > 0 && (
          <CardContent className="divide-y divide-border/60 p-0">
            {notifications.map((n) => {
              const text = formatText(n);
              const icon =
                n.type === "REPLY_ON_THREAD" ? (
                  <MessageCircle className="h-4 w-4 text-chart-2" />
                ) : (
                  <ThumbsUp className="h-4 w-4 text-primary" />
                );

              const isUnread = !n.readAt;

              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => openNoti(n)}
                  className={cn(
                    "flex w-full cursor-pointer items-start gap-4 px-5 py-4 text-left transition-colors duration-150",
                    isUnread
                      ? "bg-primary/5 hover:bg-primary/10"
                      : "hover:bg-secondary/50"
                  )}
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/70">
                    {icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                      <p
                        className={cn(
                          "text-sm",
                          isUnread
                            ? "font-semibold text-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {text}
                      </p>
                      <span
                        className={cn(
                          "shrink-0 text-xs",
                          isUnread
                            ? "font-medium text-primary"
                            : "text-muted-foreground"
                        )}
                      >
                        {new Date(n.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {n.thread.title}
                    </p>
                    {isUnread && (
                      <div className="mt-2 flex items-center gap-2">
                        <Badge
                          className="border-primary/30 bg-primary/10 text-[11px] text-primary"
                          variant="outline"
                        >
                          New
                        </Badge>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </CardContent>
        )}
      </Card>
    </div>
  );
}

export default NotificationsPage;
