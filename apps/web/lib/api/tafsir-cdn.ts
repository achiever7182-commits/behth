/**
 * Client helper for spa5k/tafsir_api (MIT License) served via jsDelivr CDN.
 * Repository: https://github.com/spa5k/tafsir_api
 *
 * Provides 150+ classical and contemporary Tafseer works across multiple
 * languages. Never modifies or replaces the immutable Arabic Quran text.
 */

const TAFSIR_CDN_BASE = "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir";

export interface TafsirEdition {
  id: number;
  name: string;
  author_name: string;
  language_name: string;
  slug: string;
  source: string;
}

export interface TafsirAyahEntry {
  surah: number;
  ayah: number;
  text: string;
}

const RTL_LANGUAGES = new Set(["arabic", "urdu", "persian", "kurdish", "hebrew", "pashto"]);

export function isRtlLanguage(languageName: string): boolean {
  return RTL_LANGUAGES.has(languageName.trim().toLowerCase());
}

let cachedEditions: TafsirEdition[] | null = null;
const ayahCache = new Map<string, TafsirAyahEntry>();

export async function fetchTafsirEditions(): Promise<TafsirEdition[]> {
  if (cachedEditions) return cachedEditions;

  const res = await fetch(`${TAFSIR_CDN_BASE}/editions.json`, { cache: "force-cache" });
  if (!res.ok) {
    throw new Error(`Failed to load Tafseer catalog (${res.status})`);
  }

  const raw = (await res.json()) as TafsirEdition[];
  const list = raw
    .filter((item) => Boolean(item && item.slug && item.name))
    .sort((a, b) => {
      const langCmp = a.language_name.localeCompare(b.language_name);
      if (langCmp !== 0) return langCmp;
      return a.name.localeCompare(b.name);
    });

  cachedEditions = list;
  return list;
}

export async function fetchTafsirForAyah(
  slug: string,
  surahNumber: number,
  ayahNumber: number,
): Promise<TafsirAyahEntry> {
  const key = `${slug}:${surahNumber}:${ayahNumber}`;
  const cached = ayahCache.get(key);
  if (cached) return cached;

  const res = await fetch(
    `${TAFSIR_CDN_BASE}/${encodeURIComponent(slug)}/${surahNumber}/${ayahNumber}.json`,
    { cache: "force-cache" },
  );
  if (!res.ok) {
    throw new Error(`Tafseer entry not available for ${surahNumber}:${ayahNumber} (${res.status})`);
  }

  const data = (await res.json()) as TafsirAyahEntry;
  ayahCache.set(key, data);
  return data;
}
