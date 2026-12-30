import { Suspense } from "react";
import { HadithCheckerLab } from "@/components/hadith/hadith-checker-lab";

export default function HadithCheckerPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
      <HadithCheckerLab />
    </Suspense>
  );
}
