/**
 * Cross-collection Sanad & Narration Corroboration Engine.
 *
 * Searches the real fawazahmed0/hadith-api corpus (al-Kutub al-Sittah) via jsDelivr CDN
 * to check whether a given Arabic Sanad / Hadith already exists in other collections
 * and reports any matching source scholarly grades.
 *
 * SCHOLARLY INTEGRITY:
 * - Never fabricates or invents gradings.
 * - Reports exact source `grades[]` metadata from the matched collection.
 * - Clearly labels results as automated cross-collection corroboration.
 */

import type { HadithScholarlyGrade } from "@islamic-ai/shared-types";
import { normalizeArabicText } from "@/lib/hadith/providers/fawazahmed";
import { extractSanad } from "@/lib/hadith/sanad";

const CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1";
const corpusCache = new Map<string, RawHadithRow[]>();

export interface CanonicalCollectionConfig {
  id: string;
  editionKey: string;
  name: string;
  isSahihCollection: boolean;
}

export const CANONICAL_COLLECTIONS: CanonicalCollectionConfig[] = [
  { id: "bukhari", editionKey: "ara-bukhari", name: "Sahih al-Bukhari", isSahihCollection: true },
  { id: "muslim", editionKey: "ara-muslim", name: "Sahih Muslim", isSahihCollection: true },
  { id: "abudawud", editionKey: "ara-abudawud", name: "Sunan Abi Dawud", isSahihCollection: false },
  { id: "tirmidhi", editionKey: "ara-tirmidhi", name: "Jami' at-Tirmidhi", isSahihCollection: false },
  { id: "nasai", editionKey: "ara-nasai", name: "Sunan an-Nasa'i", isSahihCollection: false },
  { id: "ibnmajah", editionKey: "ara-ibnmajah", name: "Sunan Ibn Majah", isSahihCollection: false },
];

interface RawHadithRow {
  hadithnumber?: number;
  text?: string;
  grades?: Array<{ name?: string; grade?: string }>;
  reference?: { book?: number; hadith?: number };
}

interface RawCollectionPayload {
  hadiths?: RawHadithRow[];
}

export interface SanadMatchItem {
  collectionId: string;
  collectionName: string;
  hadithNumber: number;
  bookNumber: number | null;
  bookHadithNumber: number | null;
  isSahihCollection: boolean;
  sanadScore: number; // 0..100
  matnScore: number; // 0..100
  combinedScore: number; // 0..100
  sharedTokens: string[];
  arabicText: string;
  scholarlyGrades: HadithScholarlyGrade[];
}

export interface SanadCheckReport {
  checkedCollections: number;
  totalHadithsScanned: number;
  matches: SanadMatchItem[];
  summaryStatus: "corroborated_sahih" | "corroborated_graded" | "corroborated_other" | "no_match";
  summaryLabel: string;
  primaryGradeBadge: string | null;
  checkedAt: string;
}

const ARABIC_STOPWORDS = new Set([
  "من",
  "في",
  "الي",
  "على",
  "عن",
  "ان",
  "لا",
  "ما",
  "هو",
  "هي",
  "ثم",
  "او",
  "هذا",
  "هذه",
  "الذي",
  "التي",
  "قال",
  "قالت",
  "فقال",
  "كان",
  "كانت",
  "الله",
  "عليه",
  "وسلم",
  "صلي",
  "رسول",
  "النبي",
  "بن",
  "ابن",
  "ابو",
  "ابي",
  "حدثنا",
  "حدثني",
  "اخبرنا",
  "اخبرني",
  "سمعت",
  "انه",
  "انها",
  "لهم",
  "له",
  "لها",
  "بها",
  "به",
  "مع",
  "حتى",
  "قد",
  "لم",
  "كل",
  "غير",
]);

function tokenizeDistinctive(text: string): Set<string> {
  const norm = normalizeArabicText(text).replace(/[^\u0600-\u06FF\s]/g, " ");
  const out = new Set<string>();
  for (const rawToken of norm.split(/\s+/)) {
    const token = rawToken.trim();
    if (token.length >= 3 && !ARABIC_STOPWORDS.has(token)) {
      out.add(token);
    }
  }
  return out;
}

function jaccardOverlap(source: Set<string>, target: Set<string>): {
  score: number;
  shared: string[];
} {
  if (source.size === 0 || target.size === 0) {
    return { score: 0, shared: [] };
  }
  const shared: string[] = [];
  for (const tok of source) {
    if (target.has(tok)) shared.push(tok);
  }
  const ratio = shared.length / source.size;
  return { score: Math.min(100, Math.round(ratio * 100)), shared };
}

async function fetchCollectionCorpus(editionKey: string): Promise<RawHadithRow[]> {
  const cached = corpusCache.get(editionKey);
  if (cached) return cached;

  const minUrl = `${CDN_BASE}/editions/${editionKey}.min.json`;
  const fullUrl = `${CDN_BASE}/editions/${editionKey}.json`;

  let payload: RawCollectionPayload | null = null;
  try {
    const res = await fetch(minUrl, { cache: "force-cache" });
    if (res.ok) payload = (await res.json()) as RawCollectionPayload;
  } catch {
    // Fall back to full JSON
  }

  if (!payload) {
    const fallback = await fetch(fullUrl, { cache: "force-cache" });
    if (!fallback.ok) {
      throw new Error(`Failed to fetch ${editionKey} (${fallback.status})`);
    }
    payload = (await fallback.json()) as RawCollectionPayload;
  }

  const rows = (payload.hadiths ?? []).filter((r) => Boolean(r && r.text));
  corpusCache.set(editionKey, rows);
  return rows;
}

