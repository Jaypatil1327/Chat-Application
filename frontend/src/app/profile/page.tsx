"use client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { apiGet, apiPatch, createBrowserApiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { SignedIn, SignedOut, useAuth } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Hash, Save, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const optionalText = z
  .string()
  .transform((value) => value.trim())
  .transform((value) => (value === "" ? undefined : value))
  .optional();

const ProfileSchema = z.object({
  displayName: optionalText,
  handle: optionalText,
  bio: optionalText,
  avatarUrl: optionalText,
});

type ProfileFormValues = z.infer<typeof ProfileSchema>;

type UserResponse = {
  id: number;
  clerkUserId: string;
  displayName: string | null;
  email: string | null;
  handle: string | null;
  avatarUrl: string | null;
  bio: string | null;
};

function ProfilePage() {
  const { getToken } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [myId, setMyId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const apiClient = useMemo(() => createBrowserApiClient(getToken), [getToken]);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      displayName: "",
      handle: "",
      bio: "",
      avatarUrl: "",
    },
  });

  async function onSubmit(values: ProfileFormValues) {
    try {
      setIsSaving(true);

      const payload: Record<string, string> = {};

      if (values.displayName) payload.displayName = values.displayName;
      if (values.handle) payload.handle = values.handle;
      if (values.bio) payload.bio = values.bio;
      if (values.avatarUrl) payload.avatarUrl = values.avatarUrl;

      const apiResponse = await apiPatch<Record<string, string>, UserResponse>(
        apiClient,
        "/api/me",
        payload
      );

      form.reset({
        displayName: apiResponse.displayName ?? "",
        handle: apiResponse.handle ?? "",
        bio: apiResponse.bio ?? "",
        avatarUrl: apiResponse.avatarUrl ?? "",
      });

      toast.success("Profile updated successfully", {
        description: "Your changes have been saved!",
      });
    } catch (e: any) {
      const msg =
        e?.response?.data?.error?.message ?? "Failed to update profile";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      try {
        setIsLoading(true);

        const getUserInfo = await apiGet<UserResponse>(apiClient, "/api/me");

        if (!isMounted) return;

        setMyId(Number(getUserInfo.id));
        form.reset({
          displayName: getUserInfo.displayName ?? "",
          handle: getUserInfo.handle ?? "",
          bio: getUserInfo.bio ?? "",
          avatarUrl: getUserInfo.avatarUrl ?? "",
        });
      } catch (err) {
        console.log(err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [apiClient, form]);

  const displayNameValue = form.watch("displayName");
  const handleValue = form.watch("handle");
  const avatarUrlValue = form.watch("avatarUrl");

  const initials = (displayNameValue || handleValue || "U")
    .trim()
    .slice(0, 2)
    .toUpperCase();

  async function copyUserId() {
    if (myId === null) return;
    try {
      await navigator.clipboard.writeText(String(myId));
      setCopied(true);
      toast.success(`Copied User ID #${myId} to clipboard!`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  return (
    <>
      <SignedOut>
        <div className="py-12 text-center text-sm text-muted-foreground">
          Please sign in to manage your CatchUp profile.
        </div>
      </SignedOut>
      <SignedIn>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              <User className="h-7 w-7 text-primary" />
              Profile Settings
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your public identity and share your User ID with friends.
            </p>
          </div>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="pb-5">
              <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                <Avatar className="h-20 w-20 border-2 border-border shadow-xs">
                  {avatarUrlValue && (
                    <AvatarImage
                      src={avatarUrlValue}
                      alt={displayNameValue ?? ""}
                    />
                  )}
                  <AvatarFallback className="bg-secondary text-lg font-bold text-foreground">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 space-y-2">
                  <CardTitle className="text-2xl font-bold text-foreground">
                    {displayNameValue || "Your display name"}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    {myId !== null && (
                      <button
                        type="button"
                        onClick={copyUserId}
                        title="Click to copy your User ID"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/80 px-3 py-1 font-mono text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
                      >
                        <Hash className="h-3 w-3 text-primary" />
                        <span>User ID: #{myId}</span>
                        {copied ? (
                          <Check className="ml-0.5 h-3 w-3 text-primary" />
                        ) : (
                          <Copy className="ml-0.5 h-3 w-3 text-muted-foreground" />
                        )}
                      </button>
                    )}
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium",
                        handleValue
                          ? "bg-primary/15 text-primary ring-1 ring-primary/25"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {handleValue ? `@${handleValue}` : "@handle"}
                    </span>
                  </div>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border/60 pb-4">
              <CardTitle className="text-base font-semibold text-foreground">
                Edit Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-5">
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-5"
              >
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <label
                      htmlFor="displayName"
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      Display Name
                    </label>
                    <Input
                      id="displayName"
                      placeholder="Alex Morgan"
                      {...form.register("displayName")}
                      disabled={isLoading || isSaving}
                      className="border-border bg-background/70 text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="handle"
                      className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                    >
                      Handle
                    </label>
                    <Input
                      id="handle"
                      placeholder="alex"
                      {...form.register("handle")}
                      disabled={isLoading || isSaving}
                      className="border-border bg-background/70 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="bio"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Bio
                  </label>
                  <Textarea
                    id="bio"
                    rows={4}
                    placeholder="Tell others a little about yourself..."
                    {...form.register("bio")}
                    disabled={isLoading || isSaving}
                    className="border-border bg-background/70 text-sm"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="avatarUrl"
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    Avatar URL
                  </label>
                  <Input
                    id="avatarUrl"
                    placeholder="https://example.com/avatar.png"
                    {...form.register("avatarUrl")}
                    disabled={isLoading || isSaving}
                    className="border-border bg-background/70 text-sm"
                  />
                </div>

                <CardFooter className="flex justify-end border-t border-border/60 px-0 pt-5">
                  <Button
                    type="submit"
                    disabled={isLoading || isSaving}
                    className="rounded-xl bg-primary px-5 text-primary-foreground shadow-sm hover:bg-primary/90"
                  >
                    <Save className="mr-2 h-4 w-4" />
                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </CardFooter>
              </form>
            </CardContent>
          </Card>
        </div>
      </SignedIn>
    </>
  );
}

export default ProfilePage;
