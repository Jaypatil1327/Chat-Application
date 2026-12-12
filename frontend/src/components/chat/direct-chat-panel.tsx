"use client";

import { apiGet, createBrowserApiClient } from "@/lib/api-client";
import {
  ChatUser,
  DirectMessage,
  mapDirectMessage,
  mapDirectMessagesResponse,
  RawDirectMessage,
} from "@/types/chat";
import { useAuth } from "@clerk/nextjs";
import {
  ChangeEvent,
  KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type Socket } from "socket.io-client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { MessageSquare, Send, Wifi, WifiOff, X } from "lucide-react";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { toast } from "sonner";
import ImageUploadButton from "./image-upload-button";
import { cn } from "@/lib/utils";

type DirectChatPanelProps = {
  otherUserId: number;
  otherUser: ChatUser | null;
  socket: Socket | null;
  connected: boolean;
};

function DirectChatPanel(props: DirectChatPanelProps) {
  const { otherUser, otherUserId, socket, connected } = props;
  const { getToken } = useAuth();

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [typingLabel, setTypingLabel] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    messagesEndRef?.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingLabel]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);

      try {
        const res = await apiGet<DirectMessage[]>(
          apiClient,
          `/api/chat/conversations/${otherUserId}/messages`,
          {
            params: {
              limit: 100,
            },
          }
        );

        if (!isMounted) return;
        setMessages(mapDirectMessagesResponse(res));
      } catch (err) {
        console.log(err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    if (otherUserId) {
      load();
    }

    return () => {
      isMounted = false;
    };
  }, [apiClient, otherUserId]);

  useEffect(() => {
    if (!socket) return;

    function handleMessage(payload: RawDirectMessage) {
      const mapped = mapDirectMessage(payload);

      if (
        mapped.senderUserId !== otherUserId &&
        mapped.recipientUserId !== otherUserId
      ) {
        return;
      }

      setMessages((prev) => [...prev, mapped]);
    }

    function handleTyping(payload: {
      senderUserId?: number;
      receipientUserId?: number;
      isTyping?: boolean;
    }) {
      const senderId = Number(payload.senderUserId);

      if (senderId !== otherUserId) return;

      if (payload.isTyping) {
        setTypingLabel("typing...");
      } else {
        setTypingLabel(null);
      }
    }

    socket.on("dm:message", handleMessage);
    socket.on("dm:typing", handleTyping);

    return () => {
      socket.off("dm:message", handleMessage);
      socket.off("dm:typing", handleTyping);
    };
  }, [socket, otherUserId]);

  function setSendTyping(isTyping: boolean) {
    if (!socket) return;
    socket.emit("dm:typing", { recipientUserId: otherUserId, isTyping });
  }

  function handleInputChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const value = event.target.value;

    setInput(value);

    if (!socket) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    setSendTyping(true);

    typingTimeoutRef.current = setTimeout(() => {
      setSendTyping(false);
      typingTimeoutRef.current = null;
    }, 2000);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  }

  async function handleSend() {
    if (!socket || !connected) {
      toast("Not connected", {
        description: "Realtime connection is not established yet!",
      });

      return;
    }

    const body = input.trim();

    if (!body && !imageUrl) return;

    setSending(true);

    try {
      socket.emit("dm:send", {
        recipientUserId: otherUserId,
        body: body || null,
        imageUrl: imageUrl || null,
      });

      setInput("");
      setImageUrl(null);
      setSendTyping(false);
    } finally {
      setSending(false);
    }
  }

  const title =
    otherUser?.handle && otherUser?.handle !== ""
      ? `@${otherUser?.handle}`
      : otherUser?.displayName ?? `User #${otherUserId}`;

  const initials = (
    otherUser?.displayName ||
    otherUser?.handle ||
    `U${otherUserId}`
  )
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card className="flex h-full flex-col overflow-hidden border-border bg-card shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border/70 bg-card/95 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9 border border-border">
            {otherUser?.avatarUrl && (
              <AvatarImage src={otherUser.avatarUrl} alt={title} />
            )}
            <AvatarFallback className="bg-secondary text-xs font-semibold text-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-semibold text-foreground md:text-base">
                {title}
              </CardTitle>
              <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                #{otherUserId}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {typingLabel ? (
                <span className="font-medium text-primary">
                  {title} is {typingLabel}
                </span>
              ) : (
                "Direct message"
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium",
              connected
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-border bg-secondary text-muted-foreground"
            )}
          >
            {connected ? (
              <>
                <Wifi className="h-3 w-3" />
                Live
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3" />
                Reconnecting
              </>
            )}
          </span>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 overflow-y-auto bg-background/50 p-4 md:p-5">
        {isLoading && (
          <div className="flex h-full items-center justify-center py-8">
            <p className="text-xs text-muted-foreground">Loading messages...</p>
          </div>
        )}

        {!isLoading && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-secondary/70 text-primary">
              <MessageSquare className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Say hello to {title}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Send a message or image below to start your conversation.
            </p>
          </div>
        )}

        {!isLoading &&
          messages.map((msg) => {
            const isOther = msg.senderUserId === otherUserId;
            const label = isOther ? title : "You";

            const time = new Date(msg.createdAt).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                className={cn(
                  "flex gap-2 text-xs",
                  isOther ? "justify-start" : "justify-end"
                )}
                key={msg.id}
              >
                <div
                  className={cn(
                    "flex max-w-[78%] flex-col md:max-w-md",
                    isOther ? "items-start" : "items-end"
                  )}
                >
                  <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
                    <span className="font-medium">{label}</span>
                    <span>•</span>
                    <span>{time}</span>
                  </div>

                  {msg?.body && (
                    <div
                      className={cn(
                        "rounded-2xl px-4 py-2.5 shadow-xs transition-colors",
                        isOther
                          ? "rounded-tl-sm border border-border bg-secondary text-foreground"
                          : "rounded-tr-sm bg-primary text-primary-foreground"
                      )}
                    >
                      <p className="wrap-break-word whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.body}
                      </p>
                    </div>
                  )}

                  {msg?.imageUrl && (
                    <div className="mt-1.5 overflow-hidden rounded-xl border border-border bg-card">
                      <img
                        src={msg.imageUrl}
                        alt="attachment"
                        className="max-h-60 max-w-xs rounded-xl object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}

        {typingLabel && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tl-sm border border-border bg-secondary px-3.5 py-2 text-xs italic text-muted-foreground">
              {title} is typing...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </CardContent>

      <div className="space-y-3 border-t border-border/70 bg-card p-4">
        {imageUrl && (
          <div className="relative inline-block rounded-xl border border-border bg-background/80 p-2">
            <button
              type="button"
              onClick={() => setImageUrl(null)}
              title="Remove image"
              className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90"
            >
              <X className="h-3 w-3" />
            </button>
            <img
              src={imageUrl}
              alt="pending"
              className="max-h-28 rounded-lg object-contain"
            />
          </div>
        )}

        <div className="flex items-end gap-2">
          <ImageUploadButton onImageUpload={(url) => setImageUrl(url)} />
          <Textarea
            rows={1}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={`Message ${title}... (Press Enter to send)`}
            disabled={!connected || sending}
            className="min-h-11 max-h-32 flex-1 resize-none rounded-xl border-border bg-background/80 py-2.5 text-sm"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={sending || !connected || (!input.trim() && !imageUrl)}
            className="h-11 w-11 shrink-0 rounded-xl bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default DirectChatPanel;
