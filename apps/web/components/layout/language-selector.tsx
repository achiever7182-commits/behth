"use client";

import React from "react";
import { ChevronDown, Globe } from "lucide-react";
import type { SupportedLocale } from "@islamic-ai/shared-types";
import { LOCALE_CONFIG, SUPPORTED_LOCALES } from "@/lib/i18n/config";
import { useApp } from "@/components/providers/app-providers";

export function LanguageSelector() {
  const { locale, setLocale, dict } = useApp();

  return (
    <label className="relative inline-flex h-9 items-center">
      <span className="sr-only">{dict.header.languageLabel}</span>
      <Globe
        className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-emerald-brand dark:text-gold"
        aria-hidden="true"
      />
      <select
        value={locale}
        onChange={(e) => void setLocale(e.target.value as SupportedLocale)}
        aria-label={dict.header.languageLabel}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-card ps-8 pe-7 py-0 text-xs font-medium leading-9 text-foreground transition-colors hover:border-gold/50 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {SUPPORTED_LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_CONFIG[code].nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute end-2 h-3.5 w-3.5 text-muted-foreground"
        aria-hidden="true"
      />
    </label>
  );
}
