"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Globe,
  Languages,
  Loader2,
  Play,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import {
  quranApi,
  type BookmarkItem,
  type NoteItem,
  type ProgressItem,
  type QuranSearchResponse,
  type ReciterItem,
  type SurahItem,
  type TranslationEdition,
  type VerseItem,
} from "@/lib/api/quran";
import {
  fetchCdnChapterVerses,
  fetchCdnEditions,
  type CdnQuranEdition,
} from "@/lib/api/quran-cdn";
import { useApp } from "@/components/providers/app-providers";
import { AudioPlayerBar } from "@/components/quran/audio-player-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ReadingMode = "ayah_translation" | "mushaf" | "ayah_arabic";

const BISMILLAH_TEXT = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

export function QuranExplorer() {
  const { user } = useApp();
  const userId = user?.id ?? "local-reader";

  // Catalog state
  const [surahs, setSurahs] = useState<SurahItem[]>([]);
  const [translations, setTranslations] = useState<TranslationEdition[]>([]);
  const [reciters, setReciters] = useState<ReciterItem[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Selection state
  const [surahQuery, setSurahQuery] = useState("");
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [selectedTranslations, setSelectedTranslations] = useState<string[]>(["en.sahih"]);
  const [compareSideBySide, setCompareSideBySide] = useState(false);
  const [selectedReciter, setSelectedReciter] = useState("ar.alafasy");
  const [readingMode, setReadingMode] = useState<ReadingMode>("ayah_translation");
  const [arabicFontSize, setArabicFontSize] = useState(32);
  const [arabicLineHeight, setArabicLineHeight] = useState(2.2);
  const [showSettings, setShowSettings] = useState(false);
  const [mobileSurahOpen, setMobileSurahOpen] = useState(false);

  // Verses state
  const [currentSurahMeta, setCurrentSurahMeta] = useState<SurahItem | null>(null);
  const [verses, setVerses] = useState<VerseItem[]>([]);
  const [versesLoading, setVersesLoading] = useState(false);
  const [versesError, setVersesError] = useState<string | null>(null);

  // Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLang, setSearchLang] = useState("all");
  const [searchResult, setSearchResult] = useState<QuranSearchResponse | null>(null);
  const [searching, setSearching] = useState(false);

  // User data: bookmarks, progress, notes
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [progress, setProgress] = useState<ProgressItem | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [noteModalVerse, setNoteModalVerse] = useState<VerseItem | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Audio player state
  const [activeAudioVerseKey, setActiveAudioVerseKey] = useState<string | null>(null);
  const [continuousAudio, setContinuousAudio] = useState(true);

  // Global CDN editions (fawazahmed0/quran-api — 90+ languages, 400+ translations)
  const [showGlobalEditions, setShowGlobalEditions] = useState(false);
  const [cdnEditions, setCdnEditions] = useState<CdnQuranEdition[]>([]);
  const [cdnEditionsLoading, setCdnEditionsLoading] = useState(false);
  const [cdnEditionsError, setCdnEditionsError] = useState<string | null>(null);
  const [cdnLanguageFilter, setCdnLanguageFilter] = useState("All");
  const [cdnSearchQuery, setCdnSearchQuery] = useState("");
  const [activeCdnEditions, setActiveCdnEditions] = useState<CdnQuranEdition[]>([]);
  const [cdnVerseMaps, setCdnVerseMaps] = useState<Record<string, Map<number, string>>>({});
  const [cdnChapterLoading, setCdnChapterLoading] = useState(false);

  // Load initial catalog + user data
  useEffect(() => {
    let mounted = true;
    setCatalogLoading(true);
    Promise.all([
      quranApi.getSurahs(),
      quranApi.getTranslations(),
      quranApi.getReciters(),
      quranApi.getBookmarks(userId).catch(() => [] as BookmarkItem[]),
      quranApi.getProgress(userId).catch(() => null),
      quranApi.getNotes(undefined, userId).catch(() => [] as NoteItem[]),
    ])
      .then(([sList, tList, rList, bList, prog, nList]) => {
        if (!mounted) return;
        setSurahs(sList);
        setTranslations(tList);
        setReciters(rList);
        setBookmarks(bList);
        setProgress(prog);
        setNotes(nList);
        if (rList.length > 0 && rList[0]) {
          setSelectedReciter(rList[0].external_key);
        }
        setCatalogLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setCatalogError(
          err instanceof Error
            ? err.message
            : "Could not connect to Quran API backend. Ensure FastAPI is running.",
        );
        setCatalogLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [userId]);

  // Load verses when Surah, translations, or reciter changes
  useEffect(() => {
    let mounted = true;
    setVersesLoading(true);
    setVersesError(null);
    quranApi
      .getSurahVerses(
        selectedSurah,
        readingMode === "mushaf" || readingMode === "ayah_arabic" ? [] : selectedTranslations,
        selectedReciter,
        1,
        300,
      )
      .then((res) => {
        if (!mounted) return;
        setCurrentSurahMeta(res.surah);
        setVerses(res.verses);
        setVersesLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setVersesError(err instanceof Error ? err.message : "Failed to load Surah verses.");
        setVersesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [selectedSurah, selectedTranslations, selectedReciter, readingMode]);

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        String(s.surah_number) === q ||
        s.transliteration.toLowerCase().includes(q) ||
        s.english_meaning.toLowerCase().includes(q) ||
        s.arabic_name.includes(q),
    );
  }, [surahs, surahQuery]);

  const bookmarkMap = useMemo(() => {
    const map = new Map<string, BookmarkItem>();
    for (const b of bookmarks) map.set(b.content_id, b);
    return map;
  }, [bookmarks]);

  const notesByVerse = useMemo(() => {
    const map = new Map<string, NoteItem[]>();
    for (const n of notes) {
      const existing = map.get(n.verse_key) ?? [];
      existing.push(n);
      map.set(n.verse_key, existing);
    }
    return map;
  }, [notes]);

  const activeAudioVerse = useMemo(
    () => verses.find((v) => v.verse_key === activeAudioVerseKey) ?? null,
    [verses, activeAudioVerseKey],
  );

  const toggleTranslation = (key: string) => {
    setSelectedTranslations((prev) =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key],
    );
  };

  // Lazy-load 90+ language catalog when panel opens
  useEffect(() => {
    if (!showGlobalEditions || cdnEditions.length > 0 || cdnEditionsLoading) return;
    let mounted = true;
    setCdnEditionsLoading(true);
    setCdnEditionsError(null);
    fetchCdnEditions()
      .then((list) => {
        if (!mounted) return;
        setCdnEditions(list);
        setCdnEditionsLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setCdnEditionsError(
          err instanceof Error ? err.message : "Could not load global editions from CDN.",
        );
        setCdnEditionsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [showGlobalEditions, cdnEditions.length, cdnEditionsLoading]);

  // Fetch chapter text for any active fawazahmed0/quran-api editions
  useEffect(() => {
    if (activeCdnEditions.length === 0) return;
    let mounted = true;
    setCdnChapterLoading(true);
    Promise.all(
      activeCdnEditions.map(async (ed) => {
        const versesMap = await fetchCdnChapterVerses(ed.name, selectedSurah);
        return [ed.name, versesMap] as const;
      }),
    )
      .then((entries) => {
        if (!mounted) return;
        const next: Record<string, Map<number, string>> = {};
        for (const [name, map] of entries) {
          next[name] = map;
        }
        setCdnVerseMaps(next);
        setCdnChapterLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setCdnChapterLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [activeCdnEditions, selectedSurah]);

  const cdnLanguages = useMemo(() => {
    const langs = Array.from(new Set(cdnEditions.map((e) => e.language))).sort();
    return ["All", ...langs];
  }, [cdnEditions]);

  const filteredCdnEditions = useMemo(() => {
    const q = cdnSearchQuery.trim().toLowerCase();
    return cdnEditions
      .filter((e) => cdnLanguageFilter === "All" || e.language === cdnLanguageFilter)
      .filter(
        (e) =>
          !q ||
          e.language.toLowerCase().includes(q) ||
          (e.author || "").toLowerCase().includes(q) ||
          e.name.toLowerCase().includes(q),
      )
      .slice(0, 60);
  }, [cdnEditions, cdnLanguageFilter, cdnSearchQuery]);

  const toggleCdnEdition = (edition: CdnQuranEdition) => {
    setActiveCdnEditions((prev) =>
      prev.some((e) => e.name === edition.name)
        ? prev.filter((e) => e.name !== edition.name)
        : [...prev, edition],
    );
  };

  const handleToggleBookmark = async (verseKey: string) => {
    const existing = bookmarkMap.get(verseKey);
    if (existing) {
      await quranApi.deleteBookmark(existing.id, userId);
      setBookmarks((prev) => prev.filter((b) => b.id !== existing.id));
    } else {
      const created = await quranApi.addBookmark(verseKey, userId);
      setBookmarks((prev) => [created, ...prev]);
    }
  };

  const handleMarkRead = async (surahNum: number, ayahNum: number) => {
    const updated = await quranApi.updateProgress(surahNum, ayahNum, userId);
    setProgress(updated);
  };

  const handleCopy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleShare = async (verse: VerseItem) => {
    const trText = verse.translations[0]?.translated_text ?? "";
    const shareText = `${verse.arabic_text}\n\n${trText}\n— Quran ${verse.verse_key} (BAYYINAH)`;
    if (navigator.share) {
      await navigator.share({ title: `Quran ${verse.verse_key}`, text: shareText }).catch(() => {});
    } else {
      await handleCopy(`share-${verse.verse_key}`, shareText);
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteModalVerse || !noteDraft.trim()) return;
    const created = await quranApi.createNote(noteModalVerse.verse_key, noteDraft.trim(), userId);
    setNotes((prev) => [created, ...prev]);
    setNoteDraft("");
  };

  const handleDeleteNote = async (id: string) => {
    await quranApi.deleteNote(id, userId);
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchOpen(true);
    try {
      const res = await quranApi.search(q, searchLang);
      setSearchResult(res);
    } finally {
      setSearching(false);
    }
  };

  const jumpToVerse = useCallback((surahNumber: number, ayahNumber: number) => {
    setSelectedSurah(surahNumber);
    setSearchOpen(false);
    setMobileSurahOpen(false);
    window.setTimeout(() => {
      document
        .getElementById(`ayah-${surahNumber}-${ayahNumber}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 350);
  }, []);

  const handleAudioPrev = () => {
    const idx = verses.findIndex((v) => v.verse_key === activeAudioVerseKey);
    if (idx > 0 && verses[idx - 1]) {
      setActiveAudioVerseKey(verses[idx - 1]!.verse_key);
    }
  };

  const handleAudioNext = () => {
    const idx = verses.findIndex((v) => v.verse_key === activeAudioVerseKey);
    if (idx >= 0 && idx < verses.length - 1 && verses[idx + 1]) {
      setActiveAudioVerseKey(verses[idx + 1]!.verse_key);
    }
  };

  if (catalogLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-gold" />
        <span className="text-sm">Loading verified Quran corpus (114 Surahs, 6,236 Ayahs)...</span>
      </div>
    );
  }

  if (catalogError) {
    return (
      <Card className="p-8 text-center">
        <BookOpen className="mx-auto h-8 w-8 text-gold" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">Quran API Unavailable</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{catalogError}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          Ensure FastAPI is running on port 8001 (or matching <code>NEXT_PUBLIC_API_URL</code>).
        </p>
      </Card>
    );
  }

  const surahListSidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={surahQuery}
            onChange={(e) => setSurahQuery(e.target.value)}
            placeholder="Search Surah (name or number)..."
            className="h-9 ps-8 text-xs"
          />
        </div>
        {progress && (
          <button
            type="button"
            onClick={() => jumpToVerse(progress.surah_number, progress.ayah_number)}
            className="mt-2 flex w-full items-center justify-between rounded-lg border border-gold/30 bg-gold/10 px-3 py-1.5 text-[11px] font-medium text-emerald-brand dark:text-gold hover:bg-gold/20"
          >
            <span>Continue Reading</span>
            <span>
              {progress.surah_number}:{progress.ayah_number}
            </span>
          </button>
        )}
      </div>

      <ul className="flex-1 overflow-y-auto divide-y divide-border/50 max-h-[68vh] lg:max-h-[calc(100vh-220px)]">
        {filteredSurahs.map((s) => {
          const active = s.surah_number === selectedSurah;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedSurah(s.surah_number);
                  setMobileSurahOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-3.5 py-3 text-start transition-colors",
                  active
                    ? "bg-emerald-brand text-ivory dark:bg-gold/15 dark:text-gold"
                    : "hover:bg-muted/60 text-foreground",
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold",
                      active
                        ? "bg-gold text-emerald-deep"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {s.surah_number}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{s.transliteration}</p>
                    <p
                      className={cn(
                        "truncate text-[10px]",
                        active ? "text-ivory/75 dark:text-gold/80" : "text-muted-foreground",
                      )}
                    >
                      {s.english_meaning} · {s.ayah_count} Ayahs · {s.revelation_type}
                    </p>
                  </div>
                </div>
                <span className="quran-script shrink-0 text-base">{s.arabic_name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div className={cn("space-y-6", activeAudioVerse && "pb-28")}>
      {/* Header & Global Quran Search */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="gold">Verified Tanzil Uthmani v1.1</Badge>
            <Badge variant="neutral">114 Surahs · 6,236 Ayahs</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Quran Explorer
          </h1>
        </div>

        <form onSubmit={handleSearch} className="flex w-full gap-2 md:max-w-lg">
          <select
            value={searchLang}
            onChange={(e) => setSearchLang(e.target.value)}
            aria-label="Search language"
            className="h-10 rounded-lg border border-input bg-card px-2 text-xs text-foreground"
          >
            <option value="all">All</option>
            <option value="ar">العربية</option>
            <option value="en">EN</option>
            <option value="ur">اردو</option>
            <option value="hi">हिन्दी</option>
          </select>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search verse (e.g. 2:255), Arabic, EN, UR, HI..."
              className="ps-9"
            />
          </div>
          <Button type="submit" disabled={searching}>
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
          </Button>
        </form>
      </div>

      {/* Search Results Drawer */}
      {searchOpen && (
        <Card className="p-5 border-gold/40">
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <p className="text-xs font-semibold text-foreground">
              Search results for &ldquo;{searchResult?.query ?? searchQuery}&rdquo; (
              {searchResult?.total ?? 0})
            </p>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="rounded-lg p-1 hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {searching ? (
            <div className="py-6 text-center text-xs text-muted-foreground">Searching...</div>
          ) : !searchResult || searchResult.results.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              No matching verses found. Try a verse reference like 2:255 or another language.
            </div>
          ) : (
            <ul className="mt-3 max-h-96 divide-y divide-border/60 overflow-y-auto">
              {searchResult.results.map((r) => (
                <li key={`${r.verse_key}-${r.matched_language}`} className="py-3">
                  <button
                    type="button"
                    onClick={() => jumpToVerse(r.surah_number, r.ayah_number)}
                    className="w-full text-start hover:bg-muted/40 rounded-lg p-2 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-brand dark:text-gold">
                        {r.surah_name} ({r.verse_key})
                      </span>
                      <Badge variant="neutral">{r.matched_language.toUpperCase()}</Badge>
                    </div>
                    <p className="quran-script mt-1.5 text-lg text-foreground">{r.arabic_text}</p>
                    {r.matched_text && (
                      <p
                        dir={r.matched_language === "ur" ? "rtl" : "ltr"}
                        className="mt-1 text-xs leading-relaxed text-muted-foreground"
                      >
                        {r.matched_text}
                      </p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {/* Mobile Surah Picker Button */}
      <div className="lg:hidden">
        <Button
          type="button"
          variant="outline"
          onClick={() => setMobileSurahOpen((v) => !v)}
          className="w-full justify-between"
        >
          <span>
            {currentSurahMeta
              ? `${currentSurahMeta.surah_number}. ${currentSurahMeta.transliteration}`
              : "Select Surah"}
          </span>
          <BookOpen className="h-4 w-4 text-gold" />
        </Button>
        {mobileSurahOpen && (
          <Card className="mt-2 overflow-hidden">{surahListSidebar}</Card>
        )}
      </div>

      {/* Main Two-Column Reader Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Surah List (desktop) */}
        <Card className="hidden lg:block lg:col-span-4 xl:col-span-3 overflow-hidden self-start sticky top-20">
          {surahListSidebar}
        </Card>

        {/* RIGHT: Reader */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Surah Banner & Reading Controls */}
          <Card className="relative overflow-hidden p-5 sm:p-6">
            <div
              className="geometric-pattern pointer-events-none absolute inset-0 opacity-25"
              aria-hidden="true"
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="quran-script text-3xl text-emerald-brand dark:text-gold">
                  {currentSurahMeta?.arabic_name}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-foreground">
                  {currentSurahMeta?.surah_number}. {currentSurahMeta?.transliteration} —{" "}
                  {currentSurahMeta?.english_meaning}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {currentSurahMeta?.revelation_type} · {currentSurahMeta?.ayah_count} Ayahs ·
                  Source: Tanzil v1.1 (CC BY 3.0)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant={showGlobalEditions ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setShowGlobalEditions((v) => !v);
                    setShowSettings(false);
                  }}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>90+ Languages</span>
                  {activeCdnEditions.length > 0 && (
                    <Badge variant="gold" className="ms-1 px-1.5 py-0 text-[10px]">
                      {activeCdnEditions.length}
                    </Badge>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowSettings((v) => !v);
                    setShowGlobalEditions(false);
                  }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Reading Settings</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (verses[0]) setActiveAudioVerseKey(verses[0].verse_key);
                  }}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Play Surah</span>
                </Button>
              </div>
            </div>

            {/* Expandable 90+ Languages Global Edition Browser (fawazahmed0/quran-api) */}
            {showGlobalEditions && (
              <div className="relative mt-5 space-y-4 border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <Globe className="h-3.5 w-3.5 text-gold" />
                      Global Translations (400+ Editions · 90+ Languages)
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Powered by{" "}
                      <a
                        href="https://github.com/fawazahmed0/quran-api"
                        target="_blank"
                        rel="noreferrer"
                        className="underline hover:text-foreground"
                      >
                        fawazahmed0/quran-api
                      </a>{" "}
                      (The Unlicense · jsDelivr CDN). Loaded alongside your verified Uthmani text.
                    </p>
                  </div>
                  {cdnChapterLoading && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Loader2 className="h-3 w-3 animate-spin text-gold" /> Loading Surah...
                    </span>
                  )}
                </div>

                {activeCdnEditions.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground me-1">
                      Active:
                    </span>
                    {activeCdnEditions.map((ed) => (
                      <button
                        key={ed.name}
                        type="button"
                        onClick={() => toggleCdnEdition(ed)}
                        className="inline-flex items-center gap-1 rounded-full border border-gold/50 bg-gold/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-brand dark:text-gold"
                      >
                        <span>
                          {ed.language}: {ed.author || ed.name}
                        </span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                {cdnEditionsLoading ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin text-gold" />
                    <span>Fetching 400+ editions from jsDelivr CDN...</span>
                  </div>
                ) : cdnEditionsError ? (
                  <p className="rounded-xl border border-red-300/50 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
                    {cdnEditionsError}
                  </p>
                ) : (
                  <>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={cdnLanguageFilter}
                        onChange={(e) => setCdnLanguageFilter(e.target.value)}
                        aria-label="Filter global edition language"
                        className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground sm:w-48"
                      >
                        {cdnLanguages.map((lang) => (
                          <option key={lang} value={lang}>
                            {lang}
                          </option>
                        ))}
                      </select>
                      <Input
                        value={cdnSearchQuery}
                        onChange={(e) => setCdnSearchQuery(e.target.value)}
                        placeholder="Filter by language, translator, or edition key..."
                        className="h-9 flex-1 text-xs"
                      />
                    </div>

                    <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3 pe-1">
                      {filteredCdnEditions.map((ed) => {
                        const active = activeCdnEditions.some((item) => item.name === ed.name);
                        return (
                          <button
                            key={ed.name}
                            type="button"
                            onClick={() => toggleCdnEdition(ed)}
                            className={cn(
                              "flex flex-col rounded-xl border p-2.5 text-start transition-colors",
                              active
                                ? "border-gold bg-emerald-brand text-ivory dark:bg-gold/15 dark:text-gold"
                                : "border-border bg-background/70 text-foreground hover:border-gold/50",
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-xs font-semibold">
                                {ed.author || ed.name}
                              </span>
                              <Badge
                                variant={active ? "gold" : "neutral"}
                                className="px-1.5 py-0 text-[9px]"
                              >
                                {ed.direction.toUpperCase()}
                              </Badge>
                            </div>
                            <span
                              className={cn(
                                "mt-0.5 truncate text-[10px]",
                                active ? "text-ivory/75 dark:text-gold/80" : "text-muted-foreground",
                              )}
                            >
                              {ed.language} · {ed.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Expandable Reading & Translation Settings */}
            {showSettings && (
              <div className="relative mt-5 space-y-4 border-t border-border pt-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Reading Style
                    </label>
                    <select
                      value={readingMode}
                      onChange={(e) => setReadingMode(e.target.value as ReadingMode)}
                      className="mt-1.5 h-9 w-full rounded-lg border border-input bg-card px-2.5 text-xs"
                    >
                      <option value="ayah_translation">Arabic + Translation</option>
                      <option value="mushaf">Traditional Mushaf</option>
                      <option value="ayah_arabic">Ayah-by-Ayah (Arabic only)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Arabic Size ({arabicFontSize}px)
                    </label>
                    <input
                      type="range"
                      min={22}
                      max={48}
                      value={arabicFontSize}
                      onChange={(e) => setArabicFontSize(Number(e.target.value))}
                      className="mt-3 w-full accent-gold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Line Height ({arabicLineHeight.toFixed(1)})
                    </label>
                    <input
                      type="range"
                      min={1.6}
                      max={3.0}
                      step={0.1}
                      value={arabicLineHeight}
                      onChange={(e) => setArabicLineHeight(Number(e.target.value))}
                      className="mt-3 w-full accent-gold"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <Languages className="h-3.5 w-3.5" />
                      Translations (Compare Multiple)
                    </span>
                    {selectedTranslations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCompareSideBySide((v) => !v)}
                        className="text-[11px] font-medium text-emerald-brand hover:underline dark:text-gold"
                      >
                        {compareSideBySide ? "Stack vertically" : "Compare side by side"}
                      </button>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {translations.map((t) => {
                      const active = selectedTranslations.includes(t.external_key);
                      return (
                        <button
                          key={t.external_key}
                          type="button"
                          onClick={() => toggleTranslation(t.external_key)}
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs transition-colors",
                            active
                              ? "border-emerald-brand bg-emerald-brand text-ivory dark:border-gold dark:bg-gold/20 dark:text-gold"
                              : "border-border bg-background text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t.language_code.toUpperCase()} · {t.translator_name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Bismillah (omitted for Surah 1 where it is Ayah 1, and Surah 9 At-Tawbah) */}
          {selectedSurah !== 1 && selectedSurah !== 9 && (
            <div className="py-3 text-center">
              <p className="quran-script text-3xl text-emerald-brand dark:text-gold sm:text-4xl">
                {BISMILLAH_TEXT}
              </p>
            </div>
          )}

          {/* Verses Area */}
          {versesLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-gold" />
              <span>Loading Surah {selectedSurah}...</span>
            </div>
          ) : versesError ? (
            <Card className="p-6 text-center text-sm text-red-600 dark:text-red-400">
              {versesError}
            </Card>
          ) : readingMode === "mushaf" ? (
            /* Traditional Mushaf-inspired continuous flow */
            <Card className="p-6 sm:p-10">
              <p
                className="quran-script text-justify text-foreground"
                style={{ fontSize: `${arabicFontSize}px`, lineHeight: arabicLineHeight }}
              >
                {verses.map((v) => (
                  <span
                    key={v.id}
                    id={`ayah-${v.surah_number}-${v.ayah_number}`}
                    onClick={() => setActiveAudioVerseKey(v.verse_key)}
                    className={cn(
                      "cursor-pointer rounded px-1 transition-colors hover:bg-gold/15",
                      activeAudioVerseKey === v.verse_key && "bg-gold/20",
                    )}
                    title={`Ayah ${v.verse_key} — click to play`}
                  >
                    {v.arabic_text}{" "}
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-gold/60 text-xs font-sans text-gold align-middle mx-1">
                      {v.ayah_number}
                    </span>{" "}
                  </span>
                ))}
              </p>
            </Card>
          ) : (
            /* Ayah-by-Ayah & Arabic + Translation Cards */
            <div className="space-y-4">
              {verses.map((v) => {
                const isBookmarked = bookmarkMap.has(v.verse_key);
                const verseNotes = notesByVerse.get(v.verse_key) ?? [];
                const isPlaying = activeAudioVerseKey === v.verse_key;
                const isLastRead =
                  progress?.surah_number === v.surah_number &&
                  progress?.ayah_number === v.ayah_number;

                return (
                  <Card
                    key={v.id}
                    id={`ayah-${v.surah_number}-${v.ayah_number}`}
                    className={cn(
                      "p-5 sm:p-6 transition-colors",
                      isPlaying && "border-gold/70 ring-1 ring-gold/40",
                    )}
                  >
                    {/* Ayah Top Action Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-7 items-center rounded-full bg-emerald-brand/10 px-2.5 text-xs font-semibold text-emerald-brand dark:bg-gold/15 dark:text-gold">
                          {v.verse_key}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Juz {v.juz_number} · Page {v.page_number}
                        </span>
                        {isLastRead && <Badge variant="gold">Last read</Badge>}
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveAudioVerseKey(v.verse_key)}
                          title="Play audio"
                          aria-label={`Play Ayah ${v.verse_key}`}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Play className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleBookmark(v.verse_key)}
                          title={isBookmarked ? "Remove bookmark" : "Bookmark Ayah"}
                          aria-label={`Bookmark Ayah ${v.verse_key}`}
                          className={cn(
                            "rounded-lg p-1.5 hover:bg-muted",
                            isBookmarked ? "text-gold" : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {isBookmarked ? (
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopy(`ar-${v.verse_key}`, v.arabic_text)}
                          title="Copy Arabic"
                          aria-label={`Copy Arabic text of Ayah ${v.verse_key}`}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          {copiedKey === `ar-${v.verse_key}` ? (
                            <Check className="h-3.5 w-3.5 text-gold" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShare(v)}
                          title="Share Ayah"
                          aria-label={`Share Ayah ${v.verse_key}`}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoteModalVerse(v)}
                          title="Personal notes"
                          aria-label={`Notes for Ayah ${v.verse_key}`}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg p-1.5 hover:bg-muted",
                            verseNotes.length > 0
                              ? "text-emerald-brand dark:text-gold"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <StickyNote className="h-3.5 w-3.5" />
                          {verseNotes.length > 0 && (
                            <span className="text-[10px] font-semibold">{verseNotes.length}</span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleMarkRead(v.surah_number, v.ayah_number)}
                          title="Mark as last read"
                          className="rounded-lg px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          Mark read
                        </button>
                        <Link
                          href={`/tafseer?surah=${v.surah_number}&ayah=${v.ayah_number}`}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                          title="Read Tafseer for this Ayah"
                        >
                          <BookMarked className="h-3 w-3" />
                          <span>Tafseer</span>
                        </Link>
                        <Link
                          href={`/ai-research?verseKey=${encodeURIComponent(v.verse_key)}&verseId=${encodeURIComponent(v.id)}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-gold/30 bg-gold/10 px-2 py-1 text-[10px] font-semibold text-emerald-brand hover:bg-gold/20 dark:text-gold"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Research</span>
                        </Link>
                      </div>
                    </div>

                    {/* Verbatim Arabic Uthmani Text */}
                    <p
                      className="quran-script mt-5 text-end text-foreground"
                      style={{ fontSize: `${arabicFontSize}px`, lineHeight: arabicLineHeight }}
                    >
                      {v.arabic_text}
                    </p>

                    {/* Separate Translations (Local DB + Global fawazahmed0/quran-api CDN) */}
                    {readingMode === "ayah_translation" &&
                      (v.translations.length > 0 || activeCdnEditions.length > 0) && (
                        <div
                          className={cn(
                            "mt-5 border-t border-border/50 pt-4",
                            compareSideBySide &&
                              v.translations.length + activeCdnEditions.length > 1
                              ? "grid gap-4 md:grid-cols-2"
                              : "space-y-3",
                          )}
                        >
                          {v.translations.map((tr) => (
                            <div
                              key={tr.external_key}
                              className="rounded-xl bg-muted/35 p-3.5"
                            >
                              <p
                                dir={tr.direction}
                                className={cn(
                                  "text-sm leading-relaxed text-foreground/90",
                                  tr.language_code === "ur" && "font-locale-ur text-base",
                                  tr.language_code === "hi" && "font-locale-hi",
                                )}
                              >
                                {tr.translated_text}
                              </p>
                              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                                <span>
                                  {tr.translator_name} ({tr.language_code.toUpperCase()})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopy(
                                      `${tr.external_key}-${v.verse_key}`,
                                      tr.translated_text,
                                    )
                                  }
                                  className="hover:text-foreground"
                                >
                                  {copiedKey === `${tr.external_key}-${v.verse_key}`
                                    ? "Copied"
                                    : "Copy"}
                                </button>
                              </div>
                            </div>
                          ))}

                          {activeCdnEditions.map((ed) => {
                            const text = cdnVerseMaps[ed.name]?.get(v.ayah_number);
                            if (!text) return null;
                            return (
                              <div
                                key={`cdn-${ed.name}`}
                                className="rounded-xl border border-gold/25 bg-gold/5 p-3.5"
                              >
                                <p
                                  dir={ed.direction}
                                  className="text-sm leading-relaxed text-foreground/90"
                                >
                                  {text}
                                </p>
                                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                                  <span>
                                    {ed.author || ed.name} ({ed.language}) · quran-api
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleCopy(`cdn-${ed.name}-${v.verse_key}`, text)
                                    }
                                    className="hover:text-foreground"
                                  >
                                    {copiedKey === `cdn-${ed.name}-${v.verse_key}`
                                      ? "Copied"
                                      : "Copy"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Private Notes Modal */}
      {noteModalVerse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-deep/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-semibold text-foreground">
                Private Notes · Quran {noteModalVerse.verse_key}
              </h3>
              <button
                type="button"
                onClick={() => setNoteModalVerse(null)}
                className="rounded-lg p-1 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNote} className="mt-4 space-y-3">
              <textarea
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={3}
                placeholder="Write a personal reflection or research note..."
                className="w-full rounded-xl border border-input bg-background p-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button type="submit" size="sm">
                Save note
              </Button>
            </form>

            <ul className="mt-5 max-h-56 space-y-2 overflow-y-auto">
              {(notesByVerse.get(noteModalVerse.verse_key) ?? []).map((n) => (
                <li
                  key={n.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3 text-xs"
                >
                  <p className="leading-relaxed text-foreground">{n.note}</p>
                  <button
                    type="button"
                    onClick={() => void handleDeleteNote(n.id)}
                    aria-label="Delete note"
                    className="text-muted-foreground hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {/* Persistent Audio Player */}
      <AudioPlayerBar
        activeVerse={activeAudioVerse}
        surahName={currentSurahMeta?.transliteration ?? `Surah ${selectedSurah}`}
        reciters={reciters}
        selectedReciter={selectedReciter}
        onChangeReciter={setSelectedReciter}
        onPrev={handleAudioPrev}
        onNext={handleAudioNext}
        onClose={() => setActiveAudioVerseKey(null)}
        continuous={continuousAudio}
        onToggleContinuous={() => setContinuousAudio((v) => !v)}
      />
    </div>
  );
}
