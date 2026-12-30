"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Clock,
  History,
  ScrollText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/layout/global-search";
import { SectionHeading } from "@/components/common/section-heading";
import { FeatureCard } from "@/components/common/feature-card";
import { EmptyState } from "@/components/common/empty-state";
import { QuranVersePreview } from "@/components/common/quran-verse-preview";
import { ResearchPreview } from "@/components/common/research-preview";
import { Badge } from "@/components/ui/badge";
import { formatLocalizedDate } from "@/lib/utils";

interface HomeViewProps {
  apiConnected: boolean;
  apiVersion: string | null;
}

export function HomeView({ apiConnected, apiVersion }: HomeViewProps) {
  const { dict, locale } = useApp();

  const modules = [
    {
      href: "/quran",
      title: dict.modules.quran.title,
      description: dict.modules.quran.shortDescription,
      icon: <BookOpen className="h-5 w-5" aria-hidden="true" />,
    },
    {
      href: "/hadith",
      title: dict.modules.hadith.title,
      description: dict.modules.hadith.shortDescription,
      icon: <ScrollText className="h-5 w-5" aria-hidden="true" />,
    },
    {
      href: "/tafseer",
      title: dict.modules.tafseer.title,
      description: dict.modules.tafseer.shortDescription,
      icon: <BookMarked className="h-5 w-5" aria-hidden="true" />,
    },
    {
      href: "/ai-research",
      title: dict.modules.aiResearch.title,
      description: dict.modules.aiResearch.shortDescription,
      icon: <Sparkles className="h-5 w-5" aria-hidden="true" />,
    },
    {
      href: "/hadith-checker",
      title: dict.modules.hadithChecker.title,
      description: dict.modules.hadithChecker.shortDescription,
      icon: <ShieldCheck className="h-5 w-5" aria-hidden="true" />,
    },
  ];

  const today = formatLocalizedDate(new Date(), locale);

  return (
    <div className="space-y-14">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-card to-emerald-brand/5 px-6 py-12 shadow-editorial sm:px-10 sm:py-16 lg:px-14 dark:to-emerald-deep/60 dark:shadow-editorial-dark">
        <div
          className="geometric-pattern pointer-events-none absolute inset-0 opacity-45"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-24 end-[-8%] h-72 w-72 rounded-full bg-gold/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 start-[-8%] h-72 w-72 rounded-full bg-emerald-brand/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="gold">{dict.hero.eyebrow}</Badge>
              <Badge variant={apiConnected ? "success" : "neutral"}>
                <span
                  className={`me-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                    apiConnected ? "bg-emerald-brand dark:bg-gold" : "bg-muted-foreground"
                  }`}
                />
                {apiConnected
                  ? `${dict.sections.apiStatusConnected}${apiVersion ? ` · v${apiVersion}` : ""}`
                  : dict.sections.apiStatusOffline}
              </Badge>
            </div>

            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.12]">
              {dict.hero.headline}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {dict.hero.subtext}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/quran"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-brand px-6 text-sm font-medium text-ivory shadow-sm transition-colors hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep dark:hover:bg-gold/90"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{dict.hero.primaryCta}</span>
              </Link>
              <Link
                href="/ai-research"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:border-gold/50 hover:bg-muted/60"
              >
                <span>{dict.hero.secondaryCta}</span>
                <ArrowRight className="h-4 w-4 rtl:scale-x-[-1]" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 max-w-2xl">
              <GlobalSearch variant="hero" />
            </div>
          </div>

          {/* Ornamental geometric emblem inspired by classical Islamic manuscripts */}
          <div className="hidden lg:col-span-4 lg:flex lg:flex-col lg:items-center lg:justify-center">
            <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-gold/30 bg-emerald-brand/[0.04] p-6">
              <svg
                viewBox="0 0 240 240"
                className="h-full w-full text-gold"
                role="img"
                aria-label="Islamic geometric eight-pointed star emblem"
              >
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="0.75"
                  strokeOpacity="0.45"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="96"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeOpacity="0.3"
                  strokeDasharray="3 5"
                />
                <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.8">
                  <rect x="64" y="64" width="112" height="112" rx="2" />
                  <rect
                    x="64"
                    y="64"
                    width="112"
                    height="112"
                    rx="2"
                    transform="rotate(45 120 120)"
                  />
                </g>
                <g fill="none" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.55">
                  <rect x="82" y="82" width="76" height="76" />
                  <rect x="82" y="82" width="76" height="76" transform="rotate(45 120 120)" />
                </g>
                <circle
                  cx="120"
                  cy="120"
                  r="24"
                  fill="currentColor"
                  fillOpacity="0.08"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
                <path
                  d="M120 104 L124 116 L136 120 L124 124 L120 136 L116 124 L104 120 L116 116 Z"
                  fill="currentColor"
                  fillOpacity="0.75"
                />
              </svg>
            </div>
            <p className="mt-4 text-xs font-medium text-muted-foreground">{today}</p>
            <p className="mt-0.5 text-[11px] uppercase tracking-widest text-gold">
              {dict.hero.calligraphyCaption}
            </p>
          </div>
        </div>
      </section>

      {/* Explore Islamic Knowledge grid */}
      <section className="space-y-6">
        <SectionHeading
          title={dict.sections.knowledgeHeading}
          subtitle={dict.sections.knowledgeSubtitle}
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((mod) => (
            <FeatureCard
              key={mod.href}
              href={mod.href}
              title={mod.title}
              description={mod.description}
              icon={mod.icon}
              badgeLabel={dict.sections.upcomingBadge}
              actionLabel={dict.sections.viewModule}
            />
          ))}
        </div>
      </section>

      {/* Daily Quran Reflection (verified placeholder only) */}
      <section className="space-y-4">
        <SectionHeading
          title={dict.sections.dailyVerseHeading}
          subtitle={dict.sections.dailyVerseSubtitle}
        />
        <QuranVersePreview />
      </section>

      {/* Research Assistant preview */}
      <section className="space-y-4">
        <SectionHeading
          title={dict.sections.researchPreviewHeading}
          subtitle={dict.sections.researchPreviewSubtitle}
        />
        <ResearchPreview />
      </section>

      {/* Continue Reading & Recently Visited */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <SectionHeading
            title={dict.sections.continueReadingHeading}
            subtitle={dict.sections.continueReadingSubtitle}
          />
          <EmptyState
            icon={<Clock className="h-5 w-5" aria-hidden="true" />}
            title={dict.sections.emptyContinueTitle}
            description={dict.sections.emptyContinueDescription}
          />
        </div>

        <div className="space-y-4">
          <SectionHeading
            title={dict.sections.recentHeading}
            subtitle={dict.sections.recentSubtitle}
          />
          <EmptyState
            icon={<History className="h-5 w-5" aria-hidden="true" />}
            title={dict.sections.emptyRecentTitle}
            description={dict.sections.emptyRecentDescription}
          />
        </div>
      </section>
    </div>
  );
}
