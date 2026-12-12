import { SignUp } from "@clerk/nextjs";
import Link from "next/link";

export default function SignUpPage() {
  return (
    <main className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Join{" "}
            <span className="bg-linear-to-r from-primary to-chart-2 bg-clip-text text-transparent">
              CatchUp
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Create an account to start threads and message friends.
          </p>
        </div>
        <div className="flex justify-center rounded-2xl border border-border bg-card p-6 shadow-sm backdrop-blur-sm">
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            fallbackRedirectUrl="/"
          />
        </div>
        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link
            className="font-semibold text-primary hover:text-primary/90"
            href="/sign-in"
          >
            Sign In
          </Link>
        </p>
      </div>
    </main>
  );
}
