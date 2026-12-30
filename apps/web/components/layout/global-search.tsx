"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

interface GlobalSearchProps {
  variant?: "header" | "hero";
}

export function GlobalSearch({ variant = "header" }: GlobalSearchProps) {
  const { dict } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/ai-research");
      return;
    }
    router.push(`/ai-research?q=${encodeURIComponent(trimmed)}`);
  };

  if (variant === "hero") {
    return (
      <form onSubmit={handleSubmit} role="search" aria-label={dict.header.searchLabel}>
        <div className="relative flex flex-col gap-2 rounded-2xl border border-border bg-card/95 p-2 shadow-editorial backdrop-blur-sm sm:flex-row sm:items-center dark:shadow-editorial-dark">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.hero.searchPlaceholder}
              aria-label={dict.header.searchLabel}
              className="h-11 w-full rounded-xl bg-transparent ps-10 pe-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-brand px-6 text-sm font-medium text-ivory transition-colors hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep dark:hover:bg-gold/90"
          >
            {dict.hero.searchButton}
          </button>
        </div>
        <p className="mt-2.5 text-xs text-muted-foreground">{dict.hero.searchNote}</p>
      </form>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      aria-label={dict.header.searchLabel}
      className={cn("relative hidden md:block w-full max-w-md")}
    >
      <Search
        className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={dict.header.searchPlaceholder}
        aria-label={dict.header.searchLabel}
        className="h-9 w-full rounded-lg border border-border bg-muted/40 ps-9 pe-3 text-xs text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:bg-card focus:outline-none"
      />
    </form>
  );
}
