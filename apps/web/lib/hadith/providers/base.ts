import type {
  HadithCollection,
  HadithItem,
  HadithProviderMetadata,
  HadithSearchQuery,
  HadithSearchResponse,
  HadithSection,
  HadithSectionResponse,
} from "@islamic-ai/shared-types";

export interface HadithProvider {
  readonly metadata: HadithProviderMetadata;
  listCollections(): Promise<HadithCollection[]>;
  listSections(collectionId: string): Promise<HadithSection[]>;
  getSectionHadiths(
    collectionId: string,
    sectionNumber: number,
    language?: string,
    page?: number,
    perPage?: number,
  ): Promise<HadithSectionResponse>;
  getHadithByNumber(
    collectionId: string,
    hadithNumber: number,
    language?: string,
  ): Promise<HadithItem | null>;
  search(query: HadithSearchQuery): Promise<HadithSearchResponse>;
}
