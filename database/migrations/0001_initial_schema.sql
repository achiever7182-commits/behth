-- =============================================================================
-- ISLAMIC AI — PHASE 01 INITIAL SCHEMA (Supabase PostgreSQL)
-- File: database/migrations/0001_initial_schema.sql
--
-- Tables:
--   1. profiles
--   2. user_preferences
--   3. user_bookmarks
--   4. user_reading_progress
--   5. source_registry
--
-- Includes:
--   - UUID primary keys & foreign keys
--   - Unique & CHECK constraints
--   - Indexes for query performance
--   - updated_at triggers
--   - Supabase auth.users -> profiles/preferences provisioning trigger
--   - Strict Row Level Security (RLS) policies
--   - Future pgvector extension preparation
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- Prepare for future semantic search & RAG (Phase 02+).
-- In Supabase, pgvector is available under the `extensions` schema.
CREATE EXTENSION IF NOT EXISTS "vector";

-- Helper function to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. profiles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name varchar(120),
  preferred_language varchar(8) NOT NULL DEFAULT 'en',
  theme varchar(16) NOT NULL DEFAULT 'system',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT ck_profiles_preferred_language
    CHECK (preferred_language IN ('en', 'ar', 'ur', 'hi')),
  CONSTRAINT ck_profiles_theme
    CHECK (theme IN ('light', 'dark', 'system'))
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 2. user_preferences
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  language varchar(8) NOT NULL DEFAULT 'en',
  theme varchar(16) NOT NULL DEFAULT 'system',
  font_size varchar(8) NOT NULL DEFAULT 'md',
  reading_preferences jsonb NOT NULL DEFAULT jsonb_build_object(
    'show_translation', true,
    'show_transliteration', false,
    'arabic_font_scale', 1.0
  ),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_user_preferences_user_id UNIQUE (user_id),
  CONSTRAINT ck_user_preferences_language
    CHECK (language IN ('en', 'ar', 'ur', 'hi')),
  CONSTRAINT ck_user_preferences_theme
    CHECK (theme IN ('light', 'dark', 'system')),
  CONSTRAINT ck_user_preferences_font_size
    CHECK (font_size IN ('sm', 'md', 'lg', 'xl'))
);

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. user_bookmarks
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  content_type varchar(24) NOT NULL,
  content_id varchar(128) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_user_bookmarks_user_content
    UNIQUE (user_id, content_type, content_id),
  CONSTRAINT ck_user_bookmarks_content_type
    CHECK (content_type IN ('quran', 'hadith', 'tafseer', 'research'))
);

CREATE INDEX IF NOT EXISTS ix_user_bookmarks_user_created
  ON public.user_bookmarks (user_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. user_reading_progress
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_reading_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  surah_number smallint NOT NULL,
  ayah_number smallint NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_user_reading_progress_user_id UNIQUE (user_id),
  CONSTRAINT ck_user_reading_progress_surah
    CHECK (surah_number >= 1 AND surah_number <= 114),
  CONSTRAINT ck_user_reading_progress_ayah
    CHECK (ayah_number >= 1 AND ayah_number <= 286)
);

DROP TRIGGER IF EXISTS trg_user_reading_progress_updated_at ON public.user_reading_progress;
CREATE TRIGGER trg_user_reading_progress_updated_at
  BEFORE UPDATE ON public.user_reading_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. source_registry
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.source_registry (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name varchar(200) NOT NULL,
  source_type varchar(40) NOT NULL,
  source_url text,
  licence varchar(160),
  attribution_requirements text,
  verification_status varchar(24) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT uq_source_registry_name_type UNIQUE (source_name, source_type),
  CONSTRAINT ck_source_registry_type CHECK (
    source_type IN (
      'quran_edition',
      'quran_translation',
      'hadith_collection',
      'tafseer_work',
      'biographical_dictionary',
      'scholarly_reference'
    )
  ),
  CONSTRAINT ck_source_registry_verification_status CHECK (
    verification_status IN ('pending', 'verified', 'under_review', 'rejected')
  )
);

CREATE INDEX IF NOT EXISTS ix_source_registry_type_status
  ON public.source_registry (source_type, verification_status);

-- -----------------------------------------------------------------------------
-- Automatic profile & preferences provisioning on Supabase Auth signup
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_display_name text;
  v_lang text;
BEGIN
  v_display_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'display_name', '')), '');
  v_lang := COALESCE(NEW.raw_user_meta_data ->> 'preferred_language', 'en');
  IF v_lang NOT IN ('en', 'ar', 'ur', 'hi') THEN
    v_lang := 'en';
  END IF;

  INSERT INTO public.profiles (id, display_name, preferred_language, theme)
  VALUES (NEW.id, v_display_name, v_lang, 'system')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id, language, theme, font_size)
  VALUES (NEW.id, v_lang, 'system', 'md')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_registry ENABLE ROW LEVEL SECURITY;

-- profiles policies
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- user_preferences policies
DROP POLICY IF EXISTS "user_preferences_select_own" ON public.user_preferences;
CREATE POLICY "user_preferences_select_own"
  ON public.user_preferences FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_preferences_insert_own" ON public.user_preferences;
CREATE POLICY "user_preferences_insert_own"
  ON public.user_preferences FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_preferences_update_own" ON public.user_preferences;
CREATE POLICY "user_preferences_update_own"
  ON public.user_preferences FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- user_bookmarks policies
DROP POLICY IF EXISTS "user_bookmarks_select_own" ON public.user_bookmarks;
CREATE POLICY "user_bookmarks_select_own"
  ON public.user_bookmarks FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_bookmarks_insert_own" ON public.user_bookmarks;
CREATE POLICY "user_bookmarks_insert_own"
  ON public.user_bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_bookmarks_delete_own" ON public.user_bookmarks;
CREATE POLICY "user_bookmarks_delete_own"
  ON public.user_bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- user_reading_progress policies
DROP POLICY IF EXISTS "user_reading_progress_select_own" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_select_own"
  ON public.user_reading_progress FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_reading_progress_insert_own" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_insert_own"
  ON public.user_reading_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_reading_progress_update_own" ON public.user_reading_progress;
CREATE POLICY "user_reading_progress_update_own"
  ON public.user_reading_progress FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- source_registry policies
-- Verified sources are publicly readable; writes are restricted to service_role.
DROP POLICY IF EXISTS "source_registry_select_verified" ON public.source_registry;
CREATE POLICY "source_registry_select_verified"
  ON public.source_registry FOR SELECT
  USING (verification_status = 'verified');
