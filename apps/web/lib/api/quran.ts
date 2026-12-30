const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8001";
const ALQURAN_FALLBACK_BASE = "https://api.alquran.cloud/v1";

export interface SurahItem {
  id: string;
  surah_number: number;
  arabic_name: string;
  transliteration: string;
  english_name: string;
  english_meaning: string;
  ayah_count: number;
  revelation_type: string;
  source_metadata: Record<string, unknown>;
}

export interface TranslationEdition {
  id: string;
  external_key: string;
  language_code: "ar" | "en" | "ur" | "hi";
  translator_name: string;
  translation_name: string;
  source: string;
  licence: string;
  direction: "ltr" | "rtl";
}

export interface ReciterItem {
  id: string;
  external_key: string;
  name: string;
  arabic_name: string | null;
  style: string | null;
  language: string;
  source: string;
}

export interface VerseTranslationItem {
  translation_id: string;
  external_key: string;
  language_code: string;
  translator_name: string;
  direction: "ltr" | "rtl";
  translated_text: string;
}

export interface VerseAudioItem {
  reciter_key: string;
  reciter_name: string;
  audio_url: string;
  duration_ms: number | null;
  source: string;
}

export interface VerseItem {
  id: string;
  surah_id: string;
  surah_number: number;
  ayah_number: number;
  global_ayah_number: number;
  verse_key: string;
  arabic_text: string;
  juz_number: number;
  page_number: number;
  hizb_number: number;
  sajdah_information: Record<string, unknown> | null;
  translations: VerseTranslationItem[];
  audio: VerseAudioItem | null;
}

export interface PaginatedVerses {
  surah: SurahItem;
  verses: VerseItem[];
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface SearchResultItem {
  verse_id: string;
  verse_key: string;
  surah_number: number;
  surah_name: string;
  surah_arabic_name: string;
  ayah_number: number;
  arabic_text: string;
  matched_text: string | null;
  matched_language: string;
  translator_name: string | null;
}

export interface QuranSearchResponse {
  query: string;
  language: string;
  match_type: string;
  total: number;
  results: SearchResultItem[];
}

export interface BookmarkItem {
  id: string;
  content_type: string;
  content_id: string;
  created_at: string;
}

export interface ProgressItem {
  surah_number: number;
  ayah_number: number;
  updated_at: string;
}

export interface NoteItem {
  id: string;
  verse_id: string;
  verse_key: string;
  note: string;
  created_at: string;
  updated_at: string;
}

const FALLBACK_TRANSLATIONS: TranslationEdition[] = [
  {
    id: "en.sahih",
    external_key: "en.sahih",
    language_code: "en",
    translator_name: "Saheeh International",
    translation_name: "Saheeh International",
    source: "AlQuran Cloud / Tanzil",
    licence: "CC BY 3.0 (Tanzil attribution)",
    direction: "ltr",
  },
  {
    id: "en.pickthall",
    external_key: "en.pickthall",
    language_code: "en",
    translator_name: "Mohammed Marmaduke William Pickthall",
    translation_name: "The Meaning of the Glorious Koran",
    source: "AlQuran Cloud / Tanzil",
    licence: "Public Domain (1930 edition)",
    direction: "ltr",
  },
  {
    id: "ur.jalandhry",
    external_key: "ur.jalandhry",
    language_code: "ur",
    translator_name: "Fateh Muhammad Jalandhry",
    translation_name: "Fateh Muhammad Jalandhry",
    source: "AlQuran Cloud / Tanzil",
    licence: "Attribution required",
    direction: "rtl",
  },
  {
    id: "ur.maududi",
    external_key: "ur.maududi",
    language_code: "ur",
    translator_name: "Abul A'ala Maududi",
    translation_name: "Tafheem-ul-Quran (Translation)",
    source: "AlQuran Cloud / Tanzil",
    licence: "Attribution required",
    direction: "rtl",
  },
  {
    id: "hi.hindi",
    external_key: "hi.hindi",
    language_code: "hi",
    translator_name: "Suhel Farooq Khan and Saifur Rahman Nadwi",
    translation_name: "Hindi Translation (Khan & Nadwi)",
    source: "AlQuran Cloud / Tanzil",
    licence: "Attribution required",
    direction: "ltr",
  },
  {
    id: "hi.farooq",
    external_key: "hi.farooq",
    language_code: "hi",
    translator_name: "Muhammad Farooq Khan and Muhammad Ahmed",
    translation_name: "Hindi Translation (Farooq & Ahmed)",
    source: "AlQuran Cloud / Tanzil",
    licence: "Attribution required",
    direction: "ltr",
  },
];

const FALLBACK_RECITERS: ReciterItem[] = [
  {
    id: "ar.alafasy",
    external_key: "ar.alafasy",
    name: "Mishary Rashid Alafasy",
    arabic_name: "مشاري راشد العفاسي",
    style: "Murattal",
    language: "ar",
    source: "Islamic Network CDN / AlQuran Cloud",
  },
  {
    id: "ar.husary",
    external_key: "ar.husary",
    name: "Mahmoud Khalil Al-Husary",
    arabic_name: "محمود خليل الحصري",
    style: "Murattal",
    language: "ar",
    source: "Islamic Network CDN / AlQuran Cloud",
  },
  {
    id: "ar.abdurrahmaansudais",
    external_key: "ar.abdurrahmaansudais",
    name: "Abdurrahmaan As-Sudais",
    arabic_name: "عبد الرحمن السديس",
    style: "Murattal",
    language: "ar",
    source: "Islamic Network CDN / AlQuran Cloud",
  },
];

function authHeaders(userId?: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (userId) headers["X-User-Id"] = userId;
  return headers;
}

async function fetchJson<T>(path: string, init?: RequestInit, timeoutMs = 2500): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    cache: "no-store",
    signal: init?.signal ?? AbortSignal.timeout(timeoutMs),
    ...init,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

interface AlQuranSurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
}

