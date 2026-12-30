export type SupportedLocale = "en" | "ar" | "ur" | "hi";

export type TextDirection = "ltr" | "rtl";

export type ThemeMode = "light" | "dark" | "system";

export type ContentType = "quran" | "hadith" | "tafseer" | "research";

export type VerificationStatus = "pending" | "verified" | "under_review" | "rejected";

export type SourceType =
  | "quran_edition"
  | "quran_translation"
  | "hadith_collection"
  | "tafseer_work"
  | "biographical_dictionary"
  | "scholarly_reference";

export interface LocaleConfig {
  code: SupportedLocale;
  name: string;
  nativeName: string;
  direction: TextDirection;
  fontClass: string;
  bcp47: string;
}

export interface UserProfile {
  id: string;
  display_name: string | null;
  preferred_language: SupportedLocale;
  theme: ThemeMode;
  created_at: string;
  updated_at: string;
}

export interface ReadingPreferences {
  show_translation: boolean;
  show_transliteration: boolean;
  arabic_font_scale: number;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  language: SupportedLocale;
  theme: ThemeMode;
  font_size: "sm" | "md" | "lg" | "xl";
  reading_preferences: ReadingPreferences;
  updated_at: string;
}

export interface UserBookmark {
  id: string;
  user_id: string;
  content_type: ContentType;
  content_id: string;
  created_at: string;
}

export interface UserReadingProgress {
  id: string;
  user_id: string;
  surah_number: number;
  ayah_number: number;
  updated_at: string;
}

export interface SourceRegistryEntry {
  id: string;
  source_name: string;
  source_type: SourceType;
  source_url: string | null;
  licence: string | null;
  attribution_requirements: string | null;
  verification_status: VerificationStatus;
  created_at: string;
}

export interface ApiHealthResponse {
  status: "ok" | "degraded";
  service: string;
  version: string;
  timestamp: string;
}

export interface ApiStatusResponse {
  status: "operational" | "degraded";
  environment: string;
  version: string;
  database_configured: boolean;
  supabase_configured: boolean;
  pgvector_ready: boolean;
  modules: Record<string, "planned" | "foundation" | "active">;
  timestamp: string;
}

export interface ApiConfigResponse {
  app_name: string;
  version: string;
  environment: string;
  supported_languages: SupportedLocale[];
  default_language: SupportedLocale;
  features: {
    auth: boolean;
    google_oauth: boolean;
    quran: boolean;
    hadith: boolean;
    tafseer: boolean;
    ai_research: boolean;
    hadith_checker: boolean;
  };
  rate_limit_per_minute: number;
}

export * from "./hadith";
