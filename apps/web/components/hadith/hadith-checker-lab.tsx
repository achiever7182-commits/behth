"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDown,
  BookOpen,
  CheckCircle2,
  Loader2,
  Scale,
  Search,
  ShieldCheck,
} from "lucide-react";
import { hadithApi } from "@/lib/api/hadith";
import { extractSanad } from "@/lib/hadith/sanad";
import { analyzeAuthenticity } from "@/lib/hadith/authenticity-reasons";
import { runSanadCheck, type SanadCheckReport } from "@/lib/hadith/sanad-checker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function HadithCheckerLab() {
  const searchParams = useSearchParams();
  const initialCollection = searchParams.get("collection");
  const initialHadithNum = Number(searchParams.get("hadith")) || 0;

  const [arabicInput, setArabicInput] = useState("");
  const [excludeCollection, setExcludeCollection] = useState<string | undefined>(
    initialCollection || undefined,
  );
  const [excludeHadithNumber, setExcludeHadithNumber] = useState<number | undefined>(
    initialHadithNum || undefined,
  );
  const [loadingSource, setLoadingSource] = useState(false);

  const [checking, setChecking] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [report, setReport] = useState<SanadCheckReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  // If user navigated from Hadith Explorer via ?collection=...&hadith=..., auto-load verbatim text
  useEffect(() => {
    if (!initialCollection || !initialHadithNum) return;
    let mounted = true;
    setLoadingSource(true);
    hadithApi
      .getHadithByNumber(initialCollection, initialHadithNum, "English")
      .then((item) => {
        if (!mounted || !item?.arabicText) return;
        setArabicInput(item.arabicText);
        setExcludeCollection(initialCollection);
        setExcludeHadithNumber(initialHadithNum);
      })
      .finally(() => {
        if (mounted) setLoadingSource(false);
      });
    return () => {
      mounted = false;
    };
  }, [initialCollection, initialHadithNum]);

  const parsedSanad = useMemo(() => extractSanad(arabicInput), [arabicInput]);
  const analysis = useMemo(
    () =>
      report
        ? analyzeAuthenticity({
            arabicText: arabicInput,
            scholarlyGrades: [],
            sanadReport: report,
          })
        : null,
    [arabicInput, report],
  );

  const handleRunCheck = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = arabicInput.trim();
    if (!cleaned) {
      setError("Please paste an Arabic Hadith or Sanad to check.");
      return;
    }

    setError(null);
    setChecking(true);
    setReport(null);
    setProgressText("Preparing canonical collections...");
    try {
      const result = await runSanadCheck({
        arabicText: cleaned,
        excludeCollectionId: excludeCollection,
        excludeHadithNumber,
        onProgress: (name, completed, total) => {
          setProgressText(`Scanning ${name} (${completed}/${total})...`);
        },
      });
      setReport(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to run cross-collection Sanad check.");
    } finally {
      setChecking(false);
      setProgressText(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">
              <ShieldCheck className="me-1 h-3 w-3" aria-hidden="true" />
              Hadith Authentication Lab
            </Badge>
            <Badge variant="neutral">Cross-Collection Sanad Checker</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Sanad &amp; Narration Checker
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Check whether an Arabic Sanad or Hadith already appears in the six canonical
            collections (Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa&apos;i, Ibn Majah) and review
            any recorded source scholarly grades.
          </p>
        </div>

        <Link
          href="/hadith"
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/70 sm:self-auto"
        >
          <BookOpen className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          <span>Hadith Explorer</span>
        </Link>
      </div>

      {/* Input Form */}
      <Card className="p-5 sm:p-6">
        <form onSubmit={handleRunCheck} className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="sanad-input" className="text-sm font-semibold text-foreground">
              Arabic Hadith / Sanad Text
            </label>
            {loadingSource && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" /> Loading Hadith...
              </span>
            )}
          </div>

          <textarea
            id="sanad-input"
            dir="rtl"
            lang="ar"
            rows={4}
            value={arabicInput}
            onChange={(e) => setArabicInput(e.target.value)}
            placeholder="الصق نص الحديث أو السند بالعربية هنا للتحقق من وجوده في الكتب الستة..."
            className="w-full rounded-xl border border-input bg-background p-4 font-arabic text-xl leading-[2] text-foreground placeholder:font-sans placeholder:text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <AlertTriangle className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              Automated corroboration against source metadata — not a substitute for qualified
              hadith scholarship.
            </p>
            <Button type="submit" disabled={checking}>
              {checking ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>{progressText || "Checking..."}</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span>Check Sanad</span>
                </>
              )}
            </Button>
          </div>

          {error && (
            <p className="rounded-lg border border-red-300/50 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </p>
          )}
        </form>
      </Card>

      {/* Live Preview of Extracted Chain + Results */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Extracted Sanad Timeline */}
        <Card className="lg:col-span-4 p-5 self-start">
          <h2 className="text-sm font-semibold text-foreground">Extracted Sanad Preview</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Heuristic chain split from classical transmission markers.
          </p>

          {parsedSanad.hasChain ? (
            <ol className="mt-4 space-y-2" dir="rtl" lang="ar">
              {parsedSanad.segments.map((seg, idx) => (
                <li key={`${seg.marker}-${idx}`}>
                  <div className="rounded-xl border border-border/70 bg-muted/35 px-3 py-2">
                    <span className="font-arabic text-[11px] font-semibold text-emerald-brand dark:text-gold">
                      {seg.marker}
                    </span>
                    <p className="font-arabic text-base leading-relaxed text-foreground">
                      {seg.narrator}
                    </p>
                  </div>
                  {idx < parsedSanad.segments.length - 1 && (
                    <div className="flex justify-center py-0.5 text-gold/70">
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-xs text-muted-foreground">
              Enter an Arabic Hadith containing transmission markers (e.g. حَدَّثَنَا, عَنْ) to
              preview the chain.
            </p>
          )}
        </Card>

        {/* Cross-Collection Match Results */}
        <div className="lg:col-span-8 space-y-4">
          {report ? (
            <>
              <Card
                className={`p-5 ${
                  report.summaryStatus === "corroborated_sahih" ||
                  report.summaryStatus === "corroborated_graded"
                    ? "border-emerald-brand/40 bg-emerald-brand/5 dark:border-gold/40 dark:bg-gold/5"
                    : "border-border"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <CheckCircle2 className="h-4 w-4 text-emerald-brand dark:text-gold" />
                      <span>{report.summaryLabel}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Scanned {report.totalHadithsScanned.toLocaleString()} Hadiths across{" "}
                      {report.checkedCollections} canonical collections.
                    </p>
                  </div>
                  {report.primaryGradeBadge && (
                    <Badge variant="success">{report.primaryGradeBadge}</Badge>
                  )}
                </div>
              </Card>

              {analysis && (
                <Card
                  className={`p-5 ${
                    analysis.severity === "rejected"
                      ? "border-red-300/60 bg-red-500/5"
                      : analysis.severity === "weak"
                        ? "border-amber-300/60 bg-amber-500/5"
                        : analysis.severity === "authentic"
                          ? "border-emerald-brand/30 bg-emerald-brand/5 dark:border-gold/30 dark:bg-gold/5"
                          : "border-border"
                  }`}
                >
                  <h3 className="text-sm font-semibold text-foreground">{analysis.headline}</h3>
                  <ul className="mt-3 space-y-2.5">
                    {analysis.reasons.map((r, idx) => (
                      <li key={`${r.kind}-${idx}`} className="text-xs leading-relaxed">
                        <span className="font-semibold text-foreground">{r.title}: </span>
                        <span className="text-muted-foreground">{r.explanation}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {report.matches.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted-foreground">
                  No strong cross-collection match crossed the overlap threshold.
                </Card>
              ) : (
                report.matches.map((m) => (
                  <Card key={`${m.collectionId}-${m.hadithNumber}`} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="gold">{m.collectionName}</Badge>
                        <Badge variant="neutral">Hadith #{m.hadithNumber}</Badge>
                        {m.isSahihCollection && (
                          <Badge variant="success">Sahih Source Collection</Badge>
                        )}
                      </div>
                      <Badge variant="neutral">
                        {m.combinedScore}% match (Sanad {m.sanadScore}% · Matn {m.matnScore}%)
                      </Badge>
                    </div>

                    {m.scholarlyGrades.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Scale className="h-3.5 w-3.5 text-emerald-brand dark:text-gold" />
                        {m.scholarlyGrades.map((g, idx) => (
                          <Badge key={`${g.scholarName}-${idx}`} variant="success">
                            {g.scholarName}: {g.grade}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-lg leading-[2.1] text-foreground"
                    >
                      {m.arabicText}
                    </p>

                    {m.sharedTokens.length > 0 && (
                      <p className="text-[11px] text-muted-foreground" dir="rtl">
                        <span dir="ltr" className="font-sans font-medium text-foreground">
                          Shared terms:{" "}
                        </span>
                        {m.sharedTokens.join(" · ")}
                      </p>
                    )}
                  </Card>
                ))
              )}
            </>
          ) : (
            <Card className="flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
              <ShieldCheck className="h-8 w-8 text-gold" />
              <p className="mt-3 text-sm font-semibold text-foreground">
                Ready to check across al-Kutub al-Sittah
              </p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Click <strong>Check Sanad</strong> to scan Sahih al-Bukhari, Sahih Muslim, Sunan
                Abi Dawud, Jami&apos; at-Tirmidhi, Sunan an-Nasa&apos;i, and Sunan Ibn Majah for
                matching chains and recorded scholarly grades.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
