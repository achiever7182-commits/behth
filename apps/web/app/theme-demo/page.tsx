"use client";

import React, { useEffect, useState } from "react";

const SILK_WAVE_PATHS = [
  "M -120 180 C 160 60, 420 320, 720 190 C 980 80, 1200 240, 1560 120 L 1560 1000 L -120 1000 Z",
  "M -120 310 C 200 470, 460 190, 780 350 C 1040 480, 1260 290, 1560 390 L 1560 1000 L -120 1000 Z",
  "M -120 480 C 180 350, 500 610, 820 460 C 1110 320, 1280 560, 1560 460 L 1560 1000 L -120 1000 Z",
  "M -120 640 C 240 770, 540 500, 860 660 C 1150 800, 1320 600, 1560 700 L 1560 1000 L -120 1000 Z",
  "M -120 790 C 220 690, 560 890, 900 770 C 1180 680, 1340 830, 1560 790 L 1560 1000 L -120 1000 Z",
];

const SILK_STREAK_PATHS = [
  "M -120 180 C 160 60, 420 320, 720 190 C 980 80, 1200 240, 1560 120",
  "M -120 310 C 200 470, 460 190, 780 350 C 1040 480, 1260 290, 1560 390",
  "M -120 480 C 180 350, 500 610, 820 460 C 1110 320, 1280 560, 1560 460",
  "M -120 640 C 240 770, 540 500, 860 660 C 1150 800, 1320 600, 1560 700",
  "M -120 790 C 220 690, 560 890, 900 770 C 1180 680, 1340 830, 1560 790",
];

