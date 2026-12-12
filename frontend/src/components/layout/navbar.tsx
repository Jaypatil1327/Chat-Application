"use client";

import { SignedIn, SignedOut, useAuth, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "../ui/button";
import {
  Bell,
  Flame,
  Menu,
  MessageSquare,
  User,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSocket } from "@/hooks/use-socket";
import { apiGet, createBrowserApiClient } from "@/lib/api-client";
import { Notification } from "@/types/notification";
import { useNotificationCount } from "@/hooks/use-notification-count";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  const { getToken, userId } = useAuth();
  const { socket } = useSocket();

  const { unreadCount, setUnreadCount, incrementUnread } =
    useNotificationCount();

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  useEffect(() => {
    let isMounted = true;

    async function loadUnreadNotifications() {
      if (!userId) {
        if (isMounted) setUnreadCount(0);
        return;
      }

      try {
        const data = await apiGet<Notification[]>(
          apiClient,
          "/api/notifications?unreadOnly=true"
        );

        if (!isMounted) return;
        setUnreadCount(data.length);
      } catch {
        if (!isMounted) return;
      }
    }

    loadUnreadNotifications();

    return () => {
      isMounted = false;
    };
  }, [apiClient, setUnreadCount, userId]);

  useEffect(() => {
    if (!socket) return;

    const handleNewNotification = (payload: Notification) => {
      incrementUnread();

      toast("New Notification", {
        description:
          payload.type === "REPLY_ON_THREAD"
            ? `${payload.actor.handle ?? "Someone"} commented on your thread`
            : `${payload.actor.handle ?? "Someone"} liked your thread`,
      });
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [socket, incrementUnread]);

  const navItems = [
    {
      href: "/",
      label: "Threads",
      icon: Flame,
      match: (p?: string | null) =>
        p === "/" || p?.startsWith("/threads") || false,
    },
    {
      href: "/chat",
      label: "Chat",
      icon: MessageSquare,
      match: (p?: string | null) => p?.startsWith("/chat") || false,
    },
    {
      href: "/profile",
      label: "Profile",
      icon: User,
      match: (p?: string | null) => p?.startsWith("/profile") || false,
    },
  ];

  const renderNavLinks = (item: (typeof navItems)[number]) => {
    const isActive = item.match(pathname);
    const Icon = item.icon;

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileMenuOpen(false)}
        className={cn(
          "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all duration-150",
          isActive
            ? "bg-primary/15 text-primary ring-1 ring-primary/30 shadow-xs"
            : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
        )}
      >
        <Icon className="h-4 w-4" />
        <span>{item.label}</span>
      </Link>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-sidebar/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 font-bold text-lg tracking-tight text-foreground"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-linear-to-br from-primary to-chart-2 text-primary-foreground shadow-sm shadow-primary/25 transition-transform group-hover:scale-105">
              <Zap className="h-4 w-4 fill-current" />
            </span>
            <span>
              <span className="text-foreground">Catch</span>
              <span className="bg-linear-to-r from-primary to-chart-2 bg-clip-text text-transparent">
                Up
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1.5 md:flex">
            {navItems.map(renderNavLinks)}
          </nav>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <SignedIn>
            <Link href="/notifications">
              <Button
                size="icon"
                variant="ghost"
                aria-label="Notifications"
                className={cn(
                  "relative h-9 w-9 rounded-full transition-colors",
                  pathname?.startsWith("/notifications")
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground shadow-sm shadow-primary/40">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </Button>
            </Link>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
          <SignedOut>
            <Link href="/sign-in">
              <Button
                size="sm"
                className="rounded-full bg-primary px-4 text-primary-foreground hover:bg-primary/90 shadow-sm shadow-primary/25"
              >
                Sign In
              </Button>
            </Link>
          </SignedOut>

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-secondary/70 text-muted-foreground transition-colors hover:text-foreground md:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-border bg-sidebar/95 md:hidden">
          <nav className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-3">
            {navItems.map(renderNavLinks)}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Navbar;
