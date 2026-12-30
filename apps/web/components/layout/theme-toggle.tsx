"use client";

import React from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { resolvedTheme, setTheme, dict } = useApp();
  const isDark = resolvedTheme === "dark";

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = isDark ? "light" : "dark";
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof document.startViewTransition !== "function" || prefersReducedMotion) {
      void setTheme(next);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;
    const maxRadius = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY),
    );

    const root = document.documentElement;
    root.classList.add("theme-transitioning");

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        root.classList.toggle("dark", next === "dark");
        void setTheme(next);
      });
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${originX}px ${originY}px)`,
              `circle(${maxRadius}px at ${originX}px ${originY}px)`,
            ],
          },
          {
            duration: 950,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => {});

    transition.finished.finally(() => {
      root.classList.remove("theme-transitioning");
    });
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={dict.header.themeLabel}
      title={isDark ? dict.header.lightMode : dict.header.darkMode}
      onClick={toggle}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border p-0.5 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isDark
          ? "border-gold/50 bg-emerald-deep"
          : "border-emerald-brand/25 bg-emerald-brand/10",
      )}
    >
      {/* Subtle track icons */}
      <Sun
        className={cn(
          "pointer-events-none absolute start-1.5 h-3.5 w-3.5 transition-opacity duration-300",
          isDark ? "opacity-40 text-gold/70" : "opacity-0",
        )}
        aria-hidden="true"
      />
      <Moon
        className={cn(
          "pointer-events-none absolute end-1.5 h-3.5 w-3.5 transition-opacity duration-300",
          isDark ? "opacity-0" : "opacity-40 text-emerald-brand/70",
        )}
        aria-hidden="true"
      />

      {/* Sliding thumb */}
      <span
        className={cn(
          "pointer-events-none flex h-6 w-6 items-center justify-center rounded-full shadow-sm transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          isDark
            ? "translate-x-6 rtl:-translate-x-6 bg-gold text-emerald-deep"
            : "translate-x-0 bg-emerald-brand text-ivory",
        )}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Sun className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
