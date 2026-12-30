/**
 * Heuristic Arabic Sanad / Isnad textual segmentation helper.
 *
 * IMPORTANT:
 * - Never mutates or replaces the verbatim source Arabic Hadith text.
 * - Produces an automated reading aid ONLY by splitting on classical Arabic
 *   transmission markers (adawat at-tahammul wa-l-ada').
 * - Does NOT constitute a verified scholarly isnad or Jarh wa Ta'dil verdict.
 */

export interface SanadSegment {
  marker: string;
  narrator: string;
}

export interface ParsedSanad {
  hasChain: boolean;
  segments: SanadSegment[];
  matn: string | null;
}

const ARABIC_DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

function stripDiacritics(input: string): string {
  return input.replace(ARABIC_DIACRITICS_RE, "");
}

// Classical transmission verbs/prepositions ordered longest-first
const MARKER_WORDS = [
  "حدثنا",
  "حدثني",
  "أخبرنا",
  "اخبرنا",
  "أخبرني",
  "اخبرني",
  "أنبأنا",
  "انبانا",
  "سمعت",
  "عن",
  "أن",
  "ان",
];

// Pattern to locate approximate start of Matn (Prophetic speech / report)
const MATN_BOUNDARY_PATTERNS = [
  "قال رسول الله",
  "ان رسول الله",
  "أن رسول الله",
  "ان النبي",
  "أن النبي",
  "سمعت رسول الله",
  "سمعت النبي",
  "عن النبي",
  "عن رسول الله",
  "فقال",
  "يقول",
];

export function extractSanad(arabicText: string | null | undefined): ParsedSanad {
  const raw = (arabicText ?? "").trim();
  if (!raw) {
    return { hasChain: false, segments: [], matn: null };
  }

  // Build mapping from stripped character index -> original character index
  const strippedChars: string[] = [];
  const indexMap: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (!ARABIC_DIACRITICS_RE.test(ch)) {
      strippedChars.push(ch);
      indexMap.push(i);
    }
    ARABIC_DIACRITICS_RE.lastIndex = 0;
  }
  const stripped = strippedChars.join("");

  // Find approximate boundary between Sanad and Matn
  let matnOrigIdx = -1;
  let bestStrippedPos = -1;
  for (const phrase of MATN_BOUNDARY_PATTERNS) {
    const pos = stripped.indexOf(phrase);
    if (pos !== -1 && pos > 10 && pos < stripped.length * 0.75) {
      // Take the earliest boundary phrase that follows at least one narrator
      if (bestStrippedPos === -1 || pos < bestStrippedPos) {
        bestStrippedPos = pos;
      }
    }
  }

  if (bestStrippedPos !== -1 && indexMap[bestStrippedPos] !== undefined) {
    // Check if there is a colon right after a "قال:" opening quote
    const sliceAfter = raw.slice(indexMap[bestStrippedPos]!);
    const quoteIdx = sliceAfter.indexOf('"');
    const colonIdx = sliceAfter.indexOf(":");
    if (quoteIdx !== -1 && quoteIdx < 90) {
      matnOrigIdx = indexMap[bestStrippedPos]! + quoteIdx;
    } else if (colonIdx !== -1 && colonIdx < 90) {
      matnOrigIdx = indexMap[bestStrippedPos]! + colonIdx + 1;
    } else {
      matnOrigIdx = indexMap[bestStrippedPos]!;
    }
  }

  const sanadPortion = (matnOrigIdx !== -1 ? raw.slice(0, matnOrigIdx) : raw.slice(0, 420)).trim();
  const matnPortion = matnOrigIdx !== -1 ? raw.slice(matnOrigIdx).trim() : null;

  // Tokenize sanadPortion by whitespace while keeping exact diacritics
  const tokens = sanadPortion.split(/\s+/).filter(Boolean);
  const segments: SanadSegment[] = [];
  let currentMarker = "";
  let currentNarratorTokens: string[] = [];

  for (const token of tokens) {
    const clean = stripDiacritics(token).replace(/[،.,:;()"'«»\-]/g, "");
    const isMarker = MARKER_WORDS.includes(clean);

    if (isMarker) {
      if (currentNarratorTokens.length > 0) {
        segments.push({
          marker: currentMarker || "Chain",
          narrator: currentNarratorTokens.join(" ").replace(/[،.,:]+$/g, "").trim(),
        });
        currentNarratorTokens = [];
      }
      currentMarker = token.replace(/[،.,:]+$/g, "");
    } else {
      currentNarratorTokens.push(token);
    }
  }

  if (currentNarratorTokens.length > 0) {
    segments.push({
      marker: currentMarker || "Chain",
      narrator: currentNarratorTokens.join(" ").replace(/[،.,:]+$/g, "").trim(),
    });
  }

  // Keep only sensible chain segments
  const validSegments = segments
    .filter((s) => s.narrator.length >= 2)
    .slice(0, 14);

  return {
    hasChain: validSegments.length >= 2,
    segments: validSegments,
    matn: matnPortion || null,
  };
}