interface AlQuranAyah {
  number: number;
  numberInSurah: number;
  text: string;
  juz: number;
  page: number;
  hizbQuarter: number;
  audio?: string;
}

interface AlQuranSurahEdition extends AlQuranSurahMeta {
  ayahs: AlQuranAyah[];
}

async function fetchFallbackSurahs(): Promise<SurahItem[]> {
  const res = await fetch(`${ALQURAN_FALLBACK_BASE}/surah`, { cache: "force-cache" });
  if (!res.ok) throw new Error(`Fallback Surah API failed (${res.status})`);
  const payload = (await res.json()) as { data: AlQuranSurahMeta[] };
  return payload.data.map((s) => ({
    id: `surah-${s.number}`,
    surah_number: s.number,
    arabic_name: s.name,
    transliteration: s.englishName,
    english_name: s.englishName,
    english_meaning: s.englishNameTranslation,
    ayah_count: s.numberOfAyahs,
    revelation_type: s.revelationType,
    source_metadata: { source: "AlQuran Cloud / Tanzil v1.1", licence: "CC BY 3.0" },
  }));
}

async function fetchFallbackSurahVerses(
  surahNumber: number,
  translations: string[],
  reciter: string,
): Promise<PaginatedVerses> {
  const editionKeys = ["quran-uthmani", reciter, ...translations].filter(Boolean);
  const res = await fetch(
    `${ALQURAN_FALLBACK_BASE}/surah/${surahNumber}/editions/${editionKeys.join(",")}`,
    { cache: "force-cache" },
  );
  if (!res.ok) throw new Error(`Fallback verses API failed (${res.status})`);
  const payload = (await res.json()) as { data: AlQuranSurahEdition[] };
  const [arabicEd, audioEd, ...trEds] = payload.data;
  if (!arabicEd) throw new Error("Missing Arabic edition data.");

  const reciterMeta = FALLBACK_RECITERS.find((r) => r.external_key === reciter);

  const verses: VerseItem[] = arabicEd.ayahs.map((a, idx) => {
    const trItems: VerseTranslationItem[] = trEds
      .map((ed, tIdx): VerseTranslationItem | null => {
        const key = translations[tIdx] ?? "";
        const meta = FALLBACK_TRANSLATIONS.find((t) => t.external_key === key);
        const text = ed.ayahs[idx]?.text ?? "";
        if (!text) return null;
        return {
          translation_id: key,
          external_key: key,
          language_code: meta?.language_code ?? "en",
          translator_name: meta?.translator_name ?? key,
          direction: meta?.direction ?? "ltr",
          translated_text: text,
        };
      })
      .filter((item): item is VerseTranslationItem => item !== null);

    const audioUrl = audioEd?.ayahs[idx]?.audio;
    return {
      id: `verse-${arabicEd.number}-${a.numberInSurah}`,
      surah_id: `surah-${arabicEd.number}`,
      surah_number: arabicEd.number,
      ayah_number: a.numberInSurah,
      global_ayah_number: a.number,
      verse_key: `${arabicEd.number}:${a.numberInSurah}`,
      arabic_text: a.text,
      juz_number: a.juz,
      page_number: a.page,
      hizb_number: Math.ceil((a.hizbQuarter || 1) / 4),
      sajdah_information: null,
      translations: trItems,
      audio: audioUrl
        ? {
            reciter_key: reciter,
            reciter_name: reciterMeta?.name ?? reciter,
            audio_url: audioUrl,
            duration_ms: null,
            source: "Islamic Network CDN / AlQuran Cloud",
          }
        : null,
    };
  });

  const surah: SurahItem = {
    id: `surah-${arabicEd.number}`,
    surah_number: arabicEd.number,
    arabic_name: arabicEd.name,
    transliteration: arabicEd.englishName,
    english_name: arabicEd.englishName,
    english_meaning: arabicEd.englishNameTranslation,
    ayah_count: arabicEd.numberOfAyahs,
    revelation_type: arabicEd.revelationType,
    source_metadata: { source: "AlQuran Cloud / Tanzil v1.1", licence: "CC BY 3.0" },
  };

  return {
    surah,
    verses,
    page: 1,
    per_page: verses.length,
    total: verses.length,
    total_pages: 1,
  };
}

