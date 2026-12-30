export interface HadithProviderMetadata {
  id: string;
  name: string;
  repositoryUrl: string;
  cdnBaseUrl: string;
  license: string;
  attributionNote: string;
}

export interface HadithEdition {
  name: string;
  collectionId: string;
  author: string;
  language: string;
  direction: "ltr" | "rtl";
  hasSections: boolean;
  source: string;
  comments: string;
  link: string;
  linkMin: string;
  isDiacriticsRemoved: boolean;
}

export interface HadithCollection {
  id: string;
  name: string;
  providerId: string;
  editions: HadithEdition[];
  availableLanguages: string[];
  totalSections: number | null;
  totalHadiths: number | null;
}

export interface HadithSection {
  sectionNumber: number;
  name: string;
  hadithNumberFirst: number | null;
  hadithNumberLast: number | null;
  arabicNumberFirst: number | null;
  arabicNumberLast: number | null;
}

export interface HadithScholarlyGrade {
  scholarName: string;
  grade: string;
  provenance: "scholarly_source_metadata";
}

export interface HadithAiAssessment {
  isAiGenerated: true;
  isEstablishedScholarlyVerdict: false;
  summary: string;
  disclaimer: string;
}

export interface HadithReference {
  book: number | null;
  hadith: number | null;
  hadithNumber: number;
  arabicNumber: number | null;
}

export interface HadithSourceMetadata {
  providerId: string;
  providerName: string;
  license: string;
  arabicEdition: string | null;
  translationEdition: string | null;
  originalSource: string;
  comments: string;
}

export interface HadithItem {
  id: string;
  providerId: string;
  collectionId: string;
  collectionName: string;
  sectionNumber: number | null;
  sectionName: string | null;
  hadithNumber: number;
  arabicNumber: number | null;
  reference: HadithReference;
  arabicText: string | null;
  arabicEdition: string | null;
  translatedText: string | null;
  translationEdition: string | null;
  translationLanguage: string | null;
  translationDirection: "ltr" | "rtl" | null;
  scholarlyGrades: HadithScholarlyGrade[];
  aiAssessment: HadithAiAssessment | null;
  sourceMetadata: HadithSourceMetadata;
}

export interface HadithSectionResponse {
  collection: HadithCollection;
  section: HadithSection;
  hadiths: HadithItem[];
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  warnings: string[];
}

export interface HadithSearchQuery {
  query?: string;
  collectionId?: string;
  bookNumber?: number;
  hadithNumber?: number;
  language?: string;
  page?: number;
  perPage?: number;
}

export interface HadithSearchResponse {
  query: string;
  matchType: "hadith_number" | "book_hadith" | "text" | "browse";
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  results: HadithItem[];
  warnings: string[];
}
