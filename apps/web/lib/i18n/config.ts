import type { LocaleConfig, SupportedLocale } from "@islamic-ai/shared-types";

export const DEFAULT_LOCALE: SupportedLocale = "en";

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = ["en", "ar", "ur", "hi"] as const;

export const LOCALE_CONFIG: Record<SupportedLocale, LocaleConfig> = {
  en: {
    code: "en",
    name: "English",
    nativeName: "English",
    direction: "ltr",
    fontClass: "font-locale-en",
    bcp47: "en-US",
  },
  ar: {
    code: "ar",
    name: "Arabic",
    nativeName: "العربية",
    direction: "rtl",
    fontClass: "font-locale-ar",
    bcp47: "ar",
  },
  ur: {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    direction: "rtl",
    fontClass: "font-locale-ur",
    bcp47: "ur-PK",
  },
  hi: {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    direction: "ltr",
    fontClass: "font-locale-hi",
    bcp47: "hi-IN",
  },
};

export function isSupportedLocale(value: string | null | undefined): value is SupportedLocale {
  return SUPPORTED_LOCALES.includes(value as SupportedLocale);
}
