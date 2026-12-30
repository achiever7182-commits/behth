"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  CheckCircle2,
  Info,
  Loader2,
  Scale,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { HadithItem } from "@islamic-ai/shared-types";
import { extractSanad } from "@/lib/hadith/sanad";
import { analyzeAuthenticity } from "@/lib/hadith/authenticity-reasons";
import { runSanadCheck, type SanadCheckReport } from "@/lib/hadith/sanad-checker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface SanadPanelProps {
  hadith: HadithItem;
  report?: SanadCheckReport | null;
  onReportReady?: (report: SanadCheckReport) => void;
  onClose: () => void;
}

export function SanadPanel({ hadith, report, onReportReady, onClose }: SanadPanelProps) {
  const parsed = useMemo(() => extractSanad(hadith.arabicText), [hadith.arabicText]);
  const analysis = useMemo(
    () =>
      analyzeAuthenticity({
        arabicText: hadith.arabicText,
        scholarlyGrades: hadith.scholarlyGrades,
        sanadReport: report,
      }),
    [hadith.arabicText, hadith.scholarlyGrades, report],
  );
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheckSanad = async () => {
    if (!hadith.arabicText) {
      setError("Arabic text is unavailable for this Hadith.");
      return;
    }
    setError(null);
    setChecking(true);
    setProgress("Starting scan...");
    try {
      const result = await runSanadCheck({
        arabicText: hadith.arabicText,
        excludeCollectionId: hadith.collectionId,
        excludeHadithNumber: hadith.hadithNumber,
        maxMatches: 5,
        onProgress: (name, completed, total) => {
          setProgress(`${name} (${completed}/${total})`);
        },
      });
      onReportReady?.(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sanad check failed.");
    } finally {
      setChecking(false);
      setProgress(null);
    }
  };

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

      {/* Prominent Sanad Checker Action */}
      <div className="mt-4 space-y-2.5">
        <Button
          type="button"
          size="sm"
          onClick={() => void handleCheckSanad()}
          disabled={checking || !hadith.arabicText}
          className="w-full"
        >
          {checking ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Checking {progress ?? "..."}</span>
            </>
          ) : (
            <>
              <Search className="h-3.5 w-3.5" />
              <span>{report ? "Re-check Sanad Across 6 Books" : "Sanad Checker (Verify Existence)"}</span>
            </>
          )}
        </Button>

        {error && (
          <p className="rounded-lg border border-red-300/50 bg-red-500/10 p-2 text-[11px] text-red-700 dark:text-red-300">
            {error}
          </p>
        )}

        {report && (
          <div className="space-y-2 rounded-xl border border-emerald-brand/30 bg-emerald-brand/5 p-3 dark:border-gold/30 dark:bg-gold/5">
            <div className="flex items-start gap-2 text-xs font-semibold text-emerald-brand dark:text-gold">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{report.summaryLabel}</span>
            </div>
            <p className="text-[10px] text-muted-foreground">
              Scanned {report.totalHadithsScanned.toLocaleString()} Hadiths across{" "}
              {report.checkedCollections} canonical collections.
            </p>
            {report.matches.length > 0 && (
              <ul className="space-y-1.5 pt-1">
                {report.matches.slice(0, 3).map((m) => (
                  <li
                    key={`${m.collectionId}-${m.hadithNumber}`}
                    className="rounded-lg border border-border/60 bg-background/80 p-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {m.collectionName} #{m.hadithNumber}
                      </span>
                      <Badge variant={m.isSahihCollection ? "success" : "neutral"} className="text-[9px]">
                        {m.combinedScore}% match
                      </Badge>
                    </div>
                    {m.scholarlyGrades[0] && (
                      <p className="mt-1 text-[10px] text-emerald-brand dark:text-gold">
                        {m.scholarlyGrades[0].scholarName}: {m.scholarlyGrades[0].grade}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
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

        {/* Why Authentic / Weak / Unverified Explanation */}
        <div
          className={`rounded-xl border p-3 ${
            analysis.severity === "rejected"
              ? "border-red-300/60 bg-red-500/5"
              : analysis.severity === "weak"
                ? "border-amber-300/60 bg-amber-500/5"
                : analysis.severity === "authentic"
                  ? "border-emerald-brand/25 bg-emerald-brand/5 dark:border-gold/25 dark:bg-gold/5"
                  : "border-border bg-muted/30"
          }`}
        >
          <p className="text-[11px] font-semibold text-foreground">{analysis.headline}</p>
          <ul className="mt-2 space-y-2">
            {analysis.reasons.map((r, idx) => (
              <li key={`${r.kind}-${idx}`} className="text-[11px] leading-relaxed">
                <span className="font-semibold text-foreground">{r.title}: </span>
                <span className="text-muted-foreground">{r.explanation}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Source Grade Summary */}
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

      {/* Transparency Notice & Full Lab Link */}
      <div className="mt-4 space-y-2.5 border-t border-border/60 pt-3">
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
          <span>
            Automated cross-collection match &amp; textual segmentation. Not a formal Jarh wa
            Ta&apos;dil authentication verdict.
          </span>
        </p>
        <Link
          href={`/hadith-checker?collection=${encodeURIComponent(hadith.collectionId)}&hadith=${hadith.hadithNumber}`}
          className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-gold/35 bg-gold/10 text-[11px] font-semibold text-emerald-brand hover:bg-gold/20 dark:text-gold"
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open in Authentication Lab</span>
        </Link>
      </div>
    </Card>
  );
}
