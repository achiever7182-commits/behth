"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Loader2,
  ScrollText,
  Share2,
  Sparkles,
} from "lucide-react";
import type { HadithItem } from "@islamic-ai/shared-types";
import { useApp } from "@/components/providers/app-providers";
import {
  fetchDailyHadith,
  type DailyHadithSelection,
} from "@/lib/hadith/daily-hadith";
import { Button } from "@/components/ui/button";

export function DailyHadithCard() {
  const { locale } = useApp();
  const [selection, setSelection] = useState<DailyHadithSelection | null>(null);
  const [hadith, setHadith] = useState<HadithItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchDailyHadith(new Date(), locale)
      .then(({ selection: sel, hadith: item }) => {
        if (!active) return;
        setSelection(sel);
        setHadith(item);
        if (!item) {
          setError("Unable to load today's Hadith from the corpus.");
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load Daily Hadith.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [locale]);

  const buildShareText = () => {
    if (!hadith) return "";
    return [
      `${hadith.collectionName} — Hadith #${hadith.hadithNumber}`,
      hadith.sectionName ? `Chapter: ${hadith.sectionName}` : "",
      hadith.arabicText ?? "",
      hadith.translatedText ?? "",
    ]
      .filter(Boolean)
      .join("\n\n");
  };

  const handleCopy = async () => {
    const text = buildShareText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleShare = async () => {
    const text = buildShareText();
    if (!text) return;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: `${hadith?.collectionName ?? "Daily Hadith"} #${hadith?.hadithNumber ?? ""}`,
          text,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  const isSpecialOccasion = selection && selection.occasion !== "daily";
  const backdropImage = isSpecialOccasion
    ? "/images/dashboard/hero-mosque-arches.jpg"
    : "/images/dashboard/daily-hadith-rehal.jpg";
  const backdropAlt = isSpecialOccasion
    ? "Illuminated mosque arches for special Islamic occasion"
    : "Classical Islamic manuscript on a wooden rehal";

  return (
    <div className="relative overflow-hidden rounded-3xl border border-gold/35 bg-[#0A231B] shadow-editorial dark:border-border dark:shadow-editorial-dark">
      <Image
        src={backdropImage}
        alt={backdropAlt}
        fill
        loading="lazy"
        sizes="(max-width: 1280px) 100vw, 1152px"
        quality={80}
        className="object-cover object-center"
      />

      {/* Rich readable gradient overlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0A231B]/95 via-[#0E2F25]/90 to-[#103D32]/85 dark:from-[#081310]/95 dark:via-[#0D1E18]/90 dark:to-[#101713]/85"
        aria-hidden="true"
      />

      <div className="relative z-10 space-y-5 p-6 text-[#FAF8F1] sm:p-8">
        {/* Top Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FAF8F1]/15 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                isSpecialOccasion
                  ? "bg-[#B89552] text-[#0B241D]"
                  : "border border-[#D7BA7D]/45 bg-[#0A231B]/70 text-[#E5CA90]"
              }`}
            >
              {isSpecialOccasion ? (
                <Sparkles className="me-1 h-3 w-3" aria-hidden="true" />
              ) : (
                <ScrollText className="me-1 h-3 w-3" aria-hidden="true" />
              )}
              {selection?.occasionLabel ?? "Daily Hadith"}
            </span>
            {hadith && (
              <span className="rounded-full border border-[#FAF8F1]/20 bg-black/20 px-2.5 py-0.5 text-xs text-[#FAF8F1]/90">
                {hadith.collectionName}
              </span>
            )}
            {hadith && (
              <span className="rounded-full border border-[#FAF8F1]/20 bg-black/20 px-2.5 py-0.5 text-xs text-[#FAF8F1]/90">
                Hadith #{hadith.hadithNumber}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#E5CA90]">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{selection?.hijriDateLabel ?? selection?.dateKey ?? ""}</span>
          </div>
        </div>

        {/* Loading / Error / Content */}
        {loading ? (
          <div className="flex items-center justify-center py-12 text-sm text-[#FAF8F1]/80">
            <Loader2 className="me-2.5 h-5 w-5 animate-spin text-[#D7BA7D]" />
            Loading today&apos;s verified Hadith...
          </div>
        ) : error || !hadith ? (
          <div className="rounded-xl border border-[#FAF8F1]/20 bg-black/25 p-5 text-sm text-[#FAF8F1]/80">
            {error ?? "Daily Hadith is temporarily unavailable."}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Chapter & Reference */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#FAF8F1]/80">
              {hadith.sectionName && (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#FAF8F1]">
                  <BookOpen className="h-3.5 w-3.5 text-[#D7BA7D]" />
                  {hadith.sectionNumber !== null ? `Book ${hadith.sectionNumber}: ` : ""}
                  {hadith.sectionName}
                </span>
              )}
              {hadith.reference.book !== null && hadith.reference.hadith !== null && (
                <span>
                  Reference: Book {hadith.reference.book}, Hadith {hadith.reference.hadith}
                </span>
              )}
            </div>

            {/* Arabic Matn in high-contrast foreground area */}
            {hadith.arabicText && (
              <div className="rounded-2xl border border-[#D7BA7D]/25 bg-[#071913]/65 px-5 py-4 backdrop-blur-sm">
                <p
                  dir="rtl"
                  lang="ar"
                  className="quran-script text-xl leading-[2.15] text-[#FAF8F1] sm:text-2xl"
                >
                  {hadith.arabicText}
                </p>
              </div>
            )}

            {/* Translation */}
            {selection?.requestedLanguage.toLowerCase() !== "arabic" && (
              <div className="space-y-2 border-t border-[#FAF8F1]/15 pt-4">
                {hadith.translatedText ? (
                  <p
                    dir={hadith.translationDirection ?? "ltr"}
                    className="text-base leading-relaxed text-[#FAF8F1]/95 sm:text-[17px]"
                  >
                    {hadith.translatedText}
                  </p>
                ) : (
                  <p className="text-sm italic text-[#FAF8F1]/75">
                    Translation is not available in the selected language edition.
                  </p>
                )}
                {selection?.languageNote && (
                  <p className="text-xs text-[#E5CA90]/85">{selection.languageNote}</p>
                )}
              </div>
            )}

            {/* Footer Actions & Provenance */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#FAF8F1]/15 pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCopy}
                  className="border border-[#FAF8F1]/25 bg-[#0A231B]/80 text-[#FAF8F1] hover:bg-[#145A43]"
                >
                  {copied ? (
                    <>
                      <Check className="me-1.5 h-3.5 w-3.5 text-[#D7BA7D]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="me-1.5 h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleShare}
                  className="border border-[#FAF8F1]/25 bg-[#0A231B]/80 text-[#FAF8F1] hover:bg-[#145A43]"
                >
                  <Share2 className="me-1.5 h-3.5 w-3.5" />
                  Share
                </Button>
              </div>

              <Link
                href={`/hadith?collection=${encodeURIComponent(hadith.collectionId)}&hadith=${hadith.hadithNumber}`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D7BA7D] transition-colors hover:underline"
              >
                <span>Open Complete Hadith</span>
                <ArrowRight className="h-4 w-4 rtl:scale-x-[-1]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
