"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  GraduationCap,
  Library,
  PlaySquare,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/layout/global-search";
import { SectionHeading } from "@/components/common/section-heading";
import { DailyHadithCard } from "@/components/home/daily-hadith-card";
import { Card } from "@/components/ui/card";
import { formatLocalizedDate } from "@/lib/utils";

interface HomeViewProps {
  apiConnected: boolean;
  apiVersion: string | null;
}

export function HomeView({ apiConnected, apiVersion }: HomeViewProps) {
  const { dict, locale } = useApp();

  const pillars = [
    {
      href: "/quran",
      title: dict.modules.quran.title,
      description: dict.modules.quran.shortDescription,
      icon: BookOpen,
      tag: "Primary Text",
      image: "/images/dashboard/pillar-quran.jpg",
      imageAlt: "Illuminated Quranic manuscript on a wooden rehal",
    },
    {
      href: "/hadith",
      title: dict.modules.hadith.title,
      description: dict.modules.hadith.shortDescription,
      icon: ScrollText,
      tag: "10 Collections",
      image: "/images/dashboard/pillar-hadith.jpg",
      imageAlt: "Classical leather-bound Hadith volumes on cedar shelves",
    },
    {
      href: "/tafseer",
      title: dict.modules.tafseer.title,
      description: dict.modules.tafseer.shortDescription,
      icon: BookMarked,
      tag: "Exegesis",
      image: "/images/dashboard/pillar-tafseer.jpg",
      imageAlt: "Traditional calligraphy qalam pen, inkwell, and parchment",
    },
    {
      href: "/ai-research",
      title: dict.modules.aiResearch.title,
      description: dict.modules.aiResearch.shortDescription,
      icon: Sparkles,
      tag: "Source-Grounded",
      image: "/images/dashboard/pillar-ai-research.jpg",
      imageAlt: "Islamic geometric mashrabiya casting golden light patterns",
    },
    {
      href: "/hadith-checker",
      title: dict.modules.hadithChecker.title,
      description: dict.modules.hadithChecker.shortDescription,
      icon: ShieldCheck,
      tag: "Isnad & Grading",
      image: "/images/dashboard/pillar-hadith-checker.jpg",
      imageAlt: "Antique brass astrolabe beside a classical manuscript",
    },
  ];

  const exploreMore = [
    {
      href: "/videos",
      title: dict.nav.videos,
      description:
        "Curated and searchable Islamic educational lectures, recitations, and lessons with channel verification.",
      icon: PlaySquare,
    },
    {
      href: "/learn-quran",
      title: "Learn Quran",
      description:
        "Guided Quranic reading, tajweed essentials, and structured learning pathways.",
      icon: GraduationCap,
    },
    {
      href: "/library",
      title: dict.modules.library.title,
      description: dict.modules.library.shortDescription,
      icon: Library,
    },
  ];

  const today = formatLocalizedDate(new Date(), locale);

  return (
    <div className="space-y-14">
        {/* Image-Led Hero Section */}
        <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-gold/30 bg-[#0C2B22] shadow-editorial dark:border-border dark:shadow-editorial-dark">
          {/* Architectural Background Image */}
          <Image
            src="/images/dashboard/hero-mosque-arches.jpg"
            alt="Sunlit Islamic mosque courtyard with carved limestone arches"
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1152px"
            quality={82}
            className="object-cover object-center"
          />

          {/* Multi-stop gradient scrim for crisp readability in Light & Dark modes */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A221B]/95 via-[#0E2F25]/88 to-[#145A43]/70 dark:from-[#081511]/95 dark:via-[#0B1E18]/88 dark:to-[#101713]/75"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#092019]/75 via-transparent to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 grid gap-8 px-6 py-10 text-[#FAF8F1] sm:px-10 sm:py-14 lg:grid-cols-12 lg:items-center lg:px-14">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full border border-[#D7BA7D]/45 bg-[#0A231B]/70 px-3 py-1 text-xs font-medium text-[#E5CA90] backdrop-blur-sm">
                  {dict.hero.eyebrow}
                </span>
                <span className="inline-flex items-center rounded-full border border-[#FAF8F1]/20 bg-[#0A231B]/65 px-3 py-1 text-xs font-medium text-[#FAF8F1]/90 backdrop-blur-sm">
                  <span
                    className={`me-1.5 inline-block h-1.5 w-1.5 rounded-full ${
                      apiConnected ? "bg-[#6EE7B7]" : "bg-[#FAF8F1]/50"
                    }`}
                  />
                  {apiConnected
                    ? `${dict.sections.apiStatusConnected}${apiVersion ? ` · v${apiVersion}` : ""}`
                    : dict.sections.apiStatusOffline}
                </span>
                <Link
                  href="/intro"
                  className="inline-flex items-center gap-1 rounded-full border border-[#FAF8F1]/25 bg-[#0A231B]/60 px-2.5 py-1 text-[11px] font-medium text-[#FAF8F1]/85 backdrop-blur-sm transition-colors hover:border-[#D7BA7D]/60 hover:text-[#FAF8F1]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Replay Intro</span>
                </Link>
              </div>

              <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#FAF8F1] drop-shadow-sm sm:text-5xl sm:leading-[1.12]">
                {dict.hero.headline}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#FAF8F1]/85 sm:text-lg">
                {dict.hero.subtext}
              </p>

              {/* Prominent access to Quran and Hadith */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/quran"
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#B89552] px-6 text-sm font-semibold text-[#0B241D] shadow-md transition-colors hover:bg-[#C9A866]"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{dict.hero.primaryCta}</span>
                </Link>
                <Link
                  href="/hadith"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#FAF8F1]/35 bg-[#0A231B]/65 px-6 text-sm font-medium text-[#FAF8F1] backdrop-blur-sm transition-colors hover:border-[#D7BA7D] hover:bg-[#0A231B]/85"
                >
                  <ScrollText className="h-4 w-4 text-[#D7BA7D]" aria-hidden="true" />
                  <span>{dict.modules.hadith.title}</span>
                </Link>
                <Link
                  href="/ai-research"
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#FAF8F1]/25 bg-black/20 px-5 text-sm font-medium text-[#FAF8F1]/90 backdrop-blur-sm transition-colors hover:border-[#FAF8F1]/50 hover:bg-black/35"
                >
                  <span>{dict.hero.secondaryCta}</span>
                  <ArrowRight className="h-4 w-4 rtl:scale-x-[-1]" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-8 max-w-2xl text-foreground [&_p]:text-[#FAF8F1]/80">
                <GlobalSearch variant="hero" />
              </div>
            </div>

            {/* Subtle Floating Date & Heritage Plaque */}
            <div className="hidden lg:col-span-4 lg:flex lg:flex-col lg:items-end lg:justify-end">
              <div className="rounded-2xl border border-[#D7BA7D]/35 bg-[#0A231B]/75 px-5 py-4 text-end backdrop-blur-md">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7BA7D]">
                  {dict.hero.calligraphyCaption}
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#FAF8F1]">{today}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Prominent Quranic Ayah — Plain Emerald Surface (No Photos/Overlays) */}
        <section className="rounded-3xl border border-[#B89552]/40 bg-[#103D32] px-6 py-8 text-center text-[#FAF8F1] shadow-editorial sm:px-12 sm:py-10 dark:border-[#B89552]/35 dark:bg-[#0D3229] dark:shadow-editorial-dark">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#D7BA7D]">
            Quranic Reflection
          </p>
          <p
            dir="rtl"
            lang="ar"
            className="quran-script mt-4 text-2xl font-normal leading-[2.2] text-[#FAF8F1] drop-shadow-sm sm:text-4xl"
          >
            ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ
          </p>
          <div className="mx-auto my-5 flex items-center justify-center gap-3" aria-hidden="true">
            <span className="h-px w-10 bg-[#D7BA7D]/45" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#D7BA7D]" />
            <span className="h-px w-10 bg-[#D7BA7D]/45" />
          </div>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#FAF8F1]/95 sm:text-lg">
            &ldquo;This is the Book about which there is no doubt, a guidance for those conscious of
            Allah.&rdquo;
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs">
            <span className="font-semibold uppercase tracking-[0.18em] text-[#D7BA7D]">
              Surah Al-Baqarah (2:2)
            </span>
            <Link
              href="/quran"
              className="inline-flex items-center gap-1 font-medium text-[#FAF8F1]/90 underline-offset-4 hover:text-[#D7BA7D] hover:underline"
            >
              <span>Read in Quran Explorer</span>
              <ArrowRight className="h-3.5 w-3.5 rtl:scale-x-[-1]" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Daily Hadith Section — Image-Led Prominent Reflection */}
        <section className="animate-fade-up space-y-4">
          <SectionHeading
            title="Daily Hadith"
            subtitle="Selected deterministically for today from verified Sahih al-Bukhari editions, adapting on Jumu'ah and Eid."
          />
          <DailyHadithCard />
        </section>

        {/* Explore Islamic Knowledge — Five Image-Led Pillars */}
        <section className="space-y-6">
          <SectionHeading
            title={dict.sections.knowledgeHeading}
            subtitle={dict.sections.knowledgeSubtitle}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {pillars.map((pillar, index) => {
              const Icon = pillar.icon;
              const isFeatured = index === 0;
              return (
                <Link
                  key={pillar.href}
                  href={pillar.href}
                  className={`group block ${isFeatured ? "sm:col-span-2 lg:col-span-2" : ""}`}
                >
                  <div
                    className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gold/25 p-6 text-[#FAF8F1] shadow-editorial transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 dark:border-border dark:shadow-editorial-dark ${
                      isFeatured ? "min-h-[260px] sm:p-7" : "min-h-[245px]"
                    }`}
                  >
                    <Image
                      src={pillar.image}
                      alt={pillar.imageAlt}
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      quality={78}
                      className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A221A]/95 via-[#0E2F25]/78 to-[#103D32]/55 dark:from-[#07110E]/95 dark:via-[#0B1915]/82 dark:to-[#101713]/65"
                      aria-hidden="true"
                    />

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D7BA7D]/40 bg-[#0A231B]/75 text-[#D7BA7D] backdrop-blur-sm transition-colors group-hover:bg-[#B89552] group-hover:text-[#0B241D]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="rounded-full border border-[#FAF8F1]/20 bg-[#0A231B]/70 px-2.5 py-0.5 text-[11px] font-medium text-[#E5CA90] backdrop-blur-sm">
                          {pillar.tag}
                        </span>
                      </div>

                      <h3 className="mt-5 text-lg font-semibold text-[#FAF8F1] drop-shadow-sm">
                        {pillar.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#FAF8F1]/85">
                        {pillar.description}
                      </p>
                    </div>

                    <div className="relative z-10 mt-5 flex items-center gap-1.5 text-sm font-medium text-[#D7BA7D]">
                      <span>{dict.sections.viewModule}</span>
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-1 rtl:scale-x-[-1] rtl:group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Continue Exploring — Balanced Solid Warm-Ivory Cards */}
        <section className="space-y-6">
          <SectionHeading
            title="Continue Exploring"
            subtitle="Educational video discovery, guided Quran learning, and your personal study library."
          />
          <div className="grid gap-5 md:grid-cols-3">
            {exploreMore.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="group block">
                  <Card className="flex h-full flex-col justify-between p-5 transition-colors hover:border-gold/50">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-emerald-brand dark:bg-gold/15 dark:text-gold">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-brand dark:text-gold">
                      <span>Open</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 rtl:scale-x-[-1]"
                        aria-hidden="true"
                      />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
    </div>
  );
}
