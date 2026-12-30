"use client";

import React from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme, dict } = useApp();

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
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
            duration: 520,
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
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label={dict.header.themeLabel}
      title={resolvedTheme === "dark" ? dict.header.lightMode : dict.header.darkMode}
      className="h-9 w-9 rounded-lg"
    >
      {resolvedTheme === "dark" ? (
        <Sun className="h-4 w-4 text-gold transition-transform duration-300" aria-hidden="true" />
      ) : (
        <Moon
          className="h-4 w-4 text-emerald-brand transition-transform duration-300"
          aria-hidden="true"
        />
      )}
    </Button>
  );
}
