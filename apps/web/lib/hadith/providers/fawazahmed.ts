import type {
  HadithCollection,
  HadithEdition,
  HadithItem,
  HadithProviderMetadata,
  HadithScholarlyGrade,
  HadithSearchQuery,
  HadithSearchResponse,
  HadithSection,
  HadithSectionResponse,
} from "@islamic-ai/shared-types";
import { hadithCache } from "@/lib/hadith/cache";
import type { HadithProvider } from "@/lib/hadith/providers/base";

export const FAWAZ_PROVIDER_ID = "fawazahmed0/hadith-api";
const CDN_BASE = "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1";
const REPO_URL = "https://github.com/fawazahmed0/hadith-api";

const CATALOG_TTL_MS = 24 * 60 * 60 * 1000;
const CORPUS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const ARABIC_DIACRITICS_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const BOOK_HADITH_RE = /^\s*(\d+)\s*[:/]\s*(\d+)\s*$/;

export function normalizeArabicText(text: string): string {
  return text
    .replace(ARABIC_DIACRITICS_RE, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

interface RawEditionEntry {
  name: string;
  book?: string;
  author?: string;
  language?: string;
  has_sections?: boolean;
  direction?: string;
  source?: string;
  comments?: string;
  link?: string;
  linkmin?: string;
}

interface RawEditionsFile {
  [collectionId: string]: {
    name?: string;
    collection?: RawEditionEntry[];
  };
}

interface RawInfoFile {
  [collectionId: string]: {
    metadata?: {
      name?: string;
      last_hadithnumber?: number;
      sections?: Record<string, string>;
      section_detail?: Record<
        string,
        {
          hadithnumber_first?: number;
          hadithnumber_last?: number;
          arabicnumber_first?: number;
          arabicnumber_last?: number;
        }
      >;
    };
  };
}

interface RawHadithRecord {
  hadithnumber?: number;
  arabicnumber?: number;
  text?: string;
  grades?: Array<{ name?: string; grade?: string }>;
  reference?: { book?: number; hadith?: number };
}

interface RawSectionOrFullFile {
  metadata?: {
    name?: string;
    section?: Record<string, string>;
    sections?: Record<string, string>;
  };
  hadiths?: RawHadithRecord[];
}

async function fetchJsonWithFallback<T>(
  cacheKey: string,
  minUrl: string,
  fullUrl: string,
  ttlMs: number,
): Promise<T> {
  return hadithCache.getOrFetch<T>(cacheKey, ttlMs, async () => {
    let lastError: unknown;
    for (const url of [minUrl, fullUrl]) {
      try {
        const res = await fetch(url);
        if (res.ok) {
          return (await res.json()) as T;
        }
        lastError = new Error(`HTTP ${res.status} from ${url}`);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("Failed to fetch Hadith data from upstream CDN.");
  });
}

export class FawazAhmedHadithProvider implements HadithProvider {
  readonly metadata: HadithProviderMetadata = {
    id: FAWAZ_PROVIDER_ID,
    name: "Fawaz Ahmed Hadith API",
    repositoryUrl: REPO_URL,
    cdnBaseUrl: CDN_BASE,
    license: "The Unlicense (Public Domain)",
    attributionNote:
      "Released under The Unlicense (public domain). Original edition metadata, reference numbering, and scholarly grades are preserved verbatim.",
  };

  private getRawEditions(): Promise<RawEditionsFile> {
    return fetchJsonWithFallback<RawEditionsFile>(
      "editions",
      `${CDN_BASE}/editions.min.json`,
      `${CDN_BASE}/editions.json`,
      CATALOG_TTL_MS,
    );
  }

  private getRawInfo(): Promise<RawInfoFile> {
    return fetchJsonWithFallback<RawInfoFile>(
      "info",
      `${CDN_BASE}/info.min.json`,
      `${CDN_BASE}/info.json`,
      CATALOG_TTL_MS,
    );
  }

  private getSectionFile(editionName: string, sectionNumber: number): Promise<RawSectionOrFullFile> {
    return fetchJsonWithFallback<RawSectionOrFullFile>(
      `sec_${editionName}_${sectionNumber}`,
      `${CDN_BASE}/editions/${editionName}/sections/${sectionNumber}.min.json`,
      `${CDN_BASE}/editions/${editionName}/sections/${sectionNumber}.json`,
      CORPUS_TTL_MS,
    );
  }

  private getFullEditionFile(editionName: string): Promise<RawSectionOrFullFile> {
    return fetchJsonWithFallback<RawSectionOrFullFile>(
      `full_${editionName}`,
      `${CDN_BASE}/editions/${editionName}.min.json`,
      `${CDN_BASE}/editions/${editionName}.json`,
      CORPUS_TTL_MS,
    );
  }

  async listCollections(): Promise<HadithCollection[]> {
    const [editionsRaw, infoRaw] = await Promise.all([this.getRawEditions(), this.getRawInfo()]);
    return Object.entries(editionsRaw).map(([colId, colData]) => {
      const editions: HadithEdition[] = (colData.collection ?? []).map((ed) => ({
        name: ed.name,
        collectionId: colId,
        author: ed.author || "Unknown",
        language: ed.language || "Unknown",
        direction: ed.direction === "rtl" ? "rtl" : "ltr",
        hasSections: Boolean(ed.has_sections ?? true),
        source: ed.source || "",
        comments: ed.comments || "",
        link: ed.link || `${CDN_BASE}/editions/${ed.name}.json`,
        linkMin: ed.linkmin || `${CDN_BASE}/editions/${ed.name}.min.json`,
        isDiacriticsRemoved: ed.name.endsWith("1"),
      }));

      const availableLanguages = Array.from(new Set(editions.map((e) => e.language))).sort();
      const meta = infoRaw[colId]?.metadata;
      const sectionsMap = meta?.sections ?? {};
      const nonEmptySections = Object.entries(sectionsMap).filter(
        ([k, v]) => k !== "0" || String(v).trim().length > 0,
      );

      return {
        id: colId,
        name: colData.name || colId,
        providerId: FAWAZ_PROVIDER_ID,
        editions,
        availableLanguages,
        totalSections: nonEmptySections.length > 0 ? nonEmptySections.length : null,
        totalHadiths:
          typeof meta?.last_hadithnumber === "number" ? meta.last_hadithnumber : null,
      };
    });
  }

  private async getCollection(collectionId: string): Promise<HadithCollection> {
    const cols = await this.listCollections();
    const found = cols.find((c) => c.id === collectionId);
    if (!found) {
      throw new Error(`Hadith collection '${collectionId}' was not found.`);
    }
    return found;
  }

  private pickArabicEdition(
    collection: HadithCollection,
    preferNoDiacritics = false,
  ): HadithEdition | null {
    const arabic = collection.editions.filter((e) => e.language.toLowerCase() === "arabic");
    if (arabic.length === 0) return null;
    return arabic.find((e) => e.isDiacriticsRemoved === preferNoDiacritics) ?? arabic[0] ?? null;
  }

  private pickTranslationEdition(
    collection: HadithCollection,
    language: string,
  ): HadithEdition | null {
    const target = language.trim().toLowerCase();
    if (!target || target === "arabic") return null;
    return collection.editions.find((e) => e.language.toLowerCase() === target) ?? null;
  }

  async listSections(collectionId: string): Promise<HadithSection[]> {
    await this.getCollection(collectionId);
    const infoRaw = await this.getRawInfo();
    const meta = infoRaw[collectionId]?.metadata;
    const sectionsMap = meta?.sections ?? {};
    const detailsMap = meta?.section_detail ?? {};

    const sections: HadithSection[] = [];
    for (const [key, title] of Object.entries(sectionsMap)) {
      const secNum = Number.parseInt(key, 10);
      if (Number.isNaN(secNum)) continue;
      if (secNum === 0 && !String(title).trim()) continue;
      const detail = detailsMap[key];
      sections.push({
        sectionNumber: secNum,
        name: String(title).trim() || `Book ${secNum}`,
        hadithNumberFirst: detail?.hadithnumber_first ?? null,
        hadithNumberLast: detail?.hadithnumber_last ?? null,
        arabicNumberFirst: detail?.arabicnumber_first ?? null,
        arabicNumberLast: detail?.arabicnumber_last ?? null,
      });
    }
    sections.sort((a, b) => a.sectionNumber - b.sectionNumber);
    return sections;
  }

  private buildItem(
    collection: HadithCollection,
    arabicRaw: RawHadithRecord | undefined,
    transRaw: RawHadithRecord | undefined,
    arabicEd: HadithEdition | null,
    transEd: HadithEdition | null,
    sectionNumber: number | null,
    sectionName: string | null,
  ): HadithItem {
    const primary = transRaw ?? arabicRaw ?? {};
    const hadithNumber = Number(primary.hadithnumber ?? 0);
    const arabicNumber = typeof primary.arabicnumber === "number" ? primary.arabicnumber : null;
    const rawGrades = transRaw?.grades ?? arabicRaw?.grades ?? [];
    const scholarlyGrades: HadithScholarlyGrade[] = rawGrades
      .filter((g) => g && g.grade)
      .map((g) => ({
        scholarName: String(g.name || "Unknown Scholar").trim(),
        grade: String(g.grade).trim(),
        provenance: "scholarly_source_metadata" as const,
      }));

    return {
      id: `${FAWAZ_PROVIDER_ID}:${collection.id}:${hadithNumber}`,
      providerId: FAWAZ_PROVIDER_ID,
      collectionId: collection.id,
      collectionName: collection.name,
      sectionNumber,
      sectionName,
      hadithNumber,
      arabicNumber,
      reference: {
        book: primary.reference?.book ?? null,
        hadith: primary.reference?.hadith ?? null,
        hadithNumber,
        arabicNumber,
      },
      arabicText: arabicRaw?.text ?? null,
      arabicEdition: arabicEd?.name ?? null,
      translatedText: transEd ? (transRaw?.text ?? null) : null,
      translationEdition: transEd?.name ?? null,
      translationLanguage: transEd?.language ?? null,
      translationDirection: transEd?.direction ?? null,
      scholarlyGrades,
      aiAssessment: null,
      sourceMetadata: {
        providerId: FAWAZ_PROVIDER_ID,
        providerName: this.metadata.name,
        license: this.metadata.license,
        arabicEdition: arabicEd?.name ?? null,
        translationEdition: transEd?.name ?? null,
        originalSource: transEd?.source || arabicEd?.source || "",
        comments: transEd?.comments || arabicEd?.comments || "",
      },
    };
  }

  async getSectionHadiths(
    collectionId: string,
    sectionNumber: number,
    language = "English",
    page = 1,
    perPage = 25,
  ): Promise<HadithSectionResponse> {
    const collection = await this.getCollection(collectionId);
    const sections = await this.listSections(collectionId);
    const section = sections.find((s) => s.sectionNumber === sectionNumber) ?? {
      sectionNumber,
      name: `Book ${sectionNumber}`,
      hadithNumberFirst: null,
      hadithNumberLast: null,
      arabicNumberFirst: null,
      arabicNumberLast: null,
    };

    const arabicEd = this.pickArabicEdition(collection, false);
    const transEd = this.pickTranslationEdition(collection, language);
    const warnings: string[] = [];
    if (language.toLowerCase() !== "arabic" && !transEd) {
      warnings.push(
        `Translation in '${language}' is not available for ${collection.name}. Showing Arabic text only.`,
      );
    }

    const [arFile, trFile] = await Promise.all([
      arabicEd ? this.getSectionFile(arabicEd.name, sectionNumber) : Promise.resolve(null),
      transEd ? this.getSectionFile(transEd.name, sectionNumber) : Promise.resolve(null),
    ]);

    const arList = arFile?.hadiths ?? [];
    const trList = trFile?.hadiths ?? [];
    const arMap = new Map<number, RawHadithRecord>();
    const trMap = new Map<number, RawHadithRecord>();
    arList.forEach((h) => {
      if (typeof h.hadithnumber === "number") arMap.set(h.hadithnumber, h);
    });
    trList.forEach((h) => {
      if (typeof h.hadithnumber === "number") trMap.set(h.hadithnumber, h);
    });

    const orderedNums = Array.from(
      new Set(
        (arList.length > 0 ? arList : trList)
          .map((h) => h.hadithnumber)
          .filter((n): n is number => typeof n === "number"),
      ),
    );

    const total = orderedNums.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * perPage;
    const pageNums = orderedNums.slice(start, start + perPage);

    const sectionTitle =
      trFile?.metadata?.section?.[String(sectionNumber)] ||
      arFile?.metadata?.section?.[String(sectionNumber)] ||
      section.name;

    const hadiths = pageNums.map((num) =>
      this.buildItem(
        collection,
        arMap.get(num),
        trMap.get(num),
        arabicEd,
        transEd,
        sectionNumber,
        sectionTitle,
      ),
    );

    return {
      collection,
      section: { ...section, name: sectionTitle },
      hadiths,
      page: safePage,
      perPage,
      total,
      totalPages,
      warnings,
    };
  }

  async getHadithByNumber(
    collectionId: string,
    hadithNumber: number,
    language = "English",
  ): Promise<HadithItem | null> {
    const collection = await this.getCollection(collectionId);
    const arabicEd = this.pickArabicEdition(collection, false);
    const transEd = this.pickTranslationEdition(collection, language);

    const fetchSingle = async (ed: HadithEdition | null) => {
      if (!ed) return null;
      try {
        return await fetchJsonWithFallback<RawSectionOrFullFile>(
          `single_${ed.name}_${hadithNumber}`,
          `${CDN_BASE}/editions/${ed.name}/${hadithNumber}.min.json`,
          `${CDN_BASE}/editions/${ed.name}/${hadithNumber}.json`,
          CORPUS_TTL_MS,
        );
      } catch {
        return null;
      }
    };

    const [arData, trData] = await Promise.all([fetchSingle(arabicEd), fetchSingle(transEd)]);
    const arHadith = arData?.hadiths?.[0];
    const trHadith = trData?.hadiths?.[0];
    if (!arHadith && !trHadith) return null;

    const secObj = trData?.metadata?.section ?? arData?.metadata?.section ?? {};
    const firstKey = Object.keys(secObj)[0];
    const secNum = firstKey ? Number.parseInt(firstKey, 10) : null;
    const secName = firstKey ? secObj[firstKey] ?? null : null;

    return this.buildItem(
      collection,
      arHadith,
      trHadith,
      arabicEd,
      transEd,
      Number.isNaN(secNum) ? null : secNum,
      secName,
    );
  }

  async search(params: HadithSearchQuery): Promise<HadithSearchResponse> {
    const q = (params.query ?? "").trim();
    const targetCollectionId = params.collectionId || "bukhari";
    const language = params.language || "English";
    const page = params.page ?? 1;
    const perPage = params.perPage ?? 20;
    const collection = await this.getCollection(targetCollectionId);
    const warnings: string[] = [];

    if (params.hadithNumber !== undefined || /^\d+$/.test(q)) {
      const num = params.hadithNumber ?? Number.parseInt(q, 10);
      const item = await this.getHadithByNumber(targetCollectionId, num, language);
      return {
        query: q || String(num),
        matchType: "hadith_number",
        total: item ? 1 : 0,
        page: 1,
        perPage,
        totalPages: 1,
        results: item ? [item] : [],
        warnings,
      };
    }

    const refMatch = q.match(BOOK_HADITH_RE);
    if (refMatch && refMatch[1] && refMatch[2]) {
      const bookNum = Number.parseInt(refMatch[1], 10);
      const hadithInBook = Number.parseInt(refMatch[2], 10);
      const secRes = await this.getSectionHadiths(targetCollectionId, bookNum, language, 1, 500);
      const matched = secRes.hadiths.filter((h) => h.reference.hadith === hadithInBook);
      return {
        query: q,
        matchType: "book_hadith",
        total: matched.length,
        page: 1,
        perPage,
        totalPages: 1,
        results: matched,
        warnings: secRes.warnings,
      };
    }

    if (params.bookNumber !== undefined && !q) {
      const secRes = await this.getSectionHadiths(
        targetCollectionId,
        params.bookNumber,
        language,
        page,
        perPage,
      );
      return {
        query: `book:${params.bookNumber}`,
        matchType: "browse",
        total: secRes.total,
        page: secRes.page,
        perPage: secRes.perPage,
        totalPages: secRes.totalPages,
        results: secRes.hadiths,
        warnings: secRes.warnings,
      };
    }

    const arabicEd = this.pickArabicEdition(collection, false);
    const arabicSearchEd = this.pickArabicEdition(collection, true) ?? arabicEd;
    const transEd = this.pickTranslationEdition(collection, language);
    const isArabicQuery = ARABIC_CHAR_RE.test(q);

    if (!isArabicQuery && !transEd && language.toLowerCase() !== "arabic") {
      warnings.push(`Translation in '${language}' is not available for ${collection.name}.`);
    }

    if (params.bookNumber !== undefined) {
      const secRes = await this.getSectionHadiths(
        targetCollectionId,
        params.bookNumber,
        language,
        1,
        1000,
      );
      const normQ = isArabicQuery ? normalizeArabicText(q) : q.toLowerCase();
      const filtered = secRes.hadiths.filter((h) => {
        const hay = isArabicQuery
          ? normalizeArabicText(h.arabicText ?? "")
          : (h.translatedText ?? "").toLowerCase();
        return hay.includes(normQ);
      });
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / perPage));
      const safePage = Math.min(Math.max(1, page), totalPages);
      const start = (safePage - 1) * perPage;
      return {
        query: q,
        matchType: "text",
        total,
        page: safePage,
        perPage,
        totalPages,
        results: filtered.slice(start, start + perPage),
        warnings,
      };
    }

    const searchEd = isArabicQuery ? arabicSearchEd : (transEd ?? arabicSearchEd);
    if (!searchEd) {
      return {
        query: q,
        matchType: "text",
        total: 0,
        page: 1,
        perPage,
        totalPages: 1,
        results: [],
        warnings,
      };
    }

    const fullSearch = await this.getFullEditionFile(searchEd.name);
    const normQ = isArabicQuery ? normalizeArabicText(q) : q.toLowerCase();
    const matchedNums: number[] = [];
    for (const h of fullSearch.hadiths ?? []) {
      if (typeof h.hadithnumber !== "number" || !h.text) continue;
      const hay = isArabicQuery ? normalizeArabicText(h.text) : h.text.toLowerCase();
      if (hay.includes(normQ)) {
        matchedNums.push(h.hadithnumber);
      }
    }

    const total = matchedNums.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * perPage;
    const pageNums = matchedNums.slice(start, start + perPage);
    if (pageNums.length === 0) {
      return {
        query: q,
        matchType: "text",
        total,
        page: safePage,
        perPage,
        totalPages,
        results: [],
        warnings,
      };
    }

    const pageSet = new Set(pageNums);
    const [arFull, trFull] = await Promise.all([
      arabicEd ? this.getFullEditionFile(arabicEd.name) : Promise.resolve(null),
      transEd ? this.getFullEditionFile(transEd.name) : Promise.resolve(null),
    ]);

    const arMap = new Map<number, RawHadithRecord>();
    const trMap = new Map<number, RawHadithRecord>();
    for (const h of arFull?.hadiths ?? []) {
      if (typeof h.hadithnumber === "number" && pageSet.has(h.hadithnumber)) {
        arMap.set(h.hadithnumber, h);
      }
    }
    for (const h of trFull?.hadiths ?? []) {
      if (typeof h.hadithnumber === "number" && pageSet.has(h.hadithnumber)) {
        trMap.set(h.hadithnumber, h);
      }
    }
    const sectionsMeta = trFull?.metadata?.sections ?? arFull?.metadata?.sections ?? {};

    const results = pageNums.map((num) => {
      const arH = arMap.get(num);
      const trH = trMap.get(num);
      const bookRef = (trH ?? arH)?.reference?.book ?? null;
      const secName = bookRef !== null ? (sectionsMeta[String(bookRef)] ?? null) : null;
      return this.buildItem(collection, arH, trH, arabicEd, transEd, bookRef, secName);
    });

    return {
      query: q,
      matchType: "text",
      total,
      page: safePage,
      perPage,
      totalPages,
      results,
      warnings,
    };
  }
}
