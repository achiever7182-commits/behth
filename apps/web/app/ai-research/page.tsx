import { Suspense } from "react";
import { AiResearchAssistant } from "@/components/research/ai-research-assistant";

export default function AiResearchPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
      <AiResearchAssistant />
    </Suspense>
  );
}