async function fetchFallbackSearch(q: string, language: string): Promise<QuranSearchResponse> {
  const refMatch = q.trim().match(/^(\d{1,3})\s*[:./\s]\s*(\d{1,3})$/);
  if (refMatch) {
    const s = Number(refMatch[1]);
    const a = Number(refMatch[2]);
    const res = await fetch(
      `${ALQURAN_FALLBACK_BASE}/ayah/${s}:${a}/editions/quran-uthmani,en.sahih`,
    );
    if (!res.ok) {
      return { query: q, language, match_type: "reference", total: 0, results: [] };
    }
    const payload = (await res.json()) as {
      data: Array<{
        numberInSurah: number;
        text: string;
        surah: { number: number; englishName: string; name: string };
      }>;
    };
    const [ar, en] = payload.data;
    if (!ar) return { query: q, language, match_type: "reference", total: 0, results: [] };
    return {
      query: q,
      language,
      match_type: "reference",
      total: 1,
      results: [
        {
          verse_id: `verse-${ar.surah.number}-${ar.numberInSurah}`,
          verse_key: `${ar.surah.number}:${ar.numberInSurah}`,
          surah_number: ar.surah.number,
          surah_name: ar.surah.englishName,
          surah_arabic_name: ar.surah.name,
          ayah_number: ar.numberInSurah,
          arabic_text: ar.text,
          matched_text: en?.text ?? null,
          matched_language: en ? "en" : "ar",
          translator_name: en ? "Saheeh International" : null,
        },
      ],
    };
  }

  const edition =
    language === "ur"
      ? "ur.jalandhry"
      : language === "hi"
        ? "hi.hindi"
        : language === "ar"
          ? "quran-simple-clean"
          : "en.sahih";

  const res = await fetch(
    `${ALQURAN_FALLBACK_BASE}/search/${encodeURIComponent(q)}/all/${edition}`,
  );
  if (!res.ok) {
    return { query: q, language, match_type: "fallback", total: 0, results: [] };
  }
  const payload = (await res.json()) as {
    data?: {
      matches?: Array<{
        numberInSurah: number;
        text: string;
        surah: { number: number; englishName: string; name: string };
      }>;
    };
  };
  const matches = (payload.data?.matches ?? []).slice(0, 25);
  return {
    query: q,
    language,
    match_type: "translation_text",
    total: matches.length,
    results: matches.map((m) => ({
      verse_id: `verse-${m.surah.number}-${m.numberInSurah}`,
      verse_key: `${m.surah.number}:${m.numberInSurah}`,
      surah_number: m.surah.number,
      surah_name: m.surah.englishName,
      surah_arabic_name: m.surah.name,
      ayah_number: m.numberInSurah,
      arabic_text: language === "ar" ? m.text : "",
      matched_text: language === "ar" ? null : m.text,
      matched_language: language === "all" ? "en" : language,
      translator_name: null,
    })),
  };
}

