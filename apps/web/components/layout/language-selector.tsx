"use client";

import React from "react";
import { Globe } from "lucide-react";
import type { SupportedLocale } from "@islamic-ai/shared-types";
import { LOCALE_CONFIG, SUPPORTED_LOCALES } from "@/lib/i18n/config";
import { useApp } from "@/components/providers/app-providers";

export function LanguageSelector() {
  const { locale, setLocale, dict } = useApp();

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{dict.header.languageLabel}</span>
      <Globe
        className="pointer-events-none h-4 w-4 text-muted-foreground absolute start-2.5"
        aria-hidden="true"
      />
      <select
        value={locale}
        onChange={(e) => void setLocale(e.target.value as SupportedLocale)}
        aria-label={dict.header.languageLabel}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-border bg-card ps-8 pe-6 text-xs font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {SUPPORTED_LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_CONFIG[code].nativeName}
          </option>
        ))}
      </select>
    </label>
  );
}
