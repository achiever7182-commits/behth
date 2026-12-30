/**
 * Transparent explanation helper for Hadith grading & Sanad check results.
 *
 * SCHOLARLY INTEGRITY:
 * - Explains the classical meaning of REAL source grades (Da'if, Mawdu', Mursal, etc.).
 * - Notes observable textual indicators in the extracted Arabic chain (e.g. absence
 *   of transmission markers, reliance on 'an'anah, lack of corroboration in the
 *   six canonical books).
 * - NEVER invents narrator faults (Jarh) or fabricates scholarly verdicts.
 */

import type { HadithScholarlyGrade } from "@islamic-ai/shared-types";
import { extractSanad } from "@/lib/hadith/sanad";
import type { SanadCheckReport } from "@/lib/hadith/sanad-checker";

export type GradeSeverity = "authentic" | "acceptable" | "weak" | "rejected" | "unverified";

export interface AuthenticityReason {
  title: string;
  explanation: string;
  kind: "grade" | "chain" | "corroboration" | "review";
}

export interface AuthenticityAnalysis {
  severity: GradeSeverity;
  headline: string;
  reasons: AuthenticityReason[];
  requiresScholarReview: boolean;
}

function classifyGradeText(gradeRaw: string): {
  severity: GradeSeverity;
  title: string;
  explanation: string;
} {
  const g = gradeRaw.toLowerCase();

  if (/(mawdu|maudu|fabricated|forged|batil|false|موضوع|باطل)/.test(g)) {
    return {
      severity: "rejected",
      title: `Source grade: ${gradeRaw} (Fabricated / Rejected)`,
      explanation:
        "In classical hadith criticism, a Mawdu' (fabricated) narration is attributed falsely to the Prophet ﷺ — typically due to a narrator accused of lying or irreconcilable textual contradiction. It cannot be relied upon as prophetic evidence.",
    };
  }

  if (/(munkar|matruk|very weak|da.?if jiddan|rejected|منكر|متروك|ضعيف جدا)/.test(g)) {
    return {
      severity: "rejected",
      title: `Source grade: ${gradeRaw} (Severely Weak / Rejected)`,
      explanation:
        "Narrations graded Munkar, Matruk, or Da'if Jiddan typically involve a heavily criticized narrator or a report contradicting stronger, established narrations (thiqat).",
    };
  }

  if (/(mursal|mu.?allaq|munqati|mu.?dal|مرسل|معلق|منقطع|معضل)/.test(g)) {
    return {
      severity: "weak",
      title: `Source grade: ${gradeRaw} (Disconnected Chain)`,
      explanation:
        "The chain of transmission (isnad) contains a missing link — such as an omitted Companion (Mursal), missing beginning (Mu'allaq), or broken middle link (Munqati'/Mu'dal) — preventing verification of continuity (ittisal).",
    };
  }

  if (/(da.?if|weak|ضعيف|shadhdh|شاذ|isnad.*weak|weak.*isnad)/.test(g)) {
    return {
      severity: "weak",
      title: `Source grade: ${gradeRaw} (Weak Narration)`,
      explanation:
        "A Da'if (weak) grading indicates one or more of the five classical conditions of authenticity was not met — commonly a weak memory (dabt) or questionable reliability ('adalah) of a narrator, a broken link in the chain, an irregularity (shudhudh), or a hidden defect ('illah).",
    };
  }

  if (/(hasan|good|fair|حسن)/.test(g)) {
    return {
      severity: "acceptable",
      title: `Source grade: ${gradeRaw} (Hasan / Good)`,
      explanation:
        "Hasan narrations have a connected chain of trustworthy narrators free from major defects, though one or more narrators have slightly lighter precision (dabt) than required for Sahih.",
    };
  }

  if (/(sahih|authentic|صحيح|agree)/.test(g)) {
    return {
      severity: "authentic",
      title: `Source grade: ${gradeRaw} (Authentic)`,
      explanation:
        "Meets the classical criteria of authenticity: continuous chain (ittisal as-sanad), upright narrators ('adalah), accurate preservation (dabt), and freedom from irregularity (shudhudh) or hidden defects ('illah).",
    };
  }

  return {
    severity: "unverified",
    title: `Source grade: ${gradeRaw}`,
    explanation:
      "The source edition recorded this grading label, which should be reviewed in its full scholarly commentary context.",
  };
}