export const quranApi = {
  getSurahs: async (): Promise<SurahItem[]> => {
    try {
      return await fetchJson<SurahItem[]>("/api/v1/quran/surahs");
    } catch {
      return fetchFallbackSurahs();
    }
  },
  getTranslations: async (): Promise<TranslationEdition[]> => {
    try {
      return await fetchJson<TranslationEdition[]>("/api/v1/quran/translations");
    } catch {
      return FALLBACK_TRANSLATIONS;
    }
  },
  getReciters: async (): Promise<ReciterItem[]> => {
    try {
      return await fetchJson<ReciterItem[]>("/api/v1/quran/reciters");
    } catch {
      return FALLBACK_RECITERS;
    }
  },
  getSurahVerses: async (
    surahNumber: number,
    translations: string[],
    reciter: string,
    page = 1,
    perPage = 300,
  ): Promise<PaginatedVerses> => {
    try {
      return await fetchJson<PaginatedVerses>(
        `/api/v1/quran/surahs/${surahNumber}/verses?translations=${encodeURIComponent(
          translations.join(","),
        )}&reciter=${encodeURIComponent(reciter)}&page=${page}&per_page=${perPage}`,
      );
    } catch {
      return fetchFallbackSurahVerses(surahNumber, translations, reciter);
    }
  },
  search: async (q: string, language = "all"): Promise<QuranSearchResponse> => {
    try {
      return await fetchJson<QuranSearchResponse>(
        `/api/v1/quran/search?q=${encodeURIComponent(q)}&language=${encodeURIComponent(language)}&limit=30`,
      );
    } catch {
      return fetchFallbackSearch(q, language);
    }
  },
  getBookmarks: (userId?: string) =>
    fetchJson<BookmarkItem[]>("/api/v1/quran/bookmarks", { headers: authHeaders(userId) }),
  addBookmark: (verseKey: string, userId?: string) =>
    fetchJson<BookmarkItem>("/api/v1/quran/bookmarks", {
      method: "POST",
      headers: authHeaders(userId),
      body: JSON.stringify({ verse_key: verseKey }),
    }),
  deleteBookmark: async (id: string, userId?: string) => {
    const res = await fetch(`${API_BASE_URL}/api/v1/quran/bookmarks/${id}`, {
      method: "DELETE",
      headers: authHeaders(userId),
    });
    if (!res.ok) throw new Error("Failed to remove bookmark");
  },
  getProgress: (userId?: string) =>
    fetchJson<ProgressItem | null>("/api/v1/quran/progress", { headers: authHeaders(userId) }),
  updateProgress: (surahNumber: number, ayahNumber: number, userId?: string) =>
    fetchJson<ProgressItem>("/api/v1/quran/progress", {
      method: "PUT",
      headers: authHeaders(userId),
      body: JSON.stringify({ surah_number: surahNumber, ayah_number: ayahNumber }),
    }),
  getNotes: (verseKey?: string, userId?: string) =>
    fetchJson<NoteItem[]>(
      `/api/v1/quran/notes${verseKey ? `?verse_key=${encodeURIComponent(verseKey)}` : ""}`,
      { headers: authHeaders(userId) },
    ),
  createNote: (verseKey: string, note: string, userId?: string) =>
    fetchJson<NoteItem>("/api/v1/quran/notes", {
      method: "POST",
      headers: authHeaders(userId),
      body: JSON.stringify({ verse_key: verseKey, note }),
    }),
  deleteNote: async (id: string, userId?: string) => {
    const res = await fetch(`${API_BASE_URL}/api/v1/quran/notes/${id}`, {
      method: "DELETE",
      headers: authHeaders(userId),
    });
    if (!res.ok) throw new Error("Failed to delete note");
  },
};
