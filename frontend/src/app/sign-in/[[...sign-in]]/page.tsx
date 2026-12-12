import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Welcome back to{" "}
            <span className="bg-linear-to-r from-primary to-chart-2 bg-clip-text text-transparent">
              CatchUp
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in to join threads and chat in real time.
          </p>
        </div>
        <div className="flex justify-center rounded-2xl border border-border bg-card p-6 shadow-sm backdrop-blur-sm">
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-up"
            fallbackRedirectUrl="/"
          />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          New here?{" "}
          <Link
            className="font-semibold text-primary hover:text-primary/90"
            href="/sign-up"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}