export interface RunSanadCheckOptions {
  arabicText: string;
  excludeCollectionId?: string;
  excludeHadithNumber?: number;
  maxMatches?: number;
  onProgress?: (collectionName: string, completed: number, total: number) => void;
}

export async function runSanadCheck({
  arabicText,
  excludeCollectionId,
  excludeHadithNumber,
  maxMatches = 8,
  onProgress,
}: RunSanadCheckOptions): Promise<SanadCheckReport> {
  const parsed = extractSanad(arabicText);
  const sanadSourceText = parsed.hasChain
    ? parsed.segments.map((s) => s.narrator).join(" ")
    : arabicText.slice(0, 260);
  const matnSourceText = parsed.matn ?? arabicText;

  const sanadTokens = tokenizeDistinctive(sanadSourceText);
  const matnTokens = tokenizeDistinctive(matnSourceText);

  const allMatches: SanadMatchItem[] = [];
  let totalHadithsScanned = 0;

  for (let i = 0; i < CANONICAL_COLLECTIONS.length; i++) {
    const col = CANONICAL_COLLECTIONS[i]!;
    onProgress?.(col.name, i + 1, CANONICAL_COLLECTIONS.length);

    let rows: RawHadithRow[] = [];
    try {
      rows = await fetchCollectionCorpus(col.editionKey);
    } catch {
      continue;
    }

    totalHadithsScanned += rows.length;

    let bestForCollection: SanadMatchItem[] = [];

    for (const row of rows) {
      const hNum = typeof row.hadithnumber === "number" ? row.hadithnumber : 0;
      if (excludeCollectionId === col.id && excludeHadithNumber === hNum) {
        continue;
      }

      const text = row.text ?? "";
      if (!text) continue;

      const candidateTokens = tokenizeDistinctive(text);
      const sanadOv = jaccardOverlap(sanadTokens, candidateTokens);
      const matnOv = jaccardOverlap(matnTokens, candidateTokens);

      const combined = Math.round(sanadOv.score * 0.55 + matnOv.score * 0.45);
      if (combined < 38 || (sanadOv.score < 30 && matnOv.score < 45)) {
        continue;
      }

      const scholarlyGrades: HadithScholarlyGrade[] = (row.grades ?? [])
        .filter((g) => Boolean(g && g.grade))
        .map((g) => ({
          scholarName: (g.name ?? "Source edition").trim(),
          grade: String(g.grade).trim(),
          provenance: "scholarly_source_metadata",
        }));

      bestForCollection.push({
        collectionId: col.id,
        collectionName: col.name,
        hadithNumber: hNum,
        bookNumber: row.reference?.book ?? null,
        bookHadithNumber: row.reference?.hadith ?? null,
        isSahihCollection: col.isSahihCollection,
        sanadScore: sanadOv.score,
        matnScore: matnOv.score,
        combinedScore: combined,
        sharedTokens: Array.from(new Set([...sanadOv.shared, ...matnOv.shared])).slice(0, 8),
        arabicText: text,
        scholarlyGrades,
      });
    }

    bestForCollection.sort((a, b) => b.combinedScore - a.combinedScore);
    bestForCollection = bestForCollection.slice(0, 2);
    allMatches.push(...bestForCollection);
  }

  allMatches.sort((a, b) => {
    if (b.combinedScore !== a.combinedScore) return b.combinedScore - a.combinedScore;
    if (a.isSahihCollection !== b.isSahihCollection) return a.isSahihCollection ? -1 : 1;
    return 0;
  });

  const topMatches = allMatches.slice(0, maxMatches);

  let summaryStatus: SanadCheckReport["summaryStatus"] = "no_match";
  let summaryLabel = "No strong cross-collection match found in the 6 canonical editions.";
  let primaryGradeBadge: string | null = null;

  const sahihMatch = topMatches.find((m) => m.isSahihCollection && m.combinedScore >= 50);
  const gradedMatch = topMatches.find((m) => m.scholarlyGrades.length > 0 && m.combinedScore >= 45);

  if (sahihMatch) {
    summaryStatus = "corroborated_sahih";
    summaryLabel = `Corroborated in ${sahihMatch.collectionName} (#${sahihMatch.hadithNumber}, ${sahihMatch.combinedScore}% overlap)`;
    primaryGradeBadge = `Corroborated · ${sahihMatch.collectionName}`;
  } else if (gradedMatch && gradedMatch.scholarlyGrades[0]) {
    summaryStatus = "corroborated_graded";
    const g = gradedMatch.scholarlyGrades[0];
    summaryLabel = `Matched in ${gradedMatch.collectionName} (#${gradedMatch.hadithNumber}) — ${g.scholarName}: ${g.grade}`;
    primaryGradeBadge = `${g.grade} (${g.scholarName})`;
  } else if (topMatches.length > 0 && topMatches[0]) {
    summaryStatus = "corroborated_other";
    summaryLabel = `Similar narration found in ${topMatches[0].collectionName} (#${topMatches[0].hadithNumber}, ${topMatches[0].combinedScore}% overlap)`;
    primaryGradeBadge = `Matched (${topMatches[0].combinedScore}%)`;
  }

  return {
    checkedCollections: CANONICAL_COLLECTIONS.length,
    totalHadithsScanned,
    matches: topMatches,
    summaryStatus,
    summaryLabel,
    primaryGradeBadge,
    checkedAt: new Date().toISOString(),
  };
}
