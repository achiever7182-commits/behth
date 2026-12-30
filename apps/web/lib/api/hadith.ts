import type {
  HadithCollection,
  HadithItem,
  HadithProviderMetadata,
  HadithSearchQuery,
  HadithSearchResponse,
  HadithSection,
  HadithSectionResponse,
} from "@islamic-ai/shared-types";
import type { HadithProvider } from "@/lib/hadith/providers/base";
import {
  FAWAZ_PROVIDER_ID,
  FawazAhmedHadithProvider,
} from "@/lib/hadith/providers/fawazahmed";

class HadithProviderRegistry {
  private providers = new Map<string, HadithProvider>();
  private defaultId = FAWAZ_PROVIDER_ID;

  register(provider: HadithProvider, isDefault = false): void {
    this.providers.set(provider.metadata.id, provider);
    if (isDefault || this.providers.size === 1) {
      this.defaultId = provider.metadata.id;
    }
  }

  get(providerId?: string): HadithProvider {
    const id = providerId || this.defaultId;
    const found = this.providers.get(id);
    if (!found) {
      throw new Error(`Hadith provider '${id}' is not registered.`);
    }
    return found;
  }

  list(): HadithProviderMetadata[] {
    return Array.from(this.providers.values()).map((p) => p.metadata);
  }
}

export const hadithProviderRegistry = new HadithProviderRegistry();
hadithProviderRegistry.register(new FawazAhmedHadithProvider(), true);

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

async function tryBackend<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export const hadithApi = {
  getProviders: async (provider?: string): Promise<HadithProviderMetadata[]> => {
    const remote = await tryBackend<HadithProviderMetadata[]>("/api/v1/hadith/providers");
    if (remote) return remote;
    void provider;
    return hadithProviderRegistry.list();
  },

  getCollections: async (provider?: string): Promise<HadithCollection[]> => {
    const qs = provider ? `?provider=${encodeURIComponent(provider)}` : "";
    const remote = await tryBackend<HadithCollection[]>(`/api/v1/hadith/collections${qs}`);
    if (remote) return remote;
    return hadithProviderRegistry.get(provider).listCollections();
  },

  getSections: async (collectionId: string, provider?: string): Promise<HadithSection[]> => {
    const qs = provider ? `?provider=${encodeURIComponent(provider)}` : "";
    const remote = await tryBackend<HadithSection[]>(
      `/api/v1/hadith/collections/${encodeURIComponent(collectionId)}/sections${qs}`,
    );
    if (remote) return remote;
    return hadithProviderRegistry.get(provider).listSections(collectionId);
  },

  getSectionHadiths: async (
    collectionId: string,
    sectionNumber: number,
    language = "English",
    page = 1,
    perPage = 25,
    provider?: string,
  ): Promise<HadithSectionResponse> => {
    const params = new URLSearchParams({
      language,
      page: String(page),
      per_page: String(perPage),
    });
    if (provider) params.set("provider", provider);
    const remote = await tryBackend<HadithSectionResponse>(
      `/api/v1/hadith/collections/${encodeURIComponent(collectionId)}/sections/${sectionNumber}?${params.toString()}`,
    );
    if (remote) return remote;
    return hadithProviderRegistry
      .get(provider)
      .getSectionHadiths(collectionId, sectionNumber, language, page, perPage);
  },

  getHadithByNumber: async (
    collectionId: string,
    hadithNumber: number,
    language = "English",
    provider?: string,
  ): Promise<HadithItem | null> => {
    const params = new URLSearchParams({ language });
    if (provider) params.set("provider", provider);
    const remote = await tryBackend<HadithItem>(
      `/api/v1/hadith/collections/${encodeURIComponent(collectionId)}/hadiths/${hadithNumber}?${params.toString()}`,
    );
    if (remote) return remote;
    return hadithProviderRegistry
      .get(provider)
      .getHadithByNumber(collectionId, hadithNumber, language);
  },

  search: async (query: HadithSearchQuery, provider?: string): Promise<HadithSearchResponse> => {
    const params = new URLSearchParams();
    if (query.query) params.set("q", query.query);
    if (query.collectionId) params.set("collection", query.collectionId);
    if (query.bookNumber !== undefined) params.set("book", String(query.bookNumber));
    if (query.hadithNumber !== undefined) params.set("hadith_number", String(query.hadithNumber));
    if (query.language) params.set("language", query.language);
    if (query.page) params.set("page", String(query.page));
    if (query.perPage) params.set("per_page", String(query.perPage));
    if (provider) params.set("provider", provider);

    const remote = await tryBackend<HadithSearchResponse>(
      `/api/v1/hadith/search?${params.toString()}`,
    );
    if (remote) return remote;
    return hadithProviderRegistry.get(provider).search(query);
  },
};
