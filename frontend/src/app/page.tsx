import ThreadsHomePage from "@/components/threads/threads-home";
import { Suspense } from "react";

export default function ThreadsPage() {
  return (
    <div className="flex w-full flex-1 flex-col">
      <Suspense fallback={<div className="p-4 text-center text-muted-foreground">Loading threads...</div>}>
        <ThreadsHomePage />
      </Suspense>
    </div>
  );
}
