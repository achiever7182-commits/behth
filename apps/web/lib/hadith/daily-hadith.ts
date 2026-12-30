import type { HadithItem, SupportedLocale } from "@islamic-ai/shared-types";
import { hadithApi } from "@/lib/api/hadith";

// Verified Sahih al-Bukhari Hadith numbers (Books 1-3: Revelation, Belief, Knowledge)
const DAILY_BUKHARI_POOL = [
  1, 2, 6, 8, 9, 10, 11, 13, 15, 16, 17, 18, 24, 30, 32, 33, 47, 50, 52, 60, 62, 67, 69, 71, 79,
  88, 99, 100,
] as const;

// Verified Sahih al-Bukhari Book 11 (Friday Prayer) Hadith numbers
const JUMUAH_BUKHARI_POOL = [876, 877, 879] as const;

// Verified Sahih al-Bukhari Book 13 (The Two Festivals / Eids) Hadith numbers
const EID_FITR_BUKHARI_POOL = [953] as const;
const EID_ADHA_BUKHARI_POOL = [951, 954] as const;

export type DailyOccasion = "daily" | "jumuah" | "eid_fitr" | "eid_adha";

export interface DailyHadithSelection {
  dateKey: string;
  hijriDateLabel: string | null;
  occasion: DailyOccasion;
  occasionLabel: string;
  collectionId: "bukhari";
  hadithNumber: number;
  requestedLanguage: string;
  languageNote: string | null;
}

export interface HijriDateParts {
  year: number;
  month: number;
  day: number;
  formatted: string;
}

export function getHijriDate(date: Date): HijriDateParts | null {
  try {
    const numericFormatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "numeric",
      year: "numeric",
    });
    const parts = numericFormatter.formatToParts(date);
    const dayStr = parts.find((p) => p.type === "day")?.value;
    const monthStr = parts.find((p) => p.type === "month")?.value;
    const yearStr = parts.find((p) => p.type === "year")?.value;

    const day = dayStr ? Number.parseInt(dayStr, 10) : Number.NaN;
    const month = monthStr ? Number.parseInt(monthStr, 10) : Number.NaN;
    const year = yearStr ? Number.parseInt(yearStr, 10) : Number.NaN;

    if (Number.isNaN(day) || Number.isNaN(month) || Number.isNaN(year)) {
      return null;
    }

    const displayFormatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    return {
      year,
      month,
      day,
      formatted: displayFormatter.format(date),
    };
  } catch {
    return null;
  }
}

function deterministicIndex(dateKey: string, length: number): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % length;
}

export function mapLocaleToHadithLanguage(locale: SupportedLocale): {
  language: string;
  note: string | null;
} {
  switch (locale) {
    case "ar":
      return { language: "Arabic", note: null };
    case "ur":
      return { language: "Urdu", note: null };
    case "hi":
      return {
        language: "English",
        note: "Hindi translation is not available in this edition; showing English translation alongside Arabic.",
      };
    case "en":
    default:
      return { language: "English", note: null };
  }
}

export function selectDailyHadithForDate(
  date: Date = new Date(),
  locale: SupportedLocale = "en",
): DailyHadithSelection {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const dateKey = `${yyyy}-${mm}-${dd}`;

  const hijri = getHijriDate(date);
  const { language, note } = mapLocaleToHadithLanguage(locale);

  // 1. Check verified Hijri Eid occasions first (never assume Gregorian mapping)
  if (hijri && hijri.month === 10 && hijri.day === 1) {
    const idx = deterministicIndex(dateKey, EID_FITR_BUKHARI_POOL.length);
    return {
      dateKey,
      hijriDateLabel: hijri.formatted,
      occasion: "eid_fitr",
      occasionLabel: "Eid al-Fitr · Special Occasion",
      collectionId: "bukhari",
      hadithNumber: EID_FITR_BUKHARI_POOL[idx] ?? 953,
      requestedLanguage: language,
      languageNote: note,
    };
  }

  if (hijri && hijri.month === 12 && hijri.day === 10) {
    const idx = deterministicIndex(dateKey, EID_ADHA_BUKHARI_POOL.length);
    return {
      dateKey,
      hijriDateLabel: hijri.formatted,
      occasion: "eid_adha",
      occasionLabel: "Eid al-Adha · Special Occasion",
      collectionId: "bukhari",
      hadithNumber: EID_ADHA_BUKHARI_POOL[idx] ?? 951,
      requestedLanguage: language,
      languageNote: note,
    };
  }

  // 2. Every Friday (Jumu'ah)
  if (date.getDay() === 5) {
    const idx = deterministicIndex(dateKey, JUMUAH_BUKHARI_POOL.length);
    return {
      dateKey,
      hijriDateLabel: hijri?.formatted ?? null,
      occasion: "jumuah",
      occasionLabel: "Jumu'ah (Friday) · Virtues & Practice",
      collectionId: "bukhari",
      hadithNumber: JUMUAH_BUKHARI_POOL[idx] ?? 876,
      requestedLanguage: language,
      languageNote: note,
    };
  }

  // 3. Standard deterministic Daily Hadith
  const idx = deterministicIndex(dateKey, DAILY_BUKHARI_POOL.length);
  return {
    dateKey,
    hijriDateLabel: hijri?.formatted ?? null,
    occasion: "daily",
    occasionLabel: "Daily Hadith",
    collectionId: "bukhari",
    hadithNumber: DAILY_BUKHARI_POOL[idx] ?? 1,
    requestedLanguage: language,
    languageNote: note,
  };
}

export async function fetchDailyHadith(
  date: Date = new Date(),
  locale: SupportedLocale = "en",
): Promise<{ selection: DailyHadithSelection; hadith: HadithItem | null }> {
  const selection = selectDailyHadithForDate(date, locale);
  const hadith = await hadithApi.getHadithByNumber(
    selection.collectionId,
    selection.hadithNumber,
    selection.requestedLanguage,
  );
  return { selection, hadith };
}
