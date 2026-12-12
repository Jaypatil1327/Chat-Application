"use client";

import DirectChatPanel from "@/components/chat/direct-chat-panel";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useSocket } from "@/hooks/use-socket";
import {
  apiDelete,
  apiGet,
  apiPost,
  createBrowserApiClient,
} from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { ChatUser } from "@/types/chat";
import { useAuth } from "@clerk/nextjs";
import {
  Check,
  Copy,
  Hash,
  MessageSquare,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

type MeResponse = {
  id: number;
  clerkUserId: string;
  displayName: string | null;
  handle: string | null;
  avatarUrl: string | null;
};

function getInitials(user: {
  displayName?: string | null;
  handle?: string | null;
  id?: number;
}) {
  const source = user.displayName || user.handle || `U${user.id ?? ""}`;
  return source.trim().slice(0, 2).toUpperCase();
}

function Chat() {
  const { getToken } = useAuth();
  const { connected, socket } = useSocket();

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  const [myProfile, setMyProfile] = useState<MeResponse | null>(null);
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [activeUserId, setActiveUserId] = useState<number | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [onlineUserIds, setOnlineUserIds] = useState<number[]>([]);

  // Add contact by User ID / handle state
  const [isAdding, setIsAdding] = useState(false);
  const [identifierInput, setIdentifierInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasCopiedId, setHasCopiedId] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setLoadingUsers(true);

      try {
        const [meRes, usersRes] = await Promise.all([
          apiGet<MeResponse>(apiClient, "/api/me").catch(() => null),
          apiGet<ChatUser[]>(apiClient, "/api/chat/users").catch((err) => {
            console.error("Failed to load users:", err);
            return [] as ChatUser[];
          }),
        ]);

        if (!isMounted) return;

        if (meRes) {
          setMyProfile(meRes);
        }

        const finalUsers = (usersRes || []).map((row) => ({
          id: Number(row.id),
          displayName: row.displayName ?? null,
          handle: row.handle ?? null,
          avatarUrl: row.avatarUrl ?? null,
        }));

        setUsers(finalUsers);

        if (finalUsers.length > 0 && activeUserId === null) {
          setActiveUserId(finalUsers[0].id);
        }
      } catch (err) {
        console.error("Error loading chat data:", err);
      } finally {
        if (isMounted) setLoadingUsers(false);
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [apiClient]);

  useEffect(() => {
    if (!socket) return;

    function handlePresence(payload: { onlineUserIds?: number[] }) {
      const list = payload?.onlineUserIds ?? [];
      setOnlineUserIds(list);
    }

    socket.on("presence:update", handlePresence);

    return () => {
      socket.off("presence:update", handlePresence);
    };
  }, [socket]);

  const copyMyId = async () => {
    if (!myProfile) return;
    try {
      await navigator.clipboard.writeText(String(myProfile.id));
      setHasCopiedId(true);
      toast.success(`Copied your User ID #${myProfile.id} to clipboard!`);
      setTimeout(() => setHasCopiedId(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = identifierInput.trim();
    if (!query) {
      toast.error("Please enter a User ID or @handle");
      return;
    }

    setIsSubmitting(true);
    try {
      const addedUser = await apiPost<{ identifier: string }, ChatUser>(
        apiClient,
        "/api/chat/contacts",
        { identifier: query }
      );

      const normalized: ChatUser = {
        id: Number(addedUser.id),
        displayName: addedUser.displayName ?? null,
        handle: addedUser.handle ?? null,
        avatarUrl: addedUser.avatarUrl ?? null,
      };

      setUsers((prev) => {
        const exists = prev.some((u) => u.id === normalized.id);
        if (exists) return prev;
        return [normalized, ...prev];
      });

      setActiveUserId(normalized.id);
      setIdentifierInput("");
      setIsAdding(false);

      const name =
        normalized.handle && normalized.handle !== ""
          ? `@${normalized.handle}`
          : normalized.displayName ?? `User #${normalized.id}`;

      toast.success(`Added ${name} to your contacts!`);
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ??
        err?.response?.data?.error ??
        "Failed to find or add user. Please check the User ID.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveContact = async (
    e: React.MouseEvent,
    contactUserId: number
  ) => {
    e.stopPropagation();
    try {
      await apiDelete(apiClient, `/api/chat/contacts/${contactUserId}`);
      setUsers((prev) => prev.filter((u) => u.id !== contactUserId));
      if (activeUserId === contactUserId) {
        setActiveUserId(null);
      }
      toast.success("Contact removed");
    } catch {
      toast.error("Could not remove contact");
    }
  };

  const activeUser =
    activeUserId !== null
      ? users.find((u) => u.id === activeUserId) ?? null
      : null;

  const onlineCount = users.filter((u) => onlineUserIds.includes(u.id)).length;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 md:flex-row md:gap-6">
      <aside className="w-full shrink-0 md:w-80">
        <Card className="flex h-full flex-col border-border bg-card shadow-sm md:sticky md:top-24 md:max-h-[calc(100vh-8rem)]">
          <CardHeader className="space-y-3 border-b border-border/70 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                <CardTitle className="text-base font-semibold text-foreground">
                  Direct Messages
                </CardTitle>
              </div>
              <Badge
                variant="outline"
                className="border-primary/30 bg-primary/10 text-[11px] font-medium text-primary"
              >
                {onlineCount} Online
              </Badge>
            </div>

            {/* Your User ID Card */}
            {myProfile && (
              <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/60 px-3 py-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <Hash className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Your User ID
                    </span>
                    <span className="font-mono text-sm font-bold text-foreground">
                      #{myProfile.id}
                    </span>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={copyMyId}
                  className="h-8 rounded-lg px-2.5 text-xs text-muted-foreground hover:bg-background/60 hover:text-foreground"
                >
                  {hasCopiedId ? (
                    <>
                      <Check className="mr-1 h-3.5 w-3.5 text-primary" />
                      <span className="text-[11px] font-medium text-primary">
                        Copied
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 h-3.5 w-3.5" />
                      <span className="text-[11px]">Copy ID</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Add User Trigger / Form */}
            {!isAdding ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAdding(true)}
                className="w-full justify-center gap-2 rounded-xl border-dashed border-border bg-background/40 text-xs font-medium text-foreground hover:border-primary/50 hover:bg-primary/10"
              >
                <UserPlus className="h-3.5 w-3.5 text-primary" />
                Add User by ID or @handle
              </Button>
            ) : (
              <form
                onSubmit={handleAddContact}
                className="space-y-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    Add Contact by User ID
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAdding(false);
                      setIdentifierInput("");
                    }}
                    className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex gap-1.5">
                  <Input
                    placeholder="User ID (e.g. 2) or @handle"
                    value={identifierInput}
                    onChange={(e) => setIdentifierInput(e.target.value)}
                    className="h-8 bg-background text-xs"
                    autoFocus
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSubmitting || !identifierInput.trim()}
                    className="h-8 px-3 text-xs font-semibold"
                  >
                    {isSubmitting ? "Adding..." : "Add"}
                  </Button>
                </div>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Enter another user&apos;s numeric User ID (shown above) or
                  @handle to start chatting.
                </p>
              </form>
            )}
          </CardHeader>

          <CardContent className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-3">
            {loadingUsers && (
              <div className="space-y-2 py-2">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="flex animate-pulse items-center gap-3 rounded-xl bg-secondary/40 px-3 py-2.5"
                  >
                    <div className="h-9 w-9 rounded-full bg-secondary" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-24 rounded bg-secondary" />
                      <div className="h-2.5 w-14 rounded bg-secondary" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingUsers && users.length === 0 && (
              <div className="flex flex-col items-center justify-center px-3 py-10 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-secondary/70 text-muted-foreground">
                  <Users className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-foreground">
                  No contacts added yet
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  Click <strong>&quot;Add User by ID or @handle&quot;</strong>{" "}
                  above or share your User ID (
                  <span className="font-mono font-semibold text-foreground">
                    {myProfile ? `#${myProfile.id}` : "..."}
                  </span>
                  ) to start catching up!
                </p>
              </div>
            )}

            {!loadingUsers &&
              users.map((user) => {
                const isOnline = onlineUserIds.includes(user.id);
                const isActive = activeUserId === user.id;

                const label =
                  user.handle && user.handle !== ""
                    ? `@${user.handle}`
                    : user.displayName ?? `User #${user.id}`;

                return (
                  <div
                    key={user.id}
                    onClick={() => setActiveUserId(user.id)}
                    className={cn(
                      "group relative flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-xs transition-all duration-150",
                      isActive
                        ? "bg-primary/15 text-foreground ring-1 ring-primary/35 shadow-xs"
                        : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="relative shrink-0">
                        <Avatar className="h-9 w-9 border border-border">
                          {user.avatarUrl && (
                            <AvatarImage src={user.avatarUrl} alt={label} />
                          )}
                          <AvatarFallback className="bg-secondary text-[11px] font-semibold text-foreground">
                            {getInitials(user)}
                          </AvatarFallback>
                        </Avatar>
                        <span
                          className={cn(
                            "absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-card",
                            isOnline ? "bg-emerald-400" : "bg-slate-500"
                          )}
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {label}
                          </span>
                          <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                            #{user.id}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "mt-0.5 text-[11px]",
                            isOnline
                              ? "font-medium text-primary"
                              : "text-muted-foreground"
                          )}
                        >
                          {isOnline ? "Online" : "Offline"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Remove from contacts"
                      onClick={(e) => handleRemoveContact(e, user.id)}
                      className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition-all hover:bg-destructive/15 hover:text-destructive group-hover:opacity-100"
                    >
                      <UserX className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
          </CardContent>
        </Card>
      </aside>

      <main className="min-h-[540px] flex-1 md:h-[calc(100vh-8rem)]">
        {activeUserId && activeUser ? (
          <DirectChatPanel
            otherUserId={activeUserId}
            otherUser={activeUser}
            socket={socket}
            connected={connected}
          />
        ) : (
          <Card className="flex h-full min-h-[460px] items-center justify-center border-border bg-card shadow-sm">
            <CardContent className="max-w-sm text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary/70 text-primary">
                <Users className="h-7 w-7" />
              </div>
              <p className="text-base font-semibold text-foreground">
                {users.length === 0
                  ? "Add a contact to get started"
                  : "Select a user to chat"}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {users.length === 0
                  ? "Share your User ID or enter another user's ID to start a private real-time conversation."
                  : "Choose a contact from the sidebar to open your conversation."}
              </p>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

export default Chat;
