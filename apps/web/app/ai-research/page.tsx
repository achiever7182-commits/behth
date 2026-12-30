"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { ModulePlaceholder } from "@/components/common/module-placeholder";
import { Card } from "@/components/ui/card";

function AiResearchContent() {
  const { dict } = useApp();
  const params = useSearchParams();
  const verseKey = params.get("verseKey");
  const verseId = params.get("verseId");

  return (
    <div className="space-y-4">
      {verseKey && (
        <Card className="border-gold/40 bg-gold/10 p-4 text-sm text-foreground">
          <p className="font-semibold text-emerald-brand dark:text-gold">
            Selected Ayah for Future AI Research: Quran {verseKey}
          </p>
          {verseId && (
            <p className="mt-1 text-xs text-muted-foreground">
              Stable Verse Identifier: <code>{verseId}</code> (ready for Phase 04 RAG integration).
            </p>
          )}
        </Card>
      )}
      <ModulePlaceholder
        title={dict.modules.aiResearch.title}
        description={dict.modules.aiResearch.fullDescription}
        plannedItems={dict.modules.aiResearch.plannedItems}
        icon={<Sparkles className="h-6 w-6" aria-hidden="true" />}
      />
    </div>
  );
}

export default function AiResearchPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-muted" />}>
      <AiResearchContent />
    </Suspense>
  );
}
