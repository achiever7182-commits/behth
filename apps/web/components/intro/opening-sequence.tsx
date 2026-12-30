"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ChevronDown, Sparkles } from "lucide-react";

const INTRO_SESSION_KEY = "islamic_ai_intro_seen_v2";

interface OpeningSequenceProps {
  forceOpen?: boolean;
  onComplete?: () => void;
}

export function OpeningSequence({ forceOpen = false, onComplete }: OpeningSequenceProps) {
  const [visible, setVisible] = useState(false);
  const [scene, setScene] = useState<0 | 1 | 2>(0);
  const [lineStep, setLineStep] = useState<number>(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const dismiss = useCallback(() => {
    setExiting(true);
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    window.setTimeout(() => {
      setVisible(false);
      setExiting(false);
      onComplete?.();
    }, 450);
  }, [onComplete]);

  // Initialize visibility on first visit in session or when replayed
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion && !forceOpen) return;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen && !forceOpen) return;

    setVisible(true);
    setScene(0);
    setLineStep(1);
    setScrollProgress(0);
    setExiting(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [forceOpen]);

  // Sequential line reveal within each scene (never auto-hides!)
  useEffect(() => {
    if (!visible) return;
    setLineStep(1);

    if (scene === 0) {
      return;
    }

    if (scene === 1) {
      const t2 = window.setTimeout(() => setLineStep(2), 450);
      const t3 = window.setTimeout(() => setLineStep(3), 1050);
      const t4 = window.setTimeout(() => setLineStep(4), 1600);
      return () => {
        window.clearTimeout(t2);
        window.clearTimeout(t3);
        window.clearTimeout(t4);
      };
    }

    if (scene === 2) {
      const t2 = window.setTimeout(() => setLineStep(2), 550);
      const t3 = window.setTimeout(() => setLineStep(3), 1100);
      return () => {
        window.clearTimeout(t2);
        window.clearTimeout(t3);
      };
    }

    return;
  }, [visible, scene]);

  const scrollToScene = useCallback(
    (targetScene: 0 | 1 | 2) => {
      const el = scrollContainerRef.current;
      if (!el) {
        setScene(targetScene);
        return;
      }
      const maxScroll = el.scrollHeight - el.clientHeight;
      const targetTop = targetScene === 0 ? 0 : targetScene === 1 ? maxScroll * 0.45 : maxScroll * 0.88;
      el.scrollTo({ top: targetTop, behavior: "smooth" });
      setScene(targetScene);
    },
    [],
  );

  const handleAdvance = useCallback(() => {
    if (scene < 2) {
      scrollToScene((scene + 1) as 1 | 2);
    } else {
      dismiss();
    }
  }, [scene, scrollToScene, dismiss]);

  // Scroll listener for natural mouse-wheel & touch progression
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || exiting) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) return;

    const ratio = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
    setScrollProgress(ratio);

    if (ratio < 0.28) {
      setScene(0);
    } else if (ratio < 0.72) {
      setScene(1);
    } else {
      setScene(2);
    }
  }, [exiting]);

  // Keyboard navigation
  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        handleAdvance();
      }
      if (e.key === "ArrowUp" && scene > 0) {
        e.preventDefault();
        scrollToScene((scene - 1) as 0 | 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, scene, dismiss, handleAdvance, scrollToScene]);

  if (!visible) return null;

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      role="dialog"
      aria-modal="true"
      aria-label="Islamic AI Opening Reflection"
      className={`fixed inset-0 z-[100] h-[100dvh] overflow-y-auto bg-[#071A14] text-[#FAF8F1] transition-opacity duration-500 ${
        exiting ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* 300dvh scroll track driving the sticky storytelling stage */}
      <div className="relative h-[280dvh] w-full">
        <div className="sticky top-0 flex h-[100dvh] w-full flex-col justify-between overflow-hidden px-5 py-6 sm:px-10 sm:py-8">
          {/* Background geometric pattern (z-0, never covers text) */}
          <div
            className="geometric-pattern pointer-events-none absolute inset-0 z-0 opacity-35"
            aria-hidden="true"
          />

          {/* Ambient radial lighting (z-0) */}
          <div
            className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,rgba(184,149,82,0.16)_0%,rgba(20,90,67,0.32)_42%,rgba(7,26,20,0.92)_80%)]"
            aria-hidden="true"
          />

          {/* Top Bar: Brand + Progress + Skip */}
          <div className="relative z-20 flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#B89552]/35 bg-[#0A221A]/80 px-3.5 py-1.5 text-xs font-medium tracking-[0.16em] text-[#D7BA7D] uppercase backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Islamic AI</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Scene progress dots */}
              <div className="hidden items-center gap-2 sm:flex" aria-label="Intro scenes">
                {([0, 1, 2] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => scrollToScene(idx)}
                    aria-label={`Go to scene ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      scene === idx
                        ? "w-7 bg-[#C5A46D]"
                        : "w-2 bg-[#FAF8F1]/30 hover:bg-[#FAF8F1]/60"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={dismiss}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#B89552]/40 bg-[#0A221A]/80 px-4 py-2 text-xs font-medium text-[#FAF8F1] backdrop-blur-sm transition-colors hover:border-[#C5A46D] hover:bg-[#103D32]"
              >
                <span>Skip Intro</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Center Storytelling Stage (z-20, always sharp and readable) */}
          <div className="relative z-20 mx-auto flex w-full max-w-4xl flex-1 items-center justify-center py-4">
            {/* SCENE 1: A Peaceful Beginning */}
            {scene === 0 && (
              <div className="space-y-6 text-center">
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-[#C5A46D]">
                  A Moment of Reflection
                </p>
                <h1 className="text-3xl font-light tracking-tight text-[#FAF8F1] transition-all duration-700 sm:text-5xl md:text-6xl">
                  Have you ever wondered...
                </h1>
                <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#FAF8F1]/70 sm:text-base">
                  Scroll down or continue to reveal the verse.
                </p>
              </div>
            )}

            {/* SCENE 2: Quranic Revelation */}
            {scene === 1 && (
              <div className="w-full space-y-5 text-center sm:space-y-6">
                <p
                  className={`text-base font-light tracking-wide text-[#FAF8F1]/90 transition-all duration-700 sm:text-xl ${
                    lineStep >= 1 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                  }`}
                >
                  How Allah made His words easy for us to remember...
                </p>

                {/* Emphasized Arabic Verse Card */}
                <div
                  className={`mx-auto max-w-3xl rounded-2xl border border-[#C5A46D]/40 bg-[#0B261D]/85 px-5 py-6 shadow-[0_0_50px_rgba(184,149,82,0.14)] backdrop-blur-sm transition-all duration-1000 sm:px-10 sm:py-8 ${
                    lineStep >= 2 ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
                  }`}
                >
                  <p
                    dir="rtl"
                    lang="ar"
                    className="quran-script text-2xl font-normal leading-[2.15] text-[#FAF8F1] sm:text-4xl md:text-[2.65rem]"
                  >
                    وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ
                  </p>
                </div>

                <p
                  className={`mx-auto max-w-2xl text-base leading-relaxed text-[#FAF8F1]/90 transition-all duration-700 sm:text-xl ${
                    lineStep >= 3 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                  }`}
                >
                  &ldquo;And We have certainly made the Qur&apos;an easy for remembrance, so is
                  there anyone who will remember?&rdquo;
                </p>

                <p
                  className={`text-xs font-semibold uppercase tracking-[0.2em] text-[#D7BA7D] transition-all duration-700 sm:text-sm ${
                    lineStep >= 4 ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                  }`}
                >
                  Surah Al-Qamar (54:17)
                </p>
              </div>
            )}

            {/* SCENE 3: Emotional Conclusion */}
            {scene === 2 && (
              <div className="space-y-6 text-center">
                <p
                  className={`text-2xl font-light tracking-tight text-[#FAF8F1] transition-all duration-700 sm:text-4xl ${
                    lineStep >= 1 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                  }`}
                >
                  Guidance is a blessing. Seeking it is a journey.
                </p>

                <p
                  className={`mx-auto max-w-2xl text-base leading-relaxed text-[#FAF8F1]/85 transition-all duration-700 sm:text-xl ${
                    lineStep >= 2 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                  }`}
                >
                  Begin your journey towards knowledge, understanding and guidance.
                </p>

                <div
                  className={`pt-2 transition-all duration-700 ${
                    lineStep >= 3 ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
                  }`}
                >
                  <button
                    type="button"
                    onClick={dismiss}
                    className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#B89552] px-8 text-sm font-semibold text-[#0B241D] shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#C9A866]"
                  >
                    <span>Enter Islamic AI</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Scroll / Progress Bar */}
          <div className="relative z-20 mx-auto flex w-full max-w-md flex-col items-center gap-3">
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#FAF8F1]/15">
              <div
                className="h-full rounded-full bg-[#C5A46D] transition-all duration-200"
                style={{ width: `${Math.max(12, Math.round(scrollProgress * 100))}%` }}
              />
            </div>

            {scene < 2 ? (
              <button
                type="button"
                onClick={handleAdvance}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FAF8F1]/75 transition-colors hover:text-[#D7BA7D]"
              >
                <span>Scroll or tap to continue</span>
                <ChevronDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-widest text-[#D7BA7D]/80">
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                Ready to begin
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
