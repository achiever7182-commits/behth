import { Suspense } from "react";
import { TafseerExplorer } from "@/components/tafseer/tafseer-explorer";

export default function TafseerPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
      <TafseerExplorer />
    </Suspense>
  );
}
