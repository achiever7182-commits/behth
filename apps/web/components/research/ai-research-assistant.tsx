"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BookMarked,
  BookOpen,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { ResearchResponse } from "@/app/api/v1/research/route";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const STARTER_TOPICS = [
  "2:255",
  "Patience in hardship",
  "Mercy in the Quran",
  "Seeking knowledge",
  "Gratitude",
  "Forgiveness",
];

export function AiResearchAssistant() {
  const searchParams = useSearchParams();
  const initialVerseKey = searchParams.get("verseKey") ?? "";
  const initialQuery = searchParams.get("q") ?? "";

  const [input, setInput] = useState(initialVerseKey || initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ResearchResponse[]>([]);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  const handleListen = async (text: string, idx: number) => {
    if (audioEl) {
      audioEl.pause();
      setAudioEl(null);
      if (speakingIdx === idx) {
        setSpeakingIdx(null);
        return;
      }
    }
    setSpeakingIdx(idx);
    try {
      const res = await fetch("/api/v1/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        setSpeakingIdx(null);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => {
        setSpeakingIdx(null);
        URL.revokeObjectURL(url);
      };
      setAudioEl(audio);
      await audio.play();
    } catch {
      setSpeakingIdx(null);
    }
  };

  const runResearch = useCallback(async (rawQuery: string, verseKey?: string) => {
    const q = (verseKey || rawQuery).trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: rawQuery, verseKey }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(err?.error?.message ?? `Research request failed (${res.status}).`);
      }
      const data = (await res.json()) as ResearchResponse;
      setHistory((prev) => [data, ...prev]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to run research query right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-run if navigated from Quran Explorer (?verseKey=) or global search (?q=)
  useEffect(() => {
    if (initialVerseKey) {
      void runResearch(initialVerseKey, initialVerseKey);
    } else if (initialQuery) {
      void runResearch(initialQuery);
    }
  }, [initialVerseKey, initialQuery, runResearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runResearch(input);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">
              <Sparkles className="me-1 h-3 w-3" aria-hidden="true" />
              Source-Grounded Retrieval
            </Badge>
            <Badge variant="neutral">Verified Citations Only</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            AI Research Assistant
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Ask a topic or enter a verse reference (like <code>2:255</code>) to retrieve verbatim
            Quranic citations, Saheeh International translations, and classical Tafseer Ibn Kathir
            commentary.
          </p>
        </div>

        <Link
          href="/hadith-checker"
          className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/70 sm:self-auto"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          <span>Sanad Checker</span>
        </Link>
      </div>

      {/* Research Input Bar */}
      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about patience, mercy, knowledge, or enter 2:255..."
              className="h-11 ps-10 text-sm"
            />
          </div>
          <Button type="submit" disabled={loading || !input.trim()} className="h-11 px-6">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Researching...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Research</span>
              </>
            )}
          </Button>
        </form>

        {/* Starter Topic Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-muted-foreground">Try:</span>
          {STARTER_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setInput(topic);
                void runResearch(topic, /^\d+:\d+$/.test(topic) ? topic : undefined);
              }}
              className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-foreground transition-colors hover:border-gold/50 hover:bg-gold/10"
            >
              {topic}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-red-300/50 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </Card>

      {/* Research Results Feed */}
      {history.length === 0 && !loading ? (
        <Card className="flex flex-col items-center justify-center p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-brand text-gold">
            <Sparkles className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-foreground">
            Transparent, citation-first research
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
            Every answer retrieves directly from verified Quranic text (Tanzil Uthmani v1.1) and
            classical Tafseer Ibn Kathir — no invented quotations or unverified AI claims.
          </p>
        </Card>
      ) : (
        <div className="space-y-6">
          {history.map((res, idx) => (
            <Card key={`${res.generatedAt}-${idx}`} className="p-6 space-y-5">
              <div className="border-b border-border/70 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-foreground">
                    &ldquo;{res.query}&rdquo;
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleListen(res.summary, idx)}
                      className="inline-flex h-7 items-center gap-1 rounded-full border border-border bg-background px-2.5 text-[11px] font-medium text-foreground hover:border-gold/50"
                      title="Listen to summary (ElevenLabs)"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                      <span>{speakingIdx === idx ? "Stop" : "Listen"}</span>
                    </button>
                    <Badge variant="success">
                      {res.mode === "gemini_grounded"
                        ? "Gemini · Verified Sources"
                        : "Verified Primary Sources"}
                    </Badge>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{res.summary}</p>
              </div>

              {/* Grounded Quranic Citations */}
              {res.verses.length > 0 && (
                <div className="space-y-3">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-brand dark:text-gold">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Quranic Citations ({res.verses.length})</span>
                  </h3>
                  <div className="space-y-3">
                    {res.verses.map((v) => (
                      <div
                        key={v.verseKey}
                        className="rounded-xl border border-border/80 bg-muted/25 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="gold">
                            {v.surahName} ({v.verseKey})
                          </Badge>
                          <div className="flex items-center gap-3 text-[11px] font-medium">
                            <Link
                              href={`/tafseer?surah=${v.surahNumber}&ayah=${v.ayahNumber}`}
                              className="inline-flex items-center gap-1 text-emerald-brand hover:underline dark:text-gold"
                            >
                              <span>Tafseer</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                            <Link
                              href="/quran"
                              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                            >
                              <span>Quran Explorer</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                        <p className="quran-script mt-3 text-end text-2xl leading-[2.1] text-foreground">
                          {v.arabicText}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                          {v.englishText}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          — {v.translatorName}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Classical Tafseer Excerpt */}
              {res.tafseer && (
                <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-brand dark:text-gold">
                      <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                      {res.tafseer.workName} · Quran {res.tafseer.verseKey}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {res.tafseer.authorName}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-foreground/90">
                    {res.tafseer.excerpt}
                  </p>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
