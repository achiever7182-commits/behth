"use client";

import React from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  ExternalLink,
  GraduationCap,
  Mic,
  Sparkles,
  Timer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const TAWQIT_EMBED_URL = "https://kkamranxyz-tawqit.static.hf.space";
const TAWQIT_REPO_URL = "https://github.com/spa5k/tawqit";
const TAWQIT_SPACE_URL = "https://huggingface.co/spaces/kkamranxyz/tawqit";

export default function LearnQuranPage() {
  const highlights = [
    {
      title: "tawqit-quran-timings",
      badge: "CC0 Dataset",
      icon: <Timer className="h-4 w-4 text-gold" aria-hidden="true" />,
      description:
        "305 hours across 10 complete reciters and all 114 Surahs — 799,520 word readings with letter timestamps and Tajweed rules.",
      href: "https://huggingface.co/datasets/kkamranxyz/tawqit-quran-timings",
    },
    {
      title: "tawqit-letters",
      badge: "MIT Model",
      icon: <Mic className="h-4 w-4 text-gold" aria-hidden="true" />,
      description:
        "Compact 36 MB Conformer-CTC letter model that runs on CPU, tracking recitation breath by breath across 325,000+ letters.",
      href: "https://huggingface.co/kkamranxyz/tawqit-letters",
    },
    {
      title: "tawqit-edges",
      badge: "Apache-2.0",
      icon: <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />,
      description:
        "Marks word start and end boundaries every 10 ms for smooth joins, helping learners hear exact Tajweed transitions.",
      href: "https://huggingface.co/kkamranxyz/tawqit-edges",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="gold">
              <GraduationCap className="me-1 h-3 w-3" aria-hidden="true" />
              Powered by Tawqit
            </Badge>
            <Badge variant="neutral">10 Reciters · 114 Surahs · Riwayah Hafs</Badge>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Learn Quran · <span className="quran-script">تَوْقِيت</span>
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Listen along as every word and every letter is highlighted in sync with the recitation,
            complete with live Tajweed rules as actually recited.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/quran"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/70"
          >
            <BookOpen className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Quran Explorer</span>
          </Link>
          <Link
            href="/tafseer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/70"
          >
            <BookMarked className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            <span>Tafseer</span>
          </Link>
          <a
            href={TAWQIT_SPACE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-brand px-3.5 text-xs font-medium text-ivory hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep dark:hover:bg-gold/90"
          >
            <span>Open full screen</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Live Interactive Tawqit Player */}
      <Card className="overflow-hidden border-gold/30 p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5 text-xs">
          <span className="font-medium text-foreground">
            Interactive Word &amp; Letter Tajweed Player
          </span>
          <a
            href={TAWQIT_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[11px] text-emerald-brand hover:underline dark:text-gold"
          >
            <span>spa5k/tawqit (Apache-2.0)</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
        <div className="relative w-full bg-background">
          <iframe
            src={TAWQIT_EMBED_URL}
            title="Tawqit — Learn Quran with word and letter timings"
            className="h-[720px] w-full border-0"
            allow="autoplay; fullscreen"
            loading="lazy"
          />
        </div>
      </Card>

      {/* Open-Source Components & Attribution */}
      <div className="grid gap-4 md:grid-cols-3">
        {highlights.map((item) => (
          <a
            key={item.title}
            href={item.href}
            target="_blank"
            rel="noreferrer"
            className="group block h-full"
          >
            <Card className="flex h-full flex-col p-5 transition-colors hover:border-gold/50">
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-brand/10 dark:bg-gold/10">
                  {item.icon}
                </div>
                <Badge variant="neutral">{item.badge}</Badge>
              </div>
              <h2 className="mt-4 text-sm font-semibold text-foreground">{item.title}</h2>
              <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted-foreground">
                {item.description}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-brand group-hover:text-gold dark:text-gold">
                View on Hugging Face
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </span>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
