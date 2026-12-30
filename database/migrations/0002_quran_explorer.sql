-- =============================================================================
-- BAYYINAH (ISLAMIC AI) — PHASE 02 QURAN EXPLORER SCHEMA (Supabase PostgreSQL)
-- File: database/migrations/0002_quran_explorer.sql
--
-- Extends Phase 01 schema without modifying existing tables.
-- Reuses: public.user_bookmarks, public.user_reading_progress, public.source_registry
-- Adds:
--   1. public.quran_surahs
--   2. public.quran_verses (with normalized Arabic search column; original text immutable)
--   3. public.translations
--   4. public.verse_translations
--   5. public.reciters
--   6. public.verse_audio
--   7. public.user_verse_notes (strict user-scoped RLS)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. quran_surahs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quran_surahs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  surah_number smallint NOT NULL,
  arabic_name varchar(120) NOT NULL,
  transliteration varchar(120) NOT NULL,
  english_name varchar(120) NOT NULL,
  english_meaning varchar(200) NOT NULL,
  ayah_count smallint NOT NULL,
  revelation_type varchar(16) NOT NULL,
  source_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_quran_surahs_number UNIQUE (surah_number),
  CONSTRAINT ck_quran_surahs_number CHECK (surah_number >= 1 AND surah_number <= 114),
  CONSTRAINT ck_quran_surahs_ayah_count CHECK (ayah_count >= 1 AND ayah_count <= 286),
  CONSTRAINT ck_quran_surahs_revelation CHECK (revelation_type IN ('Meccan', 'Medinan'))
);

-- -----------------------------------------------------------------------------
-- 2. quran_verses
-- Note: arabic_text stores verbatim Uthmani script and MUST NEVER be altered.
--       arabic_search_text is a separate diacritic-stripped column strictly
--       for search indexing.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quran_verses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  surah_id uuid NOT NULL REFERENCES public.quran_surahs (id) ON DELETE CASCADE,
  surah_number smallint NOT NULL,
  ayah_number smallint NOT NULL,
  global_ayah_number smallint NOT NULL,
  verse_key varchar(12) NOT NULL,
  arabic_text text NOT NULL,
  arabic_search_text text NOT NULL,
  juz_number smallint NOT NULL,
  page_number smallint NOT NULL,
  hizb_number smallint NOT NULL,
  sajdah_information jsonb,
  source_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_quran_verses_surah_ayah UNIQUE (surah_id, ayah_number),
  CONSTRAINT uq_quran_verses_global_number UNIQUE (global_ayah_number),
  CONSTRAINT uq_quran_verses_key UNIQUE (verse_key),
  CONSTRAINT ck_quran_verses_surah_number CHECK (surah_number >= 1 AND surah_number <= 114),
  CONSTRAINT ck_quran_verses_ayah_number CHECK (ayah_number >= 1 AND ayah_number <= 286),
  CONSTRAINT ck_quran_verses_global CHECK (global_ayah_number >= 1 AND global_ayah_number <= 6236),
  CONSTRAINT ck_quran_verses_juz CHECK (juz_number >= 1 AND juz_number <= 30),
  CONSTRAINT ck_quran_verses_page CHECK (page_number >= 1 AND page_number <= 604)
);

CREATE INDEX IF NOT EXISTS ix_quran_verses_surah_ayah
  ON public.quran_verses (surah_number, ayah_number);
CREATE INDEX IF NOT EXISTS ix_quran_verses_juz
  ON public.quran_verses (juz_number);
CREATE INDEX IF NOT EXISTS ix_quran_verses_page
  ON public.quran_verses (page_number);
CREATE INDEX IF NOT EXISTS ix_quran_verses_arabic_fts
  ON public.quran_verses USING GIN (to_tsvector('simple', arabic_search_text));

-- -----------------------------------------------------------------------------
-- 3. translations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key varchar(64) NOT NULL,
  language_code varchar(8) NOT NULL,
  translator_name varchar(200) NOT NULL,
  translation_name varchar(200) NOT NULL,
  source varchar(200) NOT NULL,
  licence varchar(200) NOT NULL,
  direction varchar(3) NOT NULL DEFAULT 'ltr',
  edition_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_translations_external_key UNIQUE (external_key),
  CONSTRAINT ck_translations_language CHECK (language_code IN ('ar', 'en', 'ur', 'hi')),
  CONSTRAINT ck_translations_direction CHECK (direction IN ('ltr', 'rtl'))
);

