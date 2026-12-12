"use client";

import { apiGet, createBrowserApiClient } from "@/lib/api-client";
import { Category, ThreadSummary } from "@/types/thread";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { ArrowUpRight, Flame, Layers, Plus, Search, X } from "lucide-react";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";

function ThreadsHomePage() {
  const { getToken } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [activeCategory, setActiveCategory] = useState(
    searchParams.get("category") ?? "all"
  );

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        setIsLoading(true);

        const [extractCategories, extractThreads] = await Promise.all([
          apiGet<Category[]>(apiClient, "/api/threads/categories"),
          apiGet<ThreadSummary[]>(apiClient, "/api/threads/threads", {
            params: {
              category:
                activeCategory && activeCategory !== "all"
                  ? activeCategory
                  : undefined,
              q: search || undefined,
            },
          }),
        ]);

        if (!isMounted) return;

        setCategories(extractCategories);
        setThreads(extractThreads);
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

  async function applyFilters(
    currentCategoryVal: string,
    currentSearchVal: string
  ) {
    const params = new URLSearchParams();

    if (currentCategoryVal && currentCategoryVal !== "all") {
      params.set("category", currentCategoryVal);
    }

    if (currentSearchVal.trim()) {
      params.set("q", currentSearchVal.trim());
    }

    const queryString = params.toString();
    router.push(queryString ? `?${queryString}` : "/");

    setIsLoading(true);

    try {
      const threadsListAfterSearchAndFilter = await apiGet<ThreadSummary[]>(
        apiClient,
        "/api/threads/threads",
        {
          params: {
            category:
              currentCategoryVal && currentCategoryVal !== "all"
                ? currentCategoryVal
                : undefined,
            q: currentSearchVal.trim() || undefined,
          },
        }
      );

      setThreads(threadsListAfterSearchAndFilter);
    } catch (err) {
      console.log(err);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-6 lg:flex-row">
      <aside className="w-full shrink-0 lg:w-72">
        <Card className="border-border bg-card shadow-sm lg:sticky lg:top-24">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">
                  Categories
                </CardTitle>
              </div>
              <Link href="/threads/new">
                <Button
                  size="icon"
                  title="Create new thread"
                  className="h-8 w-8 rounded-full bg-primary text-primary-foreground shadow-sm shadow-primary/30 hover:bg-primary/90"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-1 p-3">
            <button
              type="button"
              onClick={() => {
                setActiveCategory("all");
                applyFilters("all", search);
              }}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                activeCategory === "all"
                  ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              )}
            >
              <span>All categories</span>
              {activeCategory === "all" && (
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </button>

            {categories.length === 0 && isLoading && (
              <div className="space-y-1.5 pt-1">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-9 animate-pulse rounded-xl bg-secondary/50"
                  />
                ))}
              </div>
            )}

            {categories.map((cat) => {
              const isSelected = activeCategory === cat.slug;
              return (
                <button
                  type="button"
                  key={cat.slug}
                  onClick={() => {
                    setActiveCategory(cat.slug);
                    applyFilters(cat.slug, search);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                    isSelected
                      ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                      : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                  )}
                >
                  <span className="truncate">{cat.name}</span>
                  {isSelected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </CardContent>
        </Card>
      </aside>

      <div className="flex-1 space-y-5">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-primary" />
                  <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                    Latest Threads
                  </h1>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Explore discussions across the CatchUp community.
                </p>
              </div>
              <Link href="/threads/new">
                <Button className="w-full rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:bg-primary/90 sm:w-auto">
                  <Plus className="mr-1.5 h-4 w-4" />
                  New Thread
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="h-10 rounded-xl border-border bg-background/80 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
                  placeholder="Search threads by title or keyword..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      applyFilters(activeCategory, search);
                    }
                  }}
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch("");
                      applyFilters(activeCategory, "");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button
                type="button"
                onClick={() => applyFilters(activeCategory, search)}
                className="h-10 rounded-xl bg-secondary px-5 text-foreground hover:bg-secondary/80"
              >
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3.5">
          {isLoading && (
            <div className="space-y-3.5">
              {[1, 2, 3].map((item) => (
                <Card key={item} className="border-border bg-card p-6">
                  <div className="animate-pulse space-y-3">
                    <div className="flex gap-2">
                      <div className="h-5 w-20 rounded-full bg-secondary" />
                      <div className="h-5 w-28 rounded-full bg-secondary/70" />
                    </div>
                    <div className="h-5 w-2/3 rounded bg-secondary" />
                    <div className="h-4 w-full rounded bg-secondary/60" />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!isLoading && threads.length === 0 && (
            <Card className="border-dashed border-border bg-card/60">
              <CardContent className="flex flex-col items-center justify-center py-14 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
                  <Flame className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  No threads found
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try another search or start a new discussion.
                </p>
                <Link href="/threads/new" className="mt-4">
                  <Button size="sm" className="rounded-xl">
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Create Thread
                  </Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {!isLoading &&
            threads.map((thread) => (
              <Card
                key={thread.id}
                className="group cursor-pointer border-border bg-card transition-all duration-150 hover:border-primary/45 hover:bg-card/90 hover:shadow-md hover:shadow-primary/5"
              >
                <Link href={`/threads/${thread.id}`} className="block">
                  <CardHeader className="pb-2.5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge
                            variant="outline"
                            className="border-primary/25 bg-primary/10 text-[11px] font-medium text-primary"
                          >
                            {thread.category.name}
                          </Badge>
                          {thread?.author?.handle && (
                            <span className="font-medium text-foreground/80">
                              @{thread.author.handle}
                            </span>
                          )}
                          <span className="text-muted-foreground/80">
                            •{" "}
                            {new Date(thread.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }
                            )}
                          </span>
                        </div>

                        <CardTitle className="text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                          {thread.title}
                        </CardTitle>
                      </div>
                      <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary group-hover:opacity-100" />
                    </div>
                  </CardHeader>
                  <CardContent className="pb-5">
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                      {thread.excerpt}
                    </p>
                  </CardContent>
                </Link>
              </Card>
            ))}
        </div>
      </div>
    </div>
  );
}

export default ThreadsHomePage;
