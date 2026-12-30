"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Loader2,
  Search,
} from "lucide-react";
import {
  fetchTafsirEditions,
  fetchTafsirForAyah,
  isRtlLanguage,
  type TafsirAyahEntry,
  type TafsirEdition,
} from "@/lib/api/tafsir-cdn";
import { quranApi, type SurahItem, type VerseItem } from "@/lib/api/quran";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PREFERRED_DEFAULT_SLUG = "en-tafisr-ibn-kathir";

function stripHtmlToParagraphs(raw: string): string[] {
  const withBreaks = raw
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "");
  return withBreaks
    .split(/\n{2,}/)
    .map((p) => p.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean);
}

export function TafseerExplorer() {
  const searchParams = useSearchParams();
  const initialSurah = Number(searchParams.get("surah")) || 1;
  const initialAyah = Number(searchParams.get("ayah")) || 1;

  const [editions, setEditions] = useState<TafsirEdition[]>([]);
  const [editionsLoading, setEditionsLoading] = useState(true);
  const [editionsError, setEditionsError] = useState<string | null>(null);

  const [languageFilter, setLanguageFilter] = useState("All");
  const [editionSearch, setEditionSearch] = useState("");
  const [selectedSlug, setSelectedSlug] = useState(PREFERRED_DEFAULT_SLUG);

  const [surahs, setSurahs] = useState<SurahItem[]>([]);
  const [selectedSurah, setSelectedSurah] = useState(
    Math.min(114, Math.max(1, initialSurah)),
  );
  const [selectedAyah, setSelectedAyah] = useState(Math.max(1, initialAyah));

  const [verse, setVerse] = useState<VerseItem | null>(null);
  const [entry, setEntry] = useState<TafsirAyahEntry | null>(null);
  const [entryLoading, setEntryLoading] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);

  const [fontSize, setFontSize] = useState(15);
  const [copied, setCopied] = useState(false);

  // Load Tafseer catalog and Surah metadata
  useEffect(() => {
    let mounted = true;
    setEditionsLoading(true);
    Promise.all([
      fetchTafsirEditions(),
      quranApi.getSurahs().catch(() => [] as SurahItem[]),
    ])
      .then(([edList, sList]) => {
        if (!mounted) return;
        setEditions(edList);
        setSurahs(sList);
        if (!edList.some((e) => e.slug === PREFERRED_DEFAULT_SLUG) && edList[0]) {
          setSelectedSlug(edList[0].slug);
        }
        setEditionsLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setEditionsError(
          err instanceof Error ? err.message : "Failed to load Tafseer catalog from CDN.",
        );
        setEditionsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentSurah = useMemo(
    () => surahs.find((s) => s.surah_number === selectedSurah) ?? null,
    [surahs, selectedSurah],
  );
  const maxAyah = currentSurah?.ayah_count ?? 286;

  // Fetch matching verbatim Arabic verse (optional when backend is running)
  useEffect(() => {
    let mounted = true;
    quranApi
      .getSurahVerses(selectedSurah, ["en.sahih"], "ar.alafasy", 1, 300)
      .then((res) => {
        if (!mounted) return;
        const found = res.verses.find((v) => v.ayah_number === selectedAyah) ?? null;
        setVerse(found);
      })
      .catch(() => {
        if (!mounted) return;
        setVerse(null);
      });
    return () => {
      mounted = false;
    };
  }, [selectedSurah, selectedAyah]);

  // Fetch Tafseer commentary for selected edition + Surah + Ayah
  useEffect(() => {
    if (!selectedSlug) return;
    let mounted = true;
    setEntryLoading(true);
    setEntryError(null);
    fetchTafsirForAyah(selectedSlug, selectedSurah, selectedAyah)
      .then((data) => {
        if (!mounted) return;
        setEntry(data);
        setEntryLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setEntry(null);
        setEntryError(
          err instanceof Error ? err.message : "Unable to load Tafseer for this Ayah.",
        );
        setEntryLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedSlug, selectedSurah, selectedAyah]);

  const languages = useMemo(() => {
    const unique = Array.from(new Set(editions.map((e) => e.language_name))).sort();
    return ["All", ...unique];
  }, [editions]);

  const filteredEditions = useMemo(() => {
    const q = editionSearch.trim().toLowerCase();
    return editions
      .filter((e) => languageFilter === "All" || e.language_name === languageFilter)
      .filter(
        (e) =>
          !q ||
          e.name.toLowerCase().includes(q) ||
          e.author_name.toLowerCase().includes(q) ||
          e.language_name.toLowerCase().includes(q) ||
          e.slug.toLowerCase().includes(q),
      );
  }, [editions, languageFilter, editionSearch]);

  const activeEdition = useMemo(
    () => editions.find((e) => e.slug === selectedSlug) ?? null,
    [editions, selectedSlug],
  );

  const paragraphs = useMemo(
    () => (entry?.text ? stripHtmlToParagraphs(entry.text) : []),
    [entry?.text],
  );

  const isRtl = activeEdition ? isRtlLanguage(activeEdition.language_name) : false;

  const handleCopy = async () => {
    if (!paragraphs.length || !activeEdition) return;
    const text = `${paragraphs.join("\n\n")}\n\n— ${activeEdition.name} (${activeEdition.author_name}), Quran ${selectedSurah}:${selectedAyah}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  if (editionsLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-gold" />
        <span className="text-sm">Loading Tafseer Library catalog (150+ works)...</span>
      </div>
    );
  }

  if (editionsError) {
    return (
      <Card className="p-8 text-center">
        <BookMarked className="mx-auto h-8 w-8 text-gold" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">Tafseer Catalog Unavailable</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{editionsError}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">{editions.length} Tafseer Works</Badge>
            <Badge variant="neutral">spa5k/tafsir_api · MIT License</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Tafseer Library
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Classical and contemporary Quranic exegesis with author attribution and original
            references.
          </p>
        </div>

        <Link
          href="/quran"
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/70 sm:self-auto"
        >
          <BookOpen className="h-3.5 w-3.5 text-gold" />
          <span>Open Quran Explorer</span>
        </Link>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Tafseer Work Catalog */}
        <Card className="lg:col-span-4 xl:col-span-3 overflow-hidden self-start lg:sticky lg:top-20">
          <div className="space-y-2 border-b border-border p-3">
            <select
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              aria-label="Filter Tafseer language"
              className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs text-foreground capitalize"
            >
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={editionSearch}
                onChange={(e) => setEditionSearch(e.target.value)}
                placeholder="Search Tafseer or scholar..."
                className="h-9 ps-8 text-xs"
              />
            </div>
          </div>

          <ul className="max-h-[45vh] lg:max-h-[calc(100vh-240px)] overflow-y-auto divide-y divide-border/50">
            {filteredEditions.map((ed) => {
              const active = ed.slug === selectedSlug;
              return (
                <li key={ed.slug}>
                  <button
                    type="button"
                    onClick={() => setSelectedSlug(ed.slug)}
                    className={cn(
                      "flex w-full flex-col gap-0.5 px-3.5 py-3 text-start transition-colors",
                      active
                        ? "bg-emerald-brand text-ivory dark:bg-gold/15 dark:text-gold"
                        : "hover:bg-muted/60 text-foreground",
                    )}
                  >
                    <span className="text-xs font-semibold">{ed.name}</span>
                    <span
                      className={cn(
                        "truncate text-[11px]",
                        active ? "text-ivory/80 dark:text-gold/80" : "text-muted-foreground",
                      )}
                    >
                      {ed.author_name || "Scholar"}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 text-[10px] uppercase tracking-wider",
                        active ? "text-gold" : "text-muted-foreground/80",
                      )}
                    >
                      {ed.language_name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* RIGHT: Commentary Reader */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Controls Bar */}
          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedSurah}
                  onChange={(e) => {
                    setSelectedSurah(Number(e.target.value));
                    setSelectedAyah(1);
                  }}
                  aria-label="Select Surah"
                  className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs font-medium text-foreground"
                >
                  {surahs.length > 0
                    ? surahs.map((s) => (
                        <option key={s.surah_number} value={s.surah_number}>
                          {s.surah_number}. {s.transliteration} ({s.ayah_count})
                        </option>
                      ))
                    : Array.from({ length: 114 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          Surah {n}
                        </option>
                      ))}
                </select>

                <div className="inline-flex items-center gap-1 rounded-lg border border-input bg-card p-0.5">
                  <button
                    type="button"
                    disabled={selectedAyah <= 1}
                    onClick={() => setSelectedAyah((a) => Math.max(1, a - 1))}
                    aria-label="Previous Ayah"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4 rtl:scale-x-[-1]" />
                  </button>
                  <span className="px-2 text-xs font-semibold tabular-nums text-foreground">
                    Ayah {selectedAyah} / {maxAyah}
                  </span>
                  <button
                    type="button"
                    disabled={selectedAyah >= maxAyah}
                    onClick={() => setSelectedAyah((a) => Math.min(maxAyah, a + 1))}
                    aria-label="Next Ayah"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-muted disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4 rtl:scale-x-[-1]" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:inline-flex">
                  <span>Text</span>
                  <input
                    type="range"
                    min={13}
                    max={22}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-20 accent-gold"
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void handleCopy()}
                  disabled={!paragraphs.length}
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-gold" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </Button>
              </div>
            </div>
          </Card>

          {/* Verbatim Arabic Ayah Header (when backend is reachable) */}
          {verse && (
            <Card className="relative overflow-hidden border-gold/30 p-5 sm:p-6">
              <div
                className="geometric-pattern pointer-events-none absolute inset-0 opacity-20"
                aria-hidden="true"
              />
              <div className="relative">
                <Badge variant="gold">Quran {verse.verse_key}</Badge>
                <p className="quran-script mt-3 text-end text-2xl leading-[2.2] text-foreground sm:text-3xl">
                  {verse.arabic_text}
                </p>
                {verse.translations[0] && (
                  <p className="mt-3 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
                    {verse.translations[0].translated_text}{" "}
                    <span className="font-medium text-foreground/80">
                      — {verse.translations[0].translator_name}
                    </span>
                  </p>
                )}
              </div>
            </Card>
          )}

          {/* Active Tafseer Commentary Card */}
          <Card className="p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {activeEdition?.name ?? "Tafseer"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {activeEdition?.author_name} ·{" "}
                  <span className="capitalize">{activeEdition?.language_name}</span>
                </p>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                {activeEdition?.source && (
                  <a
                    href={activeEdition.source}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-brand hover:underline dark:text-gold"
                  >
                    <span>Source</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                <a
                  href="https://github.com/spa5k/tafsir_api"
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground hover:text-foreground"
                >
                  tafsir_api
                </a>
              </div>
            </div>

            {entryLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-gold" />
                <span>
                  Loading commentary for {selectedSurah}:{selectedAyah}...
                </span>
              </div>
            ) : entryError ? (
              <div className="py-10 text-center text-sm text-muted-foreground">{entryError}</div>
            ) : paragraphs.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No commentary text recorded for this verse in the selected edition.
              </div>
            ) : (
              <article
                dir={isRtl ? "rtl" : "ltr"}
                className={cn(
                  "mt-6 space-y-4 leading-relaxed text-foreground/90",
                  activeEdition?.language_name.toLowerCase() === "arabic" && "font-locale-ar",
                  activeEdition?.language_name.toLowerCase() === "urdu" && "font-locale-ur",
                )}
                style={{ fontSize: `${fontSize}px`, lineHeight: isRtl ? 2.1 : 1.85 }}
              >
                {paragraphs.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </article>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