export function analyzeAuthenticity(params: {
  arabicText: string | null | undefined;
  scholarlyGrades: HadithScholarlyGrade[];
  sanadReport?: SanadCheckReport | null;
}): AuthenticityAnalysis {
  const { arabicText, scholarlyGrades, sanadReport } = params;
  const reasons: AuthenticityReason[] = [];
  let severity: GradeSeverity = "unverified";

  // 1. Interpret real scholarly grades recorded on this Hadith or matched corroborations
  const combinedGrades = [...scholarlyGrades];
  if (combinedGrades.length === 0 && sanadReport?.matches.length) {
    for (const match of sanadReport.matches) {
      if (match.combinedScore >= 45 && match.scholarlyGrades.length > 0) {
        combinedGrades.push(...match.scholarlyGrades.slice(0, 2));
      }
    }
  }

  if (combinedGrades.length > 0) {
    const severityOrder: Record<GradeSeverity, number> = {
      rejected: 4,
      weak: 3,
      unverified: 2,
      acceptable: 1,
      authentic: 0,
    };
    let worstSeverity: GradeSeverity = "authentic";

    for (const g of combinedGrades.slice(0, 3)) {
      const info = classifyGradeText(g.grade);
      reasons.push({
        title: `${info.title} — ${g.scholarName}`,
        explanation: info.explanation,
        kind: "grade",
      });
      if (severityOrder[info.severity] > severityOrder[worstSeverity]) {
        worstSeverity = info.severity;
      }
    }
    severity = worstSeverity;
  }

  // 2. Structural observations from the Arabic text / extracted chain
  const parsed = extractSanad(arabicText);
  if (!arabicText || !arabicText.trim()) {
    reasons.push({
      title: "Missing Arabic source text",
      explanation:
        "No Arabic narration text was provided by this edition, so the chain of transmission (isnad) cannot be inspected.",
      kind: "chain",
    });
  } else if (!parsed.hasChain) {
    reasons.push({
      title: "No full transmission chain detected in Arabic text",
      explanation:
        "Classical authentication requires verifying a continuous chain of narrators. This entry appears to omit or abbreviate explicit transmission verbs (such as حَدَّثَنَا or أَخْبَرَنَا).",
      kind: "chain",
    });
  } else {
    const anCount = parsed.segments.filter((s) => /^ع[نْ]+$/.test(s.marker.replace(/[\u064B-\u065F]/g, ""))).length;
    if (anCount >= 2 && severity !== "authentic") {
      reasons.push({
        title: "Chain relies heavily on 'an'anah (عَنْ)",
        explanation:
          "Multiple links use indirect transmission wording ('from so-and-so') rather than explicit direct hearing (حَدَّثَنَا / سَمِعْتُ). Scholars inspect such chains carefully for hidden gaps or tadlis.",
        kind: "chain",
      });
    }
    if (parsed.segments.length <= 2 && severity !== "authentic") {
      reasons.push({
        title: "Very short visible chain",
        explanation:
          "Only 1–2 narrator segments were detected in the text. Unless quoted from a summarized collection, a complete prophetic chain typically contains several generations of transmitters.",
        kind: "chain",
      });
    }
  }

  // 3. Cross-collection corroboration evidence
  if (sanadReport) {
    if (sanadReport.summaryStatus === "no_match") {
      if (severity === "unverified") severity = "weak";
      reasons.push({
        title: "No strong match in the 6 canonical collections",
        explanation: `Automated scan of ${sanadReport.totalHadithsScanned.toLocaleString()} Hadiths across Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, and Ibn Majah found no high-overlap parallel narration. Absence from these books does not automatically prove fabrication, but requires manual verification.`,
        kind: "corroboration",
      });
    } else if (sanadReport.summaryStatus === "corroborated_sahih") {
      if (severity === "unverified") severity = "authentic";
      reasons.push({
        title: "Corroborated in Sahih collection",
        explanation: sanadReport.summaryLabel,
        kind: "corroboration",
      });
    } else {
      reasons.push({
        title: "Cross-collection match found",
        explanation: sanadReport.summaryLabel,
        kind: "corroboration",
      });
    }
  } else if (combinedGrades.length === 0) {
    reasons.push({
      title: "Not yet graded in source metadata",
      explanation:
        "This edition does not include a per-hadith scholarly grade. Run the Sanad Checker to check for parallel narrations across the six canonical collections.",
      kind: "corroboration",
    });
  }

  // 4. Honest scholarly limitation note for non-authentic or unverified entries
  const requiresScholarReview = severity !== "authentic";
  if (requiresScholarReview) {
    reasons.push({
      title: "What requires a qualified hadith scholar",
      explanation:
        "Automated tools cannot verify individual narrator biographies (Jarh wa Ta'dil), exact teacher-student meeting dates, or subtle hidden defects ('ilal). Always confirm disputed rulings with classical hadith works.",
      kind: "review",
    });
  }

  const headlineMap: Record<GradeSeverity, string> = {
    authentic: "Meets source authenticity criteria",
    acceptable: "Acceptable (Hasan) — slightly lighter precision than Sahih",
    weak: "Why this Hadith is graded weak or unverified",
    rejected: "Why this Hadith is rejected / severely weak",
    unverified: "Why authenticity is currently unverified",
  };

  return {
    severity,
    headline: headlineMap[severity],
    reasons,
    requiresScholarReview,
  };
}