const SUN_RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export default function ThemeDemoPage() {
  const [isDark, setIsDark] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pressed, setPressed] = useState(false);

  // Detect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Seamless demo auto-play loop: hold ~1s -> transition 700ms -> hold ~1s -> repeat
  useEffect(() => {
    if (!autoPlay) return;
    const delay = reducedMotion ? 1200 : 1700;
    const timer = window.setInterval(() => {
      setIsDark((prev) => !prev);
    }, delay);
    return () => window.clearInterval(timer);
  }, [autoPlay, reducedMotion]);

  const handleToggle = () => {
    if (autoPlay) setAutoPlay(false);
    setIsDark((prev) => !prev);
  };

  const transitionDuration = reducedMotion ? "150ms" : "700ms";
  const springEasing = reducedMotion
    ? "linear"
    : "cubic-bezier(0.34, 1.32, 0.64, 1)"; // slight overshoot, calm settle, no bounce

  return (
    <div
      className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden select-none"
      style={{ backgroundColor: isDark ? "#07080a" : "#f4f1ea" }}
    >
      {/* Fixed silk wave geometry — LIGHT lighting layer */}
      <svg
        viewBox="0 0 1440 960"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{
          opacity: isDark ? 0 : 1,
          transition: `opacity ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        <defs>
          <linearGradient id="silkLightBase" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fdfcfa" />
            <stop offset="48%" stopColor="#efeae2" />
            <stop offset="100%" stopColor="#e2dbd0" />
          </linearGradient>
          <linearGradient id="silkLightWave1" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#faf8f3" />
            <stop offset="50%" stopColor="#e7e1d7" />
            <stop offset="100%" stopColor="#f5f1ea" />
          </linearGradient>
          <linearGradient id="silkLightWave2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8f5ef" />
            <stop offset="55%" stopColor="#ded7cc" />
            <stop offset="100%" stopColor="#f2eee6" />
          </linearGradient>
          <linearGradient id="silkLightWave3" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#fcfaf6" />
            <stop offset="50%" stopColor="#e4ddd2" />
            <stop offset="100%" stopColor="#d7cfc2" />
          </linearGradient>
          <linearGradient id="silkLightStreak" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0)" />
            <stop offset="35%" stopColor="rgba(255,255,255,0.92)" />
            <stop offset="65%" stopColor="rgba(255,255,255,0.75)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
        <rect width="1440" height="960" fill="url(#silkLightBase)" />
        {SILK_WAVE_PATHS.map((d, idx) => (
          <path
            key={`l-w-${idx}`}
            d={d}
            fill={
              idx % 3 === 0
                ? "url(#silkLightWave1)"
                : idx % 3 === 1
                  ? "url(#silkLightWave2)"
                  : "url(#silkLightWave3)"
            }
            opacity={0.78 - idx * 0.04}
          />
        ))}
        {SILK_STREAK_PATHS.map((d, idx) => (
          <path
            key={`l-s-${idx}`}
            d={d}
            fill="none"
            stroke="url(#silkLightStreak)"
            strokeWidth={idx % 2 === 0 ? 1.8 : 1.2}
          />
        ))}
      </svg>

      {/* Identical fixed silk wave geometry — DARK lighting layer */}
      <svg
        viewBox="0 0 1440 960"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{
          opacity: isDark ? 1 : 0,
          transition: `opacity ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        <defs>
          <linearGradient id="silkDarkBase" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0b0c10" />
            <stop offset="50%" stopColor="#060709" />
            <stop offset="100%" stopColor="#12141a" />
          </linearGradient>
          <linearGradient id="silkDarkWave1" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stopColor="#151820" />
            <stop offset="50%" stopColor="#090a0d" />
            <stop offset="100%" stopColor="#1b1f29" />
          </linearGradient>
          <linearGradient id="silkDarkWave2" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#12141b" />
            <stop offset="55%" stopColor="#050608" />
            <stop offset="100%" stopColor="#1a1d26" />
          </linearGradient>
          <linearGradient id="silkDarkWave3" x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#191c24" />
            <stop offset="50%" stopColor="#08090c" />
            <stop offset="100%" stopColor="#101218" />
          </linearGradient>
          <linearGradient id="silkDarkStreak" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(220,230,250,0)" />
            <stop offset="32%" stopColor="rgba(226,234,248,0.48)" />
            <stop offset="68%" stopColor="rgba(195,208,232,0.3)" />
            <stop offset="100%" stopColor="rgba(220,230,250,0)" />
          </linearGradient>
          <filter id="silverGlow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect width="1440" height="960" fill="url(#silkDarkBase)" />
        {SILK_WAVE_PATHS.map((d, idx) => (
          <path
            key={`d-w-${idx}`}
            d={d}
            fill={
              idx % 3 === 0
                ? "url(#silkDarkWave1)"
                : idx % 3 === 1
                  ? "url(#silkDarkWave2)"
                  : "url(#silkDarkWave3)"
            }
            opacity={0.88 - idx * 0.04}
          />
        ))}
        {SILK_STREAK_PATHS.map((d, idx) => (
          <path
            key={`d-s-${idx}`}
            d={d}
            fill="none"
            stroke="url(#silkDarkStreak)"
            strokeWidth={idx % 2 === 0 ? 1.5 : 1.05}
            filter="url(#silverGlow)"
          />
        ))}
      </svg>

      {/* Idle ambient glow pulse keyframes */}
      <style jsx>{`
        @keyframes iconPulse {
          0%,
          100% {
            filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.7))
              drop-shadow(0 0 18px rgba(255, 255, 255, 0.35));
          }
          50% {
            filter: drop-shadow(0 0 13px rgba(255, 255, 255, 0.95))
              drop-shadow(0 0 28px rgba(220, 234, 255, 0.55));
          }
        }
        .idle-icon-glow {
          animation: ${reducedMotion ? "none" : "iconPulse 3.6s ease-in-out infinite"};
        }
      `}</style>

      {/* Centered oversized glassmorphism switch */}
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? "Dark mode" : "Light mode"}
        onClick={handleToggle}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerLeave={() => setPressed(false)}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            setPressed(true);
          }
        }}
        onKeyUp={() => setPressed(false)}
        className="group relative flex items-center cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60"
        style={{
          width: "min(84vw, 312px)",
          height: "108px",
          backdropFilter: "blur(26px)",
          WebkitBackdropFilter: "blur(26px)",
          background: isDark
            ? "linear-gradient(145deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 100%)"
            : "linear-gradient(145deg, rgba(255,255,255,0.52) 0%, rgba(220,214,204,0.34) 100%)",
          border: isDark
            ? "1.5px solid rgba(255,255,255,0.34)"
            : "1.5px solid rgba(255,255,255,0.82)",
          boxShadow: isDark
            ? "0 24px 60px rgba(0,0,0,0.72), 0 0 28px rgba(210,224,255,0.14), inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -6px 18px rgba(0,0,0,0.38)"
            : "0 22px 54px rgba(100,90,72,0.22), 0 0 24px rgba(255,255,255,0.55), inset 0 1.5px 2px rgba(255,255,255,0.95), inset 0 -6px 16px rgba(145,135,118,0.18)",
          transition: `background ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1), border-color ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      >
        {/* Inner track top highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-1.5 h-px rounded-full"
          style={{
            background: isDark
              ? "linear-gradient(90deg, transparent, rgba(255,255,255,0.42), transparent)"
              : "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)",
          }}
        />

        {/* "Light" label on right side */}
        <span
          className="pointer-events-none absolute end-10 font-sans text-[28px] font-medium tracking-tight text-white"
          style={{
            textShadow: "0 2px 14px rgba(90,80,65,0.35)",
            opacity: isDark ? 0 : 1,
            transform: isDark ? "translateX(14px)" : "translateX(0px)",
            transition: `opacity ${reducedMotion ? "120ms" : "420ms"} ease, transform ${transitionDuration} ${springEasing}`,
          }}
        >
          Light
        </span>

        {/* "Dark" label on left side */}
        <span
          className="pointer-events-none absolute start-10 font-sans text-[28px] font-medium tracking-tight text-white"
          style={{
            textShadow: "0 2px 16px rgba(255,255,255,0.32)",
            opacity: isDark ? 1 : 0,
            transform: isDark ? "translateX(0px)" : "translateX(-14px)",
            transition: `opacity ${reducedMotion ? "120ms" : "420ms"} ease, transform ${transitionDuration} ${springEasing}`,
          }}
        >
          Dark
        </span>

        {/* Oversized glossy glass thumb — taller than the track */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute flex items-center justify-center rounded-full"
          style={{
            width: "136px",
            height: "136px",
            left: "-6px",
            top: "50%",
            transform: `translate3d(${isDark ? "calc(min(84vw, 312px) - 124px)" : "0px"}, -50%, 0) scale(${pressed ? 0.94 : 1})`,
            transition: `transform ${transitionDuration} ${springEasing}, background ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1), box-shadow ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1), border-color ${transitionDuration} cubic-bezier(0.22, 1, 0.36, 1)`,
            backdropFilter: "blur(32px)",
            WebkitBackdropFilter: "blur(32px)",
            background: isDark
              ? "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.28) 0%, rgba(28,32,42,0.52) 56%, rgba(8,10,14,0.78) 100%)"
              : "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.92) 0%, rgba(235,230,222,0.62) 58%, rgba(190,182,168,0.45) 100%)",
            border: isDark
              ? "1.5px solid rgba(255,255,255,0.44)"
              : "1.5px solid rgba(255,255,255,0.95)",
            boxShadow: isDark
              ? "0 20px 44px rgba(0,0,0,0.82), 0 0 36px rgba(215,228,255,0.18), inset 0 2px 4px rgba(255,255,255,0.42), inset 0 -10px 22px rgba(0,0,0,0.55)"
              : "0 18px 40px rgba(95,84,66,0.26), 0 0 32px rgba(255,255,255,0.7), inset 0 2px 5px rgba(255,255,255,1), inset 0 -10px 22px rgba(145,134,116,0.22)",
          }}
        >
          {/* Specular gloss reflection */}
          <span
            className="pointer-events-none absolute top-3 left-6 h-8 w-16 rounded-full opacity-70"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0) 100%)",
              transform: "rotate(-20deg)",
              filter: "blur(3px)",
            }}
          />

          {/* Sun -> Eclipse -> Crescent Moon SVG Morph */}
          <svg
            viewBox="0 0 64 64"
            className="idle-icon-glow h-16 w-16 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <mask id="eclipseMask">
                <rect x="0" y="0" width="64" height="64" fill="white" />
                {/* Dark eclipsing disc sliding across the sun to carve a crisp crescent moon */}
                <circle
                  cy="26"
                  r="14.5"
                  fill="black"
                  style={{
                    cx: isDark ? 39 : 66,
                    transition: `cx ${transitionDuration} ${springEasing}`,
                  }}
                />
              </mask>
            </defs>

            {/* Sun rays retract smoothly during eclipse */}
            <g
              stroke="white"
              strokeWidth="3.2"
              strokeLinecap="round"
              style={{
                transformOrigin: "32px 32px",
                transform: isDark ? "scale(0.25) rotate(35deg)" : "scale(1) rotate(0deg)",
                opacity: isDark ? 0 : 1,
                transition: `transform ${transitionDuration} ${springEasing}, opacity ${reducedMotion ? "100ms" : "360ms"} ease`,
              }}
            >
              {SUN_RAY_ANGLES.map((angle) => (
                <line
                  key={angle}
                  x1="32"
                  y1="7.5"
                  x2="32"
                  y2="12.5"
                  transform={`rotate(${angle} 32 32)`}
                />
              ))}
            </g>

            {/* Core sun / moon disc masked by sliding eclipse circle */}
            <circle
              cx="32"
              cy="32"
              fill="white"
              mask="url(#eclipseMask)"
              style={{
                r: isDark ? 16.5 : 13.5,
                transition: `r ${transitionDuration} ${springEasing}`,
              }}
            />
          </svg>
        </span>
      </button>
    </div>
  );
}
