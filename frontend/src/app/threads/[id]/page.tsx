"use client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { apiGet, createBrowserApiClient } from "@/lib/api-client";
import { Comment, MeResponse, ThreadDetail } from "@/types/thread";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, MessageCircle, ThumbsUp, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function ThreadsDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const router = useRouter();
  const { getToken, userId } = useAuth();

  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [myHandle, setMyHandle] = useState<string | null>(null);

  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [commentBeingDeletedId, setCommentBeingDeletedId] = useState<
    number | null
  >(null);

  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isTogglingLike, setIsTogglingLike] = useState(false);

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setLoading(true);

      try {
        const [extractThreadDetails, extractCommentsList] = await Promise.all([
          apiGet<ThreadDetail>(apiClient, `/api/threads/threads/${id}`),
          apiGet<Comment[]>(apiClient, `/api/threads/threads/${id}/replies`),
        ]);

        if (!isMounted) return;

        setThread(extractThreadDetails);
        setLikeCount(extractThreadDetails?.likeCount);
        setIsLiked(extractThreadDetails?.viewerHasLikedThisPostOrNot);
        setComments(extractCommentsList);

        if (userId) {
          try {
            const me = await apiGet<MeResponse>(apiClient, "/api/me");
            if (!isMounted) return;
            setMyHandle(me?.handle ?? null);
          } catch {
            if (!isMounted) return;
            setMyHandle(null);
          }
        }
      } catch (e) {
        console.log(e);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (Number.isFinite(id)) {
      load();
    }

    return () => {
      isMounted = false;
    };
  }, [apiClient, id, userId]);

  async function handleAddComment() {
    const trimmedComment = newComment.trim();

    if (trimmedComment.length < 2) return;

    if (!userId) {
      toast.error("Sign in required", {
        description: "Please sign in to add a comment.",
      });
      return;
    }

    try {
      setIsPostingComment(true);

      const res = await apiClient.post(`/api/threads/threads/${id}/replies`, {
        body: trimmedComment,
      });

      const created: Comment = res.data.data;
      setComments((prev) => [...prev, created]);
      setNewComment("");
      toast.success("Comment added!", {
        description: "Your reply has been posted.",
      });
    } catch (e) {
      console.log(e);
      toast.error("Could not post comment");
    } finally {
      setIsPostingComment(false);
    }
  }

  async function handleDeleteComment(currentCommentIdToBeDeleted: number) {
    const confirmed = window.confirm(
      "Delete this comment? This action cannot be undone."
    );
    if (!confirmed) return;

    if (!userId) {
      toast.error("Sign in required", {
        description: "Please sign in to manage comments.",
      });
      return;
    }

    try {
      setCommentBeingDeletedId(currentCommentIdToBeDeleted);
      await apiClient.delete(
        `/api/threads/replies/${currentCommentIdToBeDeleted}`
      );
      setComments((prev) =>
        prev.filter((cmt) => cmt.id !== currentCommentIdToBeDeleted)
      );

      toast.success("Comment deleted");
    } catch (e) {
      console.log(e);
      toast.error("Failed to delete comment");
    } finally {
      setCommentBeingDeletedId(null);
    }
  }

  async function handleToggleLike() {
    if (!thread) return;

    if (!userId) {
      toast.error("Sign in required", {
        description: "Please sign in to like this thread.",
      });
      return;
    }

    try {
      setIsTogglingLike(true);

      if (isLiked) {
        await apiClient.delete(`/api/threads/threads/${thread.id}/like`);
        setIsLiked(false);
        setLikeCount((prev) => Math.max(0, prev - 1));
        toast.success("Like removed", {
          description: "Your upvote has been removed.",
        });
      } else {
        await apiClient.post(`/api/threads/threads/${thread.id}/like`);
        setIsLiked(true);
        setLikeCount((prev) => prev + 1);
        toast.success("Liked!", {
          description: "Your upvote has been added.",
        });
      }
    } catch (e) {
      console.log(e);
    } finally {
      setIsTogglingLike(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 py-4">
        <div className="h-9 w-36 animate-pulse rounded-full bg-secondary" />
        <Card className="border-border bg-card p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-5 w-40 rounded bg-secondary" />
            <div className="h-8 w-3/4 rounded bg-secondary" />
            <div className="h-24 w-full rounded bg-secondary/60" />
          </div>
        </Card>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          Thread not found or has been removed.
        </p>
        <Button variant="outline" onClick={() => router.push("/")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to threads
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <Button
        variant="ghost"
        onClick={() => router.push("/")}
        className="w-fit rounded-full border border-border bg-card px-4 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-3.5 w-3.5" />
        Back to threads
      </Button>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="space-y-4 pb-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge
                  variant="outline"
                  className="border-primary/30 bg-primary/10 text-[11px] font-medium text-primary"
                >
                  {thread?.category.name}
                </Badge>
                {thread?.author.handle && (
                  <span className="font-semibold text-foreground/90">
                    @{thread.author.handle}
                  </span>
                )}
                <span className="text-muted-foreground">
                  •{" "}
                  {new Date(thread.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {thread?.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {userId && (
                <Button
                  size="sm"
                  variant={isLiked ? "default" : "outline"}
                  disabled={isTogglingLike}
                  onClick={handleToggleLike}
                  className={cn(
                    "rounded-xl px-4 transition-all",
                    isLiked
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:bg-primary/90"
                      : "border-border bg-secondary/60 text-foreground hover:bg-secondary"
                  )}
                >
                  <ThumbsUp className="mr-2 h-4 w-4" />
                  {isTogglingLike
                    ? "..."
                    : likeCount > 0
                    ? `${likeCount}`
                    : "Like"}
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="border-t border-border/60 pt-5">
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90 md:text-base">
            {thread.body}
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card/80 shadow-sm">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <MessageCircle className="h-5 w-5 text-primary" />
            Comments ({comments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 pt-5">
          {comments.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No comments yet. Be the first to reply!
            </p>
          ) : (
            <div className="space-y-3.5">
              {comments.map((comment) => {
                const isCommentAuthor =
                  !!comment.author?.handle &&
                  !!myHandle &&
                  comment.author?.handle === myHandle;

                return (
                  <div
                    className="rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-border/90"
                    key={comment.id}
                  >
                    <div className="mb-2.5 flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {comment.author.handle && (
                          <span className="text-sm font-semibold text-foreground">
                            @{comment.author.handle}
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          •{" "}
                          {new Date(comment.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </div>

                      {isCommentAuthor && (
                        <Button
                          onClick={() => handleDeleteComment(comment.id)}
                          disabled={commentBeingDeletedId === comment.id}
                          variant="ghost"
                          size="sm"
                          title="Delete comment"
                          className="h-7 w-7 p-0 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                      {comment.body}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="space-y-3 border-t border-border/60 pt-5">
            <label className="block text-sm font-semibold text-foreground">
              Add your reply
            </label>
            <Textarea
              value={newComment}
              onChange={(event) => setNewComment(event.target.value)}
              rows={4}
              placeholder="Write your reply..."
              disabled={!userId || isPostingComment}
              className="rounded-xl border-border bg-background/70 text-sm"
            />
            <div className="flex justify-end">
              <Button
                onClick={handleAddComment}
                className="rounded-xl bg-primary px-5 text-primary-foreground shadow-sm hover:bg-primary/90"
                disabled={isPostingComment || !newComment.trim() || !userId}
              >
                {isPostingComment ? "Posting..." : "Post Comment"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default ThreadsDetailsPage;
