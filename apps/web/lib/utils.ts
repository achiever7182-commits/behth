import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { SupportedLocale } from "@islamic-ai/shared-types";
import { LOCALE_CONFIG } from "@/lib/i18n/config";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export function formatLocalizedDate(date: Date, locale: SupportedLocale): string {
  const bcp47 = LOCALE_CONFIG[locale].bcp47;
  return new Intl.DateTimeFormat(bcp47, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export function formatLocalizedNumber(value: number, locale: SupportedLocale): string {
  const bcp47 = LOCALE_CONFIG[locale].bcp47;
  return new Intl.NumberFormat(bcp47).format(value);
}
