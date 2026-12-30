"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function ResearchPreview() {
  const { dict } = useApp();

  const principles = [
    dict.sections.researchPrinciple1,
    dict.sections.researchPrinciple2,
    dict.sections.researchPrinciple3,
  ];

  return (
    <Card className="relative overflow-hidden border-emerald-brand/25 bg-emerald-brand text-ivory p-6 sm:p-8 dark:border-gold/25 dark:bg-emerald-deep">
      <div className="geometric-pattern pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <Badge className="border-gold/40 bg-gold/15 text-gold">{dict.sections.upcomingBadge}</Badge>
          <h3 className="mt-4 flex items-center gap-2 text-xl font-semibold tracking-tight text-ivory sm:text-2xl">
            <Sparkles className="h-5 w-5 text-gold shrink-0" aria-hidden="true" />
            <span>{dict.sections.researchPreviewTitle}</span>
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-ivory/80">
            {dict.sections.researchPreviewDescription}
          </p>
          <Link
            href="/ai-research"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-gold px-4 text-xs font-semibold text-emerald-deep transition-colors hover:bg-gold/90"
          >
            <span>{dict.sections.researchPreviewCta}</span>
            <ArrowRight className="h-3.5 w-3.5 rtl:scale-x-[-1]" aria-hidden="true" />
          </Link>
        </div>

        <ul className="space-y-3 lg:col-span-5">
          {principles.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-gold/20 bg-emerald-deep/60 p-3.5 text-xs leading-relaxed text-ivory/90"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
