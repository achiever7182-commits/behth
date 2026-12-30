"use client";

import React, { useState } from "react";
import {
  BookOpen,
  Check,
  Copy,
  Info,
  Link2,
  Scale,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { HadithItem } from "@islamic-ai/shared-types";
import type { SanadCheckReport } from "@/lib/hadith/sanad-checker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface HadithCardProps {
  hadith: HadithItem;
  showArabic: boolean;
  showTranslation: boolean;
  arabicFontSize: number;
  isSanadOpen?: boolean;
  sanadReport?: SanadCheckReport | null;
  onToggleSanad?: () => void;
}

export function HadithCard({
  hadith,
  showArabic,
  showTranslation,
  arabicFontSize,
  isSanadOpen = false,
  sanadReport,
  onToggleSanad,
}: HadithCardProps) {
  const [copied, setCopied] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);

  const handleCopy = async () => {
    const parts = [
      `${hadith.collectionName}${hadith.sectionName ? ` — ${hadith.sectionName}` : ""}`,
      `Hadith #${hadith.hadithNumber}${
        hadith.reference.book !== null && hadith.reference.hadith !== null
          ? ` (Book ${hadith.reference.book}, Hadith ${hadith.reference.hadith})`
          : ""
      }`,
      hadith.arabicText ?? "",
      hadith.translatedText ?? "",
      `Source: ${hadith.sourceMetadata.providerId} (${[
        hadith.arabicEdition,
        hadith.translationEdition,
      ]
        .filter(Boolean)
        .join(", ")})`,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(parts.join("\n\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <Card
      className={`border-border/80 bg-card p-5 shadow-editorial transition-colors dark:shadow-editorial-dark sm:p-6 ${
        isSanadOpen ? "border-gold/60 ring-1 ring-gold/35" : ""
      }`}
    >
      {/* Authentication Status FIRST (Most Prominent) */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-brand/25 bg-emerald-brand/5 px-3.5 py-2.5 dark:border-gold/30 dark:bg-gold/5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-brand dark:text-gold" />
          {hadith.scholarlyGrades.length > 0 ? (
            <>
              <span className="font-semibold text-foreground">Authentication:</span>
              {hadith.scholarlyGrades.map((g, idx) => (
                <Badge key={`${g.scholarName}-${idx}`} variant="success">
                  {g.grade} · {g.scholarName}
                </Badge>
              ))}
            </>
          ) : sanadReport?.primaryGradeBadge ? (
            <>
              <span className="font-semibold text-foreground">Sanad Check:</span>
              <Badge variant="success">{sanadReport.primaryGradeBadge}</Badge>
            </>
          ) : (
            <>
              <span className="font-semibold text-foreground">Authentication:</span>
              <Badge variant="neutral">Not graded in source</Badge>
            </>
          )}
        </div>

        {onToggleSanad && !sanadReport && hadith.scholarlyGrades.length === 0 && (
          <button
            type="button"
            onClick={onToggleSanad}
            className="text-[11px] font-semibold text-emerald-brand hover:underline dark:text-gold"
          >
            Check Sanad →
          </button>
        )}
      </div>

      {/* Header: Collection, Chapter, Reference */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">{hadith.collectionName}</Badge>
            <Badge variant="neutral">Hadith #{hadith.hadithNumber}</Badge>
            {hadith.arabicNumber !== null && hadith.arabicNumber !== hadith.hadithNumber && (
              <Badge variant="neutral">Arabic #{hadith.arabicNumber}</Badge>
            )}
            {hadith.reference.book !== null && hadith.reference.hadith !== null && (
              <Badge variant="neutral">
                Book {hadith.reference.book}, Hadith {hadith.reference.hadith}
              </Badge>
            )}
          </div>
          {hadith.sectionName && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 text-emerald-brand dark:text-gold" />
              <span>
                {hadith.sectionNumber !== null ? `Chapter ${hadith.sectionNumber}: ` : ""}
                {hadith.sectionName}
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleSanad && (
            <Button
              variant={isSanadOpen ? "default" : "outline"}
              size="sm"
              onClick={onToggleSanad}
              aria-pressed={isSanadOpen}
              title="Show Sanad / chain of transmission beside this Hadith"
            >
              <Link2 className="me-1.5 h-3.5 w-3.5" />
              <span className="text-xs">Sanad</span>
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowMetadata((v) => !v)}
            aria-expanded={showMetadata}
            title="View source edition & provenance metadata"
          >
            <Info className="me-1.5 h-3.5 w-3.5" />
            <span className="text-xs">Provenance</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCopy} title="Copy Hadith & citation">
            {copied ? (
              <>
                <Check className="me-1.5 h-3.5 w-3.5 text-emerald-brand dark:text-gold" />
                <span className="text-xs">Copied</span>
              </>
            ) : (
              <>
                <Copy className="me-1.5 h-3.5 w-3.5" />
                <span className="text-xs">Copy</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Arabic Original Text */}
      {showArabic && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>Arabic Matn</span>
            {hadith.arabicEdition && (
              <span className="font-mono text-[11px]">{hadith.arabicEdition}</span>
            )}
          </div>
          {hadith.arabicText ? (
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic leading-[2.1] text-foreground"
              style={{ fontSize: `${arabicFontSize}px` }}
            >
              {hadith.arabicText}
            </p>
          ) : (
            <p className="text-sm italic text-muted-foreground">
              Arabic text not available in this edition.
            </p>
          )}
        </div>
      )}

      {/* Translation Text */}
      {showTranslation && (
        <div className={showArabic ? "mt-5 border-t border-border/50 pt-4" : "mt-4"}>
          <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {hadith.translationLanguage
                ? `${hadith.translationLanguage} Translation`
                : "Translation"}
            </span>
            {hadith.translationEdition && (
              <span className="font-mono text-[11px]">{hadith.translationEdition}</span>
            )}
          </div>
          {hadith.translatedText ? (
            <p
              dir={hadith.translationDirection ?? "ltr"}
              className="text-base leading-relaxed text-foreground/95"
            >
              {hadith.translatedText}
            </p>
          ) : (
            <p className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Translation is not available for this Hadith in the selected language edition.
            </p>
          )}
        </div>
      )}

      {/* Scholarly Grading vs AI-Generated Assessment (Explicitly Distinguished) */}
      <div className="mt-5 grid gap-3 border-t border-border/60 pt-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-brand/25 bg-emerald-brand/5 p-3 dark:border-gold/25 dark:bg-gold/5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-brand dark:text-gold">
            <Scale className="h-3.5 w-3.5" />
            <span>Scholarly Authentication (Source Metadata)</span>
          </div>
          {hadith.scholarlyGrades.length > 0 ? (
            <ul className="mt-2 space-y-1">
              {hadith.scholarlyGrades.map((g, idx) => (
                <li
                  key={`${g.scholarName}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground"
                >
                  <span className="font-medium">{g.scholarName}</span>
                  <Badge variant="success">{g.grade}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-xs text-muted-foreground">
              No per-hadith scholarly grade metadata provided in this source edition.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI-Generated Assessment (Non-Scholarly)</span>
          </div>
          {hadith.aiAssessment ? (
            <div className="mt-1.5 space-y-1 text-xs">
              <p className="text-foreground">{hadith.aiAssessment.summary}</p>
              <p className="flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-3 w-3 shrink-0" />
                <span>{hadith.aiAssessment.disclaimer}</span>
              </p>
            </div>
          ) : (
            <p className="mt-1.5 text-xs text-muted-foreground">
              No AI assessment generated. AI outputs, when enabled, are informational only and never
              constitute an established scholarly verdict.
            </p>
          )}
        </div>
      </div>

      {/* Expandable Source Metadata */}
      {showMetadata && (
        <div className="mt-3 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <div className="grid gap-1.5 sm:grid-cols-2">
            <div>
              <span className="font-medium text-foreground">Provider:</span>{" "}
              {hadith.sourceMetadata.providerName} ({hadith.sourceMetadata.providerId})
            </div>
            <div>
              <span className="font-medium text-foreground">License:</span>{" "}
              {hadith.sourceMetadata.license}
            </div>
            <div>
              <span className="font-medium text-foreground">Arabic Edition:</span>{" "}
              {hadith.sourceMetadata.arabicEdition ?? "N/A"}
            </div>
            <div>
              <span className="font-medium text-foreground">Translation Edition:</span>{" "}
              {hadith.sourceMetadata.translationEdition ?? "N/A"}
            </div>
            {hadith.sourceMetadata.originalSource && (
              <div className="sm:col-span-2">
                <span className="font-medium text-foreground">Original Source:</span>{" "}
                {hadith.sourceMetadata.originalSource}
              </div>
            )}
            {hadith.sourceMetadata.comments && (
              <div className="sm:col-span-2">
                <span className="font-medium text-foreground">Edition Notes:</span>{" "}
                {hadith.sourceMetadata.comments}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
