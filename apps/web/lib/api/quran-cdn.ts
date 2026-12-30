/**
 * Client helper for fawazahmed0/quran-api (Unlicense) served via jsDelivr CDN.
 * Repository: https://github.com/fawazahmed0/quran-api
 *
 * Provides 400+ translations & transliterations across 90+ languages with
 * automatic `.min.json` -> `.json` fallback and in-memory caching.
 * Never overwrites or replaces the immutable Arabic Uthmani database text.
 */

const CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1";

export interface CdnQuranEdition {
  name: string;
  author: string;
  language: string;
  direction: "ltr" | "rtl";
  source: string;
  comments: string;
  link: string;
  linkmin: string;
}

interface CdnChapterPayload {
  chapter: Array<{
    chapter: number;
    verse: number;
    text: string;
  }>;
}

let cachedEditions: CdnQuranEdition[] | null = null;
const chapterCache = new Map<string, Map<number, string>>();

async function fetchWithFallback<T>(pathWithoutExt: string): Promise<T> {
  const minUrl = `${CDN_BASE}/${pathWithoutExt}.min.json`;
  const fullUrl = `${CDN_BASE}/${pathWithoutExt}.json`;

  try {
    const res = await fetch(minUrl, { cache: "force-cache" });
    if (res.ok) {
      return (await res.json()) as T;
    }
  } catch {
    // Fall back to prettified JSON URL
  }

  const fallbackRes = await fetch(fullUrl, { cache: "force-cache" });
  if (!fallbackRes.ok) {
    throw new Error(`Failed to fetch Quran CDN resource (${fallbackRes.status})`);
  }
  return (await fallbackRes.json()) as T;
}

export async function fetchCdnEditions(): Promise<CdnQuranEdition[]> {
  if (cachedEditions) return cachedEditions;

  const raw = await fetchWithFallback<Record<string, CdnQuranEdition>>("editions");
  const list = Object.values(raw)
    .filter((e) => Boolean(e && e.name && e.language))
    .sort((a, b) => {
      const langCmp = a.language.localeCompare(b.language);
      if (langCmp !== 0) return langCmp;
      return (a.author || a.name).localeCompare(b.author || b.name);
    });

  cachedEditions = list;
  return list;
}

export async function fetchCdnChapterVerses(
  editionName: string,
  surahNumber: number,
): Promise<Map<number, string>> {
  const cacheKey = `${editionName}:${surahNumber}`;
  const cached = chapterCache.get(cacheKey);
  if (cached) return cached;

  const data = await fetchWithFallback<CdnChapterPayload>(
    `editions/${encodeURIComponent(editionName)}/${surahNumber}`,
  );

  const map = new Map<number, string>();
  for (const row of data.chapter ?? []) {
    if (typeof row.verse === "number" && typeof row.text === "string") {
      map.set(row.verse, row.text.trim());
    }
  }

  chapterCache.set(cacheKey, map);
  return map;
}