-- -----------------------------------------------------------------------------
-- 4. verse_translations
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.verse_translations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verse_id uuid NOT NULL REFERENCES public.quran_verses (id) ON DELETE CASCADE,
  translation_id uuid NOT NULL REFERENCES public.translations (id) ON DELETE CASCADE,
  translated_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_verse_translations_verse_translation UNIQUE (verse_id, translation_id)
);

CREATE INDEX IF NOT EXISTS ix_verse_translations_translation
  ON public.verse_translations (translation_id);
CREATE INDEX IF NOT EXISTS ix_verse_translations_fts
  ON public.verse_translations USING GIN (to_tsvector('simple', translated_text));

-- -----------------------------------------------------------------------------
-- 5. reciters
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reciters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  external_key varchar(80) NOT NULL,
  name varchar(200) NOT NULL,
  arabic_name varchar(200),
  style varchar(64),
  language varchar(8) NOT NULL DEFAULT 'ar',
  source varchar(200) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_reciters_external_key UNIQUE (external_key)
);

-- -----------------------------------------------------------------------------
-- 6. verse_audio
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.verse_audio (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verse_id uuid NOT NULL REFERENCES public.quran_verses (id) ON DELETE CASCADE,
  reciter_id uuid NOT NULL REFERENCES public.reciters (id) ON DELETE CASCADE,
  audio_url text NOT NULL,
  duration_ms integer,
  source varchar(200) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_verse_audio_verse_reciter UNIQUE (verse_id, reciter_id)
);

CREATE INDEX IF NOT EXISTS ix_verse_audio_reciter
  ON public.verse_audio (reciter_id);

-- -----------------------------------------------------------------------------
-- 7. user_verse_notes (private per-user notes protected by RLS)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_verse_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  verse_id uuid NOT NULL REFERENCES public.quran_verses (id) ON DELETE CASCADE,
  verse_key varchar(12) NOT NULL,
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT ck_user_verse_notes_non_empty CHECK (char_length(trim(note)) > 0)
);

CREATE INDEX IF NOT EXISTS ix_user_verse_notes_user_verse
  ON public.user_verse_notes (user_id, verse_id);

DROP TRIGGER IF EXISTS trg_user_verse_notes_updated_at ON public.user_verse_notes;
CREATE TRIGGER trg_user_verse_notes_updated_at
  BEFORE UPDATE ON public.user_verse_notes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.quran_surahs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quran_verses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verse_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reciters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verse_audio ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_verse_notes ENABLE ROW LEVEL SECURITY;

-- Public read-only access to canonical Quran corpus & recitations (writes restricted to service_role)
DROP POLICY IF EXISTS "quran_surahs_public_read" ON public.quran_surahs;
CREATE POLICY "quran_surahs_public_read" ON public.quran_surahs FOR SELECT USING (true);

DROP POLICY IF EXISTS "quran_verses_public_read" ON public.quran_verses;
CREATE POLICY "quran_verses_public_read" ON public.quran_verses FOR SELECT USING (true);

DROP POLICY IF EXISTS "translations_public_read" ON public.translations;
CREATE POLICY "translations_public_read" ON public.translations FOR SELECT USING (true);

DROP POLICY IF EXISTS "verse_translations_public_read" ON public.verse_translations;
CREATE POLICY "verse_translations_public_read" ON public.verse_translations FOR SELECT USING (true);

DROP POLICY IF EXISTS "reciters_public_read" ON public.reciters;
CREATE POLICY "reciters_public_read" ON public.reciters FOR SELECT USING (true);

DROP POLICY IF EXISTS "verse_audio_public_read" ON public.verse_audio;
CREATE POLICY "verse_audio_public_read" ON public.verse_audio FOR SELECT USING (true);

-- Strict user-scoped policies for private verse notes
DROP POLICY IF EXISTS "user_verse_notes_select_own" ON public.user_verse_notes;
CREATE POLICY "user_verse_notes_select_own" ON public.user_verse_notes
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_verse_notes_insert_own" ON public.user_verse_notes;
CREATE POLICY "user_verse_notes_insert_own" ON public.user_verse_notes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_verse_notes_update_own" ON public.user_verse_notes;
CREATE POLICY "user_verse_notes_update_own" ON public.user_verse_notes
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_verse_notes_delete_own" ON public.user_verse_notes;
CREATE POLICY "user_verse_notes_delete_own" ON public.user_verse_notes
  FOR DELETE USING (auth.uid() = user_id);
