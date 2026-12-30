const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8001";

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

function authHeaders(userId?: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (userId) headers["X-User-Id"] = userId;
  return headers;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store", ...init });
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

export const quranApi = {
  getSurahs: () => fetchJson<SurahItem[]>("/api/v1/quran/surahs"),
  getTranslations: () => fetchJson<TranslationEdition[]>("/api/v1/quran/translations"),
  getReciters: () => fetchJson<ReciterItem[]>("/api/v1/quran/reciters"),
  getSurahVerses: (
    surahNumber: number,
    translations: string[],
    reciter: string,
    page = 1,
    perPage = 300,
  ) =>
    fetchJson<PaginatedVerses>(
      `/api/v1/quran/surahs/${surahNumber}/verses?translations=${encodeURIComponent(
        translations.join(","),
      )}&reciter=${encodeURIComponent(reciter)}&page=${page}&per_page=${perPage}`,
    ),
  search: (q: string, language = "all") =>
    fetchJson<QuranSearchResponse>(
      `/api/v1/quran/search?q=${encodeURIComponent(q)}&language=${encodeURIComponent(language)}&limit=30`,
    ),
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
