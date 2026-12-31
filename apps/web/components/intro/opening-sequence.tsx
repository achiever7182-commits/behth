"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";

const TOTAL_SCENES = 5;

interface RevealSceneProps {
  id: string;
  index: number;
  children: React.ReactNode;
}

function RevealScene({ id, index, children }: RevealSceneProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(index === 0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.unobserve(el);
          }
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id={id}
      ref={ref}
      className="flex min-h-[78dvh] w-full items-center justify-center px-5 py-16 sm:px-10"
    >
      <div
        className={`mx-auto w-full max-w-4xl text-center transition-all duration-700 ease-out ${
          revealed ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
        }`}
      >
        {children}
      </div>
    </section>
  );
}

export function OpeningSequence() {
  const router = useRouter();
  const [activeScene, setActiveScene] = useState(0);
  const [scrollPct, setScrollPct] = useState(12);
  const [exiting, setExiting] = useState(false);

  const finishIntro = useCallback(() => {
    if (exiting) return;
    setExiting(true);
    try {
      document.cookie = "islamic_ai_intro_seen=1; path=/; SameSite=Lax";
    } catch {
      // Ignore cookie errors
    }
    window.setTimeout(() => {
      window.scrollTo(0, 0);
      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("next");
      const safeNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      router.push(safeNext);
      router.refresh();
    }, 280);
  }, [exiting, router]);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollPct(Math.max(12, Math.round(ratio * 100)));

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
        setActiveScene(TOTAL_SCENES - 1);
        return;
      }

      const mid = window.innerHeight / 2;
      let closestIdx = 0;
      let closestDist = Infinity;
      for (let i = 0; i < TOTAL_SCENES; i++) {
        const el = document.getElementById(`intro-scene-${i}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height / 2 - mid);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }
      setActiveScene(closestIdx);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") finishIntro();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [finishIntro]);

  const scrollToScene = (idx: number) => {
    const el = document.getElementById(`intro-scene-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div
      className={`relative min-h-screen w-full bg-[#071A14] text-[#FAF8F1] transition-opacity duration-300 ${
        exiting ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Fixed ambient backdrop (never captures scroll events) */}
      <div
        className="geometric-pattern pointer-events-none fixed inset-0 z-0 opacity-30"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(184,149,82,0.16)_0%,rgba(20,90,67,0.34)_44%,rgba(7,26,20,0.94)_82%)]"
        aria-hidden="true"
      />

      {/* Fixed Top Navigation & Progress Bar */}
      <header className="fixed inset-x-0 top-0 z-30 border-b border-[#B89552]/20 bg-[#071A14]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#B89552]/40 bg-[#0A221A]/85 px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[#D7BA7D]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Islamic AI</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex" aria-label="Introduction scenes">
              {Array.from({ length: TOTAL_SCENES }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToScene(idx)}
                  aria-label={`Scroll to scene ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    activeScene === idx
                      ? "w-7 bg-[#C5A46D]"
                      : "w-2 bg-[#FAF8F1]/30 hover:bg-[#FAF8F1]/60"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={finishIntro}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#B89552]/45 bg-[#0A221A]/85 px-4 py-2 text-xs font-medium text-[#FAF8F1] transition-colors hover:border-[#C5A46D] hover:bg-[#103D32]"
            >
              <span>Skip Intro</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="h-0.5 w-full bg-[#FAF8F1]/10">
          <div
            className="h-full bg-[#C5A46D] transition-all duration-200"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </header>

      {/* Natural Document Scroll Scenes */}
      <main className="relative z-10 pt-16">
        {/* Scene 1 */}
        <RevealScene id="intro-scene-0" index={0}>
          <div className="space-y-6">
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#D7BA7D]">
              Reflection · 1 of 5
            </p>
            <h1 className="text-3xl font-light tracking-tight text-[#FAF8F1] sm:text-5xl md:text-6xl">
              Have you ever wondered...
            </h1>
            <div className="pt-6">
              <button
                type="button"
                onClick={() => scrollToScene(1)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FAF8F1]/75 transition-colors hover:text-[#D7BA7D]"
              >
                <span>Scroll down to continue</span>
                <ChevronDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
              </button>
            </div>
          </div>
        </RevealScene>

        {/* Scene 2 */}
        <RevealScene id="intro-scene-1" index={1}>
          <div className="space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#D7BA7D]">
              Reflection · 2 of 5
            </p>
            <h2 className="mx-auto max-w-3xl text-2xl font-light leading-snug tracking-tight text-[#FAF8F1] sm:text-4xl md:text-5xl">
              How Allah made His words easy for us to remember...
            </h2>
          </div>
        </RevealScene>

        {/* Scene 3 — Prominent Plain Emerald Quranic Ayah */}
        <RevealScene id="intro-scene-2" index={2}>
          <div className="mx-auto max-w-3xl rounded-3xl border border-[#C5A46D]/45 bg-[#103D32] px-6 py-8 shadow-[0_12px_48px_rgba(0,0,0,0.35)] sm:px-10 sm:py-10">
            <p
              dir="rtl"
              lang="ar"
              className="quran-script text-2xl font-normal leading-[2.2] text-[#FAF8F1] sm:text-4xl md:text-[2.65rem]"
            >
              وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ
            </p>
            <div className="mx-auto my-6 flex items-center justify-center gap-3" aria-hidden="true">
              <span className="h-px w-12 bg-[#D7BA7D]/50" />
              <span className="h-1.5 w-1.5 rotate-45 bg-[#D7BA7D]" />
              <span className="h-px w-12 bg-[#D7BA7D]/50" />
            </div>
            <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#FAF8F1]/95 sm:text-xl">
              &ldquo;And We have certainly made the Qur&apos;an easy for remembrance, so is there
              anyone who will remember?&rdquo;
            </p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#D7BA7D] sm:text-sm">
              Surah Al-Qamar (54:17)
            </p>
          </div>
        </RevealScene>

        {/* Scene 4 */}
        <RevealScene id="intro-scene-3" index={3}>
          <div className="space-y-5">
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#D7BA7D]">
              Reflection · 4 of 5
            </p>
            <h2 className="mx-auto max-w-3xl text-2xl font-light leading-snug tracking-tight text-[#FAF8F1] sm:text-4xl md:text-5xl">
              Guidance is a blessing. Seeking it is a journey.
            </h2>
          </div>
        </RevealScene>

        {/* Scene 5 */}
        <RevealScene id="intro-scene-4" index={4}>
          <div className="space-y-7 pb-10">
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#D7BA7D]">
              Reflection · 5 of 5
            </p>
            <h2 className="mx-auto max-w-3xl text-2xl font-light leading-snug tracking-tight text-[#FAF8F1] sm:text-4xl">
              Begin your journey towards knowledge, understanding and guidance.
            </h2>
            <div>
              <button
                type="button"
                onClick={finishIntro}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#B89552] px-8 text-sm font-semibold text-[#0B241D] shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#C9A866]"
              >
                <span>Continue to Islamic AI</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </RevealScene>
      </main>
    </div>
  );
}
