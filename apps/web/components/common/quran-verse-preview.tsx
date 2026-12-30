"use client";

import React from "react";
import { BookOpen } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function QuranVersePreview() {
  const { dict } = useApp();

  return (
    <Card className="relative overflow-hidden p-6 sm:p-8">
      <div className="geometric-pattern pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-brand dark:text-gold">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>{dict.sections.dailyVerseHeading}</span>
          </div>
          <Badge variant="neutral">{dict.sections.upcomingBadge}</Badge>
        </div>

        <div className="rounded-xl border border-dashed border-gold/40 bg-background/70 px-5 py-7 text-center">
          <p className="text-sm font-semibold text-foreground">
            {dict.sections.emptyDailyVerseTitle}
          </p>
          <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-muted-foreground">
            {dict.sections.emptyDailyVerseDescription}
          </p>
        </div>
      </div>
    </Card>
  );
}
