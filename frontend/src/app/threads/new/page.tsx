"use client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiGet, createBrowserApiClient } from "@/lib/api-client";
import { Category, ThreadDetail } from "@/types/thread";
import { useAuth } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, PlusCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const NewThreadSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters"),
  body: z.string().trim().min(15, "Description must be at least 15 characters"),
  categorySlug: z.string().trim().min(1, "Category is required"),
});

type NewThreadFormValues = z.infer<typeof NewThreadSchema>;

function NewThreadsPage() {
  const { getToken } = useAuth();
  const router = useRouter();

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<NewThreadFormValues>({
    resolver: zodResolver(NewThreadSchema),
    defaultValues: {
      title: "",
      body: "",
      categorySlug: "",
    },
  });

  useEffect(() => {
    let isMounted = true;

    async function load() {
      setIsLoading(true);

      try {
        const extractCats = await apiGet<Category[]>(
          apiClient,
          "/api/threads/categories"
        );

        if (!isMounted) return;

        setCategories(extractCats);

        if (extractCats.length > 0) {
          form.setValue("categorySlug", extractCats[0]?.slug);
        }
      } catch (e) {
        console.log(e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    load();

    return () => {
      isMounted = false;
    };
  }, [apiClient, form]);

  async function onThreadSubmit(values: NewThreadFormValues) {
    try {
      setIsSubmitting(true);
      const response = await apiClient.post("/api/threads/threads", {
        title: values.title,
        body: values.body,
        categorySlug: values.categorySlug,
      });

      const created = response?.data?.data as ThreadDetail;

      toast.success("Thread published!", {
        description: "Your new discussion is now live on CatchUp.",
      });

      router.push(created?.id ? `/threads/${created.id}` : "/");
    } catch (e: any) {
      const msg =
        e?.response?.data?.error?.message ?? "Failed to publish thread";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Button
        variant="ghost"
        onClick={() => router.push("/")}
        className="w-fit rounded-full border border-border bg-card px-4 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-3.5 w-3.5" />
        Back to threads
      </Button>

      <div className="space-y-1">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          <PlusCircle className="h-7 w-7 text-primary" />
          Start a New Thread
        </h1>
        <p className="text-sm text-muted-foreground">
          Share a question, insight, or topic with the CatchUp community.
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="border-b border-border/60 pb-4">
          <CardTitle className="text-base font-semibold text-foreground">
            Thread Details
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-5">
          <form
            onSubmit={form.handleSubmit(onThreadSubmit)}
            className="space-y-5"
          >
            <div className="space-y-2">
              <label
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                htmlFor="title"
              >
                Thread Title
              </label>
              <Input
                id="title"
                placeholder="Give your thread a clear, descriptive title..."
                {...form.register("title")}
                disabled={isLoading || isSubmitting}
                className="border-border bg-background/70 text-sm"
              />
              {form.formState.errors.title && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.title.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                htmlFor="categorySlug"
              >
                Category
              </label>
              <select
                id="categorySlug"
                {...form.register("categorySlug")}
                disabled={isLoading || isSubmitting}
                className="h-10 w-full rounded-md border border-border bg-background/70 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                {categories.map((category) => (
                  <option
                    value={category.slug}
                    id={category.slug}
                    key={category.slug}
                    className="bg-card text-foreground"
                  >
                    {category.name}
                  </option>
                ))}
              </select>
              {form.formState.errors.categorySlug && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.categorySlug.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label
                className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                htmlFor="body"
              >
                Description
              </label>
              <Textarea
                id="body"
                rows={7}
                placeholder="Write the details of your discussion..."
                disabled={isLoading || isSubmitting}
                className="border-border bg-background/70 text-sm"
                {...form.register("body")}
              />
              {form.formState.errors.body && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.body.message}
                </p>
              )}
            </div>

            <CardFooter className="flex justify-end gap-2 border-t border-border/60 px-0 pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/")}
                disabled={isSubmitting}
                className="rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-primary px-5 text-primary-foreground shadow-sm hover:bg-primary/90"
              >
                {isSubmitting ? "Publishing..." : "Publish Thread"}
              </Button>
            </CardFooter>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default NewThreadsPage;
