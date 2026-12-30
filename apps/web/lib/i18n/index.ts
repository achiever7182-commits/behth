import type { SupportedLocale } from "@islamic-ai/shared-types";
import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import { hi } from "@/lib/i18n/dictionaries/hi";
import { ur } from "@/lib/i18n/dictionaries/ur";
import type { Dictionary } from "@/lib/i18n/types";

const DICTIONARIES: Record<SupportedLocale, Dictionary> = {
  en,
  ar,
  ur,
  hi,
};

export function getDictionary(locale: SupportedLocale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}

export type { Dictionary } from "@/lib/i18n/types";
