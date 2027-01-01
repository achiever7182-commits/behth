import { NextRequest, NextResponse } from "next/server";

const ALQURAN_BASE = "https://api.alquran.cloud/v1";
const TAFSIR_BASE = "https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir";
const GEMINI_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
];

export interface ResearchVerseSource {
  verseKey: string;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  surahArabicName: string;
  arabicText: string;
  englishText: string;
  translatorName: string;
}

export interface ResearchTafseerExcerpt {
  verseKey: string;
  workName: string;
  authorName: string;
  excerpt: string;
}

export interface ResearchResponse {
  query: string;
  searchTerm: string;
  verses: ResearchVerseSource[];
  tafseer: ResearchTafseerExcerpt | null;
  summary: string;
  mode: "gemini_grounded" | "source_retrieval";
  generatedAt: string;
}

const STOPWORDS = new Set([
  "what",
  "does",
  "the",
  "quran",
  "say",
  "about",
  "in",
  "of",
  "to",
  "and",
  "or",
  "for",
  "is",
  "are",
  "tell",
  "me",
  "explain",
  "verse",
  "ayah",
  "meaning",
  "how",
  "why",
  "can",
  "with",
  "from",
  "islam",
  "islamic",
  "on",
  "a",
  "an",
]);

function extractSearchTerm(rawQuery: string): string {
  const refMatch = rawQuery.trim().match(/^(\d{1,3})\s*[:./]\s*(\d{1,3})$/);
  if (refMatch) return `${refMatch[1]}:${refMatch[2]}`;

  const words = rawQuery
    .toLowerCase()
    .replace(/[^\w\s:]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));

  return words[0] ?? rawQuery.trim();
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchVerseWithArabic(verseKey: string): Promise<ResearchVerseSource | null> {
  try {
    const res = await fetch(`${ALQURAN_BASE}/ayah/${verseKey}/editions/quran-uthmani,en.sahih`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as {
      data?: Array<{
        numberInSurah: number;
        text: string;
        surah: { number: number; englishName: string; name: string };
      }>;
    };
    const [ar, en] = payload.data ?? [];
    if (!ar || !en) return null;
    return {
      verseKey: `${ar.surah.number}:${ar.numberInSurah}`,
      surahNumber: ar.surah.number,
      ayahNumber: ar.numberInSurah,
      surahName: ar.surah.englishName,
      surahArabicName: ar.surah.name,
      arabicText: ar.text,
      englishText: en.text,
      translatorName: "Saheeh International",
    };
  } catch {
    return null;
  }
}

async function fetchTafseerExcerpt(
  surahNumber: number,
  ayahNumber: number,
): Promise<ResearchTafseerExcerpt | null> {
  try {
    const res = await fetch(
      `${TAFSIR_BASE}/en-tafisr-ibn-kathir/${surahNumber}/${ayahNumber}.json`,
      { next: { revalidate: 86400 } },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { text?: string };
    const clean = stripHtml(data.text ?? "");
    if (!clean) return null;
    const excerpt = clean.length > 620 ? `${clean.slice(0, 620).trimEnd()}...` : clean;
    return {
      verseKey: `${surahNumber}:${ayahNumber}`,
      workName: "Tafsir Ibn Kathir",
      authorName: "Hafiz Ibn Kathir",
      excerpt,
    };
  } catch {
    return null;
  }
}

async function synthesizeWithGemini(
  query: string,
  verses: ResearchVerseSource[],
  tafseer: ResearchTafseerExcerpt | null,
): Promise<string | null> {
  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey) return null;

  const sourcesBlock = verses
    .map((v) => `- Quran ${v.verseKey} (${v.surahName}): "${v.englishText}" [${v.translatorName}]`)
    .join("\n");
  const tafseerBlock = tafseer
    ? `\nTafsir Ibn Kathir (${tafseer.verseKey}): ${tafseer.excerpt}`
    : "";

  const prompt = [
    "You are Behth, a calm, respectful, academically grounded Islamic research assistant.",
    "STRICT RULES:",
    "1. Answer ONLY using the verified Quranic translations and Tafsir excerpt provided below.",
    "2. Cite exact verse numbers (e.g., Quran 2:255) for every claim.",
    "3. NEVER invent, quote, or paraphrase any verse or hadith not present in the sources below.",
    "4. Keep the response concise (3-5 sentences), clear, and free of sectarian bias.",
    "5. Do not issue personal fatwas; note scholarly consultation where appropriate.",
    "",
    `User question: ${query}`,
    "",
    "Verified sources:",
    sourcesBlock || "(No matching verses retrieved.)",
    tafseerBlock,
  ].join("\n");

  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(9000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 320,
            },
          }),
        },
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return text;
    } catch {
      continue;
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  let body: { query?: string; verseKey?: string } = {};
  try {
    body = (await request.json()) as { query?: string; verseKey?: string };
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON request body." } },
      { status: 400 },
    );
  }

  const rawQuery = (body.verseKey || body.query || "").trim();
  if (!rawQuery) {
    return NextResponse.json(
      { error: { code: "EMPTY_QUERY", message: "Please enter a topic or verse reference." } },
      { status: 400 },
    );
  }

  const searchTerm = body.verseKey?.trim() || extractSearchTerm(rawQuery);
  const verses: ResearchVerseSource[] = [];

  const refMatch = searchTerm.match(/^(\d{1,3}):(\d{1,3})$/);
  if (refMatch) {
    const single = await fetchVerseWithArabic(`${refMatch[1]}:${refMatch[2]}`);
    if (single) verses.push(single);
  } else {
    try {
      const searchRes = await fetch(
        `${ALQURAN_BASE}/search/${encodeURIComponent(searchTerm)}/all/en.sahih`,
        { next: { revalidate: 3600 } },
      );
      if (searchRes.ok) {
        const payload = (await searchRes.json()) as {
          data?: {
            matches?: Array<{
              numberInSurah: number;
              text: string;
              surah: { number: number; englishName: string; name: string };
            }>;
          };
        };
        const matches = (payload.data?.matches ?? []).slice(0, 5);
        const hydrated = await Promise.all(
          matches.map((m) => fetchVerseWithArabic(`${m.surah.number}:${m.numberInSurah}`)),
        );
        for (const item of hydrated) {
          if (item) verses.push(item);
        }
      }
    } catch {
      // handled gracefully below
    }
  }

  let tafseer: ResearchTafseerExcerpt | null = null;
  if (verses[0]) {
    tafseer = await fetchTafseerExcerpt(verses[0].surahNumber, verses[0].ayahNumber);
  }

  const geminiSummary =
    verses.length > 0 ? await synthesizeWithGemini(rawQuery, verses, tafseer) : null;

  const fallbackSummary =
    verses.length > 0
      ? `Retrieved ${verses.length} verified Quranic citation${verses.length === 1 ? "" : "s"} matching "${searchTerm}" (verbatim Tanzil Uthmani text + Saheeh International translation)${
          tafseer ? `, along with an excerpt from ${tafseer.workName} on Quran ${tafseer.verseKey}` : ""
        }. No unverified religious wording was generated.`
      : `No direct Quranic matches were found for "${searchTerm}". Try a concise English keyword (such as "patience", "mercy", "knowledge", "forgiveness") or a verse reference like 2:255.`;

  const response: ResearchResponse = {
    query: rawQuery,
    searchTerm,
    verses,
    tafseer,
    summary: geminiSummary ?? fallbackSummary,
    mode: geminiSummary ? "gemini_grounded" : "source_retrieval",
    generatedAt: new Date().toISOString(),
  };

  return NextResponse.json(response);
}
