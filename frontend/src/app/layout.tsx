import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import Navbar from "@/components/layout/navbar";
import { NotificationCountProvider } from "@/hooks/use-notification-count";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CatchUp — Real-time Threads & Chat",
  description:
    "Discuss ideas, follow threads, and catch up with friends in real time on CatchUp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body
          className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        >
          <NotificationCountProvider>
            <div className="relative flex min-h-screen flex-col bg-background text-foreground">
              {/* Subtle ambient background glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(52,211,153,0.12),rgba(56,189,248,0.06),transparent)]"
              />
              <Navbar />
              <main className="flex flex-1 flex-col">
                <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 md:px-6 md:py-8">
                  {children}
                </div>
              </main>
            </div>
            <Toaster richColors position="bottom-right" />
          </NotificationCountProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
