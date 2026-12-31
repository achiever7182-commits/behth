"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Languages,
  Loader2,
  RefreshCw,
  Scale,
  ScrollText,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type {
  HadithCollection,
  HadithItem,
  HadithProviderMetadata,
  HadithSection,
} from "@islamic-ai/shared-types";
import { hadithApi } from "@/lib/api/hadith";
import type { SanadCheckReport } from "@/lib/hadith/sanad-checker";
import { HadithCard } from "@/components/hadith/hadith-card";
import { SanadPanel } from "@/components/hadith/sanad-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const PER_PAGE = 20;

export function HadithExplorer() {
  // Catalog state
  const [providers, setProviders] = useState<HadithProviderMetadata[]>([]);
  const [collections, setCollections] = useState<HadithCollection[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Selection state
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>("bukhari");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("English");
  const [sections, setSections] = useState<HadithSection[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [selectedSection, setSelectedSection] = useState<number>(1);
  const [sectionQuery, setSectionQuery] = useState("");

  // Display options
  const [showArabic, setShowArabic] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicFontSize, setArabicFontSize] = useState(24);
  const [selectedSanadId, setSelectedSanadId] = useState<string | null>(null);
  const [sanadReports, setSanadReports] = useState<Record<string, SanadCheckReport>>({});
  const [showSettings, setShowSettings] = useState(false);

  // Section browse state
  const [hadiths, setHadiths] = useState<HadithItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalHadiths, setTotalHadiths] = useState(0);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [hadithsLoading, setHadithsLoading] = useState(false);
  const [hadithsError, setHadithsError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchBookInput, setSearchBookInput] = useState("");
  const [searchNumberInput, setSearchNumberInput] = useState("");
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchMatchType, setSearchMatchType] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [provList, colList] = await Promise.all([
        hadithApi.getProviders(),
        hadithApi.getCollections(),
      ]);
      setProviders(provList);
      setCollections(colList);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : "Failed to load Hadith collections.",
      );
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  // Support deep-linking from Daily Hadith (?collection=bukhari&hadith=876)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const colParam = params.get("collection");
    const hadithParam = params.get("hadith");
    if (!hadithParam) return;
    const num = Number.parseInt(hadithParam, 10);
    if (Number.isNaN(num) || num < 1) return;
    const targetCol = colParam || "bukhari";
    setSelectedCollectionId(targetCol);
    setSearchNumberInput(String(num));
    setIsSearchMode(true);
    setSearching(true);
    hadithApi
      .search({
        collectionId: targetCol,
        hadithNumber: num,
        language: selectedLanguage,
      })
      .then((res) => {
        setHadiths(res.results);
        setPage(1);
        setTotalPages(1);
        setTotalHadiths(res.total);
        setWarnings(res.warnings);
        setSearchMatchType(res.matchType);
      })
      .catch(() => {
        setIsSearchMode(false);
      })
      .finally(() => setSearching(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentCollection = useMemo(
    () => collections.find((c) => c.id === selectedCollectionId) ?? null,
    [collections, selectedCollectionId],
  );

  const availableLanguages = useMemo(() => {
    if (!currentCollection) return ["Arabic", "English"];
    return currentCollection.availableLanguages;
  }, [currentCollection]);

  // Load sections when collection changes
  useEffect(() => {
    let active = true;
    setSectionsLoading(true);
    hadithApi
      .getSections(selectedCollectionId)
      .then((list) => {
        if (!active) return;
        setSections(list);
        if (list.length > 0 && list[0]) {
          setSelectedSection(list[0].sectionNumber);
        } else {
          setSelectedSection(1);
        }
        setPage(1);
        setIsSearchMode(false);
      })
      .catch(() => {
        if (!active) return;
        setSections([]);
      })
      .finally(() => {
        if (active) setSectionsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCollectionId]);

  const loadSectionHadiths = useCallback(async () => {
    if (isSearchMode) return;
    setHadithsLoading(true);
    setHadithsError(null);
    try {
      const res = await hadithApi.getSectionHadiths(
        selectedCollectionId,
        selectedSection,
        selectedLanguage,
        page,
        PER_PAGE,
      );
      setHadiths(res.hadiths);
      setTotalPages(res.totalPages);
      setTotalHadiths(res.total);
      setWarnings(res.warnings);
    } catch (err) {
      setHadithsError(
        err instanceof Error ? err.message : "Failed to load Hadiths for this chapter.",
      );
      setHadiths([]);
    } finally {
      setHadithsLoading(false);
    }
  }, [isSearchMode, selectedCollectionId, selectedSection, selectedLanguage, page]);

  useEffect(() => {
    void loadSectionHadiths();
  }, [loadSectionHadiths]);

  const runSearch = useCallback(
    async (targetPage = 1) => {
      const trimmedQ = searchQuery.trim();
      const parsedBook = searchBookInput.trim()
        ? Number.parseInt(searchBookInput.trim(), 10)
        : undefined;
      const parsedNumber = searchNumberInput.trim()
        ? Number.parseInt(searchNumberInput.trim(), 10)
        : undefined;

      if (!trimmedQ && parsedBook === undefined && parsedNumber === undefined) {
        setIsSearchMode(false);
        return;
      }

      setIsSearchMode(true);
      setSearching(true);
      setHadithsError(null);
      try {
        const res = await hadithApi.search({
          query: trimmedQ,
          collectionId: selectedCollectionId,
          bookNumber: Number.isNaN(parsedBook) ? undefined : parsedBook,
          hadithNumber: Number.isNaN(parsedNumber) ? undefined : parsedNumber,
          language: selectedLanguage,
          page: targetPage,
          perPage: PER_PAGE,
        });
        setHadiths(res.results);
        setPage(res.page);
        setTotalPages(res.totalPages);
        setTotalHadiths(res.total);
        setWarnings(res.warnings);
        setSearchMatchType(res.matchType);
      } catch (err) {
        setHadithsError(err instanceof Error ? err.message : "Hadith search failed.");
        setHadiths([]);
      } finally {
        setSearching(false);
      }
    },
    [searchQuery, searchBookInput, searchNumberInput, selectedCollectionId, selectedLanguage],
  );

  const clearSearch = () => {
    setSearchQuery("");
    setSearchBookInput("");
    setSearchNumberInput("");
    setIsSearchMode(false);
    setSearchMatchType(null);
    setPage(1);
  };

  const filteredSections = useMemo(() => {
    const q = sectionQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || String(s.sectionNumber).includes(q),
    );
  }, [sections, sectionQuery]);

  const activeProvider = providers[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden border-border bg-gradient-to-br from-card via-card to-emerald-brand/5 p-6 shadow-editorial dark:to-emerald-deep/50 dark:shadow-editorial-dark">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">
                <ScrollText className="me-1 h-3 w-3" />
                Hadith Library
              </Badge>
              {collections.length > 0 && (
                <Badge variant="success">{collections.length} Collections Integrated</Badge>
              )}
              {activeProvider && (
                <Badge variant="neutral">{activeProvider.license}</Badge>
              )}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Canonical Hadith Collections
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Browse Arabic matn alongside verified translations with preserved book/chapter
              numbering, source edition provenance, and scholarly grading metadata.
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
          >
            <SlidersHorizontal className="me-1.5 h-4 w-4" />
            Reading Settings
          </Button>
        </div>

        {/* Scholarly vs AI Distinction Notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-brand/25 bg-emerald-brand/5 px-3.5 py-2.5 text-xs text-foreground dark:border-gold/25 dark:bg-gold/5">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-emerald-brand dark:text-gold" />
          <p>
            <span className="font-semibold">Authentication Integrity:</span> Scholarly gradings
            shown on Hadiths come strictly from original edition metadata. AI-generated
            assessments, when present, are always labeled separately and never presented as
            established scholarly verdicts.
          </p>
        </div>

        {/* Reading Settings Drawer */}
        {showSettings && (
          <div className="mt-4 grid gap-4 rounded-xl border border-border bg-card/80 p-4 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={showArabic}
                onChange={(e) => setShowArabic(e.target.checked)}
                className="h-4 w-4 accent-emerald-brand"
              />
              Show Arabic Matn
            </label>
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={showTranslation}
                onChange={(e) => setShowTranslation(e.target.checked)}
                className="h-4 w-4 accent-emerald-brand"
              />
              Show Translation
            </label>
            <div className="flex items-center gap-3 text-sm text-foreground">
              <span className="whitespace-nowrap">Arabic Size ({arabicFontSize}px)</span>
              <input
                type="range"
                min={18}
                max={38}
                value={arabicFontSize}
                onChange={(e) => setArabicFontSize(Number(e.target.value))}
                className="w-full accent-emerald-brand"
              />
            </div>
          </div>
        )}
      </Card>

      {/* Catalog Error State */}
      {catalogError && (
        <Card className="border-destructive/40 bg-destructive/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{catalogError}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={() => void loadCatalog()}>
              <RefreshCw className="me-1.5 h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Search & Filter Controls */}
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(1);
          }}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Collection
            </label>
            <select
              value={selectedCollectionId}
              onChange={(e) => setSelectedCollectionId(e.target.value)}
              disabled={catalogLoading}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-brand/40"
            >
              {collections.length === 0 ? (
                <option value="bukhari">Sahih al Bukhari</option>
              ) : (
                collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name} {col.totalHadiths ? `(${col.totalHadiths})` : ""}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
              <Languages className="h-3.5 w-3.5" />
              Translation
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => {
                setSelectedLanguage(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-brand/40"
            >
              {availableLanguages
                .filter((lang) => lang.toLowerCase() !== "arabic")
                .map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              <option value="Arabic">Arabic Only</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Search Text or Ref
            </label>
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search text or 1:1..."
            />
          </div>

          <div className="grid grid-cols-2 gap-2 md:col-span-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Book #
              </label>
              <Input
                type="number"
                min={0}
                value={searchBookInput}
                onChange={(e) => setSearchBookInput(e.target.value)}
                placeholder="Book"
                className="px-2.5"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Hadith #
              </label>
              <Input
                type="number"
                min={1}
                value={searchNumberInput}
                onChange={(e) => setSearchNumberInput(e.target.value)}
                placeholder="#"
                className="px-2.5"
              />
            </div>
          </div>

          <div className="flex items-end gap-2 md:col-span-2">
            <Button type="submit" className="w-full" disabled={searching}>
              {searching ? (
                <Loader2 className="me-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Search className="me-1.5 h-4 w-4" />
              )}
              Search
            </Button>
            {isSearchMode && (
              <Button type="button" variant="secondary" onClick={clearSearch} title="Clear search">
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </form>
      </Card>

      {/* Main Content Grid: Chapters Sidebar + Hadith List */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Chapters / Books Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <BookOpen className="h-4 w-4 text-emerald-brand dark:text-gold" />
                Books / Chapters
              </h2>
              <Badge variant="neutral">{sections.length}</Badge>
            </div>
            <Input
              value={sectionQuery}
              onChange={(e) => setSectionQuery(e.target.value)}
              placeholder="Filter chapters..."
              className="mb-3 h-9 text-xs"
            />

            {sectionsLoading ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
                Loading chapters...
              </div>
            ) : filteredSections.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No chapters match your filter.
              </p>
            ) : (
              <div className="max-h-[540px] space-y-1 overflow-y-auto pe-1">
                {filteredSections.map((sec) => {
                  const active = !isSearchMode && selectedSection === sec.sectionNumber;
                  return (
                    <button
                      key={sec.sectionNumber}
                      type="button"
                      onClick={() => {
                        setIsSearchMode(false);
                        setSelectedSection(sec.sectionNumber);
                        setPage(1);
                      }}
                      className={cn(
                        "flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-start text-xs transition-colors",
                        active
                          ? "bg-emerald-brand text-ivory dark:bg-gold dark:text-emerald-deep"
                          : "hover:bg-muted text-foreground",
                      )}
                    >
                      <span className="font-medium leading-snug">
                        {sec.sectionNumber}. {sec.name}
                      </span>
                      {sec.hadithNumberFirst !== null && sec.hadithNumberLast !== null && (
                        <span
                          className={cn(
                            "shrink-0 text-[10px]",
                            active ? "opacity-90" : "text-muted-foreground",
                          )}
                        >
                          {sec.hadithNumberFirst}-{sec.hadithNumberLast}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </Card>
        </aside>

        {/* Hadith Results Column */}
        <section className="space-y-4 lg:col-span-8 xl:col-span-9">
          {/* Warnings (e.g. missing translation) */}
          {warnings.length > 0 && (
            <Card className="border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-foreground">
              {warnings.map((w, i) => (
                <p key={i} className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{w}</span>
                </p>
              ))}
            </Card>
          )}

          {/* Error State */}
          {hadithsError && (
            <Card className="border-destructive/40 bg-destructive/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{hadithsError}</span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => (isSearchMode ? void runSearch(page) : void loadSectionHadiths())}
                >
                  <RefreshCw className="me-1.5 h-3.5 w-3.5" />
                  Retry
                </Button>
              </div>
            </Card>
          )}

          {/* Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div>
              {isSearchMode ? (
                <span>
                  Search results ({searchMatchType ?? "query"}):{" "}
                  <strong className="text-foreground">{totalHadiths}</strong> found
                </span>
              ) : (
                <span>
                  Showing <strong className="text-foreground">{hadiths.length}</strong> of{" "}
                  <strong className="text-foreground">{totalHadiths}</strong> Hadiths in{" "}
                  <strong className="text-foreground">
                    {currentCollection?.name ?? selectedCollectionId}
                  </strong>
                </span>
              )}
            </div>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || hadithsLoading || searching}
                  onClick={() => {
                    const next = page - 1;
                    if (isSearchMode) void runSearch(next);
                    else setPage(next);
                  }}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <span>
                  Page {page} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages || hadithsLoading || searching}
                  onClick={() => {
                    const next = page + 1;
                    if (isSearchMode) void runSearch(next);
                    else setPage(next);
                  }}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Loading State */}
          {hadithsLoading || searching ? (
            <Card className="flex items-center justify-center py-16 text-sm text-muted-foreground">
              <Loader2 className="me-2.5 h-5 w-5 animate-spin text-emerald-brand dark:text-gold" />
              Loading Hadith texts and metadata...
            </Card>
          ) : hadiths.length === 0 && !hadithsError ? (
            <Card className="py-14 text-center text-sm text-muted-foreground">
              No Hadiths matched your selection or search criteria.
            </Card>
          ) : (
            <div className="space-y-4">
              {hadiths.map((h) => {
                const sanadOpen = selectedSanadId === h.id;
                return (
                  <div
                    key={h.id}
                    className={
                      sanadOpen
                        ? "grid gap-4 xl:grid-cols-12 items-start"
                        : undefined
                    }
                  >
                    <div className={sanadOpen ? "xl:col-span-7" : undefined}>
                      <HadithCard
                        hadith={h}
                        showArabic={showArabic}
                        showTranslation={showTranslation}
                        arabicFontSize={arabicFontSize}
                        isSanadOpen={sanadOpen}
                        sanadReport={sanadReports[h.id] ?? null}
                        onToggleSanad={() =>
                          setSelectedSanadId((prev) => (prev === h.id ? null : h.id))
                        }
                      />
                    </div>
                    {sanadOpen && (
                      <div className="xl:col-span-5 xl:sticky xl:top-20">
                        <SanadPanel
                          hadith={h}
                          report={sanadReports[h.id] ?? null}
                          onReportReady={(rep) =>
                            setSanadReports((prev) => ({ ...prev, [h.id]: rep }))
                          }
                          onClose={() => setSelectedSanadId(null)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
