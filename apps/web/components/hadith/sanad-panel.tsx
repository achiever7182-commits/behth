"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowDown, Info, Scale, ShieldCheck, X } from "lucide-react";
import type { HadithItem } from "@islamic-ai/shared-types";
import { extractSanad } from "@/lib/hadith/sanad";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface SanadPanelProps {
  hadith: HadithItem;
  onClose: () => void;
}

export function SanadPanel({ hadith, onClose }: SanadPanelProps) {
  const parsed = useMemo(() => extractSanad(hadith.arabicText), [hadith.arabicText]);

  return (
    <Card className="flex h-full flex-col border-gold/40 bg-card p-5 shadow-editorial dark:shadow-editorial-dark">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-border/70 pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="gold">Sanad / Isnad</Badge>
            <Badge variant="neutral">#{hadith.hadithNumber}</Badge>
          </div>
          <h3 className="mt-2 text-sm font-semibold text-foreground">
            Chain of Transmission
          </h3>
          <p className="text-[11px] text-muted-foreground">
            {hadith.collectionName}
            {hadith.reference.book !== null && hadith.reference.hadith !== null
              ? ` · Book ${hadith.reference.book}, Hadith ${hadith.reference.hadith}`
              : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Sanad panel"
          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Extracted Chain Timeline */}
      <div className="mt-4 flex-1 space-y-3">
        {parsed.hasChain ? (
          <ol className="space-y-2" dir="rtl" lang="ar">
            {parsed.segments.map((seg, idx) => (
              <li key={`${seg.marker}-${idx}`} className="flex flex-col items-stretch">
                <div className="rounded-xl border border-border/70 bg-muted/35 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-arabic text-xs font-semibold text-emerald-brand dark:text-gold">
                      {seg.marker}
                    </span>
                    <span className="font-sans text-[10px] font-medium text-muted-foreground">
                      {idx + 1}
                    </span>
                  </div>
                  <p className="mt-0.5 font-arabic text-base leading-relaxed text-foreground">
                    {seg.narrator}
                  </p>
                </div>
                {idx < parsed.segments.length - 1 && (
                  <div className="flex justify-center py-0.5 text-gold/70">
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
            {hadith.arabicText ? (
              <>
                <p className="font-medium text-foreground">Raw Arabic Transmission Text</p>
                <p dir="rtl" lang="ar" className="mt-2 font-arabic text-base leading-loose text-foreground">
                  {hadith.arabicText}
                </p>
              </>
            ) : (
              <p>Arabic text is not available for this Hadith in the selected edition.</p>
            )}
          </div>
        )}

        {/* Scholarly Grade Summary */}
        {hadith.scholarlyGrades.length > 0 && (
          <div className="rounded-xl border border-emerald-brand/25 bg-emerald-brand/5 p-3 dark:border-gold/25 dark:bg-gold/5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-brand dark:text-gold">
              <Scale className="h-3.5 w-3.5" />
              <span>Source Grading</span>
            </div>
            <ul className="mt-1.5 space-y-1">
              {hadith.scholarlyGrades.map((g, idx) => (
                <li
                  key={`${g.scholarName}-${idx}`}
                  className="flex items-center justify-between gap-2 text-xs text-foreground"
                >
                  <span className="truncate">{g.scholarName}</span>
                  <Badge variant="success" className="text-[10px]">
                    {g.grade}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Transparency Notice & Checker Link */}
      <div className="mt-4 space-y-2.5 border-t border-border/60 pt-3">
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          <span>
            Automated textual segmentation of the source Arabic chain for reading clarity. Not a
            verified Jarh wa Ta&apos;dil authentication.
          </span>
        </p>
        <Link
          href="/hadith-checker"
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-gold/35 bg-gold/10 text-[11px] font-semibold text-emerald-brand hover:bg-gold/20 dark:text-gold"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open Hadith Authentication Lab</span>
        </Link>
      </div>
    </Card>
  );
}
